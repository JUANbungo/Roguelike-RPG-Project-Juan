# TIDES OF IRON & SPIRIT — Roadmap to Full Roguelike RPG

Prioritized plan for taking the project from "compilable prototype skeleton" to a
playable full roguelike loop. Owned by the virtual dev team (IT Support / Software /
Cybersecurity / AI-Assist). Each item lists the deliverable and the acceptance check.

## P0 — First Editor Build & Play Loop (critical path)

| # | Task | Deliverable | Acceptance check |
|---|------|-------------|------------------|
| 1 | Editor setup | UE 5.3+ installed locally, `TidesOfIron.uproject` → Generate VS project → Development Editor build | No UHT/link errors (first real compile of all C++; expect minor fixes) |
| 2 | Asset import | Run `Tools/import_tides_assets.py` in the editor Python console | 13 PNGs appear under `/Game/Tides/...`, nearest-filtered, no mips |
| 3 | Gameplay tags | `Config/DefaultGameplayTags.ini` auto-loads (78 tags) | No "unknown tag" warnings on editor start |
| 4 | Maps + HUD wiring | 3 maps (`L_MainMenu`, `L_ShrineCharacterCreator`, `L_ActionCombat`), place 4 WBPs per `docs/UI_UMG_Architecture.md`, set GameInstance + PlayerController classes | Main Menu → Shrine → Combat HUD page flow works |
| 5 | Flipbook rig | Build sprite frames/flipbooks from `Assets/Sprites/*.png` per `docs/HD2D_Pipeline.md`; hook `ATides2DCharacter` `ESpriteAnimState` | Character walks 8 directions with correct sprite mirroring |
| 6 | Play loop verification | Walk, LMB normal, RMB charged heavy, Q swap, 1–9 hotbar in a test arena | All Enhanced Input bindings fire; skills consume resources |

## P1 — Real Roguelike Systems (gameplay depth)

| # | Task | Deliverable | Notes |
|---|------|-------------|-------|
| 1 | Turn Manager | ✅ **DONE** — `UTurnManagerComponent` added; `LineagePlannerComponent::BindToTurnManager()` auto-ticks the 3-turn warning throttle and resets on combat end | Wire `AdvanceTurn()` to your input layer |
| 2 | GAS ability set | `UGameplayAbility` subclasses for Normal / HeavyCharge / 9 hotbar slots, granted by tag (`Ability.Attack.Normal`, `Ability.Hotbar.Slot1..9`) | Cooldowns & costs via GameplayEffects, replacing prototype-grade math |
| 3 | Heavy-attack release fix | Dedicated `Ability.Attack.HeavyRelease` tag or `IA_HeavyAttack_Release` input instead of add/remove loose tag same-frame | Removes frame-order fragility in `HandleHeavyAttackRMBReleased` |
| 4 | Save system | ✅ **DONE** — `UTidesSaveGame` + `UTidesSaveManager` Blueprint helpers (appearance, lineage, stats, loadout, run seed/depth); `FCharacterAppearanceData::CharacterName` added (fixes the unbacked name textbox) | Hook calls into Shrine commit + room transitions |
| 5 | Enemy AI + intents | ✅ **SCAFFOLDED** — `UEnemyIntentComponent` (telegraphed intents, status stacks, combo chain, boss immunity); swap into enemies and bind the overhead widget | Upgrade to GameplayEffects after P1-2 |
| 6 | Audio + localization | Master/BGM mix, hook `UTidesGameUserSettings`; SEA localization via `SetGameLanguage` + string tables (EN/TL/ID/MS/TH/VI/KM) | Subtitles toggle already wired |
| 7 | Swap affinity auto-eval | ✅ **DONE** — `SwapActiveWeapon()` now auto-evaluates via `SetReferenceSkillTag()` + `bAutoNotifyGuideOnSwap` (throttled in combat) | Juan Bungo reacts to swaps mid-combat |

## P2 — Roguelike Structure & Polish

| # | Task | Deliverable | Notes |
|---|------|-------------|-------|
| 1 | Run/dungeon generation | ✅ **SCAFFOLDED** — `UDungeonRunGenerator` + `FRoguelikeRoomRow`: seeded chain builder over `DT_RoguelikeRooms.json` (Combat→Combat→Shrine/Elite→Boss per act, `CompleteCurrentRoom()` cursor) | Add room-visual spawning + reward rolls next |
| 2 | Death & meta loop | Run end screen, unlock artifacts (`DT_Artifacts.json`, 14 rows) into next run's pool | Backlash artifacts are high-risk picks |
| 3 | PaperZD | Install plugin locally, add to `.uproject`, create AnimBP per `docs/HD2D_Pipeline.md` snippet | Replaces manual flipbook swapping |
| 4 | Boss fights | `E_Boss_Bakunawa` (Soaked→Shocked double, Bleed-immune) & `E_Boss_IronMarshal` (Scorched→Bleed, Soaked-short overwatch) using 8-frame anim notes in `DT_Enemies.json` | Combo-weakness patterns from the GDD |
| 5 | Balance pass | Simulate 100 runs with the prototype's formulas; tune diminishing-returns curve + affinity matrix | Targets in `docs/GDD_Core_And_Balancing.md` |
| 6 | Browser play | Pixel Streaming (or keep shipping the standalone `TidesOfIron_Prototype.html`) | Prototype is the design-reference build |

## Known tech debt (tracked)

- `EditableTextBox_CharacterName` has no backing field in `FCharacterAppearanceData`.
- `EyeStyleRowID` stored but unused (no eye mesh/flipbook swap yet).
- Two dialogue tables overlap (`DT_TutorialDialogue.json` design-source vs `DT_GuideDialogue.json` UE5-import) — consolidate when PaperZD AnimBP work starts.
- Assets ~37 MB in git — split into GitHub Releases if cloning gets slow.
- C++ has never compiled in a sandbox (no UE5) — P0 item 1 will surface first real errors.
