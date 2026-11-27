// 墨韵江湖 — 回合制武侠战斗引擎

import { ITEMS } from "../data/items.js";
import { NPCS, ARENA_TIERS } from "../data/npcs.js";
import { computeDerived, clampVitals, addLog, addItem, removeItem, checkAchievements, advanceTime } from "./state.js";

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createCombatSession(state, { npcId = null, arenaTierObj = null }) {
  const d = computeDerived(state);
  let enemySource;
  let mode = "spar";
  let title = "";
  let name = "";

  if (arenaTierObj) {
    enemySource = arenaTierObj;
    mode = "arena";
    name = arenaTierObj.name;
    title = arenaTierObj.title;
  } else {
    const npc = NPCS[npcId];
    if (!npc || !npc.combat) return null;
    enemySource = npc.combat;
    mode = npc.combat.mode || "spar";
    name = npc.name;
    title = npc.title;
  }

  return {
    active: true,
    finished: false,
    outcome: null, // "win" | "lose" | "flee"
    npcId,
    arenaTier: arenaTierObj ? arenaTierObj.tier : null,
    mode, // "spar" | "battle" | "arena" | "boss"
    round: 1,
    player: {
      hp: Math.max(1, state.hp),
      maxHp: d.maxHp,
      mp: state.mp,
      maxMp: d.maxMp,
      atk: d.atk,
      def: d.def,
      speed: d.speed,
      dodge: d.dodge,
      crit: d.crit,
      atkSkill: d.atkSkill,
      neiSkill: d.neiSkill,
      specialCd: 0,
      guarding: false,
      statuses: {}, // poison, bleed, break, stun
    },
    enemy: {
      name,
      title,
      hp: enemySource.hp,
      maxHp: enemySource.hp,
      mp: enemySource.mp,
      maxMp: enemySource.mp,
      atk: enemySource.atk,
      def: enemySource.def,
      speed: enemySource.speed,
      dodge: enemySource.dodge || 10,
      crit: enemySource.crit || 10,
      skillName: enemySource.skillName || "江湖拳脚",
      specialName: enemySource.specialName || "蓄力重击",
      specialMult: enemySource.specialMult || 1.65,
      statusEffect: enemySource.statusEffect || null,
      specialCd: 1,
      telegraph: false,
      statuses: {},
      rewards: {
        silver: enemySource.rewardSilver || 20,
        potency: enemySource.rewardPotency || 30,
        exp: enemySource.rewardExp || 25,
        karma: enemySource.karma || 0,
        questDrop: enemySource.questDrop || null,
        firstBonusItem: enemySource.firstBonusItem || null,
      },
    },
    log: [
      {
        kind: "system",
        text:
          mode === "spar"
            ? `你向「${name}」拱手请教，双方摆开架势，点到为止！`
            : mode === "arena"
            ? `华岳论剑台钟声长鸣！对手「${name}」缓步登台！`
            : `寒光乍现！你与「${name}」狭路相逢，一场恶战在所难免！`,
      },
    ],
    summary: null,
  };
}

function pushBattleLog(session, text, kind = "action") {
  session.log.unshift({ kind, text: `第${session.round}合 · ${text}` });
  if (session.log.length > 40) session.log.length = 40;
}

function applyDotAndTick(entity, label, session) {
  const st = entity.statuses;
  if (st.poison > 0) {
    const dmg = Math.max(8, Math.round(entity.maxHp * 0.055));
    entity.hp = Math.max(0, entity.hp - dmg);
    st.poison -= 1;
    pushBattleLog(session, `${label}毒发攻心，损失 ${dmg} 点气血。`, "debuff");
  }
  if (st.bleed > 0) {
    const dmg = Math.max(8, Math.round(entity.maxHp * 0.05));
    entity.hp = Math.max(0, entity.hp - dmg);
    st.bleed -= 1;
    pushBattleLog(session, `${label}伤口崩裂流血，损失 ${dmg} 点气血。`, "debuff");
  }
  if (st.break > 0) st.break -= 1;
}

function calcDamage({ attackerAtk, defenderDef, mult, critChance, ignoreDefRatio = 0, defenderBreak = false, defenderGuarding = false }) {
  const effDef = defenderDef * (defenderBreak ? 0.58 : 1) * (1 - ignoreDefRatio);
  const raw = Math.max(8, attackerAtk * mult - effDef * 0.52);
  let dmg = raw * rand(0.92, 1.09);
  const isCrit = Math.random() * 100 < critChance;
  if (isCrit) dmg *= 1.5;
  if (defenderGuarding) dmg *= 0.45;
  return { dmg: Math.max(6, Math.round(dmg)), isCrit };
}

export function performCombatTurn(state, session, action, payload = null) {
  if (!session || !session.active || session.finished) return session;

  const p = session.player;
  const e = session.enemy;
  p.guarding = false;

  // 处理玩家行动
  if (action === "flee") {
    if (session.mode === "boss") {
      pushBattleLog(session, "玄冥正殿杀气封锁退路，只得背水一战！", "system");
      // 无法逃跑不浪费回合，直接返回
      return session;
    }
    const fleeChance = Math.min(92, Math.max(35, 58 + (p.speed - e.speed) * 1.2));
    if (Math.random() * 100 < fleeChance) {
      pushBattleLog(session, "你施展轻功纵身跃出战圈，成功脱身！", "system");
      finishCombat(state, session, "flee");
      return session;
    } else {
      pushBattleLog(session, "你想抽身撤退，却被对方抢步封住退路！", "enemy");
    }
  } else if (action === "item") {
    const item = ITEMS[payload];
    if (!item || !item.inCombat || !removeItem(state, payload, 1)) {
      pushBattleLog(session, "行囊中没有可用的该丹药。", "system");
      return session;
    }
    let parts = [];
    if (item.hp) {
      const prev = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + item.hp);
      parts.push(`气血 +${p.hp - prev}`);
    }
    if (item.mp) {
      const prev = p.mp;
      p.mp = Math.min(p.maxMp, p.mp + item.mp);
      parts.push(`内力 +${p.mp - prev}`);
    }
    if (item.cleanse) {
      p.statuses.poison = 0;
      p.statuses.bleed = 0;
      p.statuses.break = 0;
      parts.push("清除负面状态");
    }
    pushBattleLog(session, `你迅速服下一枚「${item.name}」（${parts.join("，")}）。`, "heal");
  } else if (action === "guard") {
    p.guarding = true;
    const recMp = Math.max(18, Math.round(p.maxMp * 0.16));
    const recHp = Math.max(12, Math.round(p.maxHp * 0.06));
    p.mp = Math.min(p.maxMp, p.mp + recMp);
    p.hp = Math.min(p.maxHp, p.hp + recHp);
    pushBattleLog(session, `你沉气架招、蓄势待发：本回合大幅减伤，并回复 ${recHp} 气血、${recMp} 内力。`, "heal");
  } else if (action === "attack" || action === "special") {
    const skill = p.atkSkill;
    const neiId = p.neiSkill.id;
    let effAtk = p.atk;
    if (neiId === "shixue_neigong" && p.hp < p.maxHp * 0.6) {
      effAtk = Math.round(effAtk * 1.2);
    }

    if (action === "special") {
      const sp = skill.special;
      if (!sp) return session;
      if (p.specialCd > 0) {
        pushBattleLog(session, `绝招「${sp.name}」尚需调息 ${p.specialCd} 回合。`, "system");
        return session;
      }
      if (p.mp < sp.mpCost) {
        pushBattleLog(session, `内力不足（需要 ${sp.mpCost} 内力），请先运功架招或服药。`, "system");
        return session;
      }
      p.mp -= sp.mpCost;
      p.specialCd = sp.cd;

      const hitRoll = Math.random() * 100;
      const evadeChance = Math.max(4, Math.min(28, e.dodge - 12));
      if (hitRoll < evadeChance) {
        pushBattleLog(session, `你使出绝招「${sp.name}」，却被${e.name}险险侧身闪开！`, "miss");
      } else {
        const eff = sp.effect || {};
        let critBonus = eff.type === "crit_up" ? eff.bonus : 0;
        let ignoreDef = eff.type === "true_break" ? 0.45 : 0;
        let mult = sp.mult;
        if (eff.type === "poison_burst" && e.statuses.poison > 0) {
          mult += 0.55;
        }
        const { dmg, isCrit } = calcDamage({
          attackerAtk: effAtk,
          defenderDef: e.def,
          mult,
          critChance: p.crit + critBonus,
          ignoreDefRatio: ignoreDef,
          defenderBreak: e.statuses.break > 0,
        });
        let totalDmg = dmg;
        let extraText = "";

        if (eff.type === "double_hit") {
          const second = Math.max(8, Math.round(dmg * (eff.secondMult || 0.5)));
          totalDmg += second;
          extraText += `，剑气追击再伤 ${second}`;
        }
        e.hp = Math.max(0, e.hp - totalDmg);

        if (eff.type === "break" || eff.type === "true_break") {
          e.statuses.break = Math.max(e.statuses.break || 0, eff.duration || 2);
          extraText += "，对手破甲！";
        } else if (eff.type === "stun_break") {
          e.statuses.stun = 1;
          e.statuses.break = 2;
          extraText += "，震晕对手并破甲！";
        } else if (eff.type === "poison" || eff.type === "poison_burst") {
          e.statuses.poison = Math.max(e.statuses.poison || 0, eff.duration || 3);
          extraText += "，附带剧毒！";
        } else if (eff.type === "bleed") {
          e.statuses.bleed = Math.max(e.statuses.bleed || 0, eff.duration || 2);
          extraText += "，令其流血！";
        } else if (eff.type === "drain_mp") {
          const gain = Math.round(totalDmg * (eff.ratio || 0.35));
          p.mp = Math.min(p.maxMp, p.mp + gain);
          extraText += `，吸取内力 +${gain}`;
        } else if (eff.type === "lifesteal_bleed") {
          const heal = Math.round(totalDmg * (eff.ratio || 0.28));
          p.hp = Math.min(p.maxHp, p.hp + heal);
          e.statuses.bleed = Math.max(e.statuses.bleed || 0, eff.duration || 2);
          extraText += `，嗜血回复 ${heal} 气血并造成流血！`;
        }

        applyPlayerPassiveOnHit(p, totalDmg);
        pushBattleLog(
          session,
          `你施展【${sp.name}】${isCrit ? "（会心一击！）" : ""}，重创${e.name} ${totalDmg} 点气血${extraText}`,
          "special"
        );
      }
    } else {
      // 普通招式
      const move = pick(skill.normalMoves || [{ name: "平推一掌", mult: 1.0, text: "攻向{target}" }]);
      const evadeChance = Math.max(4, Math.min(34, e.dodge - (skill.hitBonus || 0) * 0.5));
      if (Math.random() * 100 < evadeChance) {
        pushBattleLog(session, `你使出一招「${move.name}」，${e.name}脚踏奇步轻松闪过！`, "miss");
      } else {
        const { dmg, isCrit } = calcDamage({
          attackerAtk: effAtk,
          defenderDef: e.def,
          mult: move.mult,
          critChance: p.crit,
          defenderBreak: e.statuses.break > 0,
        });
        e.hp = Math.max(0, e.hp - dmg);
        let passiveNote = "";
        if (neiId === "biling_neigong" && Math.random() < 0.35) {
          e.statuses.poison = Math.max(e.statuses.poison || 0, 2);
          passiveNote = "（毒劲透入！）";
        }
        applyPlayerPassiveOnHit(p, dmg);
        const descText = move.text.replace("{target}", e.name);
        pushBattleLog(
          session,
          `你使出「${move.name}」，${descText}，造成 ${dmg} 点伤害${isCrit ? "（暴击！）" : ""}${passiveNote}`,
          isCrit ? "special" : "action"
        );
      }
    }
  }

  // 检查敌方是否已被击败
  if (e.hp <= 0) {
    finishCombat(state, session, "win");
    return session;
  }

  // 敌方回合前持续伤害
  applyDotAndTick(e, e.name, session);
  if (e.hp <= 0) {
    finishCombat(state, session, "win");
    return session;
  }

  // 敌方行动
  if (e.statuses.stun > 0) {
    e.statuses.stun -= 1;
    e.telegraph = false;
    pushBattleLog(session, `${e.name}被真气震慑，本回合动弹不得！`, "system");
  } else {
    const useSpecial = e.telegraph || (e.specialCd <= 0 && e.mp >= 24 && Math.random() < 0.42);
    if (useSpecial && !e.telegraph && session.mode === "boss") {
      // Boss 先蓄力提示，让玩家有机会用「运功架招」应对！
      e.telegraph = true;
      pushBattleLog(session, `【危险预警】${e.name}周身黑气暴涨，正在蓄力准备绝杀「${e.specialName}」！下回合可「运功架招」化解！`, "debuff");
    } else if (useSpecial) {
      e.telegraph = false;
      e.mp = Math.max(0, e.mp - 24);
      e.specialCd = 3;
      const evadeChance = Math.max(5, Math.min(44, p.dodge - 8));
      if (!p.guarding && Math.random() * 100 < evadeChance) {
        pushBattleLog(session, `${e.name}轰出绝技「${e.specialName}」，你施展轻功险险躲过！`, "heal");
      } else {
        const { dmg, isCrit } = calcDamage({
          attackerAtk: e.atk,
          defenderDef: p.def,
          mult: e.specialMult,
          critChance: e.crit,
          defenderBreak: p.statuses.break > 0,
          defenderGuarding: p.guarding,
        });
        let finalDmg = dmg;
        if (p.neiSkill.id === "jingang_neigong") {
          finalDmg = Math.max(5, Math.round(finalDmg * 0.88));
          const reflect = Math.max(5, Math.round(finalDmg * 0.12));
          e.hp = Math.max(0, e.hp - reflect);
        }
        p.hp = Math.max(0, p.hp - finalDmg);
        let effMsg = "";
        if (e.statusEffect && !p.guarding && Math.random() < 0.6) {
          p.statuses[e.statusEffect] = Math.max(p.statuses[e.statusEffect] || 0, 2);
          effMsg = e.statusEffect === "poison" ? "（你身中剧毒！）" : "（伤口流血！）";
        }
        pushBattleLog(
          session,
          `${e.name}使出绝招【${e.specialName}】${isCrit ? "（重击！）" : ""}，${p.guarding ? "被你架招卸去大半劲力，仍" : ""}造成 ${finalDmg} 点伤害${effMsg}`,
          "enemy"
        );
      }
    } else {
      const evadeChance = Math.max(6, Math.min(48, p.dodge));
      if (!p.guarding && Math.random() * 100 < evadeChance) {
        pushBattleLog(session, `${e.name}以「${e.skillName}」抢攻，被你轻巧避开！`, "heal");
      } else {
        const { dmg, isCrit } = calcDamage({
          attackerAtk: e.atk,
          defenderDef: p.def,
          mult: 1.0,
          critChance: e.crit,
          defenderBreak: p.statuses.break > 0,
          defenderGuarding: p.guarding,
        });
        let finalDmg = dmg;
        if (p.neiSkill.id === "jingang_neigong") {
          finalDmg = Math.max(4, Math.round(finalDmg * 0.88));
          const reflect = Math.max(4, Math.round(finalDmg * 0.1));
          e.hp = Math.max(0, e.hp - reflect);
        }
        p.hp = Math.max(0, p.hp - finalDmg);
        pushBattleLog(
          session,
          `${e.name}施展「${e.skillName}」击中你，损失 ${finalDmg} 点气血${isCrit ? "（暴击）" : ""}。`,
          "enemy"
        );
      }
    }
  }

  // 玩家回合末持续伤害 & 内功被动回复
  if (p.hp > 0) {
    applyDotAndTick(p, "你", session);
  }
  if (p.hp > 0) {
    if (p.neiSkill.id === "taixu_neigong") {
      p.mp = Math.min(p.maxMp, p.mp + Math.round(p.maxMp * 0.06));
    } else if (p.neiSkill.id === "yijin_neigong") {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.08));
      p.mp = Math.min(p.maxMp, p.mp + Math.round(p.maxMp * 0.08));
    }
  }

  if (e.hp <= 0) {
    finishCombat(state, session, "win");
    return session;
  }
  if (p.hp <= 0) {
    finishCombat(state, session, "lose");
    return session;
  }

  // 推进回合
  if (p.specialCd > 0) p.specialCd -= 1;
  if (e.specialCd > 0) e.specialCd -= 1;
  session.round += 1;
  return session;
}

function applyPlayerPassiveOnHit(p, dmg) {
  if (p.neiSkill.id === "beiming_neigong") {
    p.mp = Math.min(p.maxMp, p.mp + Math.max(4, Math.round(dmg * 0.12)));
    p.hp = Math.min(p.maxHp, p.hp + Math.max(3, Math.round(dmg * 0.08)));
  } else if (p.neiSkill.id === "shixue_neigong") {
    p.hp = Math.min(p.maxHp, p.hp + Math.max(3, Math.round(dmg * 0.1)));
  }
}

function finishCombat(state, session, outcome) {
  session.finished = true;
  session.outcome = outcome;
  const p = session.player;
  const e = session.enemy;

  state.energy = Math.max(0, state.energy - 8);
  state.hunger = Math.max(0, state.hunger - 5);
  advanceTime(state, 1);

  if (outcome === "win") {
    state.hp = Math.max(1, p.hp);
    state.mp = Math.max(0, p.mp);
    state.stats.wins += 1;

    const r = e.rewards;
    const intBonus = 1 + (state.attrs.int - 15) * 0.015;
    const gainPotency = Math.round(r.potency * Math.max(0.85, intBonus));
    state.silver += r.silver;
    state.potency += gainPotency;
    state.exp += r.exp;
    state.karma += r.karma;

    const extras = [];

    // 悬赏击杀统计
    if (state.activeBounty && state.activeBounty.type === "kill" && state.activeBounty.targetNpc === session.npcId) {
      state.activeBounty.progress = Math.min(state.activeBounty.needCount, (state.activeBounty.progress || 0) + 1);
      extras.push(`悬赏目标「${state.activeBounty.name}」已完成，可回镇公所领赏！`);
    }

    // 主线掉落
    if (r.questDrop && !state.inventory[r.questDrop.item]) {
      if (r.questDrop.item === "secret_letter" && state.mainStep <= 1) {
        addItem(state, "secret_letter", 1);
        state.mainStep = Math.max(state.mainStep, 2);
        extras.push("截获关键证物【玄冥密信】！主线推进至第三幕，快回报平安镇沈镇长！");
      } else if (r.questDrop.item === "xuanming_seal" && state.mainStep <= 4) {
        addItem(state, "xuanming_seal", 1);
        state.mainStep = Math.max(state.mainStep, 5);
        extras.push("夺得【玄冥铁令】！现在可直闯正殿挑战终极首领「夜无痕」！");
      }
    }

    // 扫地老僧首胜赠《易筋真经》
    if (session.npcId === "nameless_monk" && !state.flags.monk_rewarded) {
      state.flags.monk_rewarded = true;
      addItem(state, "manual_yijin", 1);
      extras.push("扫地老僧含笑合十，赠你稀世典籍【《易筋真经残篇》】！");
    }

    // 论剑台通关
    if (session.mode === "arena" && session.arenaTier) {
      const firstClear = session.arenaTier > state.arenaTier;
      if (firstClear) {
        state.arenaTier = session.arenaTier;
        if (r.firstBonusItem && ITEMS[r.firstBonusItem]) {
          addItem(state, r.firstBonusItem, 1);
          extras.push(`首通天榜第 ${session.arenaTier} 重，获赠宝物【${ITEMS[r.firstBonusItem].name}】！`);
        }
        if (state.arenaTier >= 2 && state.mainStep === 3) {
          state.mainStep = 4;
          extras.push("你已在华岳论剑扬名立万！主线推进至第五幕：北上黑风崖玄冥殿！");
        }
      }
    }

    // 击败终极 Boss 夜无痕
    if (session.npcId === "boss_ye_wuhen") {
      state.flags.boss_defeated = true;
      state.mainStep = 6;
      if (!state.inventory.dragon_token) {
        addItem(state, "dragon_token", 1);
      }
      extras.push("你击败玄冥殿主夜无痕，粉碎了毒乱武林的阴谋，江湖传颂你的传奇！");
    }

    const summaryText = `获胜！银两 +${r.silver}，潜能 +${gainPotency}，实战经验 +${r.exp}${
      r.karma !== 0 ? `，正气 ${r.karma > 0 ? "+" : ""}${r.karma}` : ""
    }。`;
    session.summary = { title: "大获全胜", text: summaryText, extras };
    addLog(state, `击败「${e.name}」：${summaryText}${extras.length ? " " + extras.join(" ") : ""}`, "combat");
  } else if (outcome === "flee") {
    state.hp = Math.max(1, p.hp);
    state.mp = Math.max(0, p.mp);
    session.summary = { title: "成功脱身", text: "你借轻功跃出战局，毫发无损地撤回安全处。", extras: [] };
    addLog(state, `与「${e.name}」交手后轻功脱身。`, "info");
  } else {
    state.stats.losses += 1;
    if (session.mode === "spar" || session.mode === "arena") {
      state.hp = Math.max(1, Math.round(p.maxHp * 0.25));
      state.mp = Math.max(0, p.mp);
      state.potency += 10;
      session.summary = {
        title: "惜败收手",
        text: `${e.name}收招抱拳点到为止。你虽落败但悟出几分破绽（潜能 +10），未失财物。`,
        extras: [],
      };
      addLog(state, `与「${e.name}」切磋惜败，但得实战心得（潜能 +10）。`, "combat");
    } else {
      const lostSilver = Math.min(state.silver, Math.round(state.silver * 0.15));
      state.silver -= lostSilver;
      state.location = "pharmacy";
      state.hp = Math.round(p.maxHp * 0.55);
      state.mp = Math.round(p.maxMp * 0.45);
      session.summary = {
        title: "重伤获救",
        text: `你不敌${e.name}昏倒在地，幸得过路侠客送回平安镇「回春药堂」救治（损失银两 ${lostSilver} 两）。`,
        extras: ["先提升武学、换好装备并备足丹药后再来复仇！"],
      };
      addLog(state, `不敌「${e.name}」重伤，被救回回春药堂，损失 ${lostSilver} 两银子。`, "danger");
    }
  }

  clampVitals(state);
  checkAchievements(state);
}

export function getNextArenaTier(state) {
  const idx = Math.min(ARENA_TIERS.length - 1, state.arenaTier);
  return ARENA_TIERS[idx];
}
