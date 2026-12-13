from django.urls import path

from . import views

urlpatterns = [
    path("site/", views.SiteSettingsView.as_view(), name="site"),
    path("services/", views.ServiceListView.as_view(), name="services"),
    path("projects/", views.ProjectListView.as_view(), name="projects"),
    path("projects/<slug:slug>/", views.ProjectDetailView.as_view(), name="project-detail"),
    path("testimonials/", views.TestimonialListView.as_view(), name="testimonials"),
    path("posts/", views.PostListView.as_view(), name="posts"),
    path("posts/<slug:slug>/", views.PostDetailView.as_view(), name="post-detail"),
    path("leads/", views.LeadCreateView.as_view(), name="leads"),
    path("chat/", views.ChatView.as_view(), name="chat"),
]
