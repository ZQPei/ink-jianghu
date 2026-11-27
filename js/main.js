// 墨韵江湖 — 应用主入口（局部 DOM 刷新 + 60fps 2D 世界与战斗舞台驱动）

import { ARENA_TIERS } from "./data/npcs.js";
import { ORIGINS, RANDOM_NAMES } from "./data/events.js";
import {
  createInitialState,
  computeDerived,
  loadAuto,
  saveAuto,
  saveToSlot,
  listSlots,
  deleteSlot,
  savePreLoadBackup,
  getPreLoadBackup,
  importSaveCode,
  exportSaveCode,
} from "./engine/state.js";
import { createCombatSession, performCombatTurn } from "./engine/combat.js";
import {
  moveToLocation,
  resolveEventChoice,
  performLocationAction,
  talkToNpc,
  giveHermitWine,
  joinSect,
  learnSkillFromNpc,
  selfPracticeSkill,
  equipSkill,
  buyItem,
  sellItem,
  useOrEquipItem,
  unequipSlot,
  acceptBounty,
  claimKillBounty,
  abandonBounty,
} from "./engine/actions.js";
import {
  renderTitleScreenHTML,
  renderGameShellHTML,
  renderTopBarHTML,
  renderWorldHeadHTML,
  renderLocationHTML,
  renderSideColumnHTML,
  renderMobileNavHTML,
  renderCombatShellHTML,
  renderCombatDynamicHTML,
  renderModalHTML,
} from "./ui/render.js";
import { WorldCanvasController } from "./ui/world_canvas.js";
import { CombatStageController } from "./ui/combat_canvas.js";

const THEME_STORAGE_KEY = "play-hub-theme";
const rootEl = document.documentElement;
const appEl = document.getElementById("app");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

function getIsDark() {
  return (rootEl.dataset.theme ?? (systemTheme.matches ? "dark" : "light")) === "dark";
}

function toggleTheme() {
  const next = getIsDark() ? "light" : "dark";
  rootEl.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // ignore
  }
  ui.isDark = next === "dark";
  render();
}

function randomDraftAttrs(origin) {
  const base = { ...origin.stats };
  const keys = ["str", "agi", "con", "int"];
  for (let i = 0; i < 4; i++) {
    const a = keys[Math.floor(Math.random() * 4)];
    const b = keys[Math.floor(Math.random() * 4)];
    if (a !== b && base[a] > 11 && base[b] < 27) {
      base[a] -= 1;
      base[b] += 1;
    }
  }
  return base;
}

const initialAuto = loadAuto();

const ui = {
  state: null,
  shellMounted: false,
  combatMounted: false,
  hasAutoSave: Boolean(initialAuto),
  isDark: getIsDark(),
  activeTab: "character",
  mobileView: "explore",
  modal: null,
  combat: null,
  toast: "",
  toastTimer: null,
  draft: {
    name: RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)],
    originId: ORIGINS[0].id,
    attrs: { ...ORIGINS[0].stats },
  },
};

const combatStage = new CombatStageController();

const worldCtrl = new WorldCanvasController({
  getState: () => ui.state,
  getIsDark: () => ui.isDark,
  isBlocked: () => Boolean(ui.modal || (ui.combat && ui.combat.active)),
  onEnterZone: (zoneId) => {
    if (!ui.state || ui.state.location === zoneId) return;
    ui.state.location = zoneId;
    ui.state.visited[zoneId] = true;
    persist();
    render();
  },
  onSelectNpc: (npcId) => {
    if (!ui.state) return;
    ui.modal = { type: "npc", npcId };
    render();
  },
  onPortal: (targetNode) => {
    if (!ui.state) return;
    const res = moveToLocation(ui.state, targetNode);
    if (res.ok) {
      worldCtrl.syncToLocation(ui.state.location, true);
      if (res.randomEvent) ui.modal = { type: "event", event: res.randomEvent };
      persist();
      render();
    }
  },
});

function showToast(msg) {
  if (!msg) return;
  ui.toast = msg;
  if (ui.toastTimer) clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    ui.toast = "";
    renderToastOnly();
  }, 2600);
}

function renderToastOnly() {
  const tRoot = document.getElementById("toast-root");
  if (tRoot) {
    tRoot.innerHTML = ui.toast ? `<div class="toast is-visible" role="status">${escapeHtml(ui.toast)}</div>` : "";
  } else if (!ui.state) {
    render();
  }
}

function escapeHtml(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function persist() {
  if (ui.state) {
    saveAuto(ui.state);
    ui.hasAutoSave = true;
  }
}

function bindTouchDpad() {
  const pad = appEl.querySelector(".touch-dpad");
  if (!pad || pad.dataset.bound) return;
  pad.dataset.bound = "1";

  const stop = () => worldCtrl.setDpad(0, 0);
  pad.addEventListener("pointerdown", (ev) => {
    const btn = ev.target.closest("[data-dpad]");
    if (!btn) return;
    ev.preventDefault();
    const [dx, dy] = btn.dataset.dpad.split(",").map(Number);
    worldCtrl.setDpad(dx, dy);
  });
  pad.addEventListener("pointerup", stop);
  pad.addEventListener("pointercancel", stop);
  pad.addEventListener("pointerleave", stop);
}

function render() {
  if (!ui.state) {
    worldCtrl.unmount();
    combatStage.unmount();
    ui.shellMounted = false;
    ui.combatMounted = false;
    appEl.innerHTML = renderTitleScreenHTML(ui);
    const nameInput = document.getElementById("hero-name-input");
    if (nameInput) {
      nameInput.addEventListener("input", (e) => {
        ui.draft.name = e.target.value;
      });
    }
    return;
  }

  if (!ui.shellMounted) {
    appEl.innerHTML = renderGameShellHTML();
    ui.shellMounted = true;
    const worldCanvas = document.getElementById("world-stage-canvas");
    worldCtrl.syncToLocation(ui.state.location, true);
    worldCtrl.mount(worldCanvas);
    bindTouchDpad();
  } else {
    worldCtrl.syncToLocation(ui.state.location, false);
  }

  const d = computeDerived(ui.state);

  const wsRoot = document.getElementById("workspace-root");
  if (wsRoot) {
    wsRoot.className = `workspace mobile-view-${ui.mobileView}`;
  }

  document.getElementById("topbar-root").innerHTML = renderTopBarHTML(ui.state, d, ui.isDark);
  document.getElementById("world-head-root").innerHTML = renderWorldHeadHTML(ui.state);
  document.getElementById("location-root").innerHTML = renderLocationHTML(ui.state, d);
  document.getElementById("side-root").innerHTML = renderSideColumnHTML(ui.state, d, ui.activeTab);
  document.getElementById("mobile-nav-root").innerHTML = renderMobileNavHTML(ui.mobileView);

  // 稳定挂载/刷新战斗弹窗（不破坏战斗舞台 Canvas）
  const combatRoot = document.getElementById("combat-root");
  if (ui.combat && ui.combat.active) {
    if (!ui.combatMounted) {
      combatRoot.innerHTML = renderCombatShellHTML();
      ui.combatMounted = true;
      const cCanvas = document.getElementById("combat-stage-canvas");
      combatStage.lastLogCount = 0;
      combatStage.mount(cCanvas, () => ({ state: ui.state, combat: ui.combat, isDark: ui.isDark }));
    }
    const { headHtml, bodyHtml } = renderCombatDynamicHTML(ui.state, ui.combat);
    document.getElementById("combat-head-root").innerHTML = headHtml;
    document.getElementById("combat-body-root").innerHTML = bodyHtml;
  } else if (ui.combatMounted) {
    combatStage.unmount();
    combatRoot.innerHTML = "";
    ui.combatMounted = false;
  }

  document.getElementById("modal-root").innerHTML = renderModalHTML(ui.state, d, ui.modal);
  renderToastOnly();
}

function handleAction(action, el) {
  if (action === "toggle-theme") {
    toggleTheme();
    return;
  }

  if (!ui.state) {
    if (action === "continue-auto") {
      const loaded = loadAuto();
      if (loaded) {
        ui.state = loaded;
        showToast(`欢迎回到墨韵江湖，${loaded.name}！`);
        render();
      }
      return;
    }
    if (action === "random-name") {
      ui.draft.name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
      render();
      return;
    }
    if (action === "pick-origin") {
      const o = ORIGINS.find((x) => x.id === el.dataset.origin);
      if (o) {
        ui.draft.originId = o.id;
        ui.draft.attrs = { ...o.stats };
        render();
      }
      return;
    }
    if (action === "reroll-attrs") {
      const o = ORIGINS.find((x) => x.id === ui.draft.originId) || ORIGINS[0];
      ui.draft.attrs = randomDraftAttrs(o);
      render();
      return;
    }
    if (action === "start-new") {
      const o = ORIGINS.find((x) => x.id === ui.draft.originId) || ORIGINS[0];
      ui.state = createInitialState({
        name: ui.draft.name,
        origin: o,
        attrs: ui.draft.attrs,
      });
      persist();
      showToast("踏入平安镇！点击地面、NPC 或按 WASD 自由漫步江湖。");
      render();
      return;
    }
    if (action === "load-slot-title") {
      const slotNum = Number(el.dataset.slot);
      const found = listSlots().find((s) => s.slot === slotNum);
      if (found?.state) {
        ui.state = found.state;
        persist();
        showToast(`已读取档位 ${slotNum}：${found.state.name}`);
        render();
      }
      return;
    }
    return;
  }

  const s = ui.state;

  if (action === "tab") {
    ui.activeTab = el.dataset.tab;
    ui.mobileView = "panel";
    render();
    return;
  }
  if (action === "mobile-view") {
    ui.mobileView = el.dataset.view;
    render();
    return;
  }
  if (action === "open-modal") {
    ui.modal = { type: el.dataset.modal };
    render();
    return;
  }
  if (action === "close-modal") {
    ui.modal = null;
    render();
    return;
  }
  if (action === "backdrop-close") {
    if (ui.modal && ui.modal.type !== "event") {
      ui.modal = null;
      render();
    }
    return;
  }

  // 舆图快传或跨区域切换
  if (action === "move" || action === "portal-jump") {
    const targetId = el.dataset.target;
    if (action === "portal-jump") {
      s.location = targetId;
      s.visited[targetId] = true;
      worldCtrl.syncToLocation(targetId, true);
      ui.modal = null;
      showToast(targetId === "south_road" ? "踏出平安南门，步入九州江湖！" : "回到平安镇。");
      persist();
      render();
      return;
    }
    const res = moveToLocation(s, targetId);
    if (!res.ok) {
      showToast(res.msg);
    } else {
      worldCtrl.syncToLocation(s.location, true);
      ui.modal = res.randomEvent ? { type: "event", event: res.randomEvent } : null;
    }
    persist();
    render();
    return;
  }

  if (action === "loc-action") {
    const id = el.dataset.id;
    if (id === "bounty_board") {
      ui.modal = { type: "bounty" };
      render();
      return;
    }
    if (id === "arena_challenge") {
      ui.modal = { type: "arena" };
      render();
      return;
    }
    const res = performLocationAction(s, id);
    if (id === "travel_region" && res.ok) {
      worldCtrl.syncToLocation(s.location, true);
    }
    if (res.randomEvent) {
      ui.modal = { type: "event", event: res.randomEvent };
    } else if (res.msg) {
      showToast(res.msg);
    }
    persist();
    render();
    return;
  }

  if (action === "npc-talk") {
    const npcId = el.dataset.npc;
    const res = talkToNpc(s, npcId);
    if (ui.modal?.type === "npc" && ui.modal.npcId === npcId) {
      ui.modal = { ...ui.modal, reply: res.msg };
    } else if (res.msg) {
      showToast(res.msg);
    }
    persist();
    render();
    return;
  }
  if (action === "open-shop") {
    ui.modal = { type: "shop", npcId: el.dataset.npc };
    render();
    return;
  }
  if (action === "open-teach") {
    ui.modal = { type: "teach", npcId: el.dataset.npc };
    render();
    return;
  }
  if (action === "join-sect") {
    const res = joinSect(s, el.dataset.sect);
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "hermit-wine") {
    const res = giveHermitWine(s);
    showToast(res.msg);
    persist();
    render();
    return;
  }

  if (action === "start-combat") {
    ui.modal = null;
    ui.combat = createCombatSession(s, { npcId: el.dataset.npc });
    render();
    return;
  }
  if (action === "start-arena") {
    const tierNum = Number(el.dataset.tier);
    const tierObj = ARENA_TIERS.find((t) => t.tier === tierNum);
    if (tierObj) {
      ui.modal = null;
      ui.combat = createCombatSession(s, { arenaTierObj: tierObj });
      render();
    }
    return;
  }
  if (action === "combat-act") {
    if (ui.combat) {
      performCombatTurn(s, ui.combat, el.dataset.act);
      persist();
      render();
    }
    return;
  }
  if (action === "combat-item") {
    if (ui.combat) {
      performCombatTurn(s, ui.combat, "item", el.dataset.item);
      persist();
      render();
    }
    return;
  }
  if (action === "close-combat") {
    const justBeatBoss = ui.combat?.npcId === "boss_ye_wuhen" && ui.combat?.outcome === "win" && !s.flags.ending_seen;
    const lostBattle = ui.combat?.outcome === "lose" && (ui.combat?.mode === "battle" || ui.combat?.mode === "boss");
    ui.combat = null;
    if (lostBattle) {
      worldCtrl.syncToLocation(s.location, true);
    }
    if (justBeatBoss) {
      s.flags.ending_seen = true;
      ui.modal = { type: "ending" };
    }
    persist();
    render();
    return;
  }

  if (action === "buy-item") {
    const res = buyItem(s, el.dataset.shop, el.dataset.item);
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "learn-skill") {
    const res = learnSkillFromNpc(s, el.dataset.npc, el.dataset.skill, Number(el.dataset.times || 1));
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "self-practice") {
    const res = selfPracticeSkill(s, el.dataset.skill);
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "equip-skill") {
    equipSkill(s, el.dataset.skill);
    persist();
    render();
    return;
  }
  if (action === "use-item") {
    const res = useOrEquipItem(s, el.dataset.item);
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "sell-item") {
    const res = sellItem(s, el.dataset.item);
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "unequip") {
    unequipSlot(s, el.dataset.slot);
    persist();
    render();
    return;
  }

  if (action === "accept-bounty") {
    const res = acceptBounty(s, el.dataset.bounty);
    showToast(res.msg);
    if (res.ok) ui.modal = null;
    persist();
    render();
    return;
  }
  if (action === "claim-bounty") {
    const res = claimKillBounty(s);
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "abandon-bounty") {
    abandonBounty(s);
    showToast("已放弃当前悬赏。");
    persist();
    render();
    return;
  }
  if (action === "event-choice") {
    if (ui.modal?.type === "event") {
      const res = resolveEventChoice(s, ui.modal.event, Number(el.dataset.idx));
      if (!res.ok) {
        showToast(res.msg);
        render();
        return;
      }
      ui.modal = null;
      showToast(res.resultText);
      persist();
      render();
    }
    return;
  }

  if (action === "save-slot") {
    const slotNum = Number(el.dataset.slot);
    const existing = listSlots().find((x) => x.slot === slotNum)?.meta;
    if (existing && !window.confirm(`确定覆盖档位 ${slotNum}（${existing.name} · ${existing.realm}）吗？`)) {
      return;
    }
    saveToSlot(slotNum, s);
    showToast(`已保存至档位 ${slotNum}。`);
    render();
    return;
  }
  if (action === "load-slot") {
    const slotNum = Number(el.dataset.slot);
    const target = listSlots().find((x) => x.slot === slotNum);
    if (!target?.state) return;
    if (!window.confirm(`读取档位 ${slotNum}（${target.meta.name}）前，当前进度将自动存入「读档前备份」。确认读取？`)) {
      return;
    }
    savePreLoadBackup(s);
    ui.state = target.state;
    ui.modal = null;
    ui.combat = null;
    worldCtrl.syncToLocation(ui.state.location, true);
    persist();
    showToast(`已读取档位 ${slotNum}。`);
    render();
    return;
  }
  if (action === "load-backup") {
    const b = getPreLoadBackup();
    if (!b?.state) return;
    if (!window.confirm(`确认恢复「读档前自动备份」（${b.meta.name}）？`)) return;
    ui.state = b.state;
    ui.modal = null;
    worldCtrl.syncToLocation(ui.state.location, true);
    persist();
    showToast("已恢复至读档前备份。");
    render();
    return;
  }
  if (action === "delete-slot") {
    const slotNum = Number(el.dataset.slot);
    if (!window.confirm(`确认删除档位 ${slotNum} 的存档吗？`)) return;
    deleteSlot(slotNum);
    showToast(`已删除档位 ${slotNum}。`);
    render();
    return;
  }
  if (action === "copy-save") {
    const box = document.getElementById("save-code-box");
    const text = box ? box.value : exportSaveCode(s);
    navigator.clipboard?.writeText(text).then(
      () => showToast("存档码已复制到剪贴板！"),
      () => showToast("请手动选中文本框内容复制。")
    );
    return;
  }
  if (action === "download-save") {
    const blob = new Blob([JSON.stringify({ version: 1, state: s }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ink-jianghu-${s.name}-day${s.days}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出 JSON 存档文件。");
    return;
  }
  if (action === "import-save") {
    const box = document.getElementById("save-code-box");
    const raw = box ? box.value : "";
    const res = importSaveCode(raw);
    if (!res.ok) {
      showToast(res.error);
      render();
      return;
    }
    if (!window.confirm(`确认导入存档「${res.state.name}」（第 ${res.state.days} 日）？当前进度将先存入读档前备份。`)) {
      return;
    }
    savePreLoadBackup(s);
    ui.state = res.state;
    ui.modal = null;
    worldCtrl.syncToLocation(ui.state.location, true);
    persist();
    showToast(`成功导入存档「${res.state.name}」！`);
    render();
    return;
  }
  if (action === "new-game") {
    if (!window.confirm("确定返回标题画面创立新侠客吗？（当前进度已保留在自动存档与手动档位中）")) return;
    ui.state = null;
    ui.modal = null;
    ui.combat = null;
    render();
    return;
  }
}

appEl.addEventListener("click", (ev) => {
  const target = ev.target.closest("[data-action]");
  if (!target) return;
  if (target.dataset.action === "backdrop-close" && ev.target !== target) return;
  if (target.disabled) return;
  handleAction(target.dataset.action, target);
});

appEl.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" || ev.key === " ") {
    const target = ev.target.closest("[data-action][role='button']");
    if (target) {
      ev.preventDefault();
      handleAction(target.dataset.action, target);
    }
  }
});

// 战斗与弹窗快捷键（移动由 WorldCanvasController 60fps 持续处理）
document.addEventListener("keydown", (ev) => {
  if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
  if (!ui.state) return;

  if (ui.combat && ui.combat.active) {
    if (ui.combat.finished && (ev.key === "Enter" || ev.key === "Escape" || ev.key === " ")) {
      ev.preventDefault();
      handleAction("close-combat", {});
      return;
    }
    if (!ui.combat.finished) {
      if (ev.key === "1") performCombatTurn(ui.state, ui.combat, "attack");
      else if (ev.key === "2") performCombatTurn(ui.state, ui.combat, "special");
      else if (ev.key === "3") performCombatTurn(ui.state, ui.combat, "guard");
      else if (ev.key === "4") performCombatTurn(ui.state, ui.combat, "flee");
      else return;
      persist();
      render();
    }
    return;
  }

  if (ev.key === "Escape" && ui.modal && ui.modal.type !== "event") {
    ui.modal = null;
    render();
    return;
  }

  if (ev.key === "S" && ev.shiftKey && !ui.modal) {
    ui.modal = { type: "save" };
    render();
  }
});

systemTheme.addEventListener("change", () => {
  if (!rootEl.dataset.theme) {
    ui.isDark = systemTheme.matches;
    render();
  }
});

render();
