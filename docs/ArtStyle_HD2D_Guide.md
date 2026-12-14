# Tides of Iron & Spirit — 16-Bit 2.5D (HD-2D) Dark-Gothic Art Style Guide

## 1. Visual Identity & Core Direction
- **Style:** 16-bit SNES-era pixel art rendered inside a 3D-lit Unreal Engine 5 world (HD-2D / 2.5D Roguelike RPG).
- **Camera:** Angled top-down 2.5D perspective (`Pitch = -38°`, `FOV = 55°`, `TargetArmLength = 650`).
- **Atmosphere:** Stormy 19th-century dark gothic contrast — warm flickering amber torchlight and jade ancestral spirit flames against cold monsoon blues, rusted iron, and obsidian temple stone.

## 2. Official Master Color Palette (Hex Codes)
| Role | Name | Hex Code | Usage |
| :--- | :--- | :--- | :--- |
| **Background / Shadow** | Abyssal Obsidian | `#11131A` | Deep dungeon shadows, UI panel fills, Juan Bungo's cloak |
| **SEA Stone & Ruins** | Mossy Temple Stone | `#4F5849` | Archipelago ruins, Bulul shrine tiles, jungle dungeon floors |
| **SEA Spirit Glow** | Anito Jade | `#27D99B` | Spirit Resonance bar, SEA Native affinity border, Anito curses |
| **Euro-American Iron** | Ironclad Slate | `#4B525C` | Star-fort walls, riveted iron floor plates, Clockwork armor |
| **Steam & Torchlight** | Boiler Amber | `#E8922D` | Torches, Steam Heat gauge, brass pipes, Regional Cousin border |
| **Heretical Backlash** | Corrupted Violet | `#B829E3` | Foreign weapon penalty border, Juan Bungo's skull staff warning |
| **Chroma-Key Matte** | Paper2D Magenta | `#FF00FF` | Transparent cutout key for all sprite sheets and tilesets |

## 3. Pixel Density, Outlines & Slicing Standards
- **Pixels Per Unit (PPU):** `1.0` to `1.5` UE units per pixel (consistent across characters, props, and floor tiles so pixel sizes never clash).
- **Base Tile Grid:** `32x32` or `64x64` logical tiles for modular roguelike room assembly.
- **Outline Rule:** Dark tinted outlines (`#141218` or dark hue-shifted tone) rather than pure harsh black (`#000000`) so sprites blend naturally into 3D dynamic lighting.
- **UE5 Texture Import Settings (Mandatory for Crisp Pixels):**
  - `Texture Group`: `2D Pixels (unfiltered)`
  - `Filter`: `Nearest`
  - `Mip Gen Settings`: `NoMipmaps`
  - `Compression Settings`: `UserInterface2D (RGBA)`

## 4. UE5 HD-2D Lit Sprite Material (`M_Sprite_HD2D_Lit`)
- **Material Domain:** Surface
- **Blend Mode:** Masked (`Opacity Mask Clip Value = 0.333`)
- **Shading Model:** Default Lit
- **Two Sided:** `True`
- **Normal Input:** Constant3Vector `(0, 0, 1)` so 3D point lights (torches, lightning strikes, spirit totems) illuminate sprites evenly without edge darkening.
- **Shadow Casting:** Enable `Cast Shadow = True` on `BaseBodySprite` and dungeon wall planes.

## 5. Post-Process Volume (`PPV_HD2D_Roguelike`)
- **Depth of Field (Bokeh):** Subtle foreground and far-background blur (`Focal Distance = 650`, `Aperture f-stop = 4.0`) keeping the combat plane razor-sharp.
- **Bloom:** Intensity `0.45`, Threshold `1.1` (makes Anito jade wisps, lightning, and amber torches glow softly).
- **Color Grading:** Slight cool shadow tint (`#0E1522`) with warm midtone torch highlights.
