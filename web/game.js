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

  const CARD_STYLE = {
    skill: { glyph: "\u2726", color: "#8d5bd8", label: "SKILL SCROLL" },
    stat: { glyph: "\u2694", color: "#c9a13b", label: "BLESSING" },
    util: { glyph: "\u25C8", color: "#57d7c0", label: "RELIC" },
  };
  const CARD_UTIL_IDS = new Set(["c_hp", "c_heal", "c_vamp", "c_thorn", "c_iron"]);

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
      const kind = card.skillIdx !== undefined ? "skill"
        : (CARD_UTIL_IDS.has(card.id) ? "util" : "stat");
      const st = CARD_STYLE[kind];
      const node = div(row, "card");
      node.style.borderColor = st.color;
      const art = div(node, "card-art", st.glyph);
      art.style.color = st.color;
      const kindLabel = div(node, "card-kind", st.label);
      kindLabel.style.color = st.color;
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

  const JOB_SUBS = {
    swordman: "Kampilan blade \u00b7 heavy melee arcs",
    mage: "Aether bolts \u00b7 ranged burst",
    archer: "Co Loa bolts \u00b7 auto-aim rain",
    priest: "Totems \u00b7 wards & sustain",
    gunslinger: "Frontier iron \u00b7 six-shot lead",
    brawler: "Muay knees \u00b7 stunning blows",
  };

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
    CELL_W: 80, CELL_H: 64,
    init() {
      if (typeof Image === "undefined") return;
      const src = (typeof window !== "undefined" && window.__TIDES_ASSETS__) || {};
      let keys = 0;
      for (const [key, url] of Object.entries(src)) {
        if (!/^(g_|bg_|tile_)/.test(key) || !url) continue;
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
    img(key) {
      const img = this.layers[key];
      return img && img.complete && img.naturalWidth ? img : null;
    },
    sheet(key) {
      const img = this.layers[key];
      if (img && img.complete && img.naturalWidth) return img;
      if (img && img.width && img.getContext) return img;
      return null;
    },
    tinted(key, color, alpha) {
      if (typeof makeCanvas !== "function") return null;
      this._tints = this._tints || {};
      const id = key + "|" + color + "|" + alpha;
      if (this._tints[id] !== undefined) return this._tints[id];
      const img = this.img(key);
      if (!img) return null;
      const c = makeCanvas(img.naturalWidth, img.naturalHeight);
      const ctx = c.getContext && c.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0);
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      this._tints[id] = c;
      return c;
    },
    draw(ctx, key) {
      const img = this.img(key);
      if (img) ctx.drawImage(img, 0, 0);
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
    composeGuide() {
      if (!this.ready || typeof makeCanvas !== "function") return null;
      const c = makeCanvas(800, 448);
      const ctx = c.getContext && c.getContext("2d");
      if (!ctx || typeof ctx.drawImage !== "function") return null;
      this.draw(ctx, "g_skin");
      this.draw(ctx, "g_pants_purple");
      this.draw(ctx, "g_shirt_purple");
      this.draw(ctx, "g_hair2");
      this.draw(ctx, "g_chaperon");
      this.draw(ctx, "g_stick");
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
      const guide = this.composeGuide();
      if (guide) this.layers["g_guide"] = guide;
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

  /* ================= platformer world constants ================= */

  const WORLD_W = 2240;
  const GRAVITY = 1650;
  const JUMP_V = 640;
  const GROUND_Y = 488;
  const TILE = 48;
  const PLAT_SETS = [
    [{ x: 180, y: 366, w: 288 }, { x: 620, y: 280, w: 240 }, { x: 1120, y: 366, w: 288 }, { x: 1660, y: 280, w: 240 }],
    [{ x: 100, y: 318, w: 240 }, { x: 520, y: 226, w: 240 }, { x: 980, y: 318, w: 288 }, { x: 1560, y: 226, w: 288 }, { x: 1900, y: 366, w: 240 }],
    [{ x: 140, y: 280, w: 192 }, { x: 470, y: 366, w: 240 }, { x: 860, y: 270, w: 240 }, { x: 1290, y: 366, w: 240 }, { x: 1680, y: 280, w: 288 }],
  ];

  const Arena = {
    ctx: null,
    cam: 0,
    platforms: [],
    enemies: [],
    projectiles: [],
    vfx: [],
    orbs: [],
    numbers: [],
    totems: [],
    particles: [],
    telegraphs: [],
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
    coins: [],
    aimX: W / 2,
    aimY: H / 2,
    keys: {},
    jumpHeld: false,
    bossPending: false,
    autoAttack: true,
    portal: null,
    npc: null,
    t: 0,
    ambient: [],
    player: {
      x: 140, y: GROUND_Y, vx: 0, vy: 0, hp: 100, maxHp: 100, mp: 50, maxMp: 50,
      facing: 1, onGround: true, dropT: 0, hitT: 0, iframes: 0, attackAnim: 0,
      animT: 0, moving: false, statuses: {}, shield: 0, dodgeT: 0, dead: false,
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
      while ((match = re.exec(String(text || "")) ) !== null) {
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

    /* ---------- world ---------- */

    buildStage() {
      this.platforms = [{ x: 0, y: GROUND_Y, w: WORLD_W, ground: true }];
      const set = PLAT_SETS[(this.stage - 1) % PLAT_SETS.length];
      for (const p of set) this.platforms.push({ x: p.x, y: p.y, w: p.w });
      this.ambient = [];
      this.portal = null;
      const npcStages = [1, 4, 7, 10, 12];
      this.npc = npcStages.includes(this.stage)
        ? { x: 300, y: GROUND_Y, talkT: 0 }
        : null;
    },

    groundBelow(x, y) {
      let best = null;
      for (const pf of this.platforms) {
        if (x >= pf.x - 6 && x <= pf.x + pf.w + 6 && pf.y >= y - 4) {
          if (best === null || pf.y < best) best = pf.y;
        }
      }
      return best;
    },

    /* ---------- spawning ---------- */

    enemySkin(e) {
      const n = String(e.row.Name || "");
      const act = this.theme();
      if (/Slime/i.test(n)) {
        return { kind: "slime", key: act === "act1" ? "g_slime_green" : act === "act2" ? "g_slime_blue" : "g_slime_red" };
      }
      if (e.isFinal) return { kind: "rig", key: "g_devil" };
      if (e.isBoss) return { kind: "rig", key: "g_demon" };
      if (e.flying) return { kind: "rig", key: "g_ghost", alpha: 0.88 };
      if (act === "act2") return { kind: "rig", tint: ["g_orc", "#3d4f6e", 0.5] };
      if (act === "act3") return { kind: "rig", key: "g_demon" };
      return { kind: "rig", key: "g_zombie" };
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
      const scale = this.enemyScale() * (isBoss ? 2.0 : 1);
      hp = Math.max(18, Math.round(hp * scale));
      const name = String(row.Name);
      const flying = /Penanggalan|Leyak|Krasue|Mananggal|Wraith|Hoverer|Seeker/i.test(name);
      const ranged = /Hexer|Penanggalan|Adept|Inquisitor|Gunner|Spinner/i.test(name);
      const pool = this.platforms.filter((p) => !p.ground);
      const pf = pool.length && !flying ? pick(pool) : this.platforms[0];
      const skin = this.enemySkin({ row, flying, isBoss: !!isBoss, isFinal: false });
      const enemy = {
        row, name: row.DisplayName || row.Name,
        x: clamp(rand(240, WORLD_W - 200), 120, WORLD_W - 80),
        y: flying ? rand(220, 380) : (pf ? pf.y : GROUND_Y),
        vx: 0, vy: 0, onGround: false,
        baseY: 0, bob: rand(0, 6.28),
        hp, maxHp: hp,
        dmg: dmg * (isBoss ? 1.1 : 0.6),
        speed: isBoss ? 96 : rand(64, 100),
        ranged: ranged || !!isBoss, flying, isBoss: !!isBoss, isFinal: false,
        skin,
        cd: rand(0.8, 1.8), windup: 0, telegraph: null,
        statuses: {}, hitT: 0, phase: 1, addCd: 0, animT: rand(0, 5),
        xp: Math.round((isBoss ? 130 : 9) + this.wave * 2 + this.stage),
        gold: Math.round((isBoss ? 40 : 2) + this.wave * 0.5 + this.stage),
        scale: isBoss ? 1.9 : 1,
      };
      enemy.baseY = enemy.y;
      this.enemies.push(enemy);
      return enemy;
    },

    spawnAntichrist() {
      const e = this.spawnEnemy(finalBossRow(), true);
      if (!e) return null;
      e.isFinal = true;
      e.name = "Juan Bungo, the Antichrist";
      e.skin = this.enemySkin({ row: e.row, flying: false, isBoss: true, isFinal: true });
      e.scale = 2.1;
      e.hp = Math.max(900, e.hp);
      e.maxHp = e.hp;
      e.dmg *= 1.2;
      e.ranged = true;
      return e;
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
        if (this.stage >= STAGES) this.spawnAntichrist();
        else this.spawnEnemy(pick(this.wavePool()), true);
        for (let i = 0; i < 2; i += 1) this.spawnEnemy(pick(this.wavePool()), false);
      } else {
        const count = Math.min(14, 5 + this.wave * 2);
        for (let i = 0; i < count; i += 1) this.spawnEnemy(pick(this.wavePool()), false);
        if (this.wave === 5) {
          const mini = this.spawnEnemy(pick(this.wavePool()), false);
          if (mini) { mini.isMini = true; mini.scale = 1.45; mini.hp = Math.round(mini.hp * 2.2); mini.maxHp = mini.hp; mini.xp = Math.round(mini.xp * 3); mini.gold = Math.round(mini.gold * 4); }
        }
      }
    },

    nextWaveIfCleared() {
      if (!this.waveActive || this.enemies.length) return;
      this.waveActive = false;
      if (this.wave >= WAVES_PER_STAGE) {
        this.stageClear();
        return;
      }
      this.betweenWaves = true;
      this.waveDelay = 2.2;
      Run.save();
    },

    enterStage(stage) {
      Run.stage = stage;
      this.stage = stage;
      this.wave = 0;
      this.waveActive = false;
      this.betweenWaves = true;
      this.waveDelay = 1.1;
      this.enemies = [];
      this.projectiles = [];
      this.vfx = [];
      this.numbers = [];
      this.totems = [];
      this.telegraphs = [];
      this.coins = [];
      this.portal = null;
      this.bossPending = false;
      this.normalCd = 0;
      this.heavyCd = 0;
      this.dodgeCd = 0;
      this.buildStage();
      const d = derive();
      this.player.maxHp = d.maxHp;
      this.player.hp = clamp(State.playerHp || d.maxHp, 1, d.maxHp);
      this.player.maxMp = Math.round(40 + eff().Spirit * 1.5);
      this.player.mp = this.player.maxMp;
      this.player.x = 140;
      this.player.y = GROUND_Y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.iframes = 1.2;
      this.player.dead = false;
      this.cam = 0;
      this.running = true;
      this.paused = false;
      this.waveBannerT = 2.0;
      this.bannerText = "STAGE " + stage + " \u2014 " + (stage >= STAGES ? "THE VIOLET THRONE" : "THE TIDE RISES");
      State.maxPlayerHp = Math.round(d.maxHp);
      State.playerHp = Math.round(this.player.hp);
      State.save();
      Run.save();
      showScreen("arena");
      this.refreshHotbar();
      this.refreshHud();
      guideSay(stageDialogue(stage - 1) || stageDialogue(0), "calm");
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
      this.portal = { x: WORLD_W - 160, y: GROUND_Y, pulse: 0 };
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

    /* ---------- hud ---------- */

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
        + "  \u00b7  MP " + Math.round(this.player.mp) + "  \u00b7  LV " + Run.level + "  \u00b7  XP " + Run.xp + "/" + Run.xpNeed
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
        const def = row ? skillDef(row) : null;
        const btn = document.createElement("button");
        btn.className = "hotbar-btn";
        btn.textContent = (i + 1) + ". " + (row ? (row.DisplayName || row.Name) : skillName);
        btn.title = def ? def.desc : "";
        btn.onclick = () => this.useSkill(i);
        bar.appendChild(btn);
        this.hotbarButtons.push(btn);
      });
    },

    /* ---------- vfx ---------- */

    spawnBurst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        this.particles.push({
          x, y, vx: Math.cos(a) * rand(40, speed), vy: Math.sin(a) * rand(40, speed) - 60,
          life: rand(0.25, 0.6), max: 0.6, color,
          size: Math.random() < 0.3 ? 3 : 2,
        });
      }
    },

    /* ---------- combat ---------- */

    autoAttackStep() {
      if (!this.autoAttack || this.normalCd > 0) return;
      const p = this.player;
      let best = null;
      let bestD = 1e9;
      for (const e of this.enemies) {
        const dd = dist(p.x, p.y, e.x, e.y);
        if (dd < 250 && dd < bestD) { best = e; bestD = dd; }
      }
      if (best) {
        p.facing = best.x < p.x ? -1 : 1;
        this.playerAttack(false);
      }
    },

    playerAttack(heavy) {
      if (!this.running || this.paused) return;
      const wpn = State.primaryWeaponRow();
      const cdBase = heavy ? HEAVY_COOLDOWN : NORMAL_COOLDOWN;
      const compat = Rules.evaluateWeaponCompatibility(null, Data.weaponTag(wpn));
      const cd = cdBase * (compat.cost_multiplier || 1);
      if (heavy && this.heavyCd > 0) return;
      if (heavy) this.heavyCd = cd; else this.normalCd = cd;
      let dmg = Rules.weaponDamage(wpn, eff()) * (1 + (Run.buffs.attack || 0));
      if (heavy) dmg *= 1.8;
      const element = weaponElement(wpn);
      const tag = Data.weaponTag(wpn);
      const p = this.player;
      if (Math.abs(this.aimX - p.x) > 24) p.facing = this.aimX < p.x ? -1 : 1;
      p.attackAnim = 0.22;
      const isRanged = /Crossbow|Firearm|Alchemical|Bow|Rifle|Flask|Repeating|Censer/i.test(tag) || this.jobShotKind() !== null;
      if (isRanged) {
        const kind = this.jobShotKind();
        let ang = p.facing > 0 ? 0 : Math.PI;
        let best = null;
        let bestD = 1e9;
        for (const e of this.enemies) {
          const dd = dist(p.x, p.y - 34, e.x, e.y - 20 * (e.scale || 1));
          if (dd < 440 && dd < bestD) { best = e; bestD = dd; }
        }
        if (best) ang = Math.atan2((best.y - 20 * (best.scale || 1)) - (p.y - 34), best.x - (p.x + p.facing * 20));
        const spd = 560;
        const color = element === "Cursed" ? "#b829e3" : element === "Soaked" ? "#3f8fd8" : element === "Bleed" ? "#c84a4a" : "#ffd75e";
        this.projectiles.push({
          x: p.x + p.facing * 20, y: p.y - 34, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          dmg, element, fromPlayer: true, life: 1.5, color, kind, gravity: false,
        });
        Sfx.play("shoot");
      } else {
        const reach = heavy ? 118 : 86;
        const pfx = p.x + p.facing * 26;
        this.vfx.push({ x: pfx + p.facing * 18, y: p.y - 30, sprite: "slash", life: 0.18, max: 0.18, rot: p.facing > 0 ? 0.3 : Math.PI - 0.3 });
        for (const e of this.enemies.slice()) {
          const dd = dist(pfx, p.y - 30, e.x, e.y);
          if (dd > reach + (e.isBoss ? 34 : 0) + e.scale * 16) continue;
          if ((e.x - p.x) * p.facing < -12) continue;
          this.hitEnemy(e, dmg, element);
        }
        Sfx.play(heavy ? "crit" : "hit");
      }
    },

    jobShotKind() {
      const id = Run.jobId;
      if (id === "mage") return "bolt";
      if (id === "archer") return "arrow";
      if (id === "priest") return "holy";
      if (id === "gunslinger") return "bullet";
      return null;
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
      enemy.kbT = 0.16;
      enemy.kbVX = (enemy.x <= this.player.x ? -1 : 1) * (isCrit ? 240 : 150);
      if (isCrit) this.shake = Math.min(9, this.shake + 2.5);
      this.spawnBurst(enemy.x, enemy.y - 24, isCrit ? "#ffd75e" : "#e8e2d2", isCrit ? 10 : 5, 160);
      if (element === "Soaked" || element === "Cursed" || element === "Bleed" || element === "Scorched" || element === "Shocked") {
        Rules.applyStatusWithCombo(enemy.statuses, element, 1);
      }
      this.numbers.push({
        x: enemy.x + rand(-8, 8), y: enemy.y - 44,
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
      Run.gold += Math.round(enemy.gold || 3);
      Sfx.play("die");
      this.spawnBurst(enemy.x, enemy.y - 24, enemy.isBoss ? "#ffd75e" : "#c84a4a", enemy.isBoss ? 26 : 12, 220);
      const drops = enemy.isBoss ? 8 : enemy.isMini ? 4 : 2;
      for (let i = 0; i < drops && this.coins.length < 60; i += 1) {
        this.coins.push({
          x: enemy.x + rand(-14, 14), y: enemy.y - 30,
          vx: rand(-90, 90), vy: rand(-260, -160), t: rand(0, 6.28),
        });
      }
      this.vfx.push({ x: enemy.x, y: enemy.y - 16, sprite: "curse", life: 0.35, max: 0.35 });
      if (Math.random() < 0.22) this.orbs.push({ x: enemy.x, y: enemy.y - 20, life: 8, vy: 0 });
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
      const cost = Math.round(10 + def.cd * 1.4);
      if (this.player.mp < cost) {
        guideSay("Kulang ang Spirit (MP) para sa rite na iyan.", "warn");
        return;
      }
      this.player.mp -= cost;
      const dmg = Rules.weaponDamage(wpn, eff()) * def.power * (compat.damage_multiplier || 1) * (1 + (Run.buffs.attack || 0));
      this.hotbarCooldowns[slot] = def.cd * (1 + (compat.extra_cooldown || 0)) * (1 - d.cdr);
      Sfx.play("cast");
      const p = this.player;
      this.vfx.push({ x: p.x, y: p.y - 30, sprite: def.vfx, life: 0.4, max: 0.4 });
      const dir = p.facing;
      if (def.kind === "dash") {
        p.vx = dir * 620;
        p.iframes = Math.max(p.iframes, 0.35);
        this.vfx.push({ x: p.x, y: p.y - 30, sprite: "bolt", life: 0.3, max: 0.3 });
        for (const e of this.enemies.slice()) {
          if (dist(p.x, p.y - 30, e.x, e.y) < 100) this.hitEnemy(e, dmg, "Lightning");
        }
      } else if (def.kind === "leap") {
        p.vy = -JUMP_V * 1.15;
        p.leapDmg = dmg;
        p.iframes = Math.max(p.iframes, 0.3);
      } else if (def.kind === "rain") {
        for (let i = 0; i < 12; i += 1) {
          this.projectiles.push({
            x: p.x + rand(-120, 120), y: p.y - rand(60, 190),
            vx: rand(-70, 70), vy: rand(220, 380),
            dmg: dmg * 0.5, element: "Bleed", fromPlayer: true, life: 1.6, color: "#c84a4a", gravity: false,
          });
        }
      } else if (def.kind === "totem") {
        const gy = this.groundBelow(p.x, p.y);
        this.totems.push({ x: p.x + dir * 70, y: gy !== null ? gy : p.y, life: 8, pulse: 0, dmg: dmg * 0.6 });
      } else if (def.kind === "spin") {
        for (const e of this.enemies.slice()) {
          if (dist(p.x, p.y - 30, e.x, e.y) < 150) {
            e.vx += dir * 160;
            this.hitEnemy(e, dmg, "Physical");
          }
        }
      }
      const backlash = Rules.rollBacklash(compat, d.maxHp);
      if (backlash) {
        guideSay("The spirit rebels against the foreign rite! BACKLASH!", "warn");
        this.damagePlayer(backlash.self_damage, true);
        if (backlash.corrupted) this.vfx.push({ x: p.x, y: p.y - 30, sprite: "curse", life: 0.6, max: 0.6 });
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
      this.player.vx = this.player.facing * 560;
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
      this.numbers.push({ x: p.x, y: p.y - 60, txt: "-" + Math.round(dmg), life: 0.7, color: "#e52633" });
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

    /* ---------- enemy ai ---------- */

    updateEnemy(e, dt) {
      const p = this.player;
      e.animT += dt;
      e.hitT -= dt;
      e.cd -= dt;
      e.addCd -= dt;
      const dx = p.x - e.x;
      const adx = Math.abs(dx);
      if (e.flying) {
        e.y = e.baseY + Math.sin(this.t * 2 + e.bob) * 22;
        if (adx < 420) {
          e.x += Math.sign(dx) * e.speed * 0.8 * dt;
          if (e.cd <= 0 && e.ranged && adx > 60) {
            e.windup = TELEGRAPH_TIME;
            e.telegraph = {
              angle: Math.atan2((p.y - 30) - e.y, p.x - e.x),
              width: 14, len: 900, t: TELEGRAPH_TIME,
              sx: e.x, sy: e.y,
            };
            e.cd = rand(2.2, 3.4);
          }
        }
        if (e.telegraph) {
          e.telegraph.t -= dt;
          if (e.telegraph.t <= 0) {
            this.projectiles.push({
              x: e.telegraph.sx, y: e.telegraph.sy,
              vx: Math.cos(e.telegraph.angle) * 320, vy: Math.sin(e.telegraph.angle) * 320,
              dmg: e.dmg, element: "Curse", fromPlayer: false, life: 2.4, color: "#b829e3", gravity: false,
            });
            e.telegraph = null;
          }
        }
        if (adx < 46 && Math.abs(p.y - 30 - e.y) < 60 && e.addCd <= 0) {
          this.damagePlayer(e.dmg, false, e.isBoss);
          e.addCd = 0.9;
        }
        return;
      }
      const skin = e.skin || {};
      if (skin.kind === "slime") {
        if (e.onGround) {
          e.vx *= 0.86;
          if (e.cd <= 0) {
            e.vy = -rand(360, 470);
            e.vx = Math.sign(dx) * rand(70, 130);
            e.cd = rand(0.9, 1.5);
          }
        }
      } else {
        const aggro = e.isBoss ? 900 : 420;
        if (adx < aggro && Math.abs(p.y - e.y) < 190) {
          const stop = e.ranged && !e.isBoss ? 210 : 40;
          if (adx > stop) e.x += Math.sign(dx) * e.speed * dt;
          e.facing = Math.sign(dx) || e.facing || 1;
        } else if (!e.chill) {
          e.x += (e.facing || 1) * e.speed * 0.4 * dt;
        }
        if (e.isBoss && e.phase === 1 && e.hp < e.maxHp * 0.5) {
          e.phase = 2;
          e.speed *= 1.25;
          guideSay("The boss burns with fury \u2014 the air turns violet!", "warn");
        }
        if (e.cd <= 0 && adx < (e.isBoss ? 620 : 360)) {
          e.windup = TELEGRAPH_TIME;
          e.telegraph = {
            angle: Math.atan2((p.y - 30) - (e.y - 30), p.x - e.x),
            width: e.isBoss ? 22 : 12, len: 900, t: TELEGRAPH_TIME,
            sx: e.x, sy: e.y - 30,
          };
          e.cd = e.isBoss ? rand(1.8, 2.6) : rand(2.4, 3.6);
        }
        if (e.telegraph) {
          e.telegraph.t -= dt;
          if (e.telegraph.t <= 0) {
            const n = e.isBoss ? 3 : 1;
            for (let i = 0; i < n; i += 1) {
              const spread = (i - (n - 1) / 2) * 0.16;
              this.projectiles.push({
                x: e.telegraph.sx, y: e.telegraph.sy,
                vx: Math.cos(e.telegraph.angle + spread) * 320, vy: Math.sin(e.telegraph.angle + spread) * 320,
                dmg: e.dmg, element: e.phase >= 2 ? "Scorched" : "Physical",
                fromPlayer: false, life: 2.2, color: e.phase >= 2 ? "#e8922d" : "#b829e3", gravity: false, boss: e.isBoss,
              });
            }
            e.telegraph = null;
          }
        }
        if (adx < 56 && Math.abs(p.y - e.y) < 70 && e.addCd <= 0 && e.windup <= 0) {
          this.damagePlayer(e.dmg, false, e.isBoss);
          e.addCd = 1.0;
        }
      }
      e.vy += GRAVITY * dt;
      if (e.kbT > 0) {
        e.kbT -= dt;
        e.x += e.kbVX * dt;
        e.kbVX *= Math.pow(0.02, dt);
      }
      const prevY = e.y;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      let landY = null;
      for (const pf of this.platforms) {
        if (e.x < pf.x - 6 || e.x > pf.x + pf.w + 6) continue;
        if (prevY <= pf.y + 4 && e.y >= pf.y) {
          if (landY === null || pf.y < landY) landY = pf.y;
        }
      }
      if (landY !== null) {
        if (skin.kind === "slime" && e.vy > 240) this.spawnBurst(e.x, landY, "#9fd8fa", 4, 90);
        e.y = landY;
        e.vy = 0;
        e.onGround = true;
      } else {
        e.onGround = false;
      }
      if (!e.isBoss) {
        const pf = this.platforms.find((pl) => e.x >= pl.x && e.x <= pl.x + pl.w && Math.abs(pl.y - e.y) < 8 && !pl.ground);
        if (pf) {
          if (e.x < pf.x + 12) e.facing = 1;
          if (e.x > pf.x + pf.w - 12) e.facing = -1;
        }
      }
      e.x = clamp(e.x, 40, WORLD_W - 40);
    },

    /* ---------- update ---------- */

    update(dt) {
      if (!this.running) return;
      this.t += dt;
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
      p.mp = Math.min(p.maxMp, p.mp + 5 * dt);
      for (let i = 0; i < this.hotbarCooldowns.length; i += 1) {
        if (this.hotbarCooldowns[i] > 0) this.hotbarCooldowns[i] = Math.max(0, this.hotbarCooldowns[i] - dt);
      }
      const k = this.keys;
      const left = k.ArrowLeft || k.KeyA;
      const right = k.ArrowRight || k.KeyD;
      const down = k.ArrowDown || k.KeyS;
      const jumpKey = k.Space || k.ArrowUp || k.KeyW;
      let mx = 0;
      if (left) mx -= 1;
      if (right) mx += 1;
      p.vx = mx * d.speed * (p.dodgeT > 0 ? 2.2 : 1) || p.vx * (p.onGround ? 0 : 0.98);
      if (mx) { p.facing = mx; p.animT += dt; p.moving = true; } else { p.moving = false; p.animT += dt * 0.4; }
      if (p.dodgeT > 0 && !mx) p.vx = p.facing * 620;
      if (jumpKey && !this.jumpHeld) {
        if (down && p.onGround) {
          const cur = this.platforms.find((pf) => Math.abs(pf.y - p.y) < 3);
          if (cur && !cur.ground) p.dropT = 0.22;
        } else if (p.onGround) {
          p.vy = -JUMP_V;
          Sfx.play("jump");
        }
      }
      this.jumpHeld = !!jumpKey;
      p.dropT -= dt;
      p.vy += GRAVITY * dt;
      const prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let landed = false;
      if (p.vy >= 0 && p.dropT <= 0) {
        let landY = null;
        for (const pf of this.platforms) {
          if (p.x < pf.x - 14 || p.x > pf.x + pf.w + 14) continue;
          if (prevY <= pf.y + 4 && p.y >= pf.y) {
            if (landY === null || pf.y < landY) landY = pf.y;
          }
        }
        if (landY !== null) {
          const impact = p.vy;
          p.y = landY;
          p.vy = 0;
          p.onGround = true;
          landed = true;
          if (impact > 500) this.spawnBurst(p.x, p.y, "#8a8578", 6, 100);
        }
      }
      if (!landed) p.onGround = false;
      if (p.onGround && p.leapDmg) {
        const dmg = p.leapDmg;
        p.leapDmg = 0;
        this.shake = Math.min(12, this.shake + 8);
        this.spawnBurst(p.x, p.y, "#e8922d", 18, 240);
        for (const e of this.enemies.slice()) {
          if (dist(p.x, p.y - 30, e.x, e.y) < 140) {
            e.cd = Math.max(e.cd, 1.2);
            this.hitEnemy(e, dmg, "Physical");
          }
        }
      }
      p.x = clamp(p.x, 30, WORLD_W - 30);
      if (p.y > H + 120) {
        p.x = clamp(p.x - 60, 30, WORLD_W - 30);
        p.y = 120;
        p.vy = 0;
        this.damagePlayer(4, true);
      }
      this.autoAttackStep();
      for (const e of this.enemies.slice()) this.updateEnemy(e, dt);
      for (const pr of this.projectiles.slice()) {
        if (pr.gravity) pr.vy += GRAVITY * 0.4 * dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        if (pr.x < -40 || pr.x > WORLD_W + 40 || pr.y > H + 60 || pr.y < -80) pr.life = 0;
        if (pr.fromPlayer) {
          for (const e of this.enemies) {
            if (dist(pr.x, pr.y, e.x, e.y - 30 * e.scale) < 34 + e.scale * 14) {
              this.hitEnemy(e, pr.dmg, pr.element);
              this.spawnBurst(pr.x, pr.y, pr.color, 5, 120);
              pr.life = 0;
              break;
            }
          }
        } else if (dist(pr.x, pr.y, p.x, p.y - 30) < 30) {
          this.damagePlayer(pr.dmg, false, pr.boss);
          this.spawnBurst(pr.x, pr.y, pr.color, 5, 120);
          pr.life = 0;
        }
      }
      this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
      for (const to of this.totems.slice()) {
        to.life -= dt;
        to.pulse += dt;
        if (to.pulse >= 0.8) {
          to.pulse = 0;
          for (const e of this.enemies) {
            if (dist(to.x, to.y - 30, e.x, e.y - 20) < 170) this.hitEnemy(e, to.dmg, "Cursed");
          }
        }
      }
      this.totems = this.totems.filter((to) => to.life > 0);
      for (const v of this.vfx) v.life -= dt;
      this.vfx = this.vfx.filter((v) => v.life > 0);
      for (const o of this.orbs.slice()) {
        o.life -= dt;
        const dd = dist(o.x, o.y, p.x, p.y - 30);
        if (dd < 90) {
          o.x += (p.x - o.x) * 4 * dt;
          o.y += (p.y - 30 - o.y) * 4 * dt;
        }
        if (dd < 26) {
          o.life = 0;
          this.player.hp = Math.min(d.maxHp, this.player.hp + d.maxHp * 0.05);
          this.player.mp = Math.min(this.player.maxMp, this.player.mp + 8);
          Sfx.play("card");
        }
      }
      this.orbs = this.orbs.filter((o) => o.life > 0);
      for (const cn of this.coins.slice()) {
        cn.vy += GRAVITY * 0.8 * dt;
        cn.x += cn.vx * dt;
        cn.y += cn.vy * dt;
        cn.t += dt * 9;
        let ground = null;
        for (const pf of this.platforms) {
          if (cn.x < pf.x - 4 || cn.x > pf.x + pf.w + 4) continue;
          if (cn.y >= pf.y && cn.y - cn.vy * dt <= pf.y + 12) {
            if (ground === null || pf.y < ground) ground = pf.y;
          }
        }
        if (ground !== null) { cn.y = ground; cn.vy = 0; cn.vx *= 0.8; }
        const cd = dist(cn.x, cn.y, p.x, p.y - 20);
        if (cd < 150) {
          cn.x += (p.x - cn.x) * 6 * dt;
          cn.y += (p.y - 20 - cn.y) * 6 * dt;
        }
        if (cd < 24) {
          cn.dead = true;
          Run.gold += 1;
          this.spawnBurst(cn.x, cn.y, "#f4d06f", 3, 70);
        }
      }
      this.coins = this.coins.filter((cn) => !cn.dead);
      for (const n of this.numbers) { n.life -= dt; n.y -= 34 * dt; }
      this.numbers = this.numbers.filter((n) => n.life > 0);
      for (const pt of this.particles) {
        pt.life -= dt;
        pt.vy += 300 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);
      if (this.ambient.length < 36 && Math.random() < 0.35) {
        const amColors = { act1: "#9fd8fa", act2: "#e8922d", act3: "#b829e3", throne: "#e52633" };
        this.ambient.push({
          x: rand(this.cam - 40, this.cam + W + 40),
          y: rand(GROUND_Y - 240, H - 20),
          vx: rand(-8, 14), vy: rand(-16, -5),
          size: Math.random() < 0.2 ? 2 : 1,
          alpha: rand(0.12, 0.42),
          tw: rand(0, 6.28),
          color: amColors[this.theme()] || "#ece6d9",
        });
      }
      for (const am of this.ambient) {
        am.x += am.vx * dt;
        am.y += am.vy * dt;
        am.tw += dt * 2;
        if (am.y < GROUND_Y - 260) am.y = H - 10;
        if (am.x < this.cam - 60) am.x = this.cam + W + 40;
        if (am.x > this.cam + W + 60) am.x = this.cam - 40;
      }
      if (this.portal) {
        this.portal.pulse += dt;
        if (dist(p.x, p.y - 30, this.portal.x, this.portal.y - 50) < 70) this.advanceStage();
      }
      if (this.npc) {
        this.npc.talkT -= dt;
        if (dist(p.x, p.y - 30, this.npc.x, GROUND_Y - 40) < 90 && (k.KeyE || k.KeyF) && this.npc.talkT <= 0) {
          this.npc.talkT = 4;
          guideSay(stageDialogue(this.stage - 1) || "Juan Bungo: The tide remembers, wanderer. Keep moving.", "calm");
        }
      }
      if (this.betweenWaves && !this.paused) {
        this.waveDelay -= dt;
        if (this.waveDelay <= 0) this.spawnWave();
      }
      this.nextWaveIfCleared();
      const targetCam = clamp(p.x - W / 2, 0, WORLD_W - W);
      this.cam += (targetCam - this.cam) * Math.min(1, dt * 7);
      if (this.waveBannerT > -1e8 && (this.t * 60 | 0) % 12 === 0) this.refreshHud();
    },

    /* ---------- draw ---------- */

    bgKey() {
      const act = this.theme();
      if (act === "act1") return "bg_n";
      if (act === "act2") return "bg_a";
      return "bg_w";
    },

    draw() {
      const c = this.ctx || (typeof el === "function" ? el("arena-canvas") : null);
      const ctx = c && c.getContext ? c.getContext("2d") : null;
      if (!ctx) return;
      this.ctx = ctx;
      const cam = Math.round(this.cam);
      const p = this.player;
      ctx.save();
      if (typeof ctx.setTransform === "function") ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (this.shake > 0) ctx.translate(rand(-this.shake, this.shake) * 0.5, rand(-this.shake, this.shake) * 0.5);
      const bgReady = Gandalf.ready && Gandalf.img(this.bgKey() + "5");
      if (bgReady) {
        const depths = [["5", 0.12], ["3", 0.32], ["1", 0.55]];
        for (const [suffix, depth] of depths) {
          const img = Gandalf.img(this.bgKey() + suffix);
          if (!img) continue;
          const dh = H;
          const dw = Math.round(img.naturalWidth * (dh / img.naturalHeight));
          let ox = -((cam * depth) % dw);
          if (ox > 0) ox -= dw;
          for (let x = ox; x < W; x += dw) ctx.drawImage(img, x, 0, dw, dh);
        }
        ctx.fillStyle = "rgba(12,10,22,0.28)";
        ctx.fillRect(0, 0, W, H);
      } else {
        const g = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(0, 0, 0, H) : null;
        if (g && typeof g.addColorStop === "function") {
          g.addColorStop(0, "#141826");
          g.addColorStop(0.6, "#1c2030");
          g.addColorStop(1, "#10121c");
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = "#141826";
        }
        ctx.fillRect(0, 0, W, H);
      }
      for (const am of this.ambient) {
        ctx.globalAlpha = am.alpha * (0.6 + 0.4 * Math.sin(am.tw));
        ctx.fillStyle = am.color;
        ctx.fillRect(am.x - cam, am.y, am.size, am.size);
      }
      ctx.globalAlpha = 1;
      const tileTop = Gandalf.sheet ? Gandalf.sheet("tile_floor") : null;
      for (const pf of this.platforms) {
        const px = pf.x - cam;
        if (px > W || px + pf.w < 0) continue;
        if (tileTop && tileTop.naturalWidth) {
          for (let x = 0; x < pf.w; x += TILE) {
            ctx.drawImage(tileTop, 48, 0, TILE, TILE, px + x, pf.y, TILE, TILE);
            if (pf.ground) {
              for (let y = pf.y + TILE; y < H; y += TILE) {
                ctx.drawImage(tileTop, 48, TILE, TILE, TILE, px + x, y, TILE, TILE);
              }
            }
          }
        } else {
          ctx.fillStyle = pf.ground ? "#2a2620" : "#35302a";
          ctx.fillRect(px, pf.y, pf.w, pf.ground ? H - pf.y : 14);
          ctx.fillStyle = "#4d6b3a";
          ctx.fillRect(px, pf.y, pf.w, 5);
        }
      }
      if (this.portal) {
        const po = this.portal;
        const pulse = 1 + Math.sin(po.pulse * 3) * 0.12;
        ctx.save();
        ctx.translate(po.x - cam, po.y - 60);
        ctx.scale(pulse, 1 / pulse);
        const grad = typeof ctx.createRadialGradient === "function" ? ctx.createRadialGradient(0, 0, 4, 0, 0, 52) : null;
        if (grad && typeof grad.addColorStop === "function") {
          grad.addColorStop(0, "rgba(184,41,227,0.95)");
          grad.addColorStop(0.55, "rgba(120,26,170,0.55)");
          grad.addColorStop(1, "rgba(60,12,90,0)");
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = "rgba(184,41,227,0.7)";
        }
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.npc) {
        this.drawRig(ctx, "g_guide", this.npc.x - cam, GROUND_Y, 1, 0, 0, false, 1.15);
        ctx.fillStyle = "#9fd8fa";
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("JUAN BUNGO  [E]", this.npc.x - cam, GROUND_Y - 116);
        ctx.textAlign = "left";
      }
      for (const e of this.enemies) this.drawEnemy(ctx, e, cam);
      this.drawPlayer(ctx, cam);
      for (const to of this.totems) {
        const tx = to.x - cam;
        ctx.strokeStyle = "rgba(184,41,227," + (0.5 + Math.sin(to.pulse * 6) * 0.2) + ")";
        ctx.lineWidth = 2;
        ctx.strokeRect(tx - 10, to.y - 44, 20, 44);
        ctx.fillStyle = "rgba(184,41,227,0.18)";
        ctx.fillRect(tx - 10, to.y - 44, 20, 44);
      }
      for (const pr of this.projectiles) {
        ctx.fillStyle = pr.color;
        if (pr.kind === "arrow") {
          ctx.fillRect(pr.x - cam - 8, pr.y - 1, 16, 2);
        } else if (pr.kind === "bullet") {
          ctx.fillRect(pr.x - cam - 4, pr.y - 1, 8, 2);
        } else {
          ctx.beginPath();
          ctx.arc(pr.x - cam, pr.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const v of this.vfx) {
        const spr = (Forge.sprites.vfx || {})[v.sprite];
        if (spr && typeof ctx.drawImage === "function") {
          const a = v.life / v.max;
          ctx.globalAlpha = a;
          ctx.drawImage(spr, v.x - cam - 30, v.y - 30, 60, 60);
          ctx.globalAlpha = 1;
        }
      }
      for (const o of this.orbs) {
        ctx.fillStyle = "#9fd8fa";
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(o.x - cam, o.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (const cn of this.coins) {
        const wob = Math.sin(cn.t || 0) * 1.5;
        ctx.fillStyle = "#c9a13b";
        ctx.beginPath();
        if (typeof ctx.arc === "function") ctx.arc(cn.x - cam, cn.y - 4 + wob, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f4d06f";
        ctx.fillRect(cn.x - cam - 1, cn.y - 6 + wob, 2, 4);
      }
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.max);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - cam, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
      for (const n of this.numbers) {
        ctx.fillStyle = n.color;
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText(n.txt, n.x - cam, n.y);
        ctx.textAlign = "left";
      }
      if (this.waveBannerT > 0) {
        ctx.globalAlpha = Math.min(1, this.waveBannerT);
        ctx.fillStyle = "#ece6d9";
        ctx.font = "bold 30px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(this.bannerText, W / 2, 110);
        ctx.textAlign = "left";
        ctx.globalAlpha = 1;
      }
      this.drawHud(ctx, cam);
      ctx.restore();
    },

    drawHud(ctx, cam) {
      const p = this.player;
      ctx.fillStyle = "rgba(18,16,26,0.92)";
      ctx.fillRect(0, H - 52, W, 52);
      ctx.fillStyle = "#2b3247";
      ctx.fillRect(0, H - 52, W, 2);
      ctx.font = "bold 12px monospace";
      ctx.fillStyle = "#ece6d9";
      ctx.fillText("LV " + Run.level + "  " + (Run.jobId || "").toUpperCase(), 16, H - 36);
      ctx.fillStyle = "#3a1520";
      ctx.fillRect(150, H - 44, 300, 12);
      ctx.fillStyle = "#e52633";
      ctx.fillRect(150, H - 44, 300 * clamp(p.hp / Math.max(1, p.maxHp), 0, 1), 12);
      ctx.fillStyle = "#ffb3bd";
      ctx.font = "10px monospace";
      ctx.fillText("HP " + Math.max(0, Math.round(p.hp)) + "/" + Math.round(p.maxHp), 156, H - 34);
      ctx.fillStyle = "#12203a";
      ctx.fillRect(470, H - 44, 220, 12);
      ctx.fillStyle = "#3f8fd8";
      ctx.fillRect(470, H - 44, 220 * clamp(p.mp / Math.max(1, p.maxMp), 0, 1), 12);
      ctx.fillStyle = "#bfe0ff";
      ctx.fillText("MP " + Math.round(p.mp) + "/" + Math.round(p.maxMp), 476, H - 34);
      ctx.fillStyle = "#3a3215";
      ctx.fillRect(16, H - 22, W - 32, 10);
      ctx.fillStyle = "#ffd75e";
      ctx.fillRect(16, H - 22, (W - 32) * clamp(Run.xp / Math.max(1, Run.xpNeed), 0, 1), 10);
      ctx.fillStyle = "#9a8f7a";
      ctx.font = "10px monospace";
      ctx.fillText("XP " + Run.xp + "/" + Run.xpNeed, 22, H - 14);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ece6d9";
      ctx.font = "bold 12px monospace";
      ctx.fillText("STAGE " + this.stage + "  WAVE " + this.wave + "/" + WAVES_PER_STAGE + "  \u00b7  " + this.enemies.length + " FOES", W - 90, H - 40);
      ctx.fillStyle = "#ffd75e";
      ctx.fillText("\u25cf " + (Run.gold || 0) + " G", W - 90, H - 24);
      ctx.textAlign = "left";
      const acts = { act1: "MAUSOLEUM SHORES", act2: "IRONCLAD FOUNDRIES", act3: "ABYSSAL RUINS", throne: "VIOLET THRONE" };
      ctx.fillStyle = "#9fd8fa";
      ctx.font = "bold 11px monospace";
      ctx.fillText(acts[this.theme()] || "", W - 90, H - 56);
      if (p.hp / Math.max(1, p.maxHp) < 0.3) {
        ctx.globalAlpha = 0.22 + 0.18 * Math.sin(this.t * 6);
        ctx.strokeStyle = "#e52633";
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.globalAlpha = 1;
      }
    },

    rigRowFor(e) {
      if (e.windup > 0 || (e.telegraph && e.telegraph.t > 0.1)) return { row: 4, frame: 0 };
      if (e.hitT > 0) return { row: 4, frame: 2 };
      return { row: e.facing < 0 ? 1 : 2, frame: Math.floor(e.animT * 8) % 8 };
    },

    drawRig(ctx, sheetKey, x, footY, facing, row, frame, flip, scale) {
      const img = Gandalf.sheet ? Gandalf.sheet(sheetKey) : null;
      if (!img || typeof ctx.drawImage !== "function") return false;
      const s = (scale || 1) * 1.5;
      const w = 80 * s;
      const h = 64 * s;
      ctx.save();
      ctx.translate(x, footY);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, frame * 80, row * 64, 80, 64, -w / 2, -h, w, h);
      ctx.restore();
      return true;
    },

    drawEnemy(ctx, e, cam) {
      const ex = e.x - cam;
      if (ex < -120 || ex > W + 120) return;
      const skin = e.skin || {};
      let drawn = false;
      if (skin.kind === "slime") {
        const img = Gandalf.img(skin.key);
        if (img) {
          const frame = Math.floor(e.animT * (e.onGround ? 4 : 9)) % 4;
          const s = 1.6 * (e.scale || 1);
          ctx.drawImage(img, frame * 64, 0, 64, 48, ex - 32 * s, e.y - 48 * s, 64 * s, 48 * s);
          drawn = true;
        }
      } else {
        const cell = this.rigRowFor(e);
        const key = skin.tint ? skin.tint[0] : skin.key;
        if (skin.tint && Gandalf.tinted) {
          const img = Gandalf.tinted(skin.tint[0], skin.tint[1], skin.tint[2]);
          if (img && typeof ctx.drawImage === "function") {
            const s = 1.5 * (e.scale || 1);
            const w = 80 * s;
            const h = 64 * s;
            ctx.save();
            ctx.translate(ex, e.y);
            if ((e.facing || 1) < 0) ctx.scale(-1, 1);
            ctx.globalAlpha = skin.alpha || 1;
            ctx.drawImage(img, cell.frame * 80, cell.row * 64, 80, 64, -w / 2, -h, w, h);
            ctx.globalAlpha = 1;
            ctx.restore();
            drawn = true;
          }
        } else if (key) {
          drawn = this.drawRig(ctx, key, ex, e.y, e.facing || 1, cell.row, cell.frame, (e.facing || 1) < 0, e.scale || 1);
        }
      }
      if (!drawn) {
        const r = 16 * (e.scale || 1);
        ctx.fillStyle = e.isBoss ? "#e52633" : "#8a2f3b";
        ctx.fillRect(ex - r, e.y - r * 2, r * 2, r * 2);
      }
      if (e.hitT > 0) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ex - 26, e.y - 56 * (e.scale || 1), 52, 56 * (e.scale || 1));
        ctx.globalAlpha = 1;
      }
      const bw = Math.max(30, 46 * (e.scale || 1));
      const bx = ex - bw / 2;
      const by = e.y - (skin.kind === "slime" ? 52 : 78) * (e.scale || 1);
      ctx.fillStyle = "#20141c";
      ctx.fillRect(bx, by, bw, 5);
      ctx.fillStyle = e.isBoss ? "#e52633" : "#7ce05a";
      ctx.fillRect(bx, by, bw * clamp(e.hp / Math.max(1, e.maxHp), 0, 1), 5);
      if (e.telegraph) {
        const tele = e.telegraph;
        const prog = 1 - tele.t / TELEGRAPH_TIME;
        ctx.strokeStyle = "rgba(229,38,51," + (0.35 + prog * 0.5) + ")";
        ctx.lineWidth = tele.width * prog + 2;
        ctx.beginPath();
        ctx.moveTo(tele.sx - cam, tele.sy);
        ctx.lineTo(tele.sx - cam + Math.cos(tele.angle) * tele.len, tele.sy + Math.sin(tele.angle) * tele.len);
        ctx.stroke();
      }
    },

    drawPlayer(ctx, cam) {
      const p = this.player;
      const px = p.x - cam;
      let row = 0;
      let frame = 0;
      if (p.attackAnim > 0) {
        row = 4;
        frame = clamp(3 - Math.ceil((p.attackAnim / 0.22) * 3), 0, 3);
      } else if (!p.onGround) {
        row = 6;
        frame = 0;
      } else if (p.moving) {
        row = p.facing < 0 ? 1 : 2;
        frame = Math.floor(p.animT * 11) % 8;
      } else {
        row = 0;
        frame = Math.floor(p.animT * 2) % 8;
      }
      const sheet = Forge.sprites.playerSheet;
      let drawn = false;
      if (sheet && typeof ctx.drawImage === "function") {
        const s = 1.5;
        const w = 80 * s;
        const h = 64 * s;
        ctx.save();
        ctx.translate(px, p.y);
        if (p.facing < 0) ctx.scale(-1, 1);
        if (p.iframes > 0 && Math.floor(p.iframes * 20) % 2 === 0) ctx.globalAlpha = 0.45;
        ctx.drawImage(sheet, frame * 80, row * 64, 80, 64, -w / 2, -h, w, h);
        ctx.globalAlpha = 1;
        ctx.restore();
        drawn = true;
      }
      if (!drawn) {
        ctx.fillStyle = "#3f7fd8";
        ctx.fillRect(px - 12, p.y - 44, 24, 44);
      }
      if (p.shield > 0) {
        ctx.strokeStyle = "rgba(159,216,250,0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, p.y - 30, 40, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  };

  function refreshAppearance() {
    Run.appearance = Object.assign({ hair: "short", eye: "#27D99B", costume: "bagani" }, Run.appearance || {});
    if (Forge.sprites) Forge.sprites.player = forgePlayer(Run.appearance);
    const preview = el("look-preview");
    if (preview && preview.getContext) {
      preview.width = 120;
      preview.height = 144;
      const pctx = preview.getContext("2d");
      if (pctx) {
        pctx.imageSmoothingEnabled = false;
        pctx.clearRect(0, 0, 120, 144);
        const sheet = Forge.sprites ? Forge.sprites.playerSheet : null;
        if (sheet) {
          pctx.drawImage(sheet, 0, 0, 80, 64, 0, 32, 120, 96);
        } else {
          const sprite = Forge.sprites ? Forge.sprites.player : null;
          if (sprite) pctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, 0, 24, 120, 144);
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
    drawShopPortrait();
    panel.style.display = "flex";
  }

  function hideShop() {
    const panel = el("shop");
    if (panel) panel.style.display = "none";
  }

  /* ================= guide box ================= */

  const guideBox = { timer: null };

  function drawGuidePortrait() {
    const cv = el("guide-portrait");
    if (!cv || cv.built) return;
    cv.built = true;
    const ctx = cv.getContext ? cv.getContext("2d") : null;
    if (!ctx || typeof ctx.clearRect !== "function" || typeof ctx.drawImage !== "function") return;
    const img = Gandalf.sheet ? Gandalf.sheet("g_guide") : null;
    if (!img) return;
    ctx.clearRect(0, 0, 64, 64);
    ctx.drawImage(img, 0, 0, 80, 64, -8, 0, 80, 64);
  }

  function drawShopPortrait() {
    const cv = el("shop-portrait");
    if (!cv || cv.built) return;
    cv.built = true;
    const ctx = cv.getContext ? cv.getContext("2d") : null;
    if (!ctx || typeof ctx.clearRect !== "function" || typeof ctx.drawImage !== "function") return;
    const img = Gandalf.sheet ? Gandalf.sheet("g_guide") : null;
    if (!img) return;
    ctx.clearRect(0, 0, 72, 72);
    ctx.drawImage(img, 0, 0, 80, 64, -4, 4, 80, 64);
  }

  function guideSay(text, reaction) {
    drawGuidePortrait();
    const box = el("guide-box");
    const tx = el("guide-text");
    if (!box || !tx) return;
    tx.textContent = text;
    box.style.display = "flex";
    box.style.borderColor = reaction === "angry" ? "#e52633" : reaction === "warn" ? "#b829e3" : "#27D99B";
    if (guideBox.timer) clearTimeout(guideBox.timer);
    guideBox.timer = setTimeout(() => { box.style.display = "none"; }, 6500);
  }

  /* ================= menu backdrop & animated preview ================= */

  const MenuFx = {
    t: 0,
    previewT: 0,
    visible() {
      const menu = el("menu");
      const shrine = el("shrine");
      return (menu && menu.style.display === "flex") || (shrine && shrine.style.display === "flex");
    },
    draw(dt) {
      if (!this.visible()) return;
      this.t += dt || 0.016;
      const c = el("menu-canvas");
      const ctx = c && c.getContext ? c.getContext("2d") : null;
      if (ctx && typeof ctx.clearRect === "function") {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#0a0c14";
        ctx.fillRect(0, 0, W, H);
        const drift = this.t * 9;
        for (const [key, depth] of [["bg_n5", 0.08], ["bg_n3", 0.22], ["bg_n1", 0.4]]) {
          const img = Gandalf.ready && Gandalf.img(key);
          if (!img) continue;
          const dh = H;
          const dw = Math.round(img.naturalWidth * (dh / img.naturalHeight));
          let ox = -((drift * depth) % dw);
          if (ox > 0) ox -= dw;
          for (let x = ox; x < W; x += dw) ctx.drawImage(img, x, 0, dw, dh);
        }
        ctx.fillStyle = "rgba(10,8,18,0.5)";
        ctx.fillRect(0, 0, W, H);
        const tile = Gandalf.sheet ? Gandalf.sheet("tile_floor") : null;
        if (tile && tile.naturalWidth) {
          for (let x = 0; x < W; x += TILE) {
            ctx.drawImage(tile, 48, 0, TILE, TILE, x, GROUND_Y, TILE, TILE);
            for (let y = GROUND_Y + TILE; y < H; y += TILE) {
              ctx.drawImage(tile, 48, TILE, TILE, TILE, x, y, TILE, TILE);
            }
          }
        }
        for (let i = 0; i < 3; i += 1) {
          const fx = ((this.t * (14 + i * 9)) % (W + 320)) - 160;
          ctx.globalAlpha = 0.05 + i * 0.02;
          ctx.fillStyle = "#c8d2e8";
          ctx.fillRect(fx - 160, GROUND_Y - 66 - i * 34, 320, 20);
          ctx.globalAlpha = 1;
        }
        if (Gandalf.ready && Gandalf.sheet("g_guide")) {
          const frame = Math.floor(this.t * 2.5) % 8;
          Arena.drawRig(ctx, "g_guide", W - 240, GROUND_Y, -1, 0, frame, false, 1.3);
        }
      }
      this.drawPreview();
    },
    drawPreview() {
      const preview = el("look-preview");
      const shrine = el("shrine");
      if (!preview || !preview.getContext || !shrine || shrine.style.display !== "flex") return;
      const ctx = preview.getContext("2d");
      if (!ctx || typeof ctx.clearRect !== "function" || typeof ctx.drawImage !== "function") return;
      this.previewT += 0.016;
      const sheet = Forge.sprites ? Forge.sprites.playerSheet : null;
      if (!sheet) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 120, 144);
      const cycle = this.previewT % 3.2;
      let row = 0;
      const frame = Math.floor(this.previewT * 6) % 8;
      if (cycle > 2.4) row = 4;
      ctx.drawImage(sheet, frame * 80, row * 64, 80, 64, 0, 32, 120, 96);
    },
  };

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
        btn.textContent = "";
        div(btn, "job-name", job.name);
        div(btn, "job-sub", JOB_SUBS[job.id] || "");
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
      if (ev.code === "KeyJ" || ev.code === "KeyZ") { Sfx.ensure(); Arena.playerAttack(false); }
      if (ev.code === "KeyK" || ev.code === "KeyX") { Sfx.ensure(); Arena.playerAttack(true); }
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
    if (!Arena.running) { MenuFx.draw(dt); return; }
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
