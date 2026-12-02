"""Generates demo interior illustrations so the site looks finished before real photos are uploaded.

These are procedurally drawn scenes, not photographs. Replace them with real project
photos in the admin when you have them.
"""

from pathlib import Path

from django.conf import settings
from PIL import Image, ImageDraw, ImageFilter, ImageOps

W, H = 1600, 1100
HORIZON = 640
VP = (W // 2, HORIZON - 60)
INK = (40, 34, 30)
STONE = (236, 232, 224)

PALETTES = {
    1: dict(  # warm
        wall_top=(238, 224, 206), wall_bot=(216, 194, 166),
        floor=(170, 120, 82), floor_dark=(122, 82, 54),
        fabric=(128, 92, 70), fabric2=(196, 150, 110), accent=(184, 102, 74),
        wood=(146, 98, 62), plant=(84, 118, 78), light=(255, 224, 170),
        rug=(206, 170, 130), stone=STONE, screen=(150, 190, 200),
    ),
    2: dict(  # cool
        wall_top=(230, 236, 234), wall_bot=(196, 208, 206),
        floor=(182, 166, 146), floor_dark=(140, 124, 106),
        fabric=(92, 112, 118), fabric2=(160, 180, 178), accent=(64, 96, 108),
        wood=(164, 128, 98), plant=(70, 112, 92), light=(226, 242, 255),
        rug=(190, 196, 190), stone=(244, 244, 240), screen=(130, 180, 200),
    ),
}


def box(*values):
    return [int(round(v)) for v in values]


def shade(color, delta):
    return tuple(max(0, min(255, c + delta)) for c in color)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgrad(d, x0, y0, x1, y1, top, bottom):
    span = max(1, y1 - y0 - 1)
    for y in range(y0, y1):
        d.line([(x0, y), (x1, y)], fill=mix(top, bottom, (y - y0) / span))


def glow(img, cx, cy, radius, color, alpha=0.4):
    """Soft light spill, painted in place."""
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse(box(cx - radius, cy - radius, cx + radius, cy + radius), fill=int(255 * alpha))
    mask = mask.filter(ImageFilter.GaussianBlur(max(2, radius // 2)))
    img.paste(Image.composite(Image.new("RGB", img.size, color), img, mask))


def shadow(img, x0, y0, x1, y1, strength=70):
    """Soft contact shadow under furniture, painted in place."""
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse(box(x0, y0, x1, y1), fill=strength)
    mask = mask.filter(ImageFilter.GaussianBlur(20))
    img.paste(Image.composite(Image.new("RGB", img.size, (30, 20, 14)), img, mask))


def room(img, p):
    d = ImageDraw.Draw(img)
    vgrad(d, 0, 0, W, HORIZON, p["wall_top"], p["wall_bot"])
    vgrad(d, 0, HORIZON, W, H, p["floor"], p["floor_dark"])
    seam = shade(p["floor_dark"], -24)
    t = (H - HORIZON) / (H - VP[1])
    for i in range(-14, 30):
        fx = W // 2 + i * 120
        hx = fx + (VP[0] - fx) * t
        d.line([(fx, H), (hx, HORIZON)], fill=seam, width=2)
    for k in range(1, 10):
        y = HORIZON + int((H - HORIZON) * (k / 10) ** 1.7)
        d.line([(0, y), (W, y)], fill=seam, width=2)
    d.rectangle(box(0, HORIZON - 16, W, HORIZON + 2), fill=shade(p["wall_bot"], -30))


def window(img, x0, y0, x1, y1):
    d = ImageDraw.Draw(img)
    vgrad(d, x0, y0, x1, y1, (247, 251, 255), (190, 218, 238))
    frame = (250, 248, 242)
    mx, my = (x0 + x1) // 2, (y0 + y1) // 2
    d.line([(mx, y0), (mx, y1)], fill=frame, width=14)
    d.line([(x0, my), (x1, my)], fill=frame, width=14)
    d.rectangle(box(x0, y0, x1, y1), outline=frame, width=22)
    glow(img, mx, y1, 380, (255, 240, 210), 0.22)


def art(d, x0, y0, x1, y1, c1, c2, c3):
    d.rectangle(box(x0 - 8, y0 - 8, x1 + 8, y1 + 8), fill=INK)
    d.rectangle(box(x0, y0, x1, y1), fill=c1)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    rw, rh = (x1 - x0) // 3, (y1 - y0) // 3
    d.ellipse(box(cx - rw, cy - rh - 20, cx + rw, cy + rh - 20), fill=c2)
    d.rectangle(box(x0 + 20, y1 - 70, x1 - 20, y1 - 24), fill=c3)


def rug(d, x0, y0, x1, y1, color):
    d.rounded_rectangle(box(x0, y0, x1, y1), radius=60, fill=color)
    d.rounded_rectangle(box(x0 + 30, y0 + 30, x1 - 30, y1 - 30), radius=50, outline=shade(color, -22), width=6)


def sofa(d, x, y, w, h, color, cushion):
    d.rounded_rectangle(box(x, y, x + w, y + h * 0.62), radius=40, fill=shade(color, 6))
    d.rounded_rectangle(box(x - 46, y + h * 0.45, x + w + 46, y + h), radius=46, fill=color)
    cw = (w - 80) // 3
    for i in range(3):
        cx0 = x + 40 + i * cw
        d.rounded_rectangle(box(cx0 + 8, y + h * 0.5, cx0 + cw - 8, y + h * 0.82), radius=26, fill=cushion)


def table(d, x, y, w, h, wood):
    for lx in (x + 40, x + w - 60):
        d.rectangle(box(lx, y + h, lx + 16, y + h + 120), fill=shade(wood, -34))
    d.rounded_rectangle(box(x, y, x + w, y + h), radius=14, fill=wood)


def plant(d, x, base, s, pot, leaf):
    top = base - s * 0.4
    d.rounded_rectangle(box(x - s * 0.36, top, x + s * 0.36, base), radius=10, fill=pot)
    for dx, dy, r in [(0, -0.7, 0.42), (-0.32, -0.4, 0.34), (0.32, -0.45, 0.36), (-0.1, -1.0, 0.3), (0.22, -0.95, 0.28)]:
        cx, cy = x + dx * s, top + dy * s
        d.ellipse(box(cx - r * s, cy - r * s, cx + r * s, cy + r * s), fill=leaf)


def floor_lamp(img, d, x, base, top, shade_color, light):
    d.line([(x, top + 80), (x, base)], fill=INK, width=10)
    d.ellipse(box(x - 46, base - 12, x + 46, base + 14), fill=INK)
    glow(img, x, top + 70, 280, light, 0.5)
    d.polygon([(x - 80, top + 80), (x + 80, top + 80), (x + 46, top), (x - 46, top)], fill=shade_color)


def pendant(img, d, x, y, color, light):
    d.line([(x, 0), (x, y)], fill=INK, width=3)
    glow(img, x, y + 86, 170, light, 0.42)
    d.polygon([(x - 56, y + 70), (x + 56, y + 70), (x + 22, y), (x - 22, y)], fill=color)
    d.ellipse(box(x - 16, y + 62, x + 16, y + 82), fill=(255, 246, 220))


def cabinets(d, x0, y0, x1, y1, color):
    d.rectangle(box(x0, y0, x1, y1), fill=color)
    step = 240
    for x in range(x0 + step, x1, step):
        d.line([(x, y0), (x, y1)], fill=shade(color, -30), width=6)
    for x in range(x0, x1, step):
        mid = x + step // 2
        d.rounded_rectangle(box(mid - 40, y0 + 20, mid + 40, y0 + 28), radius=4, fill=shade(color, 60))


def desk(d, x, y, w, p):
    d.rounded_rectangle(box(x, y, x + w, y + 40), radius=8, fill=p["wood"])
    d.rectangle(box(x + 20, y + 40, x + 40, y + 200), fill=shade(p["wood"], -40))
    d.rectangle(box(x + w - 40, y + 40, x + w - 20, y + 200), fill=shade(p["wood"], -40))
    mx = x + w // 2 - 110
    d.rectangle(box(mx, y - 180, mx + 220, y - 30), fill=(34, 36, 40))
    d.rectangle(box(mx + 14, y - 166, mx + 206, y - 44), fill=p["screen"])
    d.rectangle(box(mx + 100, y - 30, mx + 120, y - 6), fill=(34, 36, 40))
    cx = x + w // 2 - 60
    d.rounded_rectangle(box(cx + 10, y + 150, cx + 120, y + 230), radius=30, fill=shade(p["fabric"], 10))
    d.rounded_rectangle(box(cx, y + 230, cx + 130, y + 262), radius=18, fill=p["fabric"])


def living(img, p):
    room(img, p)
    window(img, 1040, 110, 1440, 520)
    d = ImageDraw.Draw(img)
    art(d, 250, 170, 520, 430, p["accent"], p["fabric2"], p["plant"])
    rug(d, 330, 700, 1270, 1060, p["rug"])
    shadow(img, 430, 590, 1190, 650)
    d = ImageDraw.Draw(img)
    sofa(d, 470, 420, 680, 190, p["fabric"], p["fabric2"])
    table(d, 640, 700, 360, 90, p["wood"])
    plant(d, 190, 900, 260, p["stone"], p["plant"])
    floor_lamp(img, d, 1290, 920, 300, p["fabric2"], p["light"])


def kitchen(img, p):
    room(img, p)
    d = ImageDraw.Draw(img)
    stone = p["stone"]
    d.rectangle(box(90, 330, 1510, 440), fill=mix(stone, p["wall_top"], 0.3))
    for x in range(90, 1510, 60):
        d.line([(x, 330), (x, 440)], fill=shade(stone, -28), width=2)
    for y in range(330, 440, 55):
        d.line([(90, y), (1510, y)], fill=shade(stone, -28), width=2)
    cabinets(d, 90, 120, 1510, 330, p["wood"])
    d.rectangle(box(80, 440, 1520, 474), fill=stone)
    cabinets(d, 90, 474, 1510, 640, shade(p["wood"], -12))
    shadow(img, 380, 880, 1220, 930)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box(420, 770, 1180, 900), radius=18, fill=shade(p["wood"], -20))
    d.rounded_rectangle(box(400, 730, 1200, 772), radius=14, fill=stone)
    for x in (520, 800, 1080):
        d.ellipse(box(x - 44, 920, x + 44, 960), fill=shade(p["wood"], -40))
        d.rectangle(box(x - 6, 960, x + 6, 1010), fill=shade(p["wood"], -60))
    for x in (520, 800, 1080):
        pendant(img, d, x, 520, p["accent"], p["light"])
    d = ImageDraw.Draw(img)
    plant(d, 1440, 436, 130, p["accent"], p["plant"])


def office(img, p):
    room(img, p)
    d = ImageDraw.Draw(img)
    d.rectangle(box(160, 110, 1440, 600), fill=p["wood"])
    for x in range(160, 1440, 26):
        tone = -26 if (x // 26) % 2 else 10
        d.line([(x, 110), (x, 600)], fill=shade(p["wood"], tone), width=12)
    d.rectangle(box(200, 30, 760, 44), fill=(252, 250, 244))
    d.rectangle(box(840, 30, 1400, 44), fill=(252, 250, 244))
    glow(img, 480, 60, 420, p["light"], 0.3)
    glow(img, 1120, 60, 420, p["light"], 0.3)
    d = ImageDraw.Draw(img)
    desk(d, 200, 700, 560, p)
    desk(d, 840, 700, 560, p)
    plant(d, 110, 900, 240, p["stone"], p["plant"])
    plant(d, 1490, 880, 220, p["stone"], p["plant"])


def cafe(img, p):
    room(img, p)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box(280, 90, 1320, 640), radius=260, fill=mix(p["accent"], p["wall_top"], 0.5))
    for x in range(310, 1290, 70):
        for y in range(130, 600, 70):
            d.rectangle(box(x, y, x + 62, y + 62), fill=shade(p["accent"], -8))
    d.rectangle(box(480, 270, 1120, 286), fill=p["wood"])
    bottles = [(184, 102, 74), (84, 118, 78), (226, 170, 90), (120, 90, 70)]
    for i, x in enumerate(range(500, 1110, 46)):
        h = 60 + (i * 17) % 40
        d.rounded_rectangle(box(x, 286 - h, x + 26, 286), radius=6, fill=bottles[i % len(bottles)])
    d.rectangle(box(420, 520, 1180, 600), fill=p["wood"])
    d.rectangle(box(420, 600, 1180, 640), fill=shade(p["wood"], -24))
    for x in (560, 800, 1040):
        pendant(img, d, x, 330, p["fabric2"], p["light"])
    d = ImageDraw.Draw(img)
    for cx in (520, 1080):
        shadow(img, cx - 120, 860, cx + 120, 890)
        d = ImageDraw.Draw(img)
        d.rounded_rectangle(box(cx - 190, 800, cx - 130, 860), radius=18, fill=p["fabric"])
        d.rounded_rectangle(box(cx + 130, 800, cx + 190, 860), radius=18, fill=p["fabric"])
        d.ellipse(box(cx - 115, 780, cx + 115, 830), fill=p["wood"])
        d.rectangle(box(cx - 8, 830, cx + 8, 900), fill=shade(p["wood"], -30))
        d.ellipse(box(cx - 60, 890, cx + 60, 910), fill=shade(p["wood"], -30))


def finish(img):
    img = img.filter(ImageFilter.GaussianBlur(0.8))
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse(box(-W * 0.15, -H * 0.15, W * 1.15, H * 1.15), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(220))
    return Image.composite(img, Image.new("RGB", img.size, (18, 13, 10)), mask)


# name -> (drawing function, palette number, mirror the layout)
SCENES = {
    "living-1": (living, 1, False),
    "living-2": (living, 2, True),
    "kitchen-1": (kitchen, 1, False),
    "kitchen-2": (kitchen, 2, True),
    "office-1": (office, 1, False),
    "office-2": (office, 2, True),
    "cafe-1": (cafe, 1, False),
    "cafe-2": (cafe, 2, True),
}


def render(name):
    fn, palette, flip = SCENES[name]
    img = Image.new("RGB", (W, H))
    fn(img, PALETTES[palette])
    if flip:
        img = ImageOps.mirror(img)
    return finish(img)


def ensure_demo_images():
    """Create any missing demo images in MEDIA_ROOT/demo and return their storage names."""
    out = Path(settings.MEDIA_ROOT) / "demo"
    out.mkdir(parents=True, exist_ok=True)
    names = []
    for name in SCENES:
        path = out / f"{name}.webp"
        if not path.exists():
            render(name).save(path, "WEBP", quality=82, method=6)
        names.append(f"demo/{name}.webp")
    return names


def _run_ffmpeg(args):
    import shutil
    import subprocess

    exe = shutil.which("ffmpeg")
    if not exe:
        return False
    subprocess.run([exe, "-y", "-loglevel", "error", *args], check=True)
    return True


def ensure_demo_videos():
    """Create looping hero and scroll-scrubbed walkthrough videos with ffmpeg.

    Returns a dict of storage names. Missing ffmpeg is not an error: the site falls back to posters.
    """
    out = Path(settings.MEDIA_ROOT) / "demo"
    out.mkdir(parents=True, exist_ok=True)
    result = {}
    hero = out / "hero.mp4"
    walk = out / "walkthrough.mp4"
    if hero.exists() and walk.exists():
        return {"hero": "demo/hero.mp4", "walkthrough": "demo/walkthrough.mp4"}

    src = out / "_src"
    src.mkdir(exist_ok=True)
    living = render("living-1")
    kitchen = render("kitchen-1")
    living.save(src / "living.jpg", quality=92)
    panorama = Image.new("RGB", (W * 2, H))
    panorama.paste(living, (0, 0))
    panorama.paste(kitchen, (W, 0))
    panorama.save(src / "panorama.jpg", quality=92)

    try:
        if not hero.exists():
            # Slow push-in, then play it backwards so the loop has no visible jump.
            ok = _run_ffmpeg([
                "-loop", "1", "-i", str(src / "living.jpg"),
                "-filter_complex",
                "[0:v]zoompan=z='min(1.0+0.0006*on,1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1600x1100:fps=30,"
                "trim=duration=8,setpts=PTS-STARTPTS,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[v]",
                "-map", "[v]", "-t", "16", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "27",
                "-movflags", "+faststart", str(hero),
            ])
            if not ok:
                return {}
        if not walk.exists():
            # Camera pans across the panorama. Keyframes every 6 frames keep scroll-scrubbing smooth.
            _run_ffmpeg([
                "-loop", "1", "-i", str(src / "panorama.jpg"),
                "-vf", "crop=1600:1100:'(in_w-1600)*min(t/8,1)':0,format=yuv420p",
                "-t", "8", "-r", "30", "-c:v", "libx264", "-g", "6", "-crf", "26",
                "-movflags", "+faststart", str(walk),
            ])
    except Exception:
        return {}

    names = {}
    if hero.exists():
        names["hero"] = "demo/hero.mp4"
    if walk.exists():
        names["walkthrough"] = "demo/walkthrough.mp4"
    return names
