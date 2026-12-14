# Widget Blueprint Layouts & Input Setup

Editor-side specs for the two main HUD blueprints. C++ parent classes referenced here already
exist in `Source/TidesOfIron/`.

## 1. Character Customization HUD — `WBP_CharacterCreator` (parent: `UUserWidget`)

Sits over the live 3D turntable: character starts in woven SEA undergarments (bahag / tapis
censor wrap) with Master Juan Bungo beside the pedestal. Drive it with
`UCharacterAppearanceComponent` setters (`SetHeightSlider`, `SetWeightSlider`,
`SetChestSizeSlider`, `SetHairAndEyes`, `UpdateArmorCensorMask`) and bind the live preview to
`OnAppearanceUpdated`.

```
CanvasPanel_CreatorRoot
├─ Overlay_TopHeader
│  ├─ Text_ScreenTitle                      "FORGE YOUR VESSEL"
│  └─ EditableTextBox_CharacterName         (player name input)
├─ Button_RotateLeft / Button_RotateRight   (turntable orbit)
├─ Button_ZoomToggle                        (full-body vs. face close-up camera)
├─ Border_Left_CustomizationPanel           (anchored left, 32% width)
│  ├─ HorizontalBox_CategoryTabs            Button_Tab_Body / Button_Tab_FaceHair / Button_Tab_Lineage
│  └─ WidgetSwitcher_CreatorTabs
│     ├─ Tab 0 — Body & Proportions
│     │  ├─ HorizontalBox_BodyFrame         Button_Masculine / Button_Feminine
│     │  ├─ Slider_Height                   152–192 cm, live readout (HeightNormalized 0–1)
│     │  ├─ Slider_Weight                   Lean–Heavy (WeightNormalized 0–1)
│     │  ├─ Slider_ChestSize                0–85% safe armor-clearance cap
│     │  ├─ WrapBox_SkinToneSwatches        8 SEA & global tone presets (SkinTint)
│     │  └─ Text_CensorNotice               "Woven abaca wraps remain active until torso/leg armor is equipped."
│     ├─ Tab 1 — Face, Eyes & Hair
│     │  ├─ UniformGridPanel_HairPresets    Hair_01–Hair_16 thumbnails (HairstyleMeshMap keys)
│     │  ├─ UniformGridPanel_EyePresets     Eye_01–Eye_12 thumbnails
│     │  └─ ColorWheel_HairTint / ColorWheel_EyeTint
│     └─ Tab 2 — Starting Origin & Stats
│        └─ Embedded WBP_StatAllocationRow  STR/AGI/SPI/RES + starting SEA lineage selector
└─ Border_Right_GuideAndPreview             (anchored right, 26% width)
   ├─ WBP_GuidePortraitBox                  Master Juan Bungo portrait + tutorial commentary
   ├─ Button_RandomizeAppearance
   └─ Button_ConfirmAndEnterWorld           saves FCharacterAppearanceData, loads Act 1
```

## 2. Action Combat HUD — `WBP_ActionCombatHUD` (parent: `UCombatHUDWidget`)

Real-time WASD + mouse + 1–9 hotbar combat preserving live Weapon Affinity Borders, +CD penalty
badges, Backlash Risk, and Threshold Proc Glows.

```
CanvasPanel_CombatHUDRoot
├─ Image_CenterReticle                      shifts color/shape on enemy in range or Soaked/Cursed combo target
├─ VerticalBox_BottomLeft_Vitals            (anchored bottom-left)
│  ├─ ProgressBar_Health / ProgressBar_ShieldBarrier
│  ├─ ProgressBar_Stamina                   consumed by WASD Dodge/Sprint + RMB Heavy Attack
│  ├─ ProgressBar_FactionResource           Spirit Resonance (SEA) / Steam-Aether Heat (Euro-American)
│  └─ UBacklashRiskWidget (WBP_BacklashRiskGauge)   illuminates on mismatched weapon
├─ VerticalBox_BottomCenter_ActionArsenal   (anchored bottom-center)
│  ├─ HorizontalBox_MouseAttackPrompts      (sits directly above the 1–9 bar)
│  │  ├─ WBP_MouseActionPill_LMB            [LMB] Normal Attack + combo counter 1/3→2/3→3/3
│  │  ├─ WBP_MouseActionPill_RMB            [RMB] Heavy Attack + charge gauge + Stamina/Heat cost
│  │  └─ WBP_MouseActionPill_Swap           [Q] active vs. holstered weapon mini-cards
│  └─ HorizontalBox_Hotbar_1_To_9           9 × UCombatSkillSlotWidget labeled 1–9
│     ├─ Slots 1–6: job & weapon skills     Emerald/Gold/Orange/Violet affinity borders, +CD tags, threshold glow
│     └─ Slots 7–9: consumables             relics, antidotes, shrine talismans
└─ VerticalBox_TopRight_MinimapAndObjectives (anchored top-right)
   ├─ WBP_CircularMinimap                   shrines, enemies, monsoon rain zones
   └─ Text_ActiveQuestObjective
```

## 3. Input Mapping Context — `IMC_TidesCombat` checklist

Set **Project Settings → Maps & Modes → PlayerController class = `TidesActionPlayerController`**
(or a BP subclass `BP_TidesPlayerController` with the assets assigned below).

Create `IMC_TidesCombat` (Input → Input Mapping Context) and assign it, plus each Input Action,
on the controller's defaults:

| Input Action (property) | Type | Mappings |
|---|---|---|
| `IA_MoveWASD` | Axis2D | W → Swizzle (YXZ); S → Swizzle (YXZ) + Negate; D → +X; A → Negate (−X) |
| `IA_LookMouse` | Axis2D | Mouse XY 2D-Axis, Negate Y for standard pitch |
| `IA_NormalAttack_LMB` | Digital Bool | Left Mouse Button → `Ability.Attack.Normal` |
| `IA_HeavyAttack_RMB` | Digital Bool | Right Mouse Button → charge on Started (`Ability.Attack.HeavyCharge`), release on Completed |
| `IA_SwapWeapon_Q` | Digital Bool | Q → `ULineagePlannerComponent::SwapActiveWeapon` |
| `IA_HotbarSlots_1_To_9` | Digital Bool ×9 | Keys One…Nine in order (index 0 = Key 1 … index 8 = Key 9) → `Ability.Hotbar.Slot1`…`Slot9` |

Hotbar tags: slots 1–6 activate job/weapon skills; slots 7–9 map to consumable/relic abilities.
Tag the corresponding GameplayAbilities with `Ability.Hotbar.Slot<n>` so
`TryActivateAbilitiesByTag` finds them.
