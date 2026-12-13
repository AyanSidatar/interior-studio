from urllib.error import URLError

from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import generics
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .chat import call_llm, clean_messages, parse_reply, system_prompt
from .models import Lead, Post, Project, Service, SiteSettings, Testimonial
from .serializers import (
    LeadSerializer,
    PostDetailSerializer,
    PostListSerializer,
    ProjectDetailSerializer,
    ProjectListSerializer,
    ServiceSerializer,
    SiteSettingsSerializer,
    TestimonialSerializer,
)


class StandardPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 48


class SiteSettingsView(generics.RetrieveAPIView):
    serializer_class = SiteSettingsSerializer

    def get_object(self):
        return SiteSettings.load()


class ServiceListView(generics.ListAPIView):
    serializer_class = ServiceSerializer
    queryset = Service.objects.filter(is_active=True)


class ProjectListView(generics.ListAPIView):
    serializer_class = ProjectListSerializer
    pagination_class = StandardPagination

    def get_queryset(self):
        params = self.request.query_params
        qs = Project.objects.filter(is_published=True)
        if params.get("category"):
            qs = qs.filter(category=params["category"])
        if params.get("city"):
            qs = qs.filter(city__iexact=params["city"])
        if params.get("featured") == "1":
            qs = qs.filter(is_featured=True)
        return qs


class ProjectDetailView(generics.RetrieveAPIView):
    serializer_class = ProjectDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return Project.objects.filter(is_published=True).prefetch_related("images")


class TestimonialListView(generics.ListAPIView):
    serializer_class = TestimonialSerializer

    def get_queryset(self):
        return Testimonial.objects.filter(is_published=True)[:12]


class PostListView(generics.ListAPIView):
    serializer_class = PostListSerializer
    pagination_class = StandardPagination

    def get_queryset(self):
        return Post.objects.filter(is_published=True, published_at__lte=timezone.now())


class PostDetailView(generics.RetrieveAPIView):
    serializer_class = PostDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return Post.objects.filter(is_published=True, published_at__lte=timezone.now())


class LeadCreateView(generics.CreateAPIView):
    """Public enquiry form. Rate-limited, with a honeypot field against bots."""

    serializer_class = LeadSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "leads"

    def create(self, request, *args, **kwargs):
        # Real visitors never see the hidden 'website' field. Bots fill it in.
        # Pretend success so the bot learns nothing.
        if request.data.get("website"):
            return Response({"detail": "Thanks! We'll be in touch."}, status=201)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lead = serializer.save()
        notify_studio(lead)
        return Response(
            {"detail": "Thanks! A designer will reply within one business day."},
            status=201,
        )


def notify_studio(lead):
    recipient = SiteSettings.load().email or settings.DEFAULT_FROM_EMAIL
    send_mail(
        subject=f"New enquiry from {lead.name}",
        message=(
            f"Name: {lead.name}\n"
            f"Email: {lead.email}\n"
            f"Phone: {lead.phone or '-'}\n"
            f"City: {lead.city or '-'}\n"
            f"Project: {lead.get_project_type_display()}\n"
            f"Budget: {lead.get_budget_display() if lead.budget else '-'}\n"
            f"Page: {lead.source_path or '-'}\n\n"
            f"{lead.message}\n"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[recipient],
        fail_silently=True,
    )


class ChatView(APIView):
    """Visitor chat. Rate-limited per visitor, with a daily cap across all visitors."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "chat"

    def post(self, request):
        site = SiteSettings.load()
        if not site.chat_enabled:
            return Response({"detail": "Chat is currently offline. Please use the contact form."}, status=503)

        raw = request.data.get("messages")
        if not isinstance(raw, list) or not raw or not all(isinstance(m, dict) for m in raw):
            return Response({"detail": "Send a list of messages."}, status=400)
        messages = clean_messages(raw)
        if not messages or messages[-1]["role"] != "user":
            return Response({"detail": "Send a message to start."}, status=400)

        # shortcut: the cache is per process, so the cap is per worker; move to Redis when running several workers
        day_key = f"chat-count:{timezone.now():%Y-%m-%d}"
        cache.add(day_key, 0, 86400)
        if cache.incr(day_key) > settings.CHAT_DAILY_CAP:
            return Response({"detail": "Chat is busy today. Please use the contact form."}, status=429)

        try:
            text = call_llm(system_prompt(site), messages)
        except (URLError, KeyError, ValueError, IndexError):
            return Response({"detail": "Chat is unavailable right now. Please try again later."}, status=503)

        result = parse_reply(text)
        lead_saved = False
        if result["lead"] is not None:
            serializer = LeadSerializer(data={**result["lead"], "source_path": "chat"})
            if serializer.is_valid():
                notify_studio(serializer.save())
                lead_saved = True
            else:
                result["reply"] = (
                    "I'd be glad to pass this on. Could you check your email address "
                    "and tell me a little more about your project?"
                )
        return Response({"reply": result["reply"], "lead_saved": lead_saved})
