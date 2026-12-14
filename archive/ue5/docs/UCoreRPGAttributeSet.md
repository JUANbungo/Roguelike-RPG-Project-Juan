# `UCoreRPGAttributeSet` — GAS Design

Target: UE5.3+, `GameplayAbilities`, `GameplayTags`, `GameplayEffects` modules enabled.

## Attributes (`FGameplayAttributeData`)

| Attribute | RepNotify | Notes |
|---|---|---|
| `Strength` (STR) | Yes | Raw value 1–80 (pure path) or 1–65 (hybrid) |
| `Agility` (AGI) | Yes | Evasion derived from scaled value, hard cap 65% |
| `Spirit` (SPI) | Yes | Drives status power, spread radius, curse duration |
| `Resolve` (RES) | Yes | Drives MaxHP, mitigation, counter damage, heat venting |
| `Health` / `MaxHealth` | Yes | `MaxHealth = 80 + Scaled(RES) * 4.0` |
| `Aether` / `MaxAether` | Yes | Resource pool for SEA skills: `MaxAether = 40 + Scaled(SPI) * 2.5` |
| `Heat` / `MaxHeat` | Yes | Occidental weapon heat; vent rate scales with Scaled(RES) |
| `ThresholdPotency` | Yes | Meta-multiplier: 1.0 normal, 1.2 on pure path |

## Diminishing returns (implemented as a Blueprint-callable static)

```cpp
float FCoreRPGMath::ScaleStat(float Stat)
{
    return Stat <= 50.f ? Stat
                        : 50.f + FMath::Pow(Stat - 50.f, 0.78f) * 2.2f;
}
```

All attribute initialization runs raw -> scaled once per level-up via an instant
`GE_AttributeRescale` so modifiers and clamps operate on scaled values.

## Gameplay tags (project settings)

```
Attribute.Primary.STR / AGI / SPI / RES
Path.Pure / Path.Hybrid
Weapon.Type.SEA.Blade.* / .SEA.Fist.* / .SEA.Polearm.* / .SEA.Crossbow.* / .SEA.Flexible.*
Weapon.Type.Occidental.Clockwork.* / .Occidental.Firearm.* / .Occidental.Alchemical.* / .Occidental.Greatsword.*
Affinity.Native / Affinity.RegionalCousin / Affinity.CrossDiscipline / Affinity.ForeignHeretical
Status.Soaked / Status.Shocked / Status.Cursed / Status.Bleed
State.Backlash / State.CorruptedHybrid
```

## `EvaluateWeaponCompatibility` (ability-side)

`UCoreRPGBalanceLibrary::EvaluateWeaponCompatibility(FGameplayTag SkillTag, FGameplayTag WeaponTag)`
returns `EWeaponAffinity { Native, RegionalCousin, CrossDiscipline, ForeignHeretical }` plus an
`FAffinityModifier` struct: `{ DamageMult, ResourceCostMult, ExtraCooldown, bThresholdsEnabled, BacklashChance }`
with values (1.0/0/0/true/0), (0.85/1.15/0/true/0), (0.65/1.30/+1/false/0.05),
(0.50/1.50/+2/false/0.25).

Backlash proc: instant GE dealing 12% MaxHP to self, adds `State.CorruptedHybrid` for 6s, and
replaces the ability's effect with the weapon row's `CorruptedHybridEffect` descriptor.

## Header sketch

```cpp
UCLASS()
class TIDESOFRPAN_API UCoreRPGAttributeSet : public UAttributeSet
{
    GENERATED_BODY()
public:
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Strength, Category = "Core|Primary")
    FGameplayAttributeData Strength;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Agility, Category = "Core|Primary")
    FGameplayAttributeData Agility;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Spirit, Category = "Core|Primary")
    FGameplayAttributeData Spirit;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Resolve, Category = "Core|Primary")
    FGameplayAttributeData Resolve;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Health, Category = "Core|Vitals")
    FGameplayAttributeData Health;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_MaxHealth, Category = "Core|Vitals")
    FGameplayAttributeData MaxHealth;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Aether, Category = "Core|Vitals")
    FGameplayAttributeData Aether;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_MaxAether, Category = "Core|Vitals")
    FGameplayAttributeData MaxAether;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_Heat, Category = "Core|Vitals")
    FGameplayAttributeData Heat;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_MaxHeat, Category = "Core|Vitals")
    FGameplayAttributeData MaxHeat;
    UPROPERTY(BlueprintReadOnly, ReplicatedUsing = OnRep_ThresholdPotency, Category = "Core|Meta")
    FGameplayAttributeData ThresholdPotency;
};
```

Path enforcement: when the first cross-lineage node is purchased, a `GE_GrantHybridSlot` adds
`Path.Hybrid`, clamps all primary attributes to 65, and grants the `SwapActiveWeapon` ability.
Reverting to a single lineage removes the slot and restores the 80 cap; `ThresholdPotency` is
set to 1.2 when every node in the tree belongs to one lineage.
