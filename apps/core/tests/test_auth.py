import json
import os
from urllib.parse import parse_qs, urlparse

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from PIL import Image

from canvas.models import CanvasProject

User = get_user_model()


class PKCEAuthTests(TestCase):
    def test_authenticate_generates_pkce_challenge_and_redirects(self):
        url = reverse("oidc_authentication_init")
        response = self.client.get(url)

        self.assertEqual(response.status_code, 302)
        redirect_url = response["Location"]
        parsed = urlparse(redirect_url)

        self.assertEqual(settings.IDP_BASE_PUBLIC_URL, "https://iyou.me")
        self.assertTrue(redirect_url.startswith(settings.OIDC_OP_AUTHORIZATION_ENDPOINT))
        self.assertTrue(redirect_url.startswith("https://iyou.me/openid/authorize/"))
        self.assertNotIn("idp.iyou.me", redirect_url)

        params = parse_qs(parsed.query)
        self.assertEqual(params.get("client_id"), ["iyou-draw-satellite-client"])
        self.assertEqual(params.get("response_type"), ["code"])
        self.assertEqual(params.get("code_challenge_method"), ["S256"])
        self.assertTrue("code_challenge" in params)
        self.assertTrue(len(params["code_challenge"][0]) >= 43)

        # Session assertions
        session = self.client.session
        self.assertIn("pkce_code_verifier", session)
        code_verifier = session["pkce_code_verifier"]
        self.assertGreaterEqual(len(code_verifier), 43)
        self.assertIn("oidc_states", session)

    def test_logout_clears_session_and_redirects_home(self):
        user = User.objects.create_user(username="did:key:z6MkuTestUser")
        self.client.force_login(user)

        response = self.client.get(reverse("oidc_logout"))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response["Location"], "/")

        # User is no longer authenticated in session
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_logout_post_clears_session_and_redirects_home(self):
        user = User.objects.create_user(username="did:key:z6MkuPostLogoutUser")
        self.client.force_login(user)

        response = self.client.post(reverse("oidc_logout"))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response["Location"], "/")
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_evaluate_sovereign_admin_posture(self):
        from apps.core.auth_pkce import evaluate_sovereign_admin_posture

        normal_user = User.objects.create_user(username="did:key:z6MkuNormalUser")
        evaluate_sovereign_admin_posture(normal_user)
        self.assertFalse(normal_user.is_staff)
        self.assertFalse(normal_user.is_superuser)

        admin_user = User.objects.create_user(username=settings.ADMIN_DID)
        evaluate_sovereign_admin_posture(admin_user)
        self.assertTrue(admin_user.is_staff)
        self.assertTrue(admin_user.is_superuser)
        self.assertFalse(admin_user.has_usable_password())

    def test_pkce_backend_authenticate(self):
        from unittest.mock import patch
        from django.test import RequestFactory
        from apps.core.auth_pkce import PKCEAuthenticationBackend

        backend = PKCEAuthenticationBackend()
        rf = RequestFactory()

        # Missing params returns None
        req = rf.get("/oidc/callback/")
        self.assertIsNone(backend.authenticate(req))

        req = rf.get("/oidc/callback/", {"code": "c"})
        self.assertIsNone(backend.authenticate(req))

        # Successful auth
        req = rf.get("/oidc/callback/", {"code": "authcode", "state": "teststate"})
        with patch("apps.core.auth_pkce.requests.post") as mock_post, patch(
            "apps.core.auth_pkce.requests.get"
        ) as mock_get:
            mock_post.return_value.status_code = 200
            mock_post.return_value.json.return_value = {"access_token": "token123"}
            mock_get.return_value.status_code = 200
            mock_get.return_value.json.return_value = {
                "sub": "did:key:z6MkuAuthenticatedBackendUser",
                "email": "backend@iyou.me",
            }

            user = backend.authenticate(req, code_verifier="verifier123")
            self.assertIsNotNone(user)
            self.assertEqual(user.username, "did:key:z6MkuAuthenticatedBackendUser")
            self.assertEqual(user.email, "backend@iyou.me")
            self.assertFalse(user.has_usable_password())

            # get_user works
            fetched = backend.get_user(user.pk)
            self.assertEqual(fetched, user)
            self.assertIsNone(backend.get_user(999999))


class AuthenticatedProjectSaveTests(TestCase):
    def test_authenticated_user_saves_project_associated_with_user(self):
        user = User.objects.create_user(username="did:key:z6MkuCollageArtist")
        self.client.force_login(user)

        payload = {
            "title": "Masterpiece",
            "width": 1080,
            "height": 1920,
            "aspect_ratio": "9:16",
            "manifest_data": {"layers": []},
        }

        response = self.client.post(
            reverse("canvas:project_save"),
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "ok")

        project = CanvasProject.objects.get(pk=data["project_id"])
        self.assertEqual(project.user, user)
        self.assertEqual(project.title, "Masterpiece")

        user_projects = CanvasProject.objects.filter(user=user)
        self.assertEqual(user_projects.count(), 1)
        self.assertEqual(user_projects.first(), project)


class FaviconAndPWATests(TestCase):
    def test_favicon_redirect(self):
        response = self.client.get("/favicon.ico")
        self.assertEqual(response.status_code, 301)
        self.assertEqual(response["Location"], "/static/img/favicon.png")

    def test_home_and_studio_contain_pwa_and_favicon_tags(self):
        for route_name in ["core:home", "canvas:studio"]:
            response = self.client.get(reverse(route_name))
            self.assertEqual(response.status_code, 200)
            self.assertContains(response, 'rel="icon"')
            self.assertContains(response, 'href="/static/img/favicon.png"')
            self.assertContains(response, 'rel="apple-touch-icon"')
            self.assertContains(response, 'href="/static/img/apple-touch-icon.png"')
            self.assertContains(response, 'rel="manifest"')
            self.assertContains(response, 'href="/static/manifest.json"')
            self.assertContains(response, '<meta name="theme-color" content="#c026d3">')
            self.assertContains(response, 'href="/static/css/output.css"')
            self.assertNotContains(response, "cdn.tailwindcss.com")


class HeaderAndFooterTests(TestCase):
    def test_logo_stamp_assets_exist_and_have_correct_dimensions(self):
        static_dir = os.path.join(settings.BASE_DIR, "static", "img")
        sm_path = os.path.join(static_dir, "logo_square_sm.png")
        master_path = os.path.join(static_dir, "logo_square.png")

        self.assertTrue(os.path.exists(sm_path))
        self.assertTrue(os.path.exists(master_path))

        with Image.open(sm_path) as im_sm:
            self.assertEqual(im_sm.size, (96, 96))
            self.assertEqual(im_sm.format, "PNG")

        with Image.open(master_path) as im_master:
            self.assertEqual(im_master.size, (1080, 1080))
            self.assertEqual(im_master.format, "PNG")

    def test_header_brand_lockup_and_domain_badge(self):
        for route_name in ["core:home", "canvas:studio"]:
            response = self.client.get(reverse(route_name))
            self.assertEqual(response.status_code, 200)
            self.assertContains(response, 'src="/static/img/logo_square_sm.png"')
            self.assertContains(response, 'w-11 h-11 sm:w-12 sm:h-12 rounded-xl')
            self.assertContains(response, 'alt="iyou_draw logo"')
            self.assertContains(response, '<span class="text-slate-400 dark:text-slate-500 font-medium">iyou</span>')
            self.assertContains(response, '<span class="text-fuchsia-600 dark:text-fuchsia-400 font-extrabold">_draw</span>')
            self.assertContains(response, 'CANVAS')

    def test_header_authenticated_state(self):
        user = User.objects.create_user(username="did:key:z6MkuAuthenticatedUser")
        self.client.force_login(user)

        response = self.client.get(reverse("core:home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="active-persona-dot"')
        self.assertContains(response, 'bg-emerald-500 animate-pulse')
        self.assertContains(response, 'did:key:z6MkuAut'[:16])
        self.assertContains(response, reverse("oidc_logout"))
        self.assertContains(response, 'Sign Out')
        self.assertNotContains(response, 'Sovereign Key Required')

        # Verify dashboard reverse works and returns 200
        dash_response = self.client.get(reverse("dashboard"))
        self.assertEqual(dash_response.status_code, 200)

    def test_header_unauthenticated_state(self):
        response = self.client.get(reverse("core:home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Sovereign Key Required')
        self.assertContains(response, reverse("oidc_authentication_init"))
        self.assertContains(response, 'Authenticate')
        self.assertNotContains(response, 'id="active-persona-dot"')

    def test_home_renders_canonical_footer(self):
        response = self.client.get(reverse("core:home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'src="/static/img/logo_square.png"')
        self.assertContains(response, 'alt="iyou_draw Creative Canvas"')
        self.assertContains(response, 'v1.0 Greenfield')
        self.assertContains(response, 'wss://relay.iyou.me')
        self.assertContains(response, '127.0.0.1:9001')
        self.assertContains(response, 'AGPL-3.0')
        self.assertContains(response, '<body class="home flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-[#080B11] dark:text-slate-100 font-sans transition-colors duration-200">')
        self.assertContains(response, '<main class="flex-1 pt-12 pb-16 px-4 sm:px-6">')

    def test_studio_does_not_contain_footer(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertNotContains(response, 'alt="iyou_draw Creative Canvas"')
        self.assertNotContains(response, 'v1.0 Greenfield')

    def test_home_renders_project_preview_cards(self):
        user = User.objects.create_user(username="did:key:z6MkuPreviewUser")
        self.client.force_login(user)
        project = CanvasProject.objects.create(
            user=user,
            title="Sovereign Poster",
            width=1080,
            height=1920,
            aspect_ratio="9:16",
        )
        response = self.client.get(reverse("core:home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, reverse("canvas:project_preview", args=[project.pk]))
        self.assertContains(response, "Sovereign Poster")
        self.assertContains(response, "9:16")
        self.assertContains(response, "Open in Studio →")


