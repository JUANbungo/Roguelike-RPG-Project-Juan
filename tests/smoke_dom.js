"use strict";
/* Headless smoke test for the 8-bit roguelike rebuild: runs the real boot,
 * forge, shrine, arena waves, combat, cards, and save flow under a minimal
 * DOM stub in Node. Run: node tests/smoke_dom.js */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

function fakeElement(id) {
  return {
    id,
    style: {},
    dataset: {},
    children: [],
    classList: { toggle() {}, add() {}, remove() {} },
    appendChild(child) { this.children.push(child); },
    addEventListener() {},
    removeEventListener() {},
    set textContent(v) { this._text = String(v); },
    get textContent() { return this._text === undefined ? "" : this._text; },
    set innerHTML(v) { this._html = String(v); this.children = []; },
    get innerHTML() { return this._html === undefined ? "" : this._html; },
    value: "",
    max: 0,
    disabled: false,
    title: "",
    getContext() {
      return new Proxy({}, { get: () => () => {}, set: () => true });
    },
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; },
  };
}

const SCREENS = ["loading", "menu", "shrine", "arena", "story"];
const elements = new Map();
for (const screenId of SCREENS) elements.set(screenId, fakeElement(screenId));
const documentStub = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, fakeElement(id));
    return elements.get(id);
  },
  createElement() { return fakeElement("created"); },
  querySelectorAll(selector) {
    if (selector === ".screen") return SCREENS.map((id) => elements.get(id));
    return [];
  },
  addEventListener() {},
};

const sandbox = {
  console,
  document: documentStub,
  setTimeout,
  clearTimeout,
  requestAnimationFrame() {},
  Math,
  JSON,
  performance,
};
sandbox.localStorage = {
  store: new Map(),
  setItem(key, value) { this.store.set(key, String(value)); },
  getItem(key) { return this.store.has(key) ? this.store.get(key) : null; },
  removeItem(key) { this.store.delete(key); },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.addEventListener = () => {};
sandbox.removeEventListener = () => {};

const TABLE_FILES = {
  job_lineages: "DT_JobLineages.json",
  weapons: "DT_Weapons.json",
  enemies: "DT_Enemies.json",
  artifacts: "DT_Artifacts.json",
  job_skills: "DT_JobSkills.json",
  roguelike_rooms: "DT_RoguelikeRooms.json",
  tutorial_dialogue: "DT_TutorialDialogue.json",
  guide_dialogue: "DT_GuideDialogue.json",
};
const data = {};
for (const [key, file] of Object.entries(TABLE_FILES)) {
  data[key] = JSON.parse(fs.readFileSync(path.join(ROOT, "Data", file), "utf8"));
}
sandbox.__TIDES_DATA__ = data;

const context = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, "web", "rules.js"), "utf8"), context, { filename: "rules.js" });
vm.runInContext(fs.readFileSync(path.join(ROOT, "web", "game.js"), "utf8"), context, { filename: "game.js" });

let failures = 0;
function step(label, fn) {
  try { fn(); console.log(`pass ${label}`); }
  catch (err) { failures += 1; console.log(`FAIL ${label}: ${err.stack}`); }
}

const TIDES = vm.runInContext("TIDES", context);
const Game = sandbox.TidesGame;

step("boot() starts on loading screen", () => {
  Game.boot();
  if (elements.get("loading").style.display !== "flex") throw new Error("loading not shown");
});

step("forge runAllSync finishes -> menu visible", () => {
  Game.Forge.runAllSync();
  if (!Game.Forge.finished) throw new Error("forge not finished");
  if (elements.get("menu").style.display !== "flex") throw new Error("menu not shown");
  if (!Game.Forge.sprites.player || !Object.keys(Game.Forge.sprites.enemies).length) throw new Error("sprites not forged");
});

step("story screen opens and clicks through to shrine", () => {
  Game.buildMenu();
  elements.get("menu-story").onclick();
  if (elements.get("story").style.display !== "flex") throw new Error("story not shown");
  if (!elements.get("story-text").textContent.length) throw new Error("story text empty");
  const next = elements.get("story-next");
  for (let i = 0; i < 5; i += 1) next.onclick();
  if (elements.get("story").style.display !== "none") throw new Error("story did not close after last paragraph");
  if (elements.get("menu").style.display !== "flex") throw new Error("story-from-menu should return to menu");
  elements.get("menu-new").onclick();
  for (let i = 0; i < 5; i += 1) next.onclick();
  if (elements.get("shrine").style.display !== "flex") throw new Error("new run should reach shrine through story");
});

step("shrine build + budget", () => {
  Game.openShrine();
  if (elements.get("shrine").style.display !== "flex") throw new Error("shrine not shown");
  if (!elements.get("shrine-budget").textContent.includes("40")) throw new Error("budget text wrong");
});

step("lineage select -> pure path flags", () => {
  const buttons = elements.get("shrine-lineages").children;
  const job1 = TIDES.Data.tables.job_lineages.filter((r) => r.Category === "Job1");
  if (buttons.length !== job1.length) throw new Error(`expected ${job1.length} Job1 buttons, got ${buttons.length}`);
  buttons[0].onclick();
  if (!TIDES.State.selectedJobNodes.length) throw new Error("lineage not selected");
});

step("job selection sets weapon, skill, stat preset", () => {
  const jobs = elements.get("shrine-jobs").children;
  if (jobs.length !== 6) throw new Error(`expected 6 job buttons, got ${jobs.length}`);
  jobs[0].onclick();
  if (TIDES.State.primaryWeaponId !== "W_Phil_Kampilan_RiverDatu") throw new Error("swordman weapon not set");
  jobs[2].onclick();
  if (TIDES.State.primaryWeaponId !== "W_VN_CoLoa_Crossbow") throw new Error("archer weapon not set");
  if (TIDES.State.unspentPoints !== 24) throw new Error(`expected 24 free points, got ${TIDES.State.unspentPoints}`);
  if (!elements.get("shrine-jobs").children[2].className.includes("selected")) throw new Error("archer not marked selected");
});

step("commit shrine -> arena opens + job skill equipped", () => {
  elements.get("shrine-commit").onclick();
  if (elements.get("arena").style.display !== "flex") throw new Error("arena not shown");
  if (!Game.Arena.running) throw new Error("arena not running");
  if (!Game.Arena.betweenWaves) throw new Error("betweenWaves not set");
  if (Game.Run.skills[0] !== "SKL_SEA_MuaTenThan") throw new Error(`archer starting skill missing: ${Game.Run.skills[0]}`);
});

step("parseWaves (wave list)", () => {
  const waves = Game.Arena.parseWaves("Wave 1: 2x Aswang Stalker. Wave 2: 1x Mambabarang Hexer.");
  if (waves.length !== 2) throw new Error(`expected 2 waves, got ${waves.length}`);
  const units = waves.reduce((n, w) => n + w.spawns.reduce((m, s) => m + s.count, 0), 0);
  if (units !== 3) throw new Error(`expected 3 spawn units, got ${units}`);
});

step("findEnemyRow", () => {
  const row = Game.Arena.findEnemyRow("Aswang Stalker");
  if (!row || !String(row.Name).length) throw new Error("row not found");
});

step("waves advance over ticks + combat ticks survive", () => {
  Game.Arena.player.hp = 1e9;
  for (let i = 0; i < 90; i += 1) Game.Arena.update(1 / 60);
  if (Game.Arena.wave !== 1) throw new Error(`wave should be 1, got ${Game.Arena.wave}`);
  if (Game.Arena.enemies.length === 0) throw new Error("no enemies spawned");
  for (let i = 0; i < 240; i += 1) Game.Arena.update(1 / 60);
  if (!Game.Arena.running) throw new Error("arena should keep running (player kept alive)");
  Game.Arena.player.hp = Game.Arena.player.maxHp;
});

step("combo: Soaked + Lightning > raw", () => {
  const enemy = Game.Arena.spawnEnemy("E_Aswang_Stalker", false);
  enemy.hp = 10000;
  enemy.statuses.Soaked = 5;
  const raw = 20;
  const dealt = Game.Arena.hitEnemy(enemy, raw, "Lightning");
  if (!(dealt > raw)) throw new Error(`combo should boost damage, got ${dealt}`);
  if (enemy.statuses.Soaked) throw new Error("Soaked should be consumed");
});

step("kill enemy grants xp", () => {
  const before = Game.Run.kills;
  const enemy = Game.Arena.spawnEnemy("E_Aswang_Stalker", false);
  Game.Arena.hitEnemy(enemy, 999999, "Physical");
  if (Game.Run.kills !== before + 1) throw new Error("kill not counted");
});

step("auto attack fires at nearby enemy", () => {
  Game.Arena.enemies = [];
  Game.Arena.paused = false;
  Game.Arena.player.hp = 1e9;
  Game.Arena.player.iframes = 0;
  const foe = Game.Arena.spawnEnemy("E_Aswang_Stalker", false);
  foe.x = Game.Arena.player.x + 80;
  foe.y = Game.Arena.player.y;
  foe.hp = foe.maxHp;
  const before = foe.hp;
  Game.Arena.normalCd = 0;
  Game.Arena.update(1 / 60);
  Game.Arena.paused = false;
  if (foe.hp >= before && Game.Run.kills === 0 && !Game.Arena.projectiles.length) {
    throw new Error("auto attack did not fire at nearby enemy");
  }
  Game.Arena.enemies = [];
});

step("player attack cooldown gating", () => {
  Game.Arena.paused = false;
  Game.Arena.aimX = 700;
  Game.Arena.aimY = 400;
  Game.Arena.normalCd = 0;
  Game.Arena.playerAttack(false);
  if (!(Game.Arena.normalCd > 0)) throw new Error("normal cooldown not set");
});

step("skill cast sets cooldown", () => {
  Game.Arena.paused = false;
  Game.Arena.hotbarCooldowns[0] = 0;
  Game.Arena.useSkill(0);
  if (!(Game.Arena.hotbarCooldowns[0] > 0)) throw new Error("cooldown not applied");
});

step("weapon swap (no crash)", () => Game.Arena.swapWeapons());

step("level-up -> card offer pauses, card click resumes", () => {
  Game.Arena.paused = false;
  elements.get("card-row").children.length = 0;
  Game.Arena.gainXp(5000);
  if (!Game.Arena.paused) throw new Error("game should pause on level-up");
  if (elements.get("card-overlay").style.display !== "flex") throw new Error("card overlay not shown");
  const cards = elements.get("card-row").children;
  if (cards.length !== 3) throw new Error(`expected 3 cards, got ${cards.length}`);
  cards[0].onclick();
  if (Game.Arena.paused) throw new Error("game should resume after card");
  if (elements.get("card-overlay").style.display === "flex") throw new Error("card overlay should hide");
});

step("Run save/load roundtrip", () => {
  Game.Run.stage = 7;
  Game.Run.level = 9;
  if (!Game.Run.save()) throw new Error("save failed");
  Game.Run.stage = 1;
  Game.Run.level = 1;
  if (!Game.Run.load()) throw new Error("load failed");
  if (Game.Run.stage !== 7 || Game.Run.level !== 9) throw new Error("run state not restored");
  Game.Run.clearSave();
  if (Game.Run.hasSave()) throw new Error("save not cleared");
});

step("derive() sane stats", () => {
  const d = Game.derive();
  if (!(d.maxHp > 50) || !(d.speed > 100) || !(d.crit >= 0 && d.crit <= 0.75)) {
    throw new Error(`bad derived stats: ${JSON.stringify(d)}`);
  }
});

step("draw() is headless-safe", () => {
  Game.Arena.draw();
});

console.log(failures === 0 ? "\nSMOKE TEST PASS" : `\n${failures} SMOKE FAILURES`);
process.exit(failures === 0 ? 0 : 1);
