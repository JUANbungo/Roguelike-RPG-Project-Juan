"""
TIDES OF IRON & SPIRIT — UE5 Auto-Create 3 Maps & 4 Reparented WBP Shells
=========================================================================
Run inside Unreal Engine 5 Editor:
  1. Enable Plugin: Edit -> Plugins -> "Python Editor Script Plugin" (restart if needed)
  2. Tools -> Execute Python Script... -> Select this file

What this script creates automatically:
  - 3 Maps in /Game/Maps/:
      * L_MainMenu (WorldSettings GameMode -> ATidesMenuGameMode)
      * L_ShrineCharacterCreator (WorldSettings GameMode -> ATidesCreatorGameMode)
      * L_CombatTestArena (16-bit Floor, PlayerStart, Lighting, GameMode -> ATidesCombatGameMode)
  - Reparented Widget Blueprints in /Game/UI/:
      * WBP_MainMenu (Parent: UMainMenuWidget)
      * WBP_CombatSkillSlot (Parent: UCombatSkillSlotWidget)
      * WBP_BacklashRiskGauge (Parent: UBacklashRiskWidget)
      * WBP_GuidePortraitBox (Parent: UGuideDialogueWidget)
      * WBP_EnemyWorldOverhead (Parent: UEnemyIntentStatusWidget)
"""

import unreal

ASSET_TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
EDITOR_ASSET_LIB = unreal.EditorAssetLibrary
LEVEL_SUBSYS = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
ACTOR_SUBSYS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)


def log(msg):
    unreal.log(f"[TidesOfIron Setup] {msg}")


def create_reparented_wbp(wbp_name, parent_cpp_path, dest_folder="/Game/UI"):
    full_path = f"{dest_folder}/{wbp_name}"
    if EDITOR_ASSET_LIB.does_asset_exist(full_path):
        log(f"WBP already exists: {full_path}")
        return EDITOR_ASSET_LIB.load_asset(full_path)

    parent_cls = unreal.load_class(None, parent_cpp_path)
    if not parent_cls:
        log(f"ERROR: C++ class not found: {parent_cpp_path}. Compile C++ in Visual Studio first!")
        return None

    factory = unreal.WidgetBlueprintFactory()
    factory.set_editor_property("parent_class", parent_cls)
    wbp = ASSET_TOOLS.create_asset(wbp_name, dest_folder, unreal.WidgetBlueprint, factory)
    if wbp:
        EDITOR_ASSET_LIB.save_asset(full_path)
        log(f"Created reparented WBP: {full_path} -> Parent: {parent_cpp_path}")
    return wbp


def set_world_gamemode(gamemode_cpp_path):
    world = unreal.EditorLevelLibrary.get_editor_world()
    if not world:
        return
    ws = world.get_world_settings()
    gm_class = unreal.load_class(None, gamemode_cpp_path)
    if gm_class and ws:
        ws.set_editor_property("default_game_mode", gm_class)
        log(f"WorldSettings GameMode set to {gamemode_cpp_path}")
    else:
        log(f"WARNING: Missing GameMode C++ class {gamemode_cpp_path}")


def spawn_hd2d_lighting():
    dl = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.DirectionalLight, unreal.Vector(0, 0, 500), unreal.Rotator(-45, -35, 0)
    )
    if dl:
        dl.set_actor_label("HD2D_DirectionalLight")
    sl = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.SkyLight, unreal.Vector(0, 0, 600), unreal.Rotator(0, 0, 0)
    )
    if sl:
        sl.set_actor_label("HD2D_SkyLight")


def spawn_floor(label, scale_xy=35.0):
    plane = unreal.load_asset("/Engine/BasicShapes/Plane.Plane")
    actor = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.StaticMeshActor, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0)
    )
    if actor and plane:
        actor.set_actor_label(label)
        actor.static_mesh_component.set_static_mesh(plane)
        actor.set_actor_scale3d(unreal.Vector(scale_xy, scale_xy, 1.0))
    return actor


def build_all_maps_and_wbps():
    log("=== Step 1: Creating Reparented Widget Blueprints in /Game/UI ===")
    wbp_specs = [
        ("WBP_MainMenu", "/Script/TidesOfIron.MainMenuWidget"),
        ("WBP_CombatSkillSlot", "/Script/TidesOfIron.CombatSkillSlotWidget"),
        ("WBP_BacklashRiskGauge", "/Script/TidesOfIron.BacklashRiskWidget"),
        ("WBP_GuidePortraitBox", "/Script/TidesOfIron.GuideDialogueWidget"),
        ("WBP_EnemyWorldOverhead", "/Script/TidesOfIron.EnemyIntentStatusWidget"),
    ]
    for name, cpp in wbp_specs:
        create_reparented_wbp(name, cpp)

    log("=== Step 2: Building 3 Maps in /Game/Maps ===")
    # 1. L_MainMenu
    LEVEL_SUBSYS.new_level("/Game/Maps/L_MainMenu")
    spawn_hd2d_lighting()
    set_world_gamemode("/Script/TidesOfIron.TidesMenuGameMode")
    LEVEL_SUBSYS.save_current_level()

    # 2. L_ShrineCharacterCreator
    LEVEL_SUBSYS.new_level("/Game/Maps/L_ShrineCharacterCreator")
    spawn_hd2d_lighting()
    spawn_floor("Shrine_16Bit_Floor", 15.0)
    ps_creator = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.PlayerStart, unreal.Vector(0, 0, 100), unreal.Rotator(0, 0, 0)
    )
    if ps_creator:
        ps_creator.set_actor_label("PlayerPreview_Start")
    set_world_gamemode("/Script/TidesOfIron.TidesCreatorGameMode")
    LEVEL_SUBSYS.save_current_level()

    # 3. L_CombatTestArena
    LEVEL_SUBSYS.new_level("/Game/Maps/L_CombatTestArena")
    spawn_hd2d_lighting()
    spawn_floor("Arena_16Bit_TilesetFloor", 45.0)
    ps_arena = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.PlayerStart, unreal.Vector(-250, 0, 100), unreal.Rotator(0, 0, 0)
    )
    if ps_arena:
        ps_arena.set_actor_label("Arena_PlayerStart")
    set_world_gamemode("/Script/TidesOfIron.TidesCombatGameMode")
    LEVEL_SUBSYS.save_current_level()

    LEVEL_SUBSYS.load_level("/Game/Maps/L_MainMenu")
    log("=== COMPLETE! Add child BindWidgets in Designer for each WBP, then press Play (PIE)! ===")


if __name__ == "__main__":
    build_all_maps_and_wbps()
