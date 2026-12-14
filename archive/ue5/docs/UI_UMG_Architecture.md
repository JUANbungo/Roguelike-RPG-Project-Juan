# UMG Widget Hierarchy & Controls Architecture

## 1. Controls (`ATidesActionPlayerController`)

- **WASD:** 8-directional 2.5D movement (`ATides2DCharacter` swaps directional Paper2D flipbooks automatically).
- **Left Mouse Button (LMB):** Normal Attack 3-hit combo.
- **Right Mouse Button (RMB):** Charged Heavy Attack (hold to charge, release to strike).
- **Q:** Dual-Weapon Quick Swap (broadcasts `OnActiveWeaponSwapped`).
- **Keys 1–9:** Hotbar slots 1–6 (Job/Weapon Skills) and 7–9 (Relics/Consumables).

## 2. Primary UMG Widgets

- **WBP_MainMenu** (`UMainMenuWidget`): Play, Options (FPS, Graphics, Textures, Blood ON/OFF, Remove Skill Effects, Master/BGM Volume, Subtitles), Languages (EN, TL, ID, MS, TH, VI, KM), Credits (John Albert Datu), Exit.
- **WBP_CharacterCreator:** Modular Body Frame, Height/Weight/Chest sliders (clamped), Hair/Eyes presets, woven abaca censor wraps, Master Juan Bungo preview.
- **WBP_LineageShrineMain:** 3-column stat allocation, Pure vs. Hybrid job web, live weapon mismatch preview, and `UGuideDialogueWidget`.
- **WBP_ActionCombatHUD:** Vitals, Stamina, Spirit/Steam bar, `UBacklashRiskWidget`, LMB/RMB/Q action pills, and 9 `UCombatSkillSlotWidget` instances.
- **WBP_EnemyWorldOverhead** (`UEnemyIntentStatusWidget`): World-space intent icon, HP/Armor Break bar, and elemental combo ready banner.
