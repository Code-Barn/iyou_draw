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
    return render(request, "canvas/studio.html", {"project": project})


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
        if request.user.is_authenticated and project.user is None:
            project.user = request.user
    else:
        project = CanvasProject()
        project.user = request.user if request.user.is_authenticated else None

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
    from pathlib import Path
    from django.conf import settings

    manifest_path = Path(settings.BASE_DIR) / "static" / "stickers" / "baba" / "manifest.json"
    if not manifest_path.exists():
        return JsonResponse({"version": "1.0", "categories": [], "stickers": []})
    try:
        with open(manifest_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return JsonResponse(data)
    except Exception:
        return JsonResponse({"error": "Failed to read stickers manifest"}, status=500)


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


