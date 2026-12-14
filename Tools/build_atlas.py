#!/usr/bin/env python3
"""Build compact sprite atlases + backgrounds for the browser game.

Takes the 16-bit AI-generated sheets in Assets/ (2720x1530, solid magenta
chroma-key), slices their frame grids, trims, normalizes, and emits small
web-ready images into web/assets/. tools/build_web.py then inlines them as
data URIs. Usage: python3 Tools/build_atlas.py
"""

import json
import pathlib
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "assets"


def key_out_magenta(image):
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if (r > 150 and b > 150 and g < 110) or \
                    (r - g > 55 and b - g > 55 and r > 110 and b > 110):
                pixels[x, y] = (r, g, b, 0)
    return rgba


def slice_grid(image, cols, rows):
    width, height = image.size
    cell_w, cell_h = width // cols, height // rows
    frames = []
    for row in range(rows):
        for col in range(cols):
            cell = image.crop((col * cell_w, row * cell_h,
                               (col + 1) * cell_w, (row + 1) * cell_h))
            bbox = cell.getbbox()
            if bbox and (bbox[2] - bbox[0]) > 12 and (bbox[3] - bbox[1]) > 12:
                frames.append(cell.crop(bbox))
    return frames


def build_atlas(sheets, frame_indices, cell, out_name):
    """frame_indices: list of (sheet_index, frame_list) flattened row-major."""
    scaled = []
    for sheet_index, frames in frame_indices:
        for index in frames:
            if index >= len(sheets[sheet_index]):
                continue
            frame = sheets[sheet_index][index].copy()
            frame.thumbnail(cell, Image.NEAREST)
            scaled.append(frame)

    if not scaled:
        raise SystemExit(f"no frames for {out_name}")

    cols = 4
    rows = (len(scaled) + cols - 1) // cols
    atlas = Image.new("RGBA", (cols * cell[0], rows * cell[1]), (0, 0, 0, 0))
    for i, frame in enumerate(scaled):
        cx = (i % cols) * cell[0] + (cell[0] - frame.width) // 2
        cy = (i // cols) * cell[1] + (cell[1] - frame.height) // 2
        atlas.paste(frame, (cx, cy), frame)

    path = OUT / out_name
    atlas.save(path, optimize=True)
    meta = {"file": out_name, "frame_w": cell[0], "frame_h": cell[1],
            "cols": cols, "rows": rows, "frames": len(scaled)}
    size_kb = path.stat().st_size / 1024
    print(f"  {out_name}: {len(scaled)} frames {cell[0]}x{cell[1]} -> {size_kb:.0f} KB")
    return meta


def save_ground_tile(source, crop_xy, crop_size, out_size, out_name):
    """Procedural seamless ground tile in the tileset's own palette: sample the
    average color of a clean region, then add soft per-pixel value noise.
    Seamless by construction; reads as atmospheric stone under the dark tint."""
    sheet = Image.open(ROOT / source).convert("RGB")
    x, y = crop_xy
    region = sheet.crop((x, y, x + crop_size, y + crop_size))
    average = region.resize((1, 1), Image.LANCZOS).getpixel((0, 0))
    base = Image.new("RGB", (out_size, out_size), average)
    noise = Image.effect_noise((out_size, out_size), 22)
    bright = Image.merge("RGB", [noise.point(lambda v: max(0, v - 128))] * 3)
    dark = Image.merge("RGB", [noise.point(lambda v: max(0, 128 - v))] * 3)
    tile = ImageChops.add(ImageChops.subtract(base, dark), bright)
    path = OUT / out_name
    tile.save(path, optimize=True)
    print(f"  {out_name}: {out_size}x{out_size} avg={average} -> "
          f"{path.stat().st_size / 1024:.0f} KB")


def save_background(source, size, quality, out_name):
    image = Image.open(ROOT / source).convert("RGB").resize(size, Image.LANCZOS)
    path = OUT / out_name
    image.save(path, quality=quality, optimize=True)
    print(f"  {out_name}: {size[0]}x{size[1]} -> {path.stat().st_size / 1024:.0f} KB")


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    metas = {}

    print("Chroma-keying + slicing sheets (this takes a minute)...")
    mandirigma = slice_grid(key_out_magenta(
        Image.open(ROOT / "Assets/Sprites/SS_Mandirigma_FullAnim_128Frames.png")), 8, 10)
    juan = slice_grid(key_out_magenta(
        Image.open(ROOT / "Assets/Sprites/SS_NPC_JuanBungo_48Frames.png")), 8, 8)
    anito = slice_grid(key_out_magenta(
        Image.open(ROOT / "Assets/Sprites/SS_Boss_ShadowAnito_48Frames.png")), 8, 7)
    knight = slice_grid(key_out_magenta(
        Image.open(ROOT / "Assets/Sprites/SS_Boss_ClockworkKnight_48Frames.png")), 10, 7)
    print(f"  frames: mandirigma={len(mandirigma)} juan={len(juan)} "
          f"anito={len(anito)} knight={len(knight)}")

    metas["player"] = build_atlas(
        [mandirigma], [(0, [0, 1, 2, 3]), (0, [8, 9, 10, 11, 12, 13]), (0, [16, 17])],
        (64, 64), "atlas_player.png")
    metas["guide"] = build_atlas(
        [juan], [(0, [0, 1, 2, 3, 4, 5])], (64, 64), "atlas_juanbungo.png")
    metas["boss_anito"] = build_atlas(
        [anito], [(0, [0, 1, 2, 3, 8, 9])], (96, 96), "atlas_boss_anito.png")
    metas["boss_knight"] = build_atlas(
        [knight], [(0, [0, 1, 2, 3, 8, 9])], (96, 96), "atlas_boss_knight.png")
    metas["spirit"] = build_atlas(
        [anito], [(0, [16, 17, 18, 19, 24, 25])], (64, 64), "atlas_spirit.png")
    metas["machine"] = build_atlas(
        [knight], [(0, [14, 15, 16, 17, 24, 25])], (64, 64), "atlas_machine.png")

    save_background("Assets/Backgrounds/BG_MainMenu_StormyArchipelago.png",
                    (1280, 720), 80, "menu_bg.jpg")
    save_ground_tile("Assets/Tilesets/TS_Act1_SEA_ArchipelagoRuins.png",
                     (360, 60), 256, 128, "tile_act1.png")
    save_ground_tile("Assets/Tilesets/TS_Act2_Clockwork_Fortress.png",
                     (60, 60), 256, 128, "tile_act2.png")

    portrait = Image.open(ROOT / "Assets/Portraits/T_NPC_JuanBungo_16Bit.png").convert("RGB")
    portrait.thumbnail((160, 220), Image.LANCZOS)
    portrait.save(OUT / "portrait_juanbungo.jpg", quality=84, optimize=True)
    print(f"  portrait_juanbungo.jpg: {portrait.size} -> "
          f"{(OUT / 'portrait_juanbungo.jpg').stat().st_size / 1024:.0f} KB")

    (OUT / "atlas_meta.json").write_text(json.dumps(metas, indent=1), encoding="utf-8")
    total = sum(f.stat().st_size for f in OUT.iterdir()) / 1024
    print(f"Total web/assets: {total:.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
