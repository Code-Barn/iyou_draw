from django.contrib import admin

from .models import CanvasProject


@admin.register(CanvasProject)
class CanvasProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "width", "height", "aspect_ratio", "updated_at")
    list_filter = ("aspect_ratio",)
    search_fields = ("title",)
    readonly_fields = ("created_at", "updated_at")
