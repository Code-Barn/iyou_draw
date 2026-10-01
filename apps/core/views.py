from django.shortcuts import render

from canvas.models import CanvasProject


def home(request):
    if request.user.is_authenticated:
        projects = CanvasProject.objects.filter(user=request.user).order_by("-updated_at")[:12]
    else:
        if not request.session.session_key:
            request.session.save()
        projects = CanvasProject.objects.filter(session_key=request.session.session_key).order_by("-updated_at")[:12]
    return render(request, "core/home.html", {"projects": projects})
