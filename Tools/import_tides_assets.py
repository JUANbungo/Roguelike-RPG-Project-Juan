# TIDES OF IRON & SPIRIT — one-click asset importer (UE5 Editor Python)
#
# WHY THIS EXISTS
#   UE5 cannot render the raw .png files in the repo's Assets/ folder. The engine
#   only loads .uasset files that live inside the project's Content/ folder
#   (paths like /Game/...). The C++ classes reference those imported assets by
#   name, so until the art is imported there is nothing to show in game.
#
# HOW TO RUN
#   1. Open TidesOfIron.uproject in UE 5.3+.
#   2. Enable the "Python Editor Script Plugin" (Edit > Plugins) and restart.
#   3. Edit SRC_ASSETS below to point at this repo's Assets/ folder.
#   4. Tools > Execute Python Script... > pick this file.
#   5. Follow the printed checklist for the steps that must stay manual
#      (Paper2D sprite/flipbook creation, flipbook table assignment).
#
# WHAT IT DOES
#   - Imports every .png from Assets/Sprites, Assets/Icons, Assets/Portraits
#     into /Game/Tides/... with the crisp HD-2D settings:
#       Filter = Nearest, Mip Maps = NoMipmaps, Texture Group = 2D Pixels
#   - Tries to create a PaperSprite for each imported texture (guarded).
#   - Saves everything and prints the remaining manual steps.

import os
import unreal

SRC_ASSETS = r"C:\path\to\Roguelike-RPG-Project-Juan\Assets"
DEST_ROOT = "/Game/Tides"

FOLDER_MAP = {
    "Sprites": DEST_ROOT + "/Sprites",
    "Icons": DEST_ROOT + "/UI/Icons",
    "Portraits": DEST_ROOT + "/UI/Portraits",
    "Tilesets": DEST_ROOT + "/Environments",
    "UI": DEST_ROOT + "/UI",
    "Backgrounds": DEST_ROOT + "/UI/Backgrounds",
}


def log(msg):
    unreal.log_warning("[TidesImport] " + str(msg))


def apply_crisp_settings(tex):
    tex.set_editor_property("filter", unreal.TextureFilter.TF_NEAREST)
    tex.set_editor_property("mip_gen_settings", unreal.TextureMipGenSettings.TMGS_NOMIPMAPS)
    tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_DEFAULT)
    tex.set_editor_property("srgb", True)
    tex.set_editor_property("never_stream", True)
    try:
        tex.set_editor_property("lod_group", unreal.TextureGroup.TEXTUREGROUP_PIXELS2D)
    except Exception:
        try:
            tex.set_editor_property("lod_group", unreal.TextureGroup.TEXTUREGROUP_WORLD)
        except Exception:
            log("Could not set Texture Group on " + str(tex.get_name()) + " — set it to '2D Pixels' manually.")
    tex.post_edit_change()


def try_create_sprite(tex, dest_path):
    sprite = None
    factory = None
    try:
        factory = unreal.PaperSpriteFactory()
    except Exception:
        return None
    try:
        factory.set_editor_property("source_texture", tex)
    except Exception:
        return None
    try:
        sprite = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            tex.get_name() + "_Sprite", dest_path, unreal.PaperSprite, factory)
    except Exception as e:
        log("Sprite creation failed for " + tex.get_name() + ": " + str(e))
    return sprite


def main():
    if not os.path.isdir(SRC_ASSETS):
        log("SRC_ASSETS does not exist: " + SRC_ASSETS + " — edit the path at the top of this script.")
        return

    tasks = []
    for sub, dest in FOLDER_MAP.items():
        src_dir = os.path.join(SRC_ASSETS, sub)
        if not os.path.isdir(src_dir):
            log("Missing source folder, skipping: " + src_dir)
            continue
        for fn in sorted(os.listdir(src_dir)):
            if fn.lower().endswith(".png"):
                task = unreal.AssetImportTask()
                task.filename = os.path.join(src_dir, fn)
                task.destination_path = dest
                task.automated = True
                task.save = True
                task.replace_existing = True
                tasks.append(task)

    if not tasks:
        log("No .png files found under " + SRC_ASSETS)
        return

    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(tasks)

    imported = []
    for task in tasks:
        for path in task.imported_object_paths:
            obj = unreal.load_asset(str(path))
            if isinstance(obj, unreal.Texture2D):
                apply_crisp_settings(obj)
                imported.append(obj)

    sprites = 0
    for tex in imported:
        if try_create_sprite(tex, DEST_ROOT + "/Sprites"):
            sprites += 1

    unreal.EditorAssetLibrary.save_directory(DEST_ROOT, only_if_is_dirty=False)

    log("Imported " + str(len(imported)) + " textures into " + DEST_ROOT)
    log("Sprites auto-created: " + str(sprites))

    log("")
    log("=========== MANUAL CHECKLIST (things Python cannot do) ===========")
    log("1. If any sprite was not auto-created: select the textures in")
    log("   /Game/Tides/Sprites > right-click > Sprite Actions > Create Sprite.")
    log("2. Select all sprites of one character sheet > right-click >")
    log("   Create Flipbook. Slice first (Sprite Editor > Apply Paper2D")
    log("   Texture Settings) if the sheet was not auto-sliced.")
    log("3. Open BP_Tides2DCharacter (parent ATides2DCharacter) and fill:")
    log("   BodyAnimTable / HairAnimTable / WeaponAnimTable")
    log("   (ESpriteAnimState x ECardinal8Direction > UPaperFlipbook).")
    log("4. Create the maps and Widget Blueprints from docs/GettingStarted.md")
    log("   (L_MainMenu, L_Shrine, L_CombatArena, WBP_*), then press Play.")
    log("==================================================================")


main()
