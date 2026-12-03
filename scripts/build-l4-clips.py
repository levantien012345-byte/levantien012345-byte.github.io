"""Rebuild level 4 bài khóa clips from the level 3 characters.

Level 3 has no drawing script in the repo: Tiểu Lan and An exist only as the
animated WebP frames in public/bai-khoa/l3-*/. Each level 4 line reuses the
matching speaker frame from the closest level 3 scene, keeps that mouth and
gesture, and adds a small topic mark so the line is not a byte copy.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public" / "bai-khoa"
W, H = 480, 270

# Level 4 lesson -> level 3 scene whose setting is the closest we have.
SCENE = {
    1: 21, 2: 7, 3: 16, 4: 5, 5: 24, 6: 23, 7: 17, 8: 20,
    9: 4, 10: 10, 11: 6, 12: 2, 13: 9, 14: 1, 15: 13, 16: 22,
    17: 19, 18: 15, 19: 11, 20: 12, 21: 8, 22: 18, 23: 3, 24: 14,
}

# Topic mark drawn in the corner: kind is one of the painters below.
MARK = {
    1: "home", 2: "river", 3: "mic", 4: "home", 5: "work", 6: "book",
    7: "food", 8: "panda", 9: "book", 10: "news", 11: "box", 12: "plane",
    13: "hands", 14: "book", 15: "camera", 16: "food", 17: "plane", 18: "laptop",
    19: "work", 20: "city", 21: "hands", 22: "work", 23: "light", 24: "search",
}


def load_frames(path: Path) -> list[Image.Image]:
    image = Image.open(path)
    frames = []
    for index in range(image.n_frames):
        image.seek(index)
        frames.append(image.convert("RGB"))
    return frames


def sample(frames: list[Image.Image], count: int) -> list[Image.Image]:
    if len(frames) <= count:
        return frames
    step = len(frames) / count
    return [frames[min(len(frames) - 1, int(index * step))] for index in range(count)]


def reframed(image: Image.Image, zoom: float, dx: int, dy: int) -> Image.Image:
    width, height = image.size
    crop_w = int(width / zoom)
    crop_h = int(height / zoom)
    left = max(0, min(width - crop_w, (width - crop_w) // 2 + dx))
    top = max(0, min(height - crop_h, (height - crop_h) // 2 + dy))
    return image.crop((left, top, left + crop_w, top + crop_h)).resize((width, height), Image.Resampling.LANCZOS)


def mark(draw: ImageDraw.ImageDraw, kind: str, frame: int) -> None:
    x, y = 16, 14
    bob = 2 if frame % 2 else 0
    y += bob
    draw.rounded_rectangle((x, y, x + 54, y + 54), 14, fill=(255, 248, 236))
    cx, cy = x + 27, y + 27
    if kind == "river":
        draw.arc((cx - 16, cy - 6, cx + 16, cy + 8), 200, 340, fill=(47, 128, 184), width=3)
        draw.arc((cx - 16, cy + 2, cx + 16, cy + 16), 200, 340, fill=(47, 128, 184), width=3)
    elif kind == "panda":
        draw.ellipse((cx - 14, cy - 12, cx + 14, cy + 14), fill=(255, 255, 255), outline=(20, 20, 20))
        draw.ellipse((cx - 16, cy - 18, cx - 6, cy - 8), fill=(20, 20, 20))
        draw.ellipse((cx + 6, cy - 18, cx + 16, cy - 8), fill=(20, 20, 20))
        draw.ellipse((cx - 6, cy - 4, cx - 1, cy + 2), fill=(20, 20, 20))
        draw.ellipse((cx + 1, cy - 4, cx + 6, cy + 2), fill=(20, 20, 20))
    elif kind == "plane":
        draw.polygon([(cx - 16, cy + 2), (cx + 16, cy), (cx - 16, cy - 2)], fill=(70, 110, 160))
        draw.polygon([(cx - 2, cy - 10), (cx + 4, cy), (cx - 2, cy + 10)], fill=(70, 110, 160))
    elif kind == "book":
        draw.rectangle((cx - 14, cy - 12, cx + 14, cy + 12), fill=(196, 92, 58))
        draw.line((cx, cy - 12, cx, cy + 12), fill=(255, 248, 236), width=2)
    elif kind == "home":
        draw.polygon([(cx - 16, cy), (cx, cy - 14), (cx + 16, cy)], fill=(196, 92, 58))
        draw.rectangle((cx - 10, cy, cx + 10, cy + 14), fill=(232, 176, 96))
    elif kind == "food":
        draw.ellipse((cx - 14, cy - 8, cx + 14, cy + 12), fill=(92, 158, 72))
        draw.ellipse((cx - 4, cy - 4, cx + 6, cy + 6), fill=(214, 84, 64))
    elif kind == "mic":
        draw.rounded_rectangle((cx - 6, cy - 14, cx + 6, cy + 4), 6, fill=(60, 60, 70))
        draw.arc((cx - 10, cy - 2, cx + 10, cy + 14), 0, 180, fill=(60, 60, 70), width=2)
    elif kind == "work":
        draw.rectangle((cx - 14, cy - 8, cx + 14, cy + 10), fill=(70, 110, 160))
        draw.rectangle((cx - 6, cy + 8, cx + 6, cy + 14), fill=(90, 70, 50))
    elif kind == "box":
        draw.rectangle((cx - 14, cy - 10, cx + 14, cy + 12), fill=(196, 140, 72))
        draw.line((cx - 14, cy - 2, cx + 14, cy - 2), fill=(120, 80, 40), width=2)
    elif kind == "camera":
        draw.rounded_rectangle((cx - 16, cy - 8, cx + 16, cy + 12), 4, fill=(60, 70, 80))
        draw.ellipse((cx - 7, cy - 4, cx + 7, cy + 10), outline=(255, 248, 236), width=2)
    elif kind == "laptop":
        draw.polygon([(cx - 16, cy - 8), (cx + 16, cy - 8), (cx + 12, cy + 6), (cx - 12, cy + 6)], fill=(70, 110, 160))
        draw.rectangle((cx - 18, cy + 6, cx + 18, cy + 12), fill=(180, 170, 160))
    elif kind == "city":
        draw.rectangle((cx - 14, cy - 4, cx - 4, cy + 14), fill=(70, 110, 160))
        draw.rectangle((cx - 2, cy - 14, cx + 8, cy + 14), fill=(90, 90, 110))
        draw.rectangle((cx + 10, cy - 2, cx + 16, cy + 14), fill=(196, 140, 72))
    elif kind == "hands":
        draw.ellipse((cx - 16, cy - 8, cx, cy + 10), fill=(232, 176, 130))
        draw.ellipse((cx, cy - 8, cx + 16, cy + 10), fill=(214, 150, 110))
    elif kind == "light":
        draw.ellipse((cx - 6, cy - 16, cx + 6, cy - 4), fill=(214, 64, 48))
        draw.ellipse((cx - 6, cy - 4, cx + 6, cy + 8), fill=(232, 176, 48))
        draw.ellipse((cx - 6, cy + 8, cx + 6, cy + 16), fill=(72, 150, 72))
    elif kind == "news":
        draw.rectangle((cx - 14, cy - 12, cx + 14, cy + 12), fill=(250, 250, 248))
        draw.line((cx - 10, cy - 6, cx + 10, cy - 6), fill=(60, 60, 70), width=2)
        draw.line((cx - 10, cy, cx + 6, cy), fill=(60, 60, 70), width=2)
    else:
        draw.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), outline=(196, 92, 58), width=3)
        draw.line((cx + 6, cy + 6, cx + 14, cy + 14), fill=(196, 92, 58), width=3)


def compose(frame: Image.Image, kind: str, index: int, lesson: int, line: int) -> Image.Image:
    zoom = 1.05 + (lesson % 3) * 0.01
    dx = ((line * 7 + lesson) % 11) - 5
    dy = ((line * 3) % 7) - 3
    image = reframed(frame, zoom, dx, dy)
    draw = ImageDraw.Draw(image)
    mark(draw, kind, index)
    # A dot on the speaking side follows the line: yellow left is 小兰, blue right is 安.
    side = line % 2
    dot = 8 + (3 if index % 2 else 0)
    if side == 1:
        draw.ellipse((36, H - 36, 36 + dot, H - 36 + dot), fill=(240, 168, 48))
    else:
        draw.ellipse((W - 48, H - 36, W - 48 + dot, H - 36 + dot), fill=(70, 130, 190))
    return image


def main() -> None:
    for lesson, source in SCENE.items():
        kind = MARK[lesson]
        folder = SRC / f"l4-{lesson:02d}"
        folder.mkdir(parents=True, exist_ok=True)
        for line in range(1, 9):
            frames = sample(load_frames(SRC / f"l3-{source:02d}" / f"line-{line:02d}.webp"), 12)
            painted = [compose(frame, kind, index, lesson, line) for index, frame in enumerate(frames)]
            motion = folder / f"line-{line:02d}.webp"
            still = folder / f"line-{line:02d}-still.webp"
            painted[0].save(motion, save_all=True, append_images=painted[1:], duration=80, loop=0, quality=52, method=4)
            painted[0].save(still, quality=60, method=4)
        print(f"l4-{lesson:02d} from l3-{source:02d}", flush=True)


if __name__ == "__main__":
    main()
