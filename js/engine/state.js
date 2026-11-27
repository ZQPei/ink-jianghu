// 墨韵江湖 — 状态管理、属性演算与本地多槽存档系统

import { SKILLS, REALMS } from "../data/skills.js";
import { ITEMS } from "../data/items.js";
import { SECTS, LOCATIONS } from "../data/world.js";
import { ACHIEVEMENTS } from "../data/events.js";

export const SAVE_VERSION = 1;
export const AUTO_SAVE_KEY = "ink_jianghu_autosave_v1";
export const BACKUP_SAVE_KEY = "ink_jianghu_pre_load_backup_v1";
export const SLOT_PREFIX = "ink_jianghu_slot_v1_";
export const SLOT_COUNT = 5;

export function createInitialState({ name, origin, attrs }) {
  const cleanName = (name || "无名少侠").trim().slice(0, 12) || "无名少侠";
  const baseSkills = {
    literacy: 5,
    basic_unarmed: 8,
    basic_sword: 6,
    basic_blade: 5,
    basic_hidden: 5,
    basic_neigong: 6,
    basic_qinggong: 6,
  };
  if (origin?.bonusSkill) {
    for (const [k, v] of Object.entries(origin.bonusSkill)) {
      baseSkills[k] = (baseSkills[k] || 0) + v;
    }
  }

  const inventory = {
    mantou: 3,
    jinchuang: 2,
  };
  if (origin?.bonusItems) {
    for (const [k, v] of Object.entries(origin.bonusItems)) {
      inventory[k] = (inventory[k] || 0) + v;
    }
  }

  const state = {
    version: SAVE_VERSION,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    name: cleanName,
    originId: origin?.id || "scholar",
    originName: origin?.name || "书香门第",
    sect: "none",
    sectContrib: 0,
    age: 16,
    days: 1,
    ticks: 0,
    karma: 0,
    silver: origin?.silver ?? 50,
    potency: 60,
    exp: 0,
    attrs: {
      str: attrs?.str ?? 17,
      agi: attrs?.agi ?? 17,
      con: attrs?.con ?? 18,
      int: attrs?.int ?? 18,
    },
    bonuses: {
      maxHp: 0,
      maxMp: 0,
    },
    skills: baseSkills,
    equippedSkills: {
      attack: "basic_unarmed",
      neigong: "basic_neigong",
      qinggong: "basic_qinggong",
    },
    equipment: {
      weapon: null,
      armor: "cloth_robe",
      accessory: null,
    },
    inventory,
    location: "square",
    visited: { square: true },
    mainStep: 0,
    activeBounty: null,
    bountyDoneCount: 0,
    arenaTier: 0,
    flags: {
      talked_doctor_theft: false,
      reported_letter: false,
      hermit_gifted: false,
      monk_rewarded: false,
      boss_defeated: false,
      ending_seen: false,
    },
    achievements: {},
    stats: {
      wins: 0,
      losses: 0,
      moves: 0,
      works: 0,
      meditates: 0,
    },
    hp: 160,
    mp: 80,
    energy: 100,
    hunger: 100,
    logs: [
      {
        id: 1,
        kind: "story",
        time: "第1日",
        text: `初春微雨，十六岁的「${cleanName}」怀揣几块碎银踏入平安镇中心广场。江湖路远，不妨先去回春药堂、青云学堂与振威武馆走走看看。`,
      },
    ],
    nextLogId: 2,
  };

  const derived = computeDerived(state);
  state.hp = derived.maxHp;
  state.mp = derived.maxMp;
  return state;
}

export function getEquippedWeaponType(state) {
  const weaponId = state.equipment.weapon;
  if (!weaponId || !ITEMS[weaponId]) return "unarmed";
  return ITEMS[weaponId].weaponType || "unarmed";
}

export function computeDerived(state) {
  const { str, agi, con, int } = state.attrs;
  const eqWeapon = state.equipment.weapon ? ITEMS[state.equipment.weapon] : null;
  const eqArmor = state.equipment.armor ? ITEMS[state.equipment.armor] : null;
  const eqAcc = state.equipment.accessory ? ITEMS[state.equipment.accessory] : null;

  const atkSkillId = state.equippedSkills.attack || "basic_unarmed";
  const neiSkillId = state.equippedSkills.neigong || "basic_neigong";
  const qingSkillId = state.equippedSkills.qinggong || "basic_qinggong";

  const atkSkill = SKILLS[atkSkillId] || SKILLS.basic_unarmed;
  const neiSkill = SKILLS[neiSkillId] || SKILLS.basic_neigong;
  const qingSkill = SKILLS[qingSkillId] || SKILLS.basic_qinggong;

  const atkSkillLv = state.skills[atkSkillId] || 1;
  const baseCatLv = atkSkill.baseSkill ? state.skills[atkSkill.baseSkill] || 0 : atkSkillLv;
  const neiLv = state.skills[neiSkillId] || 1;
  const basicNeiLv = state.skills.basic_neigong || 0;
  const qingLv = state.skills[qingSkillId] || 1;
  const basicQingLv = state.skills.basic_qinggong || 0;
  const literacyLv = state.skills.literacy || 0;

  const weaponType = getEquippedWeaponType(state);
  const reqType = atkSkill.weaponReq || atkSkill.category || "unarmed";
  const weaponMatched = reqType === "unarmed" ? weaponType === "unarmed" : weaponType === reqType;
  const matchFactor = weaponMatched ? 1.0 : 0.72;

  const maxHp = Math.round(
    90 +
      con * 7.5 +
      neiLv * (neiSkill.hpPerLv || 8) +
      basicNeiLv * 2.2 +
      (eqWeapon?.hp || 0) +
      (eqArmor?.hp || 0) +
      (eqAcc?.hp || 0) +
      (state.bonuses?.maxHp || 0)
  );

  const maxMp = Math.round(
    45 +
      con * 2.5 +
      int * 2.5 +
      neiLv * (neiSkill.mpPerLv || 7) +
      basicNeiLv * 2.0 +
      (eqWeapon?.mp || 0) +
      (eqArmor?.mp || 0) +
      (eqAcc?.mp || 0) +
      (state.bonuses?.maxMp || 0)
  );

  const atkScale = atkSkill.atkScale || 1.05;
  let atk =
    8 +
    str * 1.45 +
    atkSkillLv * atkScale * 1.15 * matchFactor +
    baseCatLv * 0.42 +
    neiLv * (neiSkill.atkPerLv || 0.5) +
    (eqWeapon?.atk || 0) +
    (eqAcc?.atk || 0);

  if (neiSkillId === "taixu_neigong" && reqType === "sword") {
    atk *= 1.1;
  }
  atk = Math.round(atk);

  const def = Math.round(
    6 +
      con * 0.95 +
      neiLv * (neiSkill.defPerLv || 0.6) +
      basicNeiLv * 0.25 +
      (eqWeapon?.def || 0) +
      (eqArmor?.def || 0) +
      (eqAcc?.def || 0)
  );

  const speed = Math.round(
    10 +
      agi * 1.15 +
      qingLv * (qingSkill.speedPerLv || 0.6) +
      basicQingLv * 0.22 +
      (eqWeapon?.speed || 0) +
      (eqAcc?.speed || 0)
  );

  const dodge = Math.min(
    55,
    Math.round(
      4 +
        agi * 0.35 +
        qingLv * (qingSkill.dodgePerLv || 0.35) +
        basicQingLv * 0.1 +
        (eqArmor?.dodge || 0)
    )
  );

  let crit =
    6 +
    agi * 0.22 +
    int * 0.18 +
    (atkSkill.critBonus || 0) +
    (eqWeapon?.crit || 0) +
    (eqAcc?.crit || 0);
  if (neiSkillId === "biling_neigong") crit += 10;
  crit = Math.min(68, Math.round(crit));

  // 综合江湖战力估算
  const power = Math.round(
    maxHp * 0.26 +
      maxMp * 0.15 +
      atk * 4.2 +
      def * 3.1 +
      speed * 1.6 +
      dodge * 3.0 +
      crit * 2.5 +
      literacyLv * 1.2
  );

  let realm = REALMS[0].name;
  for (const r of REALMS) {
    if (power >= r.minPower) realm = r.name;
  }

  let karmaLabel = "亦正亦邪";
  if (state.karma >= 80) karmaLabel = "侠之大者";
  else if (state.karma >= 30) karmaLabel = "行侠仗义";
  else if (state.karma >= 10) karmaLabel = "清名初显";
  else if (state.karma <= -60) karmaLabel = "魔威赫赫";
  else if (state.karma <= -20) karmaLabel = "桀骜不羁";

  // 读书识字和基础武学决定可修炼上限
  const skillCapBase = 30 + Math.floor(literacyLv * 1.15) + Math.floor(int * 0.6);

  return {
    maxHp,
    maxMp,
    atk,
    def,
    speed,
    dodge,
    crit,
    power,
    realm,
    karmaLabel,
    weaponMatched,
    reqType,
    skillCapBase,
    atkSkill,
    neiSkill,
    qingSkill,
    sectInfo: SECTS[state.sect] || SECTS.none,
    locationInfo: LOCATIONS[state.location] || LOCATIONS.square,
  };
}

export function clampVitals(state) {
  const d = computeDerived(state);
  state.hp = Math.max(0, Math.min(d.maxHp, Math.round(state.hp)));
  state.mp = Math.max(0, Math.min(d.maxMp, Math.round(state.mp)));
  state.energy = Math.max(0, Math.min(100, Math.round(state.energy)));
  state.hunger = Math.max(0, Math.min(100, Math.round(state.hunger)));
  return d;
}

export function addLog(state, text, kind = "info") {
  state.logs.unshift({
    id: state.nextLogId++,
    kind,
    time: `第${state.days}日`,
    text,
  });
  if (state.logs.length > 90) {
    state.logs.length = 90;
  }
}

export function advanceTime(state, ticks = 1) {
  state.ticks += ticks;
  while (state.ticks >= 8) {
    state.ticks -= 8;
    state.days += 1;
    // 每 60 天长一岁
    const nextAge = 16 + Math.floor((state.days - 1) / 60);
    if (nextAge > state.age) {
      state.age = nextAge;
      addLog(state, `光阴荏苒，你在江湖又历一载春秋，如今已 ${state.age} 岁。`, "story");
    }
  }
  state.updatedAt = Date.now();
}

export function checkAchievements(state) {
  const newlyUnlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (!state.achievements[ach.id] && ach.check(state)) {
      state.achievements[ach.id] = Date.now();
      newlyUnlocked.push(ach);
      addLog(state, `【成就达成】「${ach.name}」— ${ach.desc}`, "reward");
    }
  }
  return newlyUnlocked;
}

export function addItem(state, itemId, qty = 1) {
  if (!ITEMS[itemId] || qty <= 0) return;
  state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
}

export function removeItem(state, itemId, qty = 1) {
  const cur = state.inventory[itemId] || 0;
  if (cur < qty) return false;
  if (cur === qty) delete state.inventory[itemId];
  else state.inventory[itemId] = cur - qty;
  return true;
}

// ======================== 本地存储与导出导入 ========================

function makeMeta(state) {
  const d = computeDerived(state);
  return {
    name: state.name,
    sectName: d.sectInfo.name,
    realm: d.realm,
    power: d.power,
    locationName: d.locationInfo.name,
    days: state.days,
    silver: state.silver,
    savedAt: Date.now(),
  };
}

function safeParse(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (!parsed.state || !parsed.state.name || !parsed.state.attrs || !parsed.state.skills) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuto(state) {
  try {
    const payload = { version: SAVE_VERSION, meta: makeMeta(state), state };
    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadAuto() {
  try {
    const parsed = safeParse(localStorage.getItem(AUTO_SAVE_KEY));
    return parsed ? parsed.state : null;
  } catch {
    return null;
  }
}

export function savePreLoadBackup(state) {
  if (!state) return false;
  try {
    const payload = { version: SAVE_VERSION, meta: makeMeta(state), state };
    localStorage.setItem(BACKUP_SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function getPreLoadBackup() {
  try {
    return safeParse(localStorage.getItem(BACKUP_SAVE_KEY));
  } catch {
    return null;
  }
}

export function saveToSlot(slotIndex, state) {
  if (slotIndex < 1 || slotIndex > SLOT_COUNT) return false;
  try {
    const payload = { version: SAVE_VERSION, meta: makeMeta(state), state };
    localStorage.setItem(`${SLOT_PREFIX}${slotIndex}`, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function listSlots() {
  const slots = [];
  for (let i = 1; i <= SLOT_COUNT; i++) {
    let parsed = null;
    try {
      parsed = safeParse(localStorage.getItem(`${SLOT_PREFIX}${i}`));
    } catch {
      parsed = null;
    }
    slots.push({
      slot: i,
      meta: parsed ? parsed.meta : null,
      state: parsed ? parsed.state : null,
    });
  }
  return slots;
}

export function deleteSlot(slotIndex) {
  try {
    localStorage.removeItem(`${SLOT_PREFIX}${slotIndex}`);
    return true;
  } catch {
    return false;
  }
}

export function exportSaveCode(state) {
  const payload = { version: SAVE_VERSION, meta: makeMeta(state), state };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return "MYJH1:" + btoa(binary);
}

export function importSaveCode(code) {
  if (typeof code !== "string") return { ok: false, error: "存档内容无效。" };
  const trimmed = code.trim();
  try {
    let jsonStr = trimmed;
    if (trimmed.startsWith("MYJH1:")) {
      const b64 = trimmed.slice(6);
      const binary = atob(b64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      jsonStr = new TextDecoder().decode(bytes);
    }
    const parsed = safeParse(jsonStr);
    if (!parsed) return { ok: false, error: "存档格式校验失败，请确认粘贴完整。" };
    if (!LOCATIONS[parsed.state.location]) parsed.state.location = "square";
    clampVitals(parsed.state);
    return { ok: true, state: parsed.state };
  } catch {
    return { ok: false, error: "无法解析该存档码，请检查是否缺少字符。" };
  }
}
