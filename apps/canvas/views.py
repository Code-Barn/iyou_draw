import base64
import json

from django.http import HttpResponse, HttpResponseBadRequest, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_http_methods

from .models import CanvasProject


def studio(request, pk=None):
    project = None
    if pk is not None:
        project = get_object_or_404(CanvasProject, pk=pk)
    response = render(request, "canvas/studio.html", {"project": project})
    response["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response["Pragma"] = "no-cache"
    response["Expires"] = "0"
    return response


@require_http_methods(["POST"])
def project_save(request):
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, TypeError):
        return HttpResponseBadRequest("Invalid JSON payload.")

    if not isinstance(payload, dict):
        return HttpResponseBadRequest("Payload must be a JSON object.")

    title = str(payload.get("title") or "Untitled Collage")[:200]
    try:
        width = int(payload["width"])
        height = int(payload["height"])
    except (KeyError, TypeError, ValueError):
        return HttpResponseBadRequest("width and height must be integers.")

    if width <= 0 or height <= 0:
        return HttpResponseBadRequest("width and height must be positive.")

    project_id = payload.get("id")
    if project_id:
        project = get_object_or_404(CanvasProject, pk=project_id)
        if request.user.is_authenticated:
            if project.user is None:
                project.user = request.user
        else:
            if not project.session_key:
                if not request.session.session_key:
                    request.session.save()
                project.session_key = request.session.session_key
    else:
        project = CanvasProject()
        if request.user.is_authenticated:
            project.user = request.user
        else:
            if not request.session.session_key:
                request.session.save()
            project.session_key = request.session.session_key
            project.user = None

    project.title = title
    project.width = width
    project.height = height
    project.aspect_ratio = str(payload.get("aspect_ratio") or "")[:16]
    project.manifest_data = payload.get("manifest_data") or {}
    project.thumbnail = str(payload.get("thumbnail") or "")[:2000000]
    project.save()

    return JsonResponse(
        {
            "status": "ok",
            "project_id": project.pk,
            "title": project.title,
            "updated_at": project.updated_at.isoformat(),
        }
    )


def project_detail(request, pk):
    project = get_object_or_404(CanvasProject, pk=pk)
    return JsonResponse(
        {
            "id": project.pk,
            "title": project.title,
            "width": project.width,
            "height": project.height,
            "aspect_ratio": project.aspect_ratio,
            "manifest_data": project.manifest_data,
            "updated_at": project.updated_at.isoformat(),
        }
    )


def stickers_catalog(request):
    """Canonical sticker pack, proxied from iyou_baba with a static fallback.

    Always answers 200 with a ``source`` of ``"baba"`` or ``"static"`` so the
    studio can degrade quietly when the satellite is unreachable.
    """
    from .baba import get_canonical_pack

    payload = get_canonical_pack()
    response = JsonResponse(payload)
    response["Cache-Control"] = "public, max-age=60"
    return response


def api_stickers_drawer(request):
    """
    Proxy endpoint returning the authenticated user's subscribed sticker packs.
    If anonymous, returns an empty pack list with authenticated=False.
    """
    from .baba import fetch_user_drawer_packs

    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False, "packs": []})

    user_did = request.user.username
    packs = fetch_user_drawer_packs(user_did)
    response = JsonResponse({
        "authenticated": True,
        "user_did": user_did,
        "total_packs": len(packs),
        "packs": packs,
    })
    response["Cache-Control"] = "private, max-age=60"
    return response


stickers_drawer = api_stickers_drawer


def api_stickers_volumes(request):
    """
    Proxy endpoint returning the official curated preset volumes from iyou_baba.
    Open to both authenticated and anonymous artists.
    """
    from .baba import fetch_official_volumes

    volumes = fetch_official_volumes()
    response = JsonResponse({
        "success": True,
        "total_volumes": len(volumes),
        "volumes": volumes,
    })
    response["Cache-Control"] = "public, max-age=60"
    return response


stickers_volumes = api_stickers_volumes


def project_preview_image(request, pk):
    project = get_object_or_404(CanvasProject, pk=pk)
    if project.thumbnail and project.thumbnail.startswith("data:image/"):
        try:
            header, encoded = project.thumbnail.split(",", 1)
            image_bytes = base64.b64decode(encoded, validate=True)
            if not image_bytes:
                raise ValueError("Empty image data")
            content_type = "image/png"
            if "image/jpeg" in header or "image/jpg" in header:
                content_type = "image/jpeg"
            elif "image/webp" in header:
                content_type = "image/webp"
            response = HttpResponse(image_bytes, content_type=content_type)
            response["Cache-Control"] = "public, max-age=86400"
            return response
        except Exception:
            pass

    return redirect("/static/img/logo.png")


