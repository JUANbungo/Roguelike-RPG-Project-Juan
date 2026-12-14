# Core Rules — TIDES OF IRON & SPIRIT

## 1. Four Core Attributes (GAS `UCoreRPGAttributeSet`)

| Attribute | Name | Governs |
|---|---|---|
| `STR` | Might | Melee/ballistic damage, armor penetration, stagger |
| `AGI` | Agility | Attack/reload speed, evasion (hard cap 65%), crit damage |
| `SPI` | Spirit/Aether | Elemental/curse/alchemical power, status spread radius & duration |
| `RES` | Resolve | Max HP, mitigation, counter-attack damage, heat venting |

### Diminishing returns

Stats above 50 scale via:

```
Scaled(S) = S <= 50 ? S : 50 + (S - 50)^0.78 * 2.2
```

Examples: S=60 -> ~67.6, S=80 -> ~96.7, S=65 (hybrid cap) -> ~75.1.
All derived stats read the scaled value, never the raw stat.

## 2. Job Lineages & Custom Paths

All playable classes and advancements are rooted in authentic Southeast Asian martial
traditions, with Occidental counterpart lineages for the industrial-gothic alliance:

- **Philippines** — Mandirigma of the Pintados (batuk tattoo warriors)
- **Indonesia** — Silat Pendekar (inner-wind breath cultivators)
- **Malaysia** — Dalang of the Wayang (shadow-play puppeteer curse-weavers)
- **Thailand** — Nak Muay Boran / Sak Yant (rope-fist monks, yantra-scarred)
- **Vietnam** — Cổ Loa Crossbowman (Kim Quy bronze-bolt marksmen)
- **Cambodia** — Bokator (stone-gate grapplers of Angkor)
- **Europe** — Clockwork Templar / Steam-Alchemist orders
- **America** — Frontier Gunslinger (iron-sight preachers, ghost-loaded legends)

### Pure Path vs. Custom Hybrid Path

| Path | Stat cap | Threshold potency | Extra slot |
|---|---|---|---|
| **Pure** (all nodes in one lineage) | **80** | **+20%** ThresholdBonusEffect | — |
| **Custom Hybrid** (nodes across lineages) | **65** | normal | **2nd Holstered Weapon Slot** (`SwapActiveWeapon`) |

The hybrid slot is granted by the first cross-lineage node and is never removable without a
ritual of reversion (roguelike meta-currency sink).

## 3. Any-Weapon Freedom with Affinity Penalties (`EvaluateWeaponCompatibility`)

Any weapon may be equipped on any skill. Compatibility is evaluated by comparing the skill's
lineage tag against the weapon's `NativeWeaponTag` (`FGameplayTag`):

| Verdict | Condition | Damage | Resource cost | Cooldown | Stat Thresholds | Backlash |
|---|---|---|---|---|---|---|
| **Native Match** | same lineage tag | 100% | normal | normal | enabled | none |
| **Regional Cousin** | SEA↔SEA or Occidental↔Occidental, different discipline | 85% | +15% | +0 | enabled | none |
| **Cross-Discipline** | different region family, related school | 65% | +30% | +1 | disabled | 5% chance |
| **Foreign / Heretical** | SEA skill on Occidental weapon or vice versa | 50% | +50% | +2 | disabled | **25% chance** |

**Backlash:** 12% of Max HP self-damage and triggers an unstable **Corrupted Hybrid Effect**
(see `CorruptedHybridEffect` column of the weapon's row — a wild, doubled-edged version of the
native effect).

## 4. Elemental Combo Chain

SEA combat rewards chaining terrain and status tags:

```
Soaked -> Shocked (Lightning) -> Cursed -> Bleed
```

- `Soaked` (water terrain / alchemical flasks) enables instant `Shocked` on lightning hits.
- `Shocked` targets take +35% curse application -> `Cursed`.
- `Cursed` targets that take bleed-class damage rupture into `Bleed` with 2x tick rate.
- Occidental weapons can start the chain but spread it at SPI * 0.5 effectiveness — this is the
  intended bridge that makes hybrid play viable despite penalties.
