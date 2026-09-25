import json

from django.test import TestCase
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
    def test_catalog_returns_manifest(self):
        response = self.client.get(reverse("canvas:stickers_catalog"))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data.get("version"), "1.0")
        self.assertIn("Badges", data.get("categories", []))
        self.assertIn("Sparkles", data.get("categories", []))
        self.assertIn("Reactions", data.get("categories", []))
        stickers = data.get("stickers", [])
        self.assertGreaterEqual(len(stickers), 6)
        ids = [s["id"] for s in stickers]
        self.assertIn("hex_core", ids)
        self.assertIn("caution_stripe", ids)
        self.assertIn("signal_lost", ids)
        self.assertIn("star_sparkle", ids)
        self.assertIn("pixel_heart", ids)
        self.assertIn("neon_bolt", ids)

    def test_studio_contains_stickers_markup(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="tool-stickers"')
        self.assertContains(response, 'id="baba-panel"')
        self.assertContains(response, 'id="baba-close"')
        self.assertContains(response, 'id="shapes-close"')
        self.assertContains(response, 'id="baba-catalog-grid"')
        self.assertContains(response, 'id="baba-vault-grid"')
        self.assertContains(
            response,
            'content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"',
        )

    def test_studio_contains_story_mode_markup(self):
        response = self.client.get(reverse("canvas:studio"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="btn-story-mode"')
        self.assertContains(response, 'id="story-mode-hud"')
        self.assertContains(response, 'id="btn-exit-story-mode"')
        self.assertContains(response, 'id="btn-story-undo"')
        self.assertContains(response, 'id="btn-story-redo"')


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


