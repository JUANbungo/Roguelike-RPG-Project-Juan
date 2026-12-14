/* TIDES OF IRON & SPIRIT — browser game (DOM screens + canvas arena).
 * Requires TIDES.EMBEDDED_DATA (injected by tools/build_web.py) and web/rules.js.
 * All game data comes from Data/*.json via the embedded tables. */
"use strict";

(function () {
  const W = 960;
  const H = 540;
  const ROOM_CLEAR_BONUS_HP = 10;
  const AGGRO_RANGE = 460;
  const ATTACK_RANGE = 48;
  const TELEGRAPH_WINDUP = 1.15;
  const POST_ATTACK_COOLDOWN = 1.4;
  const HEAVY_CHANCE = 0.35;
  const HEAVY_DAMAGE_MULT = 2.0;
  const ARMOR_ABSORB_PCT = 0.45;
  const ARMOR_MITIGATION = 0.45;
  const COMBO_BONUS = 1.45;
  const STATUS_DECAY_INTERVAL = 5.0;
  const PLAYER_SPEED = 260;
  const PLAYER_ATTACK_RANGE = 78;
  const PLAYER_ATTACK_ARC_DEG = 80;
  const NORMAL_COOLDOWN = 0.45;
  const HEAVY_COOLDOWN = 1.3;
  const HEAVY_PLAYER_MULT = 2.2;
  const BOSS_RANGED_INTERVAL = 3.2;
  const BOSS_TRAP_INTERVAL = 4.6;
  const BOSS_RANGED_WINDUP = 0.9;
  const BOSS_RANGED_COOLDOWN = 1.6;
  const TRAP_FUSE = 1.25;
  const TRAP_RADIUS = 52;
  const PROJECTILE_SPEED = 300;
  const PROJECTILE_HIT_RADIUS = 20;
  const VFX_ATLAS = { bolt: "vfx_bolt", splash: "vfx_splash", curse: "vfx_curse", slash: "vfx_blood", embers: "vfx_ember" };

  const { Rules, Data, State } = TIDES;

  /* ---------------- Art assets (16-bit atlases, embedded data URIs) ------- */

  const Assets = { images: {} };

  function loadAssets(done) {
    const entries = Object.entries(window.__TIDES_ASSETS__ || {});
    if (typeof Image === "undefined" || entries.length === 0) { done(); return; }
    let pending = entries.length;
    for (const [key, uri] of entries) {
      const img = new Image();
      img.onload = () => { Assets.images[key] = img; pending -= 1; if (pending === 0) done(); };
      img.onerror = () => { pending -= 1; if (pending === 0) done(); };
      img.src = uri;
    }
  }

  function spriteMeta(key) { return (window.__TIDES_ASSET_META__ || {})[key]; }

  /* Draws one frame from an atlas, bottom-center anchored on (x, y).
   * Falls back gracefully (returns false) when art is unavailable. */
  function drawFrame(ctx, key, frameIndex, x, y, scale, flip, brighten) {
    const meta = spriteMeta(key);
    const img = Assets.images["atlas_" + key];
    if (!meta || !img || frameIndex >= meta.frames) return false;
    const col = frameIndex % meta.cols;
    const row = Math.floor(frameIndex / meta.cols);
    const width = meta.frame_w * scale;
    const height = meta.frame_h * scale;
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    if (brighten) ctx.filter = "brightness(1.9)";
    ctx.drawImage(img, col * meta.frame_w, row * meta.frame_h, meta.frame_w, meta.frame_h,
      -width / 2, -height / 2, width, height);
    ctx.restore();
    return true;
  }

  function drawShadow(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fill();
  }

  /* Draws the current sprite-sheet frame for a VFX kind; returns false when
   * no atlas exists so callers can fall back to canvas-drawn effects. */
  function drawVfxSprite(ctx, kind, x, y, progress) {
    const key = VFX_ATLAS[kind];
    if (!key) return false;
    const meta = spriteMeta(key);
    if (!meta || !Assets.images["atlas_" + key]) return false;
    const frame = Math.min(meta.frames - 1, Math.floor(progress * meta.frames));
    const scale = 110 / Math.max(meta.frame_w, meta.frame_h);
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.9);
    drawFrame(ctx, key, frame, x, y - 10, scale, false, false);
    ctx.globalAlpha = 1;
    return true;
  }

  function el(id) { return document.getElementById(id); }
  function div(parent, className, text) {
    const node = document.createElement("div");
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  function showScreen(id) {
    for (const screen of document.querySelectorAll(".screen")) {
      screen.style.display = screen.id === id ? "flex" : "none";
    }
  }

  /* ---------------- Guide Box (Master Juan Bungo) ---------------- */

  const REACTION_COLORS = {
    Idle: "#27D99B",
    EmberGlow: "#E8922D",
    VioletWarning: "#B829E3",
  };
  const guideBox = {
    timer: null,
    show(triggerId, reaction) {
      const box = el("guide-box");
      const dialogue = Data.getRow("guide_dialogue", triggerId);
      const text = dialogue.DialogueText || Data.getRow("tutorial_dialogue", triggerId).DialogueText || "";
      if (!text) return;
      el("guide-text").textContent = text;
      const color = REACTION_COLORS[reaction] || REACTION_COLORS.Idle;
      box.style.borderColor = color;
      box.style.boxShadow = `0 0 18px ${color}55`;
      box.style.display = "flex";
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { box.style.display = "none"; }, 6000);
    },
  };
  State.guideListener = (triggerId, reaction) => guideBox.show(triggerId, reaction);

  /* ---------------- Main Menu ---------------- */

  function buildMenu() {
    const hasSave = State.hasSave();
    el("menu-continue").style.display = hasSave ? "block" : "none";
    el("menu-new").onclick = () => {
      State.deleteSave();
      State.characterName = "Wanderer";
      State.stats = { Might: 10, Agility: 10, Spirit: 10, Resolve: 10 };
      State.unspentPoints = State.STAT_POINT_BUDGET;
      State.selectedJobNodes = [];
      State.isHybridPath = false;
      State.primaryWeaponId = "W_ID_Keris_WovenFate";
      State.holsteredWeaponId = "";
      State.resetRun();
      openShrine();
    };
    el("menu-continue").onclick = () => {
      State.load();
      openShrine();
    };
  }

  /* ---------------- Shrine (character creator) ---------------- */

  const shrine = { tutorialStep: 0 };

  function statRow(container, stat) {
    const row = div(container, "stat-row");
    div(row, "stat-name", stat.toUpperCase());
    const minus = document.createElement("button");
    minus.className = "stat-btn"; minus.textContent = "−";
    const value = div(row, "stat-value", String(State.stats[stat]));
    const plus = document.createElement("button");
    plus.className = "stat-btn"; plus.textContent = "+";
    minus.onclick = () => { if (State.modifyStat(stat, -1)) refreshShrine(); };
    plus.onclick = () => { if (State.modifyStat(stat, 1)) refreshShrine(); };
    row.appendChild(minus); row.appendChild(value); row.appendChild(plus);
    return value;
  }

  function weaponOption(row) {
    const option = document.createElement("option");
    option.value = row.Name;
    option.textContent = `${row.DisplayName} (${row.CountryOrFaction})`;
    return option;
  }

  function fillWeaponSelect(select, selectedId, includeNone) {
    select.innerHTML = "";
    if (includeNone) {
      const none = document.createElement("option");
      none.value = ""; none.textContent = "— none (Pure path) —";
      select.appendChild(none);
    }
    for (const row of Data.tables.weapons) select.appendChild(weaponOption(row));
    select.value = selectedId || "";
  }

  function openShrine() {
    buildShrineOnce();
    showScreen("shrine");
    refreshShrine();
  }

  let shrineBuilt = false;
  function buildShrineOnce() {
    if (shrineBuilt) return;
    shrineBuilt = true;

    el("shrine-name").value = State.characterName;
    el("shrine-name").oninput = (e) => { State.characterName = e.target.value || "Wanderer"; };

    shrine.statValues = {
      Might: statRow(el("shrine-stats"), "Might"),
      Agility: statRow(el("shrine-stats"), "Agility"),
      Spirit: statRow(el("shrine-stats"), "Spirit"),
      Resolve: statRow(el("shrine-stats"), "Resolve"),
    };

    const lineageBox = el("shrine-lineages");
    for (const row of Data.rowsWhere("job_lineages", "Category", "Job1")) {
      const button = document.createElement("button");
      button.className = "lineage-btn";
      button.dataset.rowName = row.Name;
      button.textContent = row.DisplayName;
      button.title = `${row.CountryOrFaction} — ${Data.weaponTag(row)}`;
      button.onclick = () => {
        const family = row.Name.split("_")[0];
        const already = State.selectedJobNodes.includes(row.Name);
        if (already) {
          State.selectedJobNodes = State.selectedJobNodes.filter((n) => n !== row.Name);
        } else {
          State.selectedJobNodes.push(row.Name);
        }
        State.isHybridPath = new Set(State.selectedJobNodes.map(
          (n) => n.split("_")[0])).size > 1;
        void family;
        refreshShrine();
      };
      lineageBox.appendChild(button);
    }

    const primary = el("shrine-primary");
    const holstered = el("shrine-holstered");
    fillWeaponSelect(primary, State.primaryWeaponId, false);
    fillWeaponSelect(holstered, State.holsteredWeaponId, true);
    primary.onchange = () => { State.primaryWeaponId = primary.value; refreshShrine(); };
    holstered.onchange = () => { State.holsteredWeaponId = holstered.value; refreshShrine(); };

    el("shrine-tutorial-next").onclick = () => {
      shrine.tutorialStep = (shrine.tutorialStep + 1) % 6;
      refreshShrine();
    };

    el("shrine-commit").onclick = commitShrine;
  }

  function refreshShrine() {
    for (const stat of State.STAT_KEYS) {
      shrine.statValues[stat].textContent = String(State.stats[stat]);
    }
    el("shrine-budget").textContent =
      `Unspent points: ${State.unspentPoints} / ${State.STAT_POINT_BUDGET}`;
    el("shrine-path").textContent = State.isHybridPath
      ? "HYBRID PATH — stat cap 65, holstered weapon unlocked ([Q] swap)"
      : "PURE PATH — stat cap 80, +20% threshold potency";
    el("shrine-holstered").disabled = !State.isHybridPath;
    if (!State.isHybridPath) { State.holsteredWeaponId = ""; el("shrine-holstered").value = ""; }

    for (const button of document.querySelectorAll(".lineage-btn")) {
      button.classList.toggle("selected",
        State.selectedJobNodes.includes(button.dataset.rowName));
    }

    const primaryRow = State.primaryWeaponRow();
    const skillTag = Data.weaponTag(Data.rowsWhere("job_lineages", "Category", "Job1")
      .find((r) => State.selectedJobNodes.includes(r.Name)) || {});
    const penalty = Rules.evaluateWeaponCompatibility(
      skillTag || State.referenceSkillTag, Data.weaponTag(primaryRow));
    el("shrine-affinity").textContent = primaryRow.Name
      ? `Affinity: ${penalty.tier} — ${Math.round(penalty.damage_multiplier * 100)}% damage`
      : "";
    if (penalty.tier === "ForeignHeretical") {
      State.broadcastGuideDialogue("WARNING_FOREIGN_WEAPON", "VioletWarning");
    }

    const step = shrine.tutorialStep;
    const tutorialBox = el("shrine-tutorial");
    if (step === 0) {
      tutorialBox.textContent = "Master Juan Bungo: “Seal your oath, wanderer. Name yourself, pour your blood (stats), choose your lineage, and take up your blade.”";
    } else {
      const row = Data.getRow("tutorial_dialogue", `TUTORIAL_STEP_${step}`);
      tutorialBox.textContent = row.DialogueText ? `Master Juan Bungo: “${row.DialogueText}”` : "";
    }
  }

  function commitShrine() {
    const eff = State.effectiveStats();
    State.maxPlayerHp = Math.round(60 + eff.Resolve * 2);
    State.playerHp = State.maxPlayerHp;
    State.resetRun();
    if (!State.isHybridPath && State.selectedJobNodes.length >= 1) {
      State.broadcastGuideDialogue("PRAISE_PURE_LINEAGE", "Idle");
    }
    State.save();
    openArena();
  }

  /* ---------------- Arena (canvas combat) ---------------- */

  function openArena() {
    Arena.open();
  }

  function elementFor(row) {
    const text = `${row.DisplayName || ""} ${Data.weaponTag(row)}`.toLowerCase();
    if (/lightning|thunder|aether|kidlat/.test(text)) return "Lightning";
    if (/curse|anito|spirit|keris|kris/.test(text)) return "Curse";
    if (/flame|scorch|burn|sulfur/.test(text)) return "Scorch";
    return "Physical";
  }

  class Enemy {
    constructor(row, waveScale) {
      this.row = row;
      this.maxHp = 60 * waveScale;
      this.hp = this.maxHp;
      this.maxArmor = 24 * waveScale;
      this.armor = this.maxArmor;
      this.baseDamage = 8 * waveScale;
      this.moveSpeed = 100 + Math.random() * 50;
      this.isDead = false;
      this.state = "CHASE";
      this.windupTimer = 0;
      this.cooldownTimer = 0;
      this.nextHeavy = false;
      this.predicted = Math.round(this.baseDamage);
      this.statuses = {};
      this.decayTimer = STATUS_DECAY_INTERVAL;
      this.x = 430 + Math.random() * 340;
      this.y = 60 + Math.random() * 420;
      const occidental = ["Europe", "America"].includes(row.CountryOrFaction);
      this.spriteKey = this.isBoss
        ? (occidental ? "boss_knight" : "boss_anito")
        : (occidental ? "machine" : "spirit");
      this.burrowed = this.isBoss && this.spriteKey === "boss_anito";
      if (this.burrowed) {
        this.x = 620;
        this.y = 260;
        this.state = "BURROWED";
        this.trapTimer = 2.2;
        this.rangedTimer = 3.0;
      }
    }

    get isBoss() { return String(this.row.Name || "").startsWith("E_Boss"); }

    takeDamage(amount, element) {
      if (this.isDead || amount <= 0) return 0;
      if (element === "Lightning" && this.statuses.Soaked) {
        const pre = amount;
        amount *= COMBO_BONUS;
        delete this.statuses.Soaked;
        Arena.onComboDetonated(this, amount - pre);
      }
      if (this.armor > 0) {
        const armorDamage = Math.min(this.armor, amount * ARMOR_ABSORB_PCT);
        this.armor = Math.max(0, this.armor - armorDamage);
        amount = Math.max(1, amount - armorDamage * ARMOR_MITIGATION);
      }
      this.hp = Math.max(0, this.hp - amount);
      if (this.hp <= 0) { this.isDead = true; Arena.onEnemyDied(this); }
      return amount;
    }

    applyStatus(status, stacks) {
      const result = Rules.applyStatusWithCombo(this.statuses, status, stacks);
      if (result) Arena.onComboText(`${result.chained_status}! +${Math.round(result.bonus_damage_pct * 100)}%`);
    }

    physics(delta) {
      if (this.isDead) return;
      if (this.burrowed) {
        this.burrowedBrain(delta);
      } else if (this.state === "WINDUP") {
        this.windupTimer -= delta;
        if (this.windupTimer <= 0) this.strike();
      } else if (this.state === "COOLDOWN") {
        this.cooldownTimer -= delta;
        if (this.cooldownTimer <= 0) this.state = "CHASE";
      } else if (this.state === "CHASE") {
        const dx = Arena.player.x - this.x;
        const dy = Arena.player.y - this.y;
        const distance = Math.hypot(dx, dy);
        if (distance > AGGRO_RANGE) { /* idle */ }
        else if (distance > ATTACK_RANGE) {
          this.x += (dx / distance) * this.moveSpeed * delta;
          this.y += (dy / distance) * this.moveSpeed * delta;
        } else {
          this.beginWindup();
        }
      }
      this.decayTimer -= delta;
      if (this.decayTimer <= 0) {
        this.decayTimer = STATUS_DECAY_INTERVAL;
        for (const key of Object.keys(this.statuses)) {
          this.statuses[key] -= 1;
          if (this.statuses[key] <= 0) delete this.statuses[key];
        }
      }
    }

    /* The Serpent Dragon never leaves the earth: it telegraphs trap eruptions
     * around the player and fires ranged aether bolts from its buried maw. */
    burrowedBrain(delta) {
      if (this.state === "WINDUP") {
        this.windupTimer -= delta;
        if (this.windupTimer <= 0) this.strike();
      } else if (this.state === "COOLDOWN") {
        this.cooldownTimer -= delta;
        if (this.cooldownTimer <= 0) this.state = "BURROWED";
      } else {
        this.rangedTimer -= delta;
        this.trapTimer -= delta;
        if (this.rangedTimer <= 0) {
          this.rangedTimer = BOSS_RANGED_INTERVAL + Math.random() * 1.6;
          this.state = "WINDUP";
          this.nextHeavy = false;
          this.windupTimer = BOSS_RANGED_WINDUP;
          this.predicted = Math.round(this.baseDamage * 1.2 * (0.8 + Math.random() * 0.4));
        } else if (this.trapTimer <= 0) {
          this.trapTimer = BOSS_TRAP_INTERVAL + Math.random() * 2.0;
          Arena.spawnTraps(this);
        }
      }
    }

    beginWindup() {
      this.state = "WINDUP";
      this.nextHeavy = Math.random() < HEAVY_CHANCE;
      this.windupTimer = TELEGRAPH_WINDUP;
      this.predicted = Math.round(this.baseDamage
        * (this.nextHeavy ? HEAVY_DAMAGE_MULT : 1) * (0.8 + Math.random() * 0.4));
    }

    strike() {
      if (this.burrowed) {
        Arena.enemyProjectile(this, this.predicted);
        this.state = "COOLDOWN";
        this.cooldownTimer = BOSS_RANGED_COOLDOWN;
        this.predicted = Math.round(this.baseDamage);
        return;
      }
      Arena.player.takeDamage(this.predicted);
      this.state = "COOLDOWN";
      this.cooldownTimer = POST_ATTACK_COOLDOWN;
      this.predicted = Math.round(this.baseDamage);
    }

    statusText() {
      return Object.keys(this.statuses).map((k) => `${k}x${this.statuses[k]}`).join(" ");
    }

    draw(ctx) {
      if (this.isDead) return;
      const winding = this.state === "WINDUP";
      const meta = spriteMeta(this.spriteKey) || { frames: 6, frame_h: 64, cols: 6, rows: 1 };
      const scale = (this.isBoss ? 180 : 90) / meta.frame_h;
      const clock = Arena.animClock || 0;
      const cols = meta.cols || meta.frames;
      const rows = meta.rows || 1;
      const idleCount = rows >= 2 ? cols : Math.max(1, meta.frames - 2);
      const windBase = rows >= 2 ? (rows - 1) * cols : idleCount;
      const frame = winding
        ? windBase + (Math.floor(clock * 8) % Math.max(1, meta.frames - windBase))
        : Math.floor(clock * 6) % idleCount;
      const flip = !!(Arena.player && this.x > Arena.player.x);
      if (this.burrowed) {
        this.drawBuried(ctx, frame, scale, flip, winding, meta);
      } else {
        drawShadow(ctx, this.x, this.y + (this.isBoss ? 60 : 26), this.isBoss ? 34 : 18);
        const drawn = drawFrame(ctx, this.spriteKey, frame, this.x, this.y - 6,
          scale, flip, winding);
        if (!drawn) {
          const occidental = ["Europe", "America"].includes(this.row.CountryOrFaction);
          let color = occidental ? "#738cba" : "#b829e3";
          if (winding) color = "#e5e0f2";
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.isBoss ? 20 : 13, 0, Math.PI * 2);
          ctx.fillStyle = color; ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }
      const width = this.isBoss ? 56 : 32;
      const barY = this.y - (this.isBoss ? 104 : 44);
      if (this.armor > 0) {
        ctx.fillStyle = "#599ef2";
        ctx.fillRect(this.x - width / 2, barY, width * (this.armor / this.maxArmor), 3);
      }
      if (this.hp < this.maxHp) {
        ctx.fillStyle = "#e52633";
        ctx.fillRect(this.x - width / 2, barY + 5, width * (this.hp / this.maxHp), 3);
      }
      const comboReady = !!this.statuses.Soaked;
      ctx.fillStyle = winding ? "#ff911a" : (comboReady ? "#27d99b" : "#ece6d9");
      ctx.font = "12px monospace";
      ctx.fillText(`${winding ? ">> " : ""}${this.predicted}`, this.x - 30, barY - 5);
      const status = this.statusText();
      if (status) { ctx.fillStyle = "#45d9fa"; ctx.font = "10px monospace"; ctx.fillText(status, this.x - 30, this.y + (this.isBoss ? 66 : 30)); }
    }

    /* Buried serpent: only the head/neck crest rises above the ground line,
     * ringed by a churned dirt mound and drifting dust. */
    drawBuried(ctx, frame, scale, flip, winding, meta) {
      const height = meta.frame_h * scale;
      const visible = height * 0.42;
      drawShadow(ctx, this.x, this.y + 6, 46);
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.x - (meta.frame_w * scale) / 2 - 4, this.y - visible - 6,
        meta.frame_w * scale + 8, visible + 6);
      ctx.clip();
      const drawn = drawFrame(ctx, this.spriteKey, frame, this.x, this.y - 6, scale, flip, winding);
      ctx.restore();
      if (!drawn) {
        ctx.beginPath();
        ctx.arc(this.x, this.y - 20, 20, 0, Math.PI * 2);
        ctx.fillStyle = winding ? "#e5e0f2" : "#27d99b";
        ctx.fill();
      }
      ctx.fillStyle = "rgba(42,36,28,0.95)";
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 4, 78, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(58,48,36,0.9)";
      for (let i = -2; i <= 2; i += 1) {
        const off = i * 26;
        const h = 6 + Math.abs(i) * 3;
        ctx.beginPath();
        ctx.ellipse(this.x + off, this.y + 2 - h / 2, 16, h, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const clock = Arena.animClock || 0;
      ctx.fillStyle = `rgba(120,104,82,${0.25 + 0.15 * Math.sin(clock * 3)})`;
      for (let i = 0; i < 5; i += 1) {
        const px = this.x + Math.sin(clock * 1.4 + i * 2.2) * 60;
        const py = this.y - 6 - ((clock * 26 + i * 31) % 34);
        ctx.fillRect(px, py, 3, 3);
      }
    }
  }

  const Arena = {
    player: null,
    enemies: [],
    waveRows: [],
    currentRoom: {},
    waveIndex: 0,

    open() {
      showScreen("arena");
      if (!this.canvas) this.init();
      this.loadRoom(0);
      if (!this.running) { this.running = true; requestAnimationFrame((t) => this.loop(t)); }
    },

    init() {
      this.canvas = el("arena-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.keys = {};
      this.mouse = { x: 700, y: 270 };
      this.lastTime = 0;
      this.hotbarCooldowns = new Array(9).fill(0);
      this.comboTimer = null;
      this.effects = [];
      this.traps = [];
      this.projectiles = [];

      const hotbar = el("hotbar");
      for (let slot = 0; slot < 9; slot += 1) {
        const button = document.createElement("button");
        button.className = "hotbar-btn";
        button.textContent = String(slot + 1);
        button.onclick = () => this.useSkill(slot);
        hotbar.appendChild(button);
      }

      window.addEventListener("keydown", (e) => {
        this.keys[e.key.toLowerCase()] = true;
        if (el("arena").style.display !== "none") {
          if (e.key.toLowerCase() === "q") this.swapWeapons();
          if (e.key.toLowerCase() === "e") this.tryTalkNpc();
          const num = parseInt(e.key, 10);
          if (num >= 1 && num <= 9) this.useSkill(num - 1);
        }
      });
      window.addEventListener("keyup", (e) => { this.keys[e.key.toLowerCase()] = false; });
      this.canvas.addEventListener("mousemove", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = (e.clientX - rect.left) * (W / rect.width);
        this.mouse.y = (e.clientY - rect.top) * (H / rect.height);
      });
      this.canvas.addEventListener("mousedown", (e) => {
        if (e.button === 0) this.playerAttack(false);
        if (e.button === 2) this.playerAttack(true);
      });
      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

      el("next-room").onclick = () => { el("next-room").style.display = "none"; this.loadRoom(0); };
      el("run-overlay").onclick = () => {
        el("run-overlay").style.display = "none";
        State.currentRoomDepth = 0;
        State.save();
        openShrine();
      };
    },

    loadRoom(waveIndex) {
      const rooms = Data.tables.roguelike_rooms;
      if (State.currentRoomDepth >= rooms.length) { this.runComplete(true); return; }
      this.currentRoom = rooms[State.currentRoomDepth];
      State.currentRoomDepth += 1;
      this.waveIndex = waveIndex || 0;

      el("room-label").textContent =
        `Act ${State.currentAct} — ${this.currentRoom.DisplayName}`;
      el("wave-label").textContent = this.currentRoom.EnemyWave || "";

      this.waveRows = this.parseWaves(this.currentRoom.EnemyWave || "");
      el("next-room").style.display = "none";
      el("run-overlay").style.display = "none";
      this.effects = [];
      this.traps = [];
      this.projectiles = [];

      this.player = {
        x: 150, y: H / 2, hp: State.playerHp, maxHp: State.maxPlayerHp,
        facing: { x: 1, y: 0 }, normalCd: 0, heavyCd: 0,
        moving: false, attackAnim: 0, animClock: 0,
        takeDamage: (amount) => {
          State.playerHp = Math.max(0, State.playerHp - amount);
          this.player.hp = State.playerHp;
          this.refreshHud();
          if (State.playerHp <= 0) this.runComplete(false);
        },
      };
      this.enemies = [];
      this.npc = this.waveRows.length === 0
        ? { x: 480, y: 250, form: "guide", formT: 0, say: "", sayT: 0 }
        : null;
      this.refreshHud();
      if (this.waveRows.length === 0) {
        State.broadcastGuideDialogue("TUTORIAL_STEP_4", "EmberGlow");
        this.roomCleared();
      } else {
        this.spawnWave();
      }
    },

    parseWaves(text) {
      const waves = [];
      const bossMatch = text.match(/Boss:\s*([A-Za-z ,'\-]+?)\s*\(/);
      if (bossMatch) return [bossMatch[1].trim()];
      const re = /(\d+)x\s+([A-Za-z][A-Za-z\- ]*?)(?=\s*\+|\s*\.|$)/g;
      let match;
      while ((match = re.exec(text)) !== null) {
        for (let i = 0; i < parseInt(match[1], 10); i += 1) waves.push(match[2].trim());
      }
      return waves;
    },

    findEnemyRow(displayName) {
      const needle = displayName.toLowerCase();
      for (const row of Data.tables.enemies) {
        const hay = String(row.DisplayName || "").toLowerCase();
        if (hay.includes(needle) || needle.includes(hay)) return row;
      }
      return null;
    },

    spawnWave() {
      const perWave = 2;
      let spawned = 0;
      while (spawned < perWave && this.waveRows.length > 0) {
        const name = this.waveRows.shift();
        const row = this.findEnemyRow(name);
        if (!row) continue;
        const waveScale = 1 + 0.15 * (State.currentRoomDepth - 1);
        const enemy = new Enemy(row, this.waveIndex === 0 && row.Name.startsWith("E_Boss") ? 3 * waveScale : waveScale);
        this.enemies.push(enemy);
        spawned += 1;
      }
      if (this.enemies.length === 0 && this.waveRows.length === 0) this.roomCleared();
    },

    /* ---------------- Burrowed boss hazards ---------------- */

    spawnTraps(boss) {
      const player = this.player;
      if (!player || boss.isDead) return;
      for (let i = 0; i < 3; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const lead = 55 + Math.random() * 80;
        this.traps.push({
          x: Math.max(40, Math.min(W - 40, player.x + Math.cos(angle) * lead)),
          y: Math.max(60, Math.min(H - 40, player.y + Math.sin(angle) * lead)),
          fuse: TRAP_FUSE,
          radius: TRAP_RADIUS,
          damage: Math.max(3, Math.round(boss.baseDamage * 0.9)),
        });
      }
      this.onComboText("The earth trembles — anito traps erupt!");
    },

    updateTraps(delta) {
      for (const trap of this.traps) {
        trap.fuse -= delta;
        if (trap.fuse <= 0) {
          trap.done = true;
          this.spawnSkillVfx("curse", null, { x: trap.x, y: trap.y });
          if (this.player && Math.hypot(this.player.x - trap.x, this.player.y - trap.y) <= trap.radius) {
            this.player.takeDamage(trap.damage);
            this.spawnDamageText(this.player.x, this.player.y - 30, trap.damage, "#b829e3");
          }
        }
      }
      this.traps = this.traps.filter((t) => !t.done);
    },

    enemyProjectile(enemy, damage) {
      const player = this.player;
      if (!player) return;
      const sx = enemy.x;
      const sy = enemy.y - 40;
      const dx = player.x - sx;
      const dy = (player.y - 12) - sy;
      const d = Math.hypot(dx, dy) || 1;
      this.projectiles.push({
        x: sx, y: sy,
        vx: (dx / d) * PROJECTILE_SPEED,
        vy: (dy / d) * PROJECTILE_SPEED,
        damage, t: 0, dur: 2.4,
      });
      this.spawnSkillVfx("curse", null, { x: sx, y: sy + 30 });
    },

    updateProjectiles(delta) {
      for (const p of this.projectiles) {
        p.t += delta;
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        if (this.player
          && Math.hypot(this.player.x - p.x, (this.player.y - 12) - p.y) <= PROJECTILE_HIT_RADIUS) {
          p.t = p.dur;
          this.player.takeDamage(p.damage);
          this.spawnDamageText(this.player.x, this.player.y - 30, p.damage, "#45d9fa");
          this.spawnSkillVfx("bolt", { x: p.x - p.vx * 0.06, y: p.y - p.vy * 0.06 }, { x: p.x, y: p.y });
        }
      }
      this.projectiles = this.projectiles.filter((p) => p.t < p.dur
        && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40);
    },

    onEnemyDied(enemy) {
      State.killsThisRun += 1;
      const occidental = ["Europe", "America"].includes(enemy.row.CountryOrFaction);
      this.spawnPoof(enemy.x, enemy.y, occidental ? "138,148,166" : "184,41,227");
      this.enemies = this.enemies.filter((e) => e !== enemy);
      if (this.enemies.length === 0) {
        if (this.waveRows.length === 0) this.roomCleared();
        else { this.waveIndex += 1; this.spawnWave(); }
      }
    },

    roomCleared() {
      State.roomsCleared += 1;
      State.playerHp = Math.min(State.maxPlayerHp, State.playerHp + ROOM_CLEAR_BONUS_HP);
      Rules.resetCombatDialogueCooldown();
      State.save();
      if (State.currentRoomDepth % 3 === 0) State.currentAct += 1;
      const rooms = Data.tables.roguelike_rooms;
      if (State.currentRoomDepth >= rooms.length) { this.runComplete(true); return; }
      el("next-room").style.display = "block";
      el("wave-label").textContent = `Room cleared! +${ROOM_CLEAR_BONUS_HP} HP restored`;
      this.refreshHud();
    },

    runComplete(victorious) {
      State.save();
      const overlay = el("run-overlay");
      overlay.style.display = "flex";
      overlay.textContent = victorious
        ? `RUN COMPLETE — the archipelago sings of you, ${State.characterName}!\n${State.roomsCleared} rooms cleared, ${State.killsThisRun} heretics felled\n(click to return to the Shrine)`
        : `YOU HAVE FALLEN, ${State.characterName}...\n${State.roomsCleared} rooms, ${State.killsThisRun} kills\n(click to return to the Shrine)`;
    },

    refreshHud() {
      const bar = el("hud-hp");
      bar.max = State.maxPlayerHp;
      bar.value = State.playerHp;
      el("hud-hp-text").textContent = `${Math.ceil(State.playerHp)} / ${State.maxPlayerHp}`;
      const primary = State.primaryWeaponRow();
      let text = `Weapon: ${primary.DisplayName || "None"}`;
      if (State.holsteredWeaponId) {
        text += `   |   Holstered: ${State.holsteredWeaponRow().DisplayName || "None"}`;
      }
      el("hud-weapon").textContent = text;
    },

    onComboText(text) {
      const label = el("hud-combo");
      label.textContent = `COMBO: ${text}`;
      clearTimeout(this.comboTimer);
      this.comboTimer = setTimeout(() => { label.textContent = ""; }, 2000);
    },

    onComboDetonated(enemy, bonus) {
      if (this.player && enemy) this.spawnSkillVfx("burst", this.player, enemy);
      if (enemy) this.spawnDamageText(enemy.x, enemy.y - 30, bonus, "#b829e3");
      this.onComboText(`DETONATION! +${Math.round(bonus)} dmg`);
    },

    /* ---------------- VFX system ---------------- */

    vfxKind(status) {
      return { Shocked: "bolt", Soaked: "splash", Cursed: "curse", Bleed: "slash", Scorched: "embers" }[status] || "burst";
    },

    spawnDamageText(x, y, amount, color) {
      this.effects.push({ kind: "text", x, y, text: String(Math.round(amount)), color, t: 0, dur: 0.9 });
    },

    spawnPoof(x, y, color) {
      const particles = [];
      for (let i = 0; i < 12; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 90;
        particles.push({
          x, y: y - 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: 2 + Math.random() * 3,
        });
      }
      this.effects.push({ kind: "poof", particles, color, t: 0, dur: 0.6 });
    },

    spawnSkillVfx(kind, from, target) {
      const fx = { kind: kind === "splash" || kind === "embers" ? kind : (kind === "bolt" || kind === "curse" || kind === "slash" ? kind : "burst"), t: 0, x: target.x, y: target.y };
      if (fx.kind === "bolt") {
        fx.dur = 0.28;
        fx.steps = [];
        const n = 6;
        const sy = from.y - 14;
        const ty = target.y - 14;
        for (let i = 0; i <= n; i += 1) {
          const p = i / n;
          fx.steps.push({
            x: from.x + (target.x - from.x) * p,
            y: sy + (ty - sy) * p + (i > 0 && i < n ? (Math.random() - 0.5) * 36 : 0),
          });
        }
        fx.impact = { x: target.x, y: ty };
      } else if (fx.kind === "splash") {
        fx.dur = 0.7;
        fx.particles = [];
        for (let i = 0; i < 12; i += 1) {
          fx.particles.push({
            x: target.x, y: target.y - 14,
            vx: (Math.random() - 0.5) * 140,
            vy: -120 - Math.random() * 90,
            size: 2 + Math.random() * 3,
          });
        }
      } else if (fx.kind === "embers") {
        fx.dur = 0.7;
        fx.particles = [];
        for (let i = 0; i < 14; i += 1) {
          fx.particles.push({
            x: target.x + (Math.random() - 0.5) * 30,
            y: target.y - 8 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 30,
            vy: -40 - Math.random() * 60,
            size: 1.5 + Math.random() * 2.5,
          });
        }
      } else if (fx.kind === "curse") {
        fx.dur = 0.7;
      } else if (fx.kind === "slash") {
        fx.dur = 0.3;
      } else {
        fx.dur = 0.45;
      }
      this.effects.push(fx);
    },

    updateEffects(delta) {
      for (const e of this.effects) {
        e.t += delta;
        if (e.kind === "text") {
          e.y -= 20 * delta;
        } else if (e.particles) {
          for (const p of e.particles) {
            if (e.kind === "splash") p.vy += 220 * delta;
            else if (e.kind === "poof") p.vy += 160 * delta;
            p.x += p.vx * delta;
            p.y += p.vy * delta;
          }
        }
      }
      this.effects = this.effects.filter((e) => e.t < e.dur);
    },

    drawEffects(ctx) {
      for (const e of this.effects) {
        const alpha = Math.max(0, 1 - e.t / e.dur);
        if (e.kind === "text") {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = e.color;
          ctx.font = "bold 14px monospace";
          ctx.textAlign = "center";
          ctx.fillText(e.text, e.x, e.y - 30);
          ctx.textAlign = "left";
          ctx.globalAlpha = 1;
        } else if (e.kind === "melee") {
          const base = Math.atan2(e.fy, e.fx);
          const k = e.t / e.dur;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = "#27d99b";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 34, base - 0.7 + k * 0.6, base + 0.7 + k * 0.6);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (e.kind === "bolt") {
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 5;
          ctx.strokeStyle = "rgba(69,217,250,0.8)";
          ctx.beginPath();
          ctx.moveTo(e.steps[0].x, e.steps[0].y);
          for (const s of e.steps) ctx.lineTo(s.x, s.y);
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${0.7 * alpha})`;
          ctx.beginPath();
          ctx.arc(e.impact.x, e.impact.y, 4 + 14 * alpha, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          drawVfxSprite(ctx, "bolt", e.impact.x, e.impact.y, e.t / e.dur);
        } else if (e.kind === "curse") {
          if (!drawVfxSprite(ctx, "curse", e.x, e.y, e.t / e.dur)) {
            const p = e.t / e.dur;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = "#b829e3";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(e.x, e.y - 14, 8 + p * 34, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "rgba(232,146,45,0.8)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(e.x, e.y - 14, 4 + p * 20, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (e.kind === "slash") {
          if (!drawVfxSprite(ctx, "slash", e.x, e.y, e.t / e.dur)) {
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = "#e52633";
            ctx.lineWidth = 3;
            for (const sign of [-1, 1]) {
              ctx.beginPath();
              ctx.moveTo(e.x - 18 * sign, e.y - 26);
              ctx.lineTo(e.x + 18 * sign, e.y - 2);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
        } else if (e.kind === "burst") {
          const p = e.t / e.dur;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = "#27d99b";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(e.x, e.y - 14, 6 + p * 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#27d99b";
          for (let i = 0; i < 8; i += 1) {
            const angle = (Math.PI * 2 * i) / 8;
            const r = 10 + p * 34;
            ctx.fillRect(e.x + Math.cos(angle) * r - 2, e.y - 14 + Math.sin(angle) * r - 2, 4, 4);
          }
          ctx.globalAlpha = 1;
        }
        if (e.particles) {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = e.kind === "splash" ? "#45d9fa"
            : e.kind === "embers" ? "#ff6b3d"
            : `rgb(${e.color})`;
          for (const p of e.particles) {
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          }
          ctx.globalAlpha = 1;
        }
        if (e.kind === "splash" || e.kind === "embers") {
          drawVfxSprite(ctx, e.kind, e.x, e.y, e.t / e.dur);
        }
      }
    },

    weaponPenalty() {
      return Rules.evaluateWeaponCompatibility(
        State.referenceSkillTag || this.currentSkillTag(), Data.weaponTag(State.primaryWeaponRow()));
    },

    currentSkillTag() {
      const nodes = State.selectedJobNodes;
      if (nodes.length === 0) return "";
      const row = Data.rowsWhere("job_lineages", "Category", "Job1").find((r) => nodes.includes(r.Name));
      return row ? Data.weaponTag(row) : "";
    },

    playerAttack(isHeavy) {
      const player = this.player;
      if (!player || State.playerHp <= 0) return;
      if (isHeavy ? player.heavyCd > 0 : player.normalCd > 0) return;
      if (isHeavy) player.heavyCd = HEAVY_COOLDOWN; else player.normalCd = NORMAL_COOLDOWN;
      player.attackAnim = 0.22;

      const weaponRow = State.primaryWeaponRow();
      const penalty = Rules.evaluateWeaponCompatibility(
        State.referenceSkillTag || this.currentSkillTag(), Data.weaponTag(weaponRow));
      const stats = State.effectiveStats();
      let damage = Rules.weaponDamage(weaponRow, stats) * penalty.damage_multiplier;
      if (isHeavy) damage *= HEAVY_PLAYER_MULT;

      const dx = this.mouse.x - player.x;
      const dy = this.mouse.y - player.y;
      if (Math.hypot(dx, dy) > 1) player.facing = { x: dx / Math.hypot(dx, dy), y: dy / Math.hypot(dx, dy) };
      this.effects.push({ kind: "melee", x: player.x, y: player.y, fx: player.facing.x, fy: player.facing.y, t: 0, dur: 0.18 });

      const element = elementFor(weaponRow);
      for (const enemy of this.enemies) {
        const ex = enemy.x - player.x;
        const ey = enemy.y - player.y;
        const distance = Math.hypot(ex, ey);
        if (distance > PLAYER_ATTACK_RANGE) continue;
        const angle = Math.acos(Math.max(-1, Math.min(1,
          (ex * player.facing.x + ey * player.facing.y) / (distance || 1))));
        if (angle > (PLAYER_ATTACK_ARC_DEG * Math.PI / 180) * 0.5) continue;
        enemy.takeDamage(damage, element);
        this.spawnDamageText(enemy.x, enemy.y - 30, damage, isHeavy ? "#e8922d" : "#27d99b");
      }

      if (penalty.backlash_chance > 0) {
        const backlash = Rules.rollBacklash(penalty, State.maxPlayerHp);
        if (backlash) {
          player.takeDamage(backlash.self_damage);
          this.onComboText(`BACKLASH! -${Math.round(backlash.self_damage)} HP`);
        }
      }
    },

    useSkill(slot) {
      if (this.hotbarCooldowns[slot] > 0 || !this.player) return;
      const skills = Data.tables.job_skills;
      if (!skills || skills.length === 0) return;
      const skill = skills[slot % skills.length];
      const penalty = Rules.evaluateWeaponCompatibility(
        Data.weaponTag(skill), Data.weaponTag(State.primaryWeaponRow()));
      const damage = Rules.weaponDamage(skill, State.effectiveStats()) * penalty.damage_multiplier;

      let target = null;
      let bestDistance = 260;
      for (const enemy of this.enemies) {
        const distance = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
        if (distance < bestDistance) { bestDistance = distance; target = enemy; }
      }
      if (target) {
        const status = this.statusFromSkill(skill);
        const element = status === "Shocked" ? "Lightning" : "Physical";
        target.takeDamage(damage, element);
        this.spawnSkillVfx(this.vfxKind(status), this.player, target);
        this.spawnDamageText(target.x, target.y - 30, damage, "#45d9fa");
        if (status) target.applyStatus(status);
        State.referenceSkillTag = Data.weaponTag(skill);
        if (penalty.backlash_chance > 0) {
          const backlash = Rules.rollBacklash(penalty, State.maxPlayerHp);
          if (backlash) {
            this.player.takeDamage(backlash.self_damage);
            State.broadcastGuideDialogue("WARNING_BACKLASH_ARTIFACT", "VioletWarning");
          }
        }
      }
      this.hotbarCooldowns[slot] = 3.0 + penalty.extra_cooldown * 1.5;
      Rules.advanceCombatTurn();
    },

    statusFromSkill(skill) {
      const text = `${skill.DisplayName || ""} ${skill.ThresholdBonusEffect || ""}`.toLowerCase();
      if (/lightning|shock/.test(text)) return "Shocked";
      if (/curse|anito/.test(text)) return "Cursed";
      if (/bleed/.test(text)) return "Bleed";
      if (/soak|monsoon/.test(text)) return "Soaked";
      if (/scorch|burn/.test(text)) return "Scorched";
      return "";
    },

    tryTalkNpc() {
      if (!this.npc || !this.player || this.npc.form !== "guide") return;
      if (Math.hypot(this.player.x - this.npc.x, this.player.y - this.npc.y) > 110) return;
      this.npc.form = "transforming";
      this.npc.formT = 0;
      this.spawnSkillVfx("curse", this.npc, { x: this.npc.x, y: this.npc.y });
      this.onComboText("Juan Bungo reveals his true form...");
    },

    swapWeapons() {
      if (!State.holsteredWeaponId) return;
      const previous = State.primaryWeaponId;
      State.primaryWeaponId = State.holsteredWeaponId;
      State.holsteredWeaponId = previous;
      this.refreshHud();
      const penalty = Rules.evaluateWeaponCompatibility(
        State.referenceSkillTag || this.currentSkillTag(), Data.weaponTag(State.primaryWeaponRow()));
      if (penalty.tier === "ForeignHeretical"
        && Rules.shouldWarnInCombat(State.primaryWeaponId)) {
        State.broadcastGuideDialogue("WARNING_FOREIGN_WEAPON", "VioletWarning");
      }
    },

    loop(time) {
      if (!this.running) return;
      const delta = Math.min(0.05, (time - (this.lastTime || time)) / 1000);
      this.lastTime = time;
      this.animClock = (this.animClock || 0) + delta;

      const player = this.player;
      if (player && State.playerHp > 0 && el("next-room").style.display !== "block") {
        let vx = 0;
        let vy = 0;
        if (this.keys.a || this.keys.arrowleft) vx -= 1;
        if (this.keys.d || this.keys.arrowright) vx += 1;
        if (this.keys.w || this.keys.arrowup) vy -= 1;
        if (this.keys.s || this.keys.arrowdown) vy += 1;
        const length = Math.hypot(vx, vy);
        player.moving = length > 0;
        if (length > 0) {
          player.x += (vx / length) * PLAYER_SPEED * delta;
          player.y += (vy / length) * PLAYER_SPEED * delta;
          player.facing = { x: vx / length, y: vy / length };
        }
        player.x = Math.max(30, Math.min(W - 30, player.x));
        player.y = Math.max(40, Math.min(H - 30, player.y));
        player.normalCd = Math.max(0, player.normalCd - delta);
        player.heavyCd = Math.max(0, player.heavyCd - delta);
        player.attackAnim = Math.max(0, player.attackAnim - delta);
        player.animClock += delta;
      }

      for (const enemy of this.enemies) enemy.physics(delta);
      this.updateTraps(delta);
      this.updateProjectiles(delta);
      if (this.npc) {
        const npc = this.npc;
        if (npc.form === "transforming") {
          npc.formT += delta;
          if (npc.formT >= 1.6) {
            npc.form = "wizard";
            State.playerHp = Math.min(State.maxPlayerHp, State.playerHp + 15);
            this.player.hp = State.playerHp;
            this.refreshHud();
            npc.say = "The spirits lend you strength. (+15 HP)";
            npc.sayT = 3.5;
            if (this.player) this.spawnSkillVfx("burst", this.player, { x: npc.x, y: npc.y });
          }
        }
        if (npc.sayT > 0) npc.sayT -= delta;
      }
      this.updateEffects(delta);

      for (let slot = 0; slot < this.hotbarCooldowns.length; slot += 1) {
        if (this.hotbarCooldowns[slot] > 0) {
          this.hotbarCooldowns[slot] = Math.max(0, this.hotbarCooldowns[slot] - delta);
        }
        const button = el("hotbar").children[slot];
        const cd = this.hotbarCooldowns[slot];
        button.disabled = cd > 0;
        button.textContent = cd > 0 ? String(Math.ceil(cd)) : String(slot + 1);
      }

      this.draw();
      requestAnimationFrame((t) => this.loop(t));
    },

    draw() {
      const ctx = this.ctx;
      const biome = String((this.currentRoom || {}).Biome || "").toLowerCase();
      const clockwork = biome.includes("clockwork");
      const groundKey = clockwork ? "tile_act2" : "tile_act1";
      const ground = Assets.images[groundKey];
      if (ground) {
        if (!this.patterns) this.patterns = {};
        if (!this.patterns[groundKey]) {
          this.patterns[groundKey] = ctx.createPattern(ground, "repeat");
        }
        ctx.fillStyle = this.patterns[groundKey];
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(13,15,22,0.30)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = clockwork ? "rgba(210,60,18,0.10)" : "rgba(18,110,135,0.10)";
        ctx.fillRect(0, 0, W, H);
        if (!this.vignette) {
          this.vignette = ctx.createRadialGradient(W / 2, H / 2, 220, W / 2, H / 2, 660);
          this.vignette.addColorStop(0, "rgba(0,0,0,0)");
          this.vignette.addColorStop(1, "rgba(0,0,0,0.40)");
        }
        ctx.fillStyle = this.vignette;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = "#171921";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(39,217,155,0.05)";
        for (let x = 0; x < W; x += 48) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        }
        for (let y = 0; y < H; y += 48) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
      }

      const player = this.player;
      if (player) {
        drawShadow(ctx, player.x, player.y + 24, 18);
        const clock = player.animClock || 0;
        const pmeta = spriteMeta("player") || { frames: 12, frame_h: 64, cols: 4, rows: 3 };
        const pf = pmeta.frames;
        let frame;
        if (pf >= 15) {
          if (player.attackAnim > 0) frame = 10 + Math.floor(clock * 14) % 5;
          else if (player.moving) frame = 5 + Math.floor(clock * 10) % 5;
          else frame = Math.floor(clock * 6) % 5;
        } else if (pf >= 12) {
          if (player.attackAnim > 0) frame = 10 + (Math.floor(clock * 12) % 2);
          else if (player.moving) frame = 4 + Math.floor(clock * 10) % 6;
          else frame = Math.floor(clock * 6) % 4;
        } else {
          if (player.attackAnim > 0) frame = (pf - 4) + (Math.floor(clock * 12) % 4);
          else if (player.moving) frame = 3 + Math.floor(clock * 8) % 4;
          else frame = Math.floor(clock * 6) % 3;
        }
        const drawn = drawFrame(ctx, "player", frame, player.x, player.y - 8,
          94 / pmeta.frame_h, player.facing.x < 0, false);
        if (!drawn) {
          ctx.beginPath();
          ctx.arc(player.x, player.y, 16, 0, Math.PI * 2);
          ctx.fillStyle = "#26d99b"; ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.strokeStyle = "rgba(217,222,230,0.9)"; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(player.x + player.facing.x * 26, player.y + player.facing.y * 26);
          ctx.stroke();
        }
        if (player.hp < player.maxHp) {
          ctx.fillStyle = "#e52633";
          ctx.fillRect(player.x - 18, player.y - 40, 36 * (player.hp / player.maxHp), 4);
        }
      }

      if (this.npc) {
        const npc = this.npc;
        const clock = this.animClock || 0;
        drawShadow(ctx, npc.x, npc.y + 24, 18);
        ctx.font = "11px monospace";
        if (npc.form === "guide") {
          const gmeta = spriteMeta("guide") || { frames: 4, frame_h: 64 };
          const frame = Math.floor(clock * 4) % gmeta.frames;
          drawFrame(ctx, "guide", frame, npc.x, npc.y - 8, 98 / gmeta.frame_h, false, false);
          ctx.fillStyle = "#27d99b";
          ctx.fillText("Master Juan Bungo", npc.x - 52, npc.y - 52);
          if (this.player && Math.hypot(this.player.x - npc.x, this.player.y - npc.y) <= 110) {
            ctx.fillStyle = "#e8922d";
            ctx.fillText("[E] Speak", npc.x - 26, npc.y - 66);
          }
        } else {
          const wmeta = spriteMeta("wizard") || { frame_h: 64 };
          const frame = npc.form === "transforming" ? Math.min(4, Math.floor(npc.formT / 0.32)) : 4;
          const pulse = npc.form === "wizard" ? 1 + 0.035 * Math.sin(clock * 3) : 1;
          drawFrame(ctx, "wizard", frame, npc.x, npc.y - 8, (112 / wmeta.frame_h) * pulse, false, false);
          ctx.fillStyle = "#b829e3";
          ctx.fillText("Juan Bungo, the Hidden Wizard", npc.x - 84, npc.y - 58);
        }
        if (npc.sayT > 0 && npc.say) {
          const tw = ctx.measureText(npc.say).width;
          ctx.fillStyle = "rgba(17,19,26,0.75)";
          ctx.fillRect(npc.x - tw / 2 - 8, npc.y - 88, tw + 16, 20);
          ctx.fillStyle = "#ece6d9";
          ctx.fillText(npc.say, npc.x - tw / 2, npc.y - 74);
        }
      }

      for (const trap of this.traps) {
        const p = 1 - trap.fuse / TRAP_FUSE;
        const pulse = 0.5 + 0.5 * Math.sin(this.animClock * 10);
        ctx.strokeStyle = `rgba(184,41,227,${0.35 + 0.45 * p})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(trap.x, trap.y, trap.radius * (0.5 + 0.5 * p), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(184,41,227,${0.10 + 0.12 * pulse})`;
        ctx.beginPath();
        ctx.ellipse(trap.x, trap.y, trap.radius * 0.7, trap.radius * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const enemy of this.enemies) enemy.draw(ctx);
      for (const p of this.projectiles) {
        ctx.fillStyle = "rgba(69,217,250,0.35)";
        ctx.beginPath();
        ctx.arc(p.x - p.vx * 0.02, p.y - p.vy * 0.02, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#45d9fa";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawEffects(ctx);
    },
  };

  /* ---------------- Boot ---------------- */

  function boot() {
    Data.loadEmbedded(window.__TIDES_DATA__);
    const assets = window.__TIDES_ASSETS__ || {};
    if (assets.menu_bg) {
      el("menu").style.background =
        "linear-gradient(rgba(13,15,22,0.78), rgba(13,15,22,0.92)), "
        + `url(${assets.menu_bg}) center / cover no-repeat`;
    }
    if (assets.portrait_juanbungo) {
      const portrait = el("guide-portrait");
      portrait.textContent = "";
      portrait.style.background = `url(${assets.portrait_juanbungo}) center / cover no-repeat`;
    }
    loadAssets(() => {
      buildMenu();
      showScreen("menu");
    });
  }

  window.TidesGame = { boot, Arena, openShrine };
  document.addEventListener("DOMContentLoaded", boot);
})();
