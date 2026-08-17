import logging

from django.conf import settings

from mozilla_django_oidc.auth import OIDCAuthenticationBackend

logger = logging.getLogger(__name__)


class SovereignOIDCBackend(OIDCAuthenticationBackend):
    """Secretless OIDC backend that maps the `sub` claim (root DID) 1:1 to
    ``User.username``."""

    def _did(self, claims):
        return claims.get("sub") or claims.get("did")

    def get_username(self, claims):
        return self._did(claims)

    def filter_users_by_claims(self, claims):
        did = self._did(claims)
        if not did:
            return self.UserModel.objects.none()
        return self.UserModel.objects.filter(username=did)

    def verify_claims(self, claims):
        return bool(self._did(claims))

    def create_user(self, claims):
        username = self._did(claims)
        email = claims.get("email", "")
        if not username:
            logger.error("No sub or did in OIDC claims")
            return None
        user = self.UserModel.objects.create_user(username=username, email=email)
        user.set_unusable_password()
        self._check_admin_did(user, username)
        user.save()
        return user

    def update_user(self, user, claims):
        username = self._did(claims)
        if username:
            self._check_admin_did(user, username)
        return user

    def _check_admin_did(self, user, did):
        admin_did = getattr(settings, "ADMIN_DID", "")
        if admin_did and did == admin_did:
            if not user.is_staff or not user.is_superuser:
                user.is_staff = True
                user.is_superuser = True
                user.save(update_fields=["is_staff", "is_superuser"])
