extends Node
## Core balancing rules engine — single source of truth for combat math.
## Ported from the UE5 ULineagePlannerComponent and the GDD:
##   - Diminishing returns: S <= 50 -> S; S > 50 -> 50 + (S-50)^0.78 * 2.2
##   - Affinity matrix: Native 100%, RegionalCousin 85%, CrossDiscipline 65%, ForeignHeretical 50%
##   - Backlash: 25% ForeignHeretical (12% MaxHP self-damage + Corrupted Hybrid), 5% CrossDiscipline
##   - Caps: Pure lineage 80 (+20% threshold potency), Hybrid 65
##   - Combo chain: Soaked -> Shocked -> Cursed -> Bleed/Scorched

const WARNING_COOLDOWN_TURNS := 3
const BACKLASH_SELF_DAMAGE_PCT := 0.12

const AFFINITY := {
	"Native": {
		"damage_multiplier": 1.0, "cost_multiplier": 1.0, "extra_cooldown": 0,
		"thresholds_disabled": false, "backlash_chance": 0.0, "corrupted_hybrid": false,
	},
	"RegionalCousin": {
		"damage_multiplier": 0.85, "cost_multiplier": 1.15, "extra_cooldown": 0,
		"thresholds_disabled": false, "backlash_chance": 0.0, "corrupted_hybrid": false,
	},
	"CrossDiscipline": {
		"damage_multiplier": 0.65, "cost_multiplier": 1.30, "extra_cooldown": 1,
		"thresholds_disabled": true, "backlash_chance": 0.05, "corrupted_hybrid": false,
	},
	"ForeignHeretical": {
		"damage_multiplier": 0.50, "cost_multiplier": 1.50, "extra_cooldown": 2,
		"thresholds_disabled": true, "backlash_chance": 0.25, "corrupted_hybrid": true,
	},
}

const COMBO_CHAIN := {
	"Soaked": "Shocked",
	"Shocked": "Cursed",
	"Cursed": "Bleed",
}

const COMBO_BONUS_PCT := {
	"Shocked": 0.45,
	"Cursed": 0.30,
	"Bleed": 0.15,
}

var turns_since_last_warning: int = 99
var warned_foreign_weapon: String = ""


## Soft-capped stat with Pure (80) vs Hybrid (65) path caps.
func effective_stat(raw_stat: int, is_hybrid_path: bool) -> float:
	var hard_cap := 65 if is_hybrid_path else 80
	var clamped := float(clampi(raw_stat, 0, hard_cap))
	if clamped <= 50.0:
		return clamped
	return 50.0 + pow(clamped - 50.0, 0.78) * 2.2


## Extracts the faction root from a weapon tag: "Weapon.Type.SEA.Blade.Kris" -> "SEA".
func weapon_root(weapon_tag: String) -> String:
	var parts := weapon_tag.split(".", false)
	return parts[2] if parts.size() > 2 else ""


## First 4 dot-segments ("Weapon.Type.SEA.Blade") — the weapon family.
func weapon_family(weapon_tag: String) -> String:
	var parts := weapon_tag.split(".", false)
	return ".".join(parts.slice(0, mini(4, parts.size())))


## Affinity tier between a skill's native weapon tag and the equipped weapon tag.
func affinity_tier(native_skill_tag: String, equipped_weapon_tag: String) -> String:
	if native_skill_tag.is_empty() or equipped_weapon_tag.is_empty():
		return "Native"
	if native_skill_tag == equipped_weapon_tag:
		return "Native"
	var skill_root := weapon_root(native_skill_tag)
	var weapon_root_name := weapon_root(equipped_weapon_tag)
	if skill_root != weapon_root_name:
		return "ForeignHeretical"
	if weapon_family(native_skill_tag) == weapon_family(equipped_weapon_tag):
		return "RegionalCousin"
	return "CrossDiscipline"


func affinity_data(tier: String) -> Dictionary:
	return AFFINITY.get(tier, AFFINITY["Native"])


func evaluate_weapon_compatibility(
		native_skill_tag: String, equipped_weapon_tag: String) -> Dictionary:
	var tier := affinity_tier(native_skill_tag, equipped_weapon_tag)
	var data: Dictionary = affinity_data(tier).duplicate()
	data["tier"] = tier
	return data


## Rolls backlash on a skill cast. Returns {} when nothing happened, otherwise
## {"self_damage": float, "corrupted": bool}.
func roll_backlash(penalty: Dictionary, max_player_hp: float) -> Dictionary:
	var chance: float = penalty.get("backlash_chance", 0.0)
	if chance <= 0.0 or randf() > chance:
		return {}
	return {
		"self_damage": maxf(1.0, max_player_hp * BACKLASH_SELF_DAMAGE_PCT),
		"corrupted": penalty.get("corrupted_hybrid", false),
	}


## Applies a status to the enemy stack map and resolves the combo chain.
## Returns {"chained_status": String, "bonus_damage_pct": float} or {}.
func apply_status_with_combo(statuses: Dictionary, status: String, stacks: int = 1) -> Dictionary:
	statuses[status] = int(statuses.get(status, 0)) + stacks
	if COMBO_CHAIN.has(status) and statuses.has(COMBO_CHAIN[status]):
		var chained: String = COMBO_CHAIN[status]
		return {"chained_status": chained, "bonus_damage_pct": COMBO_BONUS_PCT.get(chained, 0.0)}
	return {}


## True when the player element can chain off the enemy's current statuses.
func is_combo_ready(statuses: Dictionary, player_element: String) -> bool:
	if statuses.is_empty() or player_element.is_empty():
		return false
	if player_element == "Lightning" and statuses.has("Soaked"):
		return true
	return statuses.has("Soaked") and player_element == "Water" \
		or statuses.has("Soaked") and player_element == "Lightning"


## Juan Bungo dialogue throttle — call once per player turn (Rules.advance_combat_turn()).
## Returns true when WARNING_FOREIGN_WEAPON may broadcast this turn.
func should_warn_in_combat(equipped_weapon_tag: String) -> bool:
	if turns_since_last_warning >= WARNING_COOLDOWN_TURNS \
			or warned_foreign_weapon != equipped_weapon_tag:
		turns_since_last_warning = 0
		warned_foreign_weapon = equipped_weapon_tag
		return true
	return false


func advance_combat_turn() -> void:
	turns_since_last_warning += 1


func reset_combat_dialogue_cooldown() -> void:
	turns_since_last_warning = WARNING_COOLDOWN_TURNS
	warned_foreign_weapon = ""


## Weapon damage from a row: parses "18 + (1.35 * AGI)" style formulas.
## `stats` maps AGI/Might etc. to effective stat values.
func weapon_damage(row: Dictionary, stats: Dictionary) -> float:
	var formula := str(row.get("ScalingFormula", "0"))
	var base := _parse_formula(formula, stats)
	return maxf(0.0, base)


func _parse_formula(formula: String, stats: Dictionary) -> float:
	## Token-based product-sum evaluator for ScalingFormula rows such as:
	##   "9 + Scaled(STR) * 0.95", "18 + (1.35 * AGI)", "16 + (1.20 * STR) + (0.60 * RES)"
	## Unknown words (Damage, HP, Wave...) are ignored; known stat keys multiply in.
	var text := formula.replace("Scaled", "").replace("(", " ").replace(")", " ")
	var total := 0.0
	var term_value := 1.0
	var token_regex := RegEx.new()
	token_regex.compile("[0-9]*\\.?[0-9]+|[A-Za-z]+|\\*|\\+")
	for match: RegExMatch in token_regex.search_all(text):
		var token := match.get_string()
		if token == "+":
			total += term_value
			term_value = 1.0
		elif token == "*":
			pass
		elif token[0] >= "0" and token[0] <= "9":
			term_value *= token.to_float()
		elif stats.has(token):
			term_value *= float(stats[token])
	total += term_value
	return total
