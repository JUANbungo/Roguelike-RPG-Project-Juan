#!/usr/bin/env python3
"""TIDES OF IRON & SPIRIT — original procedural 32-bit 2.5D art generator.
Generates style-matched original sprite sheets (dark-gothic, richly shaded).
Output: ArtLab/ PNG sheets (same grid layout as the official game sheets).
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "ArtLab")
os.makedirs(OUT, exist_ok=True)

# ---------------- palette (32-bit rich) ----------------
OUTLINE = (16, 9, 13, 255)
SKIN = (226, 186, 160, 255)
SKIN_SH = (162, 112, 96, 255)
SKIN_LT = (246, 218, 196, 255)
CLOAK = (140, 30, 46, 255)
CLOAK_DK = (82, 14, 26, 255)
CLOAK_LT = (198, 62, 74, 255)
CLOTH = (44, 32, 50, 255)
CLOTH_DK = (28, 20, 33, 255)
CLOTH_LT = (74, 56, 82, 255)
STEEL = (112, 122, 138, 255)
STEEL_DK = (60, 66, 80, 255)
STEEL_LT = (184, 196, 212, 255)
GOLD = (222, 172, 80, 255)
GOLD_LT = (248, 214, 130, 255)
GOLD_DK = (150, 104, 44, 255)
BLADE = (208, 218, 232, 255)
BLADE_DK = (138, 148, 166, 255)
VIOLET = (182, 78, 240, 255)
VIOLET_LT = (226, 160, 255, 255)
FIRE = (255, 168, 58, 255)
EMBER = (255, 96, 40, 255)

GROUND = 120


def rot(px, py, cx, cy, ang):
    """rotate point (px,py) around (cx,cy); ang in radians, + = clockwise (screen)"""
    s, c = math.sin(ang), math.cos(ang)
    dx, dy = px - cx, py - cy
    return cx + dx * c - dy * s, cy + dx * s + dy * c


def draw_limb(d, p0, p1, w0, w1, base, shade, light, outline=True):
    """tapered shaded limb: outline pass, base pass, bottom-shade, top-light"""
    a0, a1 = math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0
    n = (-math.sin(a0), math.cos(a0))
    if outline:
        d.line([p0, p1], fill=OUTLINE, width=int(max(w0, w1)) + 3)
        for p, w in ((p0, w0), (p1, w1)):
            d.ellipse([p[0] - w / 2 - 1, p[1] - w / 2 - 1, p[0] + w / 2 + 1, p[1] + w / 2 + 1], fill=OUTLINE)
    d.line([p0, p1], fill=base, width=int(max(w0, w1)))
    for p, w in ((p0, w0), (p1, w1)):
        d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=base)
    # bottom shade band
    mid = ((p0[0] + p1[0]) / 2 + n[0] * max(w0, w1) * 0.30,
           (p0[1] + p1[1]) / 2 + n[1] * max(w0, w1) * 0.30)
    d.line([mid, p1], fill=shade, width=int(max(w0, w1) * 0.45))
    # top light line
    lo = ((p0[0] + n[0] * w0 * 0.28), (p0[1] + n[1] * w0 * 0.28))
    d.line([lo, ((lo[0] + p1[0]) / 2, (lo[1] + p1[1]) / 2)], fill=light, width=max(1, int(w0 * 0.28)))


def grad_body(d, cx, top, bot, wtop, wbot, base, shade, light, steps=26):
    """vertical-gradient rounded torso (2.5D cylinder shading)"""
    for i in range(steps):
        t = i / (steps - 1)
        y = top + (bot - top) * t
        w = wtop + (wbot - wtop) * t
        r = int(base[0] + (shade[0] - base[0]) * (t ** 1.4))
        g = int(base[1] + (shade[1] - base[1]) * (t ** 1.4))
        b = int(base[2] + (shade[2] - base[2]) * (t ** 1.4))
        d.line([(cx - w / 2, y), (cx + w / 2, y)], fill=(r, g, b, 255))
    # outline
    d.line([(cx - wtop / 2, top), (cx - wbot / 2, bot)], fill=OUTLINE, width=2)
    d.line([(cx + wtop / 2, top), (cx + wbot / 2, bot)], fill=OUTLINE, width=2)
    d.arc([cx - wtop / 2, top - 4, cx + wtop / 2, top + 8], 180, 360, fill=OUTLINE, width=2)
    # left rim light
    for i in range(steps):
        t = i / (steps - 1)
        y = top + (bot - top) * t
        w = wtop + (wbot - wtop) * t
        d.point([(cx - w / 2 + 1, y), (cx - w / 2 + 2, y)], fill=light)


def glow_layer(size, cx, cy, r, color, peak=110, steps=7):
    """additive-ish radial glow on its own layer"""
    lay = Image.new("RGBA", size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(lay)
    for i in range(steps, 0, -1):
        rr = r * i / steps
        a = int(peak * (1 - i / steps) + 14)
        dd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=color[:3] + (a,))
    return lay.filter(ImageFilter.GaussianBlur(1.4))


def shadow(d, cx, y, rx, a=110):
    d.ellipse([cx - rx, y - 4, cx + rx, y + 5], fill=(0, 0, 0, a))


# ---------------- HERO ----------------
def hero_frame(pose, bob=0, lean=0.0):
    """pose: dict describing skeleton; draws one 128x128 hero frame"""
    im = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    px = 60 + pose.get("dx", 0)
    py = 88 + bob + pose.get("dy", 0)
    chest = (px + math.sin(lean) * -26, py - 27 + math.cos(lean) * -1)
    head = (chest[0] + math.sin(lean) * -13, chest[1] - 16)

    shadow(d, px + pose.get("dx", 0) * 0.5, GROUND + 2, 24)

    legF, legB = pose.get("legF", (0, 0)), pose.get("legB", (0, 0))
    armF, armB = pose.get("armF", (12, 30)), pose.get("armB", (-12, 30))

    def limb2(hip, a_thigh, a_shin, back):
        base = CLOTH_DK if back else CLOTH
        shade = (20, 14, 24, 255) if back else CLOTH_DK
        light = CLOTH_LT if not back else CLOTH
        k = (hip[0] + math.sin(a_thigh) * 19, hip[1] + math.cos(a_thigh) * 19)
        f = (k[0] + math.sin(a_thigh + a_shin) * 19, k[1] + math.cos(a_thigh + a_shin) * 19)
        draw_limb(d, hip, k, 11, 8, base, shade, light)
        draw_limb(d, k, f, 8, 6, base, shade, light)
        # boot
        bx, by = f
        d.line([(bx - 2, by), (bx + 6, by + 1)], fill=OUTLINE, width=8)
        d.line([(bx - 2, by), (bx + 5, by + 1)], fill=STEEL_DK if back else STEEL, width=6)
        d.line([(bx - 2, by - 2), (bx + 3, by - 1)], fill=STEEL_LT, width=2)
        return f

    def arm2(sh, a_up, a_lo, back, hand_col=None):
        base = CLOAK_DK if back else CLOAK
        e = (sh[0] + math.sin(a_up) * 14, sh[1] + math.cos(a_up) * 14)
        h = (e[0] + math.sin(a_up + a_lo) * 13, e[1] + math.cos(a_up + a_lo) * 13)
        draw_limb(d, sh, e, 9, 7, base, CLOAK_DK if not back else (52, 10, 18, 255), CLOAK_LT)
        draw_limb(d, e, h, 7, 5, base, CLOAK_DK, CLOAK_LT)
        if hand_col:
            d.ellipse([h[0] - 4, h[1] - 4, h[0] + 4, h[1] + 4], fill=OUTLINE)
            d.ellipse([h[0] - 3, h[1] - 3, h[0] + 3, h[1] + 3], fill=hand_col)
        return h

    # back limbs first
    limb2((px - 2, py), *legB, back=True)
    armB_h = arm2((chest[0] - 3, chest[1] + 3), *armB, back=True, hand_col=SKIN_SH)

    # cape behind torso
    cape_sway = pose.get("cape", 0)
    cape_pts = [(chest[0] - 8, chest[1] - 4), (chest[0] + 6, chest[1] - 4),
                (chest[0] + 4 + cape_sway, py + 14), (chest[0] - 14 + cape_sway, py + 12),
                (chest[0] - 18 + cape_sway * 1.4, py + 2)]
    d.polygon(cape_pts, fill=CLOAK_DK, outline=None)
    d.line(cape_pts + [cape_pts[0]], fill=OUTLINE, width=2)
    d.line([(cape_pts[3]), (cape_pts[4])], fill=(56, 10, 20, 255), width=3)

    # torso + pauldrons + belt
    grad_body(d, chest[0], chest[1] - 6, py + 2, 20, 17, CLOAK, CLOAK_DK, CLOAK_LT)
    d.ellipse([chest[0] - 15, chest[1] - 10, chest[0] + 9, chest[1] + 6], fill=STEEL)
    d.arc([chest[0] - 15, chest[1] - 10, chest[0] + 9, chest[1] + 6], 0, 360, fill=OUTLINE, width=2)
    d.arc([chest[0] - 13, chest[1] - 8, chest[0] + 5, chest[1] + 2], 200, 330, fill=STEEL_LT, width=2)
    d.line([(chest[0] - 8, py - 4), (chest[0] + 8, py - 4)], fill=OUTLINE, width=5)
    d.line([(chest[0] - 8, py - 4), (chest[0] + 8, py - 4)], fill=GOLD, width=3)
    d.point([(chest[0], py - 4)], fill=GOLD_LT)
    # chest emblem
    d.line([(chest[0], chest[1] - 2), (chest[0] - 3, chest[1] + 4), (chest[0], chest[1] + 8), (chest[0] + 3, chest[1] + 4), (chest[0], chest[1] - 2)], fill=GOLD, width=2)

    # front leg + head
    limb2((px + 2, py), *legF, back=False)

    # head + hood
    hx, hy = head
    d.ellipse([hx - 11, hy - 12, hx + 11, hy + 10], fill=OUTLINE)
    d.ellipse([hx - 9, hy - 10, hx + 9, hy + 8], fill=CLOTH)
    # face shadow + jaw
    d.ellipse([hx - 6, hy - 2, hx + 7, hy + 7], fill=SKIN)
    d.ellipse([hx - 6, hy - 2, hx + 7, hy + 2], fill=(30, 18, 24, 255))
    d.line([(hx - 6, hy + 1), (hx + 7, hy + 1)], fill=(24, 14, 20, 255), width=3)
    d.point([(hx + 2, hy + 3), (hx + 5, hy + 3)], fill=(20, 12, 16, 255))
    # hood rim + crest
    d.arc([hx - 9, hy - 10, hx + 9, hy + 8], 150, 340, fill=CLOTH_LT, width=2)
    d.polygon([(hx - 2, hy - 12), (hx + 8, hy - 10), (hx + 4, hy - 16)], fill=CLOAK)
    d.line([(hx - 2, hy - 12), (hx + 8, hy - 10), (hx + 4, hy - 16), (hx - 2, hy - 12)], fill=OUTLINE, width=1)

    # front arm + weapon
    hand = arm2((chest[0] + 4, chest[1] + 2), *armF, back=False, hand_col=SKIN)
    wep = pose.get("wep", None)
    if wep:
        ang, reach = wep
        gx, gy = hand
        tip = (gx + math.sin(ang) * reach, gy - math.cos(ang) * reach)
        mid1 = (gx + math.sin(ang) * reach * 0.45, gy - math.cos(ang) * reach * 0.45)
        # smear arc for fast swings
        smear = pose.get("smear", None)
        if smear:
            a0, a1, rr = smear
            d.arc([gx - rr, gy - rr, gx + rr, gy + rr], a0, a1, fill=(232, 72, 88, 130), width=9)
            d.arc([gx - rr * 0.8, gy - rr * 0.8, gx + rr * 0.8, gy + rr * 0.8], a0 + 6, a1 - 6, fill=(255, 130, 120, 90), width=4)
        draw_limb(d, (gx, gy), mid1, 5, 3, GOLD_DK, GOLD, GOLD_LT)
        draw_limb(d, mid1, tip, 3.2, 1.6, BLADE, BLADE_DK, (255, 255, 255, 255))
        d.line([(gx, gy), tip], fill=OUTLINE, width=1)
        d.line([(gx, gy), mid1], fill=(228, 60, 76, 255), width=2)

    pose_fx = pose.get("fx", None)
    layers = []
    if pose_fx == "cast":
        layers.append(glow_layer(im.size, hand[0] + 6, hand[1] - 26, 10 + pose.get("fxr", 4), VIOLET, 130))
    if pose_fx == "dust":
        for i, (ox, oy, r) in enumerate(pose.get("dust", [])):
            layers.append(glow_layer(im.size, ox, oy, r, (168, 150, 134, 255), 80))
    if pose_fx == "wisps":
        for ox, oy, r in pose.get("wisps", []):
            layers.append(glow_layer(im.size, ox, oy, r, VIOLET, 90))
    for lay in layers:
        im.alpha_composite(lay)
    return im


def leg_angles(theta):
    """run cycle: returns (legF, legB) as (thigh_ang, knee_bend)"""
    def leg(ph):
        thigh = 0.55 * math.sin(ph)
        knee = max(0.0, -0.9 * math.sin(ph - 1.1)) + 0.12
        return (thigh, knee)
    return leg(theta), leg(theta + math.pi)


HERO_FR = 128
ROWS = 6
COLS = 8


def hero_sheet():
    sheet = Image.new("RGBA", (HERO_FR * COLS, HERO_FR * ROWS), (0, 0, 0, 0))
    TAU = math.tau

    def put(row, col, im):
        sheet.alpha_composite(im, (col * HERO_FR, row * HERO_FR))

    # ROW 0 — idle (breathing + cape sway)
    for i in range(8):
        t = i / 8 * TAU
        bob = int(round(1.4 * math.sin(t)))
        cape = int(round(2.0 * math.sin(t + 0.8)))
        pose = {"legF": (0.06, 0.10), "legB": (-0.10, 0.16),
                "armF": (0.5, 0.85), "armB": (-0.45, 0.7),
                "wep": (math.pi - 0.35, 52), "cape": cape}
        put(0, i, hero_frame(pose, bob=bob))

    # ROW 1 — run
    for i in range(8):
        t = i / 8 * TAU
        (lf), (lb) = leg_angles(t)
        bob = -int(round(2.6 * abs(math.sin(t))))
        pose = {"legF": lf, "legB": lb,
                "armF": (-0.7 * math.sin(t), 0.75), "armB": (0.7 * math.sin(t), 0.8),
                "wep": (math.pi + 0.55 - 0.15 * math.sin(t), 50),
                "cape": int(round(4 * math.cos(t))), "dx": 2, "dy": bob // 2}
        put(1, i, hero_frame(pose, bob=bob, lean=0.10))

    # ROW 2 — attack (windup, smear swing, recover)
    for i in range(8):
        if i < 3:
            a = -2.4 + i * 0.28
            pose = {"legF": (0.28, 0.18), "legB": (-0.34, 0.30),
                    "armF": (-2.5 + i * 0.2, 0.5), "armB": (0.6, 0.55),
                    "wep": (a, 56), "cape": -3, "dx": -2}
            put(2, i, hero_frame(pose, bob=-2, lean=-0.06))
        elif i < 6:
            t = (i - 3) / 3
            a = -1.7 + t * 2.6
            smear = (250, 60 + int(150 * t), 62)
            pose = {"legF": (0.5, 0.14), "legB": (-0.5, 0.35),
                    "armF": (a - 1.2, 0.25), "armB": (-0.5, 0.6),
                    "wep": (a, 58), "smear": smear, "cape": 5, "dx": 3 + i - 3}
            put(2, i, hero_frame(pose, bob=-3, lean=0.14))
        else:
            t = (i - 5) / 3
            pose = {"legF": (0.2, 0.2), "legB": (-0.2, 0.25),
                    "armF": (0.9 - t * 0.4, 0.6), "armB": (-0.3, 0.7),
                    "wep": (math.pi - 0.5 + t * 0.4, 52), "cape": 2}
            put(2, i, hero_frame(pose, bob=-1, lean=0.05))

    # ROW 3 — dodge slide (low crouch, dust, streaks)
    for i in range(8):
        t = i / 8
        dust = [(30 - i * 2, GROUND - 2, 5 + i % 3), (44 - i * 3, GROUND - 4, 4), (20 - i, GROUND + 1, 3)]
        pose = {"legF": (1.15 - t * 0.3, 0.35), "legB": (-0.95 + t * 0.2, 0.9),
                "armF": (-2.2, 0.9), "armB": (2.2, 0.4),
                "wep": (math.pi * 0.82, 46), "cape": 8, "dx": 4,
                "fx": "dust", "dust": dust, "dy": 13}
        put(3, i, hero_frame(pose, bob=-2, lean=-0.12))

    # ROW 4 — cast (raise orb, runes)
    for i in range(8):
        t = i / 8 * TAU
        pose = {"legF": (0.10, 0.12), "legB": (-0.14, 0.2),
                "armF": (-2.6 + 0.1 * math.sin(t), 0.35), "armB": (-0.4, 0.9),
                "wep": (math.pi - 1.9, 48), "cape": int(round(2 * math.sin(t))),
                "fx": "cast", "fxr": 3 + int(3 * (0.5 + 0.5 * math.sin(t)))}
        put(4, i, hero_frame(pose, bob=int(round(1.2 * math.sin(t)))))

    # ROW 5 — hurt/death (flinch, stagger, fall, dissolve)
    for i in range(8):
        if i < 2:
            pose = {"legF": (0.4, 0.3), "legB": (-0.45, 0.4),
                    "armF": (-2.9, 0.4), "armB": (-2.6, 0.5),
                    "wep": (math.pi - 1.4, 46), "cape": -6, "dx": -4, "dy": -2}
            put(5, i, hero_frame(pose, bob=-1, lean=-0.22))
        elif i < 5:
            t = (i - 2) / 3
            pose = {"legF": (0.9 * t + 0.2, 0.7), "legB": (-0.8 * t - 0.2, 1.1),
                    "armF": (-2.2 + t, 1.2), "armB": (-1.8 + t, 1.0),
                    "wep": (math.pi - 1.1, 44), "cape": -3, "dx": -3, "dy": int(8 * t)}
            put(5, i, hero_frame(pose, bob=0, lean=-0.1 - 0.15 * t))
        else:
            t = (i - 5) / 3
            wisps = [(40 - j * 9, 60 - j * 7, 3 + j % 3) for j in range(4)]
            pose = {"legF": (1.5, 1.9), "legB": (-1.2, 2.0),
                    "armF": (-0.6, 1.9), "armB": (-0.4, 1.8),
                    "wep": (math.pi - 0.7, 40), "cape": 0, "dx": -2, "dy": 16,
                    "fx": "wisps", "wisps": wisps}
            put(5, i, hero_frame(pose, bob=0))
    return sheet


# ---------------- ENEMY: Ash Wraith ----------------
def wraith_frame(f, row, fw=96, fh=96):
    im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    TAU = math.tau
    t = f / 6 * TAU
    cx = fw // 2
    if row == 0:
        fy, sway, reach = 44 + int(round(2.4 * math.sin(t))), int(round(2 * math.sin(t + 1))), 0
    elif row == 1:
        fy, sway, reach = 42 + int(round(3.2 * math.sin(t))), int(round(5 * math.sin(t))), 0
    elif row == 2:
        ph = f / 6
        fy, sway = 40, 0
        reach = int(26 * math.sin(ph * math.pi))
    else:
        fy, sway, reach = 48 + f, 0, 0

    shadow(d, cx, fh - 6, 20 if row != 3 else 14, 90)

    # tattered robe
    hem = []
    n = 7
    for k in range(n + 1):
        hx = cx - 22 + k * (44 / n)
        hz = int(round(6 * math.sin(k * 2.1 + f * 1.4 + (0 if row != 1 else t * 2))))
        hem.append((hx + sway, fy + 34 + hz))
    body = [(cx - 20 + sway, fy + 8), (cx - 16 + sway, fy - 6), (cx, fy - 14), (cx + 16 + sway, fy - 6), (cx + 20 + sway, fy + 8)]
    d.polygon(body + hem[::-1], fill=(38, 26, 48, 255))
    d.line(body + hem[::-1] + [body[0]], fill=OUTLINE, width=2)
    # robe shading: center light, sides dark
    d.polygon([(cx - 8 + sway, fy - 10), (cx + 8 + sway, fy - 10), (cx + 6 + sway, fy + 30), (cx - 6 + sway, fy + 30)], fill=(62, 44, 74, 255))
    # hood
    d.ellipse([cx - 13 + sway, fy - 22, cx + 13 + sway, fy + 2], fill=OUTLINE)
    d.ellipse([cx - 11 + sway, fy - 20, cx + 11 + sway, fy], fill=(52, 36, 64, 255))
    d.ellipse([cx - 8 + sway, fy - 16, cx + 8 + sway, fy - 2], fill=(12, 6, 16, 255))
    # glowing eyes
    for ex in (-4, 4):
        d.ellipse([cx + ex - 2 + sway, fy - 11, cx + ex + 2 + sway, fy - 7], fill=VIOLET_LT)
    lay = glow_layer(im.size, cx + sway, fy - 9, 9, VIOLET, 120)
    im.alpha_composite(lay)

    # claw arm on attack
    if row == 2 and reach > 0:
        sx, sy = cx + 12 + sway, fy + 2
        ex2, ey2 = sx + reach, sy - 6
        draw_limb(d, (sx, sy), (ex2, ey2), 7, 4, (52, 36, 64, 255), (32, 22, 40, 255), (86, 64, 100, 255))
        for c in range(3):
            draw_limb(d, (ex2, ey2), (ex2 + 7, ey2 - 4 + c * 4), 3, 1, VIOLET, (110, 40, 150, 255), VIOLET_LT)
        im.alpha_composite(glow_layer(im.size, ex2, ey2, 8, VIOLET, 110))
    if row == 3:
        for ox, oy, r in [(cx - 14, fy + 10 - f * 2, 3), (cx + 12, fy + 16 - f * 3, 4), (cx - 2, fy + 24 - f * 4, 3)]:
            im.alpha_composite(glow_layer(im.size, ox, oy, r, VIOLET, 100))
    return im


def wraith_sheet():
    W, H, C, R = 96, 96, 6, 4
    sheet = Image.new("RGBA", (W * C, H * R), (0, 0, 0, 0))
    for row in range(R):
        for f in range(6):
            sheet.alpha_composite(wraith_frame(f, row), (f * W, row * H))
    return sheet


# ---------------- TILESET: gothic crypt ----------------
def tile_tileset():
    TW = 32
    sheet = Image.new("RGBA", (TW * 8, TW * 4), (0, 0, 0, 0))
    rng = np.random.default_rng(77)

    def stone_base(x0, y0, base=(74, 70, 84), dark=(52, 48, 62), light=(96, 92, 108)):
        arr = np.zeros((TW, TW, 4), dtype=np.uint8)
        n = rng.normal(0, 5.5, (TW, TW))
        for y in range(TW):
            for x in range(TW):
                t = (x + y) / (2 * TW)
                c = [int(base[i] + (light[i] - base[i]) * (1 - t) * 0.5 + n[y, x]) for i in range(3)]
                arr[y, x] = (*c, 255)
        im = Image.fromarray(arr)
        # bevel
        dd = ImageDraw.Draw(im)
        dd.line([(0, 0), (TW - 1, 0)], fill=light + (255,), width=1)
        dd.line([(0, 0), (0, TW - 1)], fill=light + (255,), width=1)
        dd.line([(0, TW - 1), (TW - 1, TW - 1)], fill=dark + (255,), width=2)
        dd.line([(TW - 1, 0), (TW - 1, TW - 1)], fill=dark + (255,), width=1)
        return im

    # row 0: floor variants
    for i in range(8):
        t = stone_tile = stone_base(0, 0)
        d = ImageDraw.Draw(t)
        if i == 1:
            d.line([(8, 6), (18, 20), (14, 28)], fill=(30, 26, 36, 255), width=1)
        if i == 2:
            d.ellipse([6, 18, 12, 24], outline=(38, 52, 40, 255), width=1)
            d.point([(9, 20), (10, 22)], fill=(58, 84, 60, 255))
        if i == 3:
            d.line([(4, 26), (26, 22)], fill=(36, 30, 42, 255), width=1)
            d.line([(4, 27), (26, 23)], fill=(96, 84, 92, 255), width=1)
        if i == 4:
            for bx, by in [(7, 24), (18, 20), (24, 26)]:
                d.ellipse([bx, by, bx + 4, by + 2], fill=(196, 186, 168, 255), outline=(90, 80, 84, 255))
        if i == 5:
            d.polygon([(10, 4), (20, 4), (24, 12), (16, 16), (8, 12)], outline=(50, 42, 56, 255))
        if i == 6:
            d.ellipse([10, 8, 22, 20], fill=(26, 20, 30, 255))
            d.ellipse([13, 11, 19, 17], fill=(90, 20, 26, 255))
        if i == 7:
            d.line([(0, 16), (32, 16)], fill=(42, 38, 48, 255), width=1)
            d.line([(16, 0), (16, 16)], fill=(42, 38, 48, 255), width=1)
        sheet.alpha_composite(t, (i * TW, 0))

    # row 1: wall top (dark cap)
    for i in range(8):
        t = stone_base(0, 0, base=(40, 38, 50), dark=(26, 24, 34), light=(58, 54, 70))
        d = ImageDraw.Draw(t)
        d.rectangle([0, 0, 31, 6], fill=(24, 22, 32, 255))
        d.line([(0, 7), (31, 7)], fill=(70, 66, 84, 255), width=1)
        if i % 3 == 1:
            d.point([(8, 14), (20, 22)], fill=(70, 60, 78, 255))
        sheet.alpha_composite(t, (i * TW, TW))

    # row 2: wall face bricks
    for i in range(8):
        t = stone_base(0, 0, base=(64, 58, 72), dark=(44, 40, 54), light=(86, 78, 96))
        d = ImageDraw.Draw(t)
        off = 8 if i % 2 else 0
        for yy in (10, 21):
            d.line([(0, yy), (31, yy)], fill=(38, 34, 46, 255), width=1)
        for xx in ((off + 10) % 32, (off + 21) % 32):
            d.line([(xx, 0), (xx, 10)], fill=(38, 34, 46, 255), width=1)
            d.line([(xx, 21), (xx, 31)], fill=(38, 34, 46, 255), width=1)
        sheet.alpha_composite(t, (i * TW, TW * 2))

    # row 3: accents — arch, torch, banner, bones
    acc = Image.new("RGBA", (TW, TW), (0, 0, 0, 0))
    dd = ImageDraw.Draw(acc)
    # 0: arch stone
    t = stone_base(0, 0, base=(70, 62, 78), dark=(50, 44, 58), light=(94, 84, 100))
    dd = ImageDraw.Draw(t)
    dd.arc([4, 8, 28, 40], 180, 360, fill=(28, 22, 34, 255), width=4)
    sheet.alpha_composite(t, (0, TW * 3))
    # 1: torch (lit)
    t = stone_base(0, 0)
    dd = ImageDraw.Draw(t)
    dd.line([(15, 14), (15, 26)], fill=(86, 62, 40, 255), width=3)
    dd.line([(15, 14), (15, 26)], fill=(120, 88, 56, 255), width=1)
    sheet.alpha_composite(t, (TW, TW * 3))
    flame = glow_layer(t.size, 15, 9, 6, FIRE, 150)
    f2 = glow_layer(t.size, 15, 8, 3, (255, 236, 170, 255), 200)
    sheet.alpha_composite(flame, (TW, TW * 3))
    sheet.alpha_composite(f2, (TW, TW * 3))
    # 2: banner
    t = stone_base(0, 0)
    dd = ImageDraw.Draw(t)
    dd.polygon([(10, 2), (22, 2), (22, 24), (16, 29), (10, 24)], fill=(110, 22, 34, 255), outline=(30, 12, 18, 255))
    dd.line([(10, 2), (22, 2)], fill=GOLD_DK, width=2)
    dd.line([(16, 8), (16, 18)], fill=GOLD, width=1)
    sheet.alpha_composite(t, (TW * 2, TW * 3))
    # 3: bones pile
    t = stone_base(0, 0)
    dd = ImageDraw.Draw(t)
    dd.line([(6, 24), (26, 20)], fill=(206, 196, 176, 255), width=3)
    dd.line([(6, 24), (26, 20)], fill=(150, 140, 126, 255), width=1)
    dd.ellipse([12, 16, 20, 24], fill=(214, 204, 184, 255), outline=(120, 110, 100, 255))
    dd.ellipse([14, 19, 17, 22], fill=(40, 32, 36, 255))
    dd.ellipse([18, 19, 21, 22], fill=(40, 32, 36, 255))
    sheet.alpha_composite(t, (TW * 3, TW * 3))
    # 4-7: edge trims
    for k, i in enumerate(range(4, 8)):
        t = stone_base(0, 0)
        dd = ImageDraw.Draw(t)
        if k == 0:
            dd.rectangle([0, 0, 31, 3], fill=(46, 20, 28, 255))
            dd.line([(0, 4), (31, 4)], fill=GOLD_DK, width=1)
        if k == 1:
            dd.rectangle([0, 28, 31, 31], fill=(30, 26, 38, 255))
        if k == 2:
            dd.rectangle([0, 0, 3, 31], fill=(40, 36, 50, 255))
        if k == 3:
            dd.rectangle([28, 0, 31, 31], fill=(40, 36, 50, 255))
        sheet.alpha_composite(t, (i * TW, TW * 3))
    return sheet


# ---------------- VFX: crimson slash strip ----------------
def vfx_slash():
    W, H, N = 48, 48, 6
    sheet = Image.new("RGBA", (W * N, H), (0, 0, 0, 0))
    for f in range(N):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        ph = (f + 1) / N
        a0 = 210 - int(120 * ph)
        a1 = a0 + int(60 + 70 * ph)
        r = 20 + int(4 * math.sin(ph * math.pi))
        d.arc([24 - r, 24 - r, 24 + r, 24 + r], a0, a1, fill=(232, 60, 80, int(200 * (1 - ph * 0.6))), width=6)
        d.arc([24 - r + 3, 24 - r + 3, 24 + r - 3, 24 + r - 3], a0 + 4, a1 - 4, fill=(255, 150, 140, int(160 * (1 - ph * 0.5))), width=3)
        for k in range(5):
            ang = math.radians(a0 + (a1 - a0) * k / 4)
            x = 24 + math.cos(ang) * (r + 3)
            y = 24 + math.sin(ang) * (r + 3)
            im.alpha_composite(glow_layer(im.size, x, y, 3, (255, 120, 110, 255), 120))
        sheet.alpha_composite(im, (f * W, 0))
    return sheet


if __name__ == "__main__":
    hs = hero_sheet()
    hs.save(os.path.join(OUT, "hero_vanguard_32bit_sheet.png"))
    ws = wraith_sheet()
    ws.save(os.path.join(OUT, "enemy_ash_wraith_32bit_sheet.png"))
    ts = tile_tileset()
    ts.save(os.path.join(OUT, "tileset_crypt_32bit.png"))
    vs = vfx_slash()
    vs.save(os.path.join(OUT, "vfx_crimson_slash_32bit.png"))
    for n in ("hero_vanguard_32bit_sheet.png", "enemy_ash_wraith_32bit_sheet.png", "tileset_crypt_32bit.png", "vfx_crimson_slash_32bit.png"):
        p = os.path.join(OUT, n)
        print(n, Image.open(p).size, f"{os.path.getsize(p)/1024:.0f}KB")
    print("done ->", os.path.abspath(OUT))
