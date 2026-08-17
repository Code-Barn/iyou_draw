import base64
import hashlib
import time
from urllib.parse import urlencode

from django.contrib import auth
from django.http import HttpResponseRedirect
from django.shortcuts import resolve_url
from django.urls import reverse
from django.utils.crypto import get_random_string

from mozilla_django_oidc.utils import (
    absolutify,
    add_state_and_verifier_and_nonce_to_session,
    import_from_settings,
)
from mozilla_django_oidc.views import (
    OIDCAuthenticationCallbackView,
    OIDCAuthenticationRequestView,
    OIDCLogoutView,
)


def generate_code_verifier(length=64):
    """RFC 7636 code_verifier: 43-128 chars of unreserved ASCII."""
    length = max(43, min(int(length), 128))
    alphabet = (
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~"
    )
    return "".join(
        alphabet[base64.urlsafe_b64encode(hashlib.sha256(str(i).encode()).digest())[0] % len(alphabet)]
        for i in range(length)
    )


def generate_code_challenge_s256(code_verifier):
    """S256: BASE64URL-ENCODE(SHA256(ASCII(code_verifier))) without padding."""
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


class PKCEOIDCAuthenticationRequestView(OIDCAuthenticationRequestView):
    """Authorization-code + PKCE (S256) request view.

    Generates a ``code_verifier``, derives the S256 ``code_challenge``, stores
    the verifier in ``request.session["pkce_code_verifier"]`` and forwards the
    browser to the IdP authorize endpoint.
    """

    def get(self, request):
        state = get_random_string(
            self.get_settings("OIDC_STATE_SIZE", 32)
        )
        callback_url = self.get_settings(
            "OIDC_AUTHENTICATION_CALLBACK_URL", "oidc_authentication_callback"
        )

        params = {
            "response_type": "code",
            "scope": self.get_settings("OIDC_RP_SCOPES", "openid profile email"),
            "client_id": self.OIDC_RP_CLIENT_ID,
            "redirect_uri": absolutify(request, reverse(callback_url)),
            "state": state,
        }

        if self.get_settings("OIDC_USE_NONCE", True):
            nonce = get_random_string(self.get_settings("OIDC_NONCE_SIZE", 32))
            params.update({"nonce": nonce})

        code_verifier = generate_code_verifier(
            self.get_settings("OIDC_PKCE_CODE_VERIFIER_SIZE", 64)
        )
        params.update(
            {
                "code_challenge": generate_code_challenge_s256(code_verifier),
                "code_challenge_method": "S256",
            }
        )

        # Store the verifier under the canonical session key AND the
        # library-native oidc_states registry (for replay protection).
        request.session["pkce_code_verifier"] = code_verifier
        add_state_and_verifier_and_nonce_to_session(
            request, state, params, code_verifier
        )
        request.session["oidc_login_next"] = request.GET.get("next", "")

        redirect_url = "{}?{}".format(
            self.OIDC_OP_AUTH_ENDPOINT, urlencode(params)
        )
        return HttpResponseRedirect(redirect_url)


class PKCEOIDCAuthenticationCallbackView(OIDCAuthenticationCallbackView):
    """PKCE callback view.

    Pops the ``pkce_code_verifier`` from the session and passes it into the
    token-exchange kwargs used by ``authenticate()``.
    """

    def get_backend_kwargs(self, request):
        state = request.GET.get("state")
        nonce = None
        states = request.session.get("oidc_states", {})
        if state and state in states:
            nonce = states[state].get("nonce")

        code_verifier = request.session.pop("pkce_code_verifier", None)
        if code_verifier is None and state and state in states:
            code_verifier = states[state].get("code_verifier")

        return {"nonce": nonce, "code_verifier": code_verifier}

    def get(self, request):
        if request.GET.get("error") or "code" not in request.GET or "state" not in request.GET:
            return self.login_failure()

        state = request.GET.get("state")
        if "oidc_states" not in request.session or state not in request.session["oidc_states"]:
            return self.login_failure()

        del request.session["oidc_states"][state]
        request.session.save()

        kwargs = self.get_backend_kwargs(request)
        self.user = auth.authenticate(request=request, **kwargs)

        if self.user and self.user.is_active:
            return self.login_success()
        return self.login_failure()


class PKCEOIDCLogoutView(OIDCLogoutView):
    """Log the user out and redirect to ``LOGOUT_REDIRECT_URL``.

    GET is allowed so plain ``<a href>`` header links work without a form.
    """

    def get(self, request):
        return self.post(request)

    def post(self, request):
        if request.user.is_authenticated:
            auth.logout(request)
        logout_url = resolve_url(
            import_from_settings("LOGOUT_REDIRECT_URL", "/")
        )
        return HttpResponseRedirect(logout_url)
