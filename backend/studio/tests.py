from datetime import timedelta

from django.core import mail
from django.test import TestCase
from django.utils import timezone

from .models import Lead, Post, Project, SiteSettings


class PublicApiTests(TestCase):
    def setUp(self):
        Project.objects.create(
            title="Published Flat", category="residential", city="Mumbai",
            summary="A flat.", cover_alt="Flat", is_published=True,
        )
        Project.objects.create(
            title="Hidden Draft", category="residential", city="Mumbai",
            summary="A draft.", cover_alt="Draft", is_published=False,
        )
        Project.objects.create(
            title="Published Café", category="hospitality", city="Pune",
            summary="A café.", cover_alt="Café", is_published=True,
        )

    def test_only_published_projects_are_listed(self):
        res = self.client.get("/api/projects/")
        self.assertEqual(res.status_code, 200)
        titles = {p["title"] for p in res.json()["results"]}
        self.assertEqual(titles, {"Published Flat", "Published Café"})

    def test_category_filter(self):
        res = self.client.get("/api/projects/?category=hospitality")
        self.assertEqual([p["title"] for p in res.json()["results"]], ["Published Café"])

    def test_future_posts_are_hidden(self):
        Post.objects.create(
            title="Future post", excerpt="Soon.", body="Soon.",
            published_at=timezone.now() + timedelta(days=3), is_published=True,
        )
        res = self.client.get("/api/posts/")
        self.assertEqual(res.json()["results"], [])

    def test_site_settings_endpoint(self):
        SiteSettings.load()
        res = self.client.get("/api/site/")
        self.assertEqual(res.status_code, 200)
        self.assertIn("tagline", res.json())

    def test_sitemap_contains_published_project(self):
        res = self.client.get("/sitemap.xml")
        self.assertContains(res, "/portfolio/published-flat")
        self.assertNotContains(res, "hidden-draft")


class LeadTests(TestCase):
    payload = {
        "name": "Asha Patel",
        "email": "asha@example.com",
        "message": "We are renovating a 2BHK and need help with the kitchen.",
        "project_type": "kitchen-bath",
    }

    def test_lead_is_saved_and_studio_notified(self):
        res = self.client.post("/api/leads/", self.payload, content_type="application/json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Lead.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)

    def test_honeypot_silently_discards_bots(self):
        data = {**self.payload, "website": "http://spam.example"}
        res = self.client.post("/api/leads/", data, content_type="application/json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Lead.objects.count(), 0)

    def test_invalid_lead_is_rejected(self):
        res = self.client.post(
            "/api/leads/", {"name": "", "email": "not-an-email", "message": "hi"},
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("name", res.json())
        self.assertIn("email", res.json())
