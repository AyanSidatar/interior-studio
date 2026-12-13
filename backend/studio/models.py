import os
from io import BytesIO

from django.core.files.base import ContentFile
from django.db import models
from django.utils import timezone
from django.utils.text import slugify
from PIL import Image


def to_webp(uploaded, max_width=1600, quality=80):
    """Downscale and convert an upload to WebP.

    Oversized, uncompressed photos are the most common reason design portfolios
    load slowly, so every image is optimised once, at upload time.
    """
    img = Image.open(uploaded)
    img = img.convert("RGBA" if "A" in img.getbands() else "RGB")
    if img.width > max_width:
        height = round(img.height * max_width / img.width)
        img = img.resize((max_width, height), Image.LANCZOS)
    buffer = BytesIO()
    img.save(buffer, format="WEBP", quality=quality, method=6)
    stem = os.path.splitext(os.path.basename(uploaded.name))[0]
    return ContentFile(buffer.getvalue(), name=f"{stem}.webp")


def unique_slug(instance, source):
    base = slugify(source)[:180] or "item"
    slug, n = base, 2
    qs = type(instance).objects.exclude(pk=instance.pk)
    while qs.filter(slug=slug).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


class SiteSettings(models.Model):
    """Single-row model holding the studio's identity and clear value proposition."""

    studio_name = models.CharField(max_length=120, default="Your Studio")
    tagline = models.CharField(
        max_length=160,
        default="Warm, livable interiors designed around how you actually live",
        help_text="The headline on the home page. Be specific about who you serve.",
    )
    intro = models.TextField(
        default="Full-service interior design for homes and workspaces, from first concept to final styling.",
        help_text="Two or three sentences that explain what you offer.",
    )
    city = models.CharField(max_length=80, blank=True)
    service_area = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    address = models.CharField(max_length=255, blank=True)
    instagram_url = models.URLField(blank=True)
    hero_video = models.FileField(
        upload_to="site/video/",
        blank=True,
        help_text="Looping MP4 behind the home page hero. Keep it under 10 MB; a poster image is shown if empty.",
    )
    walkthrough_video = models.FileField(
        upload_to="site/video/",
        blank=True,
        help_text="MP4 that plays as you scroll through the walkthrough section. Use short clips with a keyframe every few frames.",
    )

    chat_enabled = models.BooleanField(
        default=True,
        help_text="Show the visitor chat on every page.",
    )
    chat_greeting = models.CharField(
        max_length=200,
        default="Hi! Ask me about our services, prices or projects.",
        help_text="The first message visitors see in the chat.",
    )

    class Meta:
        verbose_name = "site settings"
        verbose_name_plural = "site settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "Site settings"


class Service(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    summary = models.CharField(max_length=240)
    description = models.TextField(blank=True)
    starting_price = models.CharField(
        max_length=80,
        blank=True,
        help_text="For example: 'From ₹1,50,000' or 'Starts at ₹500 per sq ft'. Leave blank to hide.",
    )
    order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Project(models.Model):
    class Category(models.TextChoices):
        RESIDENTIAL = "residential", "Residential"
        KITCHEN_BATH = "kitchen-bath", "Kitchen & bath"
        COMMERCIAL = "commercial", "Commercial"
        HOSPITALITY = "hospitality", "Hospitality"
        RENOVATION = "renovation", "Renovation"

    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    category = models.CharField(max_length=20, choices=Category.choices)
    city = models.CharField(max_length=80, help_text="Used for filters and local SEO.")
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    area_sqft = models.PositiveIntegerField(null=True, blank=True)
    summary = models.CharField(max_length=240)
    description = models.TextField(blank=True)
    cover_image = models.ImageField(upload_to="projects/%Y/%m/", blank=True)
    cover_alt = models.CharField(
        max_length=200,
        help_text="Describe the photo for screen-reader users and search engines.",
    )
    is_featured = models.BooleanField(default=False)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.title)
        if self.cover_image and not self.cover_image._committed:
            self.cover_image = to_webp(self.cover_image.file)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class ProjectImage(models.Model):
    project = models.ForeignKey(Project, related_name="images", on_delete=models.CASCADE)
    image = models.ImageField(upload_to="projects/gallery/%Y/%m/")
    alt = models.CharField(max_length=200)
    caption = models.CharField(max_length=200, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def save(self, *args, **kwargs):
        if self.image and not self.image._committed:
            self.image = to_webp(self.image.file)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.project} · image {self.pk}"


class Testimonial(models.Model):
    client_name = models.CharField(max_length=120)
    city = models.CharField(max_length=80, blank=True)
    quote = models.TextField()
    rating = models.PositiveSmallIntegerField(default=5)
    project = models.ForeignKey(Project, null=True, blank=True, on_delete=models.SET_NULL)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.client_name} ({self.rating}/5)"


class Post(models.Model):
    """Journal / blog. Posts are scheduled with published_at so the site stays fresh."""

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    excerpt = models.CharField(max_length=300)
    body = models.TextField(help_text="Separate paragraphs with a blank line.")
    city_focus = models.CharField(max_length=80, blank=True, help_text="Optional local SEO topic.")
    published_at = models.DateTimeField(default=timezone.now)
    is_published = models.BooleanField(default=False)

    class Meta:
        ordering = ["-published_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.title)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class Lead(models.Model):
    class ProjectType(models.TextChoices):
        RESIDENTIAL = "residential", "Home / residential"
        KITCHEN_BATH = "kitchen-bath", "Kitchen or bathroom"
        COMMERCIAL = "commercial", "Office or commercial"
        HOSPITALITY = "hospitality", "Café, restaurant or hotel"
        RENOVATION = "renovation", "Renovation & remodel"
        NOT_SURE = "not-sure", "Not sure yet"

    class Budget(models.TextChoices):
        UNDER_2L = "under-2l", "Under ₹2 lakh"
        RANGE_2_5L = "2l-5l", "₹2–5 lakh"
        RANGE_5_15L = "5l-15l", "₹5–15 lakh"
        OVER_15L = "15l-plus", "₹15 lakh+"

    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=30, blank=True)
    city = models.CharField(max_length=80, blank=True)
    project_type = models.CharField(
        max_length=20, choices=ProjectType.choices, default=ProjectType.NOT_SURE
    )
    budget = models.CharField(max_length=20, choices=Budget.choices, blank=True, default="")
    message = models.TextField(max_length=2000)
    source_path = models.CharField(max_length=200, blank=True, help_text="Page the enquiry came from.")
    is_contacted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} <{self.email}>"
