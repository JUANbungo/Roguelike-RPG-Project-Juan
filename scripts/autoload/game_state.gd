extends Node
## Persistent player/run state + save/load to user://tides_save.json.

signal guide_dialogue_triggered(trigger_id: String, staff_reaction: String)

const SAVE_PATH := "user://tides_save.json"

const STAT_KEYS := ["Might", "Agility", "Spirit", "Resolve"]
const STAT_POINT_BUDGET := 40
const BASE_STAT := 10

var character_name := "Wanderer"
var might := BASE_STAT
var agility := BASE_STAT
var spirit := BASE_STAT
var resolve := BASE_STAT
var unspent_points := STAT_POINT_BUDGET
var selected_job_nodes: Array = []
var is_hybrid_path := false

var primary_weapon_id := "W_ID_Keris_WovenFate"
var holstered_weapon_id := ""
var reference_skill_tag := ""

var current_act := 1
var current_room_depth := 0
var run_seed := 0

var player_hp := 100.0
var max_player_hp := 100.0

# Turn/encounter state
var is_in_combat := false
var kills_this_run := 0
var rooms_cleared := 0


func get_stat(stat: String) -> int:
	match stat:
		"Might": return might
		"Agility": return agility
		"Spirit": return spirit
		"Resolve": return resolve
	return BASE_STAT


func set_stat(stat: String, value: int) -> void:
	match stat:
		"Might": might = value
		"Agility": agility = value
		"Spirit": spirit = value
		"Resolve": resolve = value


func effective_stats() -> Dictionary:
	var result := {}
	for stat in STAT_KEYS:
		result[stat] = Rules.effective_stat(get_stat(stat), is_hybrid_path)
	return result


func primary_weapon_row() -> Dictionary:
	return DataTables.get_row("weapons", primary_weapon_id)


func holstered_weapon_row() -> Dictionary:
	return DataTables.get_row("weapons", holstered_weapon_id)


func weapon_tag(row: Dictionary) -> String:
	var tag: Variant = row.get("NativeWeaponTag", "")
	if tag is Dictionary:
		return str(tag.get("TagName", ""))
	return str(tag)


func broadcast_guide_dialogue(trigger_id: String, staff_reaction: String) -> void:
	guide_dialogue_triggered.emit(trigger_id, staff_reaction)


## Shrine stat allocation with the unspent-point budget.
func modify_stat(stat: String, delta: int) -> bool:
	var new_value := get_stat(stat) + delta
	if delta > 0 and unspent_points < delta:
		return false
	if new_value < BASE_STAT or new_value > 80:
		return false
	set_stat(stat, new_value)
	unspent_points -= delta
	return true


func save_to_disk() -> bool:
	var payload := {
		"character_name": character_name,
		"might": might, "agility": agility, "spirit": spirit, "resolve": resolve,
		"unspent_points": unspent_points,
		"selected_job_nodes": selected_job_nodes,
		"is_hybrid_path": is_hybrid_path,
		"primary_weapon_id": primary_weapon_id,
		"holstered_weapon_id": holstered_weapon_id,
		"current_act": current_act,
		"current_room_depth": current_room_depth,
		"run_seed": run_seed,
		"player_hp": player_hp, "max_player_hp": max_player_hp,
		"kills_this_run": kills_this_run, "rooms_cleared": rooms_cleared,
	}
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_error("GameState: cannot write save")
		return false
	file.store_string(JSON.stringify(payload, "\t"))
	return true


func load_from_disk() -> bool:
	if not FileAccess.file_exists(SAVE_PATH):
		return false
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return false
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if not (parsed is Dictionary):
		return false
	character_name = str(parsed.get("character_name", character_name))
	might = int(parsed.get("might", BASE_STAT))
	agility = int(parsed.get("agility", BASE_STAT))
	spirit = int(parsed.get("spirit", BASE_STAT))
	resolve = int(parsed.get("resolve", BASE_STAT))
	unspent_points = int(parsed.get("unspent_points", STAT_POINT_BUDGET))
	selected_job_nodes = parsed.get("selected_job_nodes", [])
	is_hybrid_path = bool(parsed.get("is_hybrid_path", false))
	primary_weapon_id = str(parsed.get("primary_weapon_id", primary_weapon_id))
	holstered_weapon_id = str(parsed.get("holstered_weapon_id", ""))
	current_act = int(parsed.get("current_act", 1))
	current_room_depth = int(parsed.get("current_room_depth", 0))
	run_seed = int(parsed.get("run_seed", 0))
	player_hp = float(parsed.get("player_hp", 100.0))
	max_player_hp = float(parsed.get("max_player_hp", 100.0))
	kills_this_run = int(parsed.get("kills_this_run", 0))
	rooms_cleared = int(parsed.get("rooms_cleared", 0))
	return true


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func delete_save() -> void:
	if FileAccess.file_exists(SAVE_PATH):
		DirAccess.remove_absolute(SAVE_PATH)


func reset_run(new_seed: int = 0) -> void:
	run_seed = new_seed if new_seed != 0 else randi()
	current_act = 1
	current_room_depth = 0
	kills_this_run = 0
	rooms_cleared = 0
	player_hp = max_player_hp
	Rules.reset_combat_dialogue_cooldown()
