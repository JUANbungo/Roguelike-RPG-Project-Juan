import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

html = (ROOT / "Prototype" / "index.html").read_text(encoding="utf-8")

data = {
    "skills": json.loads((ROOT / "Data" / "DT_JobSkills.json").read_text(encoding="utf-8")),
    "weapons": json.loads((ROOT / "Data" / "DT_Weapons.json").read_text(encoding="utf-8")),
}

marker = "/*__INLINE_DATA__*/null"
assert marker in html, "inline data marker missing from index.html"
html = html.replace(marker, json.dumps(data, ensure_ascii=False))

assert "__INLINE_DATA__" not in html, "marker not fully replaced"

out = ROOT / "TidesOfIron_Prototype.html"
out.write_text(html, encoding="utf-8")
print("Wrote", out, f"({out.stat().st_size} bytes)")
