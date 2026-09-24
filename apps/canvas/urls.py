from django.urls import path

from . import views

app_name = "canvas"

urlpatterns = [
    path("studio/", views.studio, name="studio"),
    path("studio/<int:pk>/", views.studio, name="studio_project"),
    path("api/projects/save/", views.project_save, name="project_save"),
    path("api/projects/<int:pk>/", views.project_detail, name="project_detail"),
    path("api/projects/<int:pk>/preview.png", views.project_preview_image, name="project_preview"),
    path("api/stickers/baba/", views.stickers_catalog, name="stickers_catalog"),
]
