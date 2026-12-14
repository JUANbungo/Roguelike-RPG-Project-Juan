class_name GuideBox
extends PanelContainer
## Master Juan Bungo dialogue box: veiled-wizard portrait + reaction-tinted
## subtitle panel. Subscribes to GameState.guide_dialogue_triggered.

const REACTION_COLORS := {
	"Idle": Color(0.15, 0.85, 0.61),
	"EmberGlow": Color(0.95, 0.55, 0.12),
	"VioletWarning": Color(0.72, 0.16, 0.89),
}

var dialogue_label: Label
var style: StyleBoxFlat


func _init() -> void:
	custom_minimum_size = Vector2(520, 96)
	style = StyleBoxFlat.new()
	style.bg_color = Color(0.07, 0.075, 0.1, 0.94)
	style.set_corner_radius_all(6)
	style.set_border_width_all(2)
	style.border_color = REACTION_COLORS["Idle"]
	add_theme_stylebox_override("panel", style)

	var hbox := HBoxContainer.new()
	hbox.set_anchors_preset(Control.PRESET_FULL_RECT)
	hbox.add_theme_constant_override("separation", 10)
	add_child(hbox)

	var portrait := TextureRect.new()
	portrait.custom_minimum_size = Vector2(72, 72)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	if ResourceLoader.exists("res://Assets/Portraits/T_NPC_JuanBungo_16Bit.png"):
		portrait.texture = load("res://Assets/Portraits/T_NPC_JuanBungo_16Bit.png")
	hbox.add_child(portrait)

	var vbox := VBoxContainer.new()
	vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hbox.add_child(vbox)

	var name_label := Label.new()
	name_label.text = "Master Juan Bungo"
	name_label.add_theme_font_size_override("font_size", 14)
	name_label.add_theme_color_override("font_color", Color(0.15, 0.85, 0.61))
	vbox.add_child(name_label)

	dialogue_label = Label.new()
	dialogue_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dialogue_label.add_theme_font_size_override("font_size", 13)
	dialogue_label.add_theme_color_override("font_color", Color(0.92, 0.9, 0.85))
	vbox.add_child(dialogue_label)

	visible = false
	GameState.guide_dialogue_triggered.connect(_on_guide_dialogue)


func show_dialogue(text: String, reaction: String = "Idle") -> void:
	dialogue_label.text = text
	style.border_color = REACTION_COLORS.get(reaction, REACTION_COLORS["Idle"])
	visible = true
	var tween := create_tween()
	tween.tween_interval(6.0)
	tween.tween_callback(func(): visible = false)


func _on_guide_dialogue(trigger_id: String, staff_reaction: String) -> void:
	var row := DataTables.get_row("guide_dialogue", trigger_id)
	if row.is_empty():
		row = DataTables.get_row("tutorial_dialogue", trigger_id)
	if row.is_empty():
		return
	var text := str(row.get("DialogueText", ""))
	var reaction := str(row.get("DefaultReaction", staff_reaction))
	if reaction == "" or not REACTION_COLORS.has(reaction):
		reaction = staff_reaction
	show_dialogue(text, reaction)
