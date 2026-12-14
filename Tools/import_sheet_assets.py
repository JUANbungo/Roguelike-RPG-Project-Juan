#!/usr/bin/env python3
"""Import real-art sprites from the AI-generated mixed sheet into the web atlases.

Source: Assets/Sprites/SS_AI_Generated_Mixed_Sheet.png (1536x1024, light background).
Extracts, chroma-keys (flood-fill from borders), bottom-center-aligns, and packs:
  - atlas_player.png     11 frames: idle 0-2, walk 3-6, attack 7-10
  - atlas_machine.png     3 frames: idle 0, windup 1-2
  - atlas_boss_anito.png  4 frames: dragon (Bakunawa) idle 0-1, windup 2-3
Updates web/assets/atlas_meta.json. game.js reads frame counts from meta,
so both this layout and the legacy 6/12-frame procedural layout keep working.
"""
import json
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SHEET = ROOT / "Assets/Sprites/SS_AI_Generated_Mixed_Sheet.png"
OUT = ROOT / "web/assets"

PLAYER_ROWS = [(0, 128), (128, 256), (256, 384)]
PLAYER_COLS = 4
PLAYER_CELL = 120
MACHINE_REGIONS = [(1087, 1160), (1174, 1239), (1423, 1510)]
DRAGON_REGIONS = [(15, 145), (154, 282), (303, 403), (410, 537)]


def build_background_mask(im):
    w, h = im.size
    px = im.load()

    def is_bg(c):
        r, g, b = c
        return r > 200 and g > 200 and b > 200 and (max(c) - min(c)) < 14

    mask = bytearray(w * h)
    queue = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(px[x, y]) and not mask[y * w + x]:
                mask[y * w + x] = 1
                queue.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(px[x, y]) and not mask[y * w + x]:
                mask[y * w + x] = 1
                queue.append((x, y))
    while queue:
        x, y = queue.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not mask[ny * w + nx] and is_bg(px[nx, ny]):
                mask[ny * w + nx] = 1
                queue.append((nx, ny))
    return mask


def extract(im, mask, x0, x1, y0, y1):
    w = im.size[0]
    px = im.load()
    cw, ch = x1 - x0, y1 - y0
    out = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    op = out.load()
    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b = px[x, y]
            op[x - x0, y - y0] = (r, g, b, 0 if mask[y * w + x] else 255)
    for y in range(ch):
        for x in range(cw):
            r, g, b, a = op[x, y]
            if a == 255 and r > 185 and g > 185 and b > 185 and (max((r, g, b)) - min((r, g, b))) < 20:
                if any(0 <= x + dx < cw and 0 <= y + dy < ch and op[x + dx, y + dy][3] == 0
                       for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                    op[x, y] = (r, g, b, 110)
    bbox = out.getbbox()
    return out.crop(bbox) if bbox else None


def pack(frames, out_name, key, meta):
    frames = [f for f in frames if f]
    if len(frames) < 2:
        print(f"  SKIP {key}: only {len(frames)} usable frames")
        return
    cw = max(f.width for f in frames) + 4
    ch = max(f.height for f in frames) + 4
    cols = 4
    rows = (len(frames) + cols - 1) // cols
    atlas = Image.new("RGBA", (cols * cw, rows * ch), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        atlas.paste(f, ((i % cols) * cw + (cw - f.width) // 2, (i // cols) * ch + (ch - f.height)), f)
    atlas.save(OUT / out_name, optimize=True)
    meta[key] = {"file": out_name, "frame_w": cw, "frame_h": ch,
                 "cols": cols, "rows": rows, "frames": len(frames)}
    kb = (OUT / out_name).stat().st_size // 1024
    print(f"  {out_name}: {len(frames)} frames, cell {cw}x{ch} ({kb} KB)")


def main():
    im = Image.open(SHEET).convert("RGB")
    mask = build_background_mask(im)
    meta_path = OUT / "atlas_meta.json"
    meta = json.loads(meta_path.read_text())

    print("Importing real-art sprites from", SHEET.name)
    player = [extract(im, mask, c * PLAYER_CELL, (c + 1) * PLAYER_CELL, y0, y1)
              for (y0, y1) in PLAYER_ROWS for c in range(PLAYER_COLS)]
    pack(player, "atlas_player.png", "player", meta)

    machine = [extract(im, mask, a, b, 100, 360) for (a, b) in MACHINE_REGIONS]
    pack([f for f in machine if f and f.width >= 30], "atlas_machine.png", "machine", meta)

    dragon = [extract(im, mask, a, b, 420, 580) for (a, b) in DRAGON_REGIONS]
    pack(dragon, "atlas_boss_anito.png", "boss_anito", meta)

    meta_path.write_text(json.dumps(meta, indent=1))
    print("meta updated:", meta_path)


if __name__ == "__main__":
    main()
