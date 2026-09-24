import hashlib
import logging
import secrets
import time
from base64 import urlsafe_b64encode
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.contrib import auth
from django.contrib.auth.backends import ModelBackend
from django.http import HttpResponseRedirect
from django.urls import reverse
from mozilla_django_oidc.utils import absolutify
from mozilla_django_oidc.views import (
    OIDCAuthenticationCallbackView,
    OIDCAuthenticationRequestView,
    OIDCLogoutView,
)

logger = logging.getLogger(__name__)


def evaluate_sovereign_admin_posture(user):
    """AUTH_FLOW_SPECIFICATION.md §6.2 — Canonical admin elevation."""
    target_admin_did = getattr(settings, "ADMIN_DID", "")
    if target_admin_did and user.username == target_admin_did:
        if not user.is_staff or not user.is_superuser:
            user.is_staff = True
            user.is_superuser = True
            user.set_unusable_password()
            user.save(update_fields=["is_staff", "is_superuser", "password"])
    return user


class PKCEOIDCAuthenticationRequestView(OIDCAuthenticationRequestView):
    """§4.1: Generate PKCE pair, redirect to iyou_idp."""

    http_method_names = ["get"]

    def get(self, request):
        try:
            code_verifier = secrets.token_urlsafe(64)
            hash_bytes = hashlib.sha256(code_verifier.encode("utf-8")).digest()
            code_challenge = urlsafe_b64encode(hash_bytes).decode("utf-8").rstrip("=")

            request.session["pkce_code_verifier"] = code_verifier

            state = secrets.token_urlsafe(32)
            params = {
                "response_type": "code",
                "scope": getattr(settings, "OIDC_RP_SCOPES", "openid profile email"),
                "client_id": self.OIDC_RP_CLIENT_ID,
                "redirect_uri": absolutify(request, reverse("oidc_authentication_callback")),
                "state": state,
                "code_challenge": code_challenge,
                "code_challenge_method": "S256",
            }

            if "oidc_states" not in request.session:
                request.session["oidc_states"] = {}
            request.session["oidc_states"][state] = {
                "added_on": time.time(),
                "nonce": None,
                "code_verifier": code_verifier,
            }
            request.session.save()

            return HttpResponseRedirect(f"{self.OIDC_OP_AUTH_ENDPOINT}?{urlencode(params)}")
        except Exception:
            logger.exception("PKCE auth request failed")
            return HttpResponseRedirect(self.get_settings("LOGIN_REDIRECT_URL_FAILURE", "/"))


class PKCEOIDCAuthenticationCallbackView(OIDCAuthenticationCallbackView):
    """Rule 3: Override get_backend_kwargs(), NOT get()."""

    def get_backend_kwargs(self, request):
        kwargs = super().get_backend_kwargs(request) if hasattr(super(), "get_backend_kwargs") else {}
        code_verifier = request.session.pop("pkce_code_verifier", None)
        if code_verifier is None:
            logger.warning("No pkce_code_verifier in session")
        kwargs.update({"code_verifier": code_verifier})
        return kwargs


class PKCEOIDCLogoutView(OIDCLogoutView):
    """Rule 5: Dual GET and POST logout support preventing HTTP 405."""

    def get(self, request):
        return self.post(request)


class PKCEAuthenticationBackend(ModelBackend):
    """Rule 2 + Rule 4 + §6.2: Public client, DID lookup, Sovereign Posture."""

    def authenticate(self, request, code_verifier=None, **kwargs):
        if not request:
            return None

        code = request.GET.get("code")
        state = request.GET.get("state")
        if not (code and state):
            return None

        token_payload = {
            "client_id": self._get_setting("OIDC_RP_CLIENT_ID"),
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": absolutify(
                request,
                reverse(
                    self._get_setting(
                        "OIDC_AUTHENTICATION_CALLBACK_URL",
                        "oidc_authentication_callback",
                    )
                ),
            ),
        }
        if code_verifier:
            token_payload["code_verifier"] = code_verifier

        try:
            resp = requests.post(
                self._get_setting("OIDC_OP_TOKEN_ENDPOINT"),
                data=token_payload,
                verify=self._get_setting("OIDC_VERIFY_SSL", True),
                timeout=self._get_setting("OIDC_TIMEOUT", 10),
            )
            resp.raise_for_status()
            token_info = resp.json()
        except requests.RequestException:
            logger.error("Token exchange failed", exc_info=True)
            return None

        if "error" in token_info:
            logger.error("Token exchange returned error: %s", token_info)
            return None

        try:
            resp = requests.get(
                self._get_setting("OIDC_OP_USER_ENDPOINT"),
                headers={"Authorization": f"Bearer {token_info['access_token']}"},
                verify=self._get_setting("OIDC_VERIFY_SSL", True),
                timeout=self._get_setting("OIDC_TIMEOUT", 10),
            )
            resp.raise_for_status()
            user_info = resp.json()
        except requests.RequestException:
            logger.error("UserInfo request failed", exc_info=True)
            return None

        return self._get_or_create_user(user_info)

    def get_user(self, user_id):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        try:
            return User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return None

    def _get_or_create_user(self, user_info):
        """Rule 4: username = sub. §6.2: Sovereign Admin Posture."""
        sub = user_info.get("sub")
        if not sub:
            return None

        from django.contrib.auth import get_user_model

        User = get_user_model()

        user, created = User.objects.get_or_create(
            username=sub,
            defaults={"email": user_info.get("email", "")},
        )
        if created:
            user.set_unusable_password()
            user.save(update_fields=["password"])

        evaluate_sovereign_admin_posture(user)
        return user

    @staticmethod
    def _get_setting(key, default=None):
        return getattr(settings, key, default)
