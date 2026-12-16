#!/usr/bin/env python3
"""TIDES OF IRON & SPIRIT — FULL original procedural 32-bit 2.5D asset set.
Generates all 69 game assets (same paths/sizes as the official embedded set).
Output: ArtLab/full/<same path as game assets>/
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_art_32bit import (  # noqa: E402
    OUTLINE, SKIN, SKIN_SH, SKIN_LT, CLOAK, CLOAK_DK, CLOAK_LT, CLOTH, CLOTH_DK, CLOTH_LT,
    STEEL, STEEL_DK, STEEL_LT, GOLD, GOLD_LT, GOLD_DK, BLADE, BLADE_DK,
    VIOLET, VIOLET_LT, FIRE, EMBER, GROUND,
    draw_limb, grad_body, glow_layer, shadow, rot,
)
from PIL import Image, ImageDraw, ImageFilter  # noqa: E402
import numpy as np  # noqa: E402

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ArtLab", "full")
TAU = math.tau


def out_path(rel):
    p = os.path.join(BASE, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p


def C(hexs, a=255):
    hexs = hexs.lstrip("#")
    return (int(hexs[0:2], 16), int(hexs[2:4], 16), int(hexs[4:6], 16), a)


# ============================ WEAPONS ============================
def wpn_greatsword(d, hx, hy, ang, reach=56, steel=BLADE, steel_dk=BLADE_DK, trim=GOLD):
    tip = (hx + math.sin(ang) * reach, hy - math.cos(ang) * reach)
    mid = (hx + math.sin(ang) * reach * 0.5, hy - math.cos(ang) * reach * 0.5)
    px, py = -math.cos(ang), -math.sin(ang)
    d.line([(hx, hy), mid], fill=OUTLINE, width=9)
    d.line([(hx, hy), mid], fill=steel_dk, width=7)
    d.line([(mid[0] - px, mid[1] - py), tip], fill=OUTLINE, width=6)
    d.line([(mid[0] - px, mid[1] - py), tip], fill=steel, width=4)
    d.line([(mid[0], mid[1]), ((mid[0] + tip[0]) / 2, (mid[1] + tip[1]) / 2)], fill=(255, 255, 255, 210), width=1)
    gx0, gy0 = hx + math.sin(ang) * 6, hy - math.cos(ang) * 6
    d.line([(gx0 - px * 8, gy0 - py * 8), (gx0 + px * 8, gy0 + py * 8)], fill=OUTLINE, width=5)
    d.line([(gx0 - px * 7, gy0 - py * 7), (gx0 + px * 7, gy0 + py * 7)], fill=trim, width=3)


def wpn_dagger(d, hx, hy, ang, reach=30, steel=BLADE, steel_dk=BLADE_DK, trim=GOLD):
    tip = (hx + math.sin(ang) * reach, hy - math.cos(ang) * reach)
    d.line([(hx, hy), tip], fill=OUTLINE, width=5)
    d.line([(hx, hy), tip], fill=steel, width=3)
    d.line([(hx, hy), ((hx + tip[0]) / 2, (hy + tip[1]) / 2)], fill=(255, 255, 255, 200), width=1)
    gx0, gy0 = hx + math.sin(ang) * 4, hy - math.cos(ang) * 4
    px, py = -math.cos(ang), -math.sin(ang)
    d.line([(gx0 - px * 5, gy0 - py * 5), (gx0 + px * 5, gy0 + py * 5)], fill=trim, width=3)


def wpn_scythe(d, hx, hy, ang, reach=58, steel=BLADE, steel_dk=BLADE_DK, trim=(140, 30, 46, 255)):
    shaft_top = (hx + math.sin(ang) * reach, hy - math.cos(ang) * reach)
    d.line([(hx, hy), shaft_top], fill=OUTLINE, width=6)
    d.line([(hx, hy), shaft_top], fill=(74, 52, 38, 255), width=4)
    bx, by = shaft_top
    curve = []
    for i in range(9):
        t = i / 8
        curve.append((bx + 26 * t, by - 4 - 16 * math.sin(t * math.pi * 0.85)))
    d.line(curve, fill=OUTLINE, width=5)
    d.line(curve, fill=steel, width=3)


def wpn_staff(d, hx, hy, ang, reach=58, orb=VIOLET, orb_lt=VIOLET_LT):
    tip = (hx + math.sin(ang) * reach, hy - math.cos(ang) * reach)
    d.line([(hx, hy), tip], fill=OUTLINE, width=6)
    d.line([(hx, hy), tip], fill=(64, 46, 34, 255), width=4)
    d.ellipse([tip[0] - 6, tip[1] - 6, tip[0] + 6, tip[1] + 6], fill=OUTLINE)
    d.ellipse([tip[0] - 4, tip[1] - 4, tip[0] + 4, tip[1] + 4], fill=orb)
    d.ellipse([tip[0] - 2, tip[1] - 3, tip[0] + 1, tip[1]], fill=orb_lt)


def wpn_warhammer(d, hx, hy, ang, reach=48, steel=STEEL, steel_dk=STEEL_DK, trim=GOLD):
    tip = (hx + math.sin(ang) * reach, hy - math.cos(ang) * reach)
    d.line([(hx, hy), tip], fill=OUTLINE, width=7)
    d.line([(hx, hy), tip], fill=(74, 52, 38, 255), width=5)
    px, py = -math.cos(ang), -math.sin(ang)
    bx, by = tip
    for s in (-1, 1):
        cx, cy = bx + px * 11 * s, by + py * 11 * s
        d.rectangle([cx - 7, cy - 8, cx + 7, cy + 8], fill=OUTLINE)
        d.rectangle([cx - 5, cy - 6, cx + 5, cy + 6], fill=steel)
        d.rectangle([cx - 5, cy + 1, cx + 5, cy + 6], fill=steel_dk)
        d.line([(cx - 4, cy - 5), (cx + 4, cy - 5)], fill=(210, 222, 236, 255), width=1)


def wpn_spear(d, hx, hy, ang, reach=64, steel=BLADE, steel_dk=BLADE_DK):
    tip = (hx + math.sin(ang) * reach, hy - math.cos(ang) * reach)
    mid = (hx + math.sin(ang) * reach * 0.82, hy - math.cos(ang) * reach * 0.82)
    d.line([(hx, hy), mid], fill=OUTLINE, width=5)
    d.line([(hx, hy), mid], fill=(84, 60, 42, 255), width=3)
    px, py = -math.cos(ang), -math.sin(ang)
    d.polygon([tip, (mid[0] + px * 5, mid[1] + py * 5), (mid[0] - px * 5, mid[1] - py * 5)], fill=OUTLINE)
    d.polygon([tip, (mid[0] + px * 3, mid[1] + py * 3), (mid[0] - px * 3, mid[1] - py * 3)], fill=steel)


def wpn_pistol(d, hx, hy, ang, flash=False, steel=STEEL, steel_lt=STEEL_LT):
    px, py = -math.cos(ang), -math.sin(ang)
    mx, my = hx + math.sin(ang) * 14, hy - math.cos(ang) * 14
    d.line([(hx, hy), (mx, my)], fill=OUTLINE, width=6)
    d.line([(hx, hy), (mx, my)], fill=steel, width=4)
    d.line([(hx, hy), (hx + px * 5, hy + py * 5)], fill=(96, 62, 34, 255), width=5)
    if flash:
        for r, col in ((10, FIRE), (5, (255, 240, 190, 255))):
            d.polygon([(mx + math.sin(ang + 0.5) * r, my - math.cos(ang + 0.5) * r),
                       (mx + math.sin(ang) * r * 1.6, my - math.cos(ang) * r * 1.6),
                       (mx + math.sin(ang - 0.5) * r, my - math.cos(ang - 0.5) * r)], fill=col)


def wpn_censer(d, hx, hy, ang, swing=0.0, orb=(200, 190, 170, 255)):
    jx, jy = hx + math.sin(ang + 1.9 + swing) * 12, hy - math.cos(ang + 1.9 + swing) * 12
    d.line([(hx, hy), (jx, jy)], fill=GOLD_DK, width=2)
    d.ellipse([jx - 5, jy - 5, jx + 5, jy + 5], fill=OUTLINE)
    d.ellipse([jx - 4, jy - 4, jx + 4, jy + 4], fill=orb)
    d.ellipse([jx - 2, jy - 3, jx, jy - 1], fill=(255, 255, 240, 220))


# ============================ GENERALIZED HERO ============================
def hero_frame(pose, bob=0, lean=0.0, st=None):
    st = st or {}
    cloak = st.get("cloak", CLOAK)
    cloak_dk = st.get("cloak_dk", CLOAK_DK)
    cloak_lt = st.get("cloak_lt", CLOAK_LT)
    cloth = st.get("cloth", CLOTH)
    cloth_dk = st.get("cloth_dk", CLOTH_DK)
    cloth_lt = st.get("cloth_lt", CLOTH_LT)
    metal = st.get("metal", STEEL)
    metal_dk = st.get("metal_dk", STEEL_DK)
    metal_lt = st.get("metal_lt", STEEL_LT)
    trim = st.get("trim", GOLD)
    skin = st.get("skin", SKIN)
    skin_sh = st.get("skin_sh", SKIN_SH)
    wpn = st.get("wpn", wpn_greatsword)

    im = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    px = 60 + pose.get("dx", 0)
    py = 88 + bob + pose.get("dy", 0)
    chest = (px + math.sin(lean) * -26, py - 27 + math.cos(lean) * -1)
    head = (chest[0] + math.sin(lean) * -13, chest[1] - 16)
    shadow(d, px + pose.get("dx", 0) * 0.5, GROUND + 2, 24)

    legF, legB = pose.get("legF", (0, 0)), pose.get("legB", (0, 0))
    armF, armB = pose.get("armF", (0.5, 0.85)), pose.get("armB", (-0.45, 0.7))

    def limb2(hip, a_thigh, a_shin, back):
        base = cloth_dk if back else cloth
        shade = (18, 12, 22, 255) if back else cloth_dk
        light = cloth_lt if not back else cloth
        k = (hip[0] + math.sin(a_thigh) * 19, hip[1] + math.cos(a_thigh) * 19)
        f = (k[0] + math.sin(a_thigh + a_shin) * 19, k[1] + math.cos(a_thigh + a_shin) * 19)
        draw_limb(d, hip, k, 11, 8, base, shade, light)
        draw_limb(d, k, f, 8, 6, base, shade, light)
        bx, by = f
        d.line([(bx - 2, by), (bx + 6, by + 1)], fill=OUTLINE, width=8)
        d.line([(bx - 2, by), (bx + 5, by + 1)], fill=metal_dk if back else metal, width=6)
        d.line([(bx - 2, by - 2), (bx + 3, by - 1)], fill=metal_lt, width=2)
        return f

    def arm2(sh, a_up, a_lo, back, hand_col=None):
        base = cloak_dk if back else cloak
        e = (sh[0] + math.sin(a_up) * 14, sh[1] + math.cos(a_up) * 14)
        h = (e[0] + math.sin(a_up + a_lo) * 13, e[1] + math.cos(a_up + a_lo) * 13)
        draw_limb(d, sh, e, 9, 7, base, cloak_dk, cloak_lt)
        draw_limb(d, e, h, 7, 5, base, cloak_dk, cloak_lt)
        if hand_col:
            d.ellipse([h[0] - 4, h[1] - 4, h[0] + 4, h[1] + 4], fill=OUTLINE)
            d.ellipse([h[0] - 3, h[1] - 3, h[0] + 3, h[1] + 3], fill=hand_col)
        return h

    limb2((px - 2, py), *legB, back=True)
    armB_h = arm2((chest[0] - 3, chest[1] + 3), *armB, back=True, hand_col=skin_sh)

    cape_sway = pose.get("cape", 0)
    cape_pts = [(chest[0] - 8, chest[1] - 4), (chest[0] + 6, chest[1] - 4),
                (chest[0] + 4 + cape_sway, py + 14), (chest[0] - 14 + cape_sway, py + 12),
                (chest[0] - 18 + cape_sway * 1.4, py + 2)]
    d.polygon(cape_pts, fill=cloak_dk)
    d.line(cape_pts + [cape_pts[0]], fill=OUTLINE, width=2)

    grad_body(d, chest[0], chest[1] - 6, py + 2, 20, 17, cloak, cloak_dk, cloak_lt)
    d.ellipse([chest[0] - 15, chest[1] - 10, chest[0] + 9, chest[1] + 6], fill=metal)
    d.arc([chest[0] - 15, chest[1] - 10, chest[0] + 9, chest[1] + 6], 0, 360, fill=OUTLINE, width=2)
    d.arc([chest[0] - 13, chest[1] - 8, chest[0] + 5, chest[1] + 2], 200, 330, fill=metal_lt, width=2)
    d.line([(chest[0] - 8, py - 4), (chest[0] + 8, py - 4)], fill=OUTLINE, width=5)
    d.line([(chest[0] - 8, py - 4), (chest[0] + 8, py - 4)], fill=trim, width=3)
    emb = st.get("emblem", "diamond")
    if emb == "diamond":
        d.line([(chest[0], chest[1] - 2), (chest[0] - 3, chest[1] + 4), (chest[0], chest[1] + 8), (chest[0] + 3, chest[1] + 4), (chest[0], chest[1] - 2)], fill=trim, width=2)
    elif emb == "cross":
        d.line([(chest[0], chest[1]), (chest[0], chest[1] + 7)], fill=trim, width=2)
        d.line([(chest[0] - 3, chest[1] + 2), (chest[0] + 3, chest[1] + 2)], fill=trim, width=2)
    elif emb == "fang":
        d.polygon([(chest[0] - 3, chest[1]), (chest[0] + 3, chest[1]), (chest[0], chest[1] + 8)], fill=trim)

    limb2((px + 2, py), *legF, back=False)

    hx, hy = head
    hood = st.get("hood", "point")
    d.ellipse([hx - 11, hy - 12, hx + 11, hy + 10], fill=OUTLINE)
    d.ellipse([hx - 9, hy - 10, hx + 9, hy + 8], fill=cloth)
    d.ellipse([hx - 6, hy - 2, hx + 7, hy + 7], fill=skin)
    d.ellipse([hx - 6, hy - 2, hx + 7, hy + 2], fill=(30, 18, 24, 255))
    d.line([(hx - 6, hy + 1), (hx + 7, hy + 1)], fill=(24, 14, 20, 255), width=3)
    d.point([(hx + 2, hy + 3), (hx + 5, hy + 3)], fill=(20, 12, 16, 255))
    d.arc([hx - 9, hy - 10, hx + 9, hy + 8], 150, 340, fill=cloth_lt, width=2)
    if hood == "point":
        d.polygon([(hx - 2, hy - 12), (hx + 8, hy - 10), (hx + 4, hy - 16)], fill=cloak)
        d.line([(hx - 2, hy - 12), (hx + 8, hy - 10), (hx + 4, hy - 16), (hx - 2, hy - 12)], fill=OUTLINE, width=1)
    elif hood == "crown":
        d.polygon([(hx - 8, hy - 11), (hx - 8, hy - 16), (hx - 4, hy - 12), (hx, hy - 17), (hx + 4, hy - 12), (hx + 8, hy - 16), (hx + 8, hy - 11)], fill=trim, outline=OUTLINE)
    elif hood == "hat":
        d.polygon([(hx - 4, hy - 10), (hx + 2, hy - 26), (hx + 10, hy - 9)], fill=cloak, outline=OUTLINE)
        d.line([(hx - 8, hy - 10), (hx + 12, hy - 9)], fill=trim, width=3)

    hand = arm2((chest[0] + 4, chest[1] + 2), *armF, back=False, hand_col=skin)
    wep = pose.get("wep", None)
    if wep:
        ang, reach = wep
        try:
            wpn(d, hand[0], hand[1], ang, reach=reach)
        except TypeError:
            wpn(d, hand[0], hand[1], ang)
    smear = pose.get("smear", None)
    if smear:
        a0, a1, rr = smear
        d.arc([hand[0] - rr, hand[1] - rr, hand[0] + rr, hand[1] + rr], a0, a1, fill=(232, 72, 88, 130), width=9)
        d.arc([hand[0] - rr * 0.8, hand[1] - rr * 0.8, hand[0] + rr * 0.8, hand[1] + rr * 0.8], a0 + 6, a1 - 6, fill=(255, 130, 120, 90), width=4)

    layers = []
    if pose.get("fx") == "cast":
        layers.append(glow_layer(im.size, hand[0] + 6, hand[1] - 26, 10 + pose.get("fxr", 4), st.get("glow", VIOLET), 130))
    if pose.get("fx") == "dust":
        for ox, oy, r in pose.get("dust", []):
            layers.append(glow_layer(im.size, ox, oy, r, (168, 150, 134, 255), 80))
    if pose.get("fx") == "wisps":
        for ox, oy, r in pose.get("wisps", []):
            layers.append(glow_layer(im.size, ox, oy, r, st.get("glow", VIOLET), 90))
    for lay in layers:
        im.alpha_composite(lay)
    return im


def leg_angles(theta):
    def leg(ph):
        thigh = 0.55 * math.sin(ph)
        knee = max(0.0, -0.9 * math.sin(ph - 1.1)) + 0.12
        return (thigh, knee)
    return leg(theta), leg(theta + math.pi)


def build_class_sheet(st, out_rel):
    sheet = Image.new("RGBA", (128 * 8, 128 * 6), (0, 0, 0, 0))

    def put(row, col, im):
        sheet.alpha_composite(im, (col * 128, row * 128))

    rest = math.pi - 0.35
    for i in range(8):
        t = i / 8 * TAU
        pose = {"legF": (0.06, 0.10), "legB": (-0.10, 0.16),
                "armF": (0.5, 0.85), "armB": (-0.45, 0.7),
                "wep": (rest, 52), "cape": int(round(2.0 * math.sin(t + 0.8)))}
        put(0, i, hero_frame(pose, bob=int(round(1.4 * math.sin(t))), st=st))
    for i in range(8):
        t = i / 8 * TAU
        lf, lb = leg_angles(t)
        bob = -int(round(2.6 * abs(math.sin(t))))
        pose = {"legF": lf, "legB": lb,
                "armF": (-0.7 * math.sin(t), 0.75), "armB": (0.7 * math.sin(t), 0.8),
                "wep": (rest + 0.9 - 0.15 * math.sin(t), 50),
                "cape": int(round(4 * math.cos(t))), "dx": 2}
        put(1, i, hero_frame(pose, bob=bob, lean=0.10, st=st))
    for i in range(8):
        if i < 3:
            a = -2.4 + i * 0.28
            pose = {"legF": (0.28, 0.18), "legB": (-0.34, 0.30),
                    "armF": (-2.5 + i * 0.2, 0.5), "armB": (0.6, 0.55),
                    "wep": (a, 56), "cape": -3, "dx": -2}
            put(2, i, hero_frame(pose, bob=-2, lean=-0.06, st=st))
        elif i < 6:
            t = (i - 3) / 3
            a = -1.7 + t * 2.6
            pose = {"legF": (0.5, 0.14), "legB": (-0.5, 0.35),
                    "armF": (a - 1.2, 0.25), "armB": (-0.5, 0.6),
                    "wep": (a, 58), "smear": (250, 60 + int(150 * t), 62), "cape": 5, "dx": 3 + i - 3}
            put(2, i, hero_frame(pose, bob=-3, lean=0.14, st=st))
        else:
            t = (i - 5) / 3
            pose = {"legF": (0.2, 0.2), "legB": (-0.2, 0.25),
                    "armF": (0.9 - t * 0.4, 0.6), "armB": (-0.3, 0.7),
                    "wep": (rest + 0.5 + t * 0.4, 52), "cape": 2}
            put(2, i, hero_frame(pose, bob=-1, lean=0.05, st=st))
    for i in range(8):
        t = i / 8
        dust = [(30 - i * 2, GROUND - 2, 5 + i % 3), (44 - i * 3, GROUND - 4, 4), (20 - i, GROUND + 1, 3)]
        pose = {"legF": (1.15 - t * 0.3, 0.35), "legB": (-0.95 + t * 0.2, 0.9),
                "armF": (-2.2, 0.9), "armB": (2.2, 0.4),
                "wep": (math.pi * 0.82, 46), "cape": 8, "dx": 4,
                "fx": "dust", "dust": dust, "dy": 13}
        put(3, i, hero_frame(pose, bob=-2, lean=-0.12, st=st))
    for i in range(8):
        t = i / 8 * TAU
        pose = {"legF": (0.10, 0.12), "legB": (-0.14, 0.2),
                "armF": (-2.6 + 0.1 * math.sin(t), 0.35), "armB": (-0.4, 0.9),
                "wep": (math.pi - 1.9, 48), "cape": int(round(2 * math.sin(t))),
                "fx": "cast", "fxr": 3 + int(3 * (0.5 + 0.5 * math.sin(t)))}
        put(4, i, hero_frame(pose, bob=int(round(1.2 * math.sin(t))), st=st))
    for i in range(8):
        if i < 2:
            pose = {"legF": (0.4, 0.3), "legB": (-0.45, 0.4),
                    "armF": (-2.9, 0.4), "armB": (-2.6, 0.5),
                    "wep": (rest - 1.0, 46), "cape": -6, "dx": -4, "dy": -2}
            put(5, i, hero_frame(pose, bob=-1, lean=-0.22, st=st))
        elif i < 5:
            t = (i - 2) / 3
            pose = {"legF": (0.9 * t + 0.2, 0.7), "legB": (-0.8 * t - 0.2, 1.1),
                    "armF": (-2.2 + t, 1.2), "armB": (-1.8 + t, 1.0),
                    "wep": (rest - 0.7, 44), "cape": -3, "dx": -3, "dy": int(8 * t)}
            put(5, i, hero_frame(pose, bob=0, lean=-0.1 - 0.15 * t, st=st))
        else:
            wisps = [(40 - j * 9, 60 - j * 7, 3 + j % 3) for j in range(4)]
            pose = {"legF": (1.5, 1.9), "legB": (-1.2, 2.0),
                    "armF": (-0.6, 1.9), "armB": (-0.4, 1.8),
                    "wep": (rest - 0.3, 40), "cape": 0, "dx": -2, "dy": 16,
                    "fx": "wisps", "wisps": wisps}
            put(5, i, hero_frame(pose, bob=0, st=st))
    if out_rel:
        sheet.save(out_path(out_rel))
    return sheet


def class_portrait(st, out_rel):
    im = Image.new("RGBA", (192, 192), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bg = st.get("cloak", CLOAK)
    d.rectangle([0, 0, 191, 191], fill=tuple(max(0, c - 130) for c in bg[:3]) + (255,))
    d.rectangle([0, 0, 191, 191], outline=GOLD_DK, width=4)
    d.rectangle([6, 6, 185, 185], outline=GOLD, width=1)
    for corner in ((10, 10), (181, 10), (10, 181), (181, 181)):
        d.polygon([corner, (corner[0] + 8, corner[1]), (corner[0], corner[1] + 8)], fill=GOLD)
    cx, cy = 96, 120
    d.polygon([(cx - 62, 192), (cx + 62, 192), (cx + 40, 128), (cx - 40, 128)], fill=bg)
    d.line([(cx - 62, 192), (cx - 40, 128)], fill=OUTLINE, width=3)
    d.line([(cx + 62, 192), (cx + 40, 128)], fill=OUTLINE, width=3)
    d.ellipse([cx - 30, cy - 96, cx + 30, cy - 36], fill=st.get("cloth", CLOTH))
    d.ellipse([cx - 22, cy - 74, cx + 22, cy - 30], fill=SKIN)
    d.ellipse([cx - 22, cy - 74, cx + 22, cy - 56], fill=(30, 18, 24, 255))
    for ex in (-10, 10):
        d.ellipse([cx + ex - 4, cy - 62, cx + ex + 4, cy - 54], fill=(24, 14, 18, 255))
        d.point([(cx + ex - 1, cy - 59), (cx + ex + 1, cy - 59)], fill=(240, 240, 255, 255))
    d.line([(cx - 12, cy - 44), (cx + 12, cy - 44)], fill=(120, 70, 66, 255), width=3)
    if st.get("hood", "point") == "crown":
        d.polygon([(cx - 26, cy - 92), (cx - 26, cy - 112), (cx - 13, cy - 98), (cx, cy - 116), (cx + 13, cy - 98), (cx + 26, cy - 112), (cx + 26, cy - 92)], fill=GOLD, outline=OUTLINE)
    if out_rel:
        im.save(out_path(out_rel))
    return im


# ============================ CLASS STYLES ============================
CLASS_STYLES = {
    "bloodblade": dict(cloak=C("#8e1f2f"), cloak_dk=C("#5d1420"), cloak_lt=C("#c94b55"), cloth=C("#2c2032"), metal=C("#707a8a"), trim=GOLD, wpn=wpn_greatsword, emblem="diamond"),
    "crimson_executioner": dict(cloak=C("#6e0f1e"), cloak_dk=C("#430a14"), cloak_lt=C("#b03a48"), cloth=C("#1e1426"), metal=C("#5a6472"), trim=C("#ff4a5a"), wpn=wpn_greatsword, emblem="fang", hood="crown"),
    "ironclad_warden": dict(cloak=C("#3d4a5e"), cloak_dk=C("#26303f"), cloak_lt=C("#6d80a0"), cloth=C("#232c38"), metal=C("#9aa8bc"), trim=GOLD, wpn=wpn_warhammer, emblem="cross"),
    "dread_juggernaut": dict(cloak=C("#2c3440"), cloak_dk=C("#1a2029"), cloak_lt=C("#55647a"), cloth=C("#161c24"), metal=C("#8494a8"), trim=C("#c8464e"), wpn=wpn_warhammer, emblem="cross", hood="crown"),
    "duskstalker": dict(cloak=C("#28324e"), cloak_dk=C("#181f33"), cloak_lt=C("#4a5a86"), cloth=C("#141a2c"), metal=C("#6a7890"), trim=C("#8fb0ff"), wpn=wpn_dagger, emblem="fang"),
    "nightshade_reaver": dict(cloak=C("#223226"), cloak_dk=C("#141f17"), cloak_lt=C("#3f5a44"), cloth=C("#101812"), metal=C("#5e7264"), trim=C("#7ee08a"), wpn=wpn_scythe, emblem="fang"),
    "feralbinder": dict(cloak=C("#5a4630"), cloak_dk=C("#3a2c1c"), cloak_lt=C("#8a6c48"), cloth=C("#241c12"), metal=C("#7a6a50"), trim=C("#d8b060"), wpn=wpn_spear, emblem="fang"),
    "apex_packlord": dict(cloak=C("#4a3826"), cloak_dk=C("#2e2216"), cloak_lt=C("#745a3c"), cloth=C("#1c150e"), metal=C("#6e5e44"), trim=C("#f0c060"), wpn=wpn_spear, emblem="fang", hood="crown"),
    "hexslinger": dict(cloak=C("#3a2452"), cloak_dk=C("#241634"), cloak_lt=C("#604080"), cloth=C("#180f24"), metal=C("#5a4a70"), trim=C("#b24cee"), wpn=wpn_staff, emblem="diamond", hood="hat", glow=VIOLET),
    "blight_inquisitor": dict(cloak=C("#2e4028"), cloak_dk=C("#1c2818"), cloak_lt=C("#4c6644"), cloth=C("#121a10"), metal=C("#566448"), trim=C("#9ee060"), wpn=wpn_staff, emblem="cross", hood="hat", glow=C("#9ee060")),
    "plague_cantor": dict(cloak=C("#4a4438"), cloak_dk=C("#302c24"), cloak_lt=C("#756c58"), cloth=C("#201c16"), metal=C("#b0a890"), trim=C("#e8d8a0"), wpn=wpn_censer, emblem="cross", glow=C("#e8d8a0")),
    "ossuary_weaver": dict(cloak=C("#d8d2c6"), cloak_dk=C("#a09a8e"), cloak_lt=C("#f4efe6"), cloth=C("#3a3630"), metal=C("#c0b8a8"), trim=C("#8e1f2f"), wpn=wpn_scythe, emblem="diamond", glow=C("#c8d8ff")),
    "ashen_revenant": dict(cloak=C("#464850"), cloak_dk=C("#2c3036"), cloak_lt=C("#6e747e"), cloth=C("#1a1c20"), metal=C("#8a909a"), trim=C("#d0d8e0"), wpn=wpn_pistol, emblem="diamond", glow=VIOLET),
    "sepulcher_sovereign": dict(cloak=C("#6e1430"), cloak_dk=C("#440a1c"), cloak_lt=C("#a03050"), cloth=C("#20101c"), metal=C("#a89060"), trim=GOLD_LT, wpn=wpn_pistol, emblem="fang", hood="crown", glow=VIOLET),
}


# ============================ ENEMY ARCHETYPES ============================
def sheet_grid(cols, rows, fw, fh):
    return Image.new("RGBA", (cols * fw, rows * fh), (0, 0, 0, 0))


def robed_sheet(eye, robe_a, robe_b, attack="claw", aura=VIOLET):
    W = H = 96
    sheet = sheet_grid(6, 4, W, H)
    for row in range(4):
        for f in range(6):
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            t = f / 6 * TAU
            cx = W // 2
            if row == 0:
                fy, sway, reach = 44 + int(round(2.4 * math.sin(t))), int(round(2 * math.sin(t + 1))), 0
            elif row == 1:
                fy, sway, reach = 42 + int(round(3.2 * math.sin(t))), int(round(5 * math.sin(t))), 0
            elif row == 2:
                fy, sway = 40, 0
                reach = int(26 * math.sin(f / 6 * math.pi))
            else:
                fy, sway, reach = 48 + f, 0, 0
            shadow(d, cx, H - 6, 20 if row != 3 else 14, 90)
            hem = []
            n = 7
            for k in range(n + 1):
                hx = cx - 22 + k * (44 / n)
                hz = int(round(6 * math.sin(k * 2.1 + f * 1.4 + (0 if row != 1 else t * 2))))
                hem.append((hx + sway, fy + 34 + hz))
            body = [(cx - 20 + sway, fy + 8), (cx - 16 + sway, fy - 6), (cx, fy - 14), (cx + 16 + sway, fy - 6), (cx + 20 + sway, fy + 8)]
            d.polygon(body + hem[::-1], fill=robe_a)
            d.line(body + hem[::-1] + [body[0]], fill=OUTLINE, width=2)
            d.polygon([(cx - 8 + sway, fy - 10), (cx + 8 + sway, fy - 10), (cx + 6 + sway, fy + 30), (cx - 6 + sway, fy + 30)], fill=robe_b)
            d.ellipse([cx - 13 + sway, fy - 22, cx + 13 + sway, fy + 2], fill=OUTLINE)
            d.ellipse([cx - 11 + sway, fy - 20, cx + 11 + sway, fy], fill=robe_b)
            d.ellipse([cx - 8 + sway, fy - 16, cx + 8 + sway, fy - 2], fill=(12, 6, 16, 255))
            for ex in (-4, 4):
                d.ellipse([cx + ex - 2 + sway, fy - 11, cx + ex + 2 + sway, fy - 7], fill=eye)
            im.alpha_composite(glow_layer(im.size, cx + sway, fy - 9, 9, aura, 120))
            if row == 2 and reach > 0:
                if attack == "claw":
                    sx, sy = cx + 12 + sway, fy + 2
                    ex2, ey2 = sx + reach, sy - 6
                    draw_limb(d, (sx, sy), (ex2, ey2), 7, 4, robe_b, robe_a, robe_b)
                    for c2 in range(3):
                        draw_limb(d, (ex2, ey2), (ex2 + 7, ey2 - 4 + c2 * 4), 3, 1, eye, eye, eye)
                    im.alpha_composite(glow_layer(im.size, ex2, ey2, 8, aura, 110))
                else:
                    bx, by = cx + 16 + sway, fy + 4
                    r = 5 + reach // 4
                    im.alpha_composite(glow_layer(im.size, bx + r, by - r, 6 + r // 2, aura, 140))
                    d.ellipse([bx + r - 4, by - r - 4, bx + r + 4, by - r + 4], fill=eye)
            if row == 3:
                for ox, oy, r in [(cx - 14, fy + 10 - f * 2, 3), (cx + 12, fy + 16 - f * 3, 4), (cx - 2, fy + 24 - f * 4, 3)]:
                    im.alpha_composite(glow_layer(im.size, ox, oy, r, aura, 100))
            sheet.alpha_composite(im, (f * W, row * H))
    return sheet


def beast_sheet(body, belly, attack_kind="bite", spikes=False, tusks=False, eye=C("#ffd050"), big=1.0):
    W = H = 96
    sheet = sheet_grid(6, 4, W, H)
    for row in range(4):
        for f in range(6):
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            t = f / 6 * TAU
            sc = big
            cy = 56 - (int(round(2.5 * abs(math.sin(t)))) if row == 1 else int(round(1.5 * math.sin(t))))
            stretch = int(round(3 * math.sin(t))) if row == 1 else 0
            lunge = int(14 * math.sin(f / 6 * math.pi)) if row == 2 else 0
            cx = 40 + stretch + lunge
            shadow(d, 48, H - 6, 24 * sc, 95)
            bx0, bx1 = cx - 22 * sc, cx + 20 * sc
            by0, by1 = cy - 13 * sc, cy + 13 * sc
            d.ellipse([bx0, by0, bx1, by1], fill=OUTLINE)
            d.ellipse([bx0 + 1, by0 + 1, bx1 - 1, by1 - 1], fill=body)
            d.ellipse([bx0 + 6, by0 + 8, bx1 - 8, by1 - 2], fill=belly)
            if spikes:
                for k in range(5):
                    sx = bx0 + 6 + k * (bx1 - bx0 - 12) / 4
                    d.polygon([(sx - 3, by0 + 2), (sx + 3, by0 + 2), (sx, by0 - 7)], fill=belly, outline=OUTLINE)
            phase = t if row in (1, 2) else 0
            for k, ph_off in enumerate((-1.4, 0.2, 1.6, 3.1)):
                lx = bx0 + 4 + k * (bx1 - bx0 - 8) / 3
                swing = 7 * math.sin(phase + ph_off)
                lift = max(0, int(round(5 * math.cos(phase + ph_off))))
                draw_limb(d, (lx, by1 - 4), (lx + swing, by1 + 12 * sc - lift), 7 * sc, 4 * sc, body, tuple(max(0, c - 30) for c in body[:3]) + (255,), tuple(min(255, c + 20) for c in body[:3]) + (255,))
            hx = bx1 + 6 + (4 if row == 2 else 0)
            hy = cy - 6 + (2 if row == 2 else 0)
            d.ellipse([hx - 12 * sc, hy - 10 * sc, hx + 12 * sc, hy + 10 * sc], fill=OUTLINE)
            d.ellipse([hx - 10 * sc, hy - 8 * sc, hx + 10 * sc, hy + 8 * sc], fill=body)
            d.ellipse([hx - 2 * sc, hy + 1, hx + 10 * sc, hy + 8 * sc], fill=belly)
            jaw = 6 if row == 2 else 2
            d.polygon([(hx + 2 * sc, hy + 4), (hx + 11 * sc, hy + 4 + jaw), (hx + 2 * sc, hy + 8)], fill=(30, 16, 20, 255))
            if tusks:
                d.polygon([(hx + 4 * sc, hy + 4), (hx + 6 * sc, hy + 4), (hx + 5 * sc, hy - 4)], fill=(240, 232, 210, 255), outline=OUTLINE)
                d.polygon([(hx + 8 * sc, hy + 4), (hx + 10 * sc, hy + 4), (hx + 9 * sc, hy - 2)], fill=(240, 232, 210, 255), outline=OUTLINE)
            d.ellipse([hx + 2 * sc, hy - 5 * sc, hx + 6 * sc, hy - 1 * sc], fill=eye)
            d.polygon([(bx0, by0 + 3), (bx0 - 14 * sc, by0 - 4 + (5 * math.sin(t * 2) if row == 1 else 0)), (bx0 - 2, by0 + 9)], fill=body, outline=OUTLINE)
            if row == 2 and attack_kind == "bite":
                im.alpha_composite(glow_layer(im.size, hx + 14 * sc, hy + 2, 7, (255, 120, 90, 255), 90))
            if row == 3:
                for k in range(4):
                    im.alpha_composite(glow_layer(im.size, cx - 12 + k * 8, by1 - k * 7, 3 + k % 3, (200, 60, 60, 255), 80))
            sheet.alpha_composite(im, (f * W, row * H))
    return sheet


def spider_sheet(body, eye=C("#ff5a50")):
    W = H = 96
    sheet = sheet_grid(6, 4, W, H)
    for row in range(4):
        for f in range(6):
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            t = f / 6 * TAU
            cy = 52 + (int(round(3 * math.sin(t))) if row == 1 else int(round(1.5 * math.sin(t))))
            lunge = int(12 * math.sin(f / 6 * math.pi)) if row == 2 else 0
            cx = 42 + lunge
            shadow(d, 48, H - 6, 26, 95)
            for k in range(4):
                ph = t * (1 if row == 1 else 0.4) + k * 1.5
                for side in (-1, 1):
                    j1 = (cx + side * 8, cy - 6)
                    j2 = (cx + side * 26 + 6 * math.sin(ph) * side, cy - 20 + 3 * math.cos(ph))
                    j3 = (cx + side * 40 + 8 * math.sin(ph) * side, cy + 14)
                    draw_limb(d, j1, j2, 4, 3, body, body, body)
                    draw_limb(d, j2, j3, 3, 2, body, body, body)
            d.ellipse([cx - 16, cy - 14, cx + 18, cy + 14], fill=OUTLINE)
            d.ellipse([cx - 14, cy - 12, cx + 16, cy + 12], fill=body)
            d.ellipse([cx - 20, cy - 8, cx - 2, cy + 8], fill=tuple(max(0, c - 24) for c in body[:3]) + (255,))
            for ex in (4, 9):
                d.ellipse([cx + ex - 2, cy - 6, cx + ex + 2, cy - 2], fill=eye)
                d.ellipse([cx + ex - 2, cy + 1, cx + ex + 2, cy + 5], fill=eye)
            im.alpha_composite(glow_layer(im.size, cx + 6, cy - 3, 6, eye, 70))
            d.polygon([(cx + 16, cy - 4), (cx + 30, cy - 8), (cx + 16, cy + 4)], fill=body, outline=OUTLINE)
            if row == 2:
                im.alpha_composite(glow_layer(im.size, cx + 26, cy - 2, 7, (255, 120, 90, 255), 100))
            if row == 3:
                for k in range(4):
                    im.alpha_composite(glow_layer(im.size, cx - 10 + k * 8, cy + 8 - k * 6, 3 + k % 3, (120, 200, 120, 255), 70))
            sheet.alpha_composite(im, (f * W, row * H))
    return sheet


def robot_sheet(core, metal, metal_dk, heavy=1.0):
    W = H = 96
    sheet = sheet_grid(6, 4, W, H)
    for row in range(4):
        for f in range(6):
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            t = f / 6 * TAU
            bob = int(round(2 * math.sin(t))) if row in (0, 1) else 0
            lunge = int(10 * math.sin(f / 6 * math.pi)) if row == 2 else 0
            fall = f * 3 if row == 3 else 0
            cx = 44 + lunge
            cy = 50 + bob + fall
            shadow(d, 48, H - 6, 22 * heavy, 100)
            legF = (0.3 * math.sin(t), 0.2) if row == 1 else (0.1, 0.1)
            legB = (-0.3 * math.sin(t), 0.25) if row == 1 else (-0.1, 0.15)
            for (dx0, la), dk in (((-6, legB), True), ((4, legF), False)):
                hx2 = cx + dx0
                k = (hx2 + math.sin(la[0]) * 13 * heavy, cy + 14 * heavy)
                f2 = (k[0] + math.sin(la[0] + la[1]) * 12 * heavy, k[1] + math.cos(la[0] + la[1]) * 12 * heavy)
                draw_limb(d, (hx2, cy + 10 * heavy), k, 11 * heavy, 8 * heavy, metal_dk if dk else metal, metal_dk, STEEL_LT)
                draw_limb(d, k, f2, 9 * heavy, 7 * heavy, metal_dk if dk else metal, metal_dk, STEEL_LT)
                d.rectangle([f2[0] - 6 * heavy, f2[1] - 2, f2[0] + 6 * heavy, f2[1] + 5], fill=metal_dk, outline=OUTLINE)
            d.rectangle([cx - 17 * heavy, cy - 18 * heavy, cx + 15 * heavy, cy + 12 * heavy], fill=OUTLINE)
            d.rectangle([cx - 15 * heavy, cy - 16 * heavy, cx + 13 * heavy, cy + 10 * heavy], fill=metal)
            d.rectangle([cx - 15 * heavy, cy + 2 * heavy, cx + 13 * heavy, cy + 10 * heavy], fill=metal_dk)
            cr = 5 * heavy
            d.ellipse([cx - cr, cy - 6 * heavy - cr, cx + cr, cy - 6 * heavy + cr], fill=OUTLINE)
            d.ellipse([cx - cr + 1, cy - 6 * heavy - cr + 1, cx + cr - 1, cy - 6 * heavy + cr - 1], fill=core)
            im.alpha_composite(glow_layer(im.size, cx, cy - 6 * heavy, 9 * heavy, core, 120))
            d.line([(cx - 15 * heavy, cy - 16 * heavy), (cx + 13 * heavy, cy - 16 * heavy)], fill=STEEL_LT, width=2)
            sh_y = cy - 18 * heavy
            armF = (0.6 * math.sin(t), 0.3) if row == 1 else ((-1.9 + f / 6 * 2.4, 0.25) if row == 2 else (0.15, 0.2))
            ex2 = (cx + 17 * heavy + math.sin(armF[0]) * 15 * heavy, sh_y + 8 + math.cos(armF[0]) * 14 * heavy)
            hnd = (ex2[0] + math.sin(armF[0] + armF[1]) * 13 * heavy, ex2[1] + math.cos(armF[0] + armF[1]) * 12 * heavy)
            draw_limb(d, (cx + 13 * heavy, sh_y + 8), ex2, 10 * heavy, 8 * heavy, metal, metal_dk, STEEL_LT)
            draw_limb(d, ex2, hnd, 8 * heavy, 9 * heavy, metal, metal_dk, STEEL_LT)
            d.rectangle([hnd[0] - 6 * heavy, hnd[1] - 5 * heavy, hnd[0] + 6 * heavy, hnd[1] + 5 * heavy], fill=metal_dk, outline=OUTLINE)
            ex3 = (cx - 19 * heavy, sh_y + 10)
            hnd3 = (ex3[0] - 6, ex3[1] + 20)
            draw_limb(d, (cx - 13 * heavy, sh_y + 8), ex3, 9 * heavy, 7 * heavy, metal_dk, metal_dk, STEEL_LT)
            draw_limb(d, ex3, hnd3, 7 * heavy, 8 * heavy, metal_dk, metal_dk, STEEL_LT)
            d.ellipse([cx - 10 * heavy, cy - 30 * heavy - 10, cx + 8 * heavy, cy - 30 * heavy + 8], fill=OUTLINE)
            d.ellipse([cx - 8 * heavy, cy - 30 * heavy - 8, cx + 6 * heavy, cy - 30 * heavy + 6], fill=metal)
            d.ellipse([cx - 5 * heavy, cy - 30 * heavy - 3, cx + 3 * heavy, cy - 30 * heavy + 3], fill=(10, 10, 16, 255))
            d.point([(cx - 2 * heavy, cy - 30 * heavy), (cx + 1 * heavy, cy - 30 * heavy)], fill=core)
            if row == 2:
                im.alpha_composite(glow_layer(im.size, hnd[0] + 8, hnd[1], 9, core, 130))
            if row == 3:
                for k in range(4):
                    im.alpha_composite(glow_layer(im.size, cx - 8 + k * 7, cy - 4 - k * 6, 3 + k % 3, core, 80))
            sheet.alpha_composite(im, (f * W, row * H))
    return sheet


def gunner_sheet():
    W = H = 96
    st = dict(cloak=C("#3d4a5e"), cloak_dk=C("#26303f"), cloak_lt=C("#6d80a0"), cloth=C("#232c38"),
              metal=C("#9aa8bc"), trim=C("#c8862a"), wpn=wpn_pistol, emblem="cross")
    sheet = sheet_grid(6, 4, W, H)

    def put(row, col, im):
        sheet.alpha_composite(im, (col * W, row * H))

    for i in range(8):
        t = i / 8 * TAU
        pose = {"legF": (0.06, 0.10), "legB": (-0.10, 0.16), "armF": (0.9, 0.15), "armB": (-0.45, 0.7), "wep": (0.0, 30)}
        put(0, i % 6, hero_frame(pose, int(round(1.4 * math.sin(t))), 0, st).crop((16, 16, 112, 112)))
    for i in range(6):
        t = i / 6 * TAU
        lf, lb = leg_angles(t)
        pose = {"legF": lf, "legB": lb, "armF": (0.9, 0.15), "armB": (0.5 * math.sin(t), 0.8), "wep": (0.0, 30)}
        put(1, i, hero_frame(pose, -int(round(2.0 * abs(math.sin(t)))), 0.08, st).crop((16, 16, 112, 112)))
    for i in range(6):
        pose = {"legF": (0.35, 0.2), "legB": (-0.35, 0.3), "armF": (0.15, 0.05), "armB": (-0.5, 0.6), "wep": (0.0, 30)}
        im = hero_frame(pose, -1, 0.0, st).crop((16, 16, 112, 112))
        if i >= 2:
            d = ImageDraw.Draw(im)
            wpn_pistol(d, 56, 52, 0.0, flash=(2 <= i <= 4))
            im.alpha_composite(glow_layer(im.size, 66, 52, 8, FIRE, 140))
        put(2, i, im)
    for i in range(6):
        pose = {"legF": (1.2, 1.6), "legB": (-1.0, 1.7), "armF": (-0.6, 1.8), "armB": (-0.4, 1.7), "wep": (1.2, 26), "dy": 18}
        im = hero_frame(pose, 0, -0.1, st).crop((16, 16, 112, 112))
        for k in range(3):
            im.alpha_composite(glow_layer(im.size, 40 + k * 10, 80 - k * 8, 3 + k % 3, VIOLET, 80))
        put(3, i, im)
    return sheet


def blob_sheet(flesh, glow):
    W = H = 96
    sheet = sheet_grid(6, 4, W, H)
    for row in range(4):
        for f in range(6):
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            t = f / 6 * TAU
            pulse = 1.0 + 0.10 * math.sin(t * 2)
            cy = 52 + (int(round(4 * math.sin(t))) if row == 1 else int(round(2 * math.sin(t))))
            lunge = int(10 * math.sin(f / 6 * math.pi)) if row == 2 else 0
            cx = 46 + lunge
            rx, ry = 20 * pulse, 16 / pulse
            shadow(d, 48, H - 6, 20, 90)
            d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=OUTLINE)
            d.ellipse([cx - rx + 1, cy - ry + 1, cx + rx - 1, cy + ry - 1], fill=flesh)
            d.ellipse([cx - rx * 0.5, cy - ry * 0.4, cx + rx * 0.5, cy + ry * 0.6], fill=tuple(min(255, c + 30) for c in flesh[:3]) + (255,))
            for k in range(5):
                ang = -0.6 + k * 0.5 + 0.3 * math.sin(t + k)
                tx = cx + math.cos(ang) * (rx + 8)
                ty = cy + math.sin(ang) * (ry + 6) + 4
                draw_limb(d, (cx + math.cos(ang) * rx * 0.7, cy + math.sin(ang) * ry * 0.7), (tx, ty), 5, 2, flesh, flesh, flesh)
            d.ellipse([cx - 4, cy - 8, cx + 6, cy + 2], fill=(240, 240, 230, 255))
            d.ellipse([cx + 1, cy - 6, cx + 5, cy - 1], fill=(40, 20, 24, 255))
            im.alpha_composite(glow_layer(im.size, cx, cy, 12, glow, 80))
            if row == 2:
                d.ellipse([cx + rx, cy - 5, cx + rx + 12, cy + 5], fill=glow)
                im.alpha_composite(glow_layer(im.size, cx + rx + 8, cy, 8, glow, 130))
            if row == 3:
                for k in range(4):
                    im.alpha_composite(glow_layer(im.size, cx - 10 + k * 8, cy - k * 8, 4 + k % 3, glow, 90))
            sheet.alpha_composite(im, (f * W, row * H))
    return sheet


def bird_sheet(body, wing, eye=C("#ffe070")):
    W = H = 96
    sheet = sheet_grid(6, 4, W, H)
    for row in range(4):
        for f in range(6):
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            t = f / 6 * TAU
            flap = math.sin(t * 2) if row in (0, 1) else math.sin(t)
            cy = 40 + (int(round(3 * math.sin(t * 2))) if row == 1 else int(round(2 * math.sin(t * 1.2))))
            lunge = int(10 * math.sin(f / 6 * math.pi)) if row == 2 else 0
            cx = 44 + lunge
            shadow(d, 48, H - 6, 12, 60)
            for side in (-1, 1):
                pts = [(cx, cy - 2), (cx - side * 6, cy - 10 - 14 * abs(flap)), (cx - side * 26, cy - 4 - 22 * abs(flap)), (cx - side * 20, cy + 8), (cx - side * 6, cy + 6)]
                d.polygon(pts, fill=wing if side == 1 else tuple(max(0, c - 26) for c in wing[:3]) + (255,), outline=OUTLINE)
            d.ellipse([cx - 10, cy - 7, cx + 12, cy + 8], fill=OUTLINE)
            d.ellipse([cx - 8, cy - 5, cx + 10, cy + 6], fill=body)
            d.polygon([(cx + 10, cy - 2), (cx + 20, cy + 1), (cx + 10, cy + 4)], fill=GOLD, outline=OUTLINE)
            d.ellipse([cx + 3, cy - 4, cx + 8, cy + 1], fill=eye)
            d.polygon([(cx - 9, cy + 4), (cx - 22, cy + 6 + 3 * math.sin(t)), (cx - 9, cy + 9)], fill=body, outline=OUTLINE)
            for k in range(3):
                draw_limb(d, (cx - 2 + k * 3, cy + 7), (cx - 3 + k * 4, cy + 14), 2, 1, GOLD_DK, GOLD, GOLD_LT)
            if row == 2:
                im.alpha_composite(glow_layer(im.size, cx + 18, cy, 9, C("#60d6fa"), 130))
                d.ellipse([cx + 12, cy - 3, cx + 26, cy + 4], fill=C("#60d6fa"))
            if row == 3:
                for k in range(4):
                    im.alpha_composite(glow_layer(im.size, cx - 8 + k * 7, cy + 6 - k * 7, 3 + k % 3, C("#60d6fa"), 80))
            sheet.alpha_composite(im, (f * W, row * H))
    return sheet


def skeleton_sheet(armor, trim, glow=None):
    W = H = 96
    st = dict(cloak=armor, cloak_dk=tuple(max(0, c - 34) for c in armor[:3]) + (255,), cloak_lt=tuple(min(255, c + 40) for c in armor[:3]) + (255,),
              cloth=C("#c8c2b2"), cloth_dk=C("#8a8578"), cloth_lt=C("#efe9dc"),
              metal=armor, metal_dk=tuple(max(0, c - 40) for c in armor[:3]) + (255,), metal_lt=tuple(min(255, c + 46) for c in armor[:3]) + (255,),
              trim=trim, skin=C("#e8e2d2"), skin_sh=C("#a8a294"),
              wpn=wpn_greatsword, emblem="fang", glow=glow or VIOLET)
    sheet = sheet_grid(6, 4, W, H)

    def put(row, col, im):
        sheet.alpha_composite(im, (col * W, row * H))

    for i in range(8):
        t = i / 8 * TAU
        pose = {"legF": (0.06, 0.10), "legB": (-0.10, 0.16), "armF": (0.5, 0.85), "armB": (-0.45, 0.7), "wep": (math.pi - 0.35, 46)}
        put(0, i % 6, hero_frame(pose, int(round(1.4 * math.sin(t))), 0, st).crop((14, 12, 114, 114)))
    for i in range(6):
        t = i / 6 * TAU
        lf, lb = leg_angles(t)
        pose = {"legF": lf, "legB": lb, "armF": (-0.6 * math.sin(t), 0.75), "armB": (0.6 * math.sin(t), 0.8), "wep": (math.pi + 0.55, 44)}
        put(1, i, hero_frame(pose, -int(round(2.2 * abs(math.sin(t)))), 0.1, st).crop((14, 12, 114, 114)))
    for i in range(6):
        t = i / 6
        if i < 3:
            a = -2.4 + i * 0.3
            pose = {"legF": (0.3, 0.2), "legB": (-0.35, 0.3), "armF": (-2.4 + i * 0.2, 0.4), "armB": (0.6, 0.5), "wep": (a, 50)}
            put(2, i, hero_frame(pose, -2, -0.06, st).crop((14, 12, 114, 114)))
        else:
            a = -1.5 + (i - 2) / 4 * 2.4
            pose = {"legF": (0.5, 0.15), "legB": (-0.5, 0.35), "armF": (a - 1.1, 0.25), "armB": (-0.5, 0.6), "wep": (a, 52), "smear": (250, 60 + int(140 * t), 56)}
            put(2, i, hero_frame(pose, -3, 0.14, st).crop((14, 12, 114, 114)))
    for i in range(6):
        t = i / 6
        pose = {"legF": (1.2 * t + 0.2, 1.4), "legB": (-1.0 * t - 0.2, 1.5), "armF": (-1.8 + t, 1.6), "armB": (-1.5 + t, 1.5), "wep": (math.pi - 0.9, 40), "dy": int(12 * t)}
        im = hero_frame(pose, 0, -0.1 - 0.1 * t, st).crop((14, 12, 114, 114))
        for k in range(3):
            im.alpha_composite(glow_layer(im.size, 44 - k * 10, 60 + k * 6, 3 + k % 3, glow or VIOLET, 90))
        put(3, i, im)
    return sheet


# ============================ BOSSES ============================
def serpent_sheet():
    """Bakunawa — buried serpent coil boss, 6x3 @144. Row0 submerged idle,
    row1 rise/ready (coils lift, fins flare), row2 attack (jaw open + breath)."""
    FW = FH = 144
    sea = C("#1d2a3a")
    sea_dk = C("#121a26")
    sea_lt = C("#33506b")
    fin = C("#7c2436")
    fin_lt = C("#b0404f")
    gold = C("#ffd050")
    sheet = sheet_grid(6, 3, FW, FH)

    def put(row, col, im):
        sheet.alpha_composite(im, (col * FW, row * FH))

    def serpent(f, row):
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        rise = (0.0, 0.35, 0.7)[row]
        sway = math.sin(f / 6 * TAU) * 8
        base_y = 126 - rise * 22
        shadow(d, 72, 134, 52, 130)
        spine = []
        for i in range(9):
            t = i / 8
            x = 20 + i * 13 + sway * (1 - t * 0.4)
            y = base_y - math.sin(t * math.pi) * (26 + rise * 44) - t * (10 + rise * 14)
            spine.append((x, y))
        for i in range(len(spine) - 1, -1, -1):
            x, y = spine[i]
            w = 13 + 15 * (i / 8)
            if i < len(spine) - 1:
                nx, ny = spine[i + 1]
                d.line([(x, y), (nx, ny)], fill=OUTLINE, width=int(w * 2) + 5)
                d.line([(x, y), (nx, ny)], fill=sea_dk if i % 2 else sea, width=int(w * 2))
                d.line([(x - 2, y - 2), (nx - 2, ny - 2)], fill=sea_lt, width=3)
        for i in (2, 4, 6):
            x, y = spine[i]
            fh = 10 + (14 if row >= 1 else 0)
            d.polygon([(x - 4, y - 8), (x + 6, y - 8 - fh), (x + 12, y - 6), (x + 4, y - 4)], fill=fin, outline=OUTLINE)
            d.polygon([(x + 1, y - 7), (x + 7, y - 8 - fh * 0.7), (x + 10, y - 5)], fill=fin_lt)
            fin_dk = C("#5a1826")
            d.polygon([(x + 2, y + 10), (x - 2, y + 18), (x + 8, y + 12)], fill=fin_dk, outline=OUTLINE)
        hx, hy = spine[8][0] + 6, spine[8][1] - 6
        d.ellipse([hx - 24, hy - 20, hx + 26, hy + 20], fill=OUTLINE)
        d.ellipse([hx - 22, hy - 18, hx + 24, hy + 18], fill=sea)
        d.ellipse([hx - 22, hy - 18, hx + 24, hy + 2], fill=sea_lt)
        jaw = (0.06, 0.3, 0.62)[row]
        jy = hy + 12 + jaw * 16
        d.polygon([(hx + 2, hy + 8), (hx + 30, hy + 6 - jaw * 6), (hx + 30, jy + 6), (hx + 4, jy)], fill=OUTLINE)
        d.polygon([(hx + 4, hy + 9), (hx + 27, hy + 7 - jaw * 5), (hx + 27, jy + 4), (hx + 6, jy - 1)], fill=C("#8a2c3e"))
        for ti in range(5):
            tx = hx + 8 + ti * 5
            d.polygon([(tx, hy + 9 - jaw * ti * 0.2), (tx + 2, hy + 15 - jaw * 8), (tx + 4, hy + 9)], fill=C("#f0ead8"))
            d.polygon([(tx + 1, jy + 2), (tx + 3, jy - 4 + jaw * 2), (tx + 5, jy + 2)], fill=C("#e6dcc8"))
        d.ellipse([hx - 6, hy - 12, hx + 4, hy - 4], fill=OUTLINE)
        d.ellipse([hx - 4, hy - 10, hx + 2, hy - 6], fill=gold)
        d.point([(hx - 1, hy - 8), (hx, hy - 8)], fill=C("#2a1808"))
        d.line([(hx - 20, hy - 16), (hx - 30, hy - 26)], fill=OUTLINE, width=3)
        d.line([(hx - 19, hy - 15), (hx - 27, hy - 23)], fill=fin_lt, width=1)
        d.line([(hx - 20, hy - 10), (hx - 30, hy - 14)], fill=OUTLINE, width=3)
        d.line([(hx - 19, hy - 9), (hx - 27, hy - 12)], fill=fin_lt, width=1)
        if row == 2:
            for k in range(4):
                layers = glow_layer(im.size, hx + 26 + k * 7, hy + 4 + math.sin(k * 1.7) * 8, 7 - k, C("#7fd4ff"), 100)
                im.alpha_composite(layers)
        return im

    for i in range(6):
        put(0, i, serpent(i, 0))
    for i in range(6):
        put(1, i, serpent(i, 1))
    for i in range(6):
        put(2, i, serpent(i, 2))
    return sheet


def marshal_sheet():
    """Iron Marshal — clockwork commander boss, 6x3 @144 (hero_frame 128 upscaled).
    Row0 idle survey, row1 march/ready hammer, row2 overhead slam + ember burst."""
    FW = FH = 144
    steel = C("#8a94a6")
    steel_dk = C("#4a5262")
    steel_lt = C("#c2cdda")
    gold = C("#e0a848")
    st = dict(cloak=steel, cloak_dk=steel_dk, cloak_lt=steel_lt,
              cloth=C("#3a3f4c"), cloth_dk=C("#262a34"), cloth_lt=C("#5c6474"),
              metal=steel, metal_dk=steel_dk, metal_lt=steel_lt,
              trim=gold, skin=C("#d8b098"), skin_sh=C("#a07860"),
              wpn=wpn_warhammer, emblem="diamond", hood="crown", glow=FIRE)
    sheet = sheet_grid(6, 3, FW, FH)

    def put(row, col, im):
        sheet.alpha_composite(im, (col * FW, row * FH))

    def ember(im, cx, cy, n=6):
        for k in range(n):
            ang = k / n * TAU
            ox, oy = cx + math.cos(ang) * (14 + k * 2), cy + math.sin(ang) * (8 + k)
            im.alpha_composite(glow_layer(im.size, ox, oy, 4 + k % 3, FIRE, 110))

    for i in range(6):
        t = i / 6 * TAU
        pose = {"legF": (0.04, 0.06), "legB": (-0.06, 0.1), "armF": (0.45, 0.8), "armB": (-0.4, 0.7),
                "wep": (math.pi - 0.3, 46), "cape": int(math.sin(t) * 3)}
        put(0, i, hero_frame(pose, int(round(1.2 * math.sin(t))), 0, st).resize((FW, FH), Image.NEAREST))
    for i in range(6):
        t = i / 6 * TAU
        lf, lb = leg_angles(t)
        pose = {"legF": lf, "legB": lb, "armF": (-0.9 + 0.2 * math.sin(t), 0.9), "armB": (0.7, 0.8),
                "wep": (math.pi + 0.7, 48), "cape": int(math.sin(t * 2) * 5)}
        put(1, i, hero_frame(pose, -int(round(2.4 * abs(math.sin(t)))), 0.08, st).resize((FW, FH), Image.NEAREST))
    for i in range(6):
        t = i / 6
        if i < 3:
            a = -2.2 + i * 0.35
            pose = {"legF": (0.3, 0.2), "legB": (-0.3, 0.3), "armF": (-2.2 + i * 0.25, 0.5), "armB": (0.5, 0.6),
                    "wep": (a, 50), "cape": -4}
            put(2, i, hero_frame(pose, -2, -0.06, st).resize((FW, FH), Image.NEAREST))
        else:
            k = i - 3
            a = -1.2 + k / 3 * 2.0
            pose = {"legF": (0.55, 0.15), "legB": (-0.5, 0.35), "armF": (a - 1.0, 0.2), "armB": (-0.4, 0.5),
                    "wep": (a, 54), "smear": (240, 70 + int(120 * k / 3), 60), "cape": 6,
                    "fx": "dust", "dust": [(40 + k * 14, 112, 6 + k * 2), (84 - k * 8, 116, 5 + k)]}
            im = hero_frame(pose, -4, 0.12, st).resize((FW, FH), Image.NEAREST)
            ember(im, 72, 120, 5 + k * 2)
            put(2, i, im)
    return sheet


def antichrist_sheet():
    """Juan Bungo — Antichrist transformation, 6x3 @192. Floating dark arch-wizard:
    shadow wings (flare on row 2), skull staff with violet soul-fire, rune bands.
    Row0 hover, row1 staff-raise cast, row2 wrath (wings spread, arms out)."""
    FW = FH = 192
    robe = C("#2a1836")
    robe_dk = C("#180d22")
    robe_lt = C("#4c2f60")
    wing = C("#120a18")
    wing_lt = C("#3c2450")
    sheet = sheet_grid(6, 3, FW, FH)

    def put(row, col, im):
        sheet.alpha_composite(im, (col * FW, row * FH))

    def anti(f, row):
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        t = f / 6 * TAU
        hover = int(round(4 * math.sin(t)))
        cx, cy = 96, 86 + hover
        flare = (0.0, 0.3, 1.0)[row]
        spread = (0.35, 0.55, 1.0)[row]
        shadow(d, 96, 170, 34 - hover, 100)

        for side in (-1, 1):
            pts = [(cx + side * 12, cy - 26)]
            n = 5
            for j in range(n):
                tt = (j + 1) / n
                wx = cx + side * (12 + 66 * spread * tt)
                wy = cy - 26 - math.sin(tt * math.pi * 1.2) * (30 + 34 * flare) + tt * (26 + 12 * flare)
                pts.append((wx, wy))
            pts += [(cx + side * (46 * spread), cy + 18), (cx + side * 8, cy + 6)]
            d.polygon(pts, fill=wing, outline=OUTLINE)
            for j in range(3):
                tt = (j + 1.4) / (n + 1)
                wx = cx + side * (12 + 66 * spread * tt)
                wy = cy - 24 - math.sin(tt * math.pi * 1.2) * (28 + 32 * flare) + tt * (24 + 12 * flare)
                d.line([(cx + side * 12, cy - 22), (wx, wy)], fill=wing_lt, width=2)

        d.polygon([(cx - 26, cy - 30), (cx + 26, cy - 30), (cx + 30, cy + 44), (cx, cy + 60), (cx - 30, cy + 44)], fill=OUTLINE)
        d.polygon([(cx - 24, cy - 28), (cx + 24, cy - 28), (cx + 28, cy + 42), (cx, cy + 56), (cx - 28, cy + 42)], fill=robe)
        d.polygon([(cx - 24, cy - 28), (cx - 6, cy - 28), (cx - 12, cy + 50), (cx - 28, cy + 40)], fill=robe_dk)
        d.line([(cx - 20, cy - 20), (cx - 18, cy + 30)], fill=robe_lt, width=2)
        for b in range(3):
            by = cy + 2 + b * 13
            d.line([(cx - 20 + b * 2, by), (cx + 20 - b * 2, by)], fill=C("#7a3aa8") if row != 2 else VIOLET_LT, width=2)
            for rx in range(-2, 3):
                if (rx + b) % 2 == 0:
                    d.point([(cx + rx * 7, by)], fill=VIOLET_LT)
        d.ellipse([cx - 22, cy - 12, cx + 22, cy - 8], fill=GOLD_DK)
        d.ellipse([cx - 22, cy - 12, cx + 22, cy - 10], fill=GOLD)
        gem = VIOLET if row != 2 else VIOLET_LT
        d.polygon([(cx, cy - 8), (cx - 5, cy - 2), (cx, cy + 4), (cx + 5, cy - 2)], fill=gem)

        hx, hy = cx, cy - 44
        d.polygon([(hx - 18, hy - 12), (hx + 18, hy - 12), (hx + 10, hy + 20), (hx, hy + 26), (hx - 10, hy + 20)], fill=OUTLINE)
        d.polygon([(hx - 16, hy - 10), (hx + 16, hy - 10), (hx + 9, hy + 18), (hx, hy + 23), (hx - 9, hy + 18)], fill=robe_dk)
        d.ellipse([hx - 12, hy - 4, hx + 12, hy + 16], fill=C("#0c0610"))
        d.ellipse([hx - 8, hy + 0, hx + 8, hy + 14], fill=C("#d8ccb8"))
        d.ellipse([hx - 8, hy + 6, hx + 8, hy + 14], fill=C("#9a8e7c"))
        for ex in (-5, 5):
            d.ellipse([hx + ex - 3, hy + 0, hx + ex + 3, hy + 6], fill=OUTLINE)
            eye = VIOLET if row != 2 else C("#ff5ad0")
            d.ellipse([hx + ex - 2, hy + 1, hx + ex + 2, hy + 5], fill=eye)
        d.polygon([(hx - 10, hy - 12), (hx + 10, hy - 12), (hx, hy - 30)], fill=robe, outline=OUTLINE)
        d.line([(hx - 8, hy - 12), (hx - 6, hy - 26)], fill=robe_lt, width=2)

        staff_x = cx + 34
        d.line([(staff_x, cy - 52 + hover * 0.3), (staff_x - 4, cy + 52)], fill=OUTLINE, width=8)
        d.line([(staff_x, cy - 50 + hover * 0.3), (staff_x - 4, cy + 50)], fill=C("#4a3420"), width=5)
        d.line([(staff_x - 1, cy - 50 + hover * 0.3), (staff_x - 5, cy + 20)], fill=C("#6a4c2e"), width=2)
        sx, sy = staff_x + 2, cy - 60 + hover * 0.3
        d.ellipse([sx - 10, sy - 10, sx + 12, sy + 8], fill=OUTLINE)
        d.ellipse([sx - 8, sy - 8, sx + 10, sy + 6], fill=C("#ddd2be"))
        d.ellipse([sx - 8, sy - 1, sx + 10, sy + 6], fill=C("#a89c88"))
        d.ellipse([sx - 6, sy - 5, sx - 1, sy - 1], fill=OUTLINE)
        d.ellipse([sx + 3, sy - 5, sx + 8, sy - 1], fill=OUTLINE)
        d.ellipse([sx - 5, sy - 4, sx - 2, sy - 2], fill=VIOLET_LT)
        d.ellipse([sx + 4, sy - 4, sx + 7, sy - 2], fill=VIOLET_LT)
        orb_a = 0.5 + 0.25 * flare
        im.alpha_composite(glow_layer(im.size, sx + 1, sy - 12, 12 + 8 * flare, VIOLET, int(200 * orb_a)))

        arms_out = row == 2
        for side in (-1, 1):
            if arms_out:
                sh = (cx + side * 16, cy - 22)
                el = (cx + side * 44, cy - 34 - hover)
                hd = (cx + side * 66, cy - 18 - hover + math.sin(t + side) * 4)
            elif row == 1 and side == 1:
                sh = (cx + 14, cy - 22)
                el = (cx + 30, cy - 40)
                hd = (staff_x - 2, cy - 44 + hover * 0.4)
            else:
                sh = (cx + side * 14, cy - 22)
                el = (cx + side * 24, cy - 2)
                hd = (cx + side * 20, cy + 18)
            draw_limb(d, sh, el, 9, 7, robe, robe_dk, robe_lt)
            draw_limb(d, el, hd, 7, 5, robe, robe_dk, robe_lt)
            d.ellipse([hd[0] - 5, hd[1] - 5, hd[0] + 5, hd[1] + 5], fill=OUTLINE)
            d.ellipse([hd[0] - 4, hd[1] - 4, hd[0] + 4, hd[1] + 4], fill=C("#c8bcae"))
            if arms_out:
                im.alpha_composite(glow_layer(im.size, hd[0], hd[1], 8, VIOLET, 150))

        if row == 2:
            for k in range(5):
                ang = k / 5 * TAU + f
                rx, ry = cx + math.cos(ang) * 54, cy + math.sin(ang) * 34
                im.alpha_composite(glow_layer(im.size, rx, ry, 5, VIOLET_LT, 120))
        return im

    for r in range(3):
        for i in range(6):
            put(r, i, anti(i, r))
    return sheet


def npc_juan_sheet():
    """Master Juan Bungo guide NPC — 6x3 @144. Black-hooded wizard, glasses glint,
    skull staff. Row0 idle, row1 greet (staff tap), row2 cast (violet glow)."""
    FW = FH = 144
    robe = C("#241a2e")
    robe_dk = C("#141020")
    robe_lt = C("#3e2f4e")
    sheet = sheet_grid(6, 3, FW, FH)

    def put(row, col, im):
        sheet.alpha_composite(im, (col * FW, row * FH))

    def npc(f, row):
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        t = f / 6 * TAU
        bob = int(round(1.6 * math.sin(t)))
        tap = row == 1
        cx, cy = 72, 62 + bob + (2 if tap else 0)
        shadow(d, 72, 126, 26, 120)

        d.polygon([(cx - 24, cy - 24), (cx + 24, cy - 24), (cx + 28, cy + 48), (cx, cy + 62), (cx - 28, cy + 48)], fill=OUTLINE)
        d.polygon([(cx - 22, cy - 22), (cx + 22, cy - 22), (cx + 26, cy + 46), (cx, cy + 58), (cx - 26, cy + 46)], fill=robe)
        d.polygon([(cx - 22, cy - 22), (cx - 6, cy - 22), (cx - 12, cy + 50), (cx - 26, cy + 44)], fill=robe_dk)
        d.line([(cx - 18, cy - 14), (cx - 16, cy + 34)], fill=robe_lt, width=2)
        d.ellipse([cx - 20, cy - 10, cx + 20, cy - 6], fill=GOLD_DK)
        d.ellipse([cx - 20, cy - 10, cx + 20, cy - 8], fill=GOLD)

        hx, hy = cx, cy - 36
        d.polygon([(hx - 17, hy - 10), (hx + 17, hy - 10), (hx + 9, hy + 20), (hx, hy + 26), (hx - 9, hy + 20)], fill=OUTLINE)
        d.polygon([(hx - 15, hy - 8), (hx + 15, hy - 8), (hx + 8, hy + 18), (hx, hy + 23), (hx - 8, hy + 18)], fill=robe_dk)
        d.polygon([(hx - 6, hy - 9), (hx + 2, hy - 30), (hx + 14, hy - 8)], fill=robe, outline=OUTLINE)
        face_lt = C("#c8b49e")
        d.ellipse([hx - 10, hy + 0, hx + 10, hy + 16], fill=(28, 20, 26, 255))
        d.ellipse([hx - 8, hy + 4, hx + 8, hy + 16], fill=face_lt)
        d.ellipse([hx - 8, hy + 11, hx + 8, hy + 16], fill=C("#8a7666"))
        must = C("#4a3c34")
        d.line([(hx - 6, hy + 8), (hx + 6, hy + 8)], fill=must, width=3)
        d.line([(hx - 5, hy + 10), (hx + 5, hy + 10)], fill=C("#332a24"), width=2)
        glint = (f % 6) in (2, 3)
        d.line([(hx - 9, hy + 3), (hx + 9, hy + 3)], fill=OUTLINE, width=4)
        d.line([(hx - 8, hy + 2), (hx + 8, hy + 2)], fill=C("#c8d8e2") if glint else C("#8ea4b4"), width=2)
        d.line([(hx, hy + 2), (hx, hy + 1)], fill=OUTLINE, width=2)

        staff_x = cx + 30
        staff_top = cy - 46 + (4 if tap else 0)
        d.line([(staff_x, staff_top), (staff_x - 3, cy + 56)], fill=OUTLINE, width=7)
        d.line([(staff_x, staff_top), (staff_x - 3, cy + 54)], fill=C("#4a3420"), width=4)
        d.line([(staff_x - 1, staff_top), (staff_x - 4, cy + 24)], fill=C("#6a4c2e"), width=1)
        sx, sy = staff_x + 1, staff_top - 8
        d.ellipse([sx - 9, sy - 9, sx + 11, sy + 7], fill=OUTLINE)
        d.ellipse([sx - 7, sy - 7, sx + 9, sy + 5], fill=C("#ddd2be"))
        d.ellipse([sx - 7, sy - 1, sx + 9, sy + 5], fill=C("#a89c88"))
        d.ellipse([sx - 5, sy - 4, sx - 1, sy - 1], fill=OUTLINE)
        d.ellipse([sx + 3, sy - 4, sx + 7, sy - 1], fill=OUTLINE)
        d.ellipse([sx - 4, sy - 3, sx - 2, sy - 2], fill=C("#88e0c8"))
        d.ellipse([sx + 4, sy - 3, sx + 6, sy - 2], fill=C("#88e0c8"))

        for side in (-1, 1):
            sh = (cx + side * 14, cy - 18)
            if row == 1 and side == 1:
                el, hd = (cx + 26, cy - 30), (staff_x - 1, staff_top + 12)
            elif row == 2 and side == 1:
                el, hd = (cx + 28, cy - 34), (staff_x - 1, sy + 4)
            else:
                el, hd = (cx + side * 22, cy + 2), (cx + side * 18, cy + 22)
            draw_limb(d, sh, el, 8, 6, robe, robe_dk, robe_lt)
            draw_limb(d, el, hd, 6, 4, robe, robe_dk, robe_lt)
            d.ellipse([hd[0] - 4, hd[1] - 4, hd[0] + 4, hd[1] + 4], fill=OUTLINE)
            d.ellipse([hd[0] - 3, hd[1] - 3, hd[0] + 3, hd[1] + 3], fill=C("#c8bcae"))

        if row == 2:
            im.alpha_composite(glow_layer(im.size, sx + 1, sy - 10, 10 + 4 * math.sin(t), VIOLET, 170))
            for k in range(3):
                im.alpha_composite(glow_layer(im.size, sx + 1 + math.sin(t + k * 2) * 8, sy - 16 - k * 7, 3, VIOLET_LT, 120))
        return im

    for r in range(3):
        for i in range(6):
            put(r, i, npc(i, r))
    return sheet


# ============================ UI ============================
FONT5x7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "&": ["01100", "10010", "10010", "01100", "10101", "10010", "01101"],
    "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def draw_text(d, text, x, y, scale=2, fill=GOLD, outline=OUTLINE, ow=1):
    cx = x
    for ch in text.upper():
        glyph = FONT5x7.get(ch, FONT5x7[" "])
        for r, rowbits in enumerate(glyph):
            for c, bit in enumerate(rowbits):
                if bit == "1":
                    px, py = cx + c * scale, y + r * scale
                    if outline:
                        d.rectangle([px - ow, py - ow, px + scale - 1 + ow, py + scale - 1 + ow], fill=outline)
                    d.rectangle([px, py, px + scale - 1, py + scale - 1], fill=fill)
        cx += 6 * scale
    return cx


def title_logo():
    im = Image.new("RGBA", (640, 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    text = "TIDES OF IRON & SPIRIT"
    scale = 5
    width = len(text) * 6 * scale - scale
    x0 = (640 - width) // 2
    for i, ch in enumerate(text):
        shade = GOLD_LT if i % 3 == 0 else (GOLD if i % 3 else GOLD_DK)
        draw_text(d, ch, x0 + i * 6 * scale, 34, scale, shade, OUTLINE, 2)
    grad = Image.new("RGBA", (width + 8, 7 * scale + 4), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for yy in range(7 * scale):
        f = yy / (7 * scale)
        col = (int(248 - 60 * f), int(214 - 80 * f), int(130 - 60 * f), 60)
        gd.line([(0, yy), (width + 8, yy)], fill=col)
    im.alpha_composite(grad, (x0 - 4, 32))
    d.line([(x0 - 30, 88), (x0 - 4, 88)], fill=GOLD_DK, width=3)
    d.line([(x0 + width + 4, 88), (x0 + width + 30, 88)], fill=GOLD_DK, width=3)
    d.polygon([(320, 76), (330, 92), (320, 108), (310, 92)], fill=C("#8a2438"), outline=OUTLINE)
    d.polygon([(320, 82), (326, 92), (320, 102), (314, 92)], fill=C("#e05868"))
    sub = "DARK GOTHIC 32-BIT EDITION"
    sw = len(sub) * 6 * 2 - 2
    draw_text(d, sub, (640 - sw) // 2, 118, 2, C("#d04858"), OUTLINE, 1)
    return im


def emblems_sheet():
    im = Image.new("RGBA", (224, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    kinds = ["sword", "hammer", "dagger", "spear", "staff", "censer", "gun"]
    for i, kind in enumerate(kinds):
        ox, oy = i * 32 + 16, 16

        def L(x0, y0, x1, y1, w, col):
            d.line([(ox + x0, oy + y0), (ox + x1, oy + y1)], fill=OUTLINE, width=w + 2)
            d.line([(ox + x0, oy + y0), (ox + x1, oy + y1)], fill=col, width=w)

        if kind == "sword":
            L(0, -12, 0, 8, 3, BLADE)
            L(-5, 8, 5, 8, 2, GOLD)
            L(0, 8, 0, 13, 2, GOLD_DK)
        elif kind == "hammer":
            d.rectangle([ox - 6, oy - 13, ox + 6, oy - 5], fill=OUTLINE)
            d.rectangle([ox - 5, oy - 12, ox + 5, oy - 6], fill=STEEL)
            d.rectangle([ox - 5, oy - 12, ox + 5, oy - 10], fill=STEEL_LT)
            L(0, -5, 0, 12, 2, C("#6a4c2e"))
        elif kind == "dagger":
            L(0, -8, 0, 8, 2, BLADE)
            L(-4, 8, 4, 8, 1, GOLD)
            L(0, 8, 0, 12, 1, GOLD_DK)
        elif kind == "spear":
            d.polygon([(ox, oy - 14), (ox - 3, oy - 7), (ox + 3, oy - 7)], fill=BLADE, outline=OUTLINE)
            L(0, -7, 0, 13, 2, C("#8a6a42"))
        elif kind == "staff":
            L(0, -6, 0, 13, 2, C("#6a4c2e"))
            d.ellipse([ox - 4, oy - 14, ox + 4, oy - 6], fill=OUTLINE)
            d.ellipse([ox - 3, oy - 13, ox + 3, oy - 7], fill=VIOLET)
            d.point([(ox - 1, oy - 11)], fill=VIOLET_LT)
        elif kind == "censer":
            d.ellipse([ox - 5, oy - 8, ox + 5, oy + 6], fill=GOLD_DK, outline=OUTLINE)
            d.ellipse([ox - 3, oy - 6, ox + 3, oy + 2], fill=GOLD)
            d.line([(ox, oy - 8), (ox, oy - 12)], fill=GOLD, width=1)
            d.ellipse([ox - 1, oy - 14, ox + 1, oy - 12], fill=FIRE)
        elif kind == "gun":
            d.rectangle([ox - 8, oy - 2, ox + 8, oy + 2], fill=OUTLINE)
            d.rectangle([ox - 7, oy - 1, ox + 7, oy + 1], fill=STEEL)
            d.polygon([(ox - 4, oy + 2), (ox + 2, oy + 2), (ox, oy + 9), (ox - 5, oy + 7)], fill=C("#6a4c2e"), outline=OUTLINE)
    return im


def skill_slots_sheet():
    im = Image.new("RGBA", (240, 48), (0, 0, 0, 0))
    cols = [STEEL_DK, STEEL, GOLD_DK, VIOLET, C("#ffb040")]
    for i in range(5):
        ox = i * 48
        d = ImageDraw.Draw(im)
        d.rounded_rectangle([ox + 3, 3, ox + 45, 45], radius=8, fill=(28, 20, 30, 235), outline=OUTLINE, width=3)
        d.rounded_rectangle([ox + 5, 5, ox + 43, 43], radius=7, outline=cols[i], width=2)
        d.rounded_rectangle([ox + 8, 8, ox + 40, 40], radius=5, outline=tuple(max(0, c - 60) for c in cols[i][:3]) + (255,), width=1)
        d.arc([ox + 12, 12, ox + 36, 36], 200, 320, fill=tuple(min(255, c + 70) for c in cols[i][:3]) + (255,), width=2)
    return im


def panel_9slice():
    im = Image.new("RGBA", (192, 192), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([4, 4, 188, 188], radius=14, fill=(26, 18, 28, 232), outline=OUTLINE, width=4)
    d.rounded_rectangle([8, 8, 184, 184], radius=11, outline=GOLD_DK, width=3)
    d.rounded_rectangle([11, 11, 181, 181], radius=9, outline=GOLD, width=1)
    for corner in ((14, 14), (178, 14), (14, 178), (178, 178)):
        cx, cy = corner
        d.polygon([(cx, cy - 6), (cx + 6, cy), (cx, cy + 6), (cx - 6, cy)], fill=C("#8a2438"), outline=OUTLINE)
    d.line([(96, 14), (96, 22)], fill=GOLD_DK, width=2)
    d.line([(96, 170), (96, 178)], fill=GOLD_DK, width=2)
    d.line([(14, 96), (22, 96)], fill=GOLD_DK, width=2)
    d.line([(170, 96), (178, 96)], fill=GOLD_DK, width=2)
    return im


def bars_sheet():
    im = Image.new("RGBA", (440, 192), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    kinds = [("HP", C("#c8303e"), C("#ff6a70")), ("XP", GOLD, GOLD_LT),
             ("STA", C("#3ca86a"), C("#7ce0a0")), ("MP", C("#5868d8"), C("#98a8ff"))]
    for i, (label, base, light) in enumerate(kinds):
        oy = i * 48
        d.rounded_rectangle([4, oy + 6, 436, oy + 42], radius=12, fill=(22, 16, 24, 235), outline=OUTLINE, width=3)
        d.rounded_rectangle([7, oy + 9, 433, oy + 39], radius=10, outline=GOLD_DK, width=2)
        d.rounded_rectangle([10, oy + 12, 430, oy + 36], radius=8, fill=(40, 30, 44, 255))
        for x in range(10, 430, 24):
            d.line([(x, oy + 13), (x, oy + 35)], fill=(0, 0, 0, 60), width=2)
        d.rounded_rectangle([10, oy + 12, 300, oy + 36], radius=8, fill=base)
        d.rounded_rectangle([10, oy + 12, 300, oy + 22], radius=8, fill=light)
        draw_text(d, label, 18, oy + 17, 2, (250, 245, 235, 255), OUTLINE, 1)
    return im


# ============================ ENVIRONMENT ============================
def stone_tile(rng_seed, base, dark, light, accent):
    import random
    rng = random.Random(rng_seed)
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 31], fill=base)
    for _ in range(26):
        x, y = rng.randrange(32), rng.randrange(32)
        w, h = rng.randint(2, 6), rng.randint(1, 3)
        col = dark if rng.random() < 0.55 else light
        d.rectangle([x, y, x + w, y + h], fill=col)
    d.line([(0, 0), (31, 0)], fill=light, width=1)
    d.line([(0, 31), (31, 31)], fill=dark, width=1)
    d.line([(0, 0), (0, 31)], fill=dark, width=1)
    d.line([(31, 0), (31, 31)], fill=light, width=1)
    for _ in range(4):
        x, y = rng.randrange(4, 28), rng.randrange(4, 28)
        d.point([(x, y)], fill=accent)
    return im


def theme_tileset(name, base, dark, light, accent):
    im = Image.new("RGBA", (256, 128), (0, 0, 0, 0))
    for r in range(4):
        for c in range(8):
            t = stone_tile(hash((name, r, c)) & 0xFFFF, base, dark, light, accent)
            im.alpha_composite(t, (c * 32, r * 32))
    d = ImageDraw.Draw(im)
    for c in range(8):
        ox = c * 32
        d.line([(ox + 2, 34), (ox + 8, 30)], fill=accent, width=1)
        d.line([(ox + 18, 66), (ox + 26, 62)], fill=dark, width=2)
        d.ellipse([ox + 8, 96, ox + 20, 106], outline=accent, width=1)
        d.line([(ox + 4, 100), (ox + 28, 100)], fill=dark, width=1)
    return im


def props_sheet():
    im = Image.new("RGBA", (256, 192), (0, 0, 0, 0))

    def cell(col, row):
        d = ImageDraw.Draw(im)
        ox, oy = col * 32, row * 32
        return d, ox, oy

    for c in range(4):
        d, ox, oy = cell(c, 0)
        fl = (c % 4) / 3
        d.rectangle([ox + 12, oy + 8, ox + 20, oy + 28], fill=C("#4a3420"), outline=OUTLINE)
        d.rectangle([ox + 13, oy + 8, ox + 14, oy + 28], fill=C("#6a4c2e"))
        fw = int(10 + fl * 8)
        fh = int(12 + fl * 4)
        d.polygon([(ox + 16, oy + 8 - fh), (ox + 16 - fw // 2, oy + 8), (ox + 16 + fw // 2, oy + 8)], fill=C("#ff9828"))
        d.polygon([(ox + 16, oy + 8 - fh), (ox + 16 - fw // 3, oy + 8), (ox + 16 + fw // 3, oy + 8)], fill=C("#ffe070"))
        im.alpha_composite(glow_layer(im.size, ox + 16, oy + 10, 10 + fl * 4, FIRE, 90))

    for c in range(4):
        d, ox, oy = cell(c, 1)
        h = 2 + (c % 4)
        d.rounded_rectangle([ox + 6, oy + 28 - h * 4, ox + 26, oy + 30], radius=3, fill=C("#6a4c2e"), outline=OUTLINE)
        d.rounded_rectangle([ox + 7, oy + 29 - h * 4, ox + 25, oy + 29], radius=2, fill=C("#8a683e"))
        d.line([(ox + 8, oy + 28 - h * 2), (ox + 24, oy + 28 - h * 2)], fill=C("#4a3420"), width=2)
        d.rectangle([ox + 14, oy + 28 - h * 4, ox + 18, oy + 30], fill=C("#3a2a18"))

    for c in range(4):
        if c not in (0, 3):
            continue
        d, ox, oy = cell(c, 2)
        open_ = c == 3
        d.rectangle([ox + 5, oy + 18, ox + 27, oy + 30], fill=C("#6a4c2e"), outline=OUTLINE)
        d.rectangle([ox + 6, oy + 19, ox + 26, oy + 21], fill=C("#8a683e"))
        d.rectangle([ox + 8, oy + 22, ox + 24, oy + 29], fill=C("#3a2a18"))
        d.rectangle([ox + 14, oy + 23, ox + 18, oy + 26], fill=GOLD)
        if open_:
            d.polygon([(ox + 5, oy + 18), (ox + 27, oy + 18), (ox + 24, oy + 4), (ox + 8, oy + 4)], fill=C("#7a5834"), outline=OUTLINE)
            d.ellipse([ox + 12, oy + 8, ox + 20, oy + 14], fill=C("#ffe070"), outline=GOLD_DK)
            im.alpha_composite(glow_layer(im.size, ox + 16, oy + 11, 7, GOLD, 120))
        else:
            d.rectangle([ox + 5, oy + 12, ox + 27, oy + 18], fill=C("#5a3e26"), outline=OUTLINE)

    for c in range(4):
        d, ox, oy = cell(c, 3)
        gl = c / 3
        d.rectangle([ox + 6, oy + 16, ox + 26, oy + 30], fill=C("#5a5e6e"), outline=OUTLINE)
        d.rectangle([ox + 7, oy + 17, ox + 25, oy + 19], fill=C("#8a8e9e"))
        d.polygon([(ox + 8, oy + 16), (ox + 16, oy + 8), (ox + 24, oy + 16)], fill=C("#6a6e7e"), outline=OUTLINE)
        d.ellipse([ox + 12, oy + 8, ox + 20, oy + 14], fill=C("#7ee8ff"))
        im.alpha_composite(glow_layer(im.size, ox + 16, oy + 11, 6 + gl * 5, C("#7ee8ff"), int(60 + gl * 100)))

    for c in range(4):
        d, ox, oy = cell(c, 4)
        ph = c
        d.rectangle([ox + 8, oy + 20, ox + 24, oy + 30], fill=C("#3a4252"), outline=OUTLINE)
        d.rectangle([ox + 10, oy + 22, ox + 22, oy + 28], fill=C("#2a3242"))
        for k in range(3):
            rx = ox + 11 + ((ph + k) % 3) * 4
            d.line([(rx, oy + 24), (rx + 2, oy + 20 - k * 2)], fill=C("#7fd4ff"), width=2)
        im.alpha_composite(glow_layer(im.size, ox + 16, oy + 22, 8, C("#4ab8e8"), 70))

    for c in range(4):
        d, ox, oy = cell(c, 5)
        ph = c
        d.rectangle([ox + 10, oy + 22, ox + 22, oy + 30], fill=C("#4a4e5e"), outline=OUTLINE)
        d.rectangle([ox + 12, oy + 24, ox + 20, oy + 28], fill=C("#30343f"))
        for k in range(3):
            rx = ox + 12 + ((ph + k) % 3) * 3
            d.line([(rx, oy + 24), (rx - 1 + k, oy + 18 - k * 3)], fill=C("#c8ccd8"), width=2)
        im.alpha_composite(glow_layer(im.size, ox + 16, oy + 22, 7, C("#c8ccd8"), 60))
    return im


# ============================ BACKGROUNDS ============================
def background(kind, sky_top, sky_bot, far_col, mid_col, accent, moon=True):
    sky_top, sky_bot = sky_top[:3], sky_bot[:3]
    far_col, mid_col, accent = far_col[:3], mid_col[:3], accent[:3]
    W, H = 640, 360
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for y in range(H):
        f = y / H
        d.line([(0, y), (W, y)], fill=(int(sky_top[0] + (sky_bot[0] - sky_top[0]) * f),
                                       int(sky_top[1] + (sky_bot[1] - sky_top[1]) * f),
                                       int(sky_top[2] + (sky_bot[2] - sky_top[2]) * f), 255))
    import random
    rng = random.Random(kind)
    if moon:
        mx, my, mr = 520, 70, 34
        im.alpha_composite(glow_layer(im.size, mx, my, mr * 2, C("#c8d8e8"), 70))
        d.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=C("#e8eef4"))
        d.ellipse([mx - mr + 6, my - mr + 8, mx + mr - 10, my + mr - 4], fill=C("#d0dae4"))
        d.ellipse([mx + 8, my - 12, mx + 20, my - 2], fill=C("#c2cdd8"))
    for _ in range(70):
        x, y = rng.randrange(W), rng.randrange(200)
        a = rng.randint(90, 200)
        d.point([(x, y)], fill=(220, 228, 240, a))
    far = far_col + (255,)
    if kind == "arches":
        for i in range(6):
            x = 20 + i * 108
            d.rectangle([x, 150, x + 70, 300], fill=far)
            d.arc([x, 110, x + 70, 190], 180, 360, fill=far)
            d.rectangle([x + 18, 170, x + 52, 300], fill=(0, 0, 0, 0))
            d.pieslice([x + 18, 130, x + 52, 190], 180, 360, fill=(0, 0, 0, 0))
        d.rectangle([0, 296, W, H], fill=mid_col + (255,))
        for i in range(10):
            x = i * 68
            d.polygon([(x, 360), (x + 34, 296), (x + 68, 360)], fill=mid_col + (255,))
    elif kind == "gears":
        for gx, gy, gr in ((90, 200, 60), (240, 160, 44), (420, 220, 76), (580, 150, 40), (330, 120, 30)):
            d.ellipse([gx - gr, gy - gr, gx + gr, gy + gr], outline=far, width=8)
            for k in range(8):
                ang = k / 8 * TAU
                x0, y0 = gx + math.cos(ang) * (gr - 4), gy + math.sin(ang) * (gr - 4)
                x1, y1 = gx + math.cos(ang) * (gr + 10), gy + math.sin(ang) * (gr + 10)
                d.line([(x0, y0), (x1, y1)], fill=far, width=6)
        d.rectangle([0, 290, W, H], fill=mid_col + (255,))
        d.rectangle([0, 286, W, 292], fill=accent + (200,))
    else:
        for i in range(5):
            x = 40 + i * 140
            d.polygon([(x, 320), (x + 50, 60), (x + 100, 320)], fill=far)
            d.polygon([(x + 18, 320), (x + 50, 100), (x + 82, 320)], fill=mid_col + (255,))
        d.rectangle([0, 300, W, H], fill=mid_col + (255,))
        for i in range(7):
            x = 10 + i * 96
            d.rectangle([x, 250, x + 14, 300], fill=far)
            d.ellipse([x - 2, 244, x + 16, 256], fill=accent + (170,))
    fog = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog)
    for y in range(180, H):
        fd.line([(0, y), (W, y)], fill=mid_col + (int(70 * (y - 180) / (H - 180)),))
    im.alpha_composite(fog.filter(ImageFilter.GaussianBlur(8)))
    vig = Image.new("L", (W, H), 0)
    vd = ImageDraw.Draw(vig)
    vd.ellipse([-80, -60, W + 80, H + 60], fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(60))
    dark = Image.new("RGBA", (W, H), (8, 4, 10, 150))
    dark.putalpha(Image.eval(vig, lambda v: int((255 - v) * 0.75)))
    im.alpha_composite(dark)
    return im


# ============================ VFX ============================
def vfx_strip(kind):
    six = kind not in ("feral_arrow_jade", "iron_bullet_muzzle")
    n = 6 if six else 4
    W = 288 if six else 192
    im = Image.new("RGBA", (W, 48), (0, 0, 0, 0))
    for f in range(n):
        d = ImageDraw.Draw(im)
        ox, oy = f * 48 + 24, 24
        t = f / (n - 1) if n > 1 else 1.0
        if kind == "crimson_slash":
            a0, a1 = -70 + t * 130, -10 + t * 130
            r = 20
            d.arc([ox - r, oy - r, ox + r, oy + r], a0, a1, fill=OUTLINE, width=11)
            d.arc([ox - r, oy - r, ox + r, oy + r], a0, a1, fill=C("#e84858", 230), width=8)
            d.arc([ox - r + 2, oy - r + 2, ox + r - 2, oy + r - 2], a0 + 6, a1 - 6, fill=C("#ffb0a8", 200), width=3)
        elif kind == "blood_hit_sparks":
            for k in range(7):
                ang = k / 7 * TAU + 0.4
                rr = 4 + t * 16
                x, y = ox + math.cos(ang) * rr, oy + math.sin(ang) * rr * 0.7
                sz = max(1, int(4 * (1 - t)))
                d.ellipse([x - sz, y - sz, x + sz, y + sz], fill=C("#c8203a", int(240 * (1 - t * 0.7))))
            d.ellipse([ox - 6 + t * 2, oy - 6, ox + 6 + t * 2, oy + 6], fill=C("#e84858", int(220 * (1 - t))))
        elif kind == "dodge_afterimage_smoke":
            for k in range(4):
                x = ox - 10 + k * 6 - t * 6
                y = oy + 6 - k * 3
                rr = 5 + k * 2 + t * 4
                im.alpha_composite(glow_layer(im.size, x, y, rr, (150, 140, 130, 255), int(110 * (1 - t * 0.6))))
        elif kind == "feral_arrow_jade":
            x0 = ox - 18
            x1 = x0 + 12 + t * 22
            d.line([(x0, oy), (x1, oy)], fill=OUTLINE, width=5)
            d.line([(x0 + 1, oy), (x1 - 1, oy)], fill=C("#48d8a0"), width=3)
            d.line([(x0 + 1, oy - 1), (x1 - 1, oy - 1)], fill=C("#a8ffd8"), width=1)
            d.polygon([(x1 + 6, oy), (x1, oy - 4), (x1, oy + 4)], fill=C("#a8ffd8"))
            d.line([(x0, oy - 4), (x0 + 6, oy)], fill=C("#2a8a60"), width=1)
            d.line([(x0, oy + 4), (x0 + 6, oy)], fill=C("#2a8a60"), width=1)
        elif kind == "iron_bullet_muzzle":
            ln = 6 + t * 20
            d.polygon([(ox, oy), (ox + ln, oy - 6 + t * 2), (ox + ln + 6, oy), (ox + ln, oy + 6 - t * 2)], fill=C("#ffe070", int(240 * (1 - t * 0.5))))
            d.polygon([(ox, oy), (ox + ln * 0.6, oy - 3), (ox + ln * 0.6, oy + 3)], fill=(255, 255, 240, 255))
            d.ellipse([ox - 4, oy - 4, ox + 4, oy + 4], fill=C("#fff4d0", int(250 * (1 - t * 0.4))))
        elif kind == "lightning_shock":
            seed = f * 7
            pts = [(ox - 18, oy - 10)]
            for k in range(5):
                pts.append((ox - 12 + k * 7 + ((seed * (k + 3)) % 9) - 4, oy - 10 + k * 5))
            d.line(pts, fill=OUTLINE, width=6)
            d.line(pts, fill=C("#7fd4ff", 240), width=4)
            d.line([(p[0], p[1] - 1) for p in pts], fill=(240, 250, 255, 220), width=1)
            im.alpha_composite(glow_layer(im.size, ox, oy, 12, C("#4ab8e8"), int(120 * (0.4 + 0.6 * (1 - t)))))
        elif kind == "plague_orb":
            rr = 5 + t * 8
            im.alpha_composite(glow_layer(im.size, ox, oy, rr + 5, C("#8ad84a"), int(150 * (1 - t * 0.4))))
            d.ellipse([ox - rr, oy - rr, ox + rr, oy + rr], fill=C("#5aa82a", 220), outline=OUTLINE)
            d.ellipse([ox - rr * 0.5, oy - rr * 0.6, ox + rr * 0.1, oy - rr * 0.1], fill=C("#c8f090", 220))
        elif kind == "summon_circle":
            rr = 20 - t * 4
            d.ellipse([ox - rr, oy - rr * 0.45, ox + rr, oy + rr * 0.45], outline=OUTLINE, width=5)
            d.ellipse([ox - rr, oy - rr * 0.45, ox + rr, oy + rr * 0.45], outline=VIOLET, width=3)
            for k in range(6):
                ang = k / 6 * TAU + t * 1.2
                x, y = ox + math.cos(ang) * rr * 0.8, oy + math.sin(ang) * rr * 0.36
                d.point([(x, y)], fill=VIOLET_LT)
            im.alpha_composite(glow_layer(im.size, ox, oy, rr, VIOLET, int(110 * (0.5 + 0.5 * math.sin(t * math.pi)))))
        elif kind == "violet_skull_bolt":
            x = ox - 16 + t * 26
            im.alpha_composite(glow_layer(im.size, x, oy, 9, VIOLET, 160))
            d.ellipse([x - 6, oy - 7, x + 6, oy + 5], fill=C("#ddd2be"), outline=OUTLINE)
            d.ellipse([x - 4, oy - 4, x - 1, oy - 1], fill=VIOLET)
            d.ellipse([x + 1, oy - 4, x + 4, oy - 1], fill=VIOLET)
            d.line([(x - 2, oy + 5), (x + 2, oy + 5)], fill=C("#9a8e7c"), width=2)
            for k in range(3):
                d.line([(x - 10 - k * 6, oy + (k % 2) * 5 - 2), (x - 6 - k * 6, oy + (k % 2) * 4)], fill=C("#b06ae0", 200 - k * 50), width=2)
    return im


# ============================ MAIN ============================
def main():
    made = []

    def save(img, rel):
        img.save(out_path(rel))
        made.append(rel)
        print("  +", rel)

    print("TIDES OF IRON & SPIRIT — full 69-asset generator")

    for cid, st in CLASS_STYLES.items():
        save(build_class_sheet(st, None), f"sprites/classes/{cid}_sheet.png")
        save(class_portrait(st, None), f"sprites/classes/{cid}_portrait.png")

    enemies = [
        ("aswang_stalker", lambda: beast_sheet(C("#5e3a4a"), C("#8a5a68"), attack_kind="bite", spikes=True, eye=C("#ffd050"))),
        ("hex_cultist", lambda: robed_sheet(C("#ffd050"), C("#3a2a4e"), C("#241a33"), attack="bolt", aura=VIOLET)),
        ("floating_viscera_fiend", lambda: blob_sheet(C("#8a3a52"), C("#ff6a70"))),
        ("clockwork_templar", lambda: robot_sheet(C("#ffe070"), STEEL, STEEL_DK)),
        ("steam_gunner", lambda: gunner_sheet()),
        ("crypt_spider", lambda: spider_sheet(C("#3a2a3e"), C("#ff5a50"))),
        ("void_wraith", lambda: robed_sheet(C("#8fe8ff"), C("#1c2233"), C("#10141f"), attack="claw", aura=C("#7fd4ff"))),
        ("clockwork_golem", lambda: robot_sheet(C("#ffb040"), C("#5e6470"), C("#33383f"), heavy=1.35)),
    ]
    for eid, fn in enemies:
        save(fn(), f"sprites/enemies/{eid}_sheet.png")

    save(serpent_sheet(), "sprites/bosses/boss_bakunawa_serpent_sheet.png")
    save(marshal_sheet(), "sprites/bosses/boss_iron_marshal_sheet.png")
    save(antichrist_sheet(), "sprites/bosses/boss_juan_bungo_antichrist_sheet.png")
    save(npc_juan_sheet(), "sprites/bosses/master_juan_bungo_npc_sheet.png")

    summons = [
        ("dire_wolf", lambda: beast_sheet(C("#6a6258"), C("#8e867a"), attack_kind="bite", eye=C("#ffd050"))),
        ("razor_boar", lambda: beast_sheet(C("#5e4a38"), C("#7e6650"), attack_kind="gore", tusks=True, eye=C("#ff8840"))),
        ("alpha_spirit_bear", lambda: beast_sheet(C("#4a5a6e"), C("#6e8296"), attack_kind="swipe", eye=C("#8fe8ff"), big=1.3)),
        ("storm_raven", lambda: bird_sheet(C("#2a3040"), C("#3c4458"), eye=C("#ffe070"))),
        ("bone_reaver", lambda: skeleton_sheet(C("#8a9098"), GOLD_DK, glow=C("#9ee0ff"))),
        ("wailing_wraith", lambda: robed_sheet(C("#c8f0ff"), C("#2a3044"), C("#181d2c"), attack="bolt", aura=C("#9ee0ff"))),
        ("bone_colossus", lambda: skeleton_sheet(C("#a8aeb8"), C("#8a6a30"), glow=VIOLET)),
    ]
    for sid, fn in summons:
        img = fn()
        if img.height == 384:
            img = img.crop((0, 0, img.width, 288))
        save(img, f"sprites/summons/{sid}_sheet.png")

    save(theme_tileset("crypt", C("#4a4452"), C("#332e3c"), C("#5e5870"), C("#8a7ab0")),
         "environment/tilesets/cathedral_crypt_tileset.png")
    save(theme_tileset("foundry", C("#5a4636"), C("#3e3024"), C("#745c46"), C("#e08840")),
         "environment/tilesets/iron_foundry_tileset.png")
    save(theme_tileset("throne", C("#4c3a5e"), C("#342844"), C("#64507a"), GOLD),
         "environment/tilesets/violet_throne_tileset.png")
    save(props_sheet(), "environment/tilesets/props_animated_sheet.png")

    save(background("arches", C("#1a1420"), C("#241a2e"), C("#332a40"), C("#201828"), C("#8a7ab0")),
         "environment/backgrounds/bg_act1_crypt_shores.png")
    save(background("gears", C("#241812"), C("#33241a"), C("#4e3826"), C("#332618"), C("#ff8830")),
         "environment/backgrounds/bg_act2_iron_foundry.png")
    save(background("throne", C("#1c1228"), C("#2a1c3a"), C("#46305e"), C("#2c1f3c"), GOLD),
         "environment/backgrounds/bg_act3_violet_throne.png")
    save(background("arches", C("#16101e"), C("#221830"), C("#3a2c4c"), C("#241a30"), C("#b06ae0")),
         "environment/backgrounds/bg_main_menu_corridor.png")

    save(bars_sheet(), "ui/ui_bars_hp_xp_stamina.png")
    save(emblems_sheet(), "ui/ui_class_emblems_sheet.png")
    save(panel_9slice(), "ui/ui_panel_frame_9slice.png")
    save(skill_slots_sheet(), "ui/ui_skill_slot_frames.png")
    save(title_logo(), "ui/ui_title_logo.png")

    vfx_kinds = ["crimson_slash", "blood_hit_sparks", "dodge_afterimage_smoke", "feral_arrow_jade",
                 "iron_bullet_muzzle", "lightning_shock", "plague_orb", "summon_circle", "violet_skull_bolt"]
    for k in vfx_kinds:
        save(vfx_strip(k), f"vfx/vfx_{k}.png")

    print(f"TOTAL: {len(made)} assets")
    if len(made) != 69:
        raise SystemExit(f"expected 69 assets, made {len(made)}")
    print("ALL OK")


if __name__ == "__main__":
    main()
