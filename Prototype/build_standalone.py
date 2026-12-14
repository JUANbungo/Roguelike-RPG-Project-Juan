import base64
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
html = (ROOT / "Prototype" / "index.html").read_text(encoding="utf-8")

data = {
    "skills": json.loads((ROOT / "Data" / "DT_JobSkills.json").read_text(encoding="utf-8")),
    "weapons": json.loads((ROOT / "Data" / "DT_Weapons.json").read_text(encoding="utf-8")),
    "enemies": json.loads((ROOT / "Data" / "DT_Enemies.json").read_text(encoding="utf-8")),
    "artifacts": json.loads((ROOT / "Data" / "DT_Artifacts.json").read_text(encoding="utf-8")),
    "jobs": json.loads((ROOT / "Data" / "DT_JobLineages.json").read_text(encoding="utf-8")),
    "guide": json.loads((ROOT / "Data" / "DT_GuideDialogue.json").read_text(encoding="utf-8")),
}

EMBED = [
    ("../Assets/Backgrounds/BG_MainMenu_StormyArchipelago.png", 1280, 74),
    ("../Assets/Portraits/T_NPC_JuanBungo_16Bit.png", 96, 78),
    ("../Assets/Tilesets/TS_Act1_SEA_ArchipelagoRuins.png", 480, 72),
    ("../Assets/Tilesets/TS_Act2_Clockwork_Fortress.png", 480, 72),
    ("../Assets/UI/UI_DarkGothic_HUD_Sheet.png", 480, 72),
    ("../Assets/Sprites/SS_Player_Core_80Frames.png", 480, 72),
]


def data_uri(rel, width, quality):
    path = ROOT / "Assets" / rel.split("../Assets/")[1]
    with Image.open(path) as im:
        ratio = width / im.width
        small = im.convert("RGB").resize((width, max(1, int(im.height * ratio))), Image.LANCZOS)
        buf = io.BytesIO()
        small.save(buf, "JPEG", quality=quality, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


for rel, width, quality in EMBED:
    src = f'src="{rel}"'
    assert src in html, f"marker missing: {src}"
    html = html.replace(src, f'src="{data_uri(rel, width, quality)}"')

marker = "/*__INLINE_DATA__*/null"
assert marker in html, "marker missing from index.html"
html = html.replace(marker, json.dumps(data, ensure_ascii=False))
assert "__INLINE_DATA__" not in html, "marker not fully replaced"

out = ROOT / "TidesOfIron_Prototype.html"
out.write_text(html, encoding="utf-8")
print(f"Wrote {out.name} ({out.stat().st_size / 1024:.0f} KB) — data + 6 art embeds inlined")
