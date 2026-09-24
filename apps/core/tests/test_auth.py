import json
from urllib.parse import parse_qs, urlparse

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from canvas.models import CanvasProject

User = get_user_model()


class PKCEAuthTests(TestCase):
    def test_authenticate_generates_pkce_challenge_and_redirects(self):
        url = reverse("oidc_authentication_init")
        response = self.client.get(url)

        self.assertEqual(response.status_code, 302)
        redirect_url = response["Location"]
        parsed = urlparse(redirect_url)

        self.assertTrue(redirect_url.startswith(settings.OIDC_OP_AUTHORIZATION_ENDPOINT))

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
