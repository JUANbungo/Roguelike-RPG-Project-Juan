#!/usr/bin/env python3
"""Procedural 16-bit sprite generator for TIDES OF IRON & SPIRIT.

Draws every character from one parameterized pixel rig so all animation
frames share identical proportions — nothing is cut off, no chroma-key
artifacts, and every frame is centered in its cell by construction.

Outputs the 6 character atlases + atlas_meta.json into web/assets/ using the
same file names and frame layout the game already expects:
  player   12 frames: idle 0-3, walk 4-9, attack 10-11
  others    6 frames: idle 0-3, windup 4-5

Palette (docs/ArtStyle_HD2D_Guide.md):
  Abyssal Obsidian #11131A, Anito Jade #27D99B, Boiler Amber #E8922D,
  Corrupted Violet #B829E3.

Usage: python3 Tools/generate_sprites.py
"""

import json
import pathlib
import sys

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "assets"
S = 2  # image pixels per logical pixel

# Palette
OBSIDIAN = "#11131A"
JADE = "#27D99B"
JADE_DARK = "#17835C"
AMBER = "#E8922D"
AMBER_DARK = "#9C5E14"
VIOLET = "#B829E3"
VIOLET_DARK = "#6E1A8C"
SKIN = "#E8B08A"
SKIN_DARK = "#C58F6B"
CLOTH = "#2A4A3E"
CLOTH_DARK = "#1C332B"
PANTS = "#3A2E28"
BLADE = "#C8D2DC"
BLADE_DARK = "#8FA0B0"
STEEL = "#8A94A6"
STEEL_DARK = "#4A5262"
ROBE = "#1A1424"
ROBE_LIGHT = "#2A2138"
BONE = "#E8E4D8"
STAFF = "#6B4A2F"
EMBER = "#FF6B3D"
GLINT = "#9FD8FF"


def cell(logical):
    return Image.new("RGBA", (logical * S, logical * S), (0, 0, 0, 0))


def px(d, x, y, w, h, color):
    d.rectangle([x * S, y * S, (x + w) * S - 1, (y + h) * S - 1], fill=color)


def blob(d, x0, y0, x1, y1, color):
    d.ellipse([x0 * S, y0 * S, (x1 - 1) * S, (y1 - 1) * S], fill=color)


def line(d, x0, y0, x1, y1, color, t=1):
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        px(d, x0 - (t // 2), y0 - (t // 2), t, t, color)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def glow(img, cx, cy, radius, color, max_alpha):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(radius, 0, -1):
        alpha = int(max_alpha * (1 - i / radius))
        d.ellipse([(cx - i) * S, (cy - i) * S, (cx + i) * S, (cy + i) * S],
                  fill=(*hex_rgb(color), alpha))
    img.alpha_composite(layer)


def hex_rgb(color):
    color = color.lstrip("#")
    return tuple(int(color[i:i + 2], 16) for i in (0, 2, 4))


def shadow(img, cx, feet_y, width):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([(cx - width) * S, (feet_y - 1) * S, (cx + width) * S,
               (feet_y + 2) * S], fill=(0, 0, 0, 90))
    img.alpha_composite(layer)


# ---------------- Player: Mandirigma with kris ----------------

def player_frame(frame):
    img = cell(32)
    d = ImageDraw.Draw(img)
    if frame < 4:            # idle
        bob = (0, 0, 1, 1)[frame]
        sway = (0, 1, 0, -1)[frame]
        leg_l = leg_r = 0
        attack = None
    elif frame < 10:         # walk
        step = frame - 4
        phase = [2, 1, 0, -1, -2, -1][step]
        leg_l, leg_r = phase, -phase
        bob = 1 if step in (1, 4) else 0
        sway = -phase // 2
        attack = None
    else:                    # attack 10, 11
        bob = 0
        sway = 0
        leg_l, leg_r = 2, -2
        attack = frame - 10

    shadow(img, 16, 30, 7)
    px(d, 13, 5 + bob, 6, 5, SKIN)               # head
    px(d, 13, 5 + bob, 6, 1, JADE)               # headband
    px(d, 13, 6 + bob, 1, 4, SKIN_DARK)          # hair back
    px(d, 15, 7 + bob, 1, 1, OBSIDIAN)           # eye
    px(d, 18, 7 + bob, 1, 1, OBSIDIAN)           # eye
    px(d, 12, 10 + bob, 8, 9, CLOTH)             # torso
    px(d, 12, 11 + bob, 8, 1, AMBER)             # chest strap
    px(d, 12, 10 + bob, 8, 1, CLOTH_DARK)        # shoulders
    px(d, 10, 11 + bob + sway, 2, 7, SKIN)       # left arm
    px(d, 20, 11 + bob - sway, 2, 7, SKIN)       # right arm
    px(d, 13 + leg_l, 19 + bob, 3, 9, PANTS)     # left leg
    px(d, 16 + leg_r, 19 + bob, 3, 9, PANTS)     # right leg
    px(d, 13 + leg_l, 28 + bob, 3, 2, OBSIDIAN)  # left foot
    px(d, 16 + leg_r, 28 + bob, 3, 2, OBSIDIAN)  # right foot

    hand_x, hand_y = 21, 14 + bob - sway
    px(d, hand_x, hand_y, 2, 2, AMBER)           # hilt
    if attack == 0:                              # raise
        line(d, hand_x + 1, hand_y - 1, hand_x + 3, hand_y - 9, BLADE, 1)
        px(d, hand_x + 4, hand_y - 10, 1, 2, JADE)
    elif attack == 1:                            # thrust
        line(d, hand_x + 2, hand_y + 1, hand_x + 9, hand_y + 1, BLADE, 1)
        px(d, hand_x + 11, hand_y, 1, 3, JADE)
        px(d, hand_x + 13, hand_y + 1, 1, 1, JADE)
    else:                                        # ready pose
        line(d, hand_x + 2, hand_y + 1, hand_x + 6, hand_y + 6, BLADE, 1)
        px(d, hand_x + 7, hand_y + 7, 1, 1, JADE)
    return img


# ---------------- Master Juan Bungo (guide) ----------------

def guide_frame(frame):
    img = cell(32)
    d = ImageDraw.Draw(img)
    bob = (0, 0, 1, 1, 0, 0)[frame]
    pulse = (40, 70, 110, 70, 50, 90)[frame]

    shadow(img, 16, 30, 7)
    px(d, 11, 12 + bob, 10, 17, ROBE)            # robe
    px(d, 12, 12 + bob, 8, 6, ROBE_LIGHT)        # robe highlight
    px(d, 11, 28 + bob, 10, 1, VIOLET)           # hem trim
    px(d, 12, 4 + bob, 8, 8, ROBE)               # hood
    px(d, 13, 5 + bob, 6, 1, ROBE_LIGHT)
    px(d, 14, 8 + bob, 4, 4, "#050508")          # face shadow
    px(d, 14, 9 + bob, 1, 1, GLINT)              # glasses glint
    px(d, 17, 9 + bob, 1, 1, GLINT)
    px(d, 15, 11 + bob, 2, 1, "#9A9AA5")         # mustache
    line(d, 23, 5 + bob, 23, 28 + bob, STAFF, 1) # staff shaft
    px(d, 21, 2 + bob, 4, 3, BONE)               # skull
    px(d, 22, 3 + bob, 1, 1, VIOLET)             # skull eye
    px(d, 24, 3 + bob, 1, 1, VIOLET)
    glow(img, 23, 3 + bob, 4, VIOLET, pulse)
    return img


# ---------------- Spirit enemy (SEA wisp horror) ----------------

def spirit_frame(frame):
    img = cell(32)
    d = ImageDraw.Draw(img)
    bob = (0, 1, 2, 1, 0, -1)[frame]
    winding = frame >= 4

    shadow(img, 16, 30, 6)
    blob(d, 9, 9 + bob, 23, 25 + bob, VIOLET)          # body
    blob(d, 12, 13 + bob, 20, 22 + bob, VIOLET_DARK)   # inner shade
    px(d, 12, 8 + bob, 2, 3, VIOLET_DARK)              # horn
    px(d, 18, 8 + bob, 2, 3, VIOLET_DARK)              # horn
    eye = EMBER if winding else JADE
    px(d, 13, 14 + bob, 2, 2, eye)
    px(d, 17, 14 + bob, 2, 2, eye)
    px(d, 13, 25 + bob, 2, 3, VIOLET_DARK)             # tail wisps
    px(d, 17, 26 + bob, 2, 2, VIOLET_DARK)
    px(d, 15, 28 + bob, 2, 1, VIOLET_DARK)
    if winding:
        line(d, 8, 12 + bob, 3, 8 + bob, VIOLET, 1)    # claw arm raised
        line(d, 24, 12 + bob, 29, 8 + bob, VIOLET, 1)
        glow(img, 16, 15 + bob, 7, VIOLET, 90)
    return img


# ---------------- Machine enemy (clockwork trooper) ----------------

def machine_frame(frame):
    img = cell(32)
    d = ImageDraw.Draw(img)
    step = (0, 1, 0, -1, 0, 1)[frame]
    winding = frame >= 4

    shadow(img, 16, 30, 7)
    px(d, 12, 6, 8, 5, STEEL_DARK)               # head
    px(d, 13, 8, 6, 1, EMBER if winding else "#FFB13D")  # visor
    px(d, 19, 3, 1, 3, STEEL_DARK)               # antenna
    px(d, 11, 11, 10, 9, STEEL)                  # torso
    px(d, 11, 11, 10, 1, STEEL_DARK)             # shoulders
    px(d, 11, 19, 10, 1, STEEL_DARK)
    px(d, 15, 14, 2, 3, AMBER if winding else AMBER_DARK)  # boiler core
    px(d, 12, 12, 1, 1, STEEL_DARK)              # rivets
    px(d, 19, 12, 1, 1, STEEL_DARK)
    px(d, 12, 18, 1, 1, STEEL_DARK)
    px(d, 19, 18, 1, 1, STEEL_DARK)
    px(d, 8, 12 + step, 2, 6, STEEL_DARK)        # arms
    px(d, 22, 12 - step, 2, 6, STEEL_DARK)
    px(d, 12, 20, 3, 8 + step, STEEL_DARK)       # legs
    px(d, 17, 20, 3, 8 - step, STEEL_DARK)
    px(d, 12, 28, 3, 2, OBSIDIAN)
    px(d, 17, 28, 3, 2, OBSIDIAN)
    if winding:                                  # hammer raised
        line(d, 23, 12, 27, 4, STAFF, 1)
        px(d, 25, 2, 5, 4, STEEL)
        px(d, 25, 2, 5, 1, BLADE)
        glow(img, 16, 15, 6, AMBER, 80)
    else:
        line(d, 24, 18, 27, 23, STAFF, 1)
        px(d, 25, 23, 5, 4, STEEL)
    return img


# ---------------- Boss: Shadow Anito guardian ----------------

def boss_anito_frame(frame):
    img = cell(48)
    d = ImageDraw.Draw(img)
    bob = (0, 1, 2, 1, 0, -1)[frame]
    winding = frame >= 4

    shadow(img, 24, 46, 11)
    blob(d, 13, 16 + bob, 35, 40 + bob, VIOLET)          # torso
    blob(d, 17, 21 + bob, 31, 36 + bob, VIOLET_DARK)
    blob(d, 19, 7 + bob, 29, 17 + bob, VIOLET)           # head
    px(d, 22, 11 + bob, 2, 2, JADE)                      # eyes
    px(d, 26, 11 + bob, 2, 2, JADE)
    line(d, 20, 7 + bob, 14, 1 + bob, BONE, 1)           # antlers
    line(d, 28, 7 + bob, 34, 1 + bob, BONE, 1)
    line(d, 16, 6 + bob, 12, 3 + bob, BONE, 1)
    line(d, 32, 6 + bob, 36, 3 + bob, BONE, 1)
    px(d, 22, 22 + bob, 4, 8, JADE if winding else JADE_DARK)  # anito idol core
    blob(d, 6, 20 + bob, 12, 30 + bob, VIOLET)           # floating arms
    blob(d, 36, 20 + bob, 42, 30 + bob, VIOLET)
    px(d, 20, 40 + bob, 3, 5, VIOLET_DARK)               # tail wisps
    px(d, 25, 42 + bob, 3, 3, VIOLET_DARK)
    if winding:
        glow(img, 24, 25 + bob, 12, VIOLET, 110)
        glow(img, 24, 13 + bob, 7, JADE, 90)
    else:
        glow(img, 24, 25 + bob, 8, VIOLET, 45)
    return img


# ---------------- Boss: Iron Marshal (clockwork knight) ----------------

def boss_knight_frame(frame):
    img = cell(48)
    d = ImageDraw.Draw(img)
    step = (0, 1, 0, -1, 0, 1)[frame]
    winding = frame >= 4

    shadow(img, 24, 46, 12)
    px(d, 18, 6, 12, 7, STEEL_DARK)                      # helm
    px(d, 19, 6, 10, 2, STEEL)                           # helm ridge
    px(d, 20, 9, 8, 2, EMBER if winding else "#FFB13D")  # visor slit
    px(d, 23, 2, 2, 4, AMBER)                            # plume
    px(d, 12, 13, 24, 17, STEEL)                         # torso
    px(d, 12, 13, 24, 2, STEEL_DARK)
    px(d, 12, 28, 24, 2, STEEL_DARK)
    px(d, 13, 14, 1, 1, STEEL_DARK)                      # rivets
    px(d, 34, 14, 1, 1, STEEL_DARK)
    px(d, 13, 27, 1, 1, STEEL_DARK)
    px(d, 34, 27, 1, 1, STEEL_DARK)
    px(d, 21, 19, 6, 8, AMBER if winding else AMBER_DARK)  # furnace core
    px(d, 22, 20, 4, 6, "#FFB13D" if winding else AMBER)
    px(d, 8, 14 + step, 4, 10, STEEL_DARK)               # arms
    px(d, 36, 14 - step, 4, 10, STEEL_DARK)
    px(d, 15, 30, 7, 12 + step, STEEL_DARK)              # legs
    px(d, 26, 30, 7, 12 - step, STEEL_DARK)
    px(d, 15, 42, 7, 3, OBSIDIAN)
    px(d, 26, 42, 7, 3, OBSIDIAN)
    if winding:                                          # war-hammer raised
        line(d, 38, 14, 42, 4, STAFF, 2)
        px(d, 39, 0, 8, 6, STEEL)
        px(d, 39, 0, 8, 2, BLADE)
        glow(img, 24, 23, 10, AMBER, 110)
    else:
        line(d, 38, 24, 41, 34, STAFF, 2)
        px(d, 38, 34, 8, 6, STEEL)
        px(d, 38, 34, 8, 2, BLADE)
    return img


# ---------------- Atlas assembly ----------------

def build_atlas(frames, frame_size, out_name):
    cols = 4
    rows = (len(frames) + cols - 1) // cols
    atlas = Image.new("RGBA", (cols * frame_size, rows * frame_size), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        atlas.paste(frame, ((i % cols) * frame_size, (i // cols) * frame_size), frame)
    path = OUT / out_name
    atlas.save(path, optimize=True)
    meta = {"file": out_name, "frame_w": frame_size, "frame_h": frame_size,
            "cols": cols, "rows": rows, "frames": len(frames)}
    print(f"  {out_name}: {len(frames)} frames {frame_size}x{frame_size} -> "
          f"{path.stat().st_size / 1024:.0f} KB")
    return meta


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    metas = {}
    metas["player"] = build_atlas([player_frame(i) for i in range(12)], 64, "atlas_player.png")
    metas["guide"] = build_atlas([guide_frame(i) for i in range(6)], 64, "atlas_juanbungo.png")
    metas["spirit"] = build_atlas([spirit_frame(i) for i in range(6)], 64, "atlas_spirit.png")
    metas["machine"] = build_atlas([machine_frame(i) for i in range(6)], 64, "atlas_machine.png")
    metas["boss_anito"] = build_atlas([boss_anito_frame(i) for i in range(6)], 96, "atlas_boss_anito.png")
    metas["boss_knight"] = build_atlas([boss_knight_frame(i) for i in range(6)], 96, "atlas_boss_knight.png")
    (OUT / "atlas_meta.json").write_text(json.dumps(metas, indent=1), encoding="utf-8")
    total = sum(f.stat().st_size for f in OUT.iterdir()) / 1024
    print(f"Total web/assets: {total:.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
