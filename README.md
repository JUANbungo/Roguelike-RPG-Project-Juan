# TIDES OF IRON & SPIRIT — v3.1 GRIMFORGE EDITION

**Created & Directed by John Albert Datu**

A dark-gothic **side-scrolling platformer action-roguelike** in pure JavaScript/HTML5 — one self-contained HTML file, zero external dependencies, runs offline with a double-click. All art comes from the **GandalfHardcore** layered character/monster/background packs (34 embedded layers).

## The Game
- **13 stages x 10 waves** of MapleStory-style platform arenas: jump, one-way platforms, drop-through, scrolling camera, portal progression.
- **6 jobs** (Swordman, Mage, Archer, Priest, Gunslinger, Brawler) with auto-attack, heavy attacks, 6-slot skill hotbar, MP system, and blessing cards on every level-up.
- **Story**: a false messiah will be crowned on the Violet Throne. Your hooded guide **Juan Bungo** walks with you from stage 1... until stage 13, where he reveals himself as **the Antichrist** — the final boss.
- Shop after every boss, mini-bosses on wave 5, red-line dodgeable telegraphs, damage caps, elemental combo chain (Soaked -> Lightning = +45%), pure-lineage vs hybrid paths with weapon affinity penalties.

## Play It
1. Download **TidesOfIronAndSpirit-Game.zip** (or the branch's raw link).
2. Extract, double-click **TidesOfIronAndSpirit_DarkGothic32Bit_Playable.html** — Chrome/Edge/Firefox, no install, no internet.

**THE game is the Dark Gothic 32-Bit Edition** (self-contained, real asset loading, dodge-slide combat, potions, blessing cards, shop, Juan Bungo storyline ending at stage 13). The `web/` + `Tools/` sources build the alternate GRIMFORGE platformer edition (`TidesOfIronAndSpirit.html`).

## Controls
| Input | Action |
| --- | --- |
| A/D or Arrow keys | Move |
| Space / W / Up | Jump |
| S + Space | Drop through platform |
| J or Z | Normal attack |
| K or X | Heavy attack |
| 1-6 | Skills (MP cost) |
| Q | Weapon swap (hybrid path) |
| Shift | Dodge (i-frames) |
| E | Talk to Juan Bungo |

## Repository Layout
```
TidesOfIronAndSpirit.html      <- built game (self-contained)
TidesOfIronAndSpirit-Game.zip  <- download package (HTML + Taglish instructions)
web/game.js                    <- game engine (platformer, combat, UI, save)
web/rules.js                   <- immutable rules engine (formulas, statuses)
Data/*.json                    <- 8 DataTables (weapons, enemies, skills, lineages...)
Assets/gandalf/                <- GandalfHardcore art (rigs, skins, BGs, tiles)
Tools/build_web.py             <- builds the single-file HTML
tests/                         <- rules tests (36) + headless smoke tests
```

## Build & Test
```bash
python3 Tools/build_web.py        # rebuild the HTML
node tests/test_rules_js.js       # rules engine: 36 checks
node tests/smoke_dom.js           # full headless boot-to-boss smoke run
```
