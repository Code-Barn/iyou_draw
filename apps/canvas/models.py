from django.db import models


class CanvasProject(models.Model):
    title = models.CharField(max_length=200, default="Untitled Collage")
    width = models.PositiveIntegerField(default=1080)
    height = models.PositiveIntegerField(default=1920)
    aspect_ratio = models.CharField(max_length=16, default="9:16")
    manifest_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title
