from django.urls import include, path
from django.contrib import admin
from django.views.generic import RedirectView

from core import views as core_views
from apps.core.auth_pkce import (
    PKCEOIDCAuthenticationCallbackView,
    PKCEOIDCAuthenticationRequestView,
    PKCEOIDCLogoutView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path(
        "favicon.ico",
        RedirectView.as_view(url="/static/img/favicon.png", permanent=True),
    ),
    path("", include("core.urls")),
    path("dashboard/", core_views.home, name="dashboard"),
    path("canvas/", include("canvas.urls")),
    path(
        "oidc/authenticate/",
        PKCEOIDCAuthenticationRequestView.as_view(),
        name="oidc_authentication_init",
    ),
    path(
        "oidc/callback/",
        PKCEOIDCAuthenticationCallbackView.as_view(),
        name="oidc_authentication_callback",
    ),
    path(
        "oidc/logout/",
        PKCEOIDCLogoutView.as_view(),
        name="oidc_logout",
    ),
]
