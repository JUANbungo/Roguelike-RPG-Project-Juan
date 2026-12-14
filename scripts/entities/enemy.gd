class_name TidesEnemy
extends CharacterBody2D
## Data-driven enemy: stats from DT_Enemies.json, telegraphed intent label,
## elemental status stacks with combo-chain resolution via Rules.

signal died(enemy: TidesEnemy)
signal combo_triggered(text: String)

const CHASE_RANGE := 420.0
const ATTACK_RANGE := 44.0
const ATTACK_INTERVAL := 1.2
const INTENT_REFRESH_INTERVAL := 3.0
const STATUS_DECAY_INTERVAL := 5.0

var row: Dictionary = {}
var max_hp := 60.0
var hp := 60.0
var base_damage := 8.0
var move_speed := 120.0
var is_dead := false
var attack_timer := 0.0
var intent_timer := 0.0
var status_decay_timer := 0.0
var predicted_damage := 8

var player: TidesPlayer = null
var statuses: Dictionary = {}


func setup(enemy_row: Dictionary, wave_scale: float) -> void:
	row = enemy_row
	max_hp = 60.0 * wave_scale
	hp = max_hp
	base_damage = 8.0 * wave_scale
	move_speed = randf_range(100.0, 150.0)


func _ready() -> void:
	_refresh_intent()
	intent_timer = INTENT_REFRESH_INTERVAL


func _physics_process(delta: float) -> void:
	if is_dead or player == null or not is_instance_valid(player):
		return

	var to_player := player.global_position - global_position
	var distance := to_player.length()

	if distance < CHASE_RANGE and distance > ATTACK_RANGE:
		velocity = to_player.normalized() * move_speed
		move_and_slide()
	else:
		velocity = Vector2.ZERO

	attack_timer -= delta
	if distance <= ATTACK_RANGE and attack_timer <= 0.0:
		player.take_damage(predicted_damage * 0.5)
		attack_timer = ATTACK_INTERVAL

	intent_timer -= delta
	if intent_timer <= 0.0:
		_refresh_intent()
		intent_timer = INTENT_REFRESH_INTERVAL

	status_decay_timer -= delta
	if status_decay_timer <= 0.0:
		_decay_statuses()
		status_decay_timer = STATUS_DECAY_INTERVAL

	queue_redraw()


func _refresh_intent() -> void:
	predicted_damage = int(base_damage * randf_range(0.7, 1.4))


func take_damage(amount: float, _weapon_row: Dictionary = {}) -> void:
	if is_dead:
		return
	hp -= amount
	if hp <= 0.0:
		is_dead = true
		died.emit(self)
		queue_redraw()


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


func _draw() -> void:
	# Placeholder: violet for spirit-realm SEA creatures, steel-blue for Occidental machines.
	var is_occidental: bool = str(row.get("CountryOrFaction", "")) in ["Europe", "America"]
	var body_color := Color(0.45, 0.55, 0.75) if is_occidental else Color(0.72, 0.16, 0.89)
	draw_circle(Vector2.ZERO, 13.0, body_color)
	draw_circle(Vector2.ZERO, 13.0, Color(0, 0, 0, 0.4), false, 1.5)

	if hp < max_hp:
		draw_rect(Rect2(-16, -24, 32 * clampf(hp / max_hp, 0.0, 1.0), 3), Color(0.9, 0.15, 0.2))

	var combo_ready := Rules.is_combo_ready(statuses, "Lightning")
	var intent_color := Color(1.0, 0.57, 0.1) if combo_ready else Color(0.92, 0.9, 0.85)
	var prefix := ">> " if combo_ready else ""
	draw_string(ThemeDB.fallback_font, Vector2(-30, -34),
		"%s%d" % [prefix, predicted_damage], HORIZONTAL_ALIGNMENT_LEFT, -1, 12, intent_color)

	var status := status_text()
	if status != "":
		draw_string(ThemeDB.fallback_font, Vector2(-30, 30), status,
			HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(0.27, 0.85, 0.98))
