# TIDES OF IRON & SPIRIT

A dark-gothic tactical roguelike RPG in Unreal Engine 5 (Gameplay Ability System).
Alternate 19th century: the kingdoms and spirit-realms of Southeast Asia stand against an
industrial-gothic alliance of Europe and Frontier America — clockwork templars, steam-alchemists,
and frontier gunslingers against mandirigma, pendekar, nak muay, crossbowmen, and bokator warriors.

## Repository layout

| Path | Contents |
|---|---|
| `docs/CoreRules.md` | Attributes, diminishing returns, path rules, weapon affinity, elemental combo chain |
| `docs/UCoreRPGAttributeSet.md` | GAS attribute set design: attribute list, tags, formulas, C++ header sketch |
| `docs/GettingStarted.md` | How to run it: maps, widget blueprints, page navigation, loading screen |
| `Data/DT_JobLineages.json` | Job1 / Job2 / Job3 / EnhanceUpgrade rows for all 8 lineages |
| `Data/DT_JobSkills.json` | Combat skills per job tier (starting Job1 skill pack) |
| `Data/DT_Weapons.json` | SEA and Occidental weapons with affinity tags and penalties |
| `Data/DT_Artifacts.json` | Relics keyed to the four attributes and the combo chain |
| `Data/DT_Enemies.json` | Spirit-realm and industrial-gothic enemies, mini-bosses, boss, and the guide NPC Master Juan Bungo |
| `Data/DT_TutorialDialogue.json` | Master Juan Bungo tutorial lines and Shrine warnings (TriggerID / DialogueText / SkullStaffReaction) |
| `Source/` | UE5 module `TidesOfIron`: `ULineagePlannerComponent`, `UCoreRPGAttributeSet`, `UCharacterAppearanceComponent`, combat UI widgets, page navigation + loading screen |

## DataTable JSON schema

All JSON rows are formatted for UE5 `FTableRowBase` DataTable import. Every entry carries a
unique `"Name"` key and the full column set: `DisplayName`, `CountryOrFaction`, `Category`,
`NativeWeaponTag`, `PrimaryStat`, `ScalingFormula`, `StatThresholdReq`, `ThresholdBonusEffect`,
`CorruptedHybridEffect`, `DrawbackOrCost`, `LoreFlavor`.

## Design pillars

1. **Four attributes, hard choices** — STR, AGI, SPI, RES with diminishing returns above 50.
2. **Any weapon, any skill** — freedom is real, but affinity penalties and Backlash make
   foreign pairings a gamble, never a free lunch.
3. **Pure path vs. hybrid path** — one lineage means an 80 stat cap and +20% threshold potency;
   crossing lineages buys a second holstered weapon slot at a 65 stat cap.
4. **Terrain + status = kill chain** — Soaked -> Shocked -> Cursed -> Bleed.

## Status

v0.1 design package. Implementation targets UE5.3+ with the Gameplay Ability System plugin.
