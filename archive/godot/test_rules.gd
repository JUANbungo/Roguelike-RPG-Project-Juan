extends SceneTree
## Headless rules-engine test: run with
##   godot --headless --script res://tests/test_rules.gd
## Autoloads are NOT available in --script mode, so rules.gd is loaded directly.

const RULES := preload("res://scripts/autoload/rules.gd")

var failures := 0
var checks := 0


func _init() -> void:
	var rules = RULES.new()

	_check(rules.effective_stat(50, false) == 50.0, "50 raw stays 50")
	_check(rules.effective_stat(80, false) > 50.0, "80 raw exceeds 50 effective")
	_check(rules.effective_stat(80, false) < 80.0, "diminishing returns pull 80 under 80")
	_check(rules.effective_stat(80, true) == 65.0, "hybrid cap clamps to 65")
	_check(absf(rules.effective_stat(70, false) - (50.0 + pow(20.0, 0.78) * 2.2)) < 0.01,
		"formula matches GDD")

	_check(rules.affinity_tier(
		"Weapon.Type.SEA.Blade.Kris", "Weapon.Type.SEA.Blade.Kris") == "Native",
		"exact tag match is Native")
	_check(rules.affinity_tier(
		"Weapon.Type.SEA.Blade.Kris", "Weapon.Type.SEA.Blade.Kampilan") == "RegionalCousin",
		"same family is RegionalCousin")
	_check(rules.affinity_tier(
		"Weapon.Type.SEA.Blade.Kris", "Weapon.Type.SEA.Fist.KardChuek") == "CrossDiscipline",
		"same root other family is CrossDiscipline")
	_check(rules.affinity_tier(
		"Weapon.Type.SEA.Blade.Kris",
		"Weapon.Type.Occidental.Firearm.Revolver") == "ForeignHeretical",
		"SEA skill on Occidental weapon is ForeignHeretical")
	_check(rules.affinity_tier(
		"Weapon.Type.Occidental.Clockwork.Hammer", "Weapon.Type.SEA.Blade.Keris") == "ForeignHeretical",
		"Occidental skill on SEA weapon is ForeignHeretical")

	var fh := rules.evaluate_weapon_compatibility(
		"Weapon.Type.SEA.Blade.Kris", "Weapon.Type.Occidental.Firearm.Revolver")
	_check(fh["damage_multiplier"] == 0.5, "heretical deals 50%")
	_check(fh["backlash_chance"] == 0.25, "heretical has 25% backlash")
	_check(fh["corrupted_hybrid"] == true, "heretical triggers corrupted hybrid")
	_check(fh["extra_cooldown"] == 2, "heretical adds +2 CD")

	var statuses := {}
	var combo := rules.apply_status_with_combo(statuses, "Soaked")
	_check(combo.is_empty(), "Soaked alone does not chain")
	combo = rules.apply_status_with_combo(statuses, "Shocked")
	_check(combo.get("chained_status", "") == "Shocked" and combo["bonus_damage_pct"] == 0.45,
		"Soaked -> Shocked chains at +45%")
	combo = rules.apply_status_with_combo(statuses, "Cursed")
	_check(combo.get("chained_status", "") == "Cursed", "Shocked -> Cursed chains")

	_check(rules.is_combo_ready({"Soaked": 2}, "Lightning"), "Lightning is combo-ready on Soaked")
	_check(not rules.is_combo_ready({}, "Lightning"), "no statuses, no combo")

	rules.reset_combat_dialogue_cooldown()
	_check(rules.turns_since_last_warning >= 3, "reset makes warning immediately available")
	_check(rules.should_warn_in_combat("W_A"), "first foreign warning fires")
	_check(not rules.should_warn_in_combat("W_A"), "same weapon within cooldown is throttled")
	rules.advance_combat_turn()
	rules.advance_combat_turn()
	rules.advance_combat_turn()
	_check(rules.should_warn_in_combat("W_A"), "warning refires after 3 turns")

	var damage := rules.weapon_damage({"ScalingFormula": "9 + Scaled(STR) * 0.95"}, {"STR": 20.0})
	_check(absf(damage - 28.0) < 0.01, "formula parser: 9 + 0.95*20 = 28")

	print("==================================")
	print("Checks: %d, Failures: %d" % [checks, failures])
	print("RESULT: %s" % ("PASS" if failures == 0 else "FAIL"))
	quit(0 if failures == 0 else 1)


func _check(condition: bool, message: String) -> void:
	checks += 1
	if condition:
		print("  ok: %s" % message)
	else:
		failures += 1
		print("FAIL: %s" % message)
