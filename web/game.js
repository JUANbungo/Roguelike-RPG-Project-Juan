/* TIDES OF IRON & SPIRIT — 8-bit 2.5D roguelike (pure canvas, zero image files).
 * Every sprite is forged procedurally at boot (real loading steps, real progress).
 * Requires web/rules.js (TIDES) + Data/*.json injected as __TIDES_DATA__.
 * Created & Directed by John Albert Datu. */
"use strict";

(function () {
  const W = 1120;
  const H = 560;
  const GROUND_TOP = 330;
  const TELEGRAPH_TIME = 0.55;
  const MAX_HIT_PCT = 0.18;
  const MAX_HIT_BOSS_PCT = 0.3;
  const STAGES = 13;
  const WAVES_PER_STAGE = 10;
  const PLAYER_SPEED = 250;
  const NORMAL_COOLDOWN = 0.42;
  const HEAVY_COOLDOWN = 1.25;
  const DODGE_COOLDOWN = 1.4;
  const DODGE_IFRAMES = 0.4;
  const HIT_COMBOS = {
    Soaked: { status: "Soaked", pct: 0.45 },
    Lightning: { status: "Soaked", pct: 0.45 },
    Shocked: { status: "Shocked", pct: 0.30 },
    Curse: { status: "Cursed", pct: 0.30 },
    Cursed: { status: "Cursed", pct: 0.30 },
    Bleed: { status: "Bleed", pct: 0.15 },
  };

  const { Rules, Data, State } = TIDES;
  const el = (id) => document.getElementById(id);
  const div = (parent, className, text) => {
    const node = document.createElement("div");
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
  };
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  function showScreen(id) {
    for (const screen of document.querySelectorAll(".screen")) {
      screen.style.display = screen.id === id ? "flex" : "none";
    }
  }

  /* ================= tiny WebAudio synth (no files) ================= */

  const Sfx = {
    ctx: null,
    ensure() {
      if (this.ctx || typeof AudioContext === "undefined") return;
      try { this.ctx = new AudioContext(); } catch (err) { this.ctx = null; }
    },
    tone(freq, dur, type, vol, slide) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
      gain.gain.setValueAtTime(vol || 0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    play(name) {
      this.ensure();
      if (!this.ctx) return;
      const self = this;
      const bank = {
        hit: () => self.tone(220, 0.08, "square", 0.05, 90),
        crit: () => { self.tone(340, 0.1, "sawtooth", 0.06, 120); self.tone(520, 0.14, "square", 0.04, 160); },
        shoot: () => self.tone(700, 0.09, "square", 0.04, 220),
        cast: () => self.tone(160, 0.22, "sine", 0.06, 640),
        hurt: () => self.tone(130, 0.18, "sawtooth", 0.07, 60),
        die: () => self.tone(90, 0.3, "sawtooth", 0.06, 40),
        level: () => [440, 554, 659, 880].forEach((f, i) => setTimeout(() => self.tone(f, 0.14, "square", 0.05), i * 90)),
        wave: () => [330, 440].forEach((f, i) => setTimeout(() => self.tone(f, 0.12, "triangle", 0.05), i * 110)),
        boss: () => [110, 92, 73].forEach((f, i) => setTimeout(() => self.tone(f, 0.4, "sawtooth", 0.07), i * 200)),
        card: () => self.tone(660, 0.12, "triangle", 0.05, 990),
        combo: () => self.tone(880, 0.16, "square", 0.05, 1320),
      };
      if (bank[name]) bank[name]();
    },
  };

  /* ================= procedural 8-bit sprite forge ================= */

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function paintPixels(c, rows, palette, scale, ox, oy) {
    const ctx = c.getContext("2d");
    const s = scale || 3;
    const dx = ox || 0;
    const dy = oy || 0;
    for (let y = 0; y < rows.length; y += 1) {
      const row = rows[y];
      for (let x = 0; x < row.length; x += 1) {
        const col = palette[row[x]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(dx + x * s, dy + y * s, s, s);
      }
    }
  }

  const PIX = {
    humanoid: [
      "...HHHH....",
      "..HHHHHH...",
      "..HSSSSH...",
      "..SESSES...",
      "..SSMMSS...",
      "...SSSS....",
      "..BBBBBB...",
      ".SBBBBBBS..",
      ".SBBBBBBS..",
      "..BBBBBB...",
      "..LLLLLL...",
      "..LL..LL...",
      "..LL..LL...",
      ".FF....FF..",
    ],
    hunched: [
      "....HHHH...",
      "...HHHHHH..",
      "...SSSSS...",
      "..SESSES...",
      "..SSMMSS...",
      "...SSSS....",
      ".BBBBBBB...",
      ".SBBBBBBS..",
      "..BBBBB....",
      "..BBBBB....",
      "..LLLLL....",
      "..LL.LL....",
      ".FF...FF...",
    ],
    floater: [
      "..HHHHHH...",
      ".HHHHHHHH..",
      ".SESSESES..",
      ".SSMMMMSS..",
      "..SSSSSS...",
      "...TTTT....",
      "..T.TT.T...",
      "..T.TT.T...",
      "...T..T....",
      "....TT.....",
    ],
    serpent: [
      "H...HHHH...",
      ".HHHHHHHH..",
      ".SESSEES...",
      ".SSMMMSS...",
      "..SSSSS....",
      "..BBBBB....",
      "...BBB.....",
      "..BBBB.....",
      ".B..BBB....",
      "B....BB....",
      ".....BB....",
      "....BB.....",
    ],
    brute: [
      "..HHHHHHH..",
      ".HHHHHHHHH.",
      ".HSSSSSSH..",
      ".SESSESSS..",
      ".SSSMMSSS..",
      "BBBBBBBBB..",
      "BBBBBBBBBB.",
      "BBBBBBBBBB.",
      "SBBB..BBBS.",
      ".BBB..BBB..",
      ".LLL..LLL..",
      ".FF....FF..",
    ],
    spider: [
      "..L.....L..",
      ".L.L...L.L.",
      ".L..LLL..L.",
      "L..BBBBB..L",
      "...BSBSB...",
      "..BBBBBBB..",
      ".L.BBBBB.L.",
      "L..BBBBB..L",
      ".L..LLL..L.",
      ".L.L...L.L.",
      "..L.....L..",
    ],
    hound: [
      "HH............",
      ".HHH..........",
      ".HEH..........",
      "..BBBBB.......",
      ".BBBBBBBB.....",
      ".BBBBBBBBB....",
      ".BB.BB.BB.....",
      ".FF.FF.FF.....",
    ],
    shade: [
      "...SSSS...",
      "..SSSSSS..",
      "..SESSES..",
      "..SSMMSS..",
      ".SSSSSSSS.",
      ".SSSSSSSS.",
      ".SSSSSSSS.",
      ".S.SS.SS..",
      ".S..S..S..",
    ],
    golem: [
      "..BBBBBB..",
      "..BSBBSS..",
      "..BBBBBB..",
      ".BBBBBBBB.",
      "BB.BBBB.BB",
      "BB.BBBB.BB",
      "...BBBB...",
      "...B..B...",
      "..BB..BB..",
    ],
    gunner: [
      "..HHHHHH..",
      ".HHHHHHHH.",
      "..SSSSSS..",
      "..SESSES..",
      "..SSMMSS..",
      "...SSSS...",
      "..BBBBBB.R",
      ".SBBBBBBRR",
      ".SBBBBBB.R",
      "..BBBBBB..",
      "..LL..LL..",
      "..FF..FF..",
    ],
    wizard: [
      "...KKKK....",
      "..KKKKKK...",
      ".KKKKKKKK..",
      "..KGGGGK...",
      "..KWKWWK...",
      "..KMMMMK...",
      "..KKKKKK...",
      ".RKKKKKKR..",
      ".RKKKKKKR..",
      ".SKKKKKKS..",
      "..KKKKKK...",
      "..KKKKKK...",
      "..KK..KK...",
      "..KK..KK...",
    ],
    demon: [
      "N..........N.....",
      ".N..KKKKKK..N....",
      "..NKKKKKKKKN.....",
      "..KKKGGGGKK......",
      "..KKWKWWKK.......",
      "..KKMMMMKK.......",
      "W..KKKKKK..W.....",
      "WWKKKKKKKKWW.....",
      "WWKKRRRRKKWW.....",
      ".WKKKKKKKKW......",
      "..KKKKKKKK.......",
      "..KKKKKKKK.......",
      "..KKK..KKK.......",
      "..KK....KK.......",
    ],
  };

  function hornify(rows) {
    return rows.map((r, i) => (i < 3 ? "N" + r + "N" : r));
  }

  function Forge_drawHumanoid(c, opts) {
    const rows = opts.rows || (opts.pix ? PIX[opts.pix] : (opts.hunched ? PIX.hunched : PIX.humanoid));
    const pal = Object.assign({
      H: opts.hair || "#1b1b23", S: opts.skin || "#c99e76", E: opts.eye || "#14141a",
      M: opts.mouth || "#7c4a3a", B: opts.cloth || "#274a43", L: opts.legs || "#232833",
      F: opts.feet || "#171a22", W: opts.accent || "#e8922d",
    }, opts.palette || {});
    paintPixels(c, rows, pal, 3, 0, 0);
    if (opts.horns) paintPixels(c, hornify(rows), Object.assign({}, pal, { N: opts.horns }), 3, -1, 0);
    if (opts.hat) paintPixels(c, ["hhhhhhhhhh"], { h: opts.hat }, 3, 0, -3);
    if (opts.wings) {
      const wctx = c.getContext("2d");
      wctx.fillStyle = opts.wings;
      wctx.fillRect(0, 18, 4, 14);
      wctx.fillRect(c.width - 4, 18, 4, 14);
    }
    if (opts.staff) {
      const sctx = c.getContext("2d");
      sctx.fillStyle = "#5a4632";
      sctx.fillRect(c.width - 7, 2, 2, c.height - 6);
      sctx.fillStyle = opts.accent || "#9fd8fa";
      sctx.fillRect(c.width - 8, 0, 4, 4);
    }
    if (opts.blade) {
      const bctx = c.getContext("2d");
      bctx.fillStyle = "#c8ccd8";
      bctx.fillRect(2, 8, 2, 14);
      bctx.fillStyle = opts.accent || "#e8922d";
      bctx.fillRect(1, 21, 4, 2);
    }
  }

  const Forge = {
    sprites: {},
    tiles: {},
    backdrops: {},
    total: 8,
    done: 0,
    finished: false,
    _tasks: [],

    task(label, fn) { this._tasks.push({ label, fn }); return this; },

    step() {
      const task = this._tasks.shift();
      if (!task) { this.finish(); return; }
      try { task.fn(); } catch (err) { /* headless-safe */ }
      this.done += 1;
      const bar = el("load-bar");
      const status = el("load-status");
      if (bar) bar.value = Math.round((this.done / this.total) * 100);
      if (status) status.textContent = task.label + " ...";
    },

    runAllSync() {
      while (this._tasks.length) this.step();
      this.finish();
    },

    finish() {
      if (this.finished) return;
      this.finished = true;
      showScreen("menu");
      buildMenu();
    },

    start() {
      const self = this;
      function next() {
        if (!self._tasks.length) { self.finish(); return; }
        self.step();
        setTimeout(next, 50);
      }
      next();
    },
  };

  function forgeSetup() {
    Forge.task("Consulting the Data Tables", () => { DataCache.init(); });
    Forge.task("Forging the Wanderer", () => {
      Forge.sprites.player = forgePlayer(Run.appearance);
    });
    Forge.task("Wearing the Gandalf Layers", () => { Gandalf.init(); });
    Forge.task("Summoning the Aswang Horde", () => { Forge.sprites.enemies = forgeEnemies(); });
    Forge.task("Binding the Serpent Kings", () => { Forge.sprites.bosses = forgeBosses(); });
    Forge.task("Laying the Temple Stones", () => { Forge.tiles = forgeTiles(); });
    Forge.task("Painting the Horizon", () => { Forge.backdrops = forgeBackdrops(); });
    Forge.task("Kindling the Torchlight", () => { Forge.sprites.vfx = forgeVfx(); });
    Forge.task("Tuning the Spirit Drums", () => { Sfx.ensure(); });
  }

  function forgeEnemies() {
    const out = {};
    const defs = {
      E_Aswang_Stalker: { kind: "hunched", cloth: "#4a1f24", skin: "#8f6a5a" },
      E_Mambabarang_Hexer: { kind: "humanoid", cloth: "#1f3324", staff: true, accent: "#57e389", skin: "#9aa78a" },
      E_Penanggalan_Hoverer: { kind: "floater", cloth: "#6a5a66", skin: "#d8cfc4" },
      E_Leyak_Swallower: { kind: "floater", cloth: "#3a2a3f", skin: "#7a6a80" },
      E_Krasue_Glutton: { kind: "floater", cloth: "#4f2436", skin: "#e8b4b4" },
      E_Ma_Da_Drowner: { kind: "humanoid", cloth: "#1d3a4a", skin: "#6a9a94", hair: "#0f2430" },
      E_Naga_Sentinel: { kind: "serpent", cloth: "#1d6a4a", skin: "#3fae7c" },
      E_Cog_Templar_Vanguard: { kind: "humanoid", cloth: "#6a5638", skin: "#b8a67c", horns: "#c8a34a" },
      E_Steam_Adept: { kind: "humanoid", cloth: "#5a4030", skin: "#c8a67c", staff: true, accent: "#e8922d" },
      E_Outlaw_Preacher: { kind: "humanoid", cloth: "#14141a", skin: "#c99e76", hat: "#e8e2d2" },
      E_Cog_Elephant_WarEngine: { kind: "brute", cloth: "#4a4a55", skin: "#7a7a88", horns: "#9a8a4a" },
      E_White_Sun_Inquisitor: { kind: "humanoid", cloth: "#d8d2c4", skin: "#b89a7a", hat: "#e8c34a" },
      E_Aswang_Spinner: { pix: "spider", cloth: "#241a20", skin: "#c8d84a" },
      E_Sigbin_Dasher: { pix: "hound", cloth: "#3a2f22", skin: "#9a8a6a" },
      E_Ungo_Shade: { pix: "shade", cloth: "#141420", skin: "#7a8aa0" },
      E_Mananggal_Seeker: { pix: "floater", cloth: "#5a3a4a", skin: "#d8c0c0" },
      E_Tikbalang_Outrider: { pix: "hound", cloth: "#4a1f14", skin: "#8a3a2a" },
      E_Cog_Hound_Mk2: { pix: "hound", cloth: "#4a4a55", skin: "#8a8a96" },
      E_Kapre_Bruteling: { pix: "brute", cloth: "#2a3a1f", skin: "#6a7a4a" },
      E_Steam_Gunner: { pix: "gunner", cloth: "#4a4038", skin: "#c8a67c" },
      E_Clockwork_Golem: { pix: "golem", cloth: "#5a5648", skin: "#a89a5a" },
      E_Void_Wraith: { pix: "shade", cloth: "#1f1430", skin: "#a86ad8" },
    };
    for (const [name, def] of Object.entries(defs)) {
      const size = ({ brute: [44, 42], spider: [40, 40], hound: [40, 34], golem: [44, 42] })[def.pix] || [34, 44];
      const c = makeCanvas(size[0], size[1]);
      Forge_drawHumanoid(c, {
        pix: def.pix,
        hunched: def.kind === "hunched",
        cloth: def.cloth, skin: def.skin, hair: def.hair || def.cloth,
        horns: def.horns, hat: def.hat, staff: def.staff, accent: def.accent,
      });
      out[name] = c;
    }
    return out;
  }

  function forgeBosses() {
    const out = {};
    out.E_Boss_Bakunawa = makeCanvas(64, 52);
    paintPixels(out.E_Boss_Bakunawa, PIX.serpent, {
      H: "#141a2a", S: "#22304a", E: "#e52633", M: "#0d1220",
      B: "#1a2438", F: "#0d1220",
    }, 4, 0, 0);
    out.E_Boss_IronMarshal = makeCanvas(44, 44);
    Forge_drawHumanoid(out.E_Boss_IronMarshal, { cloth: "#5a5a66", skin: "#9a9aa8", horns: "#c8a34a", accent: "#e52633" });
    out.NPC_GUIDE_JuanBungo = makeCanvas(36, 46);
    paintPixels(out.NPC_GUIDE_JuanBungo, PIX.wizard, {
      K: "#15121c", G: "#b829e3", W: "#e8e2d2", M: "#5a4638",
      R: "#2a2438",
    }, 3, 0, 0);
    const jctx = out.NPC_GUIDE_JuanBungo.getContext("2d");
    jctx.fillStyle = "#e8922d";
    jctx.fillRect(26, 2, 2, 40);
    jctx.fillStyle = "#e8e2d2";
    jctx.fillRect(24, 0, 6, 5);
    out.FINAL_JUAN_BUNGO = makeCanvas(76, 64);
    paintPixels(out.FINAL_JUAN_BUNGO, PIX.demon, {
      N: "#3a1f4a", K: "#1a0f24", G: "#e52633", W: "#d8d2c4",
      M: "#8a2a3a", R: "#57e389",
    }, 4, 2, 4);
    const dctx = out.FINAL_JUAN_BUNGO.getContext("2d");
    dctx.fillStyle = "#b829e3";
    dctx.fillRect(0, 40, 8, 22);
    dctx.fillRect(68, 40, 8, 22);
    return out;
  }

  function forgeTiles() {
    const themes = {
      act1: { base: "#1d2a26", speck: "#24352f", line: "#16211d", accent: "#2a4a3f" },
      act2: { base: "#26262e", speck: "#30303a", line: "#1b1b22", accent: "#4a3f2a" },
      act3: { base: "#1e1826", speck: "#272031", line: "#151020", accent: "#3f2a55" },
      throne: { base: "#221522", speck: "#2c1c2c", line: "#170e17", accent: "#5a1f4a" },
    };
    const out = {};
    for (const [name, t] of Object.entries(themes)) {
      const c = makeCanvas(32, 32);
      const ctx = c.getContext("2d");
      ctx.fillStyle = t.base;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = t.speck;
      for (let i = 0; i < 26; i += 1) ctx.fillRect(Math.floor(Math.random() * 30), Math.floor(Math.random() * 30), 2, 2);
      ctx.strokeStyle = t.line;
      ctx.strokeRect(0.5, 0.5, 31, 31);
      ctx.fillStyle = t.accent;
      ctx.fillRect(14, 14, 3, 3);
      out[name] = c;
    }
    return out;
  }

  function forgeBackdrops() {
    const defs = {
      act1: { sky: ["#0d1a24", "#12283a"], moon: "#9fd8fa", shape: "#0a141c", kind: "forest" },
      act2: { sky: ["#1a1410", "#2a1c14"], moon: "#e8922d", shape: "#120d0a", kind: "factory" },
      act3: { sky: ["#150e1e", "#241430"], moon: "#b829e3", shape: "#0e0814", kind: "ruins" },
      throne: { sky: ["#1c0e14", "#33101c"], moon: "#e52633", shape: "#120810", kind: "throne" },
    };
    const out = {};
    for (const [name, d] of Object.entries(defs)) {
      const far = makeCanvas(W + 40, 220);
      const fc = far.getContext("2d");
      const grad = typeof fc.createLinearGradient === "function" ? fc.createLinearGradient(0, 0, 0, 220) : null;
      if (grad) {
        grad.addColorStop(0, d.sky[0]);
        grad.addColorStop(1, d.sky[1]);
        fc.fillStyle = grad;
      } else {
        fc.fillStyle = d.sky[0];
      }
      fc.fillRect(0, 0, W + 40, 220);
      for (let i = 0; i < 110; i += 1) {
        const sx = rand(0, W + 40);
        const sy = rand(0, 140);
        const b = rand(0.2, 0.9);
        fc.fillStyle = "rgba(236,230,217," + b.toFixed(2) + ")";
        fc.fillRect(Math.round(sx), Math.round(sy), Math.random() < 0.12 ? 2 : 1, Math.random() < 0.12 ? 2 : 1);
      }
      fc.fillStyle = d.moon;
      fc.beginPath();
      fc.arc(W - 140, 60, 26, 0, Math.PI * 2);
      fc.fill();
      fc.globalAlpha = 0.16;
      fc.beginPath();
      fc.arc(W - 140, 60, 42, 0, Math.PI * 2);
      fc.fill();
      fc.globalAlpha = 1;
      const fog = typeof fc.createLinearGradient === "function" ? fc.createLinearGradient(0, 120, 0, 220) : null;
      if (fog) {
        fog.addColorStop(0, "rgba(140,160,190,0)");
        fog.addColorStop(1, "rgba(140,160,190,0.22)");
        fc.fillStyle = fog;
      } else {
        fc.fillStyle = "rgba(140,160,190,0.1)";
      }
      fc.fillRect(0, 120, W + 40, 100);

      const silhouette = (cv, color, alpha, hMin, hMax, step, kind) => {
        const c2 = cv.getContext("2d");
        c2.fillStyle = color;
        c2.globalAlpha = alpha;
        if (kind === "forest") {
          for (let x = -20; x < W + 40; x += step + rand(0, 26)) {
            const h = rand(hMin, hMax);
            const w = rand(26, 44);
            for (let tier = 0; tier < 3; tier += 1) {
              const tw = w * (1 - tier * 0.26);
              const ty = 220 - h + tier * (h * 0.22);
              c2.beginPath();
              c2.moveTo(x, ty);
              c2.lineTo(x - tw / 2, ty + h * 0.3);
              c2.lineTo(x + tw / 2, ty + h * 0.3);
              c2.closePath();
              c2.fill();
            }
            c2.fillRect(x - 2, 220 - h * 0.3, 4, h * 0.3);
          }
        } else {
          for (let x = -20; x < W + 40; x += step + rand(0, 30)) {
            const h = rand(hMin, hMax);
            const w = rand(30, 62);
            c2.fillRect(x, 220 - h, w, h);
            if (kind === "factory" && Math.random() < 0.5) {
              c2.fillRect(x + w * 0.3, 220 - h - rand(10, 26), 6, 30);
            }
            if (kind === "ruins" && Math.random() < 0.4) {
              c2.fillRect(x - 6, 220 - h - 8, w + 12, 8);
            }
            if (kind === "throne") {
              c2.fillRect(x + w / 2 - 3, 220 - h - 14, 6, 14);
            }
          }
        }
        c2.globalAlpha = 1;
      };

      const mid = makeCanvas(W + 40, 220);
      silhouette(mid, d.shape, 0.5, 90, 170, 58, d.kind);
      const near = makeCanvas(W + 40, 220);
      silhouette(near, d.shape, 0.92, 120, 210, 84, d.kind);

      const rays = makeCanvas(W, H);
      const rc = rays.getContext("2d");
      if (rc && typeof rc.globalCompositeOperation === "string") {
        rc.globalCompositeOperation = "lighter";
        for (let i = 0; i < 5; i += 1) {
          const x = rand(60, W - 60);
          const w = rand(30, 70);
          const a = rand(0.03, 0.07);
          const rg = typeof rc.createLinearGradient === "function" ? rc.createLinearGradient(x, 0, x - 60, H) : null;
          if (rg) {
            rg.addColorStop(0, "rgba(236,230,217," + a.toFixed(3) + ")");
            rg.addColorStop(1, "rgba(236,230,217,0)");
            rc.fillStyle = rg;
          } else {
            rc.fillStyle = "rgba(236,230,217,0.04)";
          }
          rc.beginPath();
          rc.moveTo(x, 0);
          rc.lineTo(x + w, 0);
          rc.lineTo(x + w - 90, H);
          rc.lineTo(x - 90, H);
          rc.closePath();
          rc.fill();
        }
      }

      const vignette = makeCanvas(W, H);
      const vc = vignette.getContext("2d");
      if (vc && typeof vc.createRadialGradient === "function") {
        const vg = vc.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.92);
        vg.addColorStop(0, "rgba(4,6,12,0)");
        vg.addColorStop(1, "rgba(4,6,12,0.62)");
        vc.fillStyle = vg;
      } else {
        vc.fillStyle = "rgba(4,6,12,0.2)";
      }
      vc.fillRect(0, 0, W, H);

      out[name] = { far, mid, near, rays, vignette };
    }
    return out;
  }

  function forgeVfx() {
    const out = {};
    const draw = (name, fn) => {
      const c = makeCanvas(48, 48);
      fn(c.getContext("2d"));
      out[name] = c;
    };
    draw("slash", (ctx) => {
      ctx.strokeStyle = "#e8e2d2";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(10, 24, 30, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = "#27D99B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(10, 24, 26, -0.7, 0.7);
      ctx.stroke();
    });
    draw("bolt", (ctx) => {
      ctx.fillStyle = "#45d9fa";
      ctx.fillRect(22, 4, 4, 40);
      ctx.fillStyle = "#e8e2d2";
      ctx.fillRect(14, 12, 6, 8);
      ctx.fillRect(28, 26, 6, 8);
    });
    draw("splash", (ctx) => {
      ctx.fillStyle = "#3f8fd8";
      ctx.beginPath();
      ctx.arc(24, 30, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#9fd8fa";
      ctx.fillRect(12, 12, 4, 8);
      ctx.fillRect(30, 8, 4, 10);
    });
    draw("curse", (ctx) => {
      ctx.strokeStyle = "#b829e3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(24, 24, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#b829e3";
      ctx.fillRect(21, 10, 6, 6);
      ctx.fillRect(14, 26, 6, 6);
      ctx.fillRect(28, 26, 6, 6);
    });
    draw("ember", (ctx) => {
      ctx.fillStyle = "#e8922d";
      ctx.beginPath();
      ctx.arc(24, 26, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd75e";
      ctx.fillRect(20, 8, 8, 10);
    });
    draw("heal", (ctx) => {
      ctx.fillStyle = "#27D99B";
      ctx.fillRect(20, 8, 8, 32);
      ctx.fillRect(8, 20, 32, 8);
    });
    return out;
  }

  /* ================= data cache ================= */

  const DataCache = {
    weapons: [],
    enemies: [],
    skills: [],
    job1: [],
    bossRows: {},

    init() {
      const embedded = (typeof window !== "undefined" && window.__TIDES_DATA__)
        || (typeof globalThis !== "undefined" && globalThis.__TIDES_DATA__)
        || {};
      Data.loadEmbedded(embedded);
      this.weapons = Data.tables.weapons || [];
      this.enemies = (Data.tables.enemies || []).filter((r) => r.Name && r.Name.startsWith("E_"));
      this.skills = Data.tables.job_skills || [];
      this.job1 = (Data.tables.job_lineages || []).filter((r) => r.Category === "Job1");
      this.bossRows = {
        3: Data.getRow("enemies", "E_Boss_Bakunawa"),
        6: Data.getRow("enemies", "E_Boss_Bakunawa"),
        9: Data.getRow("enemies", "E_Boss_IronMarshal"),
        12: Data.getRow("enemies", "E_Boss_IronMarshal"),
      };
    },

    findEnemy(displayName) {
      const needle = String(displayName || "").toLowerCase();
      return this.enemies.find((r) => String(r.DisplayName || "").toLowerCase().includes(needle)
        || String(r.Name).toLowerCase().includes(needle)) || this.enemies[0];
    },
  };

  function weaponElement(row) {
    const name = String((row || {}).Name || "");
    const tag = Data.weaponTag(row);
    if (/Kampilan/.test(name)) return "Soaked";
    if (/Keris|Rencong/.test(name) || /Blade\.Keris/.test(tag)) return "Cursed";
    if (/Crossbow/.test(tag) || /Crossbow/.test(name)) return "Bleed";
    if (/Censer|Clockwork|Hammer|Zweihander/.test(tag + name)) return "Scorched";
    return "Physical";
  }

  /* ================= run state (roguelike meta) ================= */

  const Run = {
    SAVE_KEY: "tides_rogue_v2",
    stage: 1,
    wavesCleared: 0,
    level: 1,
    xp: 0,
    xpNeed: 60,
    kills: 0,
    gold: 0,
    jobId: "",
    startingSkill: "",
    appearance: { hair: "short", eye: "#27D99B", costume: "bagani" },
    skills: [],
    buffs: { lifesteal: 0, thorns: 0, speed: 0, crit: 0, critDmg: 0, mitigation: 0, cdr: 0, attack: 0 },

    actOf(stage) { return stage <= 4 ? "act1" : stage <= 8 ? "act2" : stage <= 12 ? "act3" : "throne"; },

    reset() {
      this.stage = 1;
      this.wavesCleared = 0;
      this.level = 1;
      this.xp = 0;
      this.xpNeed = 60;
      this.kills = 0;
      this.gold = 0;
      this.skills = (this.startingSkill ? [this.startingSkill]
        : DataCache.skills.length ? [DataCache.skills[0].Name] : []).filter(Boolean);
      this.buffs = { lifesteal: 0, thorns: 0, speed: 0, crit: 0, critDmg: 0, mitigation: 0, cdr: 0, attack: 0 };
    },

    save() {
      if (typeof localStorage === "undefined") return false;
      try {
        localStorage.setItem(this.SAVE_KEY, JSON.stringify({
          stage: this.stage, wavesCleared: this.wavesCleared, level: this.level,
          xp: this.xp, xpNeed: this.xpNeed, kills: this.kills, gold: this.gold,
          jobId: this.jobId, startingSkill: this.startingSkill,
          appearance: this.appearance,
          skills: this.skills, buffs: this.buffs,
          state: {
            characterName: State.characterName, stats: State.stats,
            unspentPoints: State.unspentPoints, selectedJobNodes: State.selectedJobNodes,
            isHybridPath: State.isHybridPath, primaryWeaponId: State.primaryWeaponId,
            holsteredWeaponId: State.holsteredWeaponId,
            playerHp: State.playerHp, maxPlayerHp: State.maxPlayerHp,
          },
        }));
        return true;
      } catch (err) { return false; }
    },

    load() {
      if (typeof localStorage === "undefined") return false;
      try {
        const raw = localStorage.getItem(this.SAVE_KEY);
        if (!raw) return false;
        const p = JSON.parse(raw);
        if (!p || typeof p !== "object") return false;
        this.stage = Number(p.stage) || 1;
        this.wavesCleared = Number(p.wavesCleared) || 0;
        this.level = Number(p.level) || 1;
        this.xp = Number(p.xp) || 0;
        this.xpNeed = Number(p.xpNeed) || 60;
        this.kills = Number(p.kills) || 0;
        this.gold = Number(p.gold) || 0;
        this.jobId = String(p.jobId || "");
        this.startingSkill = String(p.startingSkill || "");
        this.appearance = Object.assign({ hair: "short", eye: "#27D99B", costume: "bagani" }, p.appearance || {});
        this.skills = Array.isArray(p.skills) ? p.skills : [];
        this.buffs = Object.assign({ lifesteal: 0, thorns: 0, speed: 0, crit: 0, critDmg: 0, mitigation: 0, cdr: 0, attack: 0 }, p.buffs || {});
        if (p.state && typeof p.state === "object") {
          State.characterName = String(p.state.characterName || State.characterName);
          for (const k of State.STAT_KEYS) State.stats[k] = Number((p.state.stats || {})[k]) || State.BASE_STAT;
          State.unspentPoints = Number(p.state.unspentPoints) || 0;
          State.selectedJobNodes = Array.isArray(p.state.selectedJobNodes) ? p.state.selectedJobNodes : [];
          State.isHybridPath = !!p.state.isHybridPath;
          State.primaryWeaponId = String(p.state.primaryWeaponId || State.primaryWeaponId);
          State.holsteredWeaponId = String(p.state.holsteredWeaponId || "");
          State.playerHp = Number(p.state.playerHp) || 100;
          State.maxPlayerHp = Number(p.state.maxPlayerHp) || 100;
        }
        return true;
      } catch (err) { return false; }
    },

    hasSave() {
      if (typeof localStorage === "undefined") return false;
      try { return !!localStorage.getItem(this.SAVE_KEY); } catch (err) { return false; }
    },

    clearSave() {
      if (typeof localStorage === "undefined") return;
      try { localStorage.removeItem(this.SAVE_KEY); } catch (err) { /* ignore */ }
    },
  };

  /* ================= derived player stats ================= */

  function eff() { return State.effectiveStats(); }

  function derive() {
    const e = eff();
    const b = Run.buffs;
    return {
      maxHp: Math.round(80 + e.Resolve * 2.4),
      speed: PLAYER_SPEED * (1 + Math.min(0.5, b.speed)) * (1 + e.Agility * 0.0012),
      crit: clamp(0.05 + e.Agility * 0.0035 + b.crit, 0, 0.75),
      critDmg: 1.6 + e.Agility * 0.004 + b.critDmg,
      mitigation: clamp(e.Resolve * 0.0016 + b.mitigation, 0, 0.7),
      lifesteal: b.lifesteal,
      thorns: Math.round(b.thorns),
      cdr: clamp(b.cdr, 0, 0.6),
    };
  }

  /* ================= upgrade cards ================= */

  function bumpStat(stat, delta) {
    State.stats[stat] = clamp(State.stats[stat] + delta, 0, 80);
  }

  const CARDS = [
    { id: "c_might", name: "Blood of the Datu", desc: "+4 Might", apply: () => bumpStat("Might", 4) },
    { id: "c_agi", name: "Wind-Legs of Pendekar", desc: "+4 Agility", apply: () => bumpStat("Agility", 4) },
    { id: "c_spi", name: "Anito Whisper", desc: "+4 Spirit", apply: () => bumpStat("Spirit", 4) },
    { id: "c_res", name: "Bulul Stone Heart", desc: "+4 Resolve", apply: () => bumpStat("Resolve", 4) },
    { id: "c_hp", name: "Bagani Vitality", desc: "+25 Max HP and heal 25", apply: () => { State.maxPlayerHp += 25; Arena.player.hp += 25; } },
    { id: "c_heal", name: "Hilot Rites", desc: "Heal 45% of max HP", apply: () => { Arena.player.hp = Math.min(derive().maxHp, Arena.player.hp + derive().maxHp * 0.45); } },
    { id: "c_vamp", name: "Aswang Hunger", desc: "+7% lifesteal", apply: () => { Run.buffs.lifesteal += 0.07; } },
    { id: "c_thorn", name: "Bulul Retaliation", desc: "+10 damage to attackers", apply: () => { Run.buffs.thorns += 10; } },
    { id: "c_speed", name: "Habagat Step", desc: "+12% move speed", apply: () => { Run.buffs.speed += 0.12; } },
    { id: "c_crit", name: "Hawk-Eye of the Rajah", desc: "+8% crit chance", apply: () => { Run.buffs.crit += 0.08; } },
    { id: "c_critdmg", name: "Soul-Reaver Edge", desc: "+25% crit damage", apply: () => { Run.buffs.critDmg += 0.25; } },
    { id: "c_iron", name: "Ironclad Skin", desc: "+7% damage mitigation", apply: () => { Run.buffs.mitigation += 0.07; } },
    { id: "c_cdr", name: "Spirit Font", desc: "-12% skill cooldowns", apply: () => { Run.buffs.cdr += 0.12; } },
    { id: "c_sk1", name: "Scroll: Tagpas ng Kidlat", desc: "Lightning dash-strike", skillIdx: 1 },
    { id: "c_sk2", name: "Scroll: Anito Hex Totem", desc: "Summon a curse totem", skillIdx: 4 },
    { id: "c_sk3", name: "Scroll: Mua Ten Than", desc: "Spirit bolt rain", skillIdx: 3 },
    { id: "c_sk4", name: "Scroll: Hanuman Leap-Knee", desc: "Leaping AOE stun", skillIdx: 2 },
    { id: "c_sk5", name: "Scroll: Krama Whirlwind", desc: "Spinning deflection burst", skillIdx: 5 },
  ];

  function offerCards() {
    const owned = new Set(Run.skills);
    const skillCards = CARDS.filter((c) => c.skillIdx !== undefined
      && DataCache.skills[c.skillIdx] && !owned.has(DataCache.skills[c.skillIdx].Name));
    const normalCards = CARDS.filter((c) => c.skillIdx === undefined);
    const chosen = [];
    const bag = normalCards.slice();
    while (chosen.length < 3 && bag.length) {
      chosen.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
    }
    if (skillCards.length && Math.random() < 0.7) chosen[Math.floor(Math.random() * chosen.length)] = pick(skillCards);
    const row = el("card-row");
    row.textContent = "";
    for (const card of chosen) {
      const node = div(row, "card");
      div(node, "card-name", card.name);
      div(node, "card-desc", card.desc);
      node.onclick = () => {
        applyCard(card);
        el("card-overlay").style.display = "none";
        Arena.paused = false;
        Sfx.play("card");
      };
    }
    el("card-overlay").style.display = "flex";
  }

  function applyCard(card) {
    if (card.skillIdx !== undefined) {
      const row = DataCache.skills[card.skillIdx];
      if (row && !Run.skills.includes(row.Name)) Run.skills.push(row.Name);
    } else if (card.apply) {
      card.apply();
    }
    Arena.refreshHotbar();
  }

  /* ================= skills ================= */

  const SKILL_DEFS = [
    { element: "Lightning", kind: "dash", cd: 5, tag: "Weapon.Type.SEA.Blade.Kris", vfx: "bolt", power: 1.6, desc: "Dash through foes in a lightning lunge." },
    { element: "Lightning", kind: "dash", cd: 5, tag: "Weapon.Type.SEA.Blade.Kris", vfx: "bolt", power: 1.6, desc: "Dash through foes in a lightning lunge." },
    { element: "Physical", kind: "leap", cd: 7, tag: "Weapon.Type.SEA.Fist.KardChuek", vfx: "ember", power: 1.8, desc: "Leaping knee that staggers everything around the landing." },
    { element: "Bleed", kind: "rain", cd: 8, tag: "Weapon.Type.SEA.Crossbow.Repeating", vfx: "splash", power: 0.55, desc: "A rain of spirit bolts around you." },
    { element: "Curse", kind: "totem", cd: 10, tag: "Weapon.Type.SEA.Blade.Keris", vfx: "curse", power: 0.9, desc: "A totem that curses nearby enemies." },
    { element: "Physical", kind: "spin", cd: 6, tag: "Weapon.Type.SEA.Polearm.Spear", vfx: "slash", power: 1.3, desc: "Whirlwind strike hitting everything around you." },
  ];

  function skillDef(row) {
    const idx = DataCache.skills.indexOf(row);
    return SKILL_DEFS[clamp(idx, 0, SKILL_DEFS.length - 1)];
  }

  const JOBS = [
    { id: "swordman", name: "SWORDSMAN", weapon: "W_Phil_Kampilan_RiverDatu", skill: 0,
      preset: { Might: 12, Agility: 10, Resolve: 8 },
      flavor: "SWORDSMAN — Kampilan ng mandirigma. Steady blade, heavy arms. Press the tide." },
    { id: "mage", name: "MAGE", weapon: "WPN_OCC_AlchemicalCenser", skill: 1,
      preset: { Spirit: 12, Resolve: 10, Agility: 8 },
      flavor: "MAGE — Alabok at asemblea. Curse them all, let the spirits feast." },
    { id: "archer", name: "ARCHER", weapon: "W_VN_CoLoa_Crossbow", skill: 3,
      preset: { Agility: 12, Spirit: 10, Might: 8 },
      flavor: "ARCHER — Co Loa crossbow. Bolts rain from a safe distance." },
    { id: "priest", name: "PRIEST", weapon: "W_ID_Keris_WovenFate", skill: 4,
      preset: { Spirit: 10, Resolve: 12, Agility: 8 },
      flavor: "PRIEST — Anito totem guards and heals you. The spirits walk with you." },
    { id: "gunslinger", name: "GUNSLINGER", weapon: "W_US_Peacemaker_Widowmaker", skill: 5,
      preset: { Agility: 12, Might: 10, Resolve: 8 },
      flavor: "GUNSLINGER — Frontier iron. Six shots, six spirits." },
    { id: "brawler", name: "BRAWLER", weapon: "WPN_SEA_KardChuekWraps", skill: 2,
      preset: { Might: 10, Resolve: 12, Agility: 8 },
      flavor: "BRAWLER — Kard Chuek hemp wraps. Muay Boran knees break the line." },
  ];

  function finalBossRow() {
    return { Name: "FINAL_JUAN_BUNGO", DisplayName: "Juan Bungo, the Antichrist" };
  }

  const COSTUMES = [
    { id: "bagani", name: "Bagani Weave", cloth: "#274a43", accent: "#27D99B" },
    { id: "mandirigma", name: "Mandirigma Red", cloth: "#6a2a1f", accent: "#e8922d" },
    { id: "dalang", name: "Dalang Violet", cloth: "#2a2440", accent: "#b829e3" },
    { id: "defector", name: "Ironclad Defector", cloth: "#3a4152", accent: "#9fd8fa" },
  ];

  const LOOK_HAIR = [
    { id: "short", name: "Short" },
    { id: "long", name: "Long" },
    { id: "mohawk", name: "Mohawk" },
    { id: "bald", name: "Bald" },
  ];

  const LOOK_EYES = ["#27D99B", "#e8922d", "#b829e3", "#9fd8fa"];

  /* ================= GandalfHardcore layered sprite rig =================
   * Real 800x448 aligned PNG layers (10x7 grid of 80x64 frames per sheet):
   * rows 1-4 walk cycles (down/left/right/up), row 5 punch, row 6 kick.
   * Layers stack in order: skin -> pants -> shirt -> hair -> hand item. */
  const GANDALF_COSTUME = { bagani: "green", mandirigma: "orange", dalang: "purple", defector: "blue" };
  const GANDALF_HAIR = { short: "g_hair1", long: "g_hair2", mohawk: "g_hair3", bald: "" };

  const Gandalf = {
    layers: {}, pending: 0, ready: false,
    init() {
      if (typeof Image === "undefined") return;
      const src = (typeof window !== "undefined" && window.__TIDES_ASSETS__) || {};
      let keys = 0;
      for (const [key, url] of Object.entries(src)) {
        if (!/^g_/.test(key) || !url) continue;
        keys += 1;
        this.pending += 1;
        const img = new Image();
        img.onload = () => {
          this.pending -= 1;
          if (this.pending <= 0) { this.ready = true; this.refresh(); }
        };
        img.onerror = () => { this.pending -= 1; };
        img.src = url;
        this.layers[key] = img;
      }
      if (keys === 0) return;
      if (this.pending <= 0) { this.ready = true; this.refresh(); }
    },
    draw(ctx, key) {
      const img = this.layers[key];
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0);
    },
    composePlayer(app) {
      if (!this.ready || typeof makeCanvas !== "function") return null;
      const look = app || {};
      const c = makeCanvas(800, 448);
      const ctx = c.getContext && c.getContext("2d");
      if (!ctx || typeof ctx.drawImage !== "function") return null;
      this.draw(ctx, "g_skin");
      this.draw(ctx, "g_pants_" + (GANDALF_COSTUME[look.costume] || "green"));
      this.draw(ctx, "g_shirt_" + (GANDALF_COSTUME[look.costume] || "green"));
      const hair = GANDALF_HAIR[look.hair || "short"];
      if (hair) this.draw(ctx, hair);
      this.draw(ctx, "g_sword");
      return c;
    },
    sprite(key, w, h) {
      const img = this.layers[key];
      if (!img || !img.complete || !img.naturalWidth || typeof makeCanvas !== "function") return null;
      const c = makeCanvas(w, h);
      const ctx = c.getContext && c.getContext("2d");
      if (!ctx || typeof ctx.drawImage !== "function") return null;
      ctx.drawImage(img, 0, 0, w, h, 0, 0, w, h);
      return c;
    },
    refresh() {
      if (typeof Forge === "undefined" || !Forge.sprites) return;
      Forge.sprites.playerSheet = this.composePlayer(Run.appearance);
      if (Forge.sprites.enemies) {
        const green = this.sprite("g_slime_green", 64, 48);
        const blue = this.sprite("g_slime_blue", 64, 48);
        const red = this.sprite("g_slime_red", 64, 48);
        if (green) Forge.sprites.enemies.E_Bog_Slime = green;
        if (blue) Forge.sprites.enemies.E_Abyss_Slime = blue;
        if (red) Forge.sprites.enemies.E_Cinder_Slime = red;
      }
      if (typeof refreshAppearance === "function" && typeof el === "function" && el("look-preview")) refreshAppearance();
    },
  };

  function applyHair(rows, style) {
    if (style === "long") {
      return rows.map((r, i) => (i >= 6 && i <= 8 ? "H" + r.slice(1, 10) + "H" : r));
    }
    if (style === "mohawk") {
      const out = rows.slice();
      out[0] = ".....H.....";
      out[1] = "...HHHH....";
      return out;
    }
    if (style === "bald") {
      const out = rows.slice();
      out[0] = "...........";
      out[1] = "..SSSSSS...";
      return out;
    }
    return rows;
  }

  function forgePlayer(app) {
    const look = app || {};
    const costume = COSTUMES.find((o) => o.id === look.costume) || COSTUMES[0];
    const c = makeCanvas(40, 48);
    Forge_drawHumanoid(c, {
      rows: applyHair(PIX.humanoid, look.hair || "short"),
      cloth: costume.cloth, accent: costume.accent,
      eye: look.eye || "#27D99B",
      skin: "#c99e76", hair: "#3d2b1f", blade: true,
    });
    return c;
  }

  function stageDialogue(stage) {
    const lines = {
      1: "You feel it, don't you? The tide pulling toward the Throne. Keep climbing, wanderer.",
      2: "The Ironclad believe their god is machinery. Fools. Something older wears their boilers.",
      3: "Halfway. The spirits whisper your name now — some in gratitude, some in hunger.",
      4: "I chose you for this run, you know. Out of every wanderer... I chose you.",
      5: "The deeper stages twist fate itself. Do not trust the shrines from here on.",
      6: "The Moon-Devourer was only a herald. What sleeps beneath Stage 13 has no name yet.",
      7: "Strange. Every stage you clear, my staff grows heavier...",
      8: "Forgive an old man's silence. I am merely... counting the waves remaining.",
      9: "The abyssal ruins remember the first betrayal. Soon you will remember it too.",
      10: "Two stages left. When you meet what waits — remember I taught you everything.",
      11: "The spirits have stopped speaking to me. They are afraid of what I am about to become.",
      12: "One more stage, wanderer. One more, and you will finally understand why I smiled.",
    };
    return lines[stage] || "The tide waits for no one.";
  }

  /* ================= arena ================= */

  function setText(id, text) {
    const node = el(id);
    if (node) node.textContent = text;
  }

  function formulaPart(formula, key) {
    const parts = String(formula || "").split(/[;.]/);
    const seg = parts.find((p) => new RegExp(key, "i").test(p));
    return seg || String(formula || "");
  }

  function lineHit(ex, ey, ang, len, px, py, width) {
    const dx = px - ex;
    const dy = py - ey;
    const proj = dx * Math.cos(ang) + dy * Math.sin(ang);
    if (proj < 0 || proj > len) return false;
    return Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang)) < width;
  }

  const Arena = {
    ctx: null,
    enemies: [],
    projectiles: [],
    vfx: [],
    orbs: [],
    numbers: [],
    totems: [],
    particles: [],
    hotbarCooldowns: [],
    hotbarButtons: [],
    normalCd: 0,
    heavyCd: 0,
    dodgeCd: 0,
    paused: false,
    running: false,
    stage: 1,
    wave: 0,
    waveActive: false,
    betweenWaves: false,
    waveDelay: 0,
    waveBannerT: 0,
    bannerText: "",
    shake: 0,
    aimX: W / 2,
    aimY: H / 2,
    keys: {},
    bossPending: false,
    player: {
      x: W / 2, y: H - 90, hp: 100, maxHp: 100, facing: 1,
      hitT: 0, iframes: 0, attackAnim: 0, statuses: {}, shield: 0, dodgeT: 0,
    },

    theme() { return Run.actOf(this.stage); },

    enemyScale() { return 1 + (this.stage - 1) * 0.14 + Math.max(0, this.wave - 1) * 0.03; },

    findEnemyRow(name) {
      const needle = String(name || "").toLowerCase();
      return DataCache.enemies.find((r) => String(r.Name).toLowerCase() === needle
        || String(r.DisplayName || "").toLowerCase().includes(needle)
        || String(r.Name).toLowerCase().includes(needle)) || DataCache.enemies[0];
    },

    parseWaves(text) {
      const out = [];
      const re = /Wave\s*(\d+)\s*:\s*([^.]*)(?:\.|$)/gi;
      let match;
      while ((match = re.exec(String(text || ""))) !== null) {
        const spawns = [];
        for (const piece of match[2].split(/,| and /i)) {
          const pm = piece.trim().match(/(\d+)\s*x\s*(.+)/);
          if (pm) spawns.push({ count: Number(pm[1]), name: pm[2].trim() });
        }
        out.push({ wave: Number(match[1]), spawns });
      }
      return out;
    },

    wavePool() {
      const act = this.theme();
      if (act === "act1") return ["E_Aswang_Stalker", "E_Mambabarang_Hexer", "E_Penanggalan_Hoverer", "E_Leyak_Swallower", "E_Sigbin_Dasher", "E_Aswang_Spinner", "E_Ungo_Shade", "E_Bog_Slime"];
      if (act === "act2") return ["E_Krasue_Glutton", "E_Ma_Da_Drowner", "E_Naga_Sentinel", "E_Cog_Templar_Vanguard", "E_Steam_Adept", "E_Tikbalang_Outrider", "E_Cog_Hound_Mk2", "E_Steam_Gunner", "E_Mananggal_Seeker", "E_Abyss_Slime"];
      if (act === "act3") return ["E_Outlaw_Preacher", "E_Cog_Elephant_WarEngine", "E_White_Sun_Inquisitor", "E_Naga_Sentinel", "E_Penanggalan_Hoverer", "E_Kapre_Bruteling", "E_Clockwork_Golem", "E_Void_Wraith", "E_Steam_Gunner", "E_Cinder_Slime"];
      return ["E_Aswang_Stalker", "E_Cog_Templar_Vanguard", "E_Naga_Sentinel", "E_White_Sun_Inquisitor", "E_Clockwork_Golem", "E_Void_Wraith", "E_Cog_Elephant_WarEngine"];
    },

    spawnEnemy(rowRef, isBoss) {
      const row = typeof rowRef === "string" ? this.findEnemyRow(rowRef) : rowRef;
      if (!row || !row.Name) return null;
      const stats = Object.assign({}, eff(), { Wave: Math.max(1, this.wave) });
      const formula = String(row.ScalingFormula || "");
      let hp = Rules.parseFormula(formulaPart(formula, "HP"), stats);
      if (!hp || hp < 10) hp = isBoss ? 320 : 70;
      let dmg = Rules.parseFormula(formulaPart(formula, "Damage"), stats);
      if (!dmg || dmg < 1) dmg = isBoss ? 16 : 8;
      const scale = this.enemyScale() * (isBoss ? 2.2 : 1);
      hp = Math.max(18, Math.round(hp * scale));
      let sprite = (Forge.sprites.bosses || {})[row.Name] || (Forge.sprites.enemies || {})[row.Name] || Forge.sprites.player;
      const name = String(row.Name);
      const ranged = /Hexer|Penanggalan|Adept|Inquisitor|Gunner/.test(name) || !!isBoss;
      const flying = /Penanggalan|Leyak|Krasue|Mananggal|Wraith/.test(name);
      const enemy = {
        row, name: row.DisplayName || row.Name,
        x: rand(60, W - 60),
        y: rand(GROUND_TOP + 40, H - 50),
        hp, maxHp: hp,
        dmg: dmg * (isBoss ? 1.1 : 0.6),
        speed: isBoss ? 72 : rand(62, 96),
        ranged, flying, isBoss: !!isBoss,
        sprite, cd: rand(0.6, 1.6), windup: 0, telegraph: null,
        statuses: {}, hitT: 0, phase: 1, addCd: 0,
        xp: Math.round((isBoss ? 130 : 9) + this.wave * 2 + this.stage),
        gold: Math.round((isBoss ? 40 : 2) + this.wave * 0.5 + this.stage),
        bob: rand(0, 6), scale: isBoss ? 1.5 : 1,
      };
      this.enemies.push(enemy);
      return enemy;
    },

    spawnWave() {
      this.wave += 1;
      Run.wavesCleared = this.wave;
      this.waveActive = true;
      this.betweenWaves = false;
      this.waveBannerT = 1.8;
      this.bannerText = this.wave >= WAVES_PER_STAGE ? "BOSS WAVE" : "WAVE " + this.wave;
      Sfx.play("wave");
      if (this.wave >= WAVES_PER_STAGE) {
        if (Run.stage >= STAGES) { this.spawnAntichrist(); return; }
        const bossRow = DataCache.bossRows[Run.stage];
        if (bossRow) {
          this.spawnEnemy(bossRow, true);
          guideSay("The ground trembles. Something ancient answers the iron gods' call...", "warn");
          Sfx.play("boss");
        } else {
          this.spawnEnemy(pick(this.wavePool()), true);
        }
        return;
      }
      if (this.wave === 5 && Run.stage < STAGES) {
        const mini = this.spawnEnemy(pick(this.wavePool()), true);
        if (mini) {
          mini.isMini = true;
          mini.hp = Math.round(mini.hp * 0.55);
          mini.maxHp = mini.hp;
          mini.scale = 1.25;
          mini.xp = Math.round(mini.xp * 1.5);
          mini.gold = Math.round(mini.gold * 3);
        }
        this.bannerText = "MINI BOSS";
        guideSay("A champion of the tide approaches — watch the red lines!", "warn");
        return;
      }
      const count = Math.min(30, 5 + Math.floor(this.wave * 1.8) + Math.floor(this.stage / 2));
      const pool = this.wavePool();
      for (let i = 0; i < count; i += 1) this.spawnEnemy(pick(pool), false);
    },

    spawnAntichrist() {
      this.bossPending = true;
      const heraldRow = Data.getRow("enemies", "NPC_GUIDE_JuanBungo") || finalBossRow();
      const herald = this.spawnEnemy(heraldRow, true);
      if (herald) { herald.invulnerable = true; herald.herald = true; }
      guideSay("So you climbed all thirteen stages to my Throne, wanderer... I confess, I grew fond of you.", "warn");
      Sfx.play("boss");
      setTimeout(() => {
        const idx = this.enemies.indexOf(herald);
        if (idx >= 0) this.enemies.splice(idx, 1);
        const boss = this.spawnEnemy(finalBossRow(), true);
        if (boss) {
          boss.isFinal = true;
          boss.ranged = true;
          boss.maxHp = Math.max(600, Math.round(1400 * this.enemyScale()));
          boss.hp = boss.maxHp;
          boss.xp = 600;
        }
        guideSay("BEHOLD! The mask falls. I am Juan Bungo — the Antichrist the iron gods prayed to!", "angry");
        this.waveBannerT = 2.2;
        this.bannerText = "THE ANTICHRIST";
        Sfx.play("boss");
      }, 2600);
    },

    enterStage(stage) {
      Run.stage = stage;
      this.stage = stage;
      this.wave = 0;
      this.enemies = [];
      this.projectiles = [];
      this.vfx = [];
      this.orbs = [];
      this.numbers = [];
      this.totems = [];
      this.particles = [];
      this.ambient = [];
      this.hotbarCooldowns = [];
      this.bossPending = false;
      this.paused = false;
      this.running = true;
      this.betweenWaves = true;
      this.waveDelay = 0.9;
      this.waveBannerT = 2;
      this.bannerText = "STAGE " + stage;
      this.shake = 0;
      const d = derive();
      this.player.maxHp = d.maxHp;
      this.player.hp = State.playerHp > 0 ? Math.min(State.playerHp, d.maxHp) : d.maxHp;
      this.player.x = W / 2;
      this.player.y = H - 90;
      this.player.iframes = 1;
      this.player.statuses = {};
      last = 0;
      const canvas = el("arena-canvas");
      if (canvas && canvas.getContext) this.ctx = canvas.getContext("2d");
      hideShop();
      this.refreshHotbar();
      this.refreshHud();
      showScreen("arena");
    },

    nextWaveIfCleared() {
      if (!this.waveActive) return;
      if (this.paused || this.bossPending) return;
      if (this.enemies.some((e) => !e.herald)) return;
      this.waveActive = false;
      if (this.wave >= WAVES_PER_STAGE) this.stageClear();
      else { this.betweenWaves = true; this.waveDelay = 1.1; }
    },

    stageClear() {
      this.betweenWaves = false;
      if (Run.stage >= STAGES) {
        this.running = false;
        Run.clearSave();
        Sfx.play("level");
        const overlay = el("run-overlay");
        if (overlay) {
          overlay.textContent = "THE THRONE IS SILENT.\n\nJuan Bungo has fallen. The tide recedes, the spirits sing your name,\nand the Ironclad League burns its last boiler in grief.\n\nYOU HAVE FINISHED THE TIDE OF IRON & SPIRIT\nLevel " + Run.level + " - " + Run.kills + " kills\n\nCLICK TO RETURN TO THE SHRINE";
          overlay.style.display = "flex";
        }
        return;
      }
      const heal = Math.round(derive().maxHp * 0.3);
      this.player.hp = Math.min(derive().maxHp, this.player.hp + heal);
      State.playerHp = Math.round(this.player.hp);
      Run.save();
      const btn = el("next-room");
      if (btn) btn.style.display = "block";
      guideSay(stageDialogue(Run.stage), "calm");
      showShop();
      Sfx.play("wave");
    },

    advanceStage() {
      const btn = el("next-room");
      if (btn) btn.style.display = "none";
      hideShop();
      this.enterStage(Run.stage + 1);
    },

    refreshHud() {
      const acts = { act1: "Mausoleum Shores", act2: "Ironclad Foundries", act3: "Abyssal Ruins", throne: "The Violet Throne" };
      setText("room-label", "STAGE " + this.stage + " \u2014 " + (acts[this.theme()] || ""));
      setText("wave-label", "WAVE " + this.wave + "/" + WAVES_PER_STAGE + "  \u00b7  FOES: " + this.enemies.length);
      const hpBar = el("hud-hp");
      if (hpBar) {
        hpBar.max = Math.max(1, Math.round(this.player.maxHp));
        hpBar.value = Math.max(0, Math.round(this.player.hp));
      }
      setText("hud-hp-text", "HP " + Math.max(0, Math.round(this.player.hp)) + " / " + Math.round(this.player.maxHp)
        + "  \u00b7  LV " + Run.level + "  \u00b7  XP " + Run.xp + "/" + Run.xpNeed
        + "  \u00b7  GOLD " + (Run.gold || 0));
      const wpn = State.primaryWeaponRow();
      const hol = State.holsteredWeaponRow();
      setText("hud-weapon", (wpn ? wpn.DisplayName : "Bare Fists") + " [" + weaponElement(wpn) + "]"
        + (hol ? "   Q\u2192 " + hol.DisplayName : ""));
      for (let i = 0; i < this.hotbarButtons.length; i += 1) {
        const btn = this.hotbarButtons[i];
        if (btn) btn.disabled = (this.hotbarCooldowns[i] || 0) > 0;
      }
    },

    refreshHotbar() {
      const bar = el("hotbar");
      this.hotbarButtons = [];
      if (!bar) return;
      bar.textContent = "";
      Run.skills.slice(0, 6).forEach((skillName, i) => {
        const row = DataCache.skills.find((r) => r.Name === skillName);
        const btn = document.createElement("button");
        btn.className = "hotbar-btn";
        btn.textContent = (i + 1) + "\n" + (row ? String(row.DisplayName).split(" ")[0].slice(0, 7) : "?");
        btn.onclick = () => this.useSkill(i);
        bar.appendChild(btn);
        this.hotbarButtons.push(btn);
      });
    },

    spawnBurst(x, y, color, count, speed) {
      for (let i = 0; i < (count || 8); i += 1) {
        const ang = rand(0, Math.PI * 2);
        const spd = rand(speed * 0.3 || 40, speed || 140);
        this.particles.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 40,
          life: rand(0.25, 0.6), max: 0.6, color,
          size: Math.random() < 0.3 ? 3 : 2,
        });
      }
    },

    autoAttack() {
      if (this.normalCd > 0 || !this.running || this.paused) return;
      const wpn = State.primaryWeaponRow();
      if (!wpn) return;
      const ranged = /Crossbow|Firearm|Alchemical|Bow|Rifle|Flask|Repeating/i.test(Data.weaponTag(wpn));
      const range = ranged ? 430 : 115;
      let best = null;
      let bestD = Infinity;
      for (const e of this.enemies) {
        if (e.herald) continue;
        const dd = dist(this.player.x, this.player.y, e.x, e.y);
        if (dd < range && dd < bestD) { best = e; bestD = dd; }
      }
      if (!best) return;
      this.aimX = best.x;
      this.aimY = best.y - 10;
      this.playerAttack(false);
    },

    playerAttack(heavy) {
      if (!this.running || this.paused) return;
      const d = derive();
      const wpn = State.primaryWeaponRow();
      if (heavy ? this.heavyCd > 0 : this.normalCd > 0) return;
      const cdBase = heavy ? HEAVY_COOLDOWN : NORMAL_COOLDOWN;
      const cd = cdBase * Math.max(0.55, 1 - eff().Agility * 0.002);
      if (heavy) this.heavyCd = cd; else this.normalCd = cd;
      let dmg = Rules.weaponDamage(wpn, eff()) * (1 + (Run.buffs.attack || 0));
      if (heavy) dmg *= 1.8;
      const element = weaponElement(wpn);
      const tag = Data.weaponTag(wpn);
      const p = this.player;
      p.facing = this.aimX < p.x ? -1 : 1;
      p.attackAnim = 0.18;
      const isRanged = /Crossbow|Firearm|Alchemical|Bow|Rifle|Flask|Repeating/i.test(tag);
      if (isRanged) {
        const ang = Math.atan2(this.aimY - p.y, this.aimX - p.x);
        this.projectiles.push({
          x: p.x, y: p.y - 14, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
          dmg, element, fromPlayer: true, life: 1.4,
          color: element === "Cursed" ? "#b829e3" : element === "Soaked" ? "#3f8fd8" : element === "Bleed" ? "#c84a4a" : "#ffd75e",
        });
        Sfx.play("shoot");
      } else {
        const reach = heavy ? 135 : 105;
        const arc = heavy ? 150 : 120;
        const ang = Math.atan2(this.aimY - p.y, this.aimX - p.x);
        this.vfx.push({ x: p.x + Math.cos(ang) * 30, y: p.y - 10, sprite: "slash", life: 0.18, max: 0.18, rot: ang });
        const victims = this.enemies.slice();
        for (const e of victims) {
          const dd = dist(p.x, p.y, e.x, e.y);
          if (dd > reach + (e.isBoss ? 30 : 0)) continue;
          const ea = Math.atan2(e.y - p.y, e.x - p.x);
          let diff = Math.abs(ea - ang);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < (arc * Math.PI) / 360) this.hitEnemy(e, dmg, element);
        }
        Sfx.play(heavy ? "crit" : "hit");
      }
    },

    hitEnemy(enemy, dmg, element) {
      if (!enemy || enemy.invulnerable) {
        if (enemy) this.numbers.push({ x: enemy.x, y: enemy.y - 30, txt: "IMMUNE", life: 0.6, color: "#9fd8fa" });
        return 0;
      }
      let final = dmg;
      const combo = HIT_COMBOS[element];
      if (combo && enemy.statuses[combo.status]) {
        final *= 1 + combo.pct;
        delete enemy.statuses[combo.status];
        Sfx.play("combo");
        setText("hud-combo", "COMBO! " + Math.round(final));
        setTimeout(() => setText("hud-combo", ""), 900);
      }
      const d = derive();
      const isCrit = Math.random() < d.crit;
      if (isCrit) final *= d.critDmg;
      final = Math.max(1, Math.round(final));
      enemy.hp -= final;
      enemy.hitT = 0.15;
      this.spawnBurst(enemy.x, enemy.y - 14, isCrit ? "#ffd75e" : "#e8e2d2", isCrit ? 10 : 5, 160);
      if (element === "Soaked" || element === "Cursed" || element === "Bleed" || element === "Scorched" || element === "Shocked") {
        Rules.applyStatusWithCombo(enemy.statuses, element, 1);
      }
      this.numbers.push({
        x: enemy.x + rand(-8, 8), y: enemy.y - 34,
        txt: (isCrit ? "!" : "") + final, life: 0.7,
        color: isCrit ? "#ffd75e" : element === "Cursed" ? "#b829e3" : "#ece6d9",
      });
      if (d.lifesteal > 0) this.player.hp = Math.min(d.maxHp, this.player.hp + final * d.lifesteal);
      if (enemy.hp <= 0) this.killEnemy(enemy);
      return final;
    },

    killEnemy(enemy) {
      const idx = this.enemies.indexOf(enemy);
      if (idx < 0) return;
      this.enemies.splice(idx, 1);
      Run.kills += 1;
      Run.gold += Math.round((enemy.gold || 3) * (enemy.isBoss ? 1 : 1));
      Sfx.play("die");
      this.spawnBurst(enemy.x, enemy.y - 14, enemy.isBoss ? "#ffd75e" : "#c84a4a", enemy.isBoss ? 26 : 12, 220);
      this.vfx.push({ x: enemy.x, y: enemy.y - 12, sprite: "curse", life: 0.35, max: 0.35 });
      if (Math.random() < 0.22) this.orbs.push({ x: enemy.x, y: enemy.y, life: 8 });
      this.gainXp(enemy.xp);
    },

    gainXp(amount) {
      Run.xp += Math.round(amount);
      let leveled = false;
      while (Run.xp >= Run.xpNeed) {
        Run.xp -= Run.xpNeed;
        Run.level += 1;
        Run.xpNeed = Math.round(Run.xpNeed * 1.35 + 15);
        leveled = true;
      }
      if (leveled) {
        Sfx.play("level");
        State.playerHp = Math.round(this.player.hp);
        Run.save();
        this.paused = true;
        offerCards();
      }
    },

    useSkill(slot) {
      if (!this.running || this.paused) return;
      const skillName = Run.skills[slot];
      if (!skillName) return;
      if ((this.hotbarCooldowns[slot] || 0) > 0) return;
      const row = DataCache.skills.find((r) => r.Name === skillName);
      if (!row) return;
      const def = skillDef(row);
      const wpn = State.primaryWeaponRow();
      const compat = Rules.evaluateWeaponCompatibility(def.tag, Data.weaponTag(wpn));
      const d = derive();
      const dmg = Rules.weaponDamage(wpn, eff()) * def.power * (compat.damage_multiplier || 1) * (1 + (Run.buffs.attack || 0));
      this.hotbarCooldowns[slot] = def.cd * (1 + (compat.extra_cooldown || 0)) * (1 - d.cdr);
      Sfx.play("cast");
      const p = this.player;
      this.vfx.push({ x: p.x, y: p.y - 14, sprite: def.vfx, life: 0.4, max: 0.4 });
      const ang = Math.atan2(this.aimY - p.y, this.aimX - p.x);
      const step = (dist_, cap) => {
        p.x = clamp(p.x + Math.cos(ang) * dist_, 30, W - 30);
        p.y = clamp(p.y + Math.sin(ang) * dist_, GROUND_TOP + 20, H - 40);
        if (cap) { p.x = clamp(p.x, 30, W - 30); p.y = clamp(p.y, GROUND_TOP + 20, H - 40); }
      };
      if (def.kind === "dash") {
        step(190, true);
        for (const e of this.enemies.slice()) {
          if (dist(p.x, p.y, e.x, e.y) < 90) this.hitEnemy(e, dmg, "Lightning");
        }
      } else if (def.kind === "leap") {
        step(240, true);
        p.iframes = Math.max(p.iframes, 0.3);
        for (const e of this.enemies.slice()) {
          if (dist(p.x, p.y, e.x, e.y) < 130) {
            e.cd += 1.2;
            this.hitEnemy(e, dmg, "Physical");
          }
        }
      } else if (def.kind === "rain") {
        for (let i = 0; i < 12; i += 1) {
          this.projectiles.push({
            x: p.x + rand(-40, 40), y: p.y - rand(30, 140),
            vx: rand(-90, 90), vy: rand(180, 320),
            dmg: dmg * 0.5, element: "Bleed", fromPlayer: true, life: 1.2, color: "#c84a4a",
          });
        }
      } else if (def.kind === "totem") {
        this.totems.push({ x: p.x + Math.cos(ang) * 70, y: p.y + Math.sin(ang) * 40, life: 8, pulse: 0, dmg: dmg * 0.6 });
      } else if (def.kind === "spin") {
        for (const e of this.enemies.slice()) {
          if (dist(p.x, p.y, e.x, e.y) < 140) {
            e.x = clamp(e.x + Math.cos(ang) * 40, 20, W - 20);
            this.hitEnemy(e, dmg, "Physical");
          }
        }
      }
      const backlash = Rules.rollBacklash(compat, d.maxHp);
      if (backlash) {
        guideSay("The spirit rebels against the foreign rite! BACKLASH!", "warn");
        this.damagePlayer(backlash.self_damage, true);
        if (backlash.corrupted) this.vfx.push({ x: p.x, y: p.y - 14, sprite: "curse", life: 0.6, max: 0.6 });
      }
    },

    swapWeapons() {
      if (!State.holsteredWeaponId) {
        guideSay("No holstered blade. Only the Hybrid Path earns the [Q] quick-swap.", "warn");
        return;
      }
      const a = State.primaryWeaponId;
      State.primaryWeaponId = State.holsteredWeaponId;
      State.holsteredWeaponId = a;
      Sfx.play("shoot");
      this.refreshHud();
    },

    dodge() {
      if (this.dodgeCd > 0 || !this.running) return;
      this.dodgeCd = DODGE_COOLDOWN;
      this.player.iframes = DODGE_IFRAMES;
      this.player.dodgeT = 0.2;
      Sfx.play("shoot");
    },

    damagePlayer(raw, pierce, boss) {
      const p = this.player;
      if (!this.running || (!pierce && p.iframes > 0)) return;
      const d = derive();
      const cap = p.maxHp * (boss ? MAX_HIT_BOSS_PCT : MAX_HIT_PCT);
      let dmg = Math.min(raw * (pierce ? 1 : 1 - d.mitigation), cap);
      if (p.shield > 0 && !pierce) {
        const absorbed = Math.min(p.shield, dmg);
        p.shield -= absorbed;
        dmg -= absorbed;
      }
      p.hp -= dmg;
      p.hitT = 0.2;
      p.iframes = 0.35;
      this.shake = Math.min(10, this.shake + 4);
      this.numbers.push({ x: p.x, y: p.y - 40, txt: "-" + Math.round(dmg), life: 0.7, color: "#e52633" });
      State.playerHp = Math.max(0, Math.round(p.hp));
      Sfx.play("hurt");
      if (p.hp <= 0) this.gameOver();
    },

    gameOver() {
      this.running = false;
      Run.clearSave();
      const overlay = el("run-overlay");
      if (overlay) {
        overlay.textContent = "YOU HAVE FALLEN.\n\nThe tide claims another wanderer on Stage " + this.stage
          + ", wave " + this.wave + ".\nLevel " + Run.level + " \u00b7 " + Run.kills + " kills\n\nCLICK TO RETURN TO THE SHRINE";
        overlay.style.display = "flex";
      }
    },

    update(dt) {
      const p = this.player;
      const d = derive();
      p.iframes -= dt;
      p.hitT -= dt;
      p.attackAnim -= dt;
      p.dodgeT -= dt;
      this.normalCd -= dt;
      this.heavyCd -= dt;
      this.dodgeCd -= dt;
      this.waveBannerT -= dt;
      this.shake = Math.max(0, this.shake - dt * 22);
      for (let i = 0; i < this.hotbarCooldowns.length; i += 1) {
        if (this.hotbarCooldowns[i] > 0) this.hotbarCooldowns[i] = Math.max(0, this.hotbarCooldowns[i] - dt);
      }
      let mx = 0;
      let my = 0;
      const k = this.keys;
      if (k.KeyA || k.ArrowLeft) mx -= 1;
      if (k.KeyD || k.ArrowRight) mx += 1;
      if (k.KeyW || k.ArrowUp) my -= 1;
      if (k.KeyS || k.ArrowDown) my += 1;
      const anim = this.pAnim || (this.pAnim = { dir: 0, t: 0, moving: false });
      if (mx || my) {
        const len = Math.hypot(mx, my);
        const spd = d.speed * (p.dodgeT > 0 ? 2.4 : 1);
        p.x = clamp(p.x + (mx / len) * spd * dt, 30, W - 30);
        p.y = clamp(p.y + (my / len) * spd * dt, GROUND_TOP + 20, H - 40);
        if (!mx) p.facing = 0;
        else p.facing = mx > 0 ? 1 : -1;
        anim.moving = true;
        anim.t += dt;
        anim.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 2 : 1) : (my > 0 ? 0 : 3);
      } else if (anim) {
        anim.moving = false;
        anim.t = 0;
      }
      if (p.facing === 0) p.facing = this.aimX < p.x ? -1 : 1;
      for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
        const pr = this.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        let dead = pr.life <= 0 || pr.x < 0 || pr.x > W || pr.y < 0 || pr.y > H;
        if (!dead && pr.fromPlayer) {
          for (const e of this.enemies.slice()) {
            if (dist(pr.x, pr.y, e.x, e.y - 10) < 22 * e.scale + 8) {
              this.hitEnemy(e, pr.dmg, pr.element);
              dead = true;
              break;
            }
          }
        } else if (!dead) {
          if (dist(pr.x, pr.y, p.x, p.y - 10) < 20) {
            this.damagePlayer(pr.dmg, false, pr.boss);
            dead = true;
          }
        }
        if (dead) this.projectiles.splice(i, 1);
      }
      for (let i = this.orbs.length - 1; i >= 0; i -= 1) {
        const orb = this.orbs[i];
        orb.life -= dt;
        const dd = dist(orb.x, orb.y, p.x, p.y);
        if (dd < 150) {
          orb.x += ((p.x - orb.x) / dd) * 220 * dt;
          orb.y += ((p.y - orb.y) / dd) * 220 * dt;
        }
        if (dd < 24) {
          p.hp = Math.min(d.maxHp, p.hp + 12);
          this.numbers.push({ x: p.x, y: p.y - 44, txt: "+12", life: 0.6, color: "#27D99B" });
          this.orbs.splice(i, 1);
        } else if (orb.life <= 0) this.orbs.splice(i, 1);
      }
      for (let i = this.totems.length - 1; i >= 0; i -= 1) {
        const totem = this.totems[i];
        totem.life -= dt;
        totem.pulse -= dt;
        if (totem.pulse <= 0) {
          totem.pulse = 0.9;
          for (const e of this.enemies.slice()) {
            if (dist(totem.x, totem.y, e.x, e.y) < 150) this.hitEnemy(e, totem.dmg, "Curse");
          }
          p.hp = Math.min(d.maxHp, p.hp + 3);
        }
        if (totem.life <= 0) this.totems.splice(i, 1);
      }
      for (let i = this.vfx.length - 1; i >= 0; i -= 1) {
        this.vfx[i].life -= dt;
        if (this.vfx[i].life <= 0) this.vfx.splice(i, 1);
      }
      for (let i = this.numbers.length - 1; i >= 0; i -= 1) {
        const n = this.numbers[i];
        n.life -= dt;
        n.y -= 34 * dt;
        if (n.life <= 0) this.numbers.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      const amColors = { act1: "#9fd8fa", act2: "#e8922d", act3: "#b829e3", throne: "#e52633" };
      if (this.ambient.length < 42 && Math.random() < 0.4) {
        this.ambient.push({
          x: rand(0, W), y: rand(GROUND_TOP - 170, H - 20),
          vx: rand(-6, 10), vy: rand(-14, -5),
          size: Math.random() < 0.2 ? 2 : 1,
          alpha: rand(0.15, 0.5), tw: rand(0, 6.28),
          color: amColors[this.theme()] || "#ece6d9",
        });
      }
      for (let i = this.ambient.length - 1; i >= 0; i -= 1) {
        const am = this.ambient[i];
        am.tw += dt * 2.4;
        am.x += (am.vx + Math.sin(am.tw) * 6) * dt;
        am.y += am.vy * dt;
        if (am.y < GROUND_TOP - 190 || am.x < -10 || am.x > W + 10) this.ambient.splice(i, 1);
      }
      for (const e of this.enemies.slice()) this.updateEnemy(e, dt);
      this.autoAttack();
      if (this.betweenWaves && !this.paused && this.running) {
        this.waveDelay -= dt;
        if (this.waveDelay <= 0) this.spawnWave();
      }
      this.nextWaveIfCleared();
      this.refreshHud();
    },

    updateEnemy(e, dt) {
      if (e.hitT > 0) e.hitT -= dt;
      e.bob += dt * 3;
      for (const key of Object.keys(e.statuses)) {
        e.statuses[key] -= dt;
        if (e.statuses[key] <= 0) delete e.statuses[key];
      }
      const p = this.player;
      const dd = dist(e.x, e.y, p.x, p.y);
      if (e.isFinal) {
        const ratio = e.hp / e.maxHp;
        e.phase = ratio > 0.6 ? 1 : ratio > 0.3 ? 2 : 3;
        e.addCd -= dt;
        if (e.phase >= 2 && e.addCd <= 0 && this.enemies.length < 6) {
          e.addCd = 5;
          this.spawnEnemy("E_Aswang_Stalker", false);
          guideSay("The throne calls its thralls!", "angry");
        }
        if (e.cd > 0) {
          e.cd -= dt;
        } else if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            const base = Math.atan2(p.y - e.y, p.x - e.x);
            const shots = 2 + e.phase;
            for (let i = 0; i < shots; i += 1) {
              const spread = (i - (shots - 1) / 2) * 0.22;
              this.projectiles.push({
                x: e.x, y: e.y - 14, vx: Math.cos(base + spread) * 300, vy: Math.sin(base + spread) * 300,
                dmg: e.dmg, element: e.phase >= 3 ? "Scorched" : "Curse", fromPlayer: false,
                life: 2.4, color: e.phase >= 3 ? "#e8922d" : "#b829e3",
              });
            }
            e.cd = Math.max(0.8, 2.4 - e.phase * 0.4);
          }
        } else {
          e.windup = TELEGRAPH_TIME;
          e.telegraph = { angle: Math.atan2(p.y - e.y, p.x - e.x), length: 430, width: 26 };
        }
        if (dd > 220) {
          e.x += ((p.x - e.x) / dd) * e.speed * dt;
          e.y += ((p.y - e.y) / dd) * e.speed * dt * 0.5;
        }
        return;
      }
      const aggro = e.isBoss ? 9999 : 760;
      if (dd > aggro) return;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          const tele = e.telegraph || { angle: Math.atan2(p.y - e.y, p.x - e.x), length: 95, width: 26 };
          if (e.ranged && dd < 430) {
            this.projectiles.push({
              x: e.x, y: e.y - 12, vx: Math.cos(tele.angle) * 300, vy: Math.sin(tele.angle) * 300,
              dmg: e.dmg, element: /Hexer|Penanggalan/.test(e.row.Name) ? "Curse" : "Physical",
              fromPlayer: false, life: 2, color: "#b829e3", boss: e.isBoss,
            });
            e.cd = 2.2;
          } else if (lineHit(e.x, e.y - 8, tele.angle, tele.length + 15, p.x, p.y, 30)) {
            this.damagePlayer(e.dmg, false, e.isBoss);
            const d = derive();
            if (d.thorns > 0) this.hitEnemy(e, d.thorns, "Physical");
            e.cd = 1.1;
          } else {
            e.cd = 0.6;
          }
          e.telegraph = null;
        }
        return;
      }
      if (e.cd > 0) {
        e.cd -= dt;
        return;
      }
      if (e.ranged && dd < 430 && dd > 120) {
        e.windup = TELEGRAPH_TIME;
        e.telegraph = { angle: Math.atan2(p.y - e.y, p.x - e.x), length: 430, width: 26 };
        return;
      }
      if (dd < 120) {
        e.windup = TELEGRAPH_TIME;
        e.telegraph = { angle: Math.atan2(p.y - e.y, p.x - e.x), length: 95, width: 26 };
        return;
      }
      const step = e.speed * dt;
      e.x += ((p.x - e.x) / dd) * step;
      e.y += ((p.y - e.y) / dd) * step * 0.6;
      e.x = clamp(e.x, 20, W - 20);
      e.y = clamp(e.y, GROUND_TOP + 20, H - 40);
    },

    draw() {
      const ctx = this.ctx;
      if (!ctx || typeof ctx.clearRect !== "function") return;
      const theme = this.theme();
      ctx.save();
      if (this.shake > 0) ctx.translate(rand(-this.shake, this.shake) * 0.5, rand(-this.shake, this.shake) * 0.5);
      ctx.fillStyle = "#0b0d14";
      ctx.fillRect(0, 0, W, H);
      const backdrop = (Forge.backdrops || {})[theme];
      if (backdrop && backdrop.far) {
        const px = this.player ? this.player.x : W / 2;
        const drift = (W / 2 - px) * 0.03 + Math.sin(performance.now() / 5200) * 7;
        ctx.drawImage(backdrop.far, Math.round(drift * 0.3) - 20, 0, W + 40, 220);
        ctx.drawImage(backdrop.mid, Math.round(drift * 0.6) - 20, 0, W + 40, 220);
        if (backdrop.rays) {
          if (typeof ctx.globalCompositeOperation === "string") {
            ctx.globalCompositeOperation = "screen";
            ctx.drawImage(backdrop.rays, 0, 0);
            ctx.globalCompositeOperation = "source-over";
          } else {
            ctx.drawImage(backdrop.rays, 0, 0);
          }
        }
        ctx.drawImage(backdrop.near, Math.round(drift) - 20, 0, W + 40, 220);
      } else if (backdrop) {
        ctx.drawImage(backdrop, 0, 0, W, 220);
      }
      const tile = (Forge.tiles || {})[theme];
      if (tile) {
        const rowsN = 6;
        const rowH = (H - GROUND_TOP) / rowsN;
        for (let r = 0; r < rowsN; r += 1) {
          const y = GROUND_TOP + r * rowH;
          const ts = 58 + r * 10;
          for (let x = -20; x < W + ts; x += ts) {
            ctx.drawImage(tile, 0, 0, 32, 32, Math.round(x), Math.round(y), Math.round(ts), Math.round(rowH) + 1);
          }
        }
      } else {
        ctx.fillStyle = "#1d2a26";
        ctx.fillRect(0, GROUND_TOP, W, H - GROUND_TOP);
      }
      const drawables = this.enemies.slice();
      drawables.push({ isPlayer: true, x: this.player.x, y: this.player.y });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) {
        if (d.isPlayer) this.drawPlayer(ctx);
        else this.drawEnemy(ctx, d);
      }
      for (const totem of this.totems) {
        ctx.fillStyle = "#3a2a55";
        ctx.fillRect(totem.x - 4, totem.y - 34, 8, 34);
        ctx.fillStyle = "#b829e3";
        ctx.beginPath();
        ctx.arc(totem.x, totem.y - 40, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const pr of this.projectiles) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = pr.color;
        ctx.fillRect(Math.round(pr.x - pr.vx * 0.03) - 4, Math.round(pr.y - pr.vy * 0.03) - 4, 8, 8);
        ctx.globalAlpha = 1;
        ctx.fillRect(Math.round(pr.x) - 3, Math.round(pr.y) - 3, 6, 6);
      }
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.max));
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.globalAlpha = 1;
      }
      for (const am of this.ambient) {
        ctx.globalAlpha = Math.max(0, Math.min(0.8, am.alpha * (0.6 + 0.4 * Math.sin(am.tw)))) * 0.8;
        ctx.fillStyle = am.color;
        ctx.fillRect(Math.round(am.x), Math.round(am.y), am.size, am.size);
        ctx.globalAlpha = 1;
      }
      for (const orb of this.orbs) {
        ctx.fillStyle = "#27D99B";
        ctx.beginPath();
        ctx.arc(orb.x, orb.y - Math.sin(orb.life * 4) * 3, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const v of this.vfx) {
        const sprite = (Forge.sprites.vfx || {})[v.sprite];
        if (!sprite) continue;
        const t = 1 - v.life / (v.max || 0.4);
        ctx.globalAlpha = Math.max(0, 1 - t);
        const size = 30 + t * 40;
        ctx.drawImage(sprite, Math.round(v.x - size / 2), Math.round(v.y - size / 2), Math.round(size), Math.round(size));
        ctx.globalAlpha = 1;
      }
      ctx.font = "bold 13px 'Courier New',monospace";
      ctx.textAlign = "center";
      for (const n of this.numbers) {
        ctx.globalAlpha = Math.min(1, n.life * 2);
        ctx.fillStyle = n.color;
        ctx.fillText(n.txt, Math.round(n.x), Math.round(n.y));
        ctx.globalAlpha = 1;
      }
      if (backdrop && backdrop.vignette) ctx.drawImage(backdrop.vignette, 0, 0);
      if (this.waveBannerT > 0) {
        ctx.globalAlpha = Math.min(1, this.waveBannerT);
        ctx.fillStyle = "#e8922d";
        ctx.font = "bold 42px 'Courier New',monospace";
        ctx.fillText(this.bannerText, W / 2, 130);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    },

    drawPlayer(ctx) {
      const p = this.player;
      if (p.iframes > 0 && Math.floor(p.iframes * 20) % 2 === 0 && p.dodgeT <= 0) return;
      const sprite = Forge.sprites.player;
      if (!sprite) return;
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const bob = Math.sin(performance.now() / 240) * 2;
      if (p.hitT > 0 && typeof ctx.filter === "string") ctx.filter = "brightness(2.2) saturate(0.4)";
      const sheet = Forge.sprites.playerSheet;
      if (sheet) {
        const anim = this.pAnim || { dir: 0, t: 0, moving: false };
        let row = 0;
        let frame = 0;
        if (p.attackAnim > 0) {
          row = 4;
          frame = Math.min(7, Math.floor((1 - p.attackAnim / 0.18) * 8));
        } else if (anim.moving) {
          row = anim.dir;
          frame = Math.floor(anim.t * 11) % 8;
        }
        ctx.drawImage(sheet, frame * 80, row * 64, 80, 64,
          Math.round(p.x - 20), Math.round(p.y - 44 + bob), 40, 48);
      } else {
        ctx.save();
        if (p.facing < 0) {
          ctx.translate(Math.round(p.x), 0);
          ctx.scale(-1, 1);
          ctx.drawImage(sprite, -20, Math.round(p.y - 44 + bob), 40, 48);
        } else {
          ctx.drawImage(sprite, Math.round(p.x - 20), Math.round(p.y - 44 + bob), 40, 48);
        }
        ctx.restore();
      }
      if (typeof ctx.filter === "string") ctx.filter = "none";
      if (p.attackAnim > 0) {
        const ang = Math.atan2(this.aimY - p.y, this.aimX - p.x);
        const sprite2 = (Forge.sprites.vfx || {}).slash;
        if (sprite2) {
          ctx.save();
          ctx.translate(p.x + Math.cos(ang) * 32, p.y - 12 + Math.sin(ang) * 20);
          ctx.rotate(ang);
          ctx.globalAlpha = Math.min(1, p.attackAnim * 6);
          ctx.drawImage(sprite2, -18, -18, 36, 36);
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }
    },

    drawEnemy(ctx, e) {
      const lift = e.flying ? 30 + Math.sin(e.bob) * 5 : 0;
      const x = Math.round(e.x);
      const y = Math.round(e.y - lift);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 4, 12 * e.scale, 4 * e.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (e.windup > 0 && e.telegraph) {
        const t = e.telegraph;
        ctx.save();
        ctx.strokeStyle = "#e52633";
        ctx.globalAlpha = 0.3 + 0.4 * (1 - e.windup / TELEGRAPH_TIME);
        ctx.lineWidth = t.width;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - 8);
        ctx.lineTo(e.x + Math.cos(t.angle) * t.length, e.y - 8 + Math.sin(t.angle) * t.length);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffd75e";
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - 8);
        ctx.lineTo(e.x + Math.cos(t.angle) * t.length, e.y - 8 + Math.sin(t.angle) * t.length);
        ctx.stroke();
        ctx.restore();
      }
      if (e.herald) ctx.globalAlpha = 0.85;
      if (e.hitT > 0 && typeof ctx.filter === "string") ctx.filter = "brightness(2.5) saturate(0.3)";
      if (e.sprite) ctx.drawImage(e.sprite, x - Math.round(e.sprite.width * e.scale / 2), y - e.sprite.height * e.scale, Math.round(e.sprite.width * e.scale), Math.round(e.sprite.height * e.scale));
      if (typeof ctx.filter === "string") ctx.filter = "none";
      ctx.globalAlpha = 1;
      if (e.windup > 0) {
        ctx.fillStyle = "#e52633";
        ctx.font = "bold 16px 'Courier New',monospace";
        ctx.textAlign = "center";
        ctx.fillText("!", x, y - (e.sprite ? e.sprite.height * e.scale - 8 : 30));
      }
      const barW = e.isBoss ? 70 : 34;
      const barY = y - (e.sprite ? e.sprite.height * e.scale + 10 : 40);
      ctx.fillStyle = "#11131a";
      ctx.fillRect(x - barW / 2, barY, barW, 4);
      ctx.fillStyle = e.isBoss ? "#e52633" : "#c84a4a";
      ctx.fillRect(x - barW / 2, barY, barW * Math.max(0, e.hp / e.maxHp), 4);
      let sx = x - barW / 2;
      for (const key of Object.keys(e.statuses)) {
        ctx.fillStyle = key === "Soaked" ? "#3f8fd8" : key === "Cursed" ? "#b829e3" : key === "Bleed" ? "#c84a4a" : "#e8922d";
        ctx.fillRect(sx, barY - 6, 5, 4);
        sx += 7;
      }
    },
  };

  /* ================= appearance ================= */

  function refreshAppearance() {
    Run.appearance = Object.assign({ hair: "short", eye: "#27D99B", costume: "bagani" }, Run.appearance || {});
    if (Forge.sprites) Forge.sprites.player = forgePlayer(Run.appearance);
    const preview = el("look-preview");
    if (preview && preview.getContext) {
      preview.width = 80;
      preview.height = 96;
      const pctx = preview.getContext("2d");
      if (pctx) {
        pctx.imageSmoothingEnabled = false;
        pctx.clearRect(0, 0, 80, 96);
        const sheet = Forge.sprites ? Forge.sprites.playerSheet : null;
        if (sheet) {
          pctx.drawImage(sheet, 0, 0, 80, 64, 0, 0, 80, 64);
        } else {
          const sprite = Forge.sprites ? Forge.sprites.player : null;
          if (sprite) pctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, 0, 0, 80, 96);
        }
      }
    }
    const groups = [
      ["look-hair", LOOK_HAIR.map((h) => h.id), Run.appearance.hair],
      ["look-eyes", LOOK_EYES, Run.appearance.eye],
      ["look-costume", COSTUMES.map((c) => c.id), Run.appearance.costume],
    ];
    for (const [groupId, values, active] of groups) {
      const box = el(groupId);
      for (const btn of (box ? Array.from(box.children) : [])) {
        btn.className = (btn.className || "").split(" ")[0]
          + (btn.dataset.look === String(active) ? " selected" : "");
      }
      if (box && !box.built) {
        box.built = true;
        for (const value of values) {
          const btn = document.createElement("button");
          btn.className = "look-btn";
          btn.dataset.look = String(value);
          if (groupId === "look-eyes") {
            btn.style.background = String(value);
            btn.textContent = "";
            btn.title = "Eye color";
          } else {
            btn.textContent = String(value).toUpperCase();
          }
          btn.onclick = () => {
            if (groupId === "look-hair") Run.appearance.hair = value;
            else if (groupId === "look-eyes") Run.appearance.eye = value;
            else Run.appearance.costume = value;
            Sfx.play("card");
            refreshShrine();
          };
          box.appendChild(btn);
        }
      }
    }
  }

  /* ================= shop (post-boss) ================= */

  const SHOP_ITEMS = [
    { id: "potion", name: "HEALING POTION", desc: "Restore 60% HP", base: 45,
      apply: () => {
        const max = derive().maxHp;
        Arena.player.hp = Math.min(max, Arena.player.hp + max * 0.6);
        State.playerHp = Math.round(Arena.player.hp);
      } },
    { id: "ward", name: "SPIRIT WARD", desc: "+60 shield HP", base: 60,
      apply: () => { Arena.player.shield = (Arena.player.shield || 0) + 60; } },
    { id: "whetstone", name: "WHETSTONE OIL", desc: "+12% damage (perm)", base: 75,
      apply: () => { Run.buffs.attack = (Run.buffs.attack || 0) + 0.12; } },
    { id: "charm", name: "LUCKY CHARM", desc: "+5% crit (perm)", base: 70,
      apply: () => { Run.buffs.crit = (Run.buffs.crit || 0) + 0.05; } },
    { id: "elixir", name: "ELIXIR OF TIDE", desc: "+25 Max HP (perm)", base: 85,
      apply: () => {
        derive().bonusHp = (derive().bonusHp || 0);
        State.maxPlayerHp = (State.maxPlayerHp || derive().maxHp) + 25;
        Arena.player.maxHp = State.maxPlayerHp;
        Arena.player.hp = Math.min(State.maxPlayerHp, Arena.player.hp + 25);
        State.playerHp = Math.round(Arena.player.hp);
      } },
  ];

  function shopPrice(item) {
    return Math.round(item.base + (Arena.stage || 1) * 8);
  }

  function buildShop() {
    setText("shop-gold", "GOLD: " + (Run.gold || 0));
    const box = el("shop-items");
    if (!box) return;
    box.textContent = "";
    for (const item of SHOP_ITEMS) {
      const price = shopPrice(item);
      const btn = document.createElement("button");
      btn.className = "shop-item";
      btn.textContent = item.name + "\n" + item.desc + "\n◔ " + price + " gold";
      btn.disabled = (Run.gold || 0) < price;
      btn.onclick = () => {
        if ((Run.gold || 0) < price) return;
        Run.gold -= price;
        item.apply();
        Run.save();
        Sfx.play("card");
        Arena.refreshHud();
        buildShop();
      };
      box.appendChild(btn);
    }
  }

  function showShop() {
    const panel = el("shop");
    if (!panel) return;
    buildShop();
    panel.style.display = "flex";
  }

  function hideShop() {
    const panel = el("shop");
    if (panel) panel.style.display = "none";
  }

  /* ================= guide box ================= */

  const guideBox = { timer: null };

  function guideSay(text, reaction) {
    const box = el("guide-box");
    const tx = el("guide-text");
    if (!box || !tx) return;
    tx.textContent = text;
    box.style.display = "flex";
    box.style.borderColor = reaction === "angry" ? "#e52633" : reaction === "warn" ? "#b829e3" : "#27D99B";
    if (guideBox.timer) clearTimeout(guideBox.timer);
    guideBox.timer = setTimeout(() => { box.style.display = "none"; }, 6500);
  }

  /* ================= menu & story ================= */

  const STORY_TEXT = [
    "The year is 1871. The colonial steam-fleets of the Ironclad League have crossed every ocean, burning shrines and harvesting spirits to fuel their boilers.",
    "But the old gods of the archipelago did not die. They went under. Into the drowned temples, the abyssal ruins, the roots of the balete tree \u2014 waiting for a wanderer the tide would choose.",
    "A hooded guide named Juan Bungo found you at the shore. He taught you the blades, the hexes, the way of the Pure Lineage. He told you of a prophecy: that a false messiah would rise from the union of iron and spirit \u2014 an Antichrist crowned on the Violet Throne.",
    "Thirteen stages stand between you and that throne. Ten waves of horror guard each one. Only the tide of cards \u2014 blessings drawn at every level \u2014 can carry you that far.",
    "But a question gnaws at the shrine elders: why does Juan Bungo never speak of Stage 13? Why does he smile when he counts the waves remaining? Climb, wanderer. The truth wears a black hood.",
  ];

  const storyState = { idx: 0, fromMenu: false };

  function showStory(fromMenu) {
    storyState.idx = 0;
    storyState.fromMenu = !!fromMenu;
    showScreen("story");
    setText("story-text", STORY_TEXT[0]);
    const btn = el("story-next");
    if (btn) {
      btn.textContent = "NEXT \u00bb";
      btn.onclick = () => {
        storyState.idx += 1;
        if (storyState.idx < STORY_TEXT.length) {
          setText("story-text", STORY_TEXT[storyState.idx]);
          if (storyState.idx === STORY_TEXT.length - 1) btn.textContent = "TO THE SHRINE \u00bb";
        } else if (storyState.fromMenu) {
          showScreen("menu");
        } else {
          openShrine();
        }
      };
    }
  }

  function buildMenu() {
    const newBtn = el("menu-new");
    const contBtn = el("menu-continue");
    const storyBtn = el("menu-story");
    if (newBtn) {
      newBtn.onclick = () => {
        Run.clearSave();
        State.characterName = "Wanderer";
        for (const key of State.STAT_KEYS) State.stats[key] = State.BASE_STAT;
        State.unspentPoints = State.STAT_POINT_BUDGET;
        State.selectedJobNodes = [];
        State.isHybridPath = false;
        State.primaryWeaponId = "W_ID_Keris_WovenFate";
        State.holsteredWeaponId = "";
        State.playerHp = 100;
        State.maxPlayerHp = 100;
        showStory(false);
      };
    }
    if (contBtn) {
      contBtn.onclick = () => {
        if (!Run.hasSave()) {
          contBtn.textContent = "NO RUN FOUND \u2014 START NEW";
          setTimeout(() => { contBtn.textContent = "CONTINUE"; }, 1600);
          return;
        }
        if (Run.load() && State.load()) {
          derive();
          Arena.enterStage(Run.stage);
        }
      };
      contBtn.disabled = false;
    }
    if (storyBtn) storyBtn.onclick = () => showStory(true);
  }

  /* ================= shrine ================= */

  function isPurePath() {
    const nodes = State.selectedJobNodes || [];
    if (!nodes.length) return false;
    const factions = new Set();
    for (const name of nodes) {
      const row = DataCache.job1.find((r) => r.Name === name);
      factions.add(row ? row.CountryOrFaction : name);
    }
    return factions.size === 1 && nodes.length >= 3;
  }

  function tutorialText(stepName) {
    const row = Data.getRow("tutorial_dialogue", stepName);
    if (!row) return "";
    const t = row.DialogueText;
    return (t && t.CultureInvariantString) || String(t || "");
  }

  function statRow(container, stat, label) {
    const row = div(container, "stat-row");
    div(row, "stat-name", label);
    const minus = document.createElement("button");
    minus.className = "stat-btn";
    minus.textContent = "\u2212";
    minus.onclick = () => { if (State.modifyStat(stat, -1)) refreshShrine(); };
    row.appendChild(minus);
    const value = div(row, "stat-value", String(State.stats[stat]));
    value.id = "stat-" + stat;
    const plus = document.createElement("button");
    plus.className = "stat-btn";
    plus.textContent = "+";
    plus.onclick = () => { if (State.modifyStat(stat, 1)) refreshShrine(); };
    row.appendChild(plus);
  }

  function fillWeaponSelect(sel, selectedId, onChange) {
    if (!sel) return;
    sel.textContent = "";
    for (const wpn of DataCache.weapons) {
      const opt = document.createElement("option");
      opt.value = wpn.Name;
      opt.textContent = wpn.DisplayName + " (" + weaponElement(wpn) + ")";
      sel.appendChild(opt);
    }
    if (selectedId) sel.value = selectedId;
    sel.onchange = () => onChange(sel.value);
  }

  function refreshShrine() {
    refreshAppearance();
    for (const key of State.STAT_KEYS) {
      const node = el("stat-" + key);
      if (node) node.textContent = String(State.stats[key]);
    }
    setText("shrine-budget", "Unspent points: " + State.unspentPoints + " / " + State.STAT_POINT_BUDGET);
    const pure = isPurePath();
    State.isHybridPath = !pure;
    setText("shrine-path", pure
      ? "PURE LINEAGE \u2014 stat cap 80, +20% threshold potency"
      : "HYBRID PATH \u2014 stat cap 65, holstered weapon [Q] unlocked");
    const lineageBox = el("shrine-lineages");
    for (const btn of (lineageBox ? Array.from(lineageBox.children) : [])) {
      btn.className = "lineage-btn" + (State.selectedJobNodes.includes(btn.dataset.name) ? " selected" : "");
    }
    const jobBox = el("shrine-jobs");
    for (const btn of (jobBox ? Array.from(jobBox.children) : [])) {
      btn.className = "job-btn" + (btn.dataset.job === Run.jobId ? " selected" : "");
    }
    updateShrineSelection();
  }

  function updateShrineSelection() {
    const row = State.primaryWeaponRow();
    if (!row) { setText("shrine-affinity", ""); return; }
    const compat = Rules.evaluateWeaponCompatibility(Data.weaponTag(row), Data.weaponTag(row));
    const dmg = Math.round(Rules.weaponDamage(row, State.effectiveStats()));
    setText("shrine-affinity", row.DisplayName + " \u2014 " + weaponElement(row)
      + " \u2014 " + dmg + " dmg \u2014 affinity " + compat.tier + " (" + Math.round((compat.damage_multiplier || 1) * 100) + "%)");
  }

  function updateShrineTutorial() {
    setText("shrine-tutorial", tutorialText("TUTORIAL_STEP_1") || "The spirits await your oath.");
  }

  function buildShrine() {
    const statsBox = el("shrine-stats");
    if (statsBox && !statsBox.dataset && !statsBox.built) {
      statsBox.built = true;
      statRow(statsBox, "Might", "STR");
      statRow(statsBox, "Agility", "AGI");
      statRow(statsBox, "Spirit", "SPI");
      statRow(statsBox, "Resolve", "RES");
    }
    const jobBox = el("shrine-jobs");
    if (jobBox && !jobBox.built) {
      jobBox.built = true;
      for (const job of JOBS) {
        const btn = document.createElement("button");
        btn.className = "job-btn";
        btn.textContent = job.name;
        btn.dataset.job = job.id;
        btn.onclick = () => {
          Run.jobId = job.id;
          Run.startingSkill = (DataCache.skills[job.skill] || {}).Name || "";
          State.primaryWeaponId = job.weapon;
          for (const key of State.STAT_KEYS) State.stats[key] = State.BASE_STAT;
          for (const [key, delta] of Object.entries(job.preset)) State.stats[key] = State.BASE_STAT + delta;
          State.unspentPoints = State.STAT_POINT_BUDGET
            - Object.values(job.preset).reduce((sum, v) => sum + v, 0);
          guideSay(job.flavor, "calm");
          refreshShrine();
        };
        jobBox.appendChild(btn);
      }
    }
    const lineageBox = el("shrine-lineages");
    if (lineageBox && !lineageBox.built) {
      lineageBox.built = true;
      for (const job of DataCache.job1) {
        const btn = document.createElement("button");
        btn.className = "lineage-btn";
        btn.textContent = (job.DisplayName || job.Name);
        btn.dataset.name = job.Name;
        btn.onclick = () => {
          State.selectedJobNodes = [job.Name];
          guideSay("A first oath, " + (job.DisplayName || job.Name) + ". Two more of the same blood make it PURE.", "calm");
          refreshShrine();
        };
        lineageBox.appendChild(btn);
      }
    }
    const nameInput = el("shrine-name");
    if (nameInput) nameInput.value = State.characterName;
    fillWeaponSelect(el("shrine-primary"), State.primaryWeaponId, (v) => { State.primaryWeaponId = v; refreshShrine(); });
    fillWeaponSelect(el("shrine-holstered"), State.holsteredWeaponId || "", (v) => { State.holsteredWeaponId = v; refreshShrine(); });
    updateShrineTutorial();
    refreshShrine();
    const nextBtn = el("shrine-tutorial-next");
    if (nextBtn && !nextBtn.built) {
      nextBtn.built = true;
      let step = 1;
      nextBtn.onclick = () => {
        step = (step % 8) + 1;
        setText("shrine-tutorial", tutorialText("TUTORIAL_STEP_" + step));
      };
    }
    const commitBtn = el("shrine-commit");
    if (commitBtn && !commitBtn.built) {
      commitBtn.built = true;
      commitBtn.onclick = commitShrine;
    }
  }

  function commitShrine() {
    const nameInput = el("shrine-name");
    if (nameInput && nameInput.value) State.characterName = nameInput.value.slice(0, 20);
    Run.reset();
    derive();
    State.maxPlayerHp = derive().maxHp;
    State.playerHp = State.maxPlayerHp;
    State.save();
    Run.save();
    const step5 = tutorialText("TUTORIAL_STEP_5");
    if (step5) guideSay(step5, "calm");
    else guideSay("The oath is sealed. The tide rises \u2014 survive ten waves, take the stage.", "calm");
    Arena.enterStage(1);
  }

  function openShrine() {
    showScreen("shrine");
    buildShrine();
  }

  /* ================= input & loop ================= */

  function wireInput() {
    document.addEventListener("keydown", (ev) => {
      Arena.keys[ev.code] = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) ev.preventDefault();
      if (ev.code === "KeyQ") Arena.swapWeapons();
      if (ev.code === "ShiftLeft" || ev.code === "ShiftRight") Arena.dodge();
      if (/^Digit[1-6]$/.test(ev.code)) Arena.useSkill(Number(ev.code.slice(5)) - 1);
    });
    document.addEventListener("keyup", (ev) => { Arena.keys[ev.code] = false; });
    const canvas = el("arena-canvas");
    if (canvas) {
      canvas.addEventListener("mousemove", (ev) => {
        if (typeof canvas.getBoundingClientRect !== "function") return;
        const rect = canvas.getBoundingClientRect();
        Arena.aimX = ((ev.clientX - rect.left) / rect.width) * W;
        Arena.aimY = ((ev.clientY - rect.top) / rect.height) * H;
      });
      canvas.addEventListener("mousedown", (ev) => {
        Sfx.ensure();
        Arena.playerAttack(ev.button === 2);
      });
      canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
    }
    const nextBtn = el("next-room");
    if (nextBtn) nextBtn.onclick = () => Arena.advanceStage();
    const shopClose = el("shop-close");
    if (shopClose) shopClose.onclick = () => hideShop();
    const overlay = el("run-overlay");
    if (overlay) {
      overlay.onclick = () => {
        overlay.style.display = "none";
        Run.clearSave();
        openShrine();
      };
    }
  }

  let last = 0;

  function loop(t) {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (!Arena.running) return;
    if (!Arena.paused) Arena.update(dt);
    Arena.draw();
  }

  /* ================= boot ================= */

  let booted = false;

  function boot() {
    if (booted) return;
    booted = true;
    showScreen("loading");
    wireInput();
    forgeSetup();
    Forge.start();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(loop);
  }

  window.TidesGame = { boot, Arena, Run, Forge, openShrine, buildMenu, derive, weaponElement };

  document.addEventListener("DOMContentLoaded", boot);
  if (document.readyState === "interactive" || document.readyState === "complete") boot();
})();
