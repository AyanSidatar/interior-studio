from django.contrib import admin

from .models import Lead, Post, Project, ProjectImage, Service, SiteSettings, Testimonial


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


class ProjectImageInline(admin.TabularInline):
    model = ProjectImage
    extra = 1


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "city", "is_featured", "is_published", "created_at")
    list_editable = ("is_featured", "is_published")
    list_filter = ("category", "is_published", "is_featured")
    search_fields = ("title", "city", "summary")
    inlines = [ProjectImageInline]


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("name", "starting_price", "order", "is_active")
    list_editable = ("order", "is_active")


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ("client_name", "city", "rating", "is_published")
    list_editable = ("is_published",)


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("title", "city_focus", "published_at", "is_published")
    list_editable = ("is_published",)
    search_fields = ("title", "excerpt")


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "phone", "project_type", "budget", "is_contacted", "created_at")
    list_editable = ("is_contacted",)
    list_filter = ("is_contacted", "project_type", "budget")
    search_fields = ("name", "email", "phone", "message")
    readonly_fields = ("created_at",)
