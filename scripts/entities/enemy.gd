class_name TidesEnemy
extends CharacterBody2D
## Data-driven enemy: stats from DT_Enemies.json, telegraphed strike AI with
## Armor Break gauge, Soaked + Lightning combo detonation, and status stacks.
## Behavior ported from the archived UE5 TidesEnemyCharacter/TidesEnemyAIController.

signal died(enemy: TidesEnemy)
signal combo_triggered(text: String)
signal combo_detonated(enemy: TidesEnemy, bonus_damage: float)

enum AIState { IDLE, CHASE, WINDUP, COOLDOWN }

const AGGRO_RANGE := 460.0
const ATTACK_RANGE := 48.0
const TELEGRAPH_WINDUP := 1.15
const POST_ATTACK_COOLDOWN := 1.4
const HEAVY_CHANCE := 0.35
const HEAVY_DAMAGE_MULT := 2.0

const ARMOR_ABSORB_PCT := 0.45
const ARMOR_MITIGATION := 0.45
const COMBO_BONUS := 1.45

const STATUS_DECAY_INTERVAL := 5.0

var row: Dictionary = {}
var max_hp := 60.0
var hp := 60.0
var max_armor := 24.0
var current_armor := 24.0
var base_damage := 8.0
var move_speed := 120.0
var is_dead := false

var ai_state := AIState.CHASE
var windup_timer := 0.0
var cooldown_timer := 0.0
var next_strike_is_heavy := false
var predicted_damage := 8
var status_decay_timer := STATUS_DECAY_INTERVAL

var player: TidesPlayer = null
var statuses: Dictionary = {}


func setup(enemy_row: Dictionary, wave_scale: float) -> void:
	row = enemy_row
	max_hp = 60.0 * wave_scale
	hp = max_hp
	max_armor = 24.0 * wave_scale
	current_armor = max_armor
	base_damage = 8.0 * wave_scale
	move_speed = randf_range(100.0, 150.0)


func _ready() -> void:
	ai_state = AIState.CHASE


func _physics_process(delta: float) -> void:
	if is_dead or player == null or not is_instance_valid(player):
		return

	match ai_state:
		AIState.WINDUP:
			velocity = Vector2.ZERO
			windup_timer -= delta
			if windup_timer <= 0.0:
				_execute_strike()
		AIState.COOLDOWN:
			velocity = Vector2.ZERO
			cooldown_timer -= delta
			if cooldown_timer <= 0.0:
				ai_state = AIState.CHASE
		AIState.CHASE:
			_chase_or_engage()

	status_decay_timer -= delta
	if status_decay_timer <= 0.0:
		_decay_statuses()
		status_decay_timer = STATUS_DECAY_INTERVAL

	queue_redraw()


func _chase_or_engage() -> void:
	var to_player := player.global_position - global_position
	var distance := to_player.length()

	if distance > AGGRO_RANGE:
		velocity = Vector2.ZERO
		return

	if distance > ATTACK_RANGE:
		velocity = to_player.normalized() * move_speed
		move_and_slide()
	else:
		velocity = Vector2.ZERO
		_begin_windup()


func _begin_windup() -> void:
	ai_state = AIState.WINDUP
	next_strike_is_heavy = randf() < HEAVY_CHANCE
	windup_timer = TELEGRAPH_WINDUP
	predicted_damage = int(base_damage * (HEAVY_DAMAGE_MULT if next_strike_is_heavy else 1.0)
		* randf_range(0.8, 1.2))


func _execute_strike() -> void:
	var strike_damage := float(predicted_damage)
	if player != null and is_instance_valid(player):
		player.take_damage(strike_damage)
	ai_state = AIState.COOLDOWN
	cooldown_timer = POST_ATTACK_COOLDOWN
	predicted_damage = int(base_damage)


func take_damage(amount: float, element: String = "Physical") -> float:
	if is_dead or amount <= 0.0:
		return 0.0

	# Soaked + Lightning elemental combo: bonus damage, Soaked consumed
	if element == "Lightning" and statuses.has("Soaked"):
		var pre_combo := amount
		amount *= COMBO_BONUS
		statuses.erase("Soaked")
		combo_detonated.emit(self, amount - pre_combo)
		combo_triggered.emit("SOAKED SHOCK! +%d%%" % int((COMBO_BONUS - 1.0) * 100.0))

	# Armor Break gauge absorption
	if current_armor > 0.0:
		var armor_damage := minf(current_armor, amount * ARMOR_ABSORB_PCT)
		current_armor = maxf(0.0, current_armor - armor_damage)
		amount = maxf(1.0, amount - armor_damage * ARMOR_MITIGATION)

	hp = maxf(0.0, hp - amount)
	if hp <= 0.0:
		is_dead = true
		died.emit(self)

	queue_redraw()
	return amount


func apply_status(status: String, stacks: int = 1) -> void:
	var result := Rules.apply_status_with_combo(statuses, status, stacks)
	if not result.is_empty():
		combo_triggered.emit("%s! +%d%%" % [
			result["chained_status"], int(result["bonus_damage_pct"] * 100.0)])


func _decay_statuses() -> void:
	var expired: Array = []
	for key in statuses:
		statuses[key] = int(statuses[key]) - 1
		if int(statuses[key]) <= 0:
			expired.append(key)
	for key in expired:
		statuses.erase(key)


func status_text() -> String:
	if statuses.is_empty():
		return ""
	var parts: Array = []
	for key in statuses:
		parts.append("%sx%d" % [key, statuses[key]])
	return " ".join(parts)


func is_combo_ready() -> bool:
	return statuses.has("Soaked")


func _draw() -> void:
	# Placeholder: violet for spirit-realm SEA creatures, steel-blue for Occidental machines.
	var is_occidental: bool = str(row.get("CountryOrFaction", "")) in ["Europe", "America"]
	var body_color := Color(0.45, 0.55, 0.75) if is_occidental else Color(0.72, 0.16, 0.89)
	if ai_state == AIState.WINDUP:
		body_color = body_color.lightened(0.25)
	draw_circle(Vector2.ZERO, 13.0, body_color)
	draw_circle(Vector2.ZERO, 13.0, Color(0, 0, 0, 0.4), false, 1.5)

	if current_armor > 0.0:
		draw_rect(Rect2(-16, -29, 32 * (current_armor / max_armor), 3), Color(0.35, 0.62, 0.95))
	if hp < max_hp:
		draw_rect(Rect2(-16, -24, 32 * clampf(hp / max_hp, 0.0, 1.0), 3), Color(0.9, 0.15, 0.2))

	var combo_ready := is_combo_ready()
	var intent_color := Color(1.0, 0.57, 0.1) if combo_ready else Color(0.92, 0.9, 0.85)
	var prefix := ">> " if ai_state == AIState.WINDUP else ""
	draw_string(ThemeDB.fallback_font, Vector2(-30, -34),
		"%s%d" % [prefix, predicted_damage], HORIZONTAL_ALIGNMENT_LEFT, -1, 12, intent_color)

	var status := status_text()
	if status != "":
		draw_string(ThemeDB.fallback_font, Vector2(-30, 30), status,
			HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(0.27, 0.85, 0.98))
