# TIDES OF IRON & SPIRIT

A dark-gothic **browser action-roguelike RPG in pure HTML5 + JavaScript** — one file,
double-click, play. No engine, no install, no server.

Alternate 19th century: the kingdoms and spirit-realms of Southeast Asia stand against an
industrial-gothic alliance of Europe and Frontier America — clockwork templars, steam-alchemists,
and frontier gunslingers against mandirigma, pendekar, nak muay, crossbowmen, and bokator warriors.

> **Engine history:** UE5 → Godot 4 → **pure JavaScript (current)**. The full UE5 C++ build is
> preserved under `archive/ue5/` and the Godot 4.8 port under `archive/godot/`, both as design
> reference. Every gameplay rule survived the moves — only the runtime changed.

## ▶ Play it now

**Download `TidesOfIronAndSpirit.html` and double-click it.** That's it. The file is fully
self-contained: all 8 DataTable JSONs (124 rows) are embedded, saves go to your browser's
localStorage, and it works offline.

Rebuild it after editing any table or script:

```bash
python3 Tools/build_web.py        # -> TidesOfIronAndSpirit.html
node tests/test_rules_js.js       # 35 rules-engine tests
node tests/smoke_dom.js           # 17 headless boot-to-arena checks
```

## Gameplay (all live in the browser build)

- **Main Menu → Shrine → Arena** flow with localStorage save/continue.
- **Shrine:** name, 40-point budget across STR/AGI/SPI/RES, 8 Job1 lineage picks,
  Pure path (80 stat cap, +20% potency) vs Hybrid path (65 cap, holstered weapon + [Q] swap),
  29-weapon loadout with live affinity preview, Master Juan Bungo 5-step tutorial.
- **Arena:** WASD + mouse-aim combat, LMB normal / RMB heavy attacks, 1–9 skill hotbar with
  affinity-scaled cooldowns, room-by-room roguelike progression over `DT_RoguelikeRooms.json`
  (multi-wave rooms, elite rooms, 2 Act bosses with phase ladders), room-clear heals, run summary.
- **Enemy AI** (ported from the UE5 `TidesEnemyCharacter`/`TidesEnemyAIController`): telegraphed
  strikes (1.15s windup, `>>` intent badge), 35% heavy chance, 1.4s post-strike cooldown,
  Armor Break gauge (45% absorb / 45% mitigation).
- **Elemental combo chain:** Soaked → Shocked (+45%, consumes Soaked) → Cursed (+30%) → Bleed (+15%).
- **Weapon affinity matrix:** Native 100% / Regional Cousin 85% / Cross-Discipline 65% (+1 CD,
  5% backlash) / Foreign-Heretical 50% (+2 CD, 25% backlash = 12% MaxHP, Corrupted Hybrid).
- **Master Juan Bungo guide box:** tutorial steps, `WARNING_FOREIGN_WEAPON` (Shrine + 3-turn
  combat throttle), `WARNING_BACKLASH_ARTIFACT`, `PRAISE_PURE_LINEAGE`.
- **Stat math:** diminishing returns `50 + (S-50)^0.78 * 2.2`, resolved from the real
  `ScalingFormula` strings (`"18 + (1.35 * AGI)"`, `"9 + Scaled(STR) * 0.95"`, …).

## Repository layout

| Path | Contents |
|---|---|
| `TidesOfIronAndSpirit.html` | **The game** — self-contained build (download & double-click) |
| `web/rules.js` | Rules engine: stat math, affinity, backlash, combo chain, formula parser, save state (node-testable) |
| `web/game.js` | Browser game: menu, Shrine, canvas arena, enemy AI, HUD, guide box |
| `Tools/build_web.py` | Builds `TidesOfIronAndSpirit.html` from `Data/*.json` + `web/` sources |
| `tests/test_rules_js.js` | Node test suite for the rules engine (35 checks) |
| `tests/smoke_dom.js` | Headless DOM-stub smoke test: boot → shrine → arena → combat (17 checks) |
| `Data/DT_*.json` | 8 tables / 124 rows: JobLineages (36), Weapons (29), Enemies (15), Artifacts (14), JobSkills (6), RoguelikeRooms (6), TutorialDialogue (8), GuideDialogue (10) |
| `Assets/` | Source art (true PNG, magenta `#FF00FF` chroma-key) — manifest in `Assets/README.md` |
| `docs/` | Core rules, GDD, art style guide, tileset spec, roadmap, web build notes |
| `TidesOfIron_Prototype.html` + `Prototype/` | Older design-reference prototype (superseded by `TidesOfIronAndSpirit.html`) |
| `archive/ue5/` | Frozen UE5 C++ build (design reference) |
| `archive/godot/` | Frozen Godot 4.8 port (design reference) |

## DataTable JSON schema

All JSON rows keep the UE5 `FTableRowBase` layout so they stay importable in any future engine
port. Every entry carries a unique `"Name"` key and the full column set: `DisplayName`,
`CountryOrFaction`, `Category`, `NativeWeaponTag`, `PrimaryStat`, `ScalingFormula`,
`StatThresholdReq`, `ThresholdBonusEffect`, `CorruptedHybridEffect`, `DrawbackOrCost`, `LoreFlavor`.
The JS game consumes the exact same files the archived engine builds used.

## Design pillars

1. **Four attributes, hard choices** — STR, AGI, SPI, RES with diminishing returns above 50.
2. **Any weapon, any skill** — freedom is real, but affinity penalties and Backlash make
   foreign pairings a gamble, never a free lunch.
3. **Pure path vs. hybrid path** — one lineage means an 80 stat cap and +20% threshold potency;
   crossing lineages buys a second holstered weapon slot at a 65 stat cap.
4. **Terrain + status = kill chain** — Soaked → Shocked → Cursed → Bleed.

## Status

v0.3 — playable browser roguelike slice: full run loop over 6 rooms with 2 act bosses,
combo detonations, backlash gambling, and persistent saves. Next up (see `docs/ROADMAP.md`):
sprite slicing of the 16-bit sheets, more rooms per act, artifact rewards, and audio.
