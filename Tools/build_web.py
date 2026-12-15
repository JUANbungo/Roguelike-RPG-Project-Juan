#!/usr/bin/env python3
"""Build the self-contained browser game: TidesOfIronAndSpirit.html.

Embeds all Data/*.json tables plus web/rules.js and web/game.js into one
HTML file that runs offline with a double-click (no server, no engine).
Usage: python3 Tools/build_web.py
"""

import base64
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSET_DIR = ROOT / "Assets" / "gandalf"
ASSET_FILES = [
    "g_skin.png",
    "g_shirt_green.png", "g_shirt_orange.png", "g_shirt_purple.png", "g_shirt_blue.png",
    "g_pants_green.png", "g_pants_orange.png", "g_pants_purple.png", "g_pants_blue.png",
    "g_hair1.png", "g_hair2.png", "g_hair3.png", "g_hair4.png",
    "g_sword.png",
    "g_slime_green.png", "g_slime_blue.png", "g_slime_red.png",
    "g_ghost.png", "g_zombie.png", "g_orc.png", "g_demon.png", "g_devil.png",
    "g_stick.png", "g_chaperon.png",
    "bg_n1.png", "bg_n3.png", "bg_n5.png",
    "bg_a1.png", "bg_a3.png", "bg_a5.png",
    "bg_w1.png", "bg_w3.png", "bg_w5.png",
    "tile_floor.png",
]
TABLE_FILES = {
    "job_lineages": "DT_JobLineages.json",
    "weapons": "DT_Weapons.json",
    "enemies": "DT_Enemies.json",
    "artifacts": "DT_Artifacts.json",
    "job_skills": "DT_JobSkills.json",
    "roguelike_rooms": "DT_RoguelikeRooms.json",
    "tutorial_dialogue": "DT_TutorialDialogue.json",
    "guide_dialogue": "DT_GuideDialogue.json",
}

TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TIDES OF IRON &amp; SPIRIT</title>
<style>
:root { --jade:#27D99B; --amber:#E8922D; --violet:#B829E3; --obsidian:#11131A; }
* { box-sizing:border-box; margin:0; padding:0; }
body { background:var(--obsidian); color:#ECE6D9; font-family:'Courier New',monospace;
  display:flex; align-items:center; justify-content:center; min-height:100vh; }
#game-root { width:min(97vw, 1190px); }
.screen { display:none; flex-direction:column; gap:14px; padding:24px;
  border:1px solid #2a2f3d; background:#151824; border-radius:6px; }
h1 { color:var(--jade); font-size:30px; letter-spacing:3px; text-align:center; }
h2 { color:var(--amber); font-size:16px; letter-spacing:2px; }
.subtitle { text-align:center; color:#9aa0ad; font-size:12px; margin-bottom:8px; }
.menu-btn { display:block; width:280px; margin:8px auto; padding:12px;
  background:#1c2130; color:var(--jade); border:1px solid var(--jade);
  font-family:inherit; font-size:15px; letter-spacing:1px; cursor:pointer; }
.menu-btn:hover { background:var(--jade); color:var(--obsidian); }
.hint { color:#6d7482; font-size:11px; text-align:center; line-height:1.7; }
.credits { color:#4c5261; font-size:10px; text-align:center; margin-top:10px; }
.shrine-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
.panel { border:1px solid #2a2f3d; padding:12px; background:#191d2b; }
.stat-row { display:flex; align-items:center; gap:10px; padding:5px 0; }
.stat-name { width:64px; color:var(--jade); font-size:13px; }
.stat-value { width:30px; text-align:center; font-size:15px; }
.stat-btn { width:30px; height:30px; background:#1c2130; color:#ECE6D9;
  border:1px solid #3a4152; cursor:pointer; font-family:inherit; font-size:15px; }
.stat-btn:hover { border-color:var(--jade); }
.lineage-btn { padding:8px 10px; margin:3px; background:#1c2130; color:#ECE6D9;
  border:1px solid #3a4152; cursor:pointer; font-family:inherit; font-size:11px; }
.lineage-btn.selected { border-color:var(--jade); color:var(--jade); }
.lineage-btn:hover { border-color:var(--amber); }
#shrine-jobs { display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; }
.job-btn { padding:12px 6px; background:#1c2130; color:#ECE6D9; border:1px solid #3a4152;
  cursor:pointer; font-family:inherit; font-size:13px; letter-spacing:1px; }
.job-btn.selected { border-color:var(--jade); color:var(--jade); background:#1f2536; }
.job-btn:hover { border-color:var(--amber); }
.step-label { color:#6d7482; font-size:10px; letter-spacing:2px; }
.look-group { display:flex; gap:6px; flex-wrap:wrap; }
.look-btn { padding:6px 12px; background:#1c2130; color:#ECE6D9; border:1px solid #3a4152;
  cursor:pointer; font-family:inherit; font-size:11px; letter-spacing:1px; min-width:34px; }
.look-btn.selected { border-color:var(--jade); color:var(--jade); background:#1f2536; }
.look-btn:hover { border-color:var(--amber); }
#shop { display:none; position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
  z-index:60; flex-direction:column; align-items:center; width:min(92%, 560px);
  background:#141826; border:2px solid var(--amber); padding:20px; }
#shop h2 { margin:0 0 6px; color:var(--amber); }
#shop-gold { color:#f4d06f; font-size:14px; letter-spacing:1px; margin-bottom:10px; }
#shop-items { display:grid; grid-template-columns:1fr 1fr; gap:8px; width:100%; }
.shop-item { white-space:pre-line; text-align:left; padding:10px; background:#1c2130; color:#ECE6D9;
  border:1px solid #3a4152; cursor:pointer; font-family:inherit; font-size:11px; line-height:1.4; }
.shop-item:hover:not(:disabled) { border-color:var(--jade); }
.shop-item:disabled { opacity:0.4; cursor:not-allowed; }
select, input[type=text] { background:#1c2130; color:#ECE6D9; border:1px solid #3a4152;
  padding:6px; font-family:inherit; width:100%; font-size:12px; }
.affinity { color:var(--amber); font-size:12px; min-height:16px; }
.path { color:var(--jade); font-size:12px; min-height:16px; }
#shrine-tutorial { color:#c8c2b4; font-size:12px; font-style:italic; min-height:40px; line-height:1.5; }
#shrine-commit { display:block; width:100%; padding:14px; background:var(--jade);
  color:var(--obsidian); border:none; font-family:inherit; font-size:16px;
  letter-spacing:2px; cursor:pointer; font-weight:bold; }
#arena-wrap { position:relative; }
#arena-canvas { display:block; width:100%; background:#171921;
  border:1px solid #2a2f3d; image-rendering:pixelated; cursor:crosshair; }
#hud { position:absolute; top:8px; left:10px; right:10px; pointer-events:none; }
#room-label { color:var(--jade); font-size:15px; }
#wave-label { color:#c8c2b4; font-size:11px; margin-top:2px; max-width:640px;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#hud-hp { width:220px; height:16px; margin-top:6px; }
#hud-hp-text { font-size:11px; color:#ECE6D9; }
#hud-weapon { color:var(--amber); font-size:11px; margin-top:3px; }
#hud-combo { position:absolute; top:8px; left:38%; color:#45d9fa; font-size:15px; }
#next-room { position:absolute; top:44%; left:38%; padding:14px 26px; display:none;
  background:var(--jade); color:var(--obsidian); border:none; cursor:pointer;
  font-family:inherit; font-size:15px; letter-spacing:1px; }
#run-overlay { position:absolute; inset:0; display:none; align-items:center;
  justify-content:center; text-align:center; background:rgba(10,11,16,0.88);
  color:var(--jade); font-size:17px; line-height:1.8; white-space:pre-line; cursor:pointer; }
#hotbar { display:flex; gap:6px; margin-top:10px; justify-content:center; }
.hotbar-btn { width:48px; height:48px; background:#1c2130; color:#ECE6D9;
  border:1px solid #3a4152; cursor:pointer; font-family:inherit; font-size:15px; }
.hotbar-btn:disabled { color:#5a6070; }
.hotbar-btn:not(:disabled):hover { border-color:var(--amber); }
#guide-box { display:none; align-items:center; gap:12px; margin-top:12px;
  border:1px solid var(--jade); background:#191d2b; padding:10px 14px; }
#guide-portrait { width:52px; height:52px; flex:none; background:#0d0f16;
  border:1px solid #3a4152; display:flex; align-items:center; justify-content:center;
  font-size:26px; }
#guide-text { font-size:12px; line-height:1.5; color:#d8d2c4; font-style:italic; }
.controls { color:#6d7482; font-size:11px; }
#load-bar { width:340px; height:14px; margin:6px auto; }
#load-status { color:#9aa0ad; font-size:12px; min-height:16px; text-align:center; }
#story-text { color:#d8d2c4; font-size:14px; line-height:1.8; max-width:640px;
  margin:0 auto; text-align:center; min-height:130px; }
#story-next { display:block; margin:14px auto 0; padding:10px 30px;
  background:#1c2130; color:var(--amber); border:1px solid var(--amber);
  font-family:inherit; font-size:14px; letter-spacing:1px; cursor:pointer; }
#story-next:hover { background:var(--amber); color:var(--obsidian); }
#card-overlay { position:fixed; inset:0; display:none; align-items:center;
  justify-content:center; flex-direction:column; gap:18px; z-index:50;
  background:rgba(10,11,16,0.92); }
#card-overlay h2 { font-size:22px; }
#card-row { display:flex; gap:18px; }
.card { width:200px; padding:18px 16px; background:#191d2b; border:1px solid #3a4152;
  cursor:pointer; transition:border-color 0.15s; }
.card:hover { border-color:var(--jade); background:#1f2536; }
.card-name { color:var(--jade); font-size:14px; letter-spacing:1px; margin-bottom:10px; }
.card-desc { color:#9aa0ad; font-size:12px; line-height:1.5; }
</style>
</head>
<body>
<div id="game-root">

  <div id="loading" class="screen" style="display:flex; align-items:center; justify-content:center;">
    <h1>TIDES OF IRON &amp; SPIRIT</h1>
    <div class="subtitle">forging the 8-bit world from pure code &mdash; no image downloads</div>
    <progress id="load-bar" max="100" value="0"></progress>
    <div id="load-status">Waking the forge ...</div>
  </div>

  <div id="story" class="screen">
    <h2>THE PROPHECY OF THE VIOLET THRONE</h2>
    <div id="story-text"></div>
    <button id="story-next">NEXT &raquo;</button>
  </div>

  <div id="card-overlay">
    <h2>THE TIDE OFFERS A BLESSING &mdash; CHOOSE ONE</h2>
    <div id="card-row"></div>
  </div>

  <div id="menu" class="screen">
    <h1>TIDES OF IRON &amp; SPIRIT</h1>
    <div class="subtitle">A dark-gothic 8-bit 2.5D action-roguelike RPG of Southeast Asian spirits vs the Ironclad League</div>
    <button id="menu-new" class="menu-btn">&#9876; CREATE CHARACTER</button>
    <button id="menu-continue" class="menu-btn">CONTINUE</button>
    <button id="menu-story" class="menu-btn">THE PROPHECY</button>
    <div class="hint">A/D or &larr;/&rarr; move &middot; Space/W jump &middot; S+Space drop through platforms<br>
      J/Z attack &middot; K/X heavy attack &middot; 1&ndash;6 skills &middot; Q swap &middot; Shift dodge &middot; E talk<br>
      Survive 10 waves per stage &middot; 13 stages &middot; pick a blessing card every level-up</div>
    <div class="credits">Created &amp; Directed by John Albert Datu</div>
    <div class="hint" style="opacity:0.55; font-size:10px;">v3.0 &mdash; MAPLEFORGE EDITION &middot; SIDESCROLL PLATFORMER &middot; GANDALF ART ONLY</div>
  </div>

  <div id="shrine" class="screen">
    <h2>CHARACTER CREATION &mdash; THE SHRINE OF OATHS</h2>
    <div class="panel">
      <div class="step-label">STEP 1 &mdash; CHOOSE YOUR JOB</div>
      <div id="shrine-jobs" style="margin:8px 0 4px;"></div>
    </div>
    <div class="panel">
      <div class="step-label">STEP 2 &mdash; MANAGE YOUR STATS</div>
      <div class="stat-row" style="margin-top:8px;"><span class="stat-name">NAME</span>
        <input type="text" id="shrine-name" maxlength="20" style="width:200px"></div>
      <div id="shrine-stats"></div>
      <div id="shrine-budget" class="affinity"></div>
      <div id="shrine-path" class="path"></div>
    </div>
    <div class="panel">
      <div class="step-label">STEP 3 &mdash; YOUR LOOK (hair &middot; eyes &middot; costume)</div>
      <div style="display:flex; gap:16px; align-items:flex-start; margin-top:8px; flex-wrap:wrap;">
        <canvas id="look-preview" width="80" height="96" style="width:80px; height:96px; image-rendering:pixelated; border:1px solid #2b3247; background:#141826;"></canvas>
        <div style="flex:1; min-width:260px;">
          <div style="font-size:11px; color:#9aa0ad; margin-bottom:4px;">HAIRSTYLE</div>
          <div id="look-hair" class="look-group"></div>
          <div style="font-size:11px; color:#9aa0ad; margin:8px 0 4px;">EYE COLOR</div>
          <div id="look-eyes" class="look-group"></div>
          <div style="font-size:11px; color:#9aa0ad; margin:8px 0 4px;">COSTUME</div>
          <div id="look-costume" class="look-group"></div>
        </div>
      </div>
    </div>
    <div class="shrine-grid">
      <div class="panel">
        <div class="step-label">STEP 4 &mdash; LINEAGE (oath of blood)</div>
        <div id="shrine-lineages" style="margin-top:6px;"></div>
      </div>
      <div class="panel">
        <h2>ARMAMENTS</h2>
        <div style="margin-bottom:6px; font-size:11px; color:#9aa0ad;">Primary weapon</div>
        <select id="shrine-primary"></select>
        <div style="margin:8px 0 6px; font-size:11px; color:#9aa0ad;">Holstered weapon (Hybrid only)</div>
        <select id="shrine-holstered"></select>
        <div id="shrine-affinity" class="affinity" style="margin-top:8px;"></div>
      </div>
    </div>
    <div class="panel">
      <div id="shrine-tutorial"></div>
      <button id="shrine-tutorial-next" class="stat-btn" style="width:auto; padding:4px 10px; margin-top:6px;">Next tip &raquo;</button>
    </div>
    <button id="shrine-commit">SEAL OATH &mdash; ENTER THE ARCHIPELAGO</button>
  </div>

  <div id="arena" class="screen">
    <div id="arena-wrap">
      <canvas id="arena-canvas" width="1120" height="560"></canvas>
      <div id="hud">
        <div id="room-label"></div>
        <div id="wave-label"></div>
        <progress id="hud-hp" max="100" value="100"></progress>
        <div id="hud-hp-text"></div>
        <div id="hud-weapon"></div>
      </div>
      <div id="hud-combo"></div>
      <button id="next-room">ENTER NEXT ROOM</button>
      <div id="run-overlay"></div>
    </div>
    <div id="hotbar"></div>
    <div class="controls">A/D move &middot; Space jump &middot; J/Z attack &middot; K/X heavy &middot; Q swap &middot; 1&ndash;6 skills</div>
    <div id="guide-box">
      <div id="guide-portrait">&#129497;</div>
      <div id="guide-text"></div>
    </div>
    <div id="shop">
      <h2>THE WANDERING TIDE SHOP</h2>
      <div id="shop-gold"></div>
      <div id="shop-items"></div>
      <div class="hint" style="margin-top:8px;">The tide opens its stalls only after a stage boss falls. Spend well, wanderer.</div>
      <button id="shop-close" class="stat-btn" style="width:auto; padding:6px 14px; margin-top:10px;">CONTINUE TO NEXT STAGE &raquo;</button>
    </div>
  </div>

</div>
<script>window.__TIDES_DATA__ = __DATA__;</script>
<script>window.__TIDES_ASSETS__ = __ASSETS__;</script>
<script>window.__TIDES_ASSET_META__ = __META__;</script>
<script>__RULES__</script>
<script>__GAME__</script>
</body>
</html>
"""


def main() -> int:
    data = {}
    for key, filename in TABLE_FILES.items():
        path = ROOT / "Data" / filename
        data[key] = json.loads(path.read_text(encoding="utf-8"))

    rules_js = (ROOT / "web" / "rules.js").read_text(encoding="utf-8")
    game_js = (ROOT / "web" / "game.js").read_text(encoding="utf-8")
    for name, source in (("rules.js", rules_js), ("game.js", game_js)):
        if "</script" in source:
            print(f"error: {name} contains a literal </script> sequence")
            return 1

    assets = {}
    for name in ASSET_FILES:
        path = ASSET_DIR / name
        if not path.exists():
            continue
        mime = "image/png" if name.endswith(".png") else "image/jpeg"
        encoded = base64.b64encode(path.read_bytes()).decode("ascii")
        assets[path.stem] = f"data:{mime};base64,{encoded}"
    meta = {}

    html = (TEMPLATE
            .replace("__DATA__", json.dumps(data, ensure_ascii=False))
            .replace("__ASSETS__", json.dumps(assets))
            .replace("__META__", json.dumps(meta))
            .replace("__RULES__", rules_js)
            .replace("__GAME__", game_js))

    out = ROOT / "TidesOfIronAndSpirit.html"
    out.write_text(html, encoding="utf-8")
    size_kb = out.stat().st_size / 1024
    rows = sum(len(v) for v in data.values())
    print(f"Built {out.name} ({size_kb:.0f} KB, {rows} data rows, 8 tables, "
          f"{len(assets)} embedded GandalfHardcore art layers)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
