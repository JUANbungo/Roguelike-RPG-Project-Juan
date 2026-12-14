"use strict";
/* Headless smoke test: runs the real game boot + arena logic under a minimal
 * DOM stub in Node. Catches null-element crashes and logic errors without a
 * browser. Run: node tests/smoke_dom.js */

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

const elements = new Map();
for (const screenId of ["menu", "shrine", "arena"]) elements.set(screenId, fakeElement(screenId));
const documentStub = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, fakeElement(id));
    return elements.get(id);
  },
  createElement() { return fakeElement("created"); },
  querySelectorAll(selector) {
    if (selector === ".screen") return ["menu", "shrine", "arena"].map((id) => elements.get(id));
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

step("boot()", () => Game.boot());

step("menu visible", () => {
  if (elements.get("menu").style.display !== "flex") throw new Error("menu not shown");
});

step("shrine build + refresh", () => {
  Game.openShrine();
  if (elements.get("shrine").style.display !== "flex") throw new Error("shrine not shown");
  if (!elements.get("shrine-budget").textContent.includes("40")) throw new Error("budget text wrong");
});

step("lineage select -> pure path", () => {
  const buttons = elements.get("shrine-lineages").children;
  if (buttons.length !== 8) throw new Error(`expected 8 Job1 buttons, got ${buttons.length}`);
  buttons[0].onclick();
  if (TIDES.State.isHybridPath !== false) throw new Error("single lineage should be pure");
});

step("second lineage -> hybrid path", () => {
  const buttons = elements.get("shrine-lineages").children;
  buttons[2].onclick();
  if (TIDES.State.isHybridPath !== true) throw new Error("two families should be hybrid");
});

step("commit shrine -> arena opens", () => {
  elements.get("shrine-commit").onclick();
  if (elements.get("arena").style.display !== "flex") throw new Error("arena not shown");
});

step("wave parsing (multi-wave room)", () => {
  const waves = Game.Arena.parseWaves("Wave 1: 2x Aswang Stalker. Wave 2: 1x Mambabarang Hexer.");
  if (waves.length !== 3 || waves[0] !== "Aswang Stalker") throw new Error(`got ${JSON.stringify(waves)}`);
});

step("wave parsing (boss room)", () => {
  const waves = Game.Arena.parseWaves("Boss: Bakunawa, the Moon-Devourer (E_Boss_Bakunawa), phase ladder.");
  if (waves.length !== 1 || !waves[0].includes("Bakunawa")) throw new Error(`got ${JSON.stringify(waves)}`);
});

step("wave parsing (elite room)", () => {
  const waves = Game.Arena.parseWaves("Elite: 1x White Sun Inquisitor + 1x Cog-Elephant War Engine. Reinforcement.");
  if (waves.length !== 2) throw new Error(`got ${JSON.stringify(waves)}`);
});

step("findEnemyRow", () => {
  const row = Game.Arena.findEnemyRow("Aswang Stalker");
  if (!row || !String(row.Name).length) throw new Error("row not found");
});

step("spawnWave + enemy physics tick", () => {
  Game.Arena.spawnWave();
  if (Game.Arena.enemies.length === 0) throw new Error("no enemies spawned");
  for (let i = 0; i < 120; i += 1) {
    for (const enemy of [...Game.Arena.enemies]) enemy.physics(1 / 60);
  }
});

step("enemy damage + armor + combo detonation", () => {
  const enemy = Game.Arena.enemies[0];
  if (!enemy) throw new Error("no enemy left to hit");
  enemy.applyStatus("Soaked");
  if (!enemy.statuses.Soaked) throw new Error("Soaked not applied");
  const dealt = enemy.takeDamage(20, "Lightning");
  if (enemy.statuses.Soaked) throw new Error("Soaked should be consumed");
  if (!(dealt > 20)) throw new Error(`combo should boost damage, got ${dealt}`);
});

step("enemy death -> died path", () => {
  const enemy = Game.Arena.enemies[0];
  if (enemy) {
    const before = Game.Arena.enemies.length;
    enemy.takeDamage(99999, "Physical");
    if (Game.Arena.enemies.length !== before - 1) throw new Error("death not processed");
  }
});

step("player attack (no crash, cooldown gated)", () => {
  Game.Arena.playerAttack(true);
  Game.Arena.playerAttack(false);
});

step("skill cast (no crash, cooldown set)", () => {
  Game.Arena.useSkill(0);
  if (!(Game.Arena.hotbarCooldowns[0] > 0)) throw new Error("cooldown not applied");
});

step("weapon swap (no crash)", () => Game.Arena.swapWeapons());

step("save roundtrip", () => {
  if (!TIDES.State.save()) throw new Error("save failed");
  const act = TIDES.State.currentAct;
  TIDES.State.currentAct = 99;
  if (!TIDES.State.load()) throw new Error("load failed");
  if (TIDES.State.currentAct !== act) throw new Error("act not restored");
});

console.log(failures === 0 ? "\nSMOKE TEST PASS" : `\n${failures} SMOKE FAILURES`);
process.exit(failures === 0 ? 0 : 1);
