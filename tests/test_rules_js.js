"use strict";
/* Node test suite for the TIDES rules engine (mirrors tests/test_rules.gd). */
const TIDES = require("../web/rules.js");

let failures = 0;
function check(label, actual, expected, eps) {
  const ok = eps !== undefined
    ? Math.abs(actual - expected) <= eps
    : actual === expected;
  if (!ok) { failures += 1; console.log(`FAIL ${label}: got ${actual}, expected ${expected}`); }
  else console.log(`pass ${label}`);
}

const R = TIDES.Rules;

check("eff 20 no cap", R.effectiveStat(20, false), 20);
check("eff 50 boundary", R.effectiveStat(50, true), 50);
check("eff 65 hybrid cap", R.effectiveStat(70, true), R.effectiveStat(65, true));
check("eff 80 pure formula", R.effectiveStat(80, false), 50 + Math.pow(30, 0.78) * 2.2, 1e-9);
check("eff 80 > eff 65", R.effectiveStat(80, false) > R.effectiveStat(65, false), true);

check("root SEA", R.weaponRoot("Weapon.Type.SEA.Blade.Kris"), "SEA");
check("root Occidental", R.weaponRoot("Weapon.Type.Occidental.Firearm.Revolver"), "Occidental");
check("family", R.weaponFamily("Weapon.Type.SEA.Blade.Keris"), "Weapon.Type.SEA.Blade");

check("affinity native same", R.affinityTier("Weapon.Type.SEA.Blade.Keris", "Weapon.Type.SEA.Blade.Keris"), "Native");
check("affinity regional", R.affinityTier("Weapon.Type.SEA.Blade.Keris", "Weapon.Type.SEA.Blade.Kris"), "RegionalCousin");
check("affinity cross", R.affinityTier("Weapon.Type.SEA.Blade.Keris", "Weapon.Type.SEA.Fist.KardChuek"), "CrossDiscipline");
check("affinity heretical", R.affinityTier("Weapon.Type.SEA.Blade.Keris", "Weapon.Type.Occidental.Firearm.Flintlock"), "ForeignHeretical");

const heretical = R.evaluateWeaponCompatibility("Weapon.Type.SEA.Blade.Keris", "Weapon.Type.Occidental.Clockwork.Hammer");
check("heretical dmg 50%", heretical.damage_multiplier, 0.5);
check("heretical backlash 25%", heretical.backlash_chance, 0.25);
check("heretical corrupted", heretical.corrupted_hybrid, true);
check("heretical extra cd 2", heretical.extra_cooldown, 2);
const cross = R.evaluateWeaponCompatibility("Weapon.Type.SEA.Blade.Keris", "Weapon.Type.SEA.Polearm.Spear");
check("cross dmg 65%", cross.damage_multiplier, 0.65);
check("cross backlash 5%", cross.backlash_chance, 0.05);

R.turnsSinceLastWarning = 99;
check("warn first turn", R.shouldWarnInCombat("A"), true);
R.advanceCombatTurn();
check("warn throttled", R.shouldWarnInCombat("A"), false);
R.advanceCombatTurn(); R.advanceCombatTurn();
check("warn after 3 turns", R.shouldWarnInCombat("A"), true);
check("warn new weapon resets", R.shouldWarnInCombat("B"), true);

const statuses = {};
check("combo first no chain", R.applyStatusWithCombo(statuses, "Shocked"), null);
const chained = R.applyStatusWithCombo(statuses, "Soaked");
check("combo Soaked+Shocked", chained.chained_status, "Shocked");
check("combo bonus 45%", chained.bonus_damage_pct, 0.45);

check("parser AGI alias", R.weaponDamage({ ScalingFormula: "18 + (1.35 * AGI)" }, { Agility: 20 }), 45, 1e-9);
check("parser Scaled STR", R.weaponDamage({ ScalingFormula: "9 + Scaled(STR) * 0.95" }, { Might: 20 }), 28, 1e-9);
check("parser multi-term", R.weaponDamage({ ScalingFormula: "16 + (1.20 * STR) + (0.60 * RES)" }, { Might: 30, Resolve: 10 }), 58, 1e-9);
check("parser unknown words ignored", R.weaponDamage({ ScalingFormula: "95% + (1.30 * AGI) Damage" }, { AGI: 10 }), 108, 1e-9);
check("parser literal AGI key", R.weaponDamage({ ScalingFormula: "18 + (1.35 * AGI)" }, { AGI: 20 }), 45, 1e-9);

TIDES.State.unspentPoints = 5;
check("stat +1", TIDES.State.modifyStat("Might", 1), true);
check("stat blocked no budget", TIDES.State.modifyStat("Agility", 6), false);
check("stat floor blocks", TIDES.State.modifyStat("Might", -50), false);
check("stat floor kept", TIDES.State.stats.Might, 11);

const rows = TIDES.Data;
check("data empty-safe", rows.getRow("weapons", "missing").Name, undefined);

console.log(failures === 0 ? "\nALL TESTS PASS" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
