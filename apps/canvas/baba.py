"""Server-side proxy for the ``iyou_baba`` sticker vault.

The Studio browser never calls ``iyou_baba`` directly. Everything goes through
here so that:

* the dev loopback address (``127.0.0.1``) resolves on the host rather than in
  every visitor's browser, which is what makes the satellite usable at all;
* the upstream snake_case contract is normalised to the camelCase dialect that
  ``static/js/canvas_engine.js`` already speaks, in exactly one place;
* untrusted upstream strings are escaped once, here, instead of being
  interpolated into ``innerHTML`` by the client;
* an unreachable satellite degrades to the bundled static manifest instead of
  raising a 500.

The real upstream payload uses ``src`` / ``fallback_svg_data`` (not ``url`` /
``fallback_svg``) and the drawer endpoint returns ``{"packs": [{...stickers}]}``
rather than a flat sticker list. Both shapes are handled defensively so a
future upstream revision degrades to the fallback rather than breaking the
drawer.
"""

import json
import logging
import urllib.parse
from pathlib import Path

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils.html import escape

logger = logging.getLogger(__name__)

CANONICAL_PATH = "/api/v1/packs/canonical/"
DRAWER_PATH_TEMPLATE = "/api/v1/users/{did}/drawer/"

CANONICAL_CACHE_KEY = "baba:canonical:v1"
DRAWER_CACHE_KEY_TEMPLATE = "baba:drawer:v1:{did}"

# Guard rails so a malformed or hostile upstream response can never balloon a
# response body or wedge a cache entry.
MAX_UPSTICKERS = 500
MAX_FALLBACK_SVG_CHARS = 200_000


def _cache_seconds(name, fallback):
    return getattr(settings, name, fallback)


def _base_url():
    return (getattr(settings, "BABA_BASE_URL", "") or "").rstrip("/")


def _timeout():
    value = getattr(settings, "BABA_TIMEOUT_SECONDS", 3.0)
    try:
        value = float(value)
    except (TypeError, ValueError):
        return 3.0
    return value if value > 0 else 3.0


def _coerce_positive_int(value, default):
    try:
        number = int(value)
    except (TypeError, ValueError):
        return default
    return number if number > 0 else default


def _coerce_float(value, default):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    return number if number >= 0 else default


def normalize_sticker(raw):
    """Map one ``iyou_baba`` sticker onto the client's camelCase contract.

    Unknown keys are ignored and missing keys fall back to safe defaults, so an
    upstream schema revision degrades instead of raising.
    """
    if not isinstance(raw, dict):
        return None

    identifier = escape(str(raw.get("id") or ""))
    if not identifier:
        return None

    # Upstream exposes the Blossom address as both `blossom_url` and `src`;
    # accept either, plus a plain `url` for forward compatibility.
    src = raw.get("src") or raw.get("blossom_url") or raw.get("url") or ""
    src = escape(str(src).strip())

    fallback_svg = raw.get("fallback_svg_data") or raw.get("fallback_svg") or ""
    fallback_svg = str(fallback_svg)
    if len(fallback_svg) > MAX_FALLBACK_SVG_CHARS:
        fallback_svg = fallback_svg[:MAX_FALLBACK_SVG_CHARS]
    fallback_src = ""
    if fallback_svg.strip():
        fallback_src = "data:image/svg+xml;charset=utf-8," + urllib.parse.quote(
            fallback_svg, safe=""
        )

    is_animated = bool(raw.get("is_animated", False))
    mime = str(raw.get("mime_type") or ("image/gif" if is_animated else "image/svg+xml"))

    return {
        "id": identifier,
        "slug": escape(str(raw.get("slug") or identifier)),
        "name": escape(str(raw.get("title") or raw.get("name") or "Sticker")),
        "category": escape(str(raw.get("category") or "")),
        "src": src,
        "mime": escape(mime),
        "isAnimated": is_animated,
        "frameCount": _coerce_positive_int(raw.get("frame_count"), 1),
        "fps": _coerce_float(raw.get("fps"), 0.0),
        "sha256": escape(str(raw.get("sha256") or "")),
        "width": _coerce_positive_int(raw.get("width"), 128),
        "height": _coerce_positive_int(raw.get("height"), 128),
        "fallbackSvg": fallback_svg,
        "fallbackSrc": fallback_src,
    }


def _normalize_many(items):
    normalized = []
    for raw in items or []:
        sticker = normalize_sticker(raw)
        if sticker:
            normalized.append(sticker)
        if len(normalized) >= MAX_UPSTICKERS:
            break
    return normalized


def _extract_stickers(payload):
    """Pull a sticker list out of a canonical *or* drawer shaped payload."""
    if not isinstance(payload, dict):
        return []
    stickers = payload.get("stickers")
    if isinstance(stickers, list):
        return stickers
    # Drawer responses nest the same pack objects under `packs`.
    packs = payload.get("packs")
    if isinstance(packs, list):
        collected = []
        for pack in packs:
            if isinstance(pack, dict) and isinstance(pack.get("stickers"), list):
                collected.extend(pack["stickers"])
        return collected
    return []


def _extract_categories(payload, stickers):
    categories = []
    if isinstance(payload, dict) and isinstance(payload.get("categories"), list):
        for category in payload["categories"]:
            text = escape(str(category))
            if text and text not in categories:
                categories.append(text)
    if categories:
        return categories
    for sticker in stickers:
        category = sticker.get("category")
        if category and category not in categories:
            categories.append(category)
    return categories


def _load_static_manifest():
    """Bundled offline catalogue, used whenever the satellite is unreachable."""
    manifest_path = Path(settings.BASE_DIR) / "static" / "stickers" / "baba" / "manifest.json"
    try:
        with open(manifest_path, "r", encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, ValueError):
        logger.warning("Baba static manifest unavailable at %s", manifest_path)
        return {"version": "1.0", "categories": [], "stickers": []}

    raw_stickers = data.get("stickers") if isinstance(data, dict) else None
    stickers = []
    for raw in raw_stickers or []:
        if not isinstance(raw, dict):
            continue
        # The bundled manifest predates the satellite schema; give it the same
        # shape so the client has exactly one code path to render.
        stickers.append(
            {
                "id": escape(str(raw.get("id") or "")),
                "slug": escape(str(raw.get("slug") or raw.get("id") or "")),
                "name": escape(str(raw.get("name") or "Sticker")),
                "category": escape(str(raw.get("category") or "")),
                "src": escape(str(raw.get("src") or "")),
                "mime": escape(
                    str(
                        raw.get("mime")
                        or ("image/svg+xml" if raw.get("type") == "svg" else "image/png")
                    )
                ),
                "isAnimated": str(raw.get("src") or "").lower().endswith(".gif"),
                "frameCount": 1,
                "fps": 0.0,
                "sha256": "",
                "width": _coerce_positive_int(raw.get("width"), 180),
                "height": _coerce_positive_int(raw.get("height"), 180),
                "fallbackSvg": "",
                "fallbackSrc": "",
            }
        )

    return {
        "version": str((data or {}).get("version") or "1.0"),
        "categories": [
            escape(str(c)) for c in ((data or {}).get("categories") or []) if str(c)
        ],
        "stickers": stickers,
    }


def _get_json(path, cache_key, cache_seconds):
    """Fetch + cache one upstream document, or return ``None`` to signal fallback."""
    if cache_key is not None and cache_seconds > 0:
        cached = cache.get(cache_key)
        if cached is not None:
            return cached

    base = _base_url()
    if not base:
        logger.info("BABA_BASE_URL is not configured; using static sticker manifest")
        return None

    url = base + path
    try:
        response = requests.get(url, timeout=_timeout())
        response.raise_for_status()
        payload = response.json()
    except requests.Timeout:
        logger.warning("Baba request timed out: %s", url)
        return None
    except requests.RequestException as exc:
        logger.warning("Baba request failed (%s): %s", url, exc)
        return None
    except ValueError:
        logger.warning("Baba returned a non-JSON body: %s", url)
        return None

    if cache_key is not None and cache_seconds > 0:
        cache.set(cache_key, payload, cache_seconds)
    return payload


def get_canonical_pack():
    """Return ``{"source": ..., "categories": [...], "stickers": [...]}``."""
    payload = _get_json(
        CANONICAL_PATH, CANONICAL_CACHE_KEY, _cache_seconds("BABA_CACHE_SECONDS", 300)
    )

    if payload is not None:
        stickers = _normalize_many(_extract_stickers(payload))
        if stickers:
            return {
                "source": "baba",
                "version": str(payload.get("version") or "1.0"),
                "title": escape(str(payload.get("title") or "Sticker Pack")),
                "categories": _extract_categories(payload, stickers),
                "stickers": stickers,
            }
        logger.warning("Baba canonical pack carried no usable stickers; falling back")

    static = _load_static_manifest()
    return {
        "source": "static",
        "version": static.get("version", "1.0"),
        "title": "Starter Pack",
        "categories": static.get("categories", []),
        "stickers": static.get("stickers", []),
    }


def get_user_drawer(did):
    """Return ``{"did": ..., "source": ..., "stickers": [...]}`` for one DID.

    An empty DID (anonymous visitor) short-circuits to an empty drawer rather
    than requesting ``/api/v1/users//drawer/`` upstream.
    """
    did = (did or "").strip()
    if not did:
        return {"did": "", "source": "anonymous", "stickers": []}

    quoted_did = urllib.parse.quote(did, safe="")
    cache_key = DRAWER_CACHE_KEY_TEMPLATE.format(did=quoted_did)
    payload = _get_json(
        DRAWER_PATH_TEMPLATE.format(did=quoted_did),
        cache_key,
        _cache_seconds("BABA_DRAWER_CACHE_SECONDS", 60),
    )

    if payload is None:
        # A missing satellite must not look like "you own no stickers".
        return {"did": did, "source": "unavailable", "stickers": []}

    stickers = _normalize_many(_extract_stickers(payload))
    return {"did": did, "source": "baba", "stickers": stickers}
