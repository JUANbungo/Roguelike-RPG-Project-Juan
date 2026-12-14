"""
TIDES OF IRON & SPIRIT — UE5 One-Click Auto-Setup Script
========================================================
Run inside Unreal Engine 5 Editor:
  1. Enable Plugin: Edit -> Plugins -> "Python Editor Script Plugin" (restart if prompted)
  2. Menu: Tools -> Execute Python Script -> Select this file

What this script automates:
  1. Imports all PNG/JPG sprites & tilesets from <ProjectDir>/Assets/ into /Game/Art/
     with crisp 16-bit pixel settings (2D Pixels unfiltered, Nearest filter, NoMipmaps).
  2. Creates /Game/Maps/L_MainMenu and assigns ATidesMenuGameMode.
  3. Creates /Game/Maps/L_ShrineCharacterCreator with Shrine lighting, floor,
     Player Preview (ATides2DCharacter), and assigns ATidesCreatorGameMode.
  4. Creates /Game/Maps/L_CombatTestArena with 16-bit Arena floor, PlayerStart,
     lighting, and assigns ATidesCombatGameMode (ATidesActionPlayerController + WASD).
"""

import os
import unreal

ASSET_TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
EDITOR_ASSET_LIB = unreal.EditorAssetLibrary
LEVEL_SUBSYS = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
ACTOR_SUBSYS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)


def log(msg):
    unreal.log(f"[TidesOfIron AutoSetup] {msg}")


def import_all_pixel_art():
    project_dir = unreal.Paths.project_dir()
    assets_root = os.path.join(project_dir, "Assets")
    if not os.path.exists(assets_root):
        log(f"No Assets/ folder found at {assets_root}. Skipping texture import.")
        return

    tasks = []
    imported_paths = []

    for root, _, filenames in os.walk(assets_root):
        rel = os.path.relpath(root, assets_root).replace("\\", "/")
        dest_folder = "/Game/Art" if rel == "." else f"/Game/Art/{rel}"
        for fname in filenames:
            if fname.lower().endswith((".png", ".jpg", ".jpeg")):
                src_file = os.path.join(root, fname)
                task = unreal.AssetImportTask()
                task.filename = src_file
                task.destination_path = dest_folder
                task.automated = True
                task.save = True
                task.replace_existing = True
                tasks.append(task)
                asset_name = os.path.splitext(fname)[0]
                imported_paths.append(f"{dest_folder}/{asset_name}")

    if not tasks:
        log("No PNG/JPG files found inside Assets/.")
        return

    log(f"Importing {len(tasks)} 16-bit art textures...")
    ASSET_TOOLS.import_asset_tasks(tasks)

    # Apply crisp 16-bit pixel art texture flags
    for path in imported_paths:
        tex = EDITOR_ASSET_LIB.load_asset(path)
        if isinstance(tex, unreal.Texture2D):
            tex.set_editor_property("lod_group", unreal.TextureGroup.TEXTUREGROUP_PIXELS2D)
            tex.set_editor_property("filter", unreal.TextureFilter.TF_NEAREST)
            tex.set_editor_property("mip_gen_settings", unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
            tex.set_editor_property("srgb", True)
            tex.post_edit_change()
            EDITOR_ASSET_LIB.save_asset(path)
    log("All 16-bit textures configured to Nearest / 2D Pixels / NoMipmaps.")


def set_world_gamemode(gamemode_cpp_path):
    world = unreal.EditorLevelLibrary.get_editor_world()
    if not world:
        return
    ws = world.get_world_settings()
    gm_class = unreal.load_class(None, gamemode_cpp_path)
    if gm_class and ws:
        ws.set_editor_property("default_game_mode", gm_class)
        log(f"Assigned WorldSettings GameMode -> {gamemode_cpp_path}")
    else:
        log(f"WARNING: Could not find C++ GameMode class {gamemode_cpp_path}. Compile C++ first!")


def spawn_basic_hd2d_lighting():
    dir_light = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.DirectionalLight, unreal.Vector(0, 0, 500), unreal.Rotator(-45, -35, 0)
    )
    if dir_light:
        dir_light.set_actor_label("HD2D_Moonlight")
    sky_light = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.SkyLight, unreal.Vector(0, 0, 600), unreal.Rotator(0, 0, 0)
    )
    if sky_light:
        sky_light.set_actor_label("HD2D_SkyLight")


def spawn_floor_plane(label, scale_xy=30.0):
    plane_mesh = unreal.load_asset("/Engine/BasicShapes/Plane.Plane")
    floor = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.StaticMeshActor, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0)
    )
    if floor and plane_mesh:
        floor.set_actor_label(label)
        floor.static_mesh_component.set_static_mesh(plane_mesh)
        floor.set_actor_scale3d(unreal.Vector(scale_xy, scale_xy, 1.0))
    return floor


def build_map_main_menu():
    map_path = "/Game/Maps/L_MainMenu"
    LEVEL_SUBSYS.new_level(map_path)
    spawn_basic_hd2d_lighting()
    set_world_gamemode("/Script/TidesOfIron.TidesMenuGameMode")
    LEVEL_SUBSYS.save_current_level()
    log(f"Created & Saved {map_path}")


def build_map_character_creator():
    map_path = "/Game/Maps/L_ShrineCharacterCreator"
    LEVEL_SUBSYS.new_level(map_path)
    spawn_basic_hd2d_lighting()
    spawn_floor_plane("Shrine_16Bit_Floor", scale_xy=14.0)

    # Spawn PlayerStart for Player Preview
    ps = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.PlayerStart, unreal.Vector(0, 0, 100), unreal.Rotator(0, 0, 0)
    )
    if ps:
        ps.set_actor_label("Creator_PlayerPreview_Start")

    # Spawn Juan Bungo Marker Pedestal
    cube_mesh = unreal.load_asset("/Engine/BasicShapes/Cube.Cube")
    altar = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.StaticMeshActor, unreal.Vector(180, -140, 50), unreal.Rotator(0, 0, 0)
    )
    if altar and cube_mesh:
        altar.set_actor_label("Shrine_Altar_JuanBungo")
        altar.static_mesh_component.set_static_mesh(cube_mesh)

    set_world_gamemode("/Script/TidesOfIron.TidesCreatorGameMode")
    LEVEL_SUBSYS.save_current_level()
    log(f"Created & Saved {map_path}")


def build_map_combat_arena():
    map_path = "/Game/Maps/L_CombatTestArena"
    LEVEL_SUBSYS.new_level(map_path)
    spawn_basic_hd2d_lighting()
    spawn_floor_plane("Arena_16Bit_TilesetFloor", scale_xy=45.0)

    # Spawn PlayerStart (ATidesCombatGameMode auto-spawns ATides2DCharacter with WASD)
    ps = ACTOR_SUBSYS.spawn_actor_from_class(
        unreal.PlayerStart, unreal.Vector(-300, 0, 100), unreal.Rotator(0, 0, 0)
    )
    if ps:
        ps.set_actor_label("Arena_PlayerStart")

    # Spawn Prototype Bosses if C++ class is compiled
    proto_cls = unreal.load_class(None, "/Script/TidesOfIron.TidesPrototypeActor")
    if proto_cls:
        b1 = ACTOR_SUBSYS.spawn_actor_from_class(proto_cls, unreal.Vector(350, -150, 100), unreal.Rotator(0, 180, 0))
        if b1:
            b1.set_actor_label("Boss_ShadowAnito_Test")
        b2 = ACTOR_SUBSYS.spawn_actor_from_class(proto_cls, unreal.Vector(420, 180, 100), unreal.Rotator(0, 180, 0))
        if b2:
            b2.set_actor_label("Boss_ClockworkKnight_Test")

    set_world_gamemode("/Script/TidesOfIron.TidesCombatGameMode")
    LEVEL_SUBSYS.save_current_level()
    log(f"Created & Saved {map_path}")


def run_all():
    log("=== Starting Tides of Iron & Spirit Auto-Setup ===")
    import_all_pixel_art()
    build_map_main_menu()
    build_map_character_creator()
    build_map_combat_arena()
    # Re-open Main Menu map so user can click Play (PIE) immediately
    LEVEL_SUBSYS.load_level("/Game/Maps/L_MainMenu")
    log("=== DONE! Open L_MainMenu and press Play (PIE) to verify! ===")


if __name__ == "__main__":
    run_all()
