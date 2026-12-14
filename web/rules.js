/* TIDES OF IRON & SPIRIT — core rules engine (pure JS, no DOM).
 * Ported from the Godot autoloads (rules.gd / data_tables.gd / game_state.gd),
 * which were themselves ported from the archived UE5 C++ source.
 * Node-testable: see tests/test_rules_js.js. */
"use strict";

const TIDES = {};

TIDES.TABLE_KEYS = [
  "job_lineages", "weapons", "enemies", "artifacts",
  "job_skills", "roguelike_rooms", "tutorial_dialogue", "guide_dialogue",
];

TIDES.Data = {
  tables: {},

  loadEmbedded(embedded) {
    for (const key of TIDES.TABLE_KEYS) this.tables[key] = embedded[key] || [];
  },

  getTable(key) {
    const rows = this.tables[key] || [];
    const map = {};
    for (const row of rows) map[row.Name || row.TriggerID || ""] = row;
    return map;
  },

  getRow(key, name) {
    return this.getTable(key)[name] || {};
  },

  rowsWhere(key, field, value) {
    return (this.tables[key] || []).filter((r) => r[field] === value);
  },

  weaponTag(row) {
    const tag = (row || {}).NativeWeaponTag;
    if (tag && typeof tag === "object") return String(tag.TagName || "");
    return String(tag || "");
  },
};

TIDES.Rules = {
  WARNING_COOLDOWN_TURNS: 3,
  BACKLASH_SELF_DAMAGE_PCT: 0.12,

  AFFINITY: {
    Native: { damage_multiplier: 1.0, cost_multiplier: 1.0, extra_cooldown: 0, thresholds_disabled: false, backlash_chance: 0.0, corrupted_hybrid: false },
    RegionalCousin: { damage_multiplier: 0.85, cost_multiplier: 1.15, extra_cooldown: 0, thresholds_disabled: false, backlash_chance: 0.0, corrupted_hybrid: false },
    CrossDiscipline: { damage_multiplier: 0.65, cost_multiplier: 1.3, extra_cooldown: 1, thresholds_disabled: true, backlash_chance: 0.05, corrupted_hybrid: false },
    ForeignHeretical: { damage_multiplier: 0.5, cost_multiplier: 1.5, extra_cooldown: 2, thresholds_disabled: true, backlash_chance: 0.25, corrupted_hybrid: true },
  },

  COMBO_CHAIN: { Soaked: "Shocked", Shocked: "Cursed", Cursed: "Bleed" },
  COMBO_BONUS_PCT: { Shocked: 0.45, Cursed: 0.3, Bleed: 0.15 },

  STAT_ALIAS: { STR: "Might", AGI: "Agility", SPI: "Spirit", RES: "Resolve", Might: "Might", Agility: "Agility", Spirit: "Spirit", Resolve: "Resolve" },

  turnsSinceLastWarning: 99,
  warnedForeignWeapon: "",

  effectiveStat(rawStat, isHybridPath) {
    const hardCap = isHybridPath ? 65 : 80;
    const clamped = Math.min(Math.max(rawStat, 0), hardCap);
    if (clamped <= 50) return clamped;
    return 50 + Math.pow(clamped - 50, 0.78) * 2.2;
  },

  weaponRoot(tag) {
    const parts = String(tag).split(".").filter(Boolean);
    return parts.length > 2 ? parts[2] : "";
  },

  weaponFamily(tag) {
    const parts = String(tag).split(".").filter(Boolean);
    return parts.slice(0, Math.min(4, parts.length)).join(".");
  },

  affinityTier(nativeSkillTag, equippedWeaponTag) {
    if (!nativeSkillTag || !equippedWeaponTag) return "Native";
    if (nativeSkillTag === equippedWeaponTag) return "Native";
    if (this.weaponRoot(nativeSkillTag) !== this.weaponRoot(equippedWeaponTag)) return "ForeignHeretical";
    if (this.weaponFamily(nativeSkillTag) === this.weaponFamily(equippedWeaponTag)) return "RegionalCousin";
    return "CrossDiscipline";
  },

  evaluateWeaponCompatibility(nativeSkillTag, equippedWeaponTag) {
    const tier = this.affinityTier(nativeSkillTag, equippedWeaponTag);
    return Object.assign({}, this.AFFINITY[tier] || this.AFFINITY.Native, { tier });
  },

  rollBacklash(penalty, maxPlayerHp) {
    const chance = penalty.backlash_chance || 0;
    if (chance <= 0 || Math.random() > chance) return null;
    return {
      self_damage: Math.max(1, maxPlayerHp * this.BACKLASH_SELF_DAMAGE_PCT),
      corrupted: !!penalty.corrupted_hybrid,
    };
  },

  applyStatusWithCombo(statuses, status, stacks) {
    statuses[status] = (statuses[status] || 0) + (stacks || 1);
    const chained = this.COMBO_CHAIN[status];
    if (chained && statuses[chained]) {
      return { chained_status: chained, bonus_damage_pct: this.COMBO_BONUS_PCT[chained] || 0 };
    }
    return null;
  },

  shouldWarnInCombat(equippedWeaponTag) {
    if (this.turnsSinceLastWarning >= this.WARNING_COOLDOWN_TURNS || this.warnedForeignWeapon !== equippedWeaponTag) {
      this.turnsSinceLastWarning = 0;
      this.warnedForeignWeapon = equippedWeaponTag;
      return true;
    }
    return false;
  },

  advanceCombatTurn() {
    this.turnsSinceLastWarning += 1;
  },

  resetCombatDialogueCooldown() {
    this.turnsSinceLastWarning = this.WARNING_COOLDOWN_TURNS;
    this.warnedForeignWeapon = "";
  },

  weaponDamage(row, stats) {
    return Math.max(0, this.parseFormula(String((row || {}).ScalingFormula || "0"), stats));
  },

  /* Product-sum evaluator for ScalingFormula rows such as:
   * "9 + Scaled(STR) * 0.95", "18 + (1.35 * AGI)", "16 + (1.20 * STR) + (0.60 * RES)".
   * Accepts both STR/AGI/SPI/RES and Might/Agility/Spirit/Resolve stat keys.
   * Unknown words (Damage, HP, Wave, Scaled...) are ignored. */
  parseFormula(formula, stats) {
    const text = String(formula).replace(/Scaled/g, "").replace(/[()]/g, " ");
    const tokenRe = /[0-9]*\.?[0-9]+|[A-Za-z]+|\*|\+/g;
    let total = 0;
    let term = 1;
    let match;
    while ((match = tokenRe.exec(text)) !== null) {
      const token = match[0];
      if (token === "+") { total += term; term = 1; }
      else if (token === "*") { /* keep multiplying into term */ }
      else if (/[0-9]/.test(token[0])) { term *= parseFloat(token); }
      else {
        const key = this.STAT_ALIAS[token];
        if (stats) {
          if (key && stats[key] !== undefined) term *= Number(stats[key]);
          else if (stats[token] !== undefined) term *= Number(stats[token]);
        }
      }
    }
    return total + term;
  },
};

TIDES.State = {
  SAVE_KEY: "tides_save_v1",
  STAT_KEYS: ["Might", "Agility", "Spirit", "Resolve"],
  STAT_POINT_BUDGET: 40,
  BASE_STAT: 10,

  characterName: "Wanderer",
  stats: { Might: 10, Agility: 10, Spirit: 10, Resolve: 10 },
  unspentPoints: 40,
  selectedJobNodes: [],
  isHybridPath: false,

  primaryWeaponId: "W_ID_Keris_WovenFate",
  holsteredWeaponId: "",
  referenceSkillTag: "",

  currentAct: 1,
  currentRoomDepth: 0,

  playerHp: 100,
  maxPlayerHp: 100,
  killsThisRun: 0,
  roomsCleared: 0,

  guideListener: null,

  getStat(stat) { return this.stats[stat]; },

  modifyStat(stat, delta) {
    const next = this.stats[stat] + delta;
    if (delta > 0 && this.unspentPoints < delta) return false;
    if (next < this.BASE_STAT || next > 80) return false;
    this.stats[stat] = next;
    this.unspentPoints -= delta;
    return true;
  },

  effectiveStats() {
    const out = {};
    for (const key of this.STAT_KEYS) out[key] = TIDES.Rules.effectiveStat(this.stats[key], this.isHybridPath);
    return out;
  },

  primaryWeaponRow() { return TIDES.Data.getRow("weapons", this.primaryWeaponId); },
  holsteredWeaponRow() { return TIDES.Data.getRow("weapons", this.holsteredWeaponId); },

  broadcastGuideDialogue(triggerId, staffReaction) {
    if (this.guideListener) this.guideListener(triggerId, staffReaction);
  },

  resetRun() {
    this.currentAct = 1;
    this.currentRoomDepth = 0;
    this.killsThisRun = 0;
    this.roomsCleared = 0;
    this.playerHp = this.maxPlayerHp;
    TIDES.Rules.resetCombatDialogueCooldown();
  },

  save() {
    if (typeof localStorage === "undefined") return false;
    try {
      localStorage.setItem(this.SAVE_KEY, JSON.stringify({
        characterName: this.characterName,
        stats: this.stats,
        unspentPoints: this.unspentPoints,
        selectedJobNodes: this.selectedJobNodes,
        isHybridPath: this.isHybridPath,
        primaryWeaponId: this.primaryWeaponId,
        holsteredWeaponId: this.holsteredWeaponId,
        currentAct: this.currentAct,
        currentRoomDepth: this.currentRoomDepth,
        playerHp: this.playerHp,
        maxPlayerHp: this.maxPlayerHp,
        killsThisRun: this.killsThisRun,
        roomsCleared: this.roomsCleared,
      }));
      return true;
    } catch (err) { return false; }
  },

  load() {
    if (typeof localStorage === "undefined") return false;
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return false;
      this.characterName = String(parsed.characterName || this.characterName);
      for (const key of this.STAT_KEYS) this.stats[key] = Number((parsed.stats || {})[key]) || this.BASE_STAT;
      this.unspentPoints = Number(parsed.unspentPoints) || 0;
      this.selectedJobNodes = Array.isArray(parsed.selectedJobNodes) ? parsed.selectedJobNodes : [];
      this.isHybridPath = !!parsed.isHybridPath;
      this.primaryWeaponId = String(parsed.primaryWeaponId || this.primaryWeaponId);
      this.holsteredWeaponId = String(parsed.holsteredWeaponId || "");
      this.currentAct = Number(parsed.currentAct) || 1;
      this.currentRoomDepth = Number(parsed.currentRoomDepth) || 0;
      this.playerHp = Number(parsed.playerHp) || 100;
      this.maxPlayerHp = Number(parsed.maxPlayerHp) || 100;
      this.killsThisRun = Number(parsed.killsThisRun) || 0;
      this.roomsCleared = Number(parsed.roomsCleared) || 0;
      return true;
    } catch (err) { return false; }
  },

  hasSave() {
    if (typeof localStorage === "undefined") return false;
    try { return !!localStorage.getItem(this.SAVE_KEY); } catch (err) { return false; }
  },

  deleteSave() {
    if (typeof localStorage === "undefined") return;
    try { localStorage.removeItem(this.SAVE_KEY); } catch (err) { /* ignore */ }
  },
};

if (typeof module !== "undefined" && module.exports) module.exports = TIDES;
