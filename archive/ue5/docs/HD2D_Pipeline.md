# HD-2D / 16-Bit 2.5D Visual Pipeline

Octopath Traveler / Triangle Strategy-style rendering inside a 3D UE5 world: crisp 16-bit sprite
characters lit by real 3D lights.

## 1. Plugins

| Plugin | Source | Purpose |
|---|---|---|
| **Paper2D** | Built-in (also in `TidesOfIron.Build.cs`) | Flipbooks, sprite components, sprite lighting |
| **PaperZD** | Free on Fab | AnimBP-style state machines and AnimNotifies for flipbooks |

**PaperZD caution:** it is NOT declared in `TidesOfIron.uproject` — declaring a Fab plugin that
isn't installed makes the project fail to load on machines without it. After installing PaperZD
locally, add this to `TidesOfIron.uproject` → `Plugins`:

```json
{
	"Name": "PaperZD",
	"Enabled": true
}
```

Nothing in C++ depends on PaperZD; it only powers editor-side flipbook state machines.

## 2. Texture import settings (critical for crisp pixels)

| Setting | Value |
|---|---|
| Texture Group | **2D Pixels (unfiltered)** |
| Filter | **Nearest** (prevents bilinear smearing) |
| Mip Gen Settings | **NoMipmaps** |
| Compression | **UserInterface2D (RGBA)** or Default (DXT5), **sRGB on** |

## 3. Sprite material — `M_Sprite_HD2D_Lit`

- **Blend Mode:** Masked, **Opacity Mask Clip Value = 0.333**
- **Shading Model:** Default Lit — torches, moonlight, and elemental lightning cast real-time
  shadows and rim-light onto 16-bit characters
- **Two Sided = True**; plug a `Constant3Vector (0, 0, 1)` into **Normal** so sprites catch
  directional lighting cleanly from any camera angle

## 4. Post-Process Volume — `PPV_HD2D_Camera`

- Subtle **Depth of Field (Bokeh)** on foreground/background 3D terrain; keep the central combat
  plane sharp
- Warm **Bloom**
- **ACES Filmic** tone mapping

## 5. 8-directional character rig — `ATides2DCharacter`

`Source/TidesOfIron/Gameplay/Tides2DCharacter.h/.cpp`. With an angled-top-down camera
(Pitch -35° to -45°, the built-in spring arm uses -38°), a flat sprite rotated like a mesh looks
cardboard-thin — so the rig:

1. **Billboards the sprite plane on Yaw** toward the active camera every tick.
2. **Computes the relative angle** between the movement/aim vector (WASD velocity or mouse aim —
   call `UpdateFacingFromVector`) and the camera's forward vector, then swaps between 8 flipbook
   tracks (Down, DownLeft, Left, UpLeft, Up, UpRight, Right, DownRight) at 24-32 FPS.
3. **Layers flipbook components** — `BaseBodySprite` root, with `HairLayerSprite` and
   `WeaponLayerSprite` as children offset on X to avoid z-fighting. All layers swap together and
   keep the same playback frame (`SetPlaybackPosition`) when turning mid-walk so footsteps stay
   seamless.
4. **Mirrors Left art for Right** (toggle `bMirrorLeftSpritesForRight`): only the root body layer
   owns the negative X scale sign; children inherit the flip through attachment, so flipping them
   too would cancel the mirror.
5. **Customization without distortion** — `Apply2DAppearanceScaleAndTints` maps HeightNormalized
   to scale Z (0.90x-1.12x, same range as the 3D `FCharacterAppearanceData`) and WeightNormalized
   to scale X (0.92x-1.15x), and tints `BaseBodySprite` with SkinTint and `HairLayerSprite` with
   HairTint.

### Flipbook table assignment (Blueprint)

Fill `BodyAnimTable`, `HairAnimTable`, `WeaponAnimTable`:
`ESpriteAnimState` (Idle, Walk, Run, AttackLight, AttackHeavy, SkillCast, HitReact, Death,
Victory) -> `FDirectionalFlipbookSet` -> 8 direction entries. Locomotion states auto-drive from
velocity (walk > 10 u/s, run > 360 u/s); combat states come from GAS ability cues calling
`SetSpriteAnimState`.

### Bridge to the character creator

`WBP_CharacterCreator` can drive either rig: the 3D `UCharacterAppearanceComponent` or
`ATides2DCharacter::Apply2DAppearanceScaleAndTints` — both consume the same normalized
Height/Weight ranges and tint colors.
