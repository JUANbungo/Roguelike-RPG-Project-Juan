# Web Build — TidesOfIronAndSpirit.html

The browser build is the game. One HTML file with everything embedded: the 8 DataTable JSONs,
the rules engine, and the game code. It runs offline from a `file://` double-click because no
data is fetched at runtime.

## Architecture

```
Data/*.json          <- single source of truth (shared with the archived UE5/Godot builds)
web/rules.js         <- pure logic: TIDES.Data, TIDES.Rules, TIDES.State (node-testable, no DOM)
web/game.js          <- DOM screens (menu, shrine) + canvas arena + HUD + guide box
web/assets/          <- generated art: sprite atlases + backgrounds (from Assets/)
Tools/build_atlas.py <- chroma-keys magenta, slices sheet grids, builds atlases
Tools/build_web.py   <- inlines data + scripts + art into TidesOfIronAndSpirit.html
tests/               <- node tests (rules + headless DOM smoke)
```

## Art pipeline (16-bit assets)

**Real-art atlases (current):** the player, machine enemy, and Bakunawa boss
 atlases are sliced from the AI-generated sheet
`Assets/Sprites/SS_AI_Generated_Mixed_Sheet.png` via
`python3 Tools/import_sheet_assets.py` (flood-fill chroma key, bottom-center
alignment, meta-driven frame counts). Frame layout: player = idle 0-2 /
walk 3-6 / attack 7-10 (11 frames); machine = idle 0, windup 1-2; dragon
boss = idle 0-1, windup 2-3.

**Procedural fallback:** every sprite can also be regenerated as procedural
pixel art from one parameterized rig (`Tools/generate_sprites.py`), so
proportions are identical across frames and nothing is ever cut off at cell
edges. `game.js` reads frame counts from `atlas_meta.json`, so both layouts
work:

- Player: 12 frames — idle 0-3 (breathing bob), walk 4-9 (6-step leg cycle),
  attack 10-11 (raise + thrust with jade motion trail)
- Master Juan Bungo: 6 frames — hooded idle with pulsing violet skull-staff glow
- Spirit enemy / Machine enemy: 6 frames — idle drift + 2 windup poses
  (brightened eyes, raised claws/hammer, glow)
- Bosses (96px): Shadow Anito (antlers, floating arms, jade idol core) and
  Iron Marshal (furnace core, raised war-hammer windup)

All sprites use the official palette (Abyssal Obsidian / Anito Jade / Boiler
Amber / Corrupted Violet) and ship as tiny atlases (~13 KB total).

`Tools/build_atlas.py` derives the remaining assets from the AI sheets in
`Assets/`: menu background, seamless biome ground tiles (average palette +
value noise — seamless by construction), and the Juan Bungo portrait.

Rebuild all art: `python3 Tools/build_atlas.py && python3 Tools/import_sheet_assets.py`
then `python3 Tools/build_web.py` (game ships as a single self-contained HTML file).

`web/rules.js` deliberately has zero DOM references so the exact combat math that ships to
players is what the Node test suite verifies. `web/game.js` is the only browser-coupled file.

## Rebuild

```bash
python3 Tools/build_web.py
```

Fails loudly if any script contains a literal `</script>` sequence (would break the inline tag).

## Tests

```bash
node tests/test_rules_js.js   # 35 assertions: stat caps, affinity matrix, combo chain,
                              # backlash, warning throttle, formula parser, budget rules
node tests/smoke_dom.js       # 17 checks: boots the real game under a DOM stub and drives
                              # shrine -> arena -> combat -> save/load end to end
```

## Saves

`localStorage["tides_save_v1"]` — character name, stats, lineage nodes, path, loadout,
act/depth, HP, kills, rooms cleared. NEW RUN wipes it; CONTINUE restores it.

## Input map

| Input | Action |
|---|---|
| WASD / arrows | 8-directional movement |
| Mouse | Aim (facing wedge follows cursor) |
| LMB | Normal attack (0.45s cooldown) |
| RMB | Heavy attack (1.3s cooldown, ×2.2 damage) |
| Q | Swap primary/holstered weapon (Hybrid path) |
| E | Speak to Master Juan Bungo in empty rooms — he transforms into his Hidden Wizard form and blesses you (+15 HP) |
| 1–9 | Skill hotbar (3s base + affinity extra cooldown) |

## Notes for contributors

- Edit tables in `Data/*.json`, never in the built HTML — always rebuild.
- Keep `web/rules.js` DOM-free; add game-feel code to `web/game.js`.
- The formula parser accepts both `STR/AGI/SPI/RES` and `Might/Agility/Spirit/Resolve` keys;
  unknown words (`Scaled`, `Damage`, `HP`, `Wave`) are ignored by design.

## Sprite Animation Loader (SpriteAnimationLoader.html)

Standalone offline tool (no game code, no dependencies) for preparing sprite
sheets for the game. Rebuild with `python3 Tools/build_sprite_loader.py`
(source: `web/loader/index.html`, bundled samples in `web/loader/samples/`).

- **Load**: drop or open any PNG/JPG sheet; 3 example sheets are embedded.
- **Slice**: auto-detect (corner background colors + connected components +
  tight trim, rows sorted left-to-right) or uniform rows x cols grid.
- **Animate**: multi-select frames -> create named animations (fps, form tag),
  play/pause preview, roster strip for height checking.
- **Height rules**: every `normal`-form animation renders at the same
  Normal Height; `devil` / transformed forms render at Normal Height x Devil
  Scale (bottom-center anchored, same rule as in-game `drawFrame`).
- **Export**: `atlas_export.png` + `atlas_export.json` with
  `frame_w/frame_h/cols/rows/frames` (same shape as `web/assets/atlas_meta.json`)
  plus an `animations` map (`start/count/fps/loop/form/render_height`) and the
  `render.normal_height` / `render.devil_scale` rules, ready to plug into the
  game asset pipeline.
