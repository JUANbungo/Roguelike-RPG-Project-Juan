import json
from pathlib import Path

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

marker = "/*__INLINE_DATA__*/null"
assert marker in html, "marker missing from index.html"
html = html.replace(marker, json.dumps(data, ensure_ascii=False))
assert "__INLINE_DATA__" not in html, "marker not fully replaced"

out = ROOT / "TidesOfIron_Prototype.html"
out.write_text(html, encoding="utf-8")
print(f"Wrote {out.name} ({out.stat().st_size / 1024:.0f} KB)")
