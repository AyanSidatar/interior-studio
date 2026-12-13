# Interior Studio: Django + React website

A full-stack website for an interior design studio. It addresses the common problems found in interior design websites.

| Problem | How this project addresses it |
|---|---|
| Site doesn't match the quality of the work | Clean, editorial layout; high-quality photos with WebP optimisation at upload |
| Slow load and poor mobile experience | Images downscaled and converted to WebP; lazy loading; code-split React routes; responsive Tailwind layout; reduced-motion support |
| Weak search visibility | Per-page titles and meta descriptions; canonical URLs; `sitemap.xml`; `robots.txt`; JSON-LD structured data; local city tags on projects and posts |
| Unclear offer | Hero states the value proposition; dedicated Services page with service types and starting prices |
| Visitors don't get in touch | Enquiry form on the home page, project pages and contact page; email notification to the studio; "what happens next" steps |
| Confusing navigation | Clear main nav, mobile menu, skip link, and a persistent "Book a consultation" button |
| Stale blog | Journal with scheduled publishing (`published_at`), so posts go live on a set date |
| Accessibility gaps | Semantic HTML, labelled form fields, `aria-invalid` and error messages, focus styles, alt text required for every photo |
| Spam on enquiry forms | Rate limiting on the lead endpoint and a hidden honeypot field |

## Stack

- **Backend:** Python 3.13, Django 5, Django REST Framework, Pillow (image optimisation), WhiteNoise, django-cors-headers
- **Database:** SQLite for development, PostgreSQL in production (set `DATABASE_URL`)
- **Frontend:** React 18, React Router, react-helmet-async (SEO), Vite, Tailwind CSS v4
- **Tests:** Django `TestCase` (8 tests covering publishing rules, filters, sitemap, lead handling and spam protection)

## Run it locally

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo         # optional: loads sample content
python manage.py createsuperuser   # to use the admin at /admin/
python manage.py runserver
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                        # http://localhost:5173 (proxies /api to Django)
```

### 3. Tests

```bash
cd backend && python manage.py test studio
```

## Using the admin

Go to `/admin/` to:

- Edit the studio name, tagline, contact details and service area (**Site settings**)
- Add projects, then upload a cover photo and gallery images. Alt text is required.
- Mark projects as **featured** to show them on the home page
- Manage services and starting prices
- Publish testimonials and journal posts
- Track enquiries and mark them as contacted

## Production checklist

- Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS`
- Set `DATABASE_URL` to a PostgreSQL database
- Set `FRONTEND_URL` and `VITE_SITE_URL` to your real domain
- Configure `EMAIL_BACKEND` and SMTP settings so enquiry emails are delivered
- Run `npm run build` and serve `frontend/dist` from a CDN or static host
- Run Django behind gunicorn (`gunicorn config.wsgi`) and collect static files (`python manage.py collectstatic`)

## Project structure

```
backend/
  config/            Django settings and URL routing
  studio/
    models.py        Site settings, services, projects, images, testimonials, posts, leads
    serializers.py   API output and validation
    views.py         Public read-only endpoints and the lead endpoint
    seo.py           robots.txt and sitemap.xml
    admin.py         Admin configuration
    management/      seed_demo command
    tests.py         Automated tests
frontend/
  src/
    pages/           Home, Portfolio, ProjectDetail, Services, Journal, Post, Contact
    components/      Layout, LeadForm, ProjectCard, LazyImage, Seo, Testimonials
    api.js, hooks.js API client and data hook
```

## Visitor chat

A chat widget on every page answers visitor questions from the studio's own content (services, prices, published projects and journal posts). When a visitor asks to be contacted, the bot collects their details and saves an enquiry, which is emailed to the studio like the contact form.

**Admin switches (Site settings):** turn the chat on or off, and change the greeting message.

**Environment variables (never commit keys):**

| Variable | Purpose | Default |
|---|---|---|
| `LLM_API_KEY` | Gemini API key from Google AI Studio. Without it the chat replies "unavailable". | empty |
| `LLM_MODEL` | Gemini model name. Check Google's current model list before changing it. | `gemini-3.5-flash-lite` |
| `CHAT_RATE_LIMIT` | Per-visitor limit. | `30/hour` |
| `CHAT_DAILY_CAP` | Total chat requests per day, per server process. | `500` |

**Limits:** the bot only knows what is in the database, so keep service prices and project summaries up to date. The daily cap is kept in memory per process; use a shared cache such as Redis when running several workers.
