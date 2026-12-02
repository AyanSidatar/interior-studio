from pathlib import Path
from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from studio.demo_art import ensure_demo_images, ensure_demo_videos
from studio.models import Post, Project, ProjectImage, Service, SiteSettings, Testimonial

PROJECTS = [
    {
        "title": "Bandra Family Apartment",
        "category": Project.Category.RESIDENTIAL,
        "year": 2025,
        "area_sqft": 1450,
        "summary": "A 3-bedroom flat reorganised around shared family time.",
        "description": (
            "The clients wanted fewer rooms that felt more used. We opened the living area, "
            "added a reading nook and built storage into every wall.\n\n"
            "Warm timber and limewash finishes keep the palette calm, and the furniture "
            "was chosen to be pet-friendly and easy to clean."
        ),
        "cover_alt": "Bright living room with a timber sofa, rug and floor lamp",
        "is_featured": True,
        "cover": "living-1",
        "gallery": ["living-2", "kitchen-1"],
    },
    {
        "title": "Koregaon Park Modular Kitchen",
        "category": Project.Category.KITCHEN_BATH,
        "year": 2025,
        "area_sqft": 180,
        "summary": "A galley kitchen that now fits a full working household.",
        "description": (
            "We rebuilt the workflow first, then the look. Pull-out pantry units and an "
            "integrated appliance wall cleared the counters without hiding the warm oak accents."
        ),
        "cover_alt": "Modern kitchen with oak cabinets and pendant lights over an island",
        "is_featured": True,
        "cover": "kitchen-1",
        "gallery": ["kitchen-2", "office-2"],
    },
    {
        "title": "Indiranagar Co-working Floor",
        "category": Project.Category.COMMERCIAL,
        "year": 2024,
        "area_sqft": 4200,
        "summary": "A flexible office floor with quiet rooms and open collaboration zones.",
        "description": (
            "Acoustic panels, daylight-friendly lighting and planted corners help people "
            "focus without feeling boxed in."
        ),
        "cover_alt": "Open office with timber slat walls, desks and linear ceiling lights",
        "is_featured": True,
        "cover": "office-1",
        "gallery": ["office-2", "cafe-2"],
    },
    {
        "title": "Juhu Boutique Café",
        "category": Project.Category.HOSPITALITY,
        "year": 2024,
        "area_sqft": 900,
        "summary": "A café interior designed for lingering and easy turnover.",
        "description": (
            "Terracotta banquettes, a visible bakery counter and a sound-soft ceiling make "
            "the space feel busy but never loud."
        ),
        "cover_alt": "Café with an arched tiled wall, bar counter and pendant lights",
        "is_featured": False,
        "cover": "cafe-1",
        "gallery": ["cafe-2", "living-2"],
    },
]


class Command(BaseCommand):
    help = "Load demo content and demo images so the site looks complete. Safe to run more than once."

    def handle(self, *args, **options):
        ensure_demo_images()
        videos = ensure_demo_videos()

        site = SiteSettings.load()
        site.studio_name = "Ember & Oak Interiors"
        site.tagline = "Warm, livable interiors for modern family homes"
        site.intro = (
            "We design homes around how families actually live: clear layouts, "
            "durable materials and a palette that gets better with age. "
            "Book a free 20-minute call to see how we can help."
        )
        site.city = "Mumbai"
        site.service_area = "Mumbai and Pune, with remote e-design across India"
        site.phone = "+91 98765 43210"
        site.email = "hello@emberandoak.example"
        site.address = "Studio 4, Linking Road, Bandra West, Mumbai"
        # Prefer the client's own films when they're in media/demo; otherwise the generated ones.
        demo_dir = Path(settings.MEDIA_ROOT) / "demo"
        hero = "demo/hero-main.mp4" if (demo_dir / "hero-main.mp4").exists() else videos.get("hero")
        walk = "demo/walkthrough-scan.mp4" if (demo_dir / "walkthrough-scan.mp4").exists() else videos.get("walkthrough")
        if hero:
            site.hero_video.name = hero
        if walk:
            site.walkthrough_video.name = walk
        site.save()

        services = [
            ("Full-home design", "From concept boards to final styling, handled end to end.", "From ₹1,50,000", 1),
            ("Kitchen & bath", "Layouts, cabinetry and fixtures that suit daily routines.", "From ₹75,000", 2),
            ("E-design", "Professional plans and shopping lists you can take on yourself.", "From ₹25,000", 3),
            ("Commercial & office", "Workspaces that support focus, meetings and wellbeing.", "On request", 4),
        ]
        for name, summary, price, order in services:
            Service.objects.update_or_create(
                name=name,
                defaults={"summary": summary, "starting_price": price, "order": order, "is_active": True},
            )

        for data in PROJECTS:
            cover = data.pop("cover")
            gallery = data.pop("gallery")
            project, _ = Project.objects.update_or_create(
                title=data["title"],
                defaults={**data, "city": "Mumbai", "is_published": True, "cover_image": f"demo/{cover}.webp"},
            )
            for i, name in enumerate(gallery):
                ProjectImage.objects.update_or_create(
                    project=project,
                    order=i,
                    defaults={
                        "image": f"demo/{name}.webp",
                        "alt": f"{project.title}, detail view {i + 1}",
                        "caption": "Detail view",
                    },
                )

        testimonials = [
            ("Priya S.", "Mumbai", "They listened carefully and delivered a home that feels like us, on time and on budget.", 5),
            ("Rahul & Meera", "Pune", "Our kitchen went from frustrating to our favourite room. The plans were clear from day one.", 5),
            ("Anita Rao", "Mumbai", "E-design was exactly what we needed. Professional results without the full-service price.", 5),
        ]
        for name, city, quote, rating in testimonials:
            Testimonial.objects.update_or_create(
                client_name=name,
                defaults={"city": city, "quote": quote, "rating": rating, "is_published": True},
            )

        now = timezone.now()
        posts = [
            (
                "How much does an interior designer cost in Mumbai?",
                "A practical breakdown of fees, what drives the price, and how to compare quotes.",
                "Mumbai",
                now - timedelta(days=10),
                "Interior design fees vary with scope, size and finish level, so comparing quotes is harder than it should be.\n\n"
                "Most studios charge either a percentage of the project cost, a per-square-foot rate, or a fixed fee for each phase.\n\n"
                "When you compare quotes, check what is included: concept boards, drawings, procurement, site supervision and styling.",
            ),
            (
                "Five small changes that make a flat feel bigger",
                "Lighting, colour and storage tricks that work in compact homes.",
                "",
                now - timedelta(days=3),
                "Small homes feel larger when light reaches the corners. Layered lighting does more than one bright ceiling light.\n\n"
                "Keep wall colours in one family to reduce visual breaks. Built-in storage up to the ceiling removes clutter.\n\n"
                "Finally, choose furniture with visible legs to let the floor run underneath.",
            ),
        ]
        for title, excerpt, city_focus, published_at, body in posts:
            Post.objects.update_or_create(
                title=title,
                defaults={
                    "excerpt": excerpt,
                    "city_focus": city_focus,
                    "published_at": published_at,
                    "body": body,
                    "is_published": True,
                },
            )

        self.stdout.write(self.style.SUCCESS("Demo content and images loaded."))
