// 墨韵江湖 — 全部主界面与弹窗渲染器

import { LOCATIONS, SECTS } from "../data/world.js";
import { SKILLS } from "../data/skills.js";
import { ITEMS, SHOPS } from "../data/items.js";
import { NPCS, ARENA_TIERS } from "../data/npcs.js";
import { ORIGINS, MAIN_QUEST_STEPS, BOUNTY_TEMPLATES, ACHIEVEMENTS } from "../data/events.js";
import { computeDerived, listSlots, getPreLoadBackup, exportSaveCode } from "../engine/state.js";
import { getSkillLearnCap, getUpgradeCost, getEndingInfo } from "../engine/actions.js";
import { renderMapHTML } from "./map.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pct(cur, max) {
  if (!max || max <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const WEAPON_TYPE_LABEL = {
  unarmed: "拳掌",
  sword: "剑",
  blade: "刀",
  hidden: "暗器",
};

export function renderApp(uiState) {
  const { state, activeTab, mobileView, modal, combat, toast } = uiState;

  if (!state) {
    return renderTitleScreen(uiState);
  }

  const d = computeDerived(state);
  const loc = d.locationInfo;

  return `
    <div class="app-shell">
      ${renderTopBar(state, d, uiState.isDark)}
      <div class="workspace mobile-view-${mobileView}">
        <section class="col-main">
          ${renderMapHTML(state)}
          ${renderLocationPanel(state, loc, d)}
        </section>
        <aside class="col-side">
          <div class="side-tabs card">
            <nav class="tab-bar" role="tablist">
              <button type="button" class="tab-btn ${activeTab === "character" ? "is-active" : ""}" data-action="tab" data-tab="character">人物</button>
              <button type="button" class="tab-btn ${activeTab === "skills" ? "is-active" : ""}" data-action="tab" data-tab="skills">武学</button>
              <button type="button" class="tab-btn ${activeTab === "bag" ? "is-active" : ""}" data-action="tab" data-tab="bag">行囊</button>
              <button type="button" class="tab-btn ${activeTab === "quests" ? "is-active" : ""}" data-action="tab" data-tab="quests">江湖</button>
            </nav>
            <div class="tab-content">
              ${renderSideTab(state, d, activeTab)}
            </div>
          </div>
          ${renderLogPanel(state)}
        </aside>
      </div>
      <nav class="mobile-bottom-nav" aria-label="移动端主导航">
        <button type="button" class="mob-nav-btn ${mobileView === "explore" ? "is-active" : ""}" data-action="mobile-view" data-view="explore">舆图与地点</button>
        <button type="button" class="mob-nav-btn ${mobileView === "panel" ? "is-active" : ""}" data-action="mobile-view" data-view="panel">人物 · 武学</button>
        <button type="button" class="mob-nav-btn ${mobileView === "log" ? "is-active" : ""}" data-action="mobile-view" data-view="log">见闻录</button>
      </nav>
      ${combat && combat.active ? renderCombatModal(state, combat) : ""}
      ${modal ? renderModal(state, d, modal) : ""}
      ${toast ? `<div class="toast is-visible" role="status">${esc(toast)}</div>` : ""}
    </div>
  `;
}

function renderTopBar(state, d, isDark) {
  return `
    <header class="topbar">
      <div class="topbar-left">
        <a class="back-hub" href="../" title="返回 Play Hub">← Play Hub</a>
        <div class="brand-identity">
          <strong class="hero-name">${esc(state.name)}</strong>
          <span class="badge badge-sect">${esc(d.sectInfo.name)}</span>
          <span class="badge badge-realm">${esc(d.realm)}</span>
          <span class="muted small-text hide-sm">第 ${state.days} 日 · ${state.age} 岁</span>
        </div>
      </div>

      <div class="topbar-vitals">
        <div class="vital-chip" title="气血">
          <span class="vital-label">气血</span>
          <div class="bar"><div class="bar-fill fill-hp" style="width:${pct(state.hp, d.maxHp)}%"></div></div>
          <span class="vital-num">${state.hp}/${d.maxHp}</span>
        </div>
        <div class="vital-chip" title="内力">
          <span class="vital-label">内力</span>
          <div class="bar"><div class="bar-fill fill-mp" style="width:${pct(state.mp, d.maxMp)}%"></div></div>
          <span class="vital-num">${state.mp}/${d.maxMp}</span>
        </div>
        <div class="vital-chip hide-md" title="精力">
          <span class="vital-label">精力</span>
          <div class="bar"><div class="bar-fill fill-en" style="width:${pct(state.energy, 100)}%"></div></div>
          <span class="vital-num">${state.energy}</span>
        </div>
        <div class="vital-chip hide-md" title="饱食">
          <span class="vital-label">饱食</span>
          <div class="bar"><div class="bar-fill fill-hu" style="width:${pct(state.hunger, 100)}%"></div></div>
          <span class="vital-num">${state.hunger}</span>
        </div>
      </div>

      <div class="topbar-right">
        <div class="currency-pill" title="随身银两"><span>银两</span><strong>${state.silver}</strong></div>
        <div class="currency-pill" title="武学潜能"><span>潜能</span><strong>${state.potency}</strong></div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="open-modal" data-modal="save">存档</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-theme" aria-pressed="${isDark ? "true" : "false"}">${isDark ? "浅色" : "深色"}</button>
      </div>
    </header>
  `;
}

function renderLocationPanel(state, loc, d) {
  const mainStepObj = MAIN_QUEST_STEPS[Math.min(state.mainStep, MAIN_QUEST_STEPS.length - 1)];

  const actionBtns = (loc.actions || [])
    .map((act) => {
      let extraClass = "btn-soft";
      if (act.id === "bounty_board" || act.id === "arena_challenge" || act.id === "travel_region") {
        extraClass = "btn-accent";
      }
      return `
        <button type="button" class="btn ${extraClass} action-btn" data-action="loc-action" data-id="${act.id}" title="${esc(act.desc)}">
          <span>${esc(act.label)}</span>
        </button>
      `;
    })
    .join("");

  const npcCards = (loc.npcs || [])
    .map((npcId) => {
      const npc = NPCS[npcId];
      if (!npc) return "";
      const btns = [];
      btns.push(`<button type="button" class="btn btn-ghost btn-xs" data-action="npc-talk" data-npc="${npcId}">交谈</button>`);

      if (npc.role === "shop") {
        btns.push(`<button type="button" class="btn btn-soft btn-xs" data-action="open-shop" data-npc="${npcId}">交易</button>`);
      }
      if (npc.role === "teacher") {
        btns.push(`<button type="button" class="btn btn-accent btn-xs" data-action="open-teach" data-npc="${npcId}">请教</button>`);
      }
      if (npc.role === "master") {
        if (state.sect === "none") {
          btns.push(`<button type="button" class="btn btn-accent btn-xs" data-action="join-sect" data-sect="${npc.sectId}">拜师</button>`);
        }
        if (state.sect === npc.sectId) {
          btns.push(`<button type="button" class="btn btn-accent btn-xs" data-action="open-teach" data-npc="${npcId}">请教武学</button>`);
        }
      }
      if (npc.specialAction === "hermit_wine" && !state.flags.hermit_gifted) {
        btns.push(`<button type="button" class="btn btn-accent btn-xs" data-action="hermit-wine">敬十年女儿红</button>`);
      }
      if (npc.combat) {
        let fightLabel = npc.combat.mode === "spar" ? "切磋" : npc.combat.mode === "boss" ? "终极决战" : "迎战";
        const lockedBoss = npc.id === "boss_ye_wuhen" && !state.inventory.xuanming_seal && !state.flags.boss_defeated;
        btns.push(
          `<button type="button" class="btn ${npc.combat.mode === "spar" ? "btn-soft" : "btn-danger"} btn-xs" data-action="start-combat" data-npc="${npcId}" ${
            lockedBoss ? 'disabled title="需先击败玄冥左右使夺取「玄冥铁令」"' : ""
          }>${lockedBoss ? "需玄冥铁令" : fightLabel}</button>`
        );
      }

      return `
        <div class="npc-card">
          <div class="npc-head">
            <div>
              <strong class="npc-name">${esc(npc.name)}</strong>
              <span class="npc-title">${esc(npc.title)}</span>
            </div>
            ${npc.combat ? `<span class="muted small-text">气血 ${npc.combat.hp}</span>` : ""}
          </div>
          <p class="npc-desc">${esc(npc.desc)}</p>
          <div class="npc-actions">${btns.join("")}</div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="location-card card">
      <div class="loc-header">
        <div class="loc-title-row">
          <h2>${esc(loc.name)}</h2>
          <span class="badge">${esc(loc.tag)}</span>
        </div>
        <p class="loc-desc">${esc(loc.desc)}</p>
      </div>

      <div class="quest-banner" data-action="tab" data-tab="quests" role="button" tabindex="0">
        <span class="quest-pill">主线</span>
        <span class="quest-text"><strong>${esc(mainStepObj.title)}：</strong>${esc(mainStepObj.goal)}</span>
      </div>

      ${actionBtns ? `<div class="loc-actions-row">${actionBtns}</div>` : ""}

      <div class="npc-section">
        <h3 class="section-sub">在场人物</h3>
        <div class="npc-grid">${npcCards || '<p class="muted">此处寂静无人。</p>'}</div>
      </div>
    </div>
  `;
}

function renderSideTab(state, d, activeTab) {
  if (activeTab === "character") {
    const eqW = state.equipment.weapon ? ITEMS[state.equipment.weapon] : null;
    const eqA = state.equipment.armor ? ITEMS[state.equipment.armor] : null;
    const eqAcc = state.equipment.accessory ? ITEMS[state.equipment.accessory] : null;

    return `
      <div class="panel-stack">
        <div class="stat-hero-row">
          <div>
            <div class="muted small-text">综合江湖战力</div>
            <div class="power-num">${d.power}</div>
          </div>
          <div class="right-align">
            <div class="badge badge-realm">${esc(d.realm)}</div>
            <div class="muted small-text mt-xs">${esc(d.karmaLabel)}（正气 ${state.karma}）</div>
          </div>
        </div>

        <div class="stat-grid-4">
          <div class="stat-box"><span>臂力</span><strong>${state.attrs.str}</strong></div>
          <div class="stat-box"><span>身法</span><strong>${state.attrs.agi}</strong></div>
          <div class="stat-box"><span>根骨</span><strong>${state.attrs.con}</strong></div>
          <div class="stat-box"><span>悟性</span><strong>${state.attrs.int}</strong></div>
        </div>

        <div class="stat-grid-2">
          <div class="kv-row"><span>外功攻击</span><strong>${d.atk}</strong></div>
          <div class="kv-row"><span>护体防御</span><strong>${d.def}</strong></div>
          <div class="kv-row"><span>出手速度</span><strong>${d.speed}</strong></div>
          <div class="kv-row"><span>轻功闪避</span><strong>${d.dodge}%</strong></div>
          <div class="kv-row"><span>会心暴击</span><strong>${d.crit}%</strong></div>
          <div class="kv-row"><span>实战经验</span><strong>${state.exp}</strong></div>
        </div>

        ${
          !d.weaponMatched
            ? `<div class="warn-tip">当前装备武器与外功「${esc(d.atkSkill.name)}」（需${WEAPON_TYPE_LABEL[d.reqType]}）不契合，攻击威力降至 72%。</div>`
            : ""
        }

        <div>
          <h4 class="mini-title">当前穿戴</h4>
          <div class="equip-list">
            <div class="equip-row">
              <span class="muted">兵器</span>
              <span>${eqW ? esc(eqW.name) : "空手"}</span>
              ${eqW ? `<button type="button" class="btn btn-ghost btn-xs" data-action="unequip" data-slot="weapon">卸下</button>` : ""}
            </div>
            <div class="equip-row">
              <span class="muted">护甲</span>
              <span>${eqA ? esc(eqA.name) : "未穿戴"}</span>
              ${eqA ? `<button type="button" class="btn btn-ghost btn-xs" data-action="unequip" data-slot="armor">卸下</button>` : ""}
            </div>
            <div class="equip-row">
              <span class="muted">饰品</span>
              <span>${eqAcc ? esc(eqAcc.name) : "未佩戴"}</span>
              ${eqAcc ? `<button type="button" class="btn btn-ghost btn-xs" data-action="unequip" data-slot="accessory">卸下</button>` : ""}
            </div>
          </div>
        </div>

        <div class="muted small-text">
          精力 ${state.energy}/100 · 饱食 ${state.hunger}/100 · 胜 ${state.stats.wins} 场 · 悬赏 ${state.bountyDoneCount} 次
        </div>
      </div>
    `;
  }

  if (activeTab === "skills") {
    const ownedIds = Object.keys(state.skills).filter((id) => state.skills[id] > 0 && SKILLS[id]);
    const order = { attack: 1, neigong: 2, qinggong: 3, basic: 4, literacy: 5 };
    ownedIds.sort((a, b) => (order[SKILLS[a].type] || 9) - (order[SKILLS[b].type] || 9));

    const rows = ownedIds
      .map((id) => {
        const sk = SKILLS[id];
        const lv = state.skills[id];
        const cap = getSkillLearnCap(state, id, null);
        const isEquipped =
          state.equippedSkills.attack === id ||
          state.equippedSkills.neigong === id ||
          state.equippedSkills.qinggong === id;
        const canEquip = sk.type !== "literacy" && !isEquipped;
        const selfPot = Math.round(getUpgradeCost(state, id, null).potency * 1.15);

        return `
          <div class="skill-row ${isEquipped ? "is-equipped" : ""}">
            <div class="skill-row-top">
              <div>
                <strong>${esc(sk.name)}</strong>
                ${isEquipped ? `<span class="badge badge-accent">运使中</span>` : ""}
              </div>
              <span class="skill-lv">Lv.${lv} <span class="muted">/ ${cap}</span></span>
            </div>
            <p class="muted small-text">${esc(sk.passive || sk.desc)}</p>
            <div class="skill-row-actions">
              ${canEquip ? `<button type="button" class="btn btn-soft btn-xs" data-action="equip-skill" data-skill="${id}">装配</button>` : ""}
              ${
                sk.type !== "literacy"
                  ? `<button type="button" class="btn btn-ghost btn-xs" data-action="self-practice" data-skill="${id}" ${
                      lv >= cap || state.potency < selfPot ? "disabled" : ""
                    }>自修 (${selfPot}潜)</button>`
                  : `<span class="muted small-text">往学堂请教</span>`
              }
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="panel-stack">
        <div class="info-tip">当前悟性上限基准：<strong>${d.skillCapBase} 级</strong>（提升「读书识字」可继续突破）。找师父请教比闭关自修更省潜能。</div>
        <div class="skill-list">${rows}</div>
      </div>
    `;
  }

  if (activeTab === "bag") {
    const entries = Object.entries(state.inventory).filter(([id, qty]) => qty > 0 && ITEMS[id]);
    if (!entries.length) {
      return `<p class="muted">行囊空空如也。可去铁铺、药堂或客栈购置补给。</p>`;
    }

    const rows = entries
      .map(([id, qty]) => {
        const it = ITEMS[id];
        const useLabel =
          it.type === "weapon" || it.type === "armor" || it.type === "accessory"
            ? "装备"
            : it.type === "manual"
            ? "研读"
            : it.type === "consumable"
            ? "使用"
            : null;
        const sellRefund = it.price > 0 && it.type !== "quest" ? Math.max(1, Math.floor(it.price * 0.55)) : 0;

        return `
          <div class="item-row">
            <div class="item-row-top">
              <strong>${esc(it.name)} <span class="muted">×${qty}</span></strong>
              <div class="item-btns">
                ${useLabel ? `<button type="button" class="btn btn-soft btn-xs" data-action="use-item" data-item="${id}">${useLabel}</button>` : ""}
                ${sellRefund ? `<button type="button" class="btn btn-ghost btn-xs" data-action="sell-item" data-item="${id}">卖 ${sellRefund}两</button>` : ""}
              </div>
            </div>
            <p class="muted small-text">${esc(it.desc)}</p>
          </div>
        `;
      })
      .join("");

    return `<div class="panel-stack">${rows}</div>`;
  }

  // quests & achievements
  const stepObj = MAIN_QUEST_STEPS[Math.min(state.mainStep, MAIN_QUEST_STEPS.length - 1)];
  const b = state.activeBounty;
  const achUnlocked = Object.keys(state.achievements).length;

  return `
    <div class="panel-stack">
      <div class="quest-box">
        <div class="quest-box-head">
          <span class="badge badge-accent">主线 · 玄冥暗潮</span>
          <span class="muted small-text">进度 ${Math.min(state.mainStep, 6)} / 6</span>
        </div>
        <h4>${esc(stepObj.title)}</h4>
        <p>${esc(stepObj.goal)}</p>
        <p class="muted small-text">指引：${esc(stepObj.hint)}</p>
      </div>

      <div class="quest-box">
        <div class="quest-box-head">
          <span class="badge">当前悬赏</span>
          <span class="muted small-text">已完成 ${state.bountyDoneCount} 次</span>
        </div>
        ${
          b
            ? `
              <h4>${esc(b.name)}</h4>
              <p>${esc(b.desc)}</p>
              <p class="muted small-text">酬劳：银两 +${b.rewardSilver}，潜能 +${b.rewardPotency}${
                b.type === "kill" ? ` · 进度 ${b.progress || 0}/${b.needCount}` : ""
              }</p>
              <div class="mt-xs">
                <button type="button" class="btn btn-ghost btn-xs" data-action="abandon-bounty">放弃委托</button>
              </div>
            `
            : `<p class="muted small-text">暂无进行中的悬赏。前往平安镇「镇公所」查看悬赏榜。</p>`
        }
      </div>

      <div>
        <h4 class="mini-title">江湖成就碑（${achUnlocked} / ${ACHIEVEMENTS.length}）</h4>
        <div class="ach-list">
          ${ACHIEVEMENTS.map((a) => {
            const done = Boolean(state.achievements[a.id]);
            return `
              <div class="ach-item ${done ? "is-done" : ""}">
                <strong>${done ? "◆" : "◇"} ${esc(a.name)}</strong>
                <span class="muted small-text">${esc(a.desc)}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      ${
        state.flags.boss_defeated
          ? `<button type="button" class="btn btn-accent btn-sm" data-action="open-modal" data-modal="ending">重温江湖结局</button>`
          : ""
      }
    </div>
  `;
}

function renderLogPanel(state) {
  return `
    <div class="log-card card">
      <div class="card-head">
        <h3>江湖见闻录</h3>
        <span class="muted small-text">最近 ${state.logs.length} 条</span>
      </div>
      <div class="log-list">
        ${state.logs
          .map(
            (l) => `
            <div class="log-entry log-${l.kind}">
              <span class="log-time">${esc(l.time)}</span>
              <span class="log-body">${esc(l.text)}</span>
            </div>
          `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderCombatModal(state, combat) {
  const p = combat.player;
  const e = combat.enemy;
  const sp = p.atkSkill.special;

  const usablePills = Object.entries(state.inventory)
    .filter(([id, qty]) => qty > 0 && ITEMS[id]?.inCombat)
    .map(([id, qty]) => ({ item: ITEMS[id], qty }));

  const statusTags = (st) => {
    const out = [];
    if (st.poison > 0) out.push(`<span class="st-tag st-poison">中毒 ${st.poison}</span>`);
    if (st.bleed > 0) out.push(`<span class="st-tag st-bleed">流血 ${st.bleed}</span>`);
    if (st.break > 0) out.push(`<span class="st-tag st-break">破甲 ${st.break}</span>`);
    if (st.stun > 0) out.push(`<span class="st-tag st-stun">震晕</span>`);
    return out.join("");
  };

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="武林交锋">
      <div class="modal-box combat-modal">
        <div class="modal-head">
          <div>
            <span class="badge ${combat.mode === "spar" || combat.mode === "arena" ? "badge-accent" : "badge-danger"}">
              ${combat.mode === "spar" ? "点到为止 · 切磋" : combat.mode === "arena" ? "华岳论剑" : combat.mode === "boss" ? "终极决战" : "江湖死斗"}
            </span>
            <strong class="ml-sm">第 ${combat.round} 回合</strong>
          </div>
          ${combat.finished ? `<button type="button" class="btn btn-accent btn-sm" data-action="close-combat">收招离开</button>` : ""}
        </div>

        <div class="combat-arena">
          <div class="fighter-card">
            <div class="fighter-head">
              <strong>${esc(state.name)}</strong>
              <span class="muted small-text">${esc(p.atkSkill.name)}</span>
            </div>
            <div class="bar-row">
              <span>气血</span>
              <div class="bar bar-lg"><div class="bar-fill fill-hp" style="width:${pct(p.hp, p.maxHp)}%"></div></div>
              <strong>${p.hp}/${p.maxHp}</strong>
            </div>
            <div class="bar-row">
              <span>内力</span>
              <div class="bar bar-lg"><div class="bar-fill fill-mp" style="width:${pct(p.mp, p.maxMp)}%"></div></div>
              <strong>${p.mp}/${p.maxMp}</strong>
            </div>
            <div class="status-row">${statusTags(p.statuses)}${p.guarding ? '<span class="st-tag st-guard">架招中</span>' : ""}</div>
          </div>

          <div class="vs-divider">对决</div>

          <div class="fighter-card is-enemy">
            <div class="fighter-head">
              <strong>${esc(e.name)}</strong>
              <span class="muted small-text">${esc(e.title)}</span>
            </div>
            <div class="bar-row">
              <span>气血</span>
              <div class="bar bar-lg"><div class="bar-fill fill-hp" style="width:${pct(e.hp, e.maxHp)}%"></div></div>
              <strong>${e.hp}/${e.maxHp}</strong>
            </div>
            <div class="bar-row">
              <span>内力</span>
              <div class="bar bar-lg"><div class="bar-fill fill-mp" style="width:${pct(e.mp, e.maxMp)}%"></div></div>
              <strong>${e.mp}/${e.maxMp}</strong>
            </div>
            <div class="status-row">
              ${statusTags(e.statuses)}
              ${e.telegraph ? `<span class="st-tag st-warn">蓄力绝杀：${esc(e.specialName)}</span>` : ""}
            </div>
          </div>
        </div>

        <div class="combat-log">
          ${combat.log.map((l) => `<div class="c-log c-${l.kind}">${esc(l.text)}</div>`).join("")}
        </div>

        ${
          combat.finished
            ? `
            <div class="combat-summary">
              <h3>${esc(combat.summary.title)}</h3>
              <p>${esc(combat.summary.text)}</p>
              ${combat.summary.extras.map((x) => `<p class="summary-extra">✦ ${esc(x)}</p>`).join("")}
              <button type="button" class="btn btn-accent" data-action="close-combat">返回江湖</button>
            </div>
          `
            : `
            <div class="combat-controls">
              <button type="button" class="btn btn-accent" data-action="combat-act" data-act="attack">
                [1] 出招 · ${esc(p.atkSkill.name)}
              </button>
              <button
                type="button"
                class="btn btn-danger"
                data-action="combat-act"
                data-act="special"
                ${!sp || p.specialCd > 0 || p.mp < sp.mpCost ? "disabled" : ""}
                title="${sp ? esc(sp.desc) : ""}"
              >
                [2] 绝招 · ${sp ? esc(sp.name) : "无"} ${
                sp ? (p.specialCd > 0 ? `(冷却 ${p.specialCd})` : `(${sp.mpCost}内)`) : ""
              }
              </button>
              <button type="button" class="btn btn-soft" data-action="combat-act" data-act="guard">
                [3] 运功架招（减伤+回气）
              </button>
              <button type="button" class="btn btn-ghost" data-action="combat-act" data-act="flee" ${combat.mode === "boss" ? "disabled" : ""}>
                [4] 轻功脱身
              </button>
            </div>
            ${
              usablePills.length
                ? `<div class="combat-pills">
                    <span class="muted small-text">丹药：</span>
                    ${usablePills
                      .map(
                        ({ item, qty }) =>
                          `<button type="button" class="btn btn-ghost btn-xs" data-action="combat-item" data-item="${item.id}">${esc(item.name)} ×${qty}</button>`
                      )
                      .join("")}
                  </div>`
                : ""
            }
          `
        }
      </div>
    </div>
  `;
}

function renderModal(state, d, modal) {
  let title = "";
  let body = "";

  if (modal.type === "shop") {
    const npc = NPCS[modal.npcId];
    const ids = SHOPS[npc.shopId] || [];
    title = `${npc.name} · 货栈交易（随身银两：${state.silver} 两）`;
    body = `
      <div class="modal-list">
        ${ids
          .map((id) => {
            const it = ITEMS[id];
            const owned = state.inventory[id] || 0;
            return `
              <div class="modal-row">
                <div>
                  <strong>${esc(it.name)}</strong>
                  ${owned ? `<span class="muted small-text">（已有 ${owned}）</span>` : ""}
                  <p class="muted small-text">${esc(it.desc)}</p>
                </div>
                <button type="button" class="btn btn-accent btn-sm" data-action="buy-item" data-shop="${npc.shopId}" data-item="${id}" ${
                  state.silver < it.price ? "disabled" : ""
                }>${it.price} 两</button>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  } else if (modal.type === "teach") {
    const npc = NPCS[modal.npcId];
    title = `向 ${npc.name} 请教武学（潜能：${state.potency} · 银两：${state.silver} 两）`;
    body = `
      <p class="muted small-text mb-sm">${esc(npc.greeting)}</p>
      <div class="modal-list">
        ${(npc.teaches || [])
          .map((sid) => {
            const sk = SKILLS[sid];
            const lv = state.skills[sid] || 0;
            const cap = getSkillLearnCap(state, sid, npc);
            const cost = getUpgradeCost(state, sid, npc);
            const canOne = lv < cap && state.potency >= cost.potency && state.silver >= cost.silver;
            return `
              <div class="modal-row">
                <div>
                  <strong>${esc(sk.name)}</strong> <span class="badge">Lv.${lv} / ${cap}</span>
                  <p class="muted small-text">${esc(sk.passive || sk.desc)}</p>
                  <p class="muted small-text">单级消耗：${cost.potency} 潜能 · ${cost.silver} 银两</p>
                </div>
                <div class="row-btns">
                  <button type="button" class="btn btn-soft btn-sm" data-action="learn-skill" data-npc="${npc.id}" data-skill="${sid}" data-times="1" ${
                    canOne ? "" : "disabled"
                  }>学 1 级</button>
                  <button type="button" class="btn btn-accent btn-sm" data-action="learn-skill" data-npc="${npc.id}" data-skill="${sid}" data-times="5" ${
                    canOne ? "" : "disabled"
                  }>连学 5 级</button>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  } else if (modal.type === "bounty") {
    title = "镇公所 · 江湖悬赏榜";
    const cur = state.activeBounty;
    const canClaimKill = cur && cur.type === "kill" && (cur.progress || 0) >= cur.needCount;
    body = `
      ${
        cur
          ? `<div class="quest-box mb-sm">
              <strong>当前委托：${esc(cur.name)}</strong>
              <p>${esc(cur.desc)}</p>
              ${
                canClaimKill
                  ? `<button type="button" class="btn btn-accent btn-sm mt-xs" data-action="claim-bounty">交付领赏（+${cur.rewardSilver}两 / +${cur.rewardPotency}潜）</button>`
                  : `<p class="muted small-text">完成后即可领取悬赏酬劳。</p>`
              }
            </div>`
          : ""
      }
      <div class="modal-list">
        ${BOUNTY_TEMPLATES.map((b) => {
          const locked = d.power < b.minPower;
          return `
            <div class="modal-row">
              <div>
                <strong>${esc(b.name)}</strong>
                ${b.minPower ? `<span class="muted small-text">（建议战力 ${b.minPower}+）</span>` : ""}
                <p class="muted small-text">${esc(b.desc)}</p>
                <p class="muted small-text">酬劳：银两 +${b.rewardSilver} · 潜能 +${b.rewardPotency} · 正气 +${b.rewardKarma}</p>
              </div>
              <button type="button" class="btn btn-accent btn-sm" data-action="accept-bounty" data-bounty="${b.id}" ${
                cur || locked ? "disabled" : ""
              }>${locked ? "战力不足" : cur ? "已有委托" : "揭榜"}</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else if (modal.type === "arena") {
    title = `华岳论剑台 · 五重天榜（已通关 ${state.arenaTier} / 5 重）`;
    body = `
      <p class="muted small-text mb-sm">论剑属武林切磋，落败不损银两。每重首通皆有奇珍相赠！</p>
      <div class="modal-list">
        ${ARENA_TIERS.map((t) => {
          const unlocked = t.tier <= state.arenaTier + 1;
          const cleared = t.tier <= state.arenaTier;
          return `
            <div class="modal-row">
              <div>
                <strong>第 ${t.tier} 重 · ${esc(t.name)}</strong>
                ${cleared ? `<span class="badge badge-accent">已破关</span>` : ""}
                <p class="muted small-text">${esc(t.title)} · 气血 ${t.hp} · 首通赠【${esc(ITEMS[t.firstBonusItem]?.name || "")}】</p>
              </div>
              <button type="button" class="btn ${unlocked ? "btn-accent" : "btn-ghost"} btn-sm" data-action="start-arena" data-tier="${t.tier}" ${
                unlocked ? "" : "disabled"
              }>${unlocked ? (cleared ? "再战" : "登台挑战") : "未解锁"}</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else if (modal.type === "event") {
    const ev = modal.event;
    title = `江湖奇遇 · ${ev.title}`;
    body = `
      <p class="event-story">${esc(ev.text)}</p>
      <div class="event-choices">
        ${ev.choices
          .map(
            (c, idx) =>
              `<button type="button" class="btn btn-soft event-choice-btn" data-action="event-choice" data-idx="${idx}">${esc(c.label)}</button>`
          )
          .join("")}
      </div>
    `;
  } else if (modal.type === "save") {
    title = "存档管理 · 本地多槽与导入导出";
    const slots = listSlots();
    const backup = getPreLoadBackup();
    const code = exportSaveCode(state);
    body = `
      <p class="muted small-text mb-sm">所有存档保存在当前浏览器本地。读取存档前会自动留存一份「读档前备份」。</p>
      <div class="modal-list">
        ${slots
          .map(
            (s) => `
          <div class="modal-row">
            <div>
              <strong>档位 ${s.slot}</strong>
              ${
                s.meta
                  ? `<span class="badge">${esc(s.meta.name)}</span>
                     <p class="muted small-text">${esc(s.meta.sectName)} · ${esc(s.meta.realm)} · ${esc(s.meta.locationName)} · 第${s.meta.days}日 · ${formatTime(s.meta.savedAt)}</p>`
                  : `<p class="muted small-text">空存档槽</p>`
              }
            </div>
            <div class="row-btns">
              <button type="button" class="btn btn-accent btn-xs" data-action="save-slot" data-slot="${s.slot}">${s.meta ? "覆盖保存" : "保存"}</button>
              ${s.meta ? `<button type="button" class="btn btn-soft btn-xs" data-action="load-slot" data-slot="${s.slot}">读取</button>` : ""}
              ${s.meta ? `<button type="button" class="btn btn-ghost btn-xs" data-action="delete-slot" data-slot="${s.slot}">删除</button>` : ""}
            </div>
          </div>
        `
          )
          .join("")}
        ${
          backup
            ? `
          <div class="modal-row backup-row">
            <div>
              <strong>读档前自动备份</strong>
              <p class="muted small-text">${esc(backup.meta.name)} · ${esc(backup.meta.realm)} · ${esc(backup.meta.locationName)} · ${formatTime(backup.meta.savedAt)}</p>
            </div>
            <button type="button" class="btn btn-soft btn-xs" data-action="load-backup">恢复备份</button>
          </div>
        `
            : ""
        }
      </div>

      <div class="save-io-box">
        <h4 class="mini-title">跨设备存档码导出 / 导入</h4>
        <textarea id="save-code-box" class="save-textarea" rows="3" spellcheck="false">${esc(code)}</textarea>
        <div class="row-btns mt-xs">
          <button type="button" class="btn btn-soft btn-sm" data-action="copy-save">复制存档码</button>
          <button type="button" class="btn btn-soft btn-sm" data-action="download-save">下载 JSON 文件</button>
          <button type="button" class="btn btn-accent btn-sm" data-action="import-save">从上方文本框导入</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="new-game">重开江湖</button>
        </div>
      </div>
    `;
  } else if (modal.type === "ending") {
    const ending = getEndingInfo(state);
    title = "江湖传记 · 结局达成";
    body = `
      <div class="ending-card">
        <div class="badge badge-accent">${esc(ending.subtitle)}</div>
        <h2>${esc(ending.title)}</h2>
        <p>${esc(ending.desc)}</p>
        <div class="stat-grid-2 mt-sm">
          <div class="kv-row"><span>大侠名讳</span><strong>${esc(state.name)}</strong></div>
          <div class="kv-row"><span>所属门派</span><strong>${esc(d.sectInfo.name)}</strong></div>
          <div class="kv-row"><span>武学境界</span><strong>${esc(d.realm)}（战力 ${d.power}）</strong></div>
          <div class="kv-row"><span>历练春秋</span><strong>${state.days} 日 · ${state.age} 岁</strong></div>
          <div class="kv-row"><span>华岳论剑</span><strong>第 ${state.arenaTier} 重</strong></div>
          <div class="kv-row"><span>江湖声望</span><strong>${esc(d.karmaLabel)}</strong></div>
        </div>
        <div class="row-btns mt-sm">
          <button type="button" class="btn btn-accent" data-action="close-modal">继续闯荡江湖</button>
          <button type="button" class="btn btn-ghost" data-action="new-game">开启新的人生</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="modal-backdrop" data-action="backdrop-close" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-box">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          ${modal.type !== "event" ? `<button type="button" class="btn btn-ghost btn-xs" data-action="close-modal">关闭</button>` : ""}
        </div>
        <div class="modal-body">${body}</div>
      </div>
    </div>
  `;
}

function renderTitleScreen(uiState) {
  const { draft, hasAutoSave, isDark, toast } = uiState;
  const origin = ORIGINS.find((o) => o.id === draft.originId) || ORIGINS[0];
  const slots = listSlots().filter((s) => s.meta);

  return `
    <div class="title-page">
      <header class="title-topbar">
        <a class="back-hub" href="../">← Play Hub</a>
        <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-theme" aria-pressed="${isDark ? "true" : "false"}">${isDark ? "浅色模式" : "深色模式"}</button>
      </header>

      <main class="title-main">
        <section class="title-hero">
          <div class="seal-mark" aria-hidden="true">墨</div>
          <h1>墨韵江湖</h1>
          <p class="title-sub">致敬经典《英雄坛说》的现代极简武侠开放世界 RPG。自平安镇起步，读书拜师、打坐练武、行侠跑环、论剑华岳，揭开黑风崖玄冥暗潮。</p>
          ${
            hasAutoSave
              ? `<div class="continue-row">
                  <button type="button" class="btn btn-accent btn-lg" data-action="continue-auto">继续上次江湖之旅 →</button>
                </div>`
              : ""
          }
        </section>

        <section class="card create-card">
          <h2>初入江湖 · 创立侠客</h2>
          <div class="form-row">
            <label for="hero-name-input">侠客名讳</label>
            <div class="name-input-wrap">
              <input id="hero-name-input" type="text" maxlength="12" value="${esc(draft.name)}" placeholder="输入你的江湖名号" />
              <button type="button" class="btn btn-soft btn-sm" data-action="random-name">随机取名</button>
            </div>
          </div>

          <div class="form-row">
            <label>选择出身</label>
            <div class="origin-grid">
              ${ORIGINS.map(
                (o) => `
                <button type="button" class="origin-card ${o.id === origin.id ? "is-selected" : ""}" data-action="pick-origin" data-origin="${o.id}">
                  <div class="origin-head"><strong>${esc(o.name)}</strong><span class="badge">${esc(o.tag)}</span></div>
                  <p>${esc(o.desc)}</p>
                </button>
              `
              ).join("")}
            </div>
          </div>

          <div class="form-row">
            <div class="attr-head-row">
              <label>先天根骨四维（总和 70 点）</label>
              <button type="button" class="btn btn-ghost btn-xs" data-action="reroll-attrs">重随先天点数</button>
            </div>
            <div class="stat-grid-4">
              <div class="stat-box"><span>臂力（外功）</span><strong>${draft.attrs.str}</strong></div>
              <div class="stat-box"><span>身法（闪速）</span><strong>${draft.attrs.agi}</strong></div>
              <div class="stat-box"><span>根骨（气血）</span><strong>${draft.attrs.con}</strong></div>
              <div class="stat-box"><span>悟性（修习）</span><strong>${draft.attrs.int}</strong></div>
            </div>
          </div>

          <div class="create-foot">
            <button type="button" class="btn btn-accent btn-lg" data-action="start-new">踏入平安镇</button>
          </div>
        </section>

        ${
          slots.length
            ? `<section class="card saved-slots-preview">
                <h3>读取本地存档槽</h3>
                <div class="modal-list">
                  ${slots
                    .map(
                      (s) => `
                    <div class="modal-row">
                      <div>
                        <strong>档位 ${s.slot} · ${esc(s.meta.name)}</strong>
                        <p class="muted small-text">${esc(s.meta.sectName)} · ${esc(s.meta.realm)} · ${esc(s.meta.locationName)} · 第${s.meta.days}日</p>
                      </div>
                      <button type="button" class="btn btn-soft btn-sm" data-action="load-slot-title" data-slot="${s.slot}">读取</button>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </section>`
            : ""
        }
      </main>
      ${toast ? `<div class="toast is-visible" role="status">${esc(toast)}</div>` : ""}
    </div>
  `;
}
