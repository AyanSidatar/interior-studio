from rest_framework import serializers

from .models import Lead, Post, Project, ProjectImage, Service, SiteSettings, Testimonial


class SiteSettingsSerializer(serializers.ModelSerializer):
    hero_video_url = serializers.SerializerMethodField()
    walkthrough_video_url = serializers.SerializerMethodField()

    class Meta:
        model = SiteSettings
        fields = [
            "studio_name",
            "tagline",
            "intro",
            "city",
            "service_area",
            "phone",
            "email",
            "address",
            "instagram_url",
            "hero_video_url",
            "walkthrough_video_url",
            "chat_enabled",
            "chat_greeting",
        ]

    def get_hero_video_url(self, obj):
        return obj.hero_video.url if obj.hero_video else None

    def get_walkthrough_video_url(self, obj):
        return obj.walkthrough_video.url if obj.walkthrough_video else None


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ["id", "name", "slug", "summary", "description", "starting_price"]


class ProjectImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProjectImage
        fields = ["id", "url", "alt", "caption"]

    def get_url(self, obj):
        return obj.image.url


class ProjectListSerializer(serializers.ModelSerializer):
    cover_url = serializers.SerializerMethodField()
    category_label = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Project
        fields = [
            "id",
            "title",
            "slug",
            "category",
            "category_label",
            "city",
            "year",
            "area_sqft",
            "summary",
            "cover_url",
            "cover_alt",
            "is_featured",
        ]

    def get_cover_url(self, obj):
        return obj.cover_image.url if obj.cover_image else None


class ProjectDetailSerializer(ProjectListSerializer):
    images = ProjectImageSerializer(many=True, read_only=True)

    class Meta(ProjectListSerializer.Meta):
        fields = ProjectListSerializer.Meta.fields + ["description", "images"]


class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = ["id", "client_name", "city", "quote", "rating"]


class PostListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Post
        fields = ["id", "title", "slug", "excerpt", "city_focus", "published_at"]


class PostDetailSerializer(PostListSerializer):
    class Meta(PostListSerializer.Meta):
        fields = PostListSerializer.Meta.fields + ["body"]


class LeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = [
            "name",
            "email",
            "phone",
            "city",
            "project_type",
            "budget",
            "message",
            "source_path",
        ]

    def validate_message(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError("Please tell us a little more about your project.")
        return value
