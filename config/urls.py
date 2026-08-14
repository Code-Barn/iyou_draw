from django.urls import include, path
from django.contrib import admin
from django.views.generic import RedirectView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("core.urls")),
    path("canvas/", include("canvas.urls")),
    path("auth/login/", RedirectView.as_view(url="#"), name="oidc_authentication_init"),
    path("auth/logout/", RedirectView.as_view(url="#"), name="oidc_logout"),
]
