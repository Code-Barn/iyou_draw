"""Unit tests for the iyou_baba proxy client.

These pin the *mapping* rules rather than any particular upstream content, so a
schema revision upstream degrades here instead of in the browser.
"""

from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings

from canvas.baba import (
    _load_static_manifest,
    fetch_official_volumes,
    fetch_user_drawer_packs,
    get_canonical_pack,
    get_user_drawer,
    normalize_sticker,
)

CANONICAL_STICKER = {
    "id": "62ef7973-97ef-4808-9507-cc26b9110c7e",
    "slug": "baba-dee37783",
    "title": "Heart Sparkle",
    "name": "Heart Sparkle",
    "category": "Reactions",
    "type": "svg",
    "sha256": "dee377830f7d0061fb6e79305941b949c5c1ad9293aafa07eb7f82144998be55",
    "blossom_url": "https://cdn.iyou.me/dee37783.svg",
    "src": "https://cdn.iyou.me/dee37783.svg",
    "fallback_svg_data": '<svg xmlns="http://www.w3.org/2000/svg"/>',
    "mime_type": "image/svg+xml",
    "width": 128,
    "height": 128,
    "is_animated": False,
    "frame_count": 1,
    "fps": 0.0,
    "order": 1,
}


class NormalizeStickerTests(TestCase):
    def test_maps_upstream_contract_to_client_contract(self):
        sticker = normalize_sticker(CANONICAL_STICKER)
        self.assertEqual(sticker["id"], CANONICAL_STICKER["id"])
        self.assertEqual(sticker["slug"], "baba-dee37783")
        self.assertEqual(sticker["name"], "Heart Sparkle")
        self.assertEqual(sticker["category"], "Reactions")
        self.assertEqual(sticker["src"], "https://cdn.iyou.me/dee37783.svg")
        self.assertEqual(sticker["mime"], "image/svg+xml")
        self.assertIs(sticker["isAnimated"], False)
        self.assertEqual(sticker["frameCount"], 1)
        self.assertEqual(sticker["fps"], 0.0)
        self.assertEqual(sticker["width"], 128)
        self.assertEqual(sticker["height"], 128)
        self.assertEqual(sticker["sha256"], CANONICAL_STICKER["sha256"])
        self.assertTrue(sticker["fallbackSrc"].startswith("data:image/svg+xml;charset=utf-8,"))

    def test_prefers_src_then_blossom_url_then_url(self):
        for key in ("src", "blossom_url", "url"):
            raw = dict(CANONICAL_STICKER, **{k: "" for k in ("src", "blossom_url", "url")})
            raw[key] = "https://cdn.iyou.me/from-%s.svg" % key
            self.assertEqual(
                normalize_sticker(raw)["src"], "https://cdn.iyou.me/from-%s.svg" % key
            )

    def test_accepts_fallback_svg_legacy_key(self):
        raw = dict(CANONICAL_STICKER)
        raw.pop("fallback_svg_data")
        raw["fallback_svg"] = '<svg xmlns="http://www.w3.org/2000/svg"/>'
        self.assertTrue(normalize_sticker(raw)["fallbackSrc"])

    def test_infers_mime_from_animated_flag(self):
        raw = dict(CANONICAL_STICKER, is_animated=True, mime_type="")
        self.assertEqual(normalize_sticker(raw)["mime"], "image/gif")
        raw = dict(CANONICAL_STICKER, is_animated=False, mime_type="")
        self.assertEqual(normalize_sticker(raw)["mime"], "image/svg+xml")

    def test_falls_back_to_name_then_default_title(self):
        raw = dict(CANONICAL_STICKER, title="", name="Only Name")
        self.assertEqual(normalize_sticker(raw)["name"], "Only Name")
        raw = dict(CANONICAL_STICKER, title="", name="")
        self.assertEqual(normalize_sticker(raw)["name"], "Sticker")

    def test_coerces_hostile_numeric_fields(self):
        sticker = normalize_sticker(
            dict(
                CANONICAL_STICKER,
                frame_count="not-a-number",
                fps="fast",
                width=-4,
                height=0,
            )
        )
        self.assertEqual(sticker["frameCount"], 1)
        self.assertEqual(sticker["fps"], 0.0)
        self.assertEqual(sticker["width"], 128)
        self.assertEqual(sticker["height"], 128)

    def test_escapes_untrusted_text_fields(self):
        sticker = normalize_sticker(
            dict(
                CANONICAL_STICKER,
                title='<img src=x onerror="alert(1)">',
                slug='"><script>alert(2)</script>',
                src='https://cdn.iyou.me/x.svg"><script>alert(3)</script>',
            )
        )
        for field in ("name", "slug", "src"):
            self.assertNotIn("<", sticker[field])
            self.assertNotIn(">", sticker[field])
        self.assertNotIn('"', sticker["src"])

    def test_rejects_entries_without_an_id(self):
        self.assertIsNone(normalize_sticker({}))
        self.assertIsNone(normalize_sticker({"id": ""}))
        self.assertIsNone(normalize_sticker("not-a-dict"))
        self.assertIsNone(normalize_sticker(None))

    def test_truncates_oversized_fallback_svg(self):
        huge = "<svg>" + ("x" * 400_000) + "</svg>"
        sticker = normalize_sticker(dict(CANONICAL_STICKER, fallback_svg_data=huge))
        self.assertLess(len(sticker["fallbackSvg"]), 400_000)
        self.assertGreater(len(sticker["fallbackSvg"]), 0)


class StaticManifestTests(TestCase):
    def test_bundled_manifest_normalises_to_the_same_shape(self):
        manifest = _load_static_manifest()
        self.assertGreaterEqual(len(manifest["stickers"]), 1)
        for sticker in manifest["stickers"]:
            self.assertIn("fallbackSrc", sticker)
            self.assertIn("isAnimated", sticker)
            self.assertIn("sha256", sticker)
            self.assertIsInstance(sticker["isAnimated"], bool)
            # Bundled SVGs are same-origin, so the sha256 stays empty.
            self.assertEqual(sticker["sha256"], "")


class CanonicalPackTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_returns_baba_source_on_success(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: {"version": "1.0", "categories": ["Reactions"], "stickers": [CANONICAL_STICKER]},
            )
            pack = get_canonical_pack()
        self.assertEqual(pack["source"], "baba")
        self.assertEqual(len(pack["stickers"]), 1)

    def test_falls_back_when_satellite_raises(self):
        import requests

        with mock.patch("apps.canvas.baba.requests.get", side_effect=requests.Timeout()):
            pack = get_canonical_pack()
        self.assertEqual(pack["source"], "static")
        self.assertGreaterEqual(len(pack["stickers"]), 1)

    def test_falls_back_when_satellite_returns_non_json(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=mock.Mock(side_effect=ValueError("not json")),
            )
            pack = get_canonical_pack()
        self.assertEqual(pack["source"], "static")

    def test_falls_back_when_pack_is_empty(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: {"version": "1.0", "categories": [], "stickers": []},
            )
            pack = get_canonical_pack()
        self.assertEqual(pack["source"], "static")

    def test_canonical_response_is_cached(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: {"version": "1.0", "categories": [], "stickers": [CANONICAL_STICKER]},
            )
            get_canonical_pack()
            get_canonical_pack()
        self.assertEqual(get.call_count, 1)

    def test_derives_categories_from_stickers_when_absent(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: {"version": "1.0", "stickers": [CANONICAL_STICKER]},
            )
            pack = get_canonical_pack()
        self.assertEqual(pack["categories"], ["Reactions"])


class UserDrawerTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_empty_did_short_circuits(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            drawer = get_user_drawer("")
            drawer = get_user_drawer(None)
        self.assertEqual(drawer["source"], "anonymous")
        self.assertEqual(drawer["stickers"], [])
        get.assert_not_called()

    def test_flattens_packs_into_a_sticker_list(self):
        payload = {
            "user_did": "did:key:z6MkTest",
            "packs": [{"stickers": [CANONICAL_STICKER]}, {"stickers": [dict(CANONICAL_STICKER, id="second")]}],
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            drawer = get_user_drawer("did:key:z6MkTest")
        self.assertEqual(drawer["source"], "baba")
        self.assertEqual(len(drawer["stickers"]), 2)

    def test_accepts_a_flat_sticker_payload_too(self):
        payload = {"stickers": [CANONICAL_STICKER]}
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            drawer = get_user_drawer("did:key:z6MkTest")
        self.assertEqual(len(drawer["stickers"]), 1)

    def test_reports_unavailable_when_satellite_down(self):
        import requests

        with mock.patch("apps.canvas.baba.requests.get", side_effect=requests.ConnectionError()):
            drawer = get_user_drawer("did:key:z6MkTest")
        self.assertEqual(drawer["source"], "unavailable")

    def test_no_upstream_call_when_base_url_blank(self):
        with override_settings(BABA_BASE_URL=""):
            pack = get_canonical_pack()
        self.assertEqual(pack["source"], "static")


class FetchUserDrawerPacksTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_empty_did_short_circuits(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            self.assertEqual(fetch_user_drawer_packs(""), [])
            self.assertEqual(fetch_user_drawer_packs(None), [])
        get.assert_not_called()

    def test_normalizes_and_returns_packs(self):
        payload = {
            "packs": [
                {
                    "id": "pack-1",
                    "title": "Fun Stickers",
                    "slug": "fun-stickers",
                    "stickers": [CANONICAL_STICKER],
                }
            ]
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            packs = fetch_user_drawer_packs("did:key:z6MkTest")
        self.assertEqual(len(packs), 1)
        self.assertEqual(packs[0]["id"], "pack-1")
        self.assertEqual(packs[0]["title"], "Fun Stickers")
        self.assertEqual(packs[0]["slug"], "fun-stickers")
        self.assertEqual(packs[0]["sticker_count"], 1)
        self.assertEqual(packs[0]["stickers"][0]["name"], "Heart Sparkle")

    def test_satellite_down_returns_empty_list(self):
        import requests

        with mock.patch("apps.canvas.baba.requests.get", side_effect=requests.ConnectionError()):
            packs = fetch_user_drawer_packs("did:key:z6MkTest")
        self.assertEqual(packs, [])

    def test_base_url_blank_returns_empty_list(self):
        with override_settings(BABA_BASE_URL=""):
            packs = fetch_user_drawer_packs("did:key:z6MkTest")
        self.assertEqual(packs, [])


class FetchOfficialVolumesTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_fetches_and_normalizes_official_volumes(self):
        payload = {
            "pack": {
                "id": "vol-1",
                "title": "Doodles & Accents",
                "slug": "doodles-and-accents",
                "category_tag": "doodles",
                "stickers": [CANONICAL_STICKER],
            }
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            volumes = fetch_official_volumes()

        self.assertEqual(len(volumes), 3)  # Three volume slugs requested
        vol = volumes[0]
        self.assertEqual(vol["id"], "vol-1")
        self.assertEqual(vol["title"], "Doodles & Accents")
        self.assertEqual(vol["slug"], "doodles-and-accents")
        self.assertEqual(vol["category"], "doodles")
        self.assertEqual(vol["sticker_count"], 1)
        self.assertEqual(vol["stickers"][0]["name"], "Heart Sparkle")

    def test_official_volumes_cached_for_subsequent_calls(self):
        payload = {
            "pack": {
                "id": "vol-1",
                "title": "Pixel Creatures",
                "slug": "pixel-creatures",
                "category_tag": "creatures",
                "stickers": [CANONICAL_STICKER],
            }
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            v1 = fetch_official_volumes()
            v2 = fetch_official_volumes()
            # 3 slugs fetched once on first call, second call served from cache
            self.assertEqual(get.call_count, 3)
            self.assertEqual(v1, v2)

    def test_satellite_down_returns_empty_list(self):
        import requests

        with mock.patch("apps.canvas.baba.requests.get", side_effect=requests.ConnectionError()):
            volumes = fetch_official_volumes()
        self.assertEqual(volumes, [])

    def test_blank_base_url_returns_empty_list(self):
        with override_settings(BABA_BASE_URL=""):
            volumes = fetch_official_volumes()
        self.assertEqual(volumes, [])

