// 墨韵江湖 3.0 — 全屏沉浸式国风游戏 HUD、古卷弹窗与标题画卷渲染器

import { REGIONS, LOCATIONS } from "../data/world.js";
import { SKILLS } from "../data/skills.js";
import { ITEMS, SHOPS } from "../data/items.js";
import { NPCS, ARENA_TIERS } from "../data/npcs.js";
import { ORIGINS, MAIN_QUEST_STEPS, BOUNTY_TEMPLATES, ACHIEVEMENTS } from "../data/events.js";
import { computeDerived, listSlots, getPreLoadBackup, exportSaveCode } from "../engine/state.js";
import { getSkillLearnCap, getUpgradeCost, getEndingInfo } from "../engine/actions.js";
import { renderMapHTML } from "./map.js";
import { getPlayerVisual, getNpcVisual, renderPortraitDataURL } from "./sprites.js";
import { sound } from "./audio.js";

const portraitCache = new Map();

function getCachedPortrait(key, style, isDark) {
  const ck = `${key}:${isDark ? "d" : "l"}:${style.robe}:${style.prop}:${style.hat}`;
  if (!portraitCache.has(ck)) {
    portraitCache.set(ck, renderPortraitDataURL(style, isDark));
  }
  return portraitCache.get(ck);
}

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

// 全屏游戏壳（Canvas 永远挂载不销毁，HUD 浮层精准局部刷新）
export function renderGameShellHTML() {
  return `
    <div class="game-viewport">
      <canvas id="world-stage-canvas" class="fullscreen-world-canvas" aria-label="墨韵江湖 2D 水墨开放世界"></canvas>

      <div id="hud-tl-root" class="hud-layer hud-tl"></div>
      <div id="hud-tr-root" class="hud-layer hud-tr"></div>
      <div id="hud-bl-root" class="hud-layer hud-bl"></div>
      <div id="hud-bottom-root" class="hud-layer hud-bottom"></div>

      <div class="touch-dpad" aria-label="方向移动">
        <button type="button" class="dpad-btn dpad-up" data-dpad="0,-1" aria-label="向上走">↑</button>
        <button type="button" class="dpad-btn dpad-left" data-dpad="-1,0" aria-label="向左走">←</button>
        <button type="button" class="dpad-btn dpad-right" data-dpad="1,0" aria-label="向右走">→</button>
        <button type="button" class="dpad-btn dpad-down" data-dpad="0,1" aria-label="向下走">↓</button>
      </div>

      <div id="combat-root"></div>
      <div id="modal-root"></div>
      <div id="toast-root"></div>
    </div>
  `;
}

// 左上角 · 侠客玉牌 HUD
export function renderHudTopLeftHTML(state, d, isDark) {
  const pStyle = getPlayerVisual(state);
  const portrait = getCachedPortrait("player", pStyle, isDark);
  return `
    <div class="hero-plate glass-panel">
      <button type="button" class="avatar-ring" data-action="open-panel" data-panel="character" title="查看人物属性 (C)">
        <img src="${portrait}" alt="${esc(state.name)}" width="54" height="54" />
        <span class="realm-seal">${esc(d.realm.slice(0, 2))}</span>
      </button>
      <div class="hero-plate-info">
        <div class="hero-plate-head">
          <strong class="hero-name">${esc(state.name)}</strong>
          <span class="badge badge-sect">${esc(d.sectInfo.name)}</span>
          <span class="badge badge-realm hide-xs">${esc(d.realm)}</span>
          <span class="muted small-text hide-sm">第${state.days}日</span>
        </div>
        <div class="hero-bars">
          <div class="hud-bar-row" title="气血 ${state.hp}/${d.maxHp}">
            <span class="bar-tag tag-hp">血</span>
            <div class="bar"><div class="bar-fill fill-hp" style="width:${pct(state.hp, d.maxHp)}%"></div></div>
            <span class="bar-num">${state.hp}/${d.maxHp}</span>
          </div>
          <div class="hud-bar-row" title="内力 ${state.mp}/${d.maxMp}">
            <span class="bar-tag tag-mp">内</span>
            <div class="bar"><div class="bar-fill fill-mp" style="width:${pct(state.mp, d.maxMp)}%"></div></div>
            <span class="bar-num">${state.mp}/${d.maxMp}</span>
          </div>
        </div>
        <div class="hero-plate-foot">
          <span class="mini-stat" title="精力">精 <strong>${state.energy}</strong></span>
          <span class="mini-stat" title="饱食">饱 <strong>${state.hunger}</strong></span>
          <span class="mini-stat stat-gold" title="银两">银 <strong>${state.silver}</strong></span>
          <span class="mini-stat stat-pot" title="潜能">潜 <strong>${state.potency}</strong></span>
        </div>
      </div>
    </div>
  `;
}

// 右上角 · 区域卷标 + 工具栏 + 主线浮条
export function renderHudTopRightHTML(state, d, isDark) {
  const loc = d.locationInfo;
  const region = REGIONS[loc.region];
  const portalTarget = loc.region === "town" ? "south_road" : "south_gate";
  const portalLabel = loc.region === "town" ? "闯九州" : "回平安镇";
  const mainStepObj = MAIN_QUEST_STEPS[Math.min(state.mainStep, MAIN_QUEST_STEPS.length - 1)];

  return `
    <div class="tr-toolbar glass-panel">
      <div class="tr-loc">
        <span class="badge badge-region">${esc(region.name)}</span>
        <strong class="tr-loc-name">${esc(loc.name)}</strong>
      </div>
      <div class="tr-actions">
        <button type="button" class="btn btn-accent btn-xs" data-action="portal-jump" data-target="${portalTarget}">${portalLabel}</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="toggle-mute" title="${sound.muted ? "开启音效" : "静音"}">${sound.muted ? "静音" : "音效"}</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="toggle-theme">${isDark ? "宣纸" : "墨玉"}</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="open-modal" data-modal="save">存档</button>
        <a class="btn btn-ghost btn-xs hub-link" href="../" title="返回 Play Hub">主页</a>
      </div>
    </div>
    <button type="button" class="quest-tracker glass-panel" data-action="open-panel" data-panel="quests" title="查看主线与悬赏详情 (Q)">
      <span class="quest-dot"></span>
      <span class="quest-tracker-text"><strong>${esc(mainStepObj.title)}</strong> · ${esc(mainStepObj.goal)}</span>
    </button>
  `;
}

// 左下角 · 淡雅实时见闻气泡（最近 3 条）
export function renderHudBottomLeftHTML(state) {
  const recent = state.logs.slice(0, 3);
  return `
    <button type="button" class="live-feed glass-panel" data-action="open-panel" data-panel="log" title="点击展开完整江湖见闻录 (L)">
      ${recent
        .map(
          (l) => `
          <div class="feed-line log-${l.kind}">
            <span class="feed-time">${esc(l.time)}</span>
            <span class="feed-text">${esc(l.text)}</span>
          </div>
        `
        )
        .join("")}
    </button>
  `;
}

// 底部居中 · 情境交互胶囊 + 主功能卷轴 Dock
export function renderHudBottomHTML(state, d, nearNpcId, isDark) {
  const loc = d.locationInfo;
  const nearNpc = nearNpcId && NPCS[nearNpcId] ? NPCS[nearNpcId] : null;
  const nearPortrait = nearNpc ? getCachedPortrait(nearNpc.id, getNpcVisual(nearNpc.id), isDark) : "";

  const actionPills = (loc.actions || [])
    .map((act) => {
      const isPrimary = act.id === "bounty_board" || act.id === "arena_challenge" || act.id === "travel_region";
      return `<button type="button" class="btn ${isPrimary ? "btn-accent" : "btn-soft"} btn-sm" data-action="loc-action" data-id="${act.id}" title="${esc(act.desc)}">${esc(act.label)}</button>`;
    })
    .join("");

  const nearbyNpcPills = (loc.npcs || [])
    .filter((nid) => nid !== nearNpcId)
    .slice(0, 3)
    .map((nid) => {
      const n = NPCS[nid];
      if (!n) return "";
      return `<button type="button" class="btn btn-ghost btn-sm npc-quick-pill" data-action="open-npc" data-npc="${nid}">${esc(n.name)}</button>`;
    })
    .join("");

  return `
    <div class="bottom-stack">
      ${
        nearNpc
          ? `
          <div class="near-npc-bar glass-panel">
            <img class="near-avatar" src="${nearPortrait}" alt="" width="36" height="36" />
            <div class="near-meta">
              <strong>${esc(nearNpc.name)}</strong>
              <span class="muted small-text">${esc(nearNpc.title)}</span>
            </div>
            <div class="near-btns">
              ${renderNpcButtonsHTML(state, nearNpc.id)}
            </div>
          </div>
        `
          : ""
      }

      ${
        actionPills || nearbyNpcPills
          ? `<div class="context-bar glass-panel">
              <span class="context-loc-tag hide-xs">${esc(loc.name)}</span>
              ${actionPills}
              ${nearbyNpcPills}
            </div>`
          : ""
      }

      <nav class="dock glass-panel" aria-label="游戏功能菜单">
        <button type="button" class="dock-btn" data-action="open-panel" data-panel="character"><span class="dock-ic">侠</span><span>人物</span></button>
        <button type="button" class="dock-btn" data-action="open-panel" data-panel="skills"><span class="dock-ic">武</span><span>武学</span></button>
        <button type="button" class="dock-btn" data-action="open-panel" data-panel="bag"><span class="dock-ic">囊</span><span>行囊</span></button>
        <button type="button" class="dock-btn" data-action="open-panel" data-panel="quests"><span class="dock-ic">榜</span><span>江湖</span></button>
        <button type="button" class="dock-btn" data-action="open-modal" data-modal="minimap"><span class="dock-ic">图</span><span>舆图</span></button>
        <button type="button" class="dock-btn" data-action="open-panel" data-panel="log"><span class="dock-ic">录</span><span>见闻</span></button>
      </nav>
    </div>
  `;
}

export function renderNpcButtonsHTML(state, npcId) {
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
    const fightLabel = npc.combat.mode === "spar" ? "切磋" : npc.combat.mode === "boss" ? "终极决战" : "迎战";
    const lockedBoss = npc.id === "boss_ye_wuhen" && !state.inventory.xuanming_seal && !state.flags.boss_defeated;
    btns.push(
      `<button type="button" class="btn ${npc.combat.mode === "spar" ? "btn-soft" : "btn-danger"} btn-xs" data-action="start-combat" data-npc="${npcId}" ${
        lockedBoss ? 'disabled title="需先击败玄冥左右使夺取「玄冥铁令」"' : ""
      }>${lockedBoss ? "需玄冥铁令" : fightLabel}</button>`
    );
  }
  return btns.join("");
}

// 战斗弹窗外壳（含稳定大尺寸电影级战场 Canvas）
export function renderCombatShellHTML() {
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="武林交锋">
      <div class="modal-box combat-modal scroll-paper">
        <div id="combat-head-root" class="modal-head"></div>
        <div class="combat-stage-wrap">
          <canvas id="combat-stage-canvas" class="combat-canvas" aria-label="实时武侠对决动画"></canvas>
        </div>
        <div id="combat-body-root"></div>
      </div>
    </div>
  `;
}

export function renderCombatDynamicHTML(state, combat) {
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

  const headHtml = `
    <div>
      <span class="badge ${combat.mode === "spar" || combat.mode === "arena" ? "badge-accent" : "badge-danger"}">
        ${combat.mode === "spar" ? "点到为止 · 切磋" : combat.mode === "arena" ? "华岳论剑" : combat.mode === "boss" ? "终极决战" : "江湖死斗"}
      </span>
      <strong class="ml-sm">第 ${combat.round} 回合</strong>
    </div>
    ${combat.finished ? `<button type="button" class="btn btn-accent btn-sm" data-action="close-combat">收招离开</button>` : ""}
  `;

  const bodyHtml = `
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

      <div class="vs-divider">交锋</div>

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
  `;

  return { headHtml, bodyHtml };
}

function renderPanelContent(state, d, tab, isDark) {
  if (tab === "character") {
    const eqW = state.equipment.weapon ? ITEMS[state.equipment.weapon] : null;
    const eqA = state.equipment.armor ? ITEMS[state.equipment.armor] : null;
    const eqAcc = state.equipment.accessory ? ITEMS[state.equipment.accessory] : null;
    const portrait = getCachedPortrait("player", getPlayerVisual(state), isDark);

    return `
      <div class="panel-stack">
        <div class="char-banner">
          <img class="char-portrait-lg" src="${portrait}" alt="" width="76" height="76" />
          <div class="char-banner-mid">
            <h3>${esc(state.name)}</h3>
            <div class="row-btns mt-xs">
              <span class="badge badge-sect">${esc(d.sectInfo.name)}</span>
              <span class="badge badge-realm">${esc(d.realm)}</span>
              <span class="badge">${esc(d.karmaLabel)}（${state.karma}）</span>
            </div>
            <p class="muted small-text mt-xs">${state.age} 岁 · 闯荡第 ${state.days} 日 · 胜 ${state.stats.wins} 场 · 悬赏 ${state.bountyDoneCount} 次</p>
          </div>
          <div class="right-align">
            <div class="muted small-text">综合战力</div>
            <div class="power-num">${d.power}</div>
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
            ? `<div class="warn-tip">当前兵器与外功「${esc(d.atkSkill.name)}」（需${WEAPON_TYPE_LABEL[d.reqType]}）不契合，攻击威力降至 72%。</div>`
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
      </div>
    `;
  }

  if (tab === "skills") {
    const ownedIds = Object.keys(state.skills).filter((id) => state.skills[id] > 0 && SKILLS[id]);
    const order = { attack: 1, neigong: 2, qinggong: 3, basic: 4, literacy: 5 };
    ownedIds.sort((a, b) => (order[SKILLS[a].type] || 9) - (order[SKILLS[b].type] || 9));

    return `
      <div class="panel-stack">
        <div class="info-tip">悟性上限基准：<strong>${d.skillCapBase} 级</strong>（提升「读书识字」突破上限）。找师父请教比闭关自修更省潜能。</div>
        <div class="skill-list">
          ${ownedIds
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
                        : `<span class="muted small-text">往青云学堂请教</span>`
                    }
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  if (tab === "bag") {
    const entries = Object.entries(state.inventory).filter(([id, qty]) => qty > 0 && ITEMS[id]);
    if (!entries.length) return `<p class="muted">行囊空空如也，可前往铁铺、药堂或客栈采买。</p>`;
    return `
      <div class="panel-stack">
        ${entries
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
                    ${sellRefund ? `<button type="button" class="btn btn-ghost btn-xs" data-action="sell-item" data-item="${id}">典当 ${sellRefund}两</button>` : ""}
                  </div>
                </div>
                <p class="muted small-text">${esc(it.desc)}</p>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  if (tab === "log") {
    return `
      <div class="log-modal-list">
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
    `;
  }

  // quests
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
            ? `<h4>${esc(b.name)}</h4>
               <p>${esc(b.desc)}</p>
               <p class="muted small-text">酬劳：银两 +${b.rewardSilver}，潜能 +${b.rewardPotency}${b.type === "kill" ? ` · 进度 ${b.progress || 0}/${b.needCount}` : ""}</p>
               <div class="mt-xs"><button type="button" class="btn btn-ghost btn-xs" data-action="abandon-bounty">放弃委托</button></div>`
            : `<p class="muted small-text">暂无进行中的悬赏。可前往平安镇「镇公所」查看悬赏榜。</p>`
        }
      </div>

      <div>
        <h4 class="mini-title">江湖成就碑（${achUnlocked} / ${ACHIEVEMENTS.length}）</h4>
        <div class="ach-grid">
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

      ${state.flags.boss_defeated ? `<button type="button" class="btn btn-accent btn-sm" data-action="open-modal" data-modal="ending">重温江湖结局</button>` : ""}
    </div>
  `;
}

export function renderModalHTML(state, d, modal, isDark) {
  if (!modal) return "";
  let title = "";
  let body = "";
  let extraCls = "";

  if (modal.type === "panel") {
    const tab = modal.tab || "character";
    title = "江湖卷轴";
    extraCls = "drawer-modal";
    body = `
      <nav class="tab-bar scroll-tabs" role="tablist">
        <button type="button" class="tab-btn ${tab === "character" ? "is-active" : ""}" data-action="open-panel" data-panel="character">人物</button>
        <button type="button" class="tab-btn ${tab === "skills" ? "is-active" : ""}" data-action="open-panel" data-panel="skills">武学</button>
        <button type="button" class="tab-btn ${tab === "bag" ? "is-active" : ""}" data-action="open-panel" data-panel="bag">行囊</button>
        <button type="button" class="tab-btn ${tab === "quests" ? "is-active" : ""}" data-action="open-panel" data-panel="quests">江湖</button>
        <button type="button" class="tab-btn ${tab === "log" ? "is-active" : ""}" data-action="open-panel" data-panel="log">见闻</button>
      </nav>
      <div class="mt-sm">${renderPanelContent(state, d, tab, isDark)}</div>
    `;
  } else if (modal.type === "npc") {
    const npc = NPCS[modal.npcId];
    if (!npc) return "";
    const portrait = getCachedPortrait(npc.id, getNpcVisual(npc.id), isDark);
    title = `${npc.name} · ${npc.title}`;
    body = `
      <div class="npc-dialog-head">
        <img class="npc-portrait-lg" src="${portrait}" alt="${esc(npc.name)}" width="74" height="74" />
        <div>
          <p class="muted small-text">${esc(npc.desc)}</p>
          ${npc.combat ? `<span class="badge mt-xs">参考气血 ${npc.combat.hp}</span>` : ""}
        </div>
      </div>
      <div class="npc-quote">「${esc(modal.reply || npc.greeting)}」</div>
      <div class="npc-modal-actions">${renderNpcButtonsHTML(state, modal.npcId)}</div>
    `;
  } else if (modal.type === "minimap") {
    title = "九州舆图 · 轻功快传";
    extraCls = "minimap-modal";
    body = renderMapHTML(state);
  } else if (modal.type === "shop") {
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
      <div class="modal-box scroll-paper ${extraCls}">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          ${modal.type !== "event" ? `<button type="button" class="btn btn-ghost btn-xs" data-action="close-modal">关闭</button>` : ""}
        </div>
        <div class="modal-body">${body}</div>
      </div>
    </div>
  `;
}

export function renderTitleScreenHTML(uiState) {
  const { draft, hasAutoSave, isDark, toast } = uiState;
  const origin = ORIGINS.find((o) => o.id === draft.originId) || ORIGINS[0];
  const slots = listSlots().filter((s) => s.meta);
  const previewStyle = {
    robe: origin.id === "scholar" ? "#3b5968" : origin.id === "hunter" ? "#355e49" : origin.id === "smith" ? "#57433c" : "#2f5749",
    robeDark: "#1d2e26",
    inner: "#f2ede0",
    sash: "#a83d33",
    hair: "#1b1f1d",
    hat: origin.id === "scholar" ? "scholar" : origin.id === "hunter" ? "straw" : "band",
    prop: origin.id === "scholar" ? "fan" : origin.id === "hunter" ? "hidden" : origin.id === "smith" ? "blade" : "sword",
  };
  const previewPortrait = getCachedPortrait(`draft-${origin.id}`, previewStyle, isDark);

  return `
    <div class="title-page">
      <div class="title-ink-bg" aria-hidden="true"></div>
      <header class="title-topbar">
        <a class="back-hub" href="../">← Play Hub</a>
        <div class="row-btns">
          <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-theme">${isDark ? "宣纸浅色" : "墨玉深色"}</button>
        </div>
      </header>

      <main class="title-main">
        <section class="title-hero">
          <div class="seal-mark" aria-hidden="true">墨</div>
          <h1>墨韵江湖</h1>
          <p class="title-sub">全屏 2D 水墨开放世界武侠 RPG · 漫步平安镇与九州山河，寻访名宿拜师学艺、实时招式对决，重温经典武侠梦。</p>
          ${
            hasAutoSave
              ? `<div class="continue-row">
                  <button type="button" class="btn btn-accent btn-lg" data-action="continue-auto">续前缘 · 重返江湖 →</button>
                </div>`
              : ""
          }
        </section>

        <section class="card scroll-paper create-card">
          <div class="create-top">
            <img class="draft-portrait" src="${previewPortrait}" alt="侠客形象预览" width="76" height="76" />
            <div>
              <h2>初入江湖 · 创立侠客</h2>
              <p class="muted small-text">踏入平安镇后可用鼠标点击、WASD / 方向键自由漫步，与古镇百态人物互动。</p>
            </div>
          </div>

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
            <button type="button" class="btn btn-accent btn-lg" data-action="start-new">踏入平安镇 →</button>
          </div>
        </section>

        ${
          slots.length
            ? `<section class="card scroll-paper saved-slots-preview">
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
