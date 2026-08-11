from django.shortcuts import render

from canvas.models import CanvasProject


def home(request):
    projects = CanvasProject.objects.order_by("-updated_at")[:12]
    return render(request, "core/home.html", {"projects": projects})
