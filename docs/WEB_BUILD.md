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

The AI-generated sheets in `Assets/` are 2720x1530 grids on a solid magenta
`#FF00FF` chroma-key. `Tools/build_atlas.py` converts them to transparent PNGs,
slices the frame grids (8-col layout: Mandirigma 8x10, Juan Bungo 8x8, bosses
8x7 / 10x7), trims, normalizes to 64px / 96px cells, and emits ~840 KB of
`web/assets/` images. `build_web.py` inlines them as data URIs so the single
HTML file stays offline-playable (~1.2 MB total).

Used in game: player (Mandirigma idle/walk/attack), Master Juan Bungo (guide box
portrait + NPC sprite in Shrine rooms), spirit enemies + Shadow Anito boss,
clockwork enemies + Iron Marshal boss (auto-picked by faction/boss flags from
`DT_Enemies.json`), Act 1/Act 2 tileset backdrops, stormy-archipelago menu bg.

Rebuild art after changing sheets: `python3 Tools/build_atlas.py` (a minute —
full-resolution chroma keying).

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
| 1–9 | Skill hotbar (3s base + affinity extra cooldown) |

## Notes for contributors

- Edit tables in `Data/*.json`, never in the built HTML — always rebuild.
- Keep `web/rules.js` DOM-free; add game-feel code to `web/game.js`.
- The formula parser accepts both `STR/AGI/SPI/RES` and `Might/Agility/Spirit/Resolve` keys;
  unknown words (`Scaled`, `Damage`, `HP`, `Wave`) are ignored by design.
