#!/usr/bin/env python3
"""Build every icon and splash from resources/icon-source-panda.jpg (panda 你好 art).

Run from the repo root:  python3 scripts/make-panda-icons.py
Needs Pillow. Writes PWA, favicon, Capacitor Android/iOS, store icons, and splash images.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "resources/icon-source-panda.jpg"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# The source is a rounded square on a white margin. Crop inside it so only green art remains.
CROP = (120, 112, 902, 894)
SPLASH_BG = (234, 248, 240)
TITLE = (30, 107, 73)
SUB = (74, 107, 88)

src = Image.open(SRC).convert("RGB")
square = src.crop(CROP).resize((1024, 1024), Image.LANCZOS)
arr = np.array(square).astype(int)
GREEN = tuple(int(v) for v in np.median(arr[8:90, 8:90].reshape(-1, 3), axis=0))


def save(img, rel, mode=None):
    path = ROOT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    out = img.convert(mode) if mode else img
    out.save(path, optimize=True)


def sq(size):
    return square.resize((size, size), Image.LANCZOS)


def feathered(art, size, feather_frac, keep_bottom):
    """Art as RGBA with soft sides and top so its green blends into the solid background."""
    art = art.resize((size, size), Image.LANCZOS).convert("RGBA")
    f = max(2, int(size * feather_frac))
    mask = np.ones((size, size), dtype=float)
    ramp = np.linspace(0, 1, f)
    mask[:, :f] *= ramp
    mask[:, -f:] *= ramp[::-1]
    mask[:f, :] *= ramp[:, None]
    if not keep_bottom:
        mask[-f:, :] *= ramp[::-1][:, None]
    art.putalpha(Image.fromarray((mask * 255).astype("uint8")))
    return art


def adaptive_layer(canvas, side_frac, shift_frac, solid_bg):
    """The art placed on a canvas so the faces and the 你好 bubble stay inside the launcher safe zone."""
    layer = Image.new("RGBA", (canvas, canvas), GREEN + (255,) if solid_bg else (0, 0, 0, 0))
    side = round(canvas * side_frac)
    art = feathered(square, side, 0.06, keep_bottom=True)
    x = (canvas - side) // 2
    y = round(canvas * (0.5 + shift_frac) - side / 2)
    layer.alpha_composite(art, (x, y))
    return layer


def circle(img):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, img.size[0] - 1, img.size[1] - 1), fill=255)
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out


def rounded(img, radius_frac):
    s = img.size[0]
    scale = 4
    mask = Image.new("L", (s * scale, s * scale), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s * scale - 1, s * scale - 1), radius=int(s * scale * radius_frac), fill=255)
    mask = mask.resize((s, s), Image.LANCZOS)
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out


# ---- PWA + favicon + store icons (full bleed, no transparency) ----
for name, size in (("icon-192.png", 192), ("icon-512.png", 512)):
    save(sq(size), f"public/icons/{name}", "RGB")
save(sq(180), "public/icons/apple-touch-icon.png", "RGB")
save(sq(32), "public/icons/icon-32.png", "RGB")
# maskable: safe zone is a circle of 80% of the width
save(adaptive_layer(512, 0.66, 0.06, True), "public/icons/icon-maskable.png", "RGB")
fav = [sq(s) for s in (48, 32, 16)]
fav[0].save(ROOT / "public/favicon.ico", format="ICO", sizes=[(48, 48), (32, 32), (16, 16)], append_images=fav[1:])
save(sq(1024), "store/icons/app-store-1024.png", "RGB")
save(sq(512), "store/icons/play-store-512.png", "RGB")
save(sq(1024), "resources/icon.png", "RGB")
save(sq(1024), "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", "RGB")

# ---- Android launcher icons ----
res = ROOT / "android/app/src/main/res"
legacy = {"ldpi": 36, "mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for dpi, px in legacy.items():
    layer_px = px * 108 // 48 if dpi != "ldpi" else 81
    d = res / f"mipmap-{dpi}"
    save(rounded(sq(px), 0.2237), d.relative_to(ROOT) / "ic_launcher.png")
    save(circle(sq(px)), d.relative_to(ROOT) / "ic_launcher_round.png")
    # adaptive layers live on a 108dp canvas; foreground shows the whole art, background is the solid green
    save(adaptive_layer(layer_px, 0.56, 0.07, False), d.relative_to(ROOT) / "ic_launcher_foreground.png")
    save(Image.new("RGBA", (layer_px, layer_px), GREEN + (255,)), d.relative_to(ROOT) / "ic_launcher_background.png")

hexcol = "#%02X%02X%02X" % GREEN
(res / "values/ic_launcher_background.xml").write_text(
    f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{hexcol}</color>\n</resources>\n'
)
for n in ("ic_launcher.xml", "ic_launcher_round.xml"):
    (res / "mipmap-anydpi-v26" / n).write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@mipmap/ic_launcher_background" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
        '</adaptive-icon>\n'
    )


# ---- Splash ----
def splash(w, h, icon_frac):
    img = Image.new("RGB", (w, h), SPLASH_BG)
    side = int(min(w, h) * icon_frac)
    icon = rounded(sq(side), 0.2237)
    title_size = max(10, int(side * 0.2))
    sub_size = max(8, int(side * 0.1))
    title_font = ImageFont.truetype(FONT, title_size)
    sub_font = ImageFont.truetype(FONT_REG, sub_size)
    block = side + int(side * 0.12) + title_size + int(side * 0.05) + sub_size
    top = (h - block) // 2
    img.paste(icon, ((w - side) // 2, top), icon)
    d = ImageDraw.Draw(img)
    y = top + side + int(side * 0.12)
    d.text((w // 2, y), "Chinese SayHi", font=title_font, fill=TITLE, anchor="mt")
    d.text((w // 2, y + title_size + int(side * 0.05)), "Learn Mandarin", font=sub_font, fill=SUB, anchor="mt")
    return img


for name, w, h in (("iphone-6.7.png", 1290, 2796), ("iphone-6.5.png", 1284, 2778), ("android-phone.png", 1080, 1920)):
    save(splash(w, h, 0.3), f"public/splash/{name}", "RGB")
save(splash(2732, 2732, 0.2), "resources/splash.png", "RGB")
for p in (ROOT / "ios/App/App/Assets.xcassets/Splash.imageset").glob("*.png"):
    save(splash(2732, 2732, 0.2), p.relative_to(ROOT), "RGB")
for p in res.glob("drawable*/splash.png"):
    w, h = Image.open(p).size
    save(splash(w, h, 0.34 if w < h else 0.3), p.relative_to(ROOT), "RGB")

print("panda icons ready, green", hexcol)
