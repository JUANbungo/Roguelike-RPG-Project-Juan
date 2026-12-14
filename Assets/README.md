# Assets — Source Art Manifest

Every file here is **source art**. UE5 cannot render these directly — run
`Tools/import_tides_assets.py` (see `docs/GettingStarted.md` §1b) to import them
into `/Game/Tides/...` as `.uasset` textures.

All sheets are true PNG, **RGB with `#FF00FF` magenta chroma-key matte** (no alpha
channel by design). Transparency comes from the masked-blend sprite material
(`M_Sprite_HD2D_Lit`, Opacity Mask Clip Value `0.333`) per `docs/ArtStyle_HD2D_Guide.md`.

## Sprites → `/Game/Tides/Sprites`

| File | Size | Role | Feeds |
|---|---|---|---|
| `SS_Player_Core_80Frames.png` | 2720×1530 | Idle, Walk, Run, Dodge, AttackLight, AttackHeavy, SkillCast, HitReact, Death, Victory (8-dir) | `ATides2DCharacter` → `BodyAnimTable` (Sheet 1) |
| `SS_Player_Skills_80Frames.png` | 2720×1530 | WeaponSwap, ParryDeflect, HanumanLeap, RapidVolley, TotemSummon, SakYantBuff, BacklashMisfire, JumpFallLand, ShrineKneel, UltimateFinisher | `BodyAnimTable` (Sheet 2) |
| `SS_Mandirigma_FullAnim_128Frames.png` | 2720×1530 | Full Mandirigma lineage animation set | `BodyAnimTable` (alt rig) |
| `SS_PlayableRaces_8Dir_48Sprites.png` | 2720×1530 | Playable race body variants, 8-directional | `BodyAnimTable` variants |
| `SS_NPC_JuanBungo_48Frames.png` | 2720×1530 | Master Juan Bungo idle / staff reactions | NPC `BodyAnimTable` |
| `SS_Boss_ShadowAnito_48Frames.png` | 2720×1530 | Act boss — SEA mythological guardian | Boss enemy flipbook |
| `SS_Boss_ClockworkKnight_48Frames.png` | 2720×1530 | Act boss — Euro-American ironclad | Boss enemy flipbook |

Layer order on the pawn: `BaseBodySprite` → `HairLayerSprite` → `WeaponLayerSprite`
(children of the body; only the body owns the mirror flip — see
`Tides2DCharacter::RefreshLayeredFlipbooks`).

## Icons → `/Game/Tides/UI/Icons`

| File | Size | Role |
|---|---|---|
| `UI_WeaponsAndArtifacts_12Icons.png` | 2720×1530 | 12 weapon/artifact skill-slot icons for `UCombatSkillSlotWidget` |

## Portraits → `/Game/Tides/UI/Portraits`

| File | Size | Role |
|---|---|---|
| `T_NPC_JuanBungo_16Bit.png` | 1752×2336 | Juan Bungo portrait for `WBP_GuidePortraitBox` → `Image_JuanBungoPortrait` |

## Still expected (from the HD-2D ArtStyle Addon — not yet provided)

| Target path | Role | Owner |
|---|---|---|
| `Tilesets/TS_Act1_SEA_ArchipelagoRuins.png` | Act 1 mossy temple / dock / monsoon-water tileset | drop-in |
| `Tilesets/TS_Act2_Clockwork_Fortress.png` | Act 2 riveted-iron / steam-vent tileset | drop-in |
| `UI/UI_DarkGothic_HUD_Sheet.png` | Vital bars, 9-slot hotbar frames, backlash gauge, menu buttons | drop-in |
| `Backgrounds/BG_MainMenu_StormyArchipelago.png` | Main menu 16:9 vista → `Image_GothicBackdrop` | drop-in |

The importer already covers `Tilesets/`, `UI/`, and `Backgrounds/` — drop the PNGs in
and re-run the script. Specs: `docs/Roguelike_Dungeon_And_Tileset_Spec.md`.
