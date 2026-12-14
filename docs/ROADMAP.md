# TIDES OF IRON & SPIRIT — Roadmap (JavaScript / browser)

The game now runs as a single self-contained HTML file — see `docs/WEB_BUILD.md`.
Engine history: UE5 → Godot 4 → pure JS. Both prior builds live on under `archive/`
as design reference only.

## P0 — Playable browser slice (current)

| # | Task | Status |
|---|------|--------|
| 1 | Self-contained `TidesOfIronAndSpirit.html` (data + rules + game inlined) | ✅ Done |
| 2 | Rules engine in `web/rules.js`: diminishing returns, affinity matrix, backlash, combo chain, warning throttle, formula parser | ✅ Done + 35 Node tests |
| 3 | Main Menu → Shrine → Arena flow with localStorage save/continue | ✅ Done |
| 4 | Combat: WASD + mouse aim, LMB/RMB, 1–9 hotbar, Q swap, enemy waves, 2 Act bosses | ✅ Done |
| 5 | Enemy AI port (telegraph, 35% heavy, armor break, Soaked+Lightning ×1.45 combo) | ✅ Done |
| 6 | Headless smoke test driving boot → shrine → arena → combat | ✅ Done (17 checks) |
| 7 | Playtest in a real browser (Chrome/Firefox/Edge) — visuals, feel, save across refresh | ⬜ Needs your eyes |

## P1 — Look & feel (16-bit HD-2D in the browser)

| # | Task | Notes |
|---|------|-------|
| 1 | Slice sprite sheets into an atlas + animation states | ✅ Done — `Tools/build_atlas.py`: chroma-key + grid slicing, idle/walk/attack anims, faction auto-pick (spirit vs machine, bosses) |
| 2 | Tileset background per biome | ✅ Done — Act 1 / Act 2 tileset backdrops drawn per room Biome |
| 3 | HUD skin from `UI_DarkGothic_HUD_Sheet.png` | Hotbar frames, affinity border colors, Juan Bungo dialogue box art |
| 4 | Main menu backdrop + post-FX | ✅ Done — `BG_MainMenu_StormyArchipelago.png` + gradient vignette; CRT scanline shader still open |
| 5 | Audio pass | BGM + SFX; keep total size small (the single-file build must stay downloadable) |
| 6 | Juan Bungo portrait | ✅ Done — portrait in guide box + animated NPC sprite in Shrine rooms |

## P2 — Roguelike depth

| # | Task | Notes |
|---|------|-------|
| 1 | More rooms per act + seeded procedural chains | Extend `DT_RoguelikeRooms.json`; shuffle waves with `run_seed` |
| 2 | Boss phase ladders as mechanics | Bakunawa (Full > Half > New Moon) and Iron Marshal (Cold Iron > Boiler > White Heat) as real phase scripts |
| 3 | Lineage job progression | Consume `DT_JobLineages.json` tiers (Job1→2→3→Enhance) in the Shrine; Enhance apex abilities |
| 4 | Artifacts & relics | `DT_Artifacts.json` (14 rows) into room rewards; backlash artifacts as high-risk picks |
| 5 | SEA localization | EN, TL, ID, MS, TH, VI, KM — dialogue tables get language columns |
| 6 | Distribution | itch.io upload of the built HTML; optional Electron wrapper for desktop |
