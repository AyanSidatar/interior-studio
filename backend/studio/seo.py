from xml.sax.saxutils import escape

from django.conf import settings
from django.http import HttpResponse
from django.utils import timezone

from .models import Post, Project


def robots_txt(request):
    base = settings.FRONTEND_URL.rstrip("/")
    body = "\n".join(
        [
            "User-agent: *",
            "Allow: /",
            f"Sitemap: {base}/sitemap.xml",
        ]
    )
    return HttpResponse(body + "\n", content_type="text/plain")


def sitemap_xml(request):
    base = settings.FRONTEND_URL.rstrip("/")
    urls = [
        f"{base}/",
        f"{base}/portfolio",
        f"{base}/services",
        f"{base}/journal",
        f"{base}/contact",
    ]
    urls += [
        f"{base}/portfolio/{slug}"
        for slug in Project.objects.filter(is_published=True).values_list("slug", flat=True)
    ]
    urls += [
        f"{base}/journal/{slug}"
        for slug in Post.objects.filter(
            is_published=True, published_at__lte=timezone.now()
        ).values_list("slug", flat=True)
    ]

    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    lines += [f"  <url><loc>{escape(url)}</loc></url>" for url in urls]
    lines.append("</urlset>")
    return HttpResponse("\n".join(lines), content_type="application/xml")
