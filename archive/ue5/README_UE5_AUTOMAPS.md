# Tides of Iron & Spirit — UE5 Auto-Maps & 16-Bit Sprites Add-On

Hiwalay na add-on package ito para awtomatikong mabuo ang **3 Maps** (`L_MainMenu`, `L_ShrineCharacterCreator`, `L_CombatTestArena`), ma-assign ang **3 C++ GameModes**, at ma-import ang lahat ng **16-bit pixel art sprites** sa isang click sa Unreal Engine 5.

## Paano Gamitin (3 Hakbang)

1. **I-copy ang mga folder sa UE5 Project mo:**
   - Ilagay ang `Source/TidesOfIron/Gameplay/TidesGameModes.h` at `.cpp` sa loob ng `Source/TidesOfIron/Gameplay/`.
   - Ilagay ang `Scripts/UE5_AutoBuild_3Maps_And_Sprites.py` sa root ng project folder mo.
   - I-save ang 2 bagong sprite sheets (`SS_CharacterCustomization_Parts.png` at `SS_Combat_SkillVFX_36Frames.png`) sa `Assets/Sprites/`.
2. **I-compile ang C++ Project:**
   - Buksan ang `TidesOfIron.uproject` sa Unreal Engine 5 at hayaang mag-compile (para makita ng Editor ang `ATidesMenuGameMode`, `ATidesCreatorGameMode`, at `ATidesCombatGameMode`).
3. **Patakbuhin ang 1-Click Python Script sa UE5:**
   - Buksan ang **Edit -> Plugins**, i-enable ang **Python Editor Script Plugin** (mag-restart kung kailangan).
   - Pumunta sa **Tools -> Execute Python Script...** at piliin ang `Scripts/UE5_AutoBuild_3Maps_And_Sprites.py`.
   - Awtomatiko nitong gagawin ang:
     - `/Game/Art/...` (lahat ng sprites naka-`Nearest` / `2D Pixels` / `NoMipmaps`)
     - `/Game/Maps/L_MainMenu` (naka-`ATidesMenuGameMode`, auto-spawns `/Game/UI/WBP_MainMenu`)
     - `/Game/Maps/L_ShrineCharacterCreator` (naka-`ATidesCreatorGameMode`, may Player Preview + `WBP_GuidePortraitBox`)
     - `/Game/Maps/L_CombatTestArena` (may 16-bit floor, `PlayerStart`, at naka-`ATidesCombatGameMode` para gumana agad ang **WASD** via `ATidesActionPlayerController`)

## Verification
Pagkatapos mong gawin ang `WBP_MainMenu` sa `/Game/UI/WBP_MainMenu`, buksan ang `L_MainMenu` at pindutin ang **Play (PIE)**:
- Lalabas agad ang **Main Menu** -> pag-click ng **Play**, lilipat ito sa `L_ShrineCharacterCreator` -> at sa `L_CombatTestArena`, makakagalaw agad ang `ATides2DCharacter` gamit ang **WASD**.
