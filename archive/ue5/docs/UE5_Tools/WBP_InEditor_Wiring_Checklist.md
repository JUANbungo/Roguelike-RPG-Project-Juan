# Tides of Iron & Spirit — In-Editor Wiring Checklist (3 Maps + 4 WBPs)

## Part 1: 3 Maps in `/Game/Maps/`
1. **`L_MainMenu`**
   - **World Settings -> GameMode Override:** `TidesMenuGameMode`
   - **Behavior:** Automatically creates `/Game/UI/WBP_MainMenu` on `BeginPlay` and enables mouse cursor.
2. **`L_ShrineCharacterCreator`**
   - **World Settings -> GameMode Override:** `TidesCreatorGameMode`
   - **Scene Actors:** `PlayerStart` (`PlayerPreview_Start`), 16-bit floor plane, DirectionalLight + SkyLight.
   - **Behavior:** Spawns `ATides2DCharacter` preview + `/Game/UI/WBP_GuidePortraitBox`.
3. **`L_CombatTestArena`**
   - **World Settings -> GameMode Override:** `TidesCombatGameMode`
   - **Scene Actors:** `PlayerStart`, 16-bit tileset floor plane, test enemies (`ATidesPrototypeActor`).
   - **Behavior:** Spawns `ATides2DCharacter` + `ATidesActionPlayerController` (WASD, LMB, RMB, Q, 1–9).

---

## Part 2: Exact `BindWidget` Hierarchy for the 4 WBPs in `/Game/UI/`

> **CRITICAL UE5 RULE:** Every variable marked `BindWidget` in C++ must match the **exact widget name** AND **exact widget class** in the UMG Designer Hierarchy, otherwise the WBP will show a compile error.

### 1. `WBP_MainMenu` (Parent: `MainMenuWidget`)
- `CanvasPanel` (Root)
  - `Button_Play` (`Button`)
  - `Button_Options` (`Button`)
  - `Button_Languages` (`Button`)
  - `Button_Credits` (`Button`)
  - `Button_ExitGame` (`Button`)
  - `WidgetSwitcher_SubMenus` (`WidgetSwitcher`)
    - Child Index `0`: `CanvasPanel_Options` (FPS, Graphics, Blood, Remove Skill Effects, Audio, Subtitles)
    - Child Index `1`: `CanvasPanel_Languages` (EN, TL, ID, MS, TH, VI, KM buttons)
    - Child Index `2`: `CanvasPanel_Credits` -> contains `Text_CreditsCreator` (`Text Block`)
- **Class Defaults:** Set `CharacterCreatorLevelName` = `L_ShrineCharacterCreator`.

### 2. `WBP_CombatSkillSlot` (Parent: `CombatSkillSlotWidget`)
- `Overlay` (Root)
  - `Button_CastSkill` (`Button`)
  - `Image_SkillIcon` (`Image`)
  - `Image_AffinityBorder` (`Image`)
  - `ProgressBar_CooldownRadial` (`Progress Bar`)
  - `Text_CooldownTurns` (`Text Block`)
  - `Text_PenaltyCooldownTag` (`Text Block`)
  - `Image_ThresholdProcGlow` (`Image`)
  - `Image_ThresholdChevron` (`Image` — Optional)
- **Event Graph Wiring:** Call `InitializeSkillSlot(ASC, LineagePlannerComp, SlotData, IconTexture)` on `Event Construct`.

### 3. `WBP_BacklashRiskGauge` (Parent: `BacklashRiskWidget`)
- `Overlay` (Root)
  - `ProgressBar_BacklashMeter` (`Progress Bar`)
  - `Text_BacklashPercent` (`Text Block`)
  - `Text_CorruptionStatus` (`Text Block`)
  - `Image_BacklashSkullIcon` (`Image` — Optional)
- **Animations Tab:** Optional `Anim_BacklashFlash`
- **Event Graph Wiring:** On `Event Construct`, get Player Pawn -> `GetComponentByClass(LineagePlannerComponent)` -> call `BindToLineageComponent(LineageComp, PrimarySlotNativeTag)`.

### 4. `WBP_GuidePortraitBox` (Parent: `GuideDialogueWidget`)
- `HorizontalBox` (Root)
  - `Overlay_Portrait`
    - `Image_JuanBungoPortrait` (`Image` -> Brush: `T_NPC_JuanBungo_16Bit`)
    - `Image_SkullStaffGlowOverlay` (`Image`)
  - `Border_SubtitleBox` (`Border`)
    - `RichText_GuideDialogue` (`Rich Text Block` -> Assign a `RichTextStyleSet` DataTable in Details!)
- **Class Defaults:** Set `GuideDialogueTable` = `DT_GuideDialogue`.
- **Event Graph Wiring:** On `Event Construct`, get Player Pawn -> `GetComponentByClass(LineagePlannerComponent)` -> call `BindToLineageComponent` / `BindToLineagePlanner(LineageComp)`.

### Bonus 5th WBP: `WBP_EnemyWorldOverhead` (Parent: `EnemyIntentStatusWidget`)
- `VerticalBox` (Root)
  - `HorizontalBox_Intent`
    - `Image_IntentIcon` (`Image`)
    - `Text_IntentDamage` (`Text Block`)
    - `Image_ComboReadyBanner` (`Image` — Optional)
  - `ProgressBar_EnemyHP` (`Progress Bar`)
  - `ProgressBar_ArmorBreakGauge` (`Progress Bar`)
  - `HorizontalBox_StatusStacks` (`Horizontal Box`)
