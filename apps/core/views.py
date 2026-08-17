from django.shortcuts import render

from canvas.models import CanvasProject


def home(request):
    if request.user.is_authenticated:
        projects = CanvasProject.objects.filter(user=request.user).order_by("-updated_at")[:12]
    else:
        projects = CanvasProject.objects.none()
    return render(request, "core/home.html", {"projects": projects})
