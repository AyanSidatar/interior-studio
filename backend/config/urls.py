from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path

from studio.media import serve_media
from studio.seo import robots_txt, sitemap_xml

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("studio.urls")),
    path("robots.txt", robots_txt),
    path("sitemap.xml", sitemap_xml),
] + [re_path(rf"^{settings.MEDIA_URL.lstrip('/')}(?P<path>.*)$", serve_media)]  # shortcut: Django serves media itself, fine for a portfolio; move uploads to object storage for real traffic
