from django.test import TestCase

from canvas.models import CanvasProject


class CanvasProjectModelTests(TestCase):
    def test_default_values(self):
        project = CanvasProject()
        self.assertEqual(project.title, "Untitled Collage")
        self.assertEqual(project.width, 1080)
        self.assertEqual(project.height, 1920)
        self.assertEqual(project.aspect_ratio, "9:16")
        self.assertEqual(project.manifest_data, {})

    def test_str_representation(self):
        project = CanvasProject(title="My Collage")
        self.assertEqual(str(project), "My Collage")
        self.assertEqual(str(CanvasProject()), "Untitled Collage")

    def test_save_persists_manifest(self):
        manifest = {
            "version": 1,
            "canvas": {"width": 1080, "height": 1920, "aspectRatio": "9:16"},
            "layers": [{"id": "node-1", "type": "text", "text": "hello"}],
        }
        project = CanvasProject.objects.create(title="P", manifest_data=manifest)
        self.assertEqual(CanvasProject.objects.count(), 1)
        self.assertEqual(project.manifest_data["layers"][0]["text"], "hello")

    def test_ordering_newest_first(self):
        CanvasProject.objects.create(title="old")
        CanvasProject.objects.create(title="new")
        titles = list(CanvasProject.objects.values_list("title", flat=True))
        self.assertEqual(titles, ["new", "old"])
