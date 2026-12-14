# TIDES OF IRON & SPIRIT — Roadmap (Godot 4)

The engine switched from UE5 to Godot 4 — see `docs/GODOT_MIGRATION.md`.
The UE5 build lives on under `archive/ue5/` as design reference only.

## P0 — Playable vertical slice in Godot (current)

| # | Task | Status |
|---|------|--------|
| 1 | Godot 4.3 project: input map (WASD/LMB/RMB/Q/1–9), GL Compatibility, 3 autoloads | ✅ Done |
| 2 | JSON DataTable loader (all 8 tables, 124 rows) | ✅ Done |
| 3 | Rules engine: diminishing returns, affinity matrix, backlash, combo chain, warning throttle | ✅ Done + headless test (`tests/test_rules.gd`) |
| 4 | Main Menu → Shrine → Arena scene flow | ✅ Done (placeholder circle avatars) |
| 5 | Combat: attacks, enemy waves from `DT_RoguelikeRooms.json`, hotbar, swap | ✅ Done |
| 6 | Save/load to `user://tides_save.json` | ✅ Done |
| 7 | Open repo in Godot, import, run — verify scene flow end-to-end | ⬜ Needs your local Godot |

## P1 — Look & feel (16-bit HD-2D in Godot)

| # | Task | Notes |
|---|------|-------|
| 1 | Slice sprite sheets into `SpriteFrames` | `Assets/Sprites/*.png` are magenta `#FF00FF` chroma-keyed; set import to Nearest filter, build AnimatedSprite2D states per the GDD's 20-state list |
| 2 | TileMapLayers for the two biomes | Tilesets: `TS_Act1_SEA_ArchipelagoRuins.png`, `TS_Act2_Clockwork_Fortress.png`; spec in `docs/Roguelike_Dungeon_And_Tileset_Spec.md` |
| 3 | HUD skin from `UI_DarkGothic_HUD_Sheet.png` | Hotbar frames, affinity border colors, Juan Bungo dialogue box art |
| 4 | Main menu backdrop + post-FX | `BG_MainMenu_StormyArchipelago.png`; WorldEnvironment glow + slight DoF for HD-2D depth |
| 5 | Audio pass | BGM + SFX bus layout matching the GDD faction identity |

## P2 — Roguelike depth

| # | Task | Notes |
|---|------|-------|
| 1 | Procedural run map node-screen | Room chain exists in `arena.gd`; add a visual node map (Act 1 → Act 2 branches) |
| 2 | Boss fights | `E_Boss_Bakunawa` / `E_Boss_IronMarshal` with phase ladders + combo weaknesses from `DT_Enemies.json` |
| 3 | Lineage job progression | Consume `DT_JobLineages.json` tiers (Job1→2→3→Enhance) in the Shrine; Enhance apex abilities |
| 4 | Artifacts & relics | `DT_Artifacts.json` (14 rows) into run rewards; backlash artifacts as high-risk picks |
| 5 | SEA localization | Godot translation CSVs: EN, TL, ID, MS, TH, VI, KM |
| 6 | Web export | Godot HTML5 export → itch.io; the downloadable single-file prototype remains as design reference |
