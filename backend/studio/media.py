"""Development media serving with HTTP Range support.

Django's built-in static serve ignores Range requests, so browsers cannot seek
inside videos (the scroll-scrubbed walkthrough depends on seeking). Production
should serve media from the web server or CDN; this is only for local runs.
"""
import mimetypes
import re
from pathlib import Path

from django.conf import settings
from django.http import Http404, HttpResponse, HttpResponseNotModified
from django.utils.http import http_date

RANGE_RE = re.compile(r"bytes=(\d*)-(\d*)")


def serve_media(request, path):
    root = Path(settings.MEDIA_ROOT).resolve()
    target = (root / path).resolve()
    if root not in target.parents or not target.is_file():
        raise Http404("Not found")

    size = target.stat().st_size
    ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
    common = {"Accept-Ranges": "bytes", "Last-Modified": http_date(target.stat().st_mtime)}
    range_header = request.headers.get("Range")

    if range_header:
        match = RANGE_RE.match(range_header.strip())
        if not match:
            return HttpResponse(status=416, headers={"Content-Range": f"bytes */{size}"})
        start_s, end_s = match.groups()
        if start_s == "" and end_s == "":
            return HttpResponse(status=416, headers={"Content-Range": f"bytes */{size}"})
        if start_s == "":  # suffix range: last N bytes
            start = max(size - int(end_s), 0)
            end = size - 1
        else:
            start = int(start_s)
            end = int(end_s) if end_s else size - 1
            end = min(end, size - 1)
        if start > end or start >= size:
            return HttpResponse(status=416, headers={"Content-Range": f"bytes */{size}"})
        with target.open("rb") as fh:
            fh.seek(start)
            data = fh.read(end - start + 1)
        response = HttpResponse(data, status=206, content_type=ctype)
        response["Content-Range"] = f"bytes {start}-{end}/{size}"
    else:
        response = HttpResponse(target.read_bytes(), content_type=ctype)
    response["Content-Length"] = str(len(response.content))
    for key, value in common.items():
        response[key] = value
    return response
