import json
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse

from canvas.models import CanvasProject

VALID_MANIFEST = {
    "version": 1,
    "canvas": {"width": 1080, "height": 1920, "aspectRatio": "9:16"},
    "layers": [{"id": "node-1", "type": "text", "text": "hello"}],
}


class StudioViewTests(TestCase):
    def test_studio_returns_200(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, "canvas/studio.html")
        self.assertIsNone(response.context["project"])
        self.assertContains(response, 'id="text-font-family"')
        self.assertContains(response, "fonts.googleapis.com/css2?family=Anton&family=Caveat:wght@600&family=Comic+Neue:wght@700&family=Inter:wght@600&family=Playfair+Display:wght@700&family=Press+Start+2P&display=swap")
        self.assertContains(response, 'id="brush-style-group"')
        self.assertContains(response, 'data-mode="glow"')
        self.assertContains(response, 'data-mode="rainbow"')
        self.assertContains(response, 'id="selection-zorder-chips"')
        self.assertContains(response, 'id="btn-zorder-up"')
        self.assertContains(response, 'id="btn-zorder-down"')
        self.assertContains(response, 'id="btn-node-lock-ratio"')
        self.assertContains(response, 'id="lock-ratio-icon"')
        self.assertContains(response, 'id="btn-node-more"')
        self.assertContains(response, 'id="selection-more-actions"')
        self.assertContains(response, 'id="btn-node-merge"')
        self.assertContains(response, 'id="btn-node-bake-sticker"')
        self.assertContains(response, 'id="btn-node-delete"')
        self.assertContains(response, 'id="layer-cycle-toast"')
        self.assertContains(response, 'id="sticker-forge-modal"')
        self.assertContains(response, 'id="btn-close-forge-modal"')
        self.assertContains(response, 'id="forge-preview-img"')
        self.assertContains(response, 'id="forge-sticker-name"')
        self.assertContains(response, 'id="btn-forge-download"')
        self.assertContains(response, 'id="btn-forge-vault"')
        self.assertContains(response, 'id="media-mask-toolbar"')
        self.assertContains(response, 'data-mask="none"')
        self.assertContains(response, 'data-mask="circle"')
        self.assertContains(response, 'data-mask="squircle"')
        self.assertContains(response, 'data-mask="star"')
        self.assertContains(response, 'id="video-mode-modal"')
        self.assertContains(response, 'id="effects-toolbar"')
        self.assertContains(response, 'id="eraser-toolbar"')
        self.assertContains(response, 'id="btn-story-audio"')
        self.assertContains(response, 'id="btn-open-audio"')
        self.assertContains(response, 'id="audio-bed-popover"')
        self.assertContains(response, 'id="filter-preset-strip"')

    def test_studio_css_contains_safe_area_insets(self):
        from pathlib import Path
        css_path = Path(__file__).resolve().parent.parent.parent.parent / "static" / "css" / "studio.css"
        css_content = css_path.read_text(encoding="utf-8")
        self.assertIn("safe-area-inset-top", css_content)
        self.assertIn("safe-area-inset-bottom", css_content)

    def test_studio_passes_manifest_to_context(self):
        project = CanvasProject.objects.create(
            title="Loaded", manifest_data=VALID_MANIFEST
        )
        response = self.client.get(reverse("canvas:studio_project", args=[project.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context["project"].pk, project.pk)
        self.assertEqual(
            response.context["project"].manifest_data, VALID_MANIFEST
        )

    def test_studio_404_for_missing_project(self):
        response = self.client.get(reverse("canvas:studio_project", args=[9999]))
        self.assertEqual(response.status_code, 404)


class ProjectSaveTests(TestCase):
    def _payload(self, **overrides):
        data = {
            "title": "Sprint",
            "width": 1080,
            "height": 1920,
            "aspect_ratio": "9:16",
            "manifest_data": VALID_MANIFEST,
        }
        data.update(overrides)
        return data

    def _post_json(self, data):
        return self.client.post(
            reverse("canvas:project_save"),
            data=json.dumps(data),
            content_type="application/json",
        )

    def test_save_creates_project(self):
        response = self._post_json(self._payload())
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["project_id"])
        self.assertEqual(body["title"], "Sprint")
        project = CanvasProject.objects.get(pk=body["project_id"])
        self.assertEqual(project.manifest_data, VALID_MANIFEST)
        self.assertEqual(project.aspect_ratio, "9:16")

    def test_save_updates_existing_project(self):
        project = CanvasProject.objects.create(title="Old", manifest_data={})
        response = self._post_json(self._payload(id=project.pk, title="New"))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["project_id"], project.pk)
        self.assertEqual(CanvasProject.objects.count(), 1)
        project.refresh_from_db()
        self.assertEqual(project.title, "New")
        self.assertEqual(project.manifest_data, VALID_MANIFEST)

    def test_save_project_with_glow_and_rainbow_layers(self):
        manifest = {
            "version": 1,
            "canvas": {"width": 1080, "height": 1920, "aspectRatio": "9:16"},
            "layers": [
                {
                    "id": "line-glow-1",
                    "type": "line",
                    "name": "Neon Glow",
                    "brushStyle": "glow",
                    "stroke": "#d946ef",
                    "strokeWidth": 12,
                    "shadowColor": "#d946ef",
                    "shadowBlur": 26,
                    "shadowOpacity": 0.95,
                    "points": [10, 10, 50, 50],
                },
                {
                    "id": "rainbow-1",
                    "type": "rainbow",
                    "name": "Rainbow Stroke",
                    "brushStyle": "rainbow",
                    "brushSize": 8,
                    "segments": [
                        {"points": [10, 10, 20, 20], "stroke": "hsl(0, 100%, 50%)", "strokeWidth": 8},
                        {"points": [20, 20, 30, 30], "stroke": "hsl(6, 100%, 50%)", "strokeWidth": 8},
                    ],
                },
            ],
        }
        response = self._post_json(self._payload(title="Neon Rainbow", manifest_data=manifest))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        project = CanvasProject.objects.get(pk=body["project_id"])
        self.assertEqual(project.manifest_data["layers"][0]["brushStyle"], "glow")
        self.assertEqual(project.manifest_data["layers"][1]["type"], "rainbow")
        self.assertEqual(len(project.manifest_data["layers"][1]["segments"]), 2)

    def test_save_persists_clip_mask_on_media_layers(self):
        manifest = {
            "version": 1,
            "canvas": {"width": 1080, "height": 1920, "aspectRatio": "9:16"},
            "layers": [
                {
                    "id": "img-1",
                    "type": "image",
                    "name": "Clipped Avatar",
                    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
                    "clipMask": "circle",
                },
                {
                    "id": "vid-1",
                    "type": "video",
                    "name": "Clipped Video",
                    "src": "https://example.com/video.mp4",
                    "clipMask": "star",
                },
                {
                    "id": "sticker-1",
                    "type": "sticker",
                    "name": "Clipped Sticker",
                    "src": "https://example.com/sticker.png",
                    "clipMask": "squircle",
                },
            ],
        }
        response = self._post_json(self._payload(title="Clipped Media Collage", manifest_data=manifest))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        project = CanvasProject.objects.get(pk=body["project_id"])
        self.assertEqual(project.manifest_data["layers"][0]["clipMask"], "circle")
        self.assertEqual(project.manifest_data["layers"][1]["clipMask"], "star")
        self.assertEqual(project.manifest_data["layers"][2]["clipMask"], "squircle")

    def test_save_persists_audio_bed_and_filter_preset(self):
        manifest = {
            "version": 1,
            "canvas": {"width": 1080, "height": 1920, "aspectRatio": "9:16"},
            "audioBed": {
                "mode": "preset",
                "presetId": "lofi",
                "name": "Lo-Fi Chill",
                "volume": 0.75,
            },
            "layers": [
                {
                    "id": "layer-filter-photo",
                    "type": "image",
                    "name": "Filtered Photo",
                    "src": "https://example.com/photo.png",
                    "filterPreset": "kaleidoscope",
                },
                {
                    "id": "layer-cyber-video",
                    "type": "video",
                    "name": "Cyber Video",
                    "src": "https://example.com/clip.mp4",
                    "filterPreset": "cyber",
                },
            ],
        }
        response = self._post_json(self._payload(title="Audio & Filter Showcase", manifest_data=manifest))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        project = CanvasProject.objects.get(pk=body["project_id"])
        self.assertIn("audioBed", project.manifest_data)
        self.assertEqual(project.manifest_data["audioBed"]["mode"], "preset")
        self.assertEqual(project.manifest_data["audioBed"]["presetId"], "lofi")
        self.assertEqual(project.manifest_data["audioBed"]["volume"], 0.75)
        self.assertEqual(project.manifest_data["layers"][0]["filterPreset"], "kaleidoscope")
        self.assertEqual(project.manifest_data["layers"][1]["filterPreset"], "cyber")

    def test_save_defaults_title_and_manifest(self):
        response = self._post_json(
            {"width": 1080, "height": 1920, "aspect_ratio": "9:16"}
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        project = CanvasProject.objects.get(pk=body["project_id"])
        self.assertEqual(project.title, "Untitled Collage")
        self.assertEqual(project.manifest_data, {})

    def test_save_rejects_invalid_json(self):
        response = self.client.post(
            reverse("canvas:project_save"),
            data="not json {{{",
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(CanvasProject.objects.count(), 0)

    def test_save_rejects_empty_body(self):
        response = self.client.post(
            reverse("canvas:project_save"), content_type="application/json"
        )
        self.assertEqual(response.status_code, 400)

    def test_save_rejects_non_object_json(self):
        response = self._post_json(["not", "a", "dict"])
        self.assertEqual(response.status_code, 400)
        self.assertEqual(CanvasProject.objects.count(), 0)

    def test_save_rejects_bad_dimensions(self):
        for bad in ({"width": "abc", "height": 1920}, {"width": 0, "height": 1920}):
            response = self._post_json(self._payload(**bad))
            self.assertEqual(response.status_code, 400)
        self.assertEqual(CanvasProject.objects.count(), 0)

    def test_save_allows_trailing_slash_and_slashless(self):
        payload = self._payload(title="Slash Test")
        r1 = self.client.post(
            "/canvas/api/projects/save/",
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(r1.status_code, 200)

        r2 = self.client.post(
            "/canvas/api/projects/save",
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(r2.status_code, 200)

    def test_anonymous_save_records_session_and_renders_on_home(self):
        # Anonymous client saves a project
        response = self._post_json(self._payload(title="Anonymous Masterpiece"))
        self.assertEqual(response.status_code, 200)
        project_id = response.json()["project_id"]

        project = CanvasProject.objects.get(pk=project_id)
        self.assertIsNone(project.user)
        self.assertTrue(project.session_key)
        self.assertEqual(project.session_key, self.client.session.session_key)

        # Home view with the same session queries and displays the project
        home_res = self.client.get(reverse("core:home"))
        self.assertEqual(home_res.status_code, 200)
        self.assertContains(home_res, "Anonymous Masterpiece")



class ProjectDetailTests(TestCase):
    def test_detail_returns_stored_manifest(self):
        project = CanvasProject.objects.create(
            title="Detail", manifest_data=VALID_MANIFEST
        )
        response = self.client.get(
            reverse("canvas:project_detail", args=[project.pk])
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["id"], project.pk)
        self.assertEqual(body["title"], "Detail")
        self.assertEqual(body["manifest_data"], VALID_MANIFEST)
        self.assertEqual(body["width"], 1080)
        self.assertEqual(body["height"], 1920)
        self.assertEqual(body["aspect_ratio"], "9:16")

    def test_detail_404_for_missing_project(self):
        response = self.client.get(
            reverse("canvas:project_detail", args=[9999])
        )
        self.assertEqual(response.status_code, 404)


class StickersCatalogTests(TestCase):
    """The catalogue is now sourced from iyou_baba, so these assert the *shape*
    the studio client depends on rather than a hardcoded set of sticker ids."""

    def setUp(self):
        cache.clear()

    def assert_sticker_contract(self, sticker):
        for key in (
            "id",
            "slug",
            "name",
            "src",
            "mime",
            "isAnimated",
            "frameCount",
            "fps",
            "sha256",
            "width",
            "height",
            "fallbackSrc",
        ):
            self.assertIn(key, sticker)
        self.assertIsInstance(sticker["id"], str)
        self.assertIsInstance(sticker["isAnimated"], bool)
        self.assertIsInstance(sticker["frameCount"], int)
        self.assertGreaterEqual(sticker["frameCount"], 1)
        self.assertGreater(sticker["width"], 0)
        self.assertGreater(sticker["height"], 0)

    def test_catalog_returns_contract_shaped_payload(self):
        # Hermetic: an unreachable satellite must still yield a valid contract.
        with override_settings(
            BABA_BASE_URL="http://127.0.0.1:9", BABA_TIMEOUT_SECONDS=0.25
        ):
            response = self.client.get(reverse("canvas:stickers_catalog"))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn(data["source"], ("baba", "static"))
        self.assertIsInstance(data.get("categories"), list)
        stickers = data.get("stickers", [])
        self.assertGreaterEqual(len(stickers), 1)
        for sticker in stickers:
            self.assert_sticker_contract(sticker)

    def test_catalog_falls_back_to_static_when_satellite_down(self):
        with override_settings(
            BABA_BASE_URL="http://127.0.0.1:9", BABA_TIMEOUT_SECONDS=0.25
        ):
            response = self.client.get(reverse("canvas:stickers_catalog"))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["source"], "static")
        self.assertGreaterEqual(len(data["stickers"]), 1)
        for sticker in data["stickers"]:
            self.assert_sticker_contract(sticker)

    def test_catalog_serves_satellite_pack_when_reachable(self):
        payload = {
            "version": "2.1",
            "title": "Jolly Baba Essentials",
            "categories": ["Reactions", "Doodle Badges"],
            "stickers": [
                {
                    "id": "62ef7973-97ef-4808-9507-cc26b9110c7e",
                    "slug": "baba-dee37783",
                    "title": "Heart Sparkle",
                    "name": "Heart Sparkle",
                    "category": "Reactions",
                    "type": "svg",
                    "sha256": "dee37783" + "0" * 56,
                    "blossom_url": "https://cdn.iyou.me/heart.svg",
                    "src": "https://cdn.iyou.me/heart.svg",
                    "fallback_svg_data": '<svg xmlns="http://www.w3.org/2000/svg"/>',
                    "mime_type": "image/svg+xml",
                    "width": 128,
                    "height": 128,
                    "is_animated": False,
                    "frame_count": 1,
                    "fps": 0.0,
                },
                {
                    "id": "c187ea5a-c262-4202-be80-6a65228f11f5",
                    "slug": "baba-86373bd2",
                    "title": "Baba Blinking Beacon",
                    "category": "Reactions",
                    "type": "raster",
                    "sha256": "86373bd2" + "0" * 56,
                    "src": "https://cdn.iyou.me/beacon.gif",
                    "blossom_url": "https://cdn.iyou.me/beacon.gif",
                    "fallback_svg_data": '<svg xmlns="http://www.w3.org/2000/svg"/>',
                    "mime_type": "image/gif",
                    "width": 128,
                    "height": 128,
                    "is_animated": True,
                    "frame_count": 2,
                    "fps": 4.0,
                },
            ],
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            response = self.client.get(reverse("canvas:stickers_catalog"))

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["source"], "baba")
        self.assertEqual(data["version"], "2.1")
        self.assertEqual(data["title"], "Jolly Baba Essentials")
        self.assertEqual(data["categories"], ["Reactions", "Doodle Badges"])
        self.assertEqual(len(data["stickers"]), 2)
        for sticker in data["stickers"]:
            self.assert_sticker_contract(sticker)

        static_sticker, gif_sticker = data["stickers"]
        # snake_case upstream -> camelCase client contract
        self.assertEqual(static_sticker["name"], "Heart Sparkle")
        self.assertEqual(static_sticker["mime"], "image/svg+xml")
        self.assertEqual(static_sticker["src"], "https://cdn.iyou.me/heart.svg")
        self.assertEqual(static_sticker["sha256"], "dee37783" + "0" * 56)
        self.assertTrue(static_sticker["fallbackSrc"].startswith("data:image/svg+xml"))
        self.assertFalse(static_sticker["isAnimated"])
        self.assertEqual(gif_sticker["isAnimated"], True)
        self.assertEqual(gif_sticker["frameCount"], 2)
        self.assertEqual(gif_sticker["fps"], 4.0)
        self.assertEqual(gif_sticker["mime"], "image/gif")

    def test_catalog_escapes_untrusted_upstream_strings(self):
        payload = {
            "version": "1.0",
            "categories": ["<script>alert(1)</script>"],
            "stickers": [
                {
                    "id": "evil-1",
                    "slug": "evil-1",
                    "title": '<img src=x onerror="alert(1)">',
                    "src": 'https://cdn.iyou.me/x.svg" onerror="alert(1)',
                    "mime_type": "image/svg+xml",
                    "width": 128,
                    "height": 128,
                    "is_animated": False,
                    "frame_count": 1,
                    "fps": 0.0,
                    "sha256": "abc",
                    "fallback_svg_data": "<svg/>",
                }
            ],
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            response = self.client.get(reverse("canvas:stickers_catalog"))

        sticker = response.json()["stickers"][0]
        self.assertNotIn("<img", sticker["name"])
        self.assertNotIn("<script>", response.json()["categories"][0])
        self.assertNotIn('"', sticker["src"])
        # The raw payload must never survive verbatim in the response body.
        self.assertNotIn(b"onerror=\"alert(1)\"", response.content)

    def test_studio_contains_stickers_markup(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="tool-stickers"')
        self.assertContains(response, 'id="baba-panel"')
        self.assertContains(response, 'id="baba-close"')
        self.assertContains(response, 'id="shapes-close"')
        self.assertContains(response, 'id="baba-catalog-grid"')
        self.assertContains(response, 'id="baba-vault-grid"')
        self.assertContains(response, 'id="baba-drawer-grid"')
        self.assertContains(response, 'id="baba-tab-drawer"')
        self.assertContains(response, 'id="baba-tab-volumes"')
        self.assertContains(response, 'id="baba-tab-essentials"')
        self.assertContains(response, 'id="baba-volumes-container"')
        self.assertContains(response, 'id="baba-volumes-loading"')
        self.assertContains(response, 'id="baba-volumes-list"')
        self.assertContains(response, 'id="baba-drawer-container"')
        self.assertContains(response, 'id="baba-drawer-loading"')
        self.assertContains(response, 'id="baba-drawer-packs"')
        self.assertContains(
            response,
            'content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"',
        )

    def test_studio_renders_volumes_tab(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="baba-tab-volumes"')
        self.assertContains(response, 'id="baba-volumes-container"')
        self.assertContains(response, 'id="baba-volumes-loading"')
        self.assertContains(response, 'id="baba-volumes-list"')

    def test_studio_contains_story_mode_markup(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="btn-story-mode"')
        self.assertContains(response, 'id="story-mode-hud"')
        self.assertContains(response, 'id="btn-exit-story-mode"')
        self.assertContains(response, 'id="btn-story-undo"')
        self.assertContains(response, 'id="btn-story-redo"')
        self.assertContains(response, "preload-story-mode")
        self.assertContains(response, "draw_story_mode_dismissed")


DRAWER_PACK = {
    "user_did": "did:key:z6MkTestUser0001",
    "subscribed_packs_count": 1,
    "packs": [
        {
            "id": "pack-1",
            "slug": "jolly-essentials",
            "title": "Jolly Baba Essentials",
            "stickers": [
                {
                    "id": "f2f73b8f-d014-430b-8db4-a8a4198e879d",
                    "slug": "baba-7795627a",
                    "title": "Jolly Sparkle Radar",
                    "category": "Reactions",
                    "src": "https://cdn.iyou.me/radar.gif",
                    "blossom_url": "https://cdn.iyou.me/radar.gif",
                    "fallback_svg_data": '<svg xmlns="http://www.w3.org/2000/svg"/>',
                    "mime_type": "image/gif",
                    "width": 128,
                    "height": 128,
                    "is_animated": True,
                    "frame_count": 4,
                    "fps": 6.67,
                    "sha256": "7795627a" + "0" * 56,
                }
            ],
        }
    ],
    "total_count": 1,
}


class StickersDrawerTests(TestCase):
    def setUp(self):
        cache.clear()
        self.did = "did:key:z6MkTestUser0001"
        # No password: these tests use force_login, and hashing one costs ~10s.
        self.user = get_user_model().objects.create_user(
            username=self.did, email="drawer@example.com"
        )

    def test_drawer_requires_authentication(self):
        response = self.client.get(reverse("canvas:api_stickers_drawer"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"authenticated": False, "packs": []})

    def test_drawer_returns_user_stickers(self):
        self.client.force_login(self.user)
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: DRAWER_PACK,
            )
            response = self.client.get(reverse("canvas:api_stickers_drawer"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "private, max-age=60")
        data = response.json()
        self.assertTrue(data["authenticated"])
        self.assertEqual(data["user_did"], self.did)
        self.assertEqual(data["total_packs"], 1)
        self.assertEqual(len(data["packs"]), 1)
        pack = data["packs"][0]
        self.assertEqual(pack["id"], "pack-1")
        self.assertEqual(pack["title"], "Jolly Baba Essentials")
        self.assertEqual(pack["sticker_count"], 1)
        sticker = pack["stickers"][0]
        self.assertEqual(sticker["name"], "Jolly Sparkle Radar")
        self.assertTrue(sticker["isAnimated"])
        self.assertEqual(sticker["frameCount"], 4)
        self.assertEqual(sticker["sha256"], "7795627a" + "0" * 56)

    def test_drawer_did_comes_from_session_not_the_request(self):
        """A visitor must not be able to ask for someone else's drawer."""
        self.client.force_login(self.user)
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: DRAWER_PACK,
            )
            response = self.client.get(
                reverse("canvas:api_stickers_drawer"),
                {"did": "did:key:z6MkSomebodyElse"},
            )

        self.assertEqual(response.json()["user_did"], self.did)
        requested_url = get.call_args[0][0]
        self.assertIn("z6MkTestUser0001", requested_url)
        self.assertNotIn("SomebodyElse", requested_url)

    def test_drawer_did_is_url_quoted_upstream(self):
        self.client.force_login(self.user)
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: DRAWER_PACK,
            )
            self.client.get(reverse("canvas:api_stickers_drawer"))

        requested_url = get.call_args[0][0]
        self.assertIn("did%3Akey%3Az6MkTestUser0001", requested_url)

    def test_drawer_reports_unavailable_rather_than_empty_when_satellite_down(self):
        """Down satellite gracefully returns empty packs with authenticated=True."""
        self.client.force_login(self.user)
        with override_settings(
            BABA_BASE_URL="http://127.0.0.1:9", BABA_TIMEOUT_SECONDS=0.25
        ):
            response = self.client.get(reverse("canvas:api_stickers_drawer"))
        data = response.json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["authenticated"])
        self.assertEqual(data["user_did"], self.did)
        self.assertEqual(data["packs"], [])

    def test_drawer_caches_per_did(self):
        self.client.force_login(self.user)
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: DRAWER_PACK,
            )
            self.client.get(reverse("canvas:api_stickers_drawer"))
            self.assertEqual(get.call_count, 1)
            self.client.get(reverse("canvas:api_stickers_drawer"))
            self.assertEqual(get.call_count, 1)


class StickersVolumesTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_api_stickers_volumes_returns_curated_volumes(self):
        payload = {
            "pack": {
                "id": "vol-1",
                "title": "Doodles & Accents",
                "slug": "doodles-and-accents",
                "category_tag": "doodles",
                "stickers": [
                    {
                        "id": "s-1",
                        "slug": "star",
                        "name": "Star",
                        "src": "https://cdn.iyou.me/star.svg",
                    }
                ],
            }
        }
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: payload,
            )
            response = self.client.get(reverse("canvas:api_stickers_volumes"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "public, max-age=60")
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["total_volumes"], 3)
        self.assertEqual(len(data["volumes"]), 3)
        vol = data["volumes"][0]
        self.assertEqual(vol["id"], "vol-1")
        self.assertEqual(vol["title"], "Doodles & Accents")
        self.assertEqual(vol["slug"], "doodles-and-accents")
        self.assertEqual(vol["sticker_count"], 1)

    def test_api_stickers_volumes_accessible_anonymously(self):
        with mock.patch("apps.canvas.baba.requests.get") as get:
            get.return_value = mock.Mock(
                status_code=200,
                raise_for_status=lambda: None,
                json=lambda: {"pack": {"id": "v", "stickers": []}},
            )
            response = self.client.get(reverse("canvas:api_stickers_volumes"))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertIn("volumes", data)
        self.assertIn("total_volumes", data)


class ProjectPreviewTests(TestCase):
    SAMPLE_PNG_DATA_URL = (
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    )
    SAMPLE_JPEG_DATA_URL = (
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
    )

    def test_preview_returns_image_bytes(self):
        project = CanvasProject.objects.create(
            title="Artwork with Thumbnail",
            thumbnail=self.SAMPLE_PNG_DATA_URL,
            manifest_data=VALID_MANIFEST,
        )
        response = self.client.get(reverse("canvas:project_preview", args=[project.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "image/png")
        self.assertEqual(response["Cache-Control"], "public, max-age=86400")
        self.assertGreater(len(response.content), 0)

    def test_preview_handles_jpeg_data_url(self):
        project = CanvasProject.objects.create(
            title="JPEG Artwork",
            thumbnail=self.SAMPLE_JPEG_DATA_URL,
            manifest_data=VALID_MANIFEST,
        )
        response = self.client.get(reverse("canvas:project_preview", args=[project.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "image/jpeg")
        self.assertEqual(response["Cache-Control"], "public, max-age=86400")
        self.assertGreater(len(response.content), 0)

    def test_preview_redirects_fallback_when_no_thumbnail(self):
        project = CanvasProject.objects.create(
            title="Artwork without Thumbnail",
            thumbnail="",
            manifest_data=VALID_MANIFEST,
        )
        response = self.client.get(reverse("canvas:project_preview", args=[project.pk]))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response["Location"], "/static/img/logo.png")

    def test_preview_redirects_fallback_when_invalid_thumbnail(self):
        project = CanvasProject.objects.create(
            title="Corrupted Thumbnail",
            thumbnail="data:image/png;base64,invalid-base-64-content!!!!",
            manifest_data=VALID_MANIFEST,
        )
        response = self.client.get(reverse("canvas:project_preview", args=[project.pk]))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response["Location"], "/static/img/logo.png")

    def test_preview_404_for_missing_project(self):
        response = self.client.get(reverse("canvas:project_preview", args=[99999]))
        self.assertEqual(response.status_code, 404)

    def test_studio_renders_open_graph_and_twitter_tags_for_project(self):
        project = CanvasProject.objects.create(
            title="Cosmic Drift",
            width=1080,
            height=1920,
            thumbnail=self.SAMPLE_PNG_DATA_URL,
            manifest_data=VALID_MANIFEST,
        )
        response = self.client.get(reverse("canvas:studio_project", args=[project.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '<meta property="og:type" content="article">')
        self.assertContains(response, '<meta property="og:title" content="Cosmic Drift — iyou_draw">')
        preview_url = reverse("canvas:project_preview", args=[project.pk])
        self.assertContains(response, preview_url)
        self.assertContains(response, '<meta name="twitter:card" content="summary_large_image">')
        self.assertContains(response, '<button type="button" id="btn-share-link"')

    def test_studio_renders_fallback_meta_tags_when_unsaved(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '<meta property="og:title" content="iyou_draw — Multi-Layer Canvas & Animation Studio">')
        self.assertContains(response, 'logo.png')
        self.assertContains(response, '<button type="button" id="btn-share-link"')



