from django.urls import include, path
from django.contrib import admin
from django.views.generic import RedirectView

from core.auth_pkce import (
    PKCEOIDCAuthenticationRequestView,
    PKCEOIDCAuthenticationCallbackView,
    PKCEOIDCLogoutView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path(
        "favicon.ico",
        RedirectView.as_view(url="/static/img/favicon.png", permanent=True),
    ),
    path("", include("core.urls")),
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
