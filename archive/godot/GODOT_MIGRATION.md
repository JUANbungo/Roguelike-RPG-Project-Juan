# Godot 4 Migration — TIDES OF IRON & SPIRIT

The project has switched from Unreal Engine 5 to **Godot 4** (GL Compatibility
renderer, web/PC export friendly, 2D-first). All UE5 code is preserved as design
reference under `archive/ue5/`; nothing was lost.

## Why Godot 4

- 2D-first pipeline fits the HD-2D / 16-bit presentation directly (Sprite2D,
  TileMapLayers, CanvasLayers) with a real 3D-lit world still available later.
- One ~100 MB editor, exports to Windows / Linux / Web / Android for free.
- The 124 JSON DataTable rows and 13 PNG art files carry over untouched —
  Godot loads the JSON directly at runtime via `scripts/autoload/data_tables.gd`.

## Current structure

| Path | Contents |
|---|---|
| `project.godot` | Godot 4.8 project: input map (WASD/LMB/RMB/Q/1–9), 3 autoloads, GL Compatibility |
| `scripts/autoload/data_tables.gd` | Loads all 8 `Data/*.json` tables at startup, keyed by `Name`/`TriggerID` |
| `scripts/autoload/rules.gd` | Rules engine: diminishing returns, affinity matrix, backlash, combo chain, warning throttle, formula parser |
| `scripts/autoload/game_state.gd` | Character/run state + JSON save/load (`user://tides_save.json`) |
| `scripts/entities/player.gd` | `TidesPlayer` — WASD movement, LMB/RMB attacks with affinity-scaled damage |
| `scripts/entities/enemy.gd` | `TidesEnemy` — data-driven from `DT_Enemies.json`, telegraphed intents, status stacks |
| `scripts/ui/main_menu.gd` | Title, New Run/Continue, volume, credits (John Albert Datu) |
| `scripts/ui/shrine.gd` | Stat allocation, lineage web, weapon affinity preview, Juan Bungo tutorial |
| `scripts/ui/arena.gd` | Room-by-room loop over `DT_RoguelikeRooms.json`, waves, hotbar, swap, combos |
| `scripts/ui/guide_box.gd` | `GuideBox` — Juan Bungo portrait + reaction-tinted dialogue panel |
| `scenes/*.tscn` | Thin scene shells (UI built in code for now) |
| `tests/test_rules.gd` | Headless rules test: `godot --headless --script res://tests/test_rules.gd` |
| `archive/ue5/` | Frozen UE5 build: C++ module, `.uproject`, configs, UE importer tool |

## How to run

1. Install Godot 4.8 (Standard build, not .NET — no C# used). Any 4.x newer than 4.3 also works.
2. Open the repo folder in the Project Manager and import.
3. Press F5 — main scene is `scenes/main_menu.tscn`.

## Placeholder visuals

Characters are drawn as colored circles with facing wedges (`_draw()` in
`player.gd` / `enemy.gd`) until the 16-bit sprite sheets are sliced into
`SpriteFrames`. The sheets in `Assets/Sprites/` use the magenta `#FF00FF`
chroma-key; next step is an atlas slicing pass to build `SpriteFrames`
resources (Idle/Walk/Run/Dodge/Attack per the 20-state list in the GDD).

## Ported rule fidelity checklist

- [x] Diminishing returns `50 + (S-50)^0.78 * 2.2`, Pure 80 / Hybrid 65 caps
- [x] Affinity matrix (100/85/65/50%, cost, +CD, thresholds, backlash 0/0/5/25%)
- [x] Backlash 12% MaxHP self-damage + Corrupted Hybrid flag
- [x] Combo chain Soaked -> Shocked -> Cursed -> Bleed with bonus percentages
- [x] 3-turn Juan Bungo combat warning throttle + Shrine novelty warnings
- [x] Seeded room chain (Combat x2 -> Shrine/Elite -> Boss per act)
- [x] Save/load build stats, loadout, run progress
- [ ] GAS-style GameplayEffects (Godot: custom Effect nodes / status resource)
- [ ] Pixel-crisp SpriteFrames from the chroma-keyed sheets
- [ ] Web export + itch.io upload
