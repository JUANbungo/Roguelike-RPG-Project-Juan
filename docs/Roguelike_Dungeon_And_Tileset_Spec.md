# Roguelike Dungeon Tileset & UI Asset Integration Spec

## 1. Environment Tilesets (`Assets/Tilesets/`)
1. **Act 1 — SEA Archipelago Ruins & Jungle Dungeon (`TS_Act1_SEA_ArchipelagoRuins.png`)**
   - **Floor Tiles:** Mossy carved stone slabs, weathered wooden dock planks, dark monsoon water (applies `Soaked` status when stepped in during storms).
   - **Props & Interactive Nodes:** Glowing Bulul/Anito Shrine Altar (spawns Master Juan Bungo & opens `WBP_LineageShrineMain`), stone torch pillars, ancient treasure chests (Relic/Weapon drops), banyan roots, and vine-covered walls.
2. **Act 2 — Euro-American Clockwork Star-Fort (`TS_Act2_Clockwork_Fortress.png`)**
   - **Floor Tiles:** Riveted iron plates, cobblestone fort floors, wooden frontier planks, steam vents (applies `Scorched` / builds Steam Heat).
   - **Props & Hazards:** Brass boiler pipes, glowing blue Aether vents, cannon emplacements, spiked dungeon doors (room lock gates until wave cleared), oil lanterns, and lever switches.

## 2. Dark-Gothic 16-Bit UI & HUD Kit (`Assets/UI/UI_DarkGothic_HUD_Sheet.png`)
- **Vital Bars:** Crimson Health Bar, Emerald Stamina Bar, Jade Spirit Resonance Bar, Brass-Gauge Steam Heat Bar.
- **9-Slot Skill Hotbar (`1`–`9`):** Square ornate slot frames with 4 color-coded affinity variants:
  - **Emerald:** Native Weapon Match (`100%` dmg, `+0 CD`)
  - **Gold:** Regional Cousin (`85%` dmg)
  - **Orange:** Cross-Discipline (`65%` dmg, `+1 CD`)
  - **Violet:** Foreign / Heretical (`50%` dmg, `+2 CD`, `25%` Backlash Risk)
- **Skull Backlash Gauge:** Curved purple-to-red meter centered around a skull icon (`WBP_BacklashRiskGauge`).
- **Dialogue & Navigation:** Carved dark parchment dialogue box for Master Juan Bungo, circular compass minimap frame, and ornate dark-gothic menu buttons (`Play`, `Options`, `Languages`, `Credits`, `Exit`).

## 3. Main Menu Background (`Assets/Backgrounds/BG_MainMenu_StormyArchipelago.png`)
- Full 16:9 16-bit HD-2D vista showing a stormy night over Southeast Asian coastal ruins, a glowing ancestral stone shrine in the foreground, and a distant Euro-American ironclad steam warship illuminated by monsoon lightning.
- Bind to `Image_GothicBackdrop` inside `WBP_MainMenu`.
