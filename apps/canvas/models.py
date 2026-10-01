from django.contrib.auth import get_user_model
from django.db import models

User = get_user_model()


class CanvasProject(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="canvas_projects",
        null=True,
        blank=True,
    )
    session_key = models.CharField(max_length=64, blank=True, default="", db_index=True)
    title = models.CharField(max_length=200, default="Untitled Collage")
    width = models.PositiveIntegerField(default=1080)
    height = models.PositiveIntegerField(default=1920)
    aspect_ratio = models.CharField(max_length=16, default="9:16")
    manifest_data = models.JSONField(default=dict, blank=True)
    thumbnail = models.TextField(blank=True, default="")  # Base64 data-URL
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title
