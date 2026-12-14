extends Control
## Shrine of Blood & Iron: character naming, stat allocation with point budget,
## lineage path (Pure 80-cap vs Hybrid 65-cap + holstered weapon), weapon affinity
## preview, 5-step tutorial, and run commit into the combat arena.

const JADE := Color(0.15, 0.85, 0.61)
const VIOLET := Color(0.72, 0.16, 0.89)

var stat_labels: Dictionary = {}
var budget_label: Label
var path_label: Label
var affinity_label: Label
var guide: GuideBox
var primary_option: OptionButton
var holstered_option: OptionButton
var tutorial_step := 0
var tutorial_texts: Array = []


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.067, 0.075, 0.102)
	add_child(bg)

	var layout := HBoxContainer.new()
	layout.set_anchors_preset(Control.PRESET_FULL_RECT)
	layout.add_theme_constant_override("separation", 24)
	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 28)
	margin.add_theme_constant_override("margin_right", 28)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	add_child(margin)
	margin.add_child(layout)

	layout.add_child(_build_stat_column())
	layout.add_child(_build_lineage_column())
	layout.add_child(_build_commit_column())

	primary_option.item_selected.connect(_on_primary_selected)
	holstered_option.item_selected.connect(_on_holstered_selected)

	_show_tutorial_step()


func _build_stat_column() -> Control:
	var column := VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.add_theme_constant_override("separation", 8)

	column.add_child(_header("SHRINE OF BLOOD & IRON"))

	var name_row := HBoxContainer.new()
	name_row.add_child(_label("Name:"))
	var name_edit := LineEdit.new()
	name_edit.text = GameState.character_name
	name_edit.custom_minimum_size = Vector2(180, 32)
	name_edit.text_changed.connect(func(value): GameState.character_name = value)
	name_row.add_child(name_edit)
	column.add_child(name_row)

	column.add_child(_label("Stat Points (soft cap past 50, diminishing returns):"))
	for stat in GameState.STAT_KEYS:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		var minus := Button.new()
		minus.text = "-"
		minus.custom_minimum_size = Vector2(32, 32)
		minus.pressed.connect(_on_stat_pressed.bind(stat, -1))
		row.add_child(minus)
		var plus := Button.new()
		plus.text = "+"
		plus.custom_minimum_size = Vector2(32, 32)
		plus.pressed.connect(_on_stat_pressed.bind(stat, 1))
		row.add_child(plus)
		var stat_label := Label.new()
		stat_label.add_theme_font_size_override("font_size", 14)
		row.add_child(stat_label)
		stat_labels[stat] = stat_label
		column.add_child(row)

	budget_label = _label("")
	column.add_child(budget_label)

	path_label = _label("")
	path_label.add_theme_font_size_override("font_size", 14)
	column.add_child(path_label)

	column.add_child(_label("Primary Weapon:"))
	primary_option = OptionButton.new()
	column.add_child(primary_option)

	column.add_child(_label("Holstered Weapon (Hybrid only, [Q] swap):"))
	holstered_option = OptionButton.new()
	column.add_child(holstered_option)

	affinity_label = _label("")
	affinity_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	affinity_label.custom_minimum_size = Vector2(320, 60)
	column.add_child(affinity_label)

	_refresh_stat_column()
	return column


func _build_lineage_column() -> Control:
	var column := VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.add_child(_header("LINEAGE WEB (SEA bloodlines)"))

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.custom_minimum_size = Vector2(340, 380)
	column.add_child(scroll)

	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(list)

	var job1_rows := DataTables.get_rows_where("job_lineages", "Category", "Job1")
	for row: Dictionary in job1_rows:
		var family := str(row["Name"]).split("_J")[0]
		var button := Button.new()
		button.text = "%s  (%s)" % [row.get("DisplayName", family), row.get("PrimaryStat", "")]
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT
		button.pressed.connect(_on_lineage_pressed.bind(family))
		list.add_child(button)

	var selected := _label("Path: (choose a bloodline)")
	selected.name = "SelectedPath"
	selected.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(selected)
	return column


func _build_commit_column() -> Control:
	var column := VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.add_child(_header("MASTER JUAN BUNO"))

	guide = GuideBox.new()
	guide.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	column.add_child(guide)

	var next_button := Button.new()
	next_button.text = "Next counsel >"
	next_button.pressed.connect(_show_next_tutorial_step)
	column.add_child(next_button)

	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	column.add_child(spacer)

	var commit := Button.new()
	commit.text = "SEAL OATH — ENTER THE ARCHIPELAGO"
	commit.custom_minimum_size = Vector2(320, 52)
	commit.add_theme_font_size_override("font_size", 16)
	commit.pressed.connect(_on_commit)
	column.add_child(commit)
	return column


func _header(text: String) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", 20)
	label.add_theme_color_override("font_color", JADE)
	return label


func _label(text: String) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", 13)
	label.add_theme_color_override("font_color", Color(0.92, 0.9, 0.85))
	return label


func _on_stat_pressed(stat: String, delta: int) -> void:
	if GameState.modify_stat(stat, delta):
		_refresh_stat_column()


func _refresh_stat_column() -> void:
	var effective := GameState.effective_stats()
	for stat in GameState.STAT_KEYS:
		var label: Label = stat_labels[stat]
		label.text = "%s  %d  (effective %.1f)" % [stat, GameState.get_stat(stat), effective[stat]]
	budget_label.text = "Unspent points: %d" % GameState.unspent_points
	var cap := 65 if GameState.is_hybrid_path else 80
	path_label.text = "Path: %s  (stat cap %d%s)" % [
		"Hybrid" if GameState.is_hybrid_path else "Pure",
		cap,
		", +20% threshold potency" if not GameState.is_hybrid_path else ""]
	_refresh_weapons()
	_refresh_affinity()


func _refresh_weapons() -> void:
	primary_option.clear()
	holstered_option.clear()
	var selected_primary := -1
	var selected_holstered := -1
	var index := 0
	for row: Dictionary in DataTables.get_table("weapons").values():
		primary_option.add_item(str(row.get("DisplayName", row["Name"])))
		holstered_option.add_item(str(row.get("DisplayName", row["Name"])))
		if row["Name"] == GameState.primary_weapon_id:
			selected_primary = index
		if row["Name"] == GameState.holstered_weapon_id:
			selected_holstered = index
		index += 1
	if selected_primary >= 0:
		primary_option.select(selected_primary)
	holstered_option.select(maxi(0, selected_holstered))


func _weapon_id_at_index(index: int) -> String:
	var keys := DataTables.get_table("weapons").keys()
	return str(keys[index]) if index >= 0 and index < keys.size() else ""


func _on_primary_selected(index: int) -> void:
	GameState.primary_weapon_id = _weapon_id_at_index(index)
	_refresh_affinity()


func _on_holstered_selected(index: int) -> void:
	GameState.holstered_weapon_id = _weapon_id_at_index(index)


func _refresh_affinity() -> void:
	if GameState.reference_skill_tag.is_empty():
		var skills := DataTables.get_table("job_skills").values()
		if not skills.is_empty():
			GameState.reference_skill_tag = GameState.weapon_tag(skills[0])

	var weapon_row := GameState.primary_weapon_row()
	if weapon_row.is_empty():
		affinity_label.text = ""
		return
	var penalty := Rules.evaluate_weapon_compatibility(
		GameState.reference_skill_tag, GameState.weapon_tag(weapon_row))
	affinity_label.text = "Affinity: %s  (x%.0f%% dmg, +%d CD%s)" % [
		penalty["tier"],
		penalty["damage_multiplier"] * 100.0,
		penalty["extra_cooldown"],
		", THRESHOLDS OFF" if penalty["thresholds_disabled"] else ""]

	if penalty["tier"] == "ForeignHeretical":
		GameState.broadcast_guide_dialogue("WARNING_FOREIGN_WEAPON", "VioletWarning")


func _on_lineage_pressed(family: String) -> void:
	GameState.selected_job_nodes.append(family + "_J1")
	var distinct := {}
	for node in GameState.selected_job_nodes:
		distinct[str(node).split("_J")[0]] = true
	GameState.is_hybrid_path = distinct.size() > 1

	var selected: Label = find_child("SelectedPath", true, false)
	if selected:
		selected.text = "Path: %s  (%d node%s)" % [
			", ".join(GameState.selected_job_nodes),
			GameState.selected_job_nodes.size(),
			"" if GameState.selected_job_nodes.size() == 1 else "s"]
	_refresh_stat_column()

	if not GameState.is_hybrid_path and GameState.selected_job_nodes.size() >= 3:
		GameState.broadcast_guide_dialogue("PRAISE_PURE_LINEAGE", "EmberGlow")


func _show_tutorial_step() -> void:
	tutorial_texts = []
	for i in range(1, 6):
		tutorial_texts.append(DataTables.get_row("tutorial_dialogue", "TUTORIAL_STEP_%d" % i))
	if not tutorial_texts.is_empty() and not tutorial_texts[0].is_empty():
		guide.show_dialogue(str(tutorial_texts[0].get("DialogueText", "")),
			str(tutorial_texts[0].get("SkullStaffReaction", "Idle")))


func _show_next_tutorial_step() -> void:
	tutorial_step = mini(tutorial_step + 1, tutorial_texts.size() - 1)
	if tutorial_step < tutorial_texts.size() and not tutorial_texts[tutorial_step].is_empty():
		guide.show_dialogue(str(tutorial_texts[tutorial_step].get("DialogueText", "")),
			str(tutorial_texts[tutorial_step].get("SkullStaffReaction", "Idle")))


func _on_commit() -> void:
	GameState.max_player_hp = 60.0 + GameState.effective_stats()["Resolve"] * 2.0
	GameState.player_hp = GameState.max_player_hp
	GameState.save_to_disk()
	get_tree().change_scene_to_file("res://scenes/arena.tscn")
