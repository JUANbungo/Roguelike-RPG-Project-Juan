class_name TidesPlayer
extends CharacterBody2D
## Code-built player avatar for the combat arena. WASD 8-directional movement,
## LMB normal attack, RMB charged heavy, [Q] weapon swap handled by the arena.

signal hp_changed(current: float, maximum: float)
signal backlash_taken(damage: float)

const SPEED := 260.0
const ATTACK_RANGE := 78.0
const ATTACK_ARC_DEG := 80.0
const NORMAL_COOLDOWN := 0.45
const HEAVY_COOLDOWN := 1.30
const HEAVY_DAMAGE_MULT := 2.2

var max_hp := 100.0
var hp := 100.0
var facing := Vector2.RIGHT
var normal_cooldown_left := 0.0
var heavy_cooldown_left := 0.0
var body_color := Color(0.15, 0.85, 0.61)

var enemies: Array = []


func _init() -> void:
	max_hp = GameState.max_player_hp
	hp = GameState.player_hp


func _physics_process(delta: float) -> void:
	var input_vec := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	velocity = input_vec * SPEED
	move_and_slide()

	if input_vec.length_squared() > 0.01:
		facing = input_vec.normalized()

	normal_cooldown_left = maxf(0.0, normal_cooldown_left - delta)
	heavy_cooldown_left = maxf(0.0, heavy_cooldown_left - delta)

	if Input.is_action_just_pressed("attack_normal") and normal_cooldown_left <= 0.0:
		perform_attack(false)
		normal_cooldown_left = NORMAL_COOLDOWN
	elif Input.is_action_just_pressed("attack_heavy") and heavy_cooldown_left <= 0.0:
		perform_attack(true)
		heavy_cooldown_left = HEAVY_COOLDOWN

	queue_redraw()


func perform_attack(is_heavy: bool) -> void:
	var weapon_row := GameState.primary_weapon_row()
	var penalty := Rules.evaluate_weapon_compatibility(
		GameState.reference_skill_tag, GameState.weapon_tag(weapon_row))

	var stats := GameState.effective_stats()
	var raw := Rules.weapon_damage(weapon_row, stats)
	var damage := raw * penalty["damage_multiplier"]
	if is_heavy:
		damage *= HEAVY_DAMAGE_MULT

	var mouse_dir := (get_global_mouse_position() - global_position).normalized()
	if mouse_dir.length_squared() > 0.01:
		facing = mouse_dir

	for enemy in enemies:
		if not is_instance_valid(enemy) or enemy.is_dead:
			continue
		var to_enemy: Vector2 = enemy.global_position - global_position
		if to_enemy.length() > ATTACK_RANGE:
			continue
		if absf(rad_to_deg(facing.angle_to(to_enemy.normalized()))) > ATTACK_ARC_DEG * 0.5:
			continue
		enemy.take_damage(damage, _weapon_element(weapon_row))

	if penalty["backlash_chance"] > 0.0:
		var backlash := Rules.roll_backlash(penalty, max_hp)
		if not backlash.is_empty():
			take_damage(backlash["self_damage"])
			backlash_taken.emit(backlash["self_damage"])


func take_damage(amount: float) -> void:
	hp = maxf(0.0, hp - amount)
	GameState.player_hp = hp
	hp_changed.emit(hp, max_hp)
	queue_redraw()


func heal(amount: float) -> void:
	hp = minf(max_hp, hp + amount)
	GameState.player_hp = hp
	hp_changed.emit(hp, max_hp)


func is_defeated() -> bool:
	return hp <= 0.0


func _weapon_element(weapon_row: Dictionary) -> String:
	var text := (str(weapon_row.get("DisplayName", "")) + " "
		+ str(weapon_row.get("NativeWeaponTag", ""))).to_lower()
	if text.contains("lightning") or text.contains("thunder") \
			or text.contains("aether") or text.contains("kidlat"):
		return "Lightning"
	if text.contains("curse") or text.contains("anito") \
			or text.contains("spirit") or text.contains("keris") or text.contains("kris"):
		return "Curse"
	if text.contains("flame") or text.contains("scorch") \
			or text.contains("burn") or text.contains("sulfur"):
		return "Scorch"
	return "Physical"


func _draw() -> void:
	# Placeholder vessel: jade body + steel facing wedge; real 16-bit flipbooks land later.
	draw_circle(Vector2.ZERO, 16.0, body_color)
	draw_circle(Vector2.ZERO, 16.0, Color(0, 0, 0, 0.35), false, 1.5)
	draw_line(Vector2.ZERO, facing * 26.0, Color(0.85, 0.87, 0.9, 0.9), 3.0)
	if hp < max_hp:
		draw_rect(Rect2(-18, -26, 36 * clampf(hp / max_hp, 0.0, 1.0), 4), Color(0.9, 0.15, 0.2))
