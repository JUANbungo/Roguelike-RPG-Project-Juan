extends Node2D
## Combat arena: room-by-room roguelike loop over DT_RoguelikeRooms.json.
## WASD move, LMB/RMB attack, Q swap, 1-9 skill hotbar, enemy intents, combo
## chain, backlash rolls, and the Master Juan Bungo warning throttle.

const ROOM_CLEAR_BONUS_HP := 10.0

var player: TidesPlayer
var enemies: Array = []
var hud: CanvasLayer
var hp_bar: ProgressBar
var weapon_label: Label
var room_label: Label
var wave_label: Label
var combo_label: Label
var hotbar_buttons: Array = []
var hotbar_cooldowns: Array = []
var next_room_button: Button

var current_room: Dictionary = {}
var current_wave := 0
var wave_rows: Array = []


func _ready() -> void:
	GameState.is_in_combat = true

	var bg := ColorRect.new()
	bg.size = Vector2(1280, 720)
	bg.color = Color(0.09, 0.10, 0.13)
	add_child(bg)

	player = TidesPlayer.new()
	player.position = Vector2(200, 360)
	add_child(player)
	player.hp_changed.connect(_on_player_hp_changed)
	player.backlash_taken.connect(_on_backlash_taken)
	player.enemies = enemies

	_build_hud()
	_load_next_room()


func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)

	room_label = _hud_label(Vector2(20, 14), 18, Color(0.15, 0.85, 0.61))
	wave_label = _hud_label(Vector2(20, 40), 13, Color(0.92, 0.9, 0.85))

	hp_bar = ProgressBar.new()
	hp_bar.position = Vector2(20, 64)
	hp_bar.size = Vector2(260, 22)
	hp_bar.max_value = GameState.max_player_hp
	hp_bar.value = GameState.player_hp
	hp_bar.show_percentage = false
	hud.add_child(hp_bar)

	weapon_label = _hud_label(Vector2(20, 92), 13, Color(0.91, 0.57, 0.17))
	weapon_label.text = _weapon_hud_text()

	combo_label = _hud_label(Vector2(420, 64), 16, Color(0.27, 0.85, 0.98))

	var swap_hint := _hud_label(Vector2(1080, 660), 12, Color(0.6, 0.62, 0.68))
	swap_hint.text = "[Q] swap"

	for slot in range(9):
		var button := Button.new()
		button.position = Vector2(340 + slot * 52, 650)
		button.size = Vector2(46, 46)
		button.text = str(slot + 1)
		button.pressed.connect(_on_hotbar_pressed.bind(slot))
		hud.add_child(button)
		hotbar_buttons.append(button)
		hotbar_cooldowns.append(0.0)

	next_room_button = Button.new()
	next_room_button.text = "ENTER NEXT ROOM"
	next_room_button.position = Vector2(540, 320)
	next_room_button.size = Vector2(220, 52)
	next_room_button.visible = false
	next_room_button.pressed.connect(_load_next_room)
	hud.add_child(next_room_button)


func _hud_label(pos: Vector2, font_size: int, color: Color) -> Label:
	var label := Label.new()
	label.position = pos
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", color)
	hud.add_child(label)
	return label


func _weapon_hud_text() -> String:
	var primary := GameState.primary_weapon_row()
	var text := "Weapon: %s" % primary.get("DisplayName", "None")
	if GameState.holstered_weapon_id != "":
		var holstered := GameState.holstered_weapon_row()
		text += "   |   Holstered: %s" % holstered.get("DisplayName", "None")
	return text


func _load_next_room() -> void:
	var room_keys: Array = DataTables.get_table("roguelike_rooms").keys()
	if GameState.current_room_depth >= room_keys.size():
		_run_complete(true)
		return

	var room_id := str(room_keys[GameState.current_room_depth])
	current_room = DataTables.get_row("roguelike_rooms", room_id)
	GameState.current_room_depth += 1

	room_label.text = "Act %d  —  %s" % [
		GameState.current_act, current_room.get("DisplayName", room_id)]
	var hazard := str(current_room.get("HazardEffect", ""))
	wave_label.text = str(current_room.get("EnemyWave", "")) if hazard == "" \
		else "%s   |   %s" % [current_room.get("EnemyWave", ""), hazard]

	next_room_button.visible = false
	current_wave = 0
	wave_rows = _parse_waves(str(current_room.get("EnemyWave", "")))
	_spawn_next_wave()


func _parse_waves(wave_text: String) -> Array:
	var waves: Array = []
	var regex := RegEx.new()
	regex.compile(r"(\d+)x\s+([A-Za-z][A-Za-z\- ]*?)(?=\s*\+|\s*$|\.)")
	for match: RegExMatch in regex.search_all(wave_text):
		var count := int(match.get_string(1))
		var display_name := match.get_string(2).strip_edges()
		for i in range(count):
			waves.append(display_name)
	return waves


func _spawn_next_wave() -> void:
	var enemies_per_wave := 2
	var spawn_index := 0
	while spawn_index < enemies_per_wave and not wave_rows.is_empty():
		var display_name: String = wave_rows.pop_front()
		var enemy_row := _find_enemy_row(display_name)
		if enemy_row.is_empty():
			continue
		var enemy := TidesEnemy.new()
		var wave_scale := 1.0 + 0.15 * (GameState.current_room_depth - 1)
		enemy.setup(enemy_row, wave_scale)
		enemy.position = Vector2(randf_range(700, 1150), randf_range(120, 600))
		enemy.player = player
		enemy.died.connect(_on_enemy_died)
		enemy.combo_triggered.connect(_on_combo_triggered)
		enemy.combo_detonated.connect(_on_combo_detonated)
		add_child(enemy)
		enemies.append(enemy)
		spawn_index += 1

	if enemies.is_empty() and wave_rows.is_empty():
		_room_cleared()


func _find_enemy_row(display_name: String) -> Dictionary:
	for row: Dictionary in DataTables.get_table("enemies").values():
		var row_name := str(row.get("DisplayName", ""))
		if row_name.to_lower().contains(display_name.to_lower()) \
				or display_name.to_lower().contains(row_name.to_lower()):
			return row
	return {}


func _on_enemy_died(enemy: TidesEnemy) -> void:
	GameState.kills_this_run += 1
	enemies.erase(enemy)
	if enemies.is_empty():
		if wave_rows.is_empty():
			_room_cleared()
		else:
			_spawn_next_wave()


func _room_cleared() -> void:
	GameState.rooms_cleared += 1
	player.heal(ROOM_CLEAR_BONUS_HP)
	Rules.reset_combat_dialogue_cooldown()
	GameState.save_to_disk()

	if GameState.current_room_depth % 3 == 0:
		GameState.current_act += 1

	var room_keys: Array = DataTables.get_table("roguelike_rooms").keys()
	if GameState.current_room_depth >= room_keys.size():
		_run_complete(true)
	else:
		next_room_button.visible = true
		wave_label.text = "Room cleared!  +%d HP restored" % int(ROOM_CLEAR_BONUS_HP)


func _run_complete(victorious: bool) -> void:
	GameState.is_in_combat = false
	GameState.save_to_disk()
	var summary := _hud_label(Vector2(480, 300), 26,
		Color(0.15, 0.85, 0.61) if victorious else Color(0.9, 0.15, 0.2))
	if victorious:
		summary.text = "RUN COMPLETE — the archipelago sings of you, %s!\n"% GameState.character_name \
			+ "%d rooms cleared, %d heretics felled\n(click anywhere for the Shrine)" % [
			GameState.rooms_cleared, GameState.kills_this_run]
	else:
		summary.text = "YOU HAVE FALLEN, %s...\n%d rooms, %d kills\n(click anywhere for the Shrine)" % [
			GameState.character_name, GameState.rooms_cleared, GameState.kills_this_run]


func _unhandled_input(event: InputEvent) -> void:
	if _is_run_over() and event is InputEventMouseButton and event.pressed:
		get_tree().change_scene_to_file("res://scenes/shrine.tscn")
		return

	if event.is_action_pressed("weapon_swap"):
		_swap_weapons()

	for slot in range(9):
		if event.is_action_pressed("hotbar_%d" % (slot + 1)):
			_on_hotbar_pressed(slot)


func _is_run_over() -> bool:
	var room_keys: Array = DataTables.get_table("roguelike_rooms").keys()
	return GameState.current_room_depth >= room_keys.size() or player.is_defeated()


func _swap_weapons() -> void:
	if GameState.holstered_weapon_id == "":
		return
	var previous := GameState.primary_weapon_id
	GameState.primary_weapon_id = GameState.holstered_weapon_id
	GameState.holstered_weapon_id = previous
	weapon_label.text = _weapon_hud_text()

	var penalty := Rules.evaluate_weapon_compatibility(
		GameState.reference_skill_tag, GameState.weapon_tag(GameState.primary_weapon_row()))
	if penalty["tier"] == "ForeignHeretical" \
			and Rules.should_warn_in_combat(GameState.primary_weapon_id):
		GameState.broadcast_guide_dialogue("WARNING_FOREIGN_WEAPON", "VioletWarning")


func _process(delta: float) -> void:
	for slot in range(hotbar_buttons.size()):
		if hotbar_cooldowns[slot] > 0.0:
			hotbar_cooldowns[slot] = maxf(0.0, hotbar_cooldowns[slot] - delta)
			hotbar_buttons[slot].disabled = hotbar_cooldowns[slot] > 0.0
			hotbar_buttons[slot].text = str(slot + 1) if hotbar_cooldowns[slot] <= 0.0 \
				else "%.0f" % hotbar_cooldowns[slot]


func _on_hotbar_pressed(slot: int) -> void:
	if hotbar_cooldowns[slot] > 0.0 or player == null:
		return

	var skills: Array = DataTables.get_table("job_skills").values()
	if skills.is_empty():
		return
	var skill: Dictionary = skills[slot % skills.size()]
	var penalty := Rules.evaluate_weapon_compatibility(
		GameState.weapon_tag(skill), GameState.weapon_tag(GameState.primary_weapon_row()))

	var stats := GameState.effective_stats()
	var damage: float = Rules.weapon_damage(skill, stats) * penalty["damage_multiplier"]

	var target := _nearest_enemy()
	if target != null:
		var status := _status_from_skill(skill)
		var element := "Lightning" if status == "Shocked" else "Physical"
		target.take_damage(damage, element)
		if status != "":
			target.apply_status(status)

		GameState.reference_skill_tag = GameState.weapon_tag(skill)
		if penalty["backlash_chance"] > 0.0:
			var backlash := Rules.roll_backlash(penalty, player.max_hp)
			if not backlash.is_empty():
				player.take_damage(backlash["self_damage"])
				GameState.broadcast_guide_dialogue("WARNING_BACKLASH_ARTIFACT", "VioletWarning")

	hotbar_cooldowns[slot] = 3.0 + penalty["extra_cooldown"] * 1.5
	Rules.advance_combat_turn()


func _nearest_enemy() -> TidesEnemy:
	var best: TidesEnemy = null
	var best_distance := 260.0
	for enemy in enemies:
		if not is_instance_valid(enemy) or enemy.is_dead:
			continue
		var distance: float = player.global_position.distance_to(enemy.global_position)
		if distance < best_distance:
			best_distance = distance
			best = enemy
	return best


func _status_from_skill(skill: Dictionary) -> String:
	var text := (str(skill.get("DisplayName", "")) + " "
		+ str(skill.get("ThresholdBonusEffect", ""))).to_lower()
	if text.contains("lightning") or text.contains("shock"):
		return "Shocked"
	if text.contains("curse") or text.contains("anito"):
		return "Cursed"
	if text.contains("bleed"):
		return "Bleed"
	if text.contains("soak") or text.contains("monsoon"):
		return "Soaked"
	if text.contains("scorch") or text.contains("burn"):
		return "Scorched"
	return ""


func _on_player_hp_changed(current: float, maximum: float) -> void:
	hp_bar.max_value = maximum
	hp_bar.value = current
	if current <= 0.0:
		_run_complete(false)


func _on_backlash_taken(damage: float) -> void:
	combo_label.text = "BACKLASH!  -%d HP" % int(damage)
	var tween := create_tween()
	tween.tween_interval(2.0)
	tween.tween_callback(func(): combo_label.text = "")


func _on_combo_triggered(text: String) -> void:
	combo_label.text = "COMBO: %s" % text
	var tween := create_tween()
	tween.tween_interval(2.0)
	tween.tween_callback(func(): combo_label.text = "")


func _on_combo_detonated(_enemy: TidesEnemy, bonus_damage: float) -> void:
	combo_label.text = "COMBO DETONATION!  +%d dmg" % int(bonus_damage)
	var tween := create_tween()
	tween.tween_interval(2.0)
	tween.tween_callback(func(): combo_label.text = "")
