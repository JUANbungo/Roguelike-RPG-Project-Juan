extends Control
## Main menu: stormy-archipelago backdrop, Play/Continue, options, credits, quit.

const JADE := Color(0.15, 0.85, 0.61)
const AMBER := Color(0.91, 0.57, 0.17)


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)

	var backdrop := TextureRect.new()
	backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	backdrop.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	backdrop.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	if ResourceLoader.exists("res://Assets/Backgrounds/BG_MainMenu_StormyArchipelago.png"):
		backdrop.texture = load("res://Assets/Backgrounds/BG_MainMenu_StormyArchipelago.png")
	add_child(backdrop)

	var vignette := ColorRect.new()
	vignette.set_anchors_preset(Control.PRESET_FULL_RECT)
	vignette.color = Color(0.04, 0.05, 0.08, 0.72)
	add_child(vignette)

	var layout := VBoxContainer.new()
	layout.set_anchors_preset(Control.PRESET_FULL_RECT)
	layout.alignment = BoxContainer.ALIGNMENT_CENTER
	layout.add_theme_constant_override("separation", 10)
	add_child(layout)

	var title := Label.new()
	title.text = "TIDES OF IRON & SPIRIT"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 42)
	title.add_theme_color_override("font_color", JADE)
	layout.add_child(title)

	var subtitle := Label.new()
	subtitle.text = ("A dark-gothic 16-bit 2.5D action-roguelike"
		+ "  —  Southeast Asia vs. the Ironclad League")
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitle.add_theme_font_size_override("font_size", 15)
	subtitle.add_theme_color_override("font_color", Color(0.92, 0.9, 0.85))
	layout.add_child(subtitle)

	layout.add_child(_spacer(24))
	layout.add_child(_menu_button("NEW RUN", _on_new_run))
	if GameState.has_save():
		layout.add_child(_menu_button("CONTINUE", _on_continue))
	layout.add_child(_menu_button("OPTIONS", _on_options))
	layout.add_child(_menu_button("CREDITS", _on_credits))
	layout.add_child(_menu_button("QUIT", _on_quit))

	var credits_label := Label.new()
	credits_label.name = "CreditsLabel"
	credits_label.text = "Created & Directed by John Albert Datu"
	credits_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	credits_label.add_theme_font_size_override("font_size", 13)
	credits_label.add_theme_color_override("font_color", AMBER)
	credits_label.visible = false
	layout.add_child(credits_label)

	var options_box := HBoxContainer.new()
	options_box.name = "OptionsBox"
	options_box.alignment = BoxContainer.ALIGNMENT_CENTER
	options_box.visible = false
	var volume_label := Label.new()
	volume_label.text = "Master Volume"
	volume_label.add_theme_font_size_override("font_size", 13)
	options_box.add_child(volume_label)
	var volume_slider := HSlider.new()
	volume_slider.min_value = 0.0
	volume_slider.max_value = 1.0
	volume_slider.step = 0.05
	volume_slider.value = db_to_linear(AudioServer.get_bus_volume_db(0))
	volume_slider.custom_minimum_size = Vector2(200, 16)
	volume_slider.value_changed.connect(_on_volume_changed)
	options_box.add_child(volume_slider)
	layout.add_child(options_box)

	layout.add_child(_spacer(12))

	var hint := Label.new()
	hint.text = "WASD move  |  LMB normal  |  RMB heavy  |  Q swap  |  1-9 skills"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", Color(0.6, 0.62, 0.68))
	layout.add_child(hint)


func _menu_button(text: String, handler: Callable) -> Button:
	var button := Button.new()
	button.text = text
	button.custom_minimum_size = Vector2(240, 44)
	button.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	button.add_theme_font_size_override("font_size", 17)
	button.pressed.connect(handler)
	return button


func _spacer(height: float) -> Control:
	var spacer := Control.new()
	spacer.custom_minimum_size = Vector2(0, height)
	return spacer


func _on_new_run() -> void:
	GameState.reset_run()
	GameState.character_name = "Wanderer"
	get_tree().change_scene_to_file("res://scenes/shrine.tscn")


func _on_continue() -> void:
	GameState.load_from_disk()
	get_tree().change_scene_to_file("res://scenes/shrine.tscn")


func _on_options() -> void:
	var options_box: Container = find_child("OptionsBox", true, false)
	if options_box:
		options_box.visible = not options_box.visible


func _on_credits() -> void:
	var credits_label: Label = find_child("CreditsLabel", true, false)
	if credits_label:
		credits_label.visible = not credits_label.visible


func _on_quit() -> void:
	get_tree().quit()


func _on_volume_changed(value: float) -> void:
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(0.0001, value)))
