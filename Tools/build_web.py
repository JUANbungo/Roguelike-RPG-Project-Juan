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
    "gf_skin.png", "gf_hair1.png", "gf_sword.png",
    "gf_dress_green.png", "gf_dress_red.png", "gf_dress_purple.png", "gf_dress_blue.png",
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
:root {
  --ink:#0a0b10; --panel:#12101a; --panel2:#181522; --edge:#3a2f47;
  --gold:#c9a13b; --gold-hi:#f0d488; --blood:#8e2437; --blood-hi:#d5465c;
  --bone:#e9e2d0; --dim:#8f8878; --violet:#8d5bd8; --spectra:#57d7c0;
}
* { box-sizing:border-box; margin:0; padding:0; }
html, body { height:100%; }
body { background:var(--ink); color:var(--bone);
  font-family:'Segoe UI','Helvetica Neue',Arial,sans-serif;
  display:flex; align-items:center; justify-content:center; min-height:100vh; }
#game-root { width:min(98vw, 1220px); position:relative; }
.screen { display:none; flex-direction:column; gap:14px; padding:26px;
  background:
    radial-gradient(120% 90% at 50% 0%, rgba(142,36,55,0.10), transparent 55%),
    radial-gradient(120% 120% at 50% 110%, rgba(141,91,216,0.10), transparent 60%),
    linear-gradient(180deg, var(--panel) 0%, #0c0a12 100%);
  border:1px solid var(--edge);
  outline:1px solid rgba(201,161,59,0.25); outline-offset:-6px;
  box-shadow:0 24px 70px rgba(0,0,0,0.65), inset 0 0 80px rgba(0,0,0,0.5); }
h1, h2 { font-family:Georgia,'Times New Roman',serif; font-weight:normal; }
h1 { color:var(--gold-hi); font-size:40px; letter-spacing:6px; text-align:center;
  text-shadow:0 0 26px rgba(201,161,59,0.35), 0 2px 0 #5a4413, 0 4px 14px rgba(0,0,0,0.8); }
h1 span { color:var(--dim); font-size:22px; letter-spacing:2px; font-style:italic; }
h2 { color:var(--gold); font-size:17px; letter-spacing:3px;
  border-bottom:1px solid rgba(201,161,59,0.3); padding-bottom:6px; }
.subtitle { text-align:center; color:var(--dim); font-size:13px; letter-spacing:1px; }
.menu-btn { display:block; width:300px; margin:9px auto; padding:13px;
  background:linear-gradient(180deg, #1d1826, #141019); color:var(--gold-hi);
  border:1px solid var(--gold); border-radius:2px;
  font-family:Georgia,serif; font-size:16px; letter-spacing:3px; cursor:pointer;
  box-shadow:inset 0 0 18px rgba(201,161,59,0.08), 0 3px 10px rgba(0,0,0,0.6);
  transition:all 0.15s; }
.menu-btn:hover { background:linear-gradient(180deg, #3a2c14, #241a08); color:#fff3d6;
  border-color:var(--gold-hi); box-shadow:0 0 22px rgba(201,161,59,0.4); transform:translateY(-1px); }
.hint { color:var(--dim); font-size:11.5px; text-align:center; line-height:1.8; letter-spacing:0.5px; }
.credits { color:var(--gold); font-size:11px; text-align:center; margin-top:12px; letter-spacing:2px;
  font-family:Georgia,serif; }
.version { color:#5c5546; font-size:10px; text-align:center; margin-top:6px; letter-spacing:2px; }
.panel { border:1px solid var(--edge); padding:14px; background:var(--panel2);
  box-shadow:inset 0 0 30px rgba(0,0,0,0.45); }
.stat-row { display:flex; align-items:center; gap:10px; padding:6px 0; }
.stat-name { width:70px; color:var(--gold); font-size:13px; letter-spacing:2px; font-family:Georgia,serif; }
.stat-value { width:34px; text-align:center; font-size:16px; color:var(--bone);
  border-bottom:1px solid var(--edge); }
.stat-btn { width:30px; height:30px; background:#1d1826; color:var(--bone);
  border:1px solid var(--edge); cursor:pointer; font-size:15px; border-radius:2px; }
.stat-btn:hover { border-color:var(--gold); color:var(--gold-hi); }
.lineage-btn { padding:8px 10px; margin:3px; background:#1d1826; color:var(--bone);
  border:1px solid var(--edge); cursor:pointer; font-size:11px; border-radius:2px; }
.lineage-btn.selected { border-color:var(--gold); color:var(--gold-hi); background:#241a08; }
.lineage-btn:hover { border-color:var(--blood-hi); }
#shrine-jobs { display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; }
.job-btn { padding:12px 8px; background:linear-gradient(180deg, #1d1826, #141019);
  color:var(--bone); border:1px solid var(--edge); cursor:pointer; border-radius:2px;
  transition:all 0.12s; }
.job-btn:hover { border-color:var(--blood-hi); transform:translateY(-1px); }
.job-btn.selected { border-color:var(--gold); background:#241a08;
  box-shadow:0 0 14px rgba(201,161,59,0.25); }
.job-name { font-family:Georgia,serif; font-size:14px; letter-spacing:2px; color:var(--gold-hi); }
.job-btn.selected .job-name { color:#fff3d6; }
.job-sub { font-size:10px; color:var(--dim); margin-top:4px; letter-spacing:0.4px; }
.step-label { color:#6d6455; font-size:10px; letter-spacing:3px; font-family:Georgia,serif; }
.look-group { display:flex; gap:6px; flex-wrap:wrap; }
.look-btn { padding:6px 12px; background:#1d1826; color:var(--bone);
  border:1px solid var(--edge); cursor:pointer; font-size:10.5px; letter-spacing:1px;
  min-width:34px; border-radius:2px; }
.look-btn.selected { border-color:var(--gold); color:var(--gold-hi); background:#241a08; }
.look-btn:hover { border-color:var(--blood-hi); }
#shop { display:none; position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
  z-index:60; flex-direction:column; align-items:center; width:min(94%, 600px);
  background:linear-gradient(180deg, #17131f, #0d0b12);
  border:1px solid var(--gold); outline:1px solid rgba(201,161,59,0.2); outline-offset:-5px;
  padding:22px; box-shadow:0 30px 90px rgba(0,0,0,0.85); }
#shop h2 { border:none; margin:0 0 4px; }
#shop-head { display:flex; align-items:center; gap:14px; margin-bottom:8px; }
#shop-portrait { width:72px; height:72px; image-rendering:pixelated;
  border:1px solid var(--gold); background:#0d0b12; }
#shop-gold { color:var(--gold-hi); font-size:15px; letter-spacing:1px; margin-bottom:12px;
  font-family:Georgia,serif; }
#shop-items { display:grid; grid-template-columns:1fr 1fr; gap:10px; width:100%; }
.shop-item { white-space:pre-line; text-align:left; padding:11px; background:#1d1826;
  color:var(--bone); border:1px solid var(--edge); cursor:pointer; font-size:11.5px;
  line-height:1.45; border-radius:2px; transition:border-color 0.12s; }
.shop-item:hover:not(:disabled) { border-color:var(--gold); }
.shop-item:disabled { opacity:0.35; cursor:not-allowed; }
select, input[type=text] { background:#1d1826; color:var(--bone); border:1px solid var(--edge);
  padding:7px; font-family:inherit; width:100%; font-size:12px; border-radius:2px; }
.affinity { color:var(--gold); font-size:12px; min-height:16px; }
.path { color:var(--spectra); font-size:12px; min-height:16px; }
#shrine-tutorial { color:#c8c2b4; font-size:12.5px; font-style:italic; min-height:40px;
  line-height:1.6; }
#shrine-commit { display:block; width:100%; padding:15px;
  background:linear-gradient(180deg, #4a3a12, #2a1f06); color:var(--gold-hi);
  border:1px solid var(--gold); font-family:Georgia,serif; font-size:17px;
  letter-spacing:3px; cursor:pointer; font-weight:bold; border-radius:2px;
  transition:all 0.15s; }
#shrine-commit:hover { background:linear-gradient(180deg, #6a5218, #3a2b0a);
  box-shadow:0 0 26px rgba(201,161,59,0.45); }
#menu { padding:0; border:none; outline:none; box-shadow:none; background:var(--ink);
  align-items:center; justify-content:center; min-height:560px; position:relative; overflow:hidden; }
#menu-canvas { position:absolute; inset:0; width:100%; height:100%;
  image-rendering:pixelated; }
.menu-content { position:relative; z-index:2; width:100%; display:flex; flex-direction:column;
  align-items:center; gap:4px; padding:30px 0;
  background:linear-gradient(180deg, rgba(10,11,16,0.72) 0%, rgba(10,11,16,0.25) 45%, rgba(10,11,16,0.78) 100%); }
.menu-rule { color:var(--blood-hi); font-size:15px; letter-spacing:12px; margin-bottom:6px; }
#arena-wrap { position:relative; }
#arena-canvas { display:block; width:100%; background:#0e1018;
  border:1px solid var(--edge); outline:1px solid rgba(201,161,59,0.18); outline-offset:-4px;
  image-rendering:pixelated; cursor:crosshair; }
#hud { position:absolute; top:8px; left:10px; right:10px; pointer-events:none; }
#room-label { color:var(--gold-hi); font-size:15px; font-family:Georgia,serif; letter-spacing:2px;
  text-shadow:0 2px 6px rgba(0,0,0,0.9); }
#wave-label { color:#c8c2b4; font-size:11px; margin-top:2px; max-width:640px;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#hud-hp { width:220px; height:16px; margin-top:6px; }
#hud-hp-text { font-size:11px; color:var(--bone); }
#hud-weapon { color:var(--gold); font-size:11px; margin-top:3px; }
#hud-combo { position:absolute; top:8px; left:38%; color:#45d9fa; font-size:15px;
  font-family:Georgia,serif; letter-spacing:2px; text-shadow:0 0 14px rgba(69,217,250,0.7); }
#next-room { position:absolute; top:44%; left:38%; padding:14px 26px; display:none;
  background:linear-gradient(180deg, #4a3a12, #2a1f06); color:var(--gold-hi);
  border:1px solid var(--gold); cursor:pointer; font-family:Georgia,serif;
  font-size:15px; letter-spacing:2px; border-radius:2px; }
#run-overlay { position:absolute; inset:0; display:none; align-items:center;
  justify-content:center; text-align:center; background:rgba(8,6,12,0.92);
  color:var(--blood-hi); font-size:18px; line-height:1.9; white-space:pre-line;
  cursor:pointer; font-family:Georgia,serif; letter-spacing:2px; }
#hotbar { display:flex; gap:8px; margin-top:10px; justify-content:center; }
.hotbar-btn { width:48px; height:48px; background:linear-gradient(180deg, #1d1826, #141019);
  color:var(--bone); border:1px solid var(--edge); cursor:pointer; font-size:15px;
  border-radius:3px; transition:all 0.12s; }
.hotbar-btn:disabled { color:#5a5244; }
.hotbar-btn:not(:disabled):hover { border-color:var(--gold); color:var(--gold-hi); }
#guide-box { display:none; align-items:center; gap:12px; margin-top:12px;
  border:1px solid var(--gold); background:linear-gradient(180deg, #17131f, #0d0b12);
  padding:10px 14px; box-shadow:0 8px 30px rgba(0,0,0,0.6); }
#guide-portrait { width:64px; height:64px; flex:none; image-rendering:pixelated;
  background:#0d0b12; border:1px solid var(--edge); }
#guide-text { font-size:12.5px; line-height:1.55; color:#e0dac8; font-style:italic; }
.controls { color:var(--dim); font-size:11px; text-align:center; letter-spacing:0.5px; }
#load-bar { width:360px; height:12px; margin:10px auto; accent-color:var(--gold); }
#load-status { color:var(--dim); font-size:12px; min-height:16px; text-align:center;
  letter-spacing:1px; font-style:italic; }
.load-rune { text-align:center; color:var(--blood-hi); font-size:22px; letter-spacing:8px;
  animation:pulse 1.6s ease-in-out infinite; }
@keyframes pulse { 0%,100% { opacity:0.35; } 50% { opacity:1; } }
#story-text { color:#e0dac8; font-size:15px; line-height:2; max-width:660px;
  margin:0 auto; text-align:center; min-height:140px; font-family:Georgia,serif; }
#story-next { display:block; margin:16px auto 0; padding:11px 32px;
  background:linear-gradient(180deg, #1d1826, #141019); color:var(--gold-hi);
  border:1px solid var(--gold); font-family:Georgia,serif; font-size:14px;
  letter-spacing:2px; cursor:pointer; border-radius:2px; }
#story-next:hover { background:linear-gradient(180deg, #3a2c14, #241a08); }
#card-overlay { position:fixed; inset:0; display:none; align-items:center;
  justify-content:center; flex-direction:column; gap:22px; z-index:50;
  background:radial-gradient(80% 60% at 50% 40%, rgba(30,12,40,0.92), rgba(6,5,10,0.96)); }
#card-overlay h2 { font-size:24px; letter-spacing:4px; }
#card-row { display:flex; gap:20px; }
.card { width:210px; padding:20px 16px; background:linear-gradient(180deg, #1a1524, #100d18);
  border:1px solid var(--edge); cursor:pointer; transition:all 0.15s; border-radius:3px;
  box-shadow:0 10px 30px rgba(0,0,0,0.6); }
.card:hover { transform:translateY(-4px); box-shadow:0 0 30px rgba(201,161,59,0.25); }
.card-art { font-size:30px; text-align:center; margin-bottom:8px;
  text-shadow:0 0 18px currentColor; }
.card-kind { font-size:9px; letter-spacing:3px; text-align:center; margin-bottom:10px;
  font-family:Georgia,serif; opacity:0.85; }
.card-name { color:var(--gold-hi); font-size:14px; letter-spacing:1px; margin-bottom:10px;
  text-align:center; font-family:Georgia,serif; }
.card-desc { color:var(--dim); font-size:12px; line-height:1.55; text-align:center; }
</style>
</head>
<body>
<div id="game-root">

  <div id="loading" class="screen" style="display:flex; align-items:center; justify-content:center;">
    <div class="load-rune">&#10022; &#10022; &#10022;</div>
    <h1>TIDES <span>of</span> IRON <span>&amp;</span> SPIRIT</h1>
    <div class="subtitle">forging the gothic world &mdash; every sprite loaded before you step in</div>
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
    <canvas id="menu-canvas" width="1120" height="560"></canvas>
    <div class="menu-content">
      <div class="menu-rule">&#10022;&#10022;&#10022;</div>
      <h1>TIDES <span>of</span> IRON <span>&amp;</span> SPIRIT</h1>
      <div class="subtitle">A dark-gothic side-scrolling action-roguelike of Southeast Asian spirits vs the Ironclad League</div>
      <button id="menu-new" class="menu-btn">&#9876; NEW WANDERER</button>
      <button id="menu-continue" class="menu-btn">CONTINUE</button>
      <button id="menu-story" class="menu-btn">THE PROPHECY</button>
      <div class="hint">A/D or &larr;/&rarr; move &middot; Space/W jump &middot; S+Space drop through platforms<br>
        J/Z attack &middot; K/X heavy attack &middot; 1&ndash;6 skills &middot; Q swap &middot; Shift dodge &middot; E talk<br>
        Survive 10 waves per stage &middot; 13 stages &middot; pick a blessing card every level-up</div>
      <div class="credits">Created &amp; Directed by John Albert Datu</div>
      <div class="version">v3.2 &mdash; GRIMFORGE EDITION &middot; MALE &amp; FEMALE VESSELS &middot; GANDALF ART ONLY</div>
    </div>
  </div>

  <div id="shrine" class="screen">
    <h2>CHARACTER CREATION &mdash; THE SHRINE OF OATHS</h2>
    <div class="panel">
      <div class="step-label">STEP 1 &mdash; CHOOSE YOUR JOB</div>
      <div id="shrine-jobs" style="margin:10px 0 4px;"></div>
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
      <div class="step-label">STEP 3 &mdash; CHOOSE YOUR VESSEL</div>
      <div style="display:flex; gap:18px; align-items:flex-start; margin-top:10px; flex-wrap:wrap;">
        <canvas id="look-preview" width="120" height="144" style="width:120px; height:144px; image-rendering:pixelated; border:1px solid var(--edge); background:#0d0b12;"></canvas>
        <div style="flex:1; min-width:260px;">
          <div style="font-size:11px; color:var(--dim); margin-bottom:6px;">GENDER</div>
          <div id="look-gender" class="look-group"></div>
          <div class="hint" style="text-align:left; margin-top:10px;">Bawat vessel ay kumpletong Gandalf rig &mdash; walk, attack, at idle animations.</div>
        </div>
      </div>
    </div>
    <div class="shrine-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
      <div class="panel">
        <div class="step-label">STEP 4 &mdash; LINEAGE (oath of blood)</div>
        <div id="shrine-lineages" style="margin-top:6px;"></div>
      </div>
      <div class="panel">
        <h2>ARMAMENTS</h2>
        <div style="margin-bottom:6px; font-size:11px; color:var(--dim);">Primary weapon</div>
        <select id="shrine-primary"></select>
        <div style="margin:8px 0 6px; font-size:11px; color:var(--dim);">Holstered weapon (Hybrid only)</div>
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
    <div class="controls">A/D move &middot; Space jump &middot; S+Space drop &middot; J/Z attack &middot; K/X heavy &middot; 1&ndash;6 skills &middot; Q swap &middot; Shift dodge &middot; E talk</div>
    <div id="guide-box">
      <canvas id="guide-portrait" width="64" height="64"></canvas>
      <div id="guide-text"></div>
    </div>
    <div id="shop">
      <h2>THE WANDERING TIDE SHOP</h2>
      <div id="shop-head">
        <canvas id="shop-portrait" width="72" height="72"></canvas>
        <div id="shop-gold"></div>
      </div>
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
