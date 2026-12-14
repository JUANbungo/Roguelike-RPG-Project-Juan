extends Node
## Loads every DataTable JSON under res://Data/ at startup.
## Row lookup by "Name" (or "TriggerID" for dialogue tables).

const TABLE_FILES := {
	"weapons": "res://Data/DT_Weapons.json",
	"job_lineages": "res://Data/DT_JobLineages.json",
	"job_skills": "res://Data/DT_JobSkills.json",
	"artifacts": "res://Data/DT_Artifacts.json",
	"enemies": "res://Data/DT_Enemies.json",
	"tutorial_dialogue": "res://Data/DT_TutorialDialogue.json",
	"guide_dialogue": "res://Data/DT_GuideDialogue.json",
	"roguelike_rooms": "res://Data/DT_RoguelikeRooms.json",
}

var tables: Dictionary = {}


func _ready() -> void:
	for key: String in TABLE_FILES:
		tables[key] = _load_table(TABLE_FILES[key])
	print("DataTables: loaded %d tables (%d total rows)" % [
		tables.size(), get_total_row_count()])


func _load_table(path: String) -> Dictionary:
	var rows_by_id: Dictionary = {}
	if not FileAccess.file_exists(path):
		push_warning("DataTables: missing file %s" % path)
		return rows_by_id

	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		push_error("DataTables: cannot open %s" % path)
		return rows_by_id

	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if not (parsed is Array):
		push_error("DataTables: %s is not a JSON array" % path)
		return rows_by_id

	for row: Dictionary in parsed:
		var id_key: String = "Name" if row.has("Name") else "TriggerID"
		var row_id: String = str(row.get(id_key, ""))
		if row_id.is_empty():
			continue
		rows_by_id[row_id] = row
	return rows_by_id


func get_table(key: String) -> Dictionary:
	return tables.get(key, {})


func get_row(table_key: String, row_id: String) -> Dictionary:
	return get_table(table_key).get(row_id, {})


func get_rows_where(table_key: String, column: String, value: String) -> Array:
	var result: Array = []
	for row: Dictionary in get_table(table_key).values():
		if str(row.get(column, "")) == value:
			result.append(row)
	return result


func get_total_row_count() -> int:
	var total := 0
	for table: Dictionary in tables.values():
		total += table.size()
	return total
