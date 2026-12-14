# Game Design Document — Core Systems & Balancing

## 1. Asymmetrical Factions

**Nusantara & Mainland Pact (SEA):** Core Resource = Spirit Resonance (Momentum 0–5). High mobility, status stacking (Soaked → Shocked → Cursed → Bleed), heirloom blades, and ancestral totems.

**Occidental Ironclad League (Europe & America):** Core Resource = Steam-Aether Heat (0–100). Heavy armor mitigation, ballistic suppression, and Overdrive bursts (risking Overheat Stun at 100 Heat unless vented).

## 2. Stat Scaling & Diminishing Returns

| Stat | Per Point | Thresholds |
| --- | --- | --- |
| **STR (Might)** | +2.5% Melee/Ballistic Dmg, +1.5% Armor Pen | 25 Stagger, 50 Cleave +1, 80 Ignore 35% Plate |
| **AGI (Agility)** | +1.8% Attack/Reload Speed, +1.2% Evasion (Cap 65%) | 25 Free step after dodge, 50 Double-strike proc, 80 +50% Crit Dmg |
| **SPI (Spirit/Aether)** | +3.0% Elemental/Curse/Alchemical Power | 25 Status +1 turn, 50 Status spread on kill, 80 Bypass resistances |
| **RES (Resolve)** | +25 Max HP, +2.0% Mitigation | 25 Stagger immune, 50 +20% Counter dmg, 80 Survive lethal hit 1/combat |

**Soft Cap Formula:** `S <= 50 -> S`; `S > 50 -> 50 + (S - 50)^0.78 * 2.2`

## 3. Weapon-Skill Mismatch Matrix

| Tier | Damage | Cost | Extra CD | Thresholds | Backlash |
| --- | --- | --- | --- | --- | --- |
| Native Match | 100% | 1.0x | +0 | Active | 0% |
| Regional Cousin | 85% | 1.15x | +0 | Active | 0% |
| Cross-Discipline | 65% | 1.30x | +1 | Disabled | 5% |
| Foreign / Heretical | 50% | 1.50x | +2 | Disabled | 25% + Corrupted Hybrid Effect |

## 4. 20-State 16-Bit 2.5D Animation List (160 Frames)

**Sheet 1 (`SS_Player_Core_80Frames.png`):** Idle, Walk, Run, Dodge, AttackLight, AttackHeavy, SkillCast, HitReact, Death, Victory.

**Sheet 2 (`SS_Player_Skills_80Frames.png`):** WeaponSwap, ParryDeflect, Skill_HanumanLeap, Skill_RapidVolley, Skill_TotemSummon, Skill_SakYantBuff, BacklashMisfire, JumpFallLand, ShrineKneel, UltimateFinisher.
