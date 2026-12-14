# Getting Started — Playable Pages & Loading

Everything below is wired in C++; you only create empty maps and Widget Blueprints in the
editor, then bind them by name.

## 1. Build

1. Open `TidesOfIron.uproject` (UE 5.3+). Right-click → **Generate Visual Studio project files**.
2. Build the `TidesOfIronEditor` target (Development Editor).

## 1b. Import the 16-bit art — why the game looks empty otherwise

The `.png` files in the repo's `Assets/` folder are **source art, not game assets**.
UE5 only loads `.uasset` files inside the project's `Content/` folder (`/Game/...`),
and none exist yet — the C++ classes reference them, but the imports themselves are
editor work that cannot be shipped as code. Until you import, every sprite layer,
widget background, and flipbook slot is empty, so pressing Play shows a bare world.

Fast path (bulk import with correct crisp-pixel settings):

1. Enable **Python Editor Script Plugin** (Edit → Plugins), restart the editor.
2. Open `Tools/import_tides_assets.py`, set `SRC_ASSETS` to this repo's `Assets/` path.
3. **Tools → Execute Python Script…** → pick the file.

It imports all 11 sheets into `/Game/Tides/...` with Filter = Nearest, NoMipmaps,
Texture Group = 2D Pixels, auto-creates Paper2D sprites where the API allows, and
prints the remaining manual checklist (sprite slicing → flipbooks → assign the
`BodyAnimTable`/`HairAnimTable`/`WeaponAnimTable` maps on a `BP_Tides2DCharacter`).
The browser prototype (`TidesOfIron_Prototype.html`) needs none of this — it runs
standalone with the JSON data already inlined.

## 2. Create the three maps

| Map | Contents |
|---|---|
| `L_MainMenu` | Empty. Level Blueprint `BeginPlay` → `Get Game Instance` → cast to `TidesGameInstance` → `ShowPage` with `MainMenu` (or leave empty: the GameInstance auto-shows `DefaultPageID` after every map load) |
| `L_Shrine` | Place an **`AShrinePedestal`** (it carries the `ULineagePlannerComponent`). No level blueprint needed — the Shrine page finds the pedestal itself |
| `L_CombatArena` | Player pawn + combat props. Level Blueprint `BeginPlay` → `ShowPage` `CombatHUD` |

Set **Project Settings → Maps & Modes → Default GameInstance = `TidesGameInstance`**, and
Editor/Game Startup Map = `L_MainMenu`.

## 3. Create the Widget Blueprints

Create these Widget Blueprints and assign them in the `TidesGameInstance` class defaults
(select the class in Project Settings → Maps & Modes, or via a blueprint subclass):

| GameInstance map key | Widget Blueprint | Parent class | Required named widgets (BindWidget) |
|---|---|---|---|
| `MainMenu` | `WBP_MainMenu` | `MainMenuWidget` | `Button_StartGame`, `Button_QuitGame` (optional: `Text_Title`) |
| `Shrine` | `WBP_Shrine` | `ShrinePlannerWidget` | stat buttons `Button_MightPlus`/`Minus`, `Button_AgilityPlus`/`Minus`, `Button_SpiritPlus`/`Minus`, `Button_ResolvePlus`/`Minus`, `Button_ConfirmBuild`, `Button_BackToMenu`; texts `Text_UnspentPoints`, `Text_MightValue`, `Text_AgilityValue`, `Text_SpiritValue`, `Text_ResolveValue`, `Text_PathSummary` (all optional-bound) |
| `CombatHUD` | `WBP_CombatHUD` | `CombatHUDWidget` | optional: `BacklashRisk` (BacklashRiskWidget), `EnemyIntent` (EnemyIntentStatusWidget) |
| `Loading` | `WBP_LoadingScreen` | `LoadingScreenWidget` | optional: `ProgressBar_Loading`, `Text_LoadingTip`, `Text_TargetLevel`, `Image_Backdrop`, anim `Anim_LoadingPulse` |

Also create `WBP_BacklashRisk` (parent `BacklashRiskWidget`: `ProgressBar_BacklashMeter`,
`Text_BacklashPercent`, `Text_CorruptionStatus`) and `WBP_EnemyIntentStatus` (parent
`EnemyIntentStatusWidget`) and embed them inside `WBP_CombatHUD` under those names.

## 4. Play the loop

1. **Main Menu** → Start → the **Shrine** page opens (pages are swapped by `TidesGameInstance::ShowPage`).
2. On the Shrine: allocate STR/AGI/SPI/RES with the +/- buttons, toggle job nodes — the path
   summary flips between Pure (cap 80) and Wanderer's Hybrid (cap 65).
3. **Confirm Build** → `TravelToLevelWithLoading("L_CombatArena")` shows the loading screen;
   it hides automatically on `PostLoadMapWithWorld`.
4. In the arena, the **Combat HUD** page shows the Backlash risk meter and enemy intent panel.

## 6. Action combat input

Set the GameMode's PlayerController class to `TidesActionPlayerController` (or a `BP_` subclass
with the IMC/InputActions assigned), then follow the `IMC_TidesCombat` checklist in
`docs/UI_Blueprints.md` — it also contains the full widget trees for `WBP_CharacterCreator`
and `WBP_ActionCombatHUD`.

For custom pages, add any `PageID → Widget class` entry to `PageWidgetClasses` and call
`ShowPage` from anywhere.

## 5. Master Juan Bungo guide portrait

1. Create `WBP_GuideDialogue` (parent `GuideDialogueWidget`) with widgets `Image_JuanBungoPortrait`,
   `Image_SkullStaffGlowOverlay`, `Border_SubtitleBox`, `RichText_GuideDialogue` (optional anim
   `Anim_StaffPulse`), embed it in `WBP_Shrine` and the tutorial, and assign `GuideDialogueTable`
   to the UE5 DataTable imported from `Data/DT_GuideDialogue.json` (row struct `FGuideDialogueRow`).
2. In the Shrine widget graph, call `BindToLineagePlanner` with the pedestal's planner component.
3. Set **Project Settings → GameUserSettings class = `TidesGameUserSettings`** so the subtitles
   toggle (`bSubtitlesEnabled`) resolves; otherwise the widget defaults to showing subtitles.
4. Runtime flow: equipping a Foreign/Heretical pairing through
   `EvaluateAndNotifyShrineCompatibility` fires `OnGuideDialogueTriggered` (WARNING_FOREIGN_WEAPON,
   violet staff glow, throttled per weapon); `NotifyPureLineageCommitted` fires PRAISE_PURE_LINEAGE
   once 3+ nodes share one lineage and the path is still Pure.
