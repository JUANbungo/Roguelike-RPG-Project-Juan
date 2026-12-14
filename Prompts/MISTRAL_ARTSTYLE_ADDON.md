### ART STYLE & ROGUELIKE ENVIRONMENT ADD-ON (HD-2D / 16-BIT 2.5D)
Append this block to `Prompts/MISTRAL_MASTER_PROMPT.md` so Mistral AI aligns all room generation, dungeon biomes, UI states, and VFX descriptions with the official 16-bit HD-2D art pack:

- **Visual Standard:** 16-bit SNES pixel art rendered in Unreal Engine 5 Paper2D/PaperZD with 3D dynamic lighting, bokeh depth-of-field, Nearest-neighbor unfiltered textures, and `#FF00FF` chroma-key sprites.
- **Official Palette:** Abyssal Obsidian (`#11131A`), Mossy Temple Stone (`#4F5849`), Anito Jade (`#27D99B`), Ironclad Slate (`#4B525C`), Boiler Amber (`#E8922D`), Corrupted Violet (`#B829E3`).
- **Roguelike Room Biomes:**
  1. **Act 1 — Stormy Archipelago Ruins:** Mossy stone temples, monsoon puddles (`Soaked` hazard), wooden docks, Bulul Lineage Shrines (Master Juan Bungo), and banyan ambush rooms.
  2. **Act 2 — Clockwork Star-Fort:** Riveted iron corridors, brass steam boilers, Aether vents (`Shocked`/`Scorched` hazards), frontier barricades, and locked cannon arenas.
- **HUD & UI Elements:** Ornate bronze/obsidian HP, Stamina, Jade Spirit, and Brass Steam-Heat bars; 1–9 Skill Hotbar with Emerald/Gold/Orange/Violet affinity borders; Skull Backlash Risk gauge; carved parchment dialogue box for Juan Bungo; circular roguelike minimap.

### TASK FOR MISTRAL AI
Generate a procedural Roguelike Room Table (`Data/DT_RoguelikeRooms.json`) with 6 rooms (3 for Act 1 SEA Ruins, 3 for Act 2 Clockwork Fortress) specifying RoomType (`Combat`, `Shrine`, `Treasure`, `Elite`, `Boss`), EnvironmentalHazard (`MonsoonWater`, `SteamVent`, `AetherLeak`), and EnemyWave composition.
