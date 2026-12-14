# TIDES OF IRON & SPIRIT

A dark-gothic tactical roguelike RPG built in **Godot 4**.
Alternate 19th century: the kingdoms and spirit-realms of Southeast Asia stand against an
industrial-gothic alliance of Europe and Frontier America — clockwork templars, steam-alchemists,
and frontier gunslingers against mandirigma, pendekar, nak muay, crossbowmen, and bokator warriors.

> **Engine switch:** the game moved from UE5 to Godot 4 — see `docs/GODOT_MIGRATION.md`.
> The full UE5 C++ build is preserved under `archive/ue5/` as design reference.

## Repository layout

| Path | Contents |
|---|---|
| `docs/CoreRules.md` | Attributes, diminishing returns, path rules, weapon affinity, elemental combo chain |
| `docs/UCoreRPGAttributeSet.md` | GAS attribute set design: attribute list, tags, formulas, C++ header sketch |
| `docs/GettingStarted.md` | How to run it: maps, widget blueprints, page navigation, loading screen |
| `docs/UI_Blueprints.md` | Widget trees for the character creator and action combat HUD, plus the `IMC_TidesCombat` input checklist |
| `docs/HD2D_Pipeline.md` | HD-2D / 16-bit 2.5D visual pipeline: Paper2D, crisp texture settings, sprite material, 8-directional flipbook rig |
| `docs/ArtStyle_HD2D_Guide.md` | Official art direction: master hex palette, PPU/outline standards, `M_Sprite_HD2D_Lit` setup, post-process lighting |
| `docs/Roguelike_Dungeon_And_Tileset_Spec.md` | Act 1 / Act 2 biome tile specs, HUD affinity border mapping, main menu backdrop wiring |
| `docs/GDD_Core_And_Balancing.md` | Faction resources, stat thresholds, mismatch matrix, 20-state animation list |
| `docs/UI_UMG_Architecture.md` | Controls map and WBP widget hierarchy |
| `docs/ROADMAP.md` | P0→P2 plan to a full roguelike RPG |
| `docs/GODOT_MIGRATION.md` | **NEW** — why/how the engine switched from UE5 to Godot 4, structure map, fidelity checklist |
| `project.godot` | **NEW** — Godot 4.3 project: input map (WASD/LMB/RMB/Q/1–9), 3 autoloads, GL Compatibility renderer |
| `scripts/autoload/` | **NEW** — `data_tables.gd` (JSON loader), `rules.gd` (stat/affinity/combo/backlash engine), `game_state.gd` (state + save/load) |
| `scripts/entities/` | **NEW** — `player.gd`, `enemy.gd` combat avatars (data-driven, telegraphed intents) |
| `scripts/ui/` | **NEW** — main menu, Shrine planner, combat arena, Juan Bungo `GuideBox` |
| `tests/test_rules.gd` | **NEW** — headless rules test: `godot --headless --script res://tests/test_rules.gd` |
| `archive/ue5/` | **NEW** — frozen UE5 build (C++ module, .uproject, configs) kept as design reference |
| `Source/.../TurnManagerComponent` | **NEW** — round/phase sequencer (`BeginCombat` / `AdvanceTurn` / `EndCombat`), broadcasts `OnPlayerTurnStarted` that drives the lineage dialogue throttle |
| `Source/.../EnemyIntentComponent` | **NEW** — enemy AI scaffold: telegraphed intents, elemental status stacks, Soaked→Shocked→Cursed→Bleed combo chain, boss immunity list |
| `Source/.../DungeonRunGenerator` | **NEW** — seeded run builder consuming `DT_RoguelikeRooms.json` (`FRoguelikeRoomRow`): Combat→Combat→Shrine/Elite→Boss per act |
| `Source/.../TidesSaveGame` + `TidesSaveManager` | **NEW** — `USaveGame` for appearance, lineage, stats, loadout, run state + Blueprint save/load helpers |
| `Data/DT_RoguelikeRooms.json` | 6 procedural roguelike rooms (Act 1 SEA Ruins + Act 2 Clockwork Fortress) with hazards, enemy waves, and rewards |
| `Assets/` | Source art (true PNG, magenta chroma-key): `Sprites/` (player, races, Juan Bungo, 2 Act bosses), `Icons/`, `Portraits/`, plus drop-in `Tilesets/`, `UI/`, `Backgrounds/` for the addon sheets — full manifest in `Assets/README.md` |
| `TidesOfIron_Prototype.html` | **Download and double-click** — self-contained browser prototype of the page flow and core rules (no install, no server) |
| `Prototype/` | Served-mode prototype source (`index.html`) and the standalone build script |
| `Tools/import_tides_assets.py` | UE5 editor Python: bulk-imports `Assets/` art into `/Game/Tides` with crisp HD-2D settings (see `docs/GettingStarted.md` §1b) |
| `Data/DT_JobLineages.json` | Job1 / Job2 / Job3 / EnhanceUpgrade rows for all 8 lineages |
| `Data/DT_JobSkills.json` | Combat skills per job tier (starting Job1 skill pack) |
| `Data/DT_Weapons.json` | SEA and Occidental weapons with affinity tags and penalties |
| `Data/DT_Artifacts.json` | Relics keyed to the four attributes and the combo chain |
| `Data/DT_Enemies.json` | Spirit-realm and industrial-gothic enemies, mini-bosses, boss, and the guide NPC Master Juan Bungo |
| `Data/DT_TutorialDialogue.json` | Master Juan Bungo tutorial lines and Shrine warnings (TriggerID / DialogueText / SkullStaffReaction) |
| `Data/DT_GuideDialogue.json` | UE5-importable guide dialogue table for `FGuideDialogueRow` (Name / DialogueText / DefaultReaction) — assign to `GuideDialogueTable` on the guide widget |
| `Prototype/` + `TidesOfIron_Prototype.html` | Browser design-reference build (still works; the Godot build supersedes it) |

## DataTable JSON schema

All JSON rows are formatted for UE5 `FTableRowBase` DataTable import. Every entry carries a
unique `"Name"` key and the full column set: `DisplayName`, `CountryOrFaction`, `Category`,
`NativeWeaponTag`, `PrimaryStat`, `ScalingFormula`, `StatThresholdReq`, `ThresholdBonusEffect`,
`CorruptedHybridEffect`, `DrawbackOrCost`, `LoreFlavor`.

## Design pillars

1. **Four attributes, hard choices** — STR, AGI, SPI, RES with diminishing returns above 50.
2. **Any weapon, any skill** — freedom is real, but affinity penalties and Backlash make
   foreign pairings a gamble, never a free lunch.
3. **Pure path vs. hybrid path** — one lineage means an 80 stat cap and +20% threshold potency;
   crossing lineages buys a second holstered weapon slot at a 65 stat cap.
4. **Terrain + status = kill chain** — Soaked -> Shocked -> Cursed -> Bleed.

## Status

v0.1 design package. Implementation targets UE5.3+ with the Gameplay Ability System plugin.

## Testing in a browser

- **No setup:** download `TidesOfIron_Prototype.html` from the branch, double-click it. All
  DataTable data is inlined; it implements the Main Menu → Shrine (stat allocation with the
  `50 + (S-50)^0.78 * 2.2` diminishing returns, Pure 80 / Hybrid 65 caps) → loading screen →
  Combat loop, evaluating weapon affinity and backlash rolls from the real tag rules.
- **From source:** serve the repo root (`python3 -m http.server`) and open
  `http://localhost:8000/Prototype/` — it reads the live `Data/*.json` tables. Regenerate the
  standalone file after editing tables with `python3 Prototype/build_standalone.py`.
- **The real UE5 build in a browser:** use Pixel Streaming (UE5 removed HTML5 builds). Enable the
  **Pixel Streaming** plugin, launch the editor/packaged build with `-PixelStreamingIP=127.0.0.1
  -PixelStreamingPort=8888` alongside a local signaling server from the *Pixel Streaming
  Infrastructure* project, then open `http://localhost` in the browser. Local machine only —
  do not expose the stream publicly without authentication.
