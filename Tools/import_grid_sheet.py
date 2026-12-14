#!/usr/bin/env python3
"""Phase 30 importer: extract all character + VFX atlases from the gridded
asset sheet (Assets/Sprites/SS_Grid_Sheet_1600x1998.png).

Sheet layout (measured via occupancy/component scans):
  hero    3x5  x 0-1440    rows y (6,122) (122,238) (238,354)   idle/walk/attack
  sorc    4x5  x 0-1360    rows y (376,559) (559,742) (742,925) (925,1108)
                                    idle, idle2, cast, wizard
  wraith  1x5  x 0-560     y (1130,1272)
  guard   2x5  x 576-1296  rows y (1130,1264) (1292,1398)       idle/attack
  dragon  1x5  x 0-720     y (1420,1608)
  warlord 1x5  x 736-1456  y (1420,1608)
  VFX band1: lightning x 0-480 y (1642,1770) | water x 490-1056 y (1642,1740)
  VFX band2: arcane    x 0-560 y (1804,1884) | blood x 570-1136 y (1804,1884)
  VFX band3: fire      x 0-560 y (1918,1998)

Output: web/assets/atlas_*.png + web/assets/atlas_meta.json (characters only;
VFX atlases get their own meta entries so game.js can animate sprite VFX).
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "Assets", "Sprites", "SS_Grid_Sheet_1600x1998.png")
OUT = os.path.join(ROOT, "web", "assets")
BG1 = np.array([48, 52, 64])
BG2 = np.array([24, 26, 32])


def nonbg(px):
    d1 = np.abs(px.astype(int) - BG1).max(axis=-1)
    d2 = np.abs(px.astype(int) - BG2).max(axis=-1)
    return (d1 > 14) & (d2 > 14)


def cells_of(a, x0, x1, y0, y1, ncols=5):
    w = (x1 - x0) / ncols
    out = []
    for ci in range(ncols):
        cx0, cx1 = int(x0 + ci * w), int(x0 + (ci + 1) * w)
        sub = a[y0:y1, cx0:cx1]
        m = nonbg(sub)
        ys, xs = np.where(m)
        if len(ys) == 0:
            out.append(None)
            continue
        pad = 2
        out.append(sub[
            max(0, ys.min() - pad):min(sub.shape[0], ys.max() + pad + 1),
            max(0, xs.min() - pad):min(sub.shape[1], xs.max() + pad + 1),
        ])
    return out


def pack(frame_rows, anchor="bottom"):
    """Pack a 2D list (rows of HxWx3 arrays, None skipped per cell) into a
    uniform-cell grid sheet; empty cells become transparent."""
    imgs = [f for row in frame_rows for f in row if f is not None]
    cw = max(i.shape[1] for i in imgs)
    ch = max(i.shape[0] for i in imgs)
    rows = len(frame_rows)
    cols = max(len(r) for r in frame_rows)
    sheet = np.zeros((ch * rows, cw * cols, 4), dtype=np.uint8)
    for ri, row in enumerate(frame_rows):
        for ci, img in enumerate(row):
            if img is None:
                continue
            h, w = img.shape[0], img.shape[1]
            ox = ci * cw + (cw - w) // 2
            oy = ri * ch + ((ch - h) if anchor == "bottom" else (ch - h) // 2)
            rgba = np.dstack([img, np.full((h, w), 255, dtype=np.uint8)])
            sheet[oy:oy + h, ox:ox + w] = rgba
    return Image.fromarray(sheet, "RGBA"), cw, ch, rows, cols


def chroma_to_alpha(img, tol=10):
    """Turn near-black sheet remnants at frame borders transparent-safe:
    the sheet bg is removed by the bbox trim; this only softens edge halo."""
    return img


GROUPS = {
    "hero":    dict(x0=0,    x1=1440, yrows=[(6, 122), (122, 238), (238, 354)]),
    "sorc":    dict(x0=0,    x1=1360, yrows=[(376, 559), (559, 742), (742, 925), (925, 1108)]),
    "wraith":  dict(x0=0,    x1=560,  yrows=[(1130, 1272)]),
    "guard":   dict(x0=576,  x1=1296, yrows=[(1130, 1264), (1292, 1398)]),
    "dragon":  dict(x0=0,    x1=720,  yrows=[(1420, 1608)]),
    "warlord": dict(x0=736,  x1=1456, yrows=[(1420, 1608)]),
}

VFX = {
    "vfx_bolt":   dict(x0=0,   x1=480,   y0=1642, y1=1770),
    "vfx_splash": dict(x0=490, x1=1056,  y0=1642, y1=1740),
    "vfx_curse":  dict(x0=0,   x1=560,   y0=1804, y1=1884),
    "vfx_blood":  dict(x0=570, x1=1136,  y0=1804, y1=1884),
    "vfx_ember":  dict(x0=0,   x1=560,   y0=1918, y1=1998),
}

# which group rows map to which atlas
ATLAS_PLAN = [
    ("atlas_player",      [("hero", 0), ("hero", 1), ("hero", 2)],       "bottom"),
    ("atlas_guide",       [("sorc", 0)],                                  "bottom"),
    ("atlas_wizard",      [("sorc", 3)],                                  "bottom"),
    ("atlas_spirit",      [("wraith", 0)],                                "bottom"),
    ("atlas_machine",     [("guard", 0), ("guard", 1)],                   "bottom"),
    ("atlas_boss_anito",  [("dragon", 0)],                                "bottom"),
    ("atlas_boss_knight", [("warlord", 0)],                               "bottom"),
]


def main():
    a = np.array(Image.open(SHEET).convert("RGB"))
    groups = {}
    for name, g in GROUPS.items():
        groups[name] = [cells_of(a, g["x0"], g["x1"], y0, y1) for y0, y1 in g["yrows"]]

    meta_path = os.path.join(OUT, "atlas_meta.json")
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}

    for key, rowsrcs, anchor in ATLAS_PLAN:
        frame_rows = [groups[g][r] for g, r in rowsrcs]
        img, cw, ch, rows, cols = pack(frame_rows, anchor)
        path = os.path.join(OUT, key + ".png")
        img.save(path)
        meta[key.replace("atlas_", "")] = {
            "file": key + ".png", "frame_w": cw, "frame_h": ch,
            "cols": cols, "rows": rows, "frames": rows * cols,
        }
        print(f"{key}.png  cell {cw}x{ch}  grid {cols}x{rows}  frames {rows * cols}")

    for key, v in VFX.items():
        frames = cells_of(a, v["x0"], v["x1"], v["y0"], v["y1"])
        img, cw, ch, rows, cols = pack([frames], "center")
        path = os.path.join(OUT, "atlas_" + key + ".png")
        img.save(path)
        meta[key] = {
            "file": "atlas_" + key + ".png", "frame_w": cw, "frame_h": ch,
            "cols": cols, "rows": rows, "frames": rows * cols,
        }
        print(f"atlas_{key}.png  cell {cw}x{ch}  frames {rows * cols}")

    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=1)
    print("meta entries:", sorted(meta.keys()))


if __name__ == "__main__":
    main()
