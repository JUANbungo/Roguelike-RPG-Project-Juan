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
    getBoundingClientRect() { return { left: 0, top: 0, width: 1120, height: 560 }; },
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
  if (TIDES.State.unspentPoints !== 10) throw new Error(`expected 10 free points, got ${TIDES.State.unspentPoints}`);
  if (!elements.get("shrine-jobs").children[2].className.includes("selected")) throw new Error("archer not marked selected");
});

step("appearance: hair/eyes/costume buttons re-forge player sprite", () => {
  const hairs = elements.get("look-hair").children;
  if (hairs.length !== 4) throw new Error(`expected 4 hair buttons, got ${hairs.length}`);
  hairs[2].onclick();
  if (Game.Run.appearance.hair !== "mohawk") throw new Error("hair not set");
  if (!elements.get("look-preview")._canvasDrawn && elements.get("look-preview").width !== 120) {
    throw new Error("look preview not sized");
  }
  const eyes = elements.get("look-eyes").children;
  if (eyes.length !== 4) throw new Error(`expected 4 eye buttons, got ${eyes.length}`);
  eyes[1].onclick();
  if (Game.Run.appearance.eye !== "#e8922d") throw new Error("eye color not set");
  const costumes = elements.get("look-costume").children;
  if (costumes.length !== 4) throw new Error(`expected 4 costume buttons, got ${costumes.length}`);
  costumes[1].onclick();
  if (Game.Run.appearance.costume !== "mandirigma") throw new Error("costume not set");
  if (!Game.Forge.sprites.player) throw new Error("player sprite not re-forged");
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

step("slime enemies exist in data + wave pools", () => {
  const row = Game.Arena.findEnemyRow("E_Bog_Slime");
  if (!row || !String(row.Name).length) throw new Error("Bog Slime row missing");
  for (const id of ["E_Bog_Slime", "E_Abyss_Slime", "E_Cinder_Slime"]) {
    if (!Game.Arena.findEnemyRow(id)) throw new Error(`${id} missing`);
  }
  const pool = Game.Arena.wavePool();
  if (!pool.some((n) => /Slime/.test(n))) throw new Error("no slime in current wave pool");
});

step("stage builds platformer world (ground + floats + npc)", () => {
  const plats = Game.Arena.platforms;
  if (!plats.some((p) => p.ground && p.w >= 2000)) throw new Error("no ground strip");
  if (plats.filter((p) => !p.ground).length < 3) throw new Error("no floating platforms");
  if (!Game.Arena.npc) throw new Error("Juan Bungo NPC missing on stage 1");
});

step("platformer physics: gravity lands player on ground", () => {
  const A = Game.Arena;
  A.player.x = 1000;
  A.player.y = 300;
  A.player.vy = 0;
  A.player.onGround = false;
  for (let i = 0; i < 90; i += 1) A.update(1 / 60);
  if (A.player.y !== 488) throw new Error(`player should rest on ground 488, got ${A.player.y}`);
  if (!A.player.onGround) throw new Error("onGround flag not set");
});

step("jump launches player up, one-way platform catches", () => {
  const A = Game.Arena;
  A.paused = false;
  A.player.hp = 1e9;
  A.player.x = 400;
  A.player.y = 488;
  A.player.vy = 0;
  A.player.onGround = true;
  A.player.dropT = 0;
  A.keys.Space = true;
  A.update(1 / 60);
  A.keys.Space = false;
  if (!(A.player.vy < 0)) throw new Error("jump did not apply upward velocity");
  for (let i = 0; i < 240; i += 1) A.update(1 / 60);
  if (A.player.y !== 366) throw new Error(`player should rest on platform at 366, got ${A.player.y}`);
});

step("camera follows player and clamps to world", () => {
  const A = Game.Arena;
  A.player.x = 2000;
  for (let i = 0; i < 120; i += 1) A.update(1 / 60);
  if (A.cam < 0 || A.cam > A.platforms[0].w - 1120 + 1) throw new Error(`camera out of bounds: ${A.cam}`);
  if (!(A.cam > 500)) throw new Error(`camera should follow rightward, got ${A.cam}`);
});

step("waves advance over ticks + combat ticks survive", () => {
  const A = Game.Arena;
  A.player.hp = 1e9;
  A.player.iframes = 0;
  for (let i = 0; i < 120; i += 1) A.update(1 / 60);
  if (A.wave !== 1) throw new Error(`wave should be 1, got ${A.wave}`);
  if (A.enemies.length === 0) throw new Error("no enemies spawned");
  for (let i = 0; i < 240; i += 1) A.update(1 / 60);
  if (!A.running) throw new Error("arena should keep running (player kept alive)");
  A.player.hp = A.player.maxHp;
});

step("enemy walker patrols + chases with gravity", () => {
  const A = Game.Arena;
  A.enemies = [];
  A.autoAttack = false;
  A.paused = false;
  A.projectiles = [];
  A.betweenWaves = false;
  const foe = A.spawnEnemy("E_Aswang_Stalker", false);
  foe.x = 600;
  foe.y = 488;
  foe.vy = 0;
  A.player.x = 760;
  A.player.y = 488;
  const x0 = foe.x;
  for (let i = 0; i < 60; i += 1) A.update(1 / 60);
  if (foe.x <= x0) throw new Error("walker did not move toward player");
  if (foe.y !== 488) throw new Error(`walker should rest on ground, got ${foe.y}`);
  A.enemies = [];
  A.autoAttack = true;
});

step("slime enemy hops with gravity + animates", () => {
  const A = Game.Arena;
  A.enemies = [];
  A.autoAttack = false;
  A.paused = false;
  A.projectiles = [];
  A.betweenWaves = false;
  const slime = A.spawnEnemy("E_Bog_Slime", false);
  if (!slime || slime.skin.kind !== "slime") throw new Error("slime skin mapping broken");
  slime.x = 800;
  slime.y = 488;
  slime.vy = 0;
  slime.cd = 0;
  const y0 = slime.y;
  A.player.x = 1000;
  A.player.y = 488;
  A.player.vy = 0;
  let hopped = false;
  let rested = false;
  let minY = slime.y;
  for (let i = 0; i < 120; i += 1) {
    A.update(1 / 60);
    minY = Math.min(minY, slime.y);
    if (slime.y < y0 - 8) hopped = true;
    if (slime.onGround && slime.y === 488) rested = true;
  }
  A.autoAttack = true;
  if (!hopped) throw new Error(`slime never hopped (minY ${minY.toFixed(1)})`);
  if (!rested) throw new Error(`slime never rested on ground (final y ${slime.y.toFixed(1)})`);
  if (slime.y > 600 || slime.y < 400) throw new Error(`slime escaped the world (y ${slime.y.toFixed(1)})`);
  A.enemies = [];
});

step("ranged auto-attack fires aimed projectile", () => {
  const A = Game.Arena;
  A.enemies = [];
  A.paused = false;
  A.player.hp = 1e9;
  A.player.x = 300;
  A.player.y = 488;
  A.player.facing = 1;
  A.normalCd = 0;
  A.playerAttack(false);
  if (!A.projectiles.length) throw new Error("ranged job produced no projectile");
  A.projectiles = [];
  A.paused = false;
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

step("kill enemy grants xp + gold", () => {
  const before = Game.Run.kills;
  const goldBefore = Game.Run.gold;
  const enemy = Game.Arena.spawnEnemy("E_Aswang_Stalker", false);
  Game.Arena.hitEnemy(enemy, 999999, "Physical");
  if (Game.Run.kills !== before + 1) throw new Error("kill not counted");
  if (!(Game.Run.gold > goldBefore)) throw new Error("gold not granted on kill");
});

step("damage cap prevents one-hit deaths", () => {
  const hpBefore = Game.Arena.player.hp;
  Game.Arena.player.iframes = 0;
  Game.Arena.damagePlayer(99999, false);
  const loss = hpBefore - Game.Arena.player.hp;
  if (loss > Game.Arena.player.maxHp * 0.2) {
    throw new Error(`non-boss hit took ${Math.round(loss)} of ${Math.round(Game.Arena.player.maxHp)} maxHp`);
  }
});

step("telegraph: enemy windup stores dodgeable line", () => {
  const foe = Game.Arena.spawnEnemy("E_Aswang_Stalker", false);
  foe.cd = 0;
  foe.windup = 0;
  foe.telegraph = null;
  Game.Arena.player.x = foe.x + 100;
  Game.Arena.player.y = foe.y;
  for (let i = 0; i < 3; i += 1) Game.Arena.update(1 / 60);
  if (!foe.telegraph || typeof foe.telegraph.angle !== "number") throw new Error("telegraph line not created");
  if (!(foe.telegraph.width > 0)) throw new Error("telegraph width missing");
  Game.Arena.enemies = [];
});

step("mini-boss spawns on wave 5", () => {
  Game.Arena.enemies = [];
  Game.Arena.wave = 4;
  Game.Arena.spawnWave();
  const mini = Game.Arena.enemies.find((e) => e.isMini);
  if (!mini) throw new Error(`wave 5 has no mini-boss (${Game.Arena.enemies.length} enemies)`);
  if (!(mini.scale > 1)) throw new Error("mini-boss not scaled up");
  Game.Arena.enemies = [];
});

step("shop: stageClear shows shop, buying costs gold", () => {
  Game.Arena.enemies = [];
  Game.Run.stage = 3;
  Game.Run.gold = 500;
  Game.Arena.stageClear();
  if (elements.get("shop").style.display !== "flex") throw new Error("shop not shown after boss clear");
  const item = elements.get("shop-items").children[0];
  if (item.disabled) throw new Error("shop item disabled with 500 gold");
  item.onclick();
  if (!(Game.Run.gold < 500)) throw new Error("gold not deducted on purchase");
  elements.get("shop-close").onclick();
  if (elements.get("shop").style.display !== "none") throw new Error("shop did not close");
});

step("portal spawns after stage clear + advances stage", () => {
  Game.Arena.enemies = [];
  Game.Run.gold = 0;
  Game.Arena.stageClear();
  if (!Game.Arena.portal) throw new Error("portal missing after stage clear");
  const nextStage = Game.Run.stage + 1;
  Game.Arena.advanceStage();
  if (Game.Run.stage !== nextStage) throw new Error(`expected stage ${nextStage}, got ${Game.Run.stage}`);
  if (Game.Arena.portal) throw new Error("portal should reset on new stage");
});

step("skills cost MP and regen over time", () => {
  const A = Game.Arena;
  A.paused = false;
  A.hotbarCooldowns[0] = 0;
  A.player.mp = 0;
  const before = A.hotbarCooldowns[0];
  A.useSkill(0);
  if (A.hotbarCooldowns[0] !== before) throw new Error("skill cast without MP should be blocked");
  A.player.mp = A.player.maxMp;
  A.hotbarCooldowns[0] = 0;
  A.useSkill(0);
  if (!(A.player.mp < A.player.maxMp)) throw new Error("skill did not consume MP");
  const mpAfter = A.player.mp;
  for (let i = 0; i < 120; i += 1) A.update(1 / 60);
  if (!(A.player.mp > mpAfter)) throw new Error("MP did not regenerate");
});

step("stage 13 wave 10 spawns Juan Bungo devil final boss", () => {
  const A = Game.Arena;
  A.enemies = [];
  Game.Run.stage = 13;
  A.stage = 13;
  A.wave = 9;
  A.spawnWave();
  const final = A.enemies.find((e) => e.isFinal);
  if (!final) throw new Error(`no final boss (${A.enemies.length} enemies)`);
  if (final.name !== "Juan Bungo, the Antichrist") throw new Error(`wrong boss name: ${final.name}`);
  if (!final.skin || final.skin.key !== "g_devil") throw new Error("final boss should use devil skin");
  if (!(final.scale > 2)) throw new Error("final boss not scaled up");
  Game.Run.stage = 1;
  A.stage = 1;
  A.enemies = [];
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
  vm.runInContext('document.getElementById("card-row").children.length = 0', context);
  Game.Arena.gainXp(5000);
  if (!Game.Arena.paused) throw new Error("game should pause on level-up");
  if (elements.get("card-overlay").style.display !== "flex") throw new Error("card overlay not shown");
  const cards = vm.runInContext('document.getElementById("card-row").children', context);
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
