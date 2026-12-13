import json
from datetime import timedelta
from unittest.mock import patch
from urllib.error import URLError

from django.core import mail
from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone

from .chat import clean_messages, parse_reply
from .models import Lead, Post, Project, Service, SiteSettings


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



class ChatTests(TestCase):
    def setUp(self):
        cache.clear()
        Service.objects.create(name="Full Home Design", summary="Concept to styling.", starting_price="₹3 lakh")
        Project.objects.create(
            title="Hidden Draft", category="residential", city="Mumbai",
            summary="Secret draft.", cover_alt="x", is_published=False,
        )
        Project.objects.create(
            title="Published Flat", category="residential", city="Mumbai",
            summary="A flat.", cover_alt="x", is_published=True,
        )

    def ask(self, messages, llm_text=None):
        reply = llm_text or json.dumps({"reply": "Sure!", "lead": None})
        with patch("studio.views.call_llm", return_value=reply) as llm:
            res = self.client.post("/api/chat/", {"messages": messages}, content_type="application/json")
        return res, llm

    def test_prompt_contains_only_published_content(self):
        _, llm = self.ask([{"role": "user", "content": "What do you offer?"}])
        system = llm.call_args.args[0]
        self.assertIn("Full Home Design", system)
        self.assertIn("Published Flat", system)
        self.assertNotIn("Hidden Draft", system)

    def test_plain_reply_is_returned(self):
        res, _ = self.ask([{"role": "user", "content": "Hello there"}])
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"reply": "Sure!", "lead_saved": False})

    def test_valid_lead_is_saved_and_emailed(self):
        lead = {"name": "Asha", "email": "asha@example.com", "project_type": "residential",
                "budget": "5l-15l", "message": "We want to redo our 2BHK living room."}
        res, _ = self.ask(
            [{"role": "user", "content": "Please call me"}],
            llm_text=json.dumps({"reply": "Thanks Asha!", "lead": lead}),
        )
        self.assertTrue(res.json()["lead_saved"])
        self.assertEqual(Lead.objects.get().source_path, "chat")
        self.assertEqual(len(mail.outbox), 1)

    def test_invalid_lead_is_not_saved_and_visitor_is_asked_again(self):
        lead = {"name": "Asha", "email": "not-an-email", "message": "Short"}
        res, _ = self.ask(
            [{"role": "user", "content": "Book me"}],
            llm_text=json.dumps({"reply": "Great!", "lead": lead}),
        )
        self.assertFalse(res.json()["lead_saved"])
        self.assertIn("check your email", res.json()["reply"])
        self.assertEqual(Lead.objects.count(), 0)

    def test_disabled_chat_returns_503_and_calls_no_llm(self):
        site = SiteSettings.load()
        site.chat_enabled = False
        site.save()
        res, llm = self.ask([{"role": "user", "content": "Hi"}])
        self.assertEqual(res.status_code, 503)
        llm.assert_not_called()

    def test_daily_cap_blocks_after_limit(self):
        with self.settings(CHAT_DAILY_CAP=1):
            self.ask([{"role": "user", "content": "First"}])
            res, llm = self.ask([{"role": "user", "content": "Second"}])
        self.assertEqual(res.status_code, 429)
        llm.assert_not_called()

    def test_llm_failure_returns_503(self):
        with patch("studio.views.call_llm", side_effect=URLError("down")):
            res = self.client.post("/api/chat/", {"messages": [{"role": "user", "content": "Hi"}]}, content_type="application/json")
        self.assertEqual(res.status_code, 503)

    def test_last_message_must_be_from_user(self):
        res, _ = self.ask([{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"}])
        self.assertEqual(res.status_code, 400)

    def test_history_is_trimmed_and_capped(self):
        raw = [{"role": "user" if i % 2 == 0 else "assistant", "content": "x" * 5000} for i in range(14)]
        msgs = clean_messages(raw)
        self.assertLessEqual(len(msgs), 10)
        self.assertEqual(msgs[0]["role"], "user")
        self.assertTrue(all(len(m["content"]) <= 1000 for m in msgs))

    def test_plain_text_reply_falls_back(self):
        self.assertEqual(parse_reply("Just text")["reply"], "Just text")
        fenced = parse_reply('```json\n{"reply": "Hi", "lead": null}\n```')
        self.assertEqual(fenced, {"reply": "Hi", "lead": None})
