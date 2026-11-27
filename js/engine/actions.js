// 墨韵江湖 — 探索、修习、拜师、交易、打工与主线互动引擎

import { LOCATIONS, SECTS } from "../data/world.js";
import { SKILLS } from "../data/skills.js";
import { ITEMS, SHOPS } from "../data/items.js";
import { NPCS } from "../data/npcs.js";
import { BOUNTY_TEMPLATES, RANDOM_EVENTS } from "../data/events.js";
import {
  computeDerived,
  clampVitals,
  addLog,
  advanceTime,
  addItem,
  removeItem,
  checkAchievements,
} from "./state.js";

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function moveToLocation(state, targetId) {
  const cur = LOCATIONS[state.location];
  const target = LOCATIONS[targetId];
  if (!cur || !target || targetId === state.location) {
    return { ok: false, msg: "无法前往该地点。" };
  }

  const adjacentIds = Object.values(cur.exits || {});
  const isPortal = cur.portal && cur.portal.targetNode === targetId;
  const canFastTravel = target.region === cur.region && state.visited[targetId];

  if (!adjacentIds.includes(targetId) && !isPortal && !canFastTravel) {
    return { ok: false, msg: "需先沿连通道路抵达相邻地点后，才可快速往返。" };
  }

  state.location = targetId;
  state.visited[targetId] = true;
  state.stats.moves += 1;
  state.hunger = Math.max(0, state.hunger - (isPortal ? 5 : 2));
  advanceTime(state, 1);

  // 饥饿过低轻微损精
  if (state.hunger === 0 && state.energy > 10) {
    state.energy = Math.max(10, state.energy - 5);
  }

  addLog(state, `你来到「${target.name}」。`, "move");

  // 检查访问类悬赏自动完成提示
  if (state.activeBounty && state.activeBounty.type === "visit" && state.activeBounty.targetLocation === targetId) {
    addLog(state, `【悬赏提示】已抵达目标地点「${target.name}」，请与指定人物交谈完成交付！`, "story");
  }

  // 出镇后若符合条件，推进主线第 3 幕检测
  checkMainQuestProgress(state);
  clampVitals(state);

  // 野外或大江湖移动小概率触发奇遇
  let randomEvent = null;
  const triggerChance = target.region === "jianghu" ? 0.22 : targetId === "bamboo_grove" ? 0.2 : 0.07;
  if (!isPortal && Math.random() < triggerChance) {
    randomEvent = rollRandomEvent(target.region);
  }

  return { ok: true, randomEvent };
}

export function rollRandomEvent(region) {
  const pool = RANDOM_EVENTS.filter((ev) => ev.regions.includes(region));
  if (!pool.length) return null;
  return pick(pool);
}

export function resolveEventChoice(state, ev, choiceIndex) {
  const choice = ev?.choices?.[choiceIndex];
  if (!choice) return { ok: false, msg: "选项无效。" };

  if (choice.cost) {
    if (choice.cost.silver && state.silver < choice.cost.silver) {
      return { ok: false, msg: `银两不足（需要 ${choice.cost.silver} 两）。` };
    }
    if (choice.cost.energy && state.energy < choice.cost.energy) {
      return { ok: false, msg: `精力不足（需要 ${choice.cost.energy} 点）。` };
    }
    if (choice.cost.hp && state.hp <= choice.cost.hp) {
      return { ok: false, msg: "当前气血过低，强行出手恐有性命之忧。" };
    }
    if (choice.cost.mp && state.mp < choice.cost.mp) {
      return { ok: false, msg: `内力不足（需要 ${choice.cost.mp} 点）。` };
    }
    if (choice.cost.silver) state.silver -= choice.cost.silver;
    if (choice.cost.energy) state.energy -= choice.cost.energy;
    if (choice.cost.hp) state.hp -= choice.cost.hp;
    if (choice.cost.mp) state.mp -= choice.cost.mp;
  }

  let eff = choice.effect;
  let resultText = choice.result;
  if (choice.checkStat) {
    const val = state.attrs[choice.checkStat.stat] || 0;
    const literacyBoost = choice.checkStat.stat === "int" ? Math.floor((state.skills.literacy || 0) / 8) : 0;
    if (val + literacyBoost >= choice.checkStat.threshold) {
      eff = choice.successEffect;
      resultText = choice.successResult;
    } else {
      eff = choice.failEffect;
      resultText = choice.failResult;
    }
  }

  if (eff) {
    if (eff.silver) state.silver += eff.silver;
    if (eff.potency) state.potency += eff.potency;
    if (eff.exp) state.exp += eff.exp;
    if (eff.karma) state.karma += eff.karma;
    if (eff.energy) state.energy += eff.energy;
    if (eff.maxHpBonus) state.bonuses.maxHp += eff.maxHpBonus;
    if (eff.maxMpBonus) state.bonuses.maxMp += eff.maxMpBonus;
    if (eff.hpHeal) state.hp += eff.hpHeal;
    if (eff.item) addItem(state, eff.item, eff.itemQty || 1);
  }

  clampVitals(state);
  checkAchievements(state);
  addLog(state, `【江湖奇遇 · ${ev.title}】${resultText}`, "reward");
  return { ok: true, resultText };
}

export function performLocationAction(state, actionId) {
  const loc = LOCATIONS[state.location];
  const d = computeDerived(state);

  if (actionId === "travel_region" && loc.portal) {
    return moveToLocation(state, loc.portal.targetNode);
  }

  if (actionId === "meditate") {
    if (state.hunger < 10) {
      return { ok: false, msg: "腹中饥饿难耐，先吃点干粮或去客栈歇息吧。" };
    }
    const hpRec = Math.round(d.maxHp * 0.36);
    const mpRec = Math.round(d.maxMp * 0.45);
    const enRec = 28;
    state.hp += hpRec;
    state.mp += mpRec;
    state.energy += enRec;
    state.hunger = Math.max(0, state.hunger - 6);
    state.stats.meditates += 1;

    // 每打坐 3 次永久增进一点内力底蕴
    let bonusMsg = "";
    if (state.stats.meditates % 3 === 0) {
      state.bonuses.maxMp += 5;
      bonusMsg = "，丹田真气充盈（最大内力永久 +5）";
    }
    advanceTime(state, 1);
    clampVitals(state);
    const msg = `静坐吐纳一周天，气血、内力与精力大幅恢复${bonusMsg}。`;
    addLog(state, msg, "heal");
    return { ok: true, msg };
  }

  if (actionId === "inn_rest") {
    if (state.silver < 15) return { ok: false, msg: "银两不足（投宿需 15 两）。" };
    state.silver -= 15;
    state.hp = d.maxHp;
    state.mp = d.maxMp;
    state.energy = 100;
    state.hunger = 100;
    advanceTime(state, 4);
    clampVitals(state);
    const msg = "你在悦来客栈饱餐一顿、安眠一夜，精神焕发、全状态恢复！";
    addLog(state, msg, "heal");
    return { ok: true, msg };
  }

  if (actionId === "heal_clinic") {
    if (state.silver < 10) return { ok: false, msg: "银两不足（诊金需 10 两）。" };
    state.silver -= 10;
    state.hp = d.maxHp;
    state.mp = Math.max(state.mp, Math.round(d.maxMp * 0.8));
    clampVitals(state);
    const msg = "平大夫替你施针敷药，周身伤势尽愈！";
    addLog(state, msg, "heal");
    return { ok: true, msg };
  }

  if (actionId === "rumor") {
    const rumors = [
      "茶客低声道：听说西郊竹林的独孤醉翁嗜酒如命，若带一坛客栈卖的「十年女儿红」去敬他，便能换得失传剑谱！",
      "镖师感慨：华岳论剑台藏龙卧虎，连扫地老僧都是绝顶高手，胜他一次可获《易筋真经》！",
      "行商议论：五大门派中，逍遥谷北冥神功回蓝回血两不误，唐门暴雨梨花针叠毒爆发惊人。",
      "老者叹息：黑风崖的玄冥殿主夜无痕武功盖世，出手前若见其黑气蓄力，切记先「运功架招」化解杀招！",
      "学堂书生道：多读些书（提升「读书识字」），可提高武学修炼上限，少走弯路。",
    ];
    const text = pick(rumors);
    addLog(state, `【江湖传闻】${text}`, "story");
    return { ok: true, msg: text };
  }

  if (actionId === "train_dummy") {
    if (state.energy < 16 || state.hunger < 12) {
      return { ok: false, msg: "精力或饱食度不足，先调息或吃点食物吧。" };
    }
    state.energy -= 16;
    state.hunger -= 10;
    const pot = Math.round(22 + state.attrs.int * 0.8 + (state.skills.literacy || 0) * 0.25);
    const exp = 16;
    state.potency += pot;
    state.exp += exp;
    advanceTime(state, 1);
    clampVitals(state);
    const msg = `你在振威武馆演武场苦练木人桩，汗透重衫：潜能 +${pot}，实战经验 +${exp}。`;
    addLog(state, msg, "reward");
    return { ok: true, msg };
  }

  // 各类打工
  const workMap = {
    work_chop: { name: "林间砍柴", silver: 18, pot: 20, en: 16, hu: 12 },
    work_forge: { name: "拉风箱打铁", silver: 24, pot: 18, en: 18, hu: 14 },
    work_waiter: { name: "客栈跑堂", silver: 20, pot: 14, en: 14, hu: 8 },
    work_herbs: { name: "药堂捣药", silver: 22, pot: 20, en: 15, hu: 10 },
    work_copy: { name: "学堂抄经", silver: 20, pot: 26, en: 14, hu: 10, literacyTick: true },
    work_ledger: { name: "钱庄核账", silver: 26, pot: 12, en: 15, hu: 10 },
    work_patrol: { name: "巡街协防", silver: 24, pot: 22, en: 16, hu: 12, karma: 2 },
  };
  if (workMap[actionId]) {
    const w = workMap[actionId];
    if (state.energy < w.en || state.hunger < w.hu) {
      return { ok: false, msg: "精力或饱食不足，先去客栈歇息或吃些干粮吧。" };
    }
    state.energy -= w.en;
    state.hunger -= w.hu;
    const bonusSilver = Math.round(w.silver + (state.skills.literacy || 0) * 0.12);
    const bonusPot = Math.round(w.pot + state.attrs.int * 0.35);
    state.silver += bonusSilver;
    state.potency += bonusPot;
    if (w.karma) state.karma += w.karma;
    state.stats.works += 1;
    let extra = "";
    if (w.literacyTick && (state.skills.literacy || 0) < 40) {
      state.skills.literacy = (state.skills.literacy || 0) + 1;
      extra = "，「读书识字」+1";
    }
    advanceTime(state, 1);
    clampVitals(state);
    checkAchievements(state);
    const msg = `完成「${w.name}」：银两 +${bonusSilver}，潜能 +${bonusPot}${extra}。`;
    addLog(state, msg, "reward");
    return { ok: true, msg };
  }

  // 门派日常
  if (actionId === "sect_duty") {
    if (state.sect !== loc.sectId) {
      return { ok: false, msg: `你并非「${SECTS[loc.sectId]?.name}」门下弟子，无法参与本派试炼。` };
    }
    if (state.energy < 20 || state.hunger < 12) {
      return { ok: false, msg: "精力或饱食不足，先打坐或吃些东西吧。" };
    }
    state.energy -= 20;
    state.hunger -= 12;
    const pot = Math.round(48 + state.attrs.int * 1.1 + state.sectContrib * 0.15);
    const silver = 28;
    state.potency += pot;
    state.silver += silver;
    state.sectContrib += 10;
    advanceTime(state, 1);
    clampVitals(state);
    const msg = `完成本门磨砺：潜能 +${pot}，银两 +${silver}，门派贡献 +10。`;
    addLog(state, msg, "reward");
    return { ok: true, msg };
  }

  // 野外探幽
  if (actionId === "explore_area") {
    if (state.energy < 14) return { ok: false, msg: "精力不足，先调息片刻吧。" };
    state.energy -= 14;
    state.hunger = Math.max(0, state.hunger - 6);
    advanceTime(state, 1);
    clampVitals(state);
    const ev = rollRandomEvent(loc.region);
    if (ev) {
      return { ok: true, randomEvent: ev };
    }
    const silver = 16;
    const pot = 28;
    state.silver += silver;
    state.potency += pot;
    const msg = `你在四周细细搜寻，拾得零散银两 +${silver}，略有心得（潜能 +${pot}）。`;
    addLog(state, msg, "info");
    return { ok: true, msg };
  }

  return { ok: false, msg: "未知操作。" };
}

export function talkToNpc(state, npcId) {
  const npc = NPCS[npcId];
  if (!npc) return { ok: false, msg: "查无此人。" };

  // 检查访问类悬赏交付
  if (
    state.activeBounty &&
    state.activeBounty.type === "visit" &&
    state.activeBounty.targetNpc === npcId
  ) {
    const b = state.activeBounty;
    state.silver += b.rewardSilver;
    state.potency += b.rewardPotency;
    state.karma += b.rewardKarma;
    state.bountyDoneCount += 1;
    state.activeBounty = null;
    checkAchievements(state);
    const msg = `你将委托物件交予「${npc.name}」，顺利完成悬赏【${b.name}】！获银两 +${b.rewardSilver}，潜能 +${b.rewardPotency}，正气 +${b.rewardKarma}。`;
    addLog(state, msg, "reward");
    return { ok: true, msg };
  }

  // 主线 0 -> 1：找回春药堂平大夫对话
  if (npcId === "doctor_ping" && state.mainStep === 0) {
    state.flags.talked_doctor_theft = true;
    state.mainStep = 1;
    state.potency += 30;
    const msg =
      "平大夫神色凝重：「三日前蒙面黑衣人盗走了《玄阴百草录》残页，往西郊竹林逃窜！若少侠有暇，可否替老夫去西郊竹林探查一二？」（主线推进至第二幕，潜能 +30）";
    addLog(state, msg, "story");
    return { ok: true, msg };
  }

  // 主线 2：把玄冥密信回报沈镇长
  if (npcId === "mayor" && state.mainStep === 2 && !state.flags.reported_letter && state.inventory.secret_letter) {
    state.flags.reported_letter = true;
    state.silver += 80;
    state.potency += 90;
    const msg =
      "沈镇长拆阅【玄冥密信】后大惊失色：「竟是黑风崖玄冥殿所为！单凭平安镇衙役难以抗衡。请少侠速出平安南门，赴九州五大门派拜师深造（或凭散人武艺达「江湖好手」），日后共抗玄冥！」（银两 +80，潜能 +90）";
    addLog(state, msg, "story");
    checkMainQuestProgress(state);
    checkAchievements(state);
    return { ok: true, msg };
  }

  // 老乞丐给银打听秘闻
  if (npcId === "beggar_old" && state.silver >= 15 && !state.flags.beggar_tip) {
    // 正常对话先给 greeting/talks，由额外动作支持施舍
  }

  const lines = npc.talks && npc.talks.length ? [npc.greeting, ...npc.talks] : [npc.greeting];
  const line = pick(lines);
  addLog(state, `${npc.name}道：「${line}」`, "story");
  return { ok: true, msg: `${npc.name}：「${line}」` };
}

export function giveHermitWine(state) {
  if (state.flags.hermit_gifted) {
    return { ok: false, msg: "独孤醉翁已将《独孤残剑谱》传授于你，正闭目品酒呢。" };
  }
  if (!removeItem(state, "daughter_wine", 1)) {
    return { ok: false, msg: "行囊里没有「十年女儿红」（可在平安镇悦来客栈购买）。" };
  }
  state.flags.hermit_gifted = true;
  addItem(state, "manual_dugu", 1);
  checkAchievements(state);
  const msg = "独孤醉翁仰头畅饮半坛十年女儿红，哈哈大笑，反手抛给你一卷泛黄【《独孤残剑谱》】！快去行囊研读吧！";
  addLog(state, msg, "reward");
  return { ok: true, msg };
}

export function joinSect(state, sectId) {
  if (!SECTS[sectId] || sectId === "none") return { ok: false, msg: "门派无效。" };
  if (state.sect === sectId) return { ok: false, msg: `你已是${SECTS[sectId].name}弟子。` };
  if (state.sect !== "none") {
    return { ok: false, msg: `你已拜入「${SECTS[state.sect].name}」，江湖重信义，不可轻易叛师另投。` };
  }
  state.sect = sectId;
  state.sectContrib = 20;
  // 拜师即赠入门武学 1 级并自动装配方便上手
  const starterMap = {
    qingcheng: ["songfeng_sword", "taixu_neigong", "qingyun_step"],
    songshan: ["luohan_fist", "jingang_neigong", "yizhi_step"],
    xiaoyao: ["zhemei_hand", "beiming_neigong", "lingbo_step"],
    tangmen: ["baoyu_needle", "biling_neigong", "zhuihun_step"],
    xuedao: ["xuedao_blade", "shixue_neigong", "feisha_step"],
  };
  const starters = starterMap[sectId] || [];
  starters.forEach((sid) => {
    if (!state.skills[sid]) state.skills[sid] = 1;
  });
  if (starters[0]) state.equippedSkills.attack = starters[0];
  if (starters[1]) state.equippedSkills.neigong = starters[1];
  if (starters[2]) state.equippedSkills.qinggong = starters[2];

  if (sectId === "xuedao") state.karma -= 15;
  else if (sectId === "qingcheng" || sectId === "songshan") state.karma += 10;

  checkMainQuestProgress(state);
  clampVitals(state);
  checkAchievements(state);
  const msg = `你行拜师大礼，正式加入【${SECTS[sectId].name}】！师父赐下入门三艺，并已为你装备生效。`;
  addLog(state, msg, "reward");
  return { ok: true, msg };
}

export function getSkillLearnCap(state, skillId, teacherNpc = null) {
  const skill = SKILLS[skillId];
  const d = computeDerived(state);
  if (!skill) return 0;

  let cap = Math.min(skill.maxLevel || 120, teacherNpc ? teacherNpc.teachCap || 120 : skill.maxLevel || 120);
  if (skill.type === "literacy") {
    return cap;
  }
  // 高阶外功受对应基础武学限制
  if (skill.baseSkill) {
    const baseLv = state.skills[skill.baseSkill] || 0;
    cap = Math.min(cap, Math.max(15, baseLv + 15));
  }
  // 读书识字影响整体上限
  cap = Math.min(cap, d.skillCapBase);
  return cap;
}

export function getUpgradeCost(state, skillId, teacherNpc = null) {
  const skill = SKILLS[skillId];
  const curLv = state.skills[skillId] || 0;
  const intFactor = Math.max(0.72, 1.12 - state.attrs.int * 0.015);
  const potency = Math.max(6, Math.round((skill.potencyCost + curLv * 1.15) * intFactor));
  const silver = teacherNpc ? Math.round((teacherNpc.teachSilverPerLv || 4) + curLv * 0.35) : 0;
  return { potency, silver };
}

export function learnSkillFromNpc(state, npcId, skillId, times = 1) {
  const npc = NPCS[npcId];
  const skill = SKILLS[skillId];
  if (!npc || !skill) return { ok: false, msg: "无法请教该武学。" };
  if (npc.role === "master" && state.sect !== npc.sectId) {
    return { ok: false, msg: `需先拜入「${SECTS[npc.sectId]?.name}」门下，掌门才会传授本派武学。` };
  }

  let upgraded = 0;
  let totalPot = 0;
  let totalSilver = 0;
  let lastErr = "";

  for (let i = 0; i < times; i++) {
    const curLv = state.skills[skillId] || 0;
    const cap = getSkillLearnCap(state, skillId, npc);
    if (curLv >= cap) {
      lastErr =
        skill.baseSkill && cap === (state.skills[skill.baseSkill] || 0) + 15
          ? `「${skill.name}」受限于「${SKILLS[skill.baseSkill].name}」等级，请先提升对应基础武学！`
          : `「${skill.name}」已达当前领悟上限（${cap} 级），多提升「读书识字」可突破上限！`;
      break;
    }
    const cost = getUpgradeCost(state, skillId, npc);
    if (state.potency < cost.potency) {
      lastErr = `潜能不足（需 ${cost.potency} 点潜能）。可通过切磋、打工、悬赏或练桩获取。`;
      break;
    }
    if (state.silver < cost.silver) {
      lastErr = `银两不足（需 ${cost.silver} 两束脩）。`;
      break;
    }
    state.potency -= cost.potency;
    state.silver -= cost.silver;
    state.skills[skillId] = curLv + 1;
    upgraded += 1;
    totalPot += cost.potency;
    totalSilver += cost.silver;
  }

  if (upgraded === 0) return { ok: false, msg: lastErr || "目前无法继续请教。" };

  advanceTime(state, 1);
  checkMainQuestProgress(state);
  clampVitals(state);
  checkAchievements(state);

  const msg = `向「${npc.name}」请教【${skill.name}】连进 ${upgraded} 级（现 ${state.skills[skillId]} 级），消耗潜能 ${totalPot}${
    totalSilver ? `、银两 ${totalSilver}` : ""
  }。`;
  addLog(state, msg, "reward");
  return { ok: true, msg };
}

export function selfPracticeSkill(state, skillId) {
  const skill = SKILLS[skillId];
  const curLv = state.skills[skillId] || 0;
  if (!skill || curLv <= 0) return { ok: false, msg: "尚未习得该武学。" };
  if (skill.type === "literacy") return { ok: false, msg: "读书识字需前往青云学堂向顾先生请教。" };

  const cap = getSkillLearnCap(state, skillId, null);
  if (curLv >= cap) {
    return {
      ok: false,
      msg:
        skill.baseSkill && cap === (state.skills[skill.baseSkill] || 0) + 15
          ? `受限于「${SKILLS[skill.baseSkill].name}」，请先提升对应基础武学。`
          : `已达当前领悟上限（${cap} 级），提升「读书识字」可继续突破。`,
    };
  }
  if (state.energy < 10) return { ok: false, msg: "精力不足，先调息片刻吧。" };

  const cost = getUpgradeCost(state, skillId, null);
  const selfPot = Math.round(cost.potency * 1.15);
  if (state.potency < selfPot) {
    return { ok: false, msg: `闭关自修需 ${selfPot} 点潜能（找师父请教更省潜能）。` };
  }

  state.potency -= selfPot;
  state.energy -= 10;
  state.skills[skillId] = curLv + 1;
  advanceTime(state, 1);
  checkMainQuestProgress(state);
  clampVitals(state);
  checkAchievements(state);

  const msg = `闭关演练【${skill.name}】有所精进，升至 ${state.skills[skillId]} 级（消耗潜能 ${selfPot}）。`;
  addLog(state, msg, "reward");
  return { ok: true, msg };
}

export function equipSkill(state, skillId) {
  const skill = SKILLS[skillId];
  if (!skill || !(state.skills[skillId] > 0)) return { ok: false, msg: "尚未习得该武学。" };
  if (skill.type === "attack" || skill.type === "basic") {
    state.equippedSkills.attack = skillId;
  } else if (skill.type === "neigong") {
    state.equippedSkills.neigong = skillId;
  } else if (skill.type === "qinggong") {
    state.equippedSkills.qinggong = skillId;
  } else {
    return { ok: false, msg: "该技能为被动学识，无需装配。" };
  }
  clampVitals(state);
  addLog(state, `已将【${skill.name}】设为当前运使武学。`, "info");
  return { ok: true };
}

export function buyItem(state, shopId, itemId) {
  const list = SHOPS[shopId] || [];
  const item = ITEMS[itemId];
  if (!item || !list.includes(itemId)) return { ok: false, msg: "此店不售该物。" };
  if (state.silver < item.price) return { ok: false, msg: `银两不足（需 ${item.price} 两）。` };

  state.silver -= item.price;
  addItem(state, itemId, 1);
  checkAchievements(state);
  const msg = `花费 ${item.price} 两银子购入【${item.name}】。`;
  addLog(state, msg, "info");
  return { ok: true, msg };
}

export function sellItem(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || item.type === "quest" || item.price <= 0) {
    return { ok: false, msg: "此物不可变卖。" };
  }
  if (!removeItem(state, itemId, 1)) return { ok: false, msg: "行囊中没有该物品。" };
  const refund = Math.max(1, Math.floor(item.price * 0.55));
  state.silver += refund;
  checkAchievements(state);
  const msg = `典当【${item.name}】，换得银两 ${refund} 两。`;
  addLog(state, msg, "info");
  return { ok: true, msg };
}

export function useOrEquipItem(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || !(state.inventory[itemId] > 0)) return { ok: false, msg: "行囊中没有该物品。" };

  if (item.type === "weapon" || item.type === "armor" || item.type === "accessory") {
    const slot = item.type;
    const prev = state.equipment[slot];
    removeItem(state, itemId, 1);
    if (prev) addItem(state, prev, 1);
    state.equipment[slot] = itemId;
    clampVitals(state);
    const msg = `已装备【${item.name}】。`;
    addLog(state, msg, "info");
    return { ok: true, msg };
  }

  if (item.type === "manual") {
    const sk = SKILLS[item.teaches];
    if (!sk) return { ok: false, msg: "秘籍残缺无法研读。" };
    if (state.skills[item.teaches] > 0) {
      return { ok: false, msg: `你已领悟【${sk.name}】，无需重复研读。` };
    }
    removeItem(state, itemId, 1);
    state.skills[item.teaches] = 10;
    if (sk.type === "attack") state.equippedSkills.attack = item.teaches;
    if (sk.type === "neigong") state.equippedSkills.neigong = item.teaches;
    clampVitals(state);
    checkAchievements(state);
    const msg = `你细心参悟${item.name}，顿开茅塞，习得绝世武学【${sk.name}】（初始 10 级并已装备）！`;
    addLog(state, msg, "reward");
    return { ok: true, msg };
  }

  if (item.type === "consumable") {
    removeItem(state, itemId, 1);
    if (item.hp) state.hp += item.hp;
    if (item.mp) state.mp += item.mp;
    if (item.energy) state.energy += item.energy;
    if (item.hunger) state.hunger += item.hunger;
    clampVitals(state);
    const msg = `服用了【${item.name}】，状态有所恢复。`;
    addLog(state, msg, "heal");
    return { ok: true, msg };
  }

  return { ok: false, msg: "此物为重要信物，请妥善保管。" };
}

export function unequipSlot(state, slot) {
  const prev = state.equipment[slot];
  if (!prev) return { ok: false, msg: "该槽位未装备物品。" };
  state.equipment[slot] = null;
  addItem(state, prev, 1);
  clampVitals(state);
  addLog(state, `卸下【${ITEMS[prev]?.name || prev}】放回行囊。`, "info");
  return { ok: true };
}

export function acceptBounty(state, templateId) {
  if (state.activeBounty) {
    return { ok: false, msg: `当前已有进行中的悬赏「${state.activeBounty.name}」，请先完成或放弃。` };
  }
  const tpl = BOUNTY_TEMPLATES.find((b) => b.id === templateId);
  if (!tpl) return { ok: false, msg: "悬赏不存在。" };
  state.activeBounty = { ...tpl, progress: 0 };
  const msg = `你揭下悬赏榜【${tpl.name}】：${tpl.desc}`;
  addLog(state, msg, "story");
  return { ok: true, msg };
}

export function claimKillBounty(state) {
  const b = state.activeBounty;
  if (!b || b.type !== "kill" || (b.progress || 0) < b.needCount) {
    return { ok: false, msg: "尚未达成悬赏击杀目标。" };
  }
  state.silver += b.rewardSilver;
  state.potency += b.rewardPotency;
  state.karma += b.rewardKarma;
  state.bountyDoneCount += 1;
  state.activeBounty = null;
  checkAchievements(state);
  const msg = `向镇公所交付悬赏【${b.name}】！获银两 +${b.rewardSilver}，潜能 +${b.rewardPotency}，正气 +${b.rewardKarma}。`;
  addLog(state, msg, "reward");
  return { ok: true, msg };
}

export function abandonBounty(state) {
  if (!state.activeBounty) return { ok: false, msg: "当前无进行中的悬赏。" };
  const name = state.activeBounty.name;
  state.activeBounty = null;
  addLog(state, `你放弃了悬赏【${name}】。`, "info");
  return { ok: true };
}

export function checkMainQuestProgress(state) {
  const d = computeDerived(state);
  if (state.mainStep === 2 && state.flags.reported_letter) {
    if (state.sect !== "none" || d.power >= 1050) {
      state.mainStep = 3;
      addLog(
        state,
        "【主线推进 · 第四幕】你已立足九州江湖！请前往「华岳论剑台」通关至少第 2 重试炼，扬名立万！",
        "story"
      );
    }
  }
}

export function getEndingInfo(state) {
  if (state.karma >= 40) {
    return {
      title: "一代大侠 · 九州共仰",
      subtitle: "正气浩然，名垂青史",
      desc: `你以绝世武功击溃黑风崖玄冥殿主夜无痕，护住平安镇与九州苍生。群雄推举你为武林盟主，你的侠名随墨韵传遍大江南北。`,
    };
  }
  if (state.sect === "xuedao" || state.karma <= -20) {
    return {
      title: "乱世枭雄 · 血刃称尊",
      subtitle: "快意恩仇，唯我独尊",
      desc: `夜无痕败亡于你的绝世锋芒之下。你不屑正道繁文缛节，独霸黑风绝顶，从此江湖风起云涌皆看你一念之间。`,
    };
  }
  return {
    title: "逍遥隐侠 · 拂衣而去",
    subtitle: "事了拂衣去，深藏身与名",
    desc: `平息玄冥暗潮后，你婉拒武林盟主之位，携壶清酒重返江南山水。世间只流传着「${state.name}」一剑定风波的传奇。`,
  };
}
