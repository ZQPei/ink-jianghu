// 墨韵江湖 3.0 — 全屏游戏主入口（稳定 Canvas 挂载 + 快捷键 + 音效 + 局部 HUD 刷新）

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
  renderHudTopLeftHTML,
  renderHudTopRightHTML,
  renderHudBottomLeftHTML,
  renderHudBottomHTML,
  renderCombatShellHTML,
  renderCombatDynamicHTML,
  renderModalHTML,
} from "./ui/render.js";
import { WorldCanvasController } from "./ui/world_canvas.js";
import { CombatStageController } from "./ui/combat_canvas.js";
import { sound } from "./ui/audio.js";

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
  } catch {}
  ui.isDark = next === "dark";
  sound.playClick();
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
  nearNpcId: null,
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
    renderHudOnly();
  },
  onNearNpcChange: (npcId) => {
    ui.nearNpcId = npcId;
    if (ui.state && ui.shellMounted) {
      const d = computeDerived(ui.state);
      const bRoot = document.getElementById("hud-bottom-root");
      if (bRoot) bRoot.innerHTML = renderHudBottomHTML(ui.state, d, ui.nearNpcId, ui.isDark);
    }
  },
  onSelectNpc: (npcId) => {
    if (!ui.state) return;
    ui.modal = { type: "npc", npcId };
    render();
  },
  onOpenMinimap: () => {
    if (!ui.state) return;
    ui.modal = { type: "minimap" };
    render();
  },
  onPortal: (targetNode) => {
    if (!ui.state) return;
    const res = moveToLocation(ui.state, targetNode);
    if (res.ok) {
      worldCtrl.syncToLocation(ui.state.location, true);
      sound.playChime();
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

function escapeHtml(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderToastOnly() {
  const tRoot = document.getElementById("toast-root");
  if (tRoot) {
    tRoot.innerHTML = ui.toast ? `<div class="toast is-visible" role="status">${escapeHtml(ui.toast)}</div>` : "";
  } else if (!ui.state) {
    render();
  }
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

function renderHudOnly() {
  if (!ui.state || !ui.shellMounted) return;
  const d = computeDerived(ui.state);
  document.getElementById("hud-tl-root").innerHTML = renderHudTopLeftHTML(ui.state, d, ui.isDark);
  document.getElementById("hud-tr-root").innerHTML = renderHudTopRightHTML(ui.state, d, ui.isDark);
  document.getElementById("hud-bl-root").innerHTML = renderHudBottomLeftHTML(ui.state);
  document.getElementById("hud-bottom-root").innerHTML = renderHudBottomHTML(ui.state, d, ui.nearNpcId, ui.isDark);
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
  renderHudOnly();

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

  document.getElementById("modal-root").innerHTML = renderModalHTML(ui.state, d, ui.modal, ui.isDark);
  renderToastOnly();
}

function handleAction(action, el) {
  if (action === "toggle-theme") {
    toggleTheme();
    return;
  }
  if (action === "toggle-mute") {
    sound.toggleMute();
    renderHudOnly();
    return;
  }

  if (!ui.state) {
    if (action === "continue-auto") {
      const loaded = loadAuto();
      if (loaded) {
        sound.playChime();
        ui.state = loaded;
        showToast(`欢迎重返墨韵江湖，${loaded.name}！`);
        render();
      }
      return;
    }
    if (action === "random-name") {
      sound.playClick();
      ui.draft.name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
      render();
      return;
    }
    if (action === "pick-origin") {
      const o = ORIGINS.find((x) => x.id === el.dataset.origin);
      if (o) {
        sound.playClick();
        ui.draft.originId = o.id;
        ui.draft.attrs = { ...o.stats };
        render();
      }
      return;
    }
    if (action === "reroll-attrs") {
      sound.playClick();
      const o = ORIGINS.find((x) => x.id === ui.draft.originId) || ORIGINS[0];
      ui.draft.attrs = randomDraftAttrs(o);
      render();
      return;
    }
    if (action === "start-new") {
      sound.playChime();
      const o = ORIGINS.find((x) => x.id === ui.draft.originId) || ORIGINS[0];
      ui.state = createInitialState({
        name: ui.draft.name,
        origin: o,
        attrs: ui.draft.attrs,
      });
      persist();
      showToast("踏入平安镇！点击地面或人物自由漫步，按 WASD 亦可移动。");
      render();
      return;
    }
    if (action === "load-slot-title") {
      const slotNum = Number(el.dataset.slot);
      const found = listSlots().find((s) => s.slot === slotNum);
      if (found?.state) {
        sound.playChime();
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

  if (action === "open-panel") {
    sound.playClick();
    ui.modal = { type: "panel", tab: el.dataset.panel || "character" };
    render();
    return;
  }
  if (action === "open-npc") {
    sound.playClick();
    ui.modal = { type: "npc", npcId: el.dataset.npc };
    render();
    return;
  }
  if (action === "open-modal") {
    sound.playClick();
    ui.modal = { type: el.dataset.modal };
    render();
    return;
  }
  if (action === "close-modal" || action === "backdrop-close") {
    if (ui.modal && ui.modal.type !== "event") {
      sound.playClick();
      ui.modal = null;
      render();
    }
    return;
  }

  if (action === "move" || action === "portal-jump") {
    const targetId = el.dataset.target;
    sound.playChime();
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
    sound.playClick();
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
    if (res.ok && (id.startsWith("work_") || id === "train_dummy")) sound.playCoin();
    if (res.ok && (id === "meditate" || id === "inn_rest" || id === "heal_clinic")) sound.playChime();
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
    sound.playClick();
    const npcId = el.dataset.npc;
    const res = talkToNpc(s, npcId);
    ui.modal = { type: "npc", npcId, reply: res.msg };
    persist();
    render();
    return;
  }
  if (action === "open-shop") {
    sound.playClick();
    ui.modal = { type: "shop", npcId: el.dataset.npc };
    render();
    return;
  }
  if (action === "open-teach") {
    sound.playClick();
    ui.modal = { type: "teach", npcId: el.dataset.npc };
    render();
    return;
  }
  if (action === "join-sect") {
    const res = joinSect(s, el.dataset.sect);
    if (res.ok) sound.playChime();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "hermit-wine") {
    const res = giveHermitWine(s);
    if (res.ok) sound.playChime();
    showToast(res.msg);
    persist();
    render();
    return;
  }

  if (action === "start-combat") {
    sound.playSlash(false);
    ui.modal = null;
    ui.combat = createCombatSession(s, { npcId: el.dataset.npc });
    render();
    return;
  }
  if (action === "start-arena") {
    const tierNum = Number(el.dataset.tier);
    const tierObj = ARENA_TIERS.find((t) => t.tier === tierNum);
    if (tierObj) {
      sound.playSlash(true);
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
    sound.playClick();
    const justBeatBoss = ui.combat?.npcId === "boss_ye_wuhen" && ui.combat?.outcome === "win" && !s.flags.ending_seen;
    const lostBattle = ui.combat?.outcome === "lose" && (ui.combat?.mode === "battle" || ui.combat?.mode === "boss");
    ui.combat = null;
    if (lostBattle) worldCtrl.syncToLocation(s.location, true);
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
    if (res.ok) sound.playCoin();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "learn-skill") {
    const res = learnSkillFromNpc(s, el.dataset.npc, el.dataset.skill, Number(el.dataset.times || 1));
    if (res.ok) sound.playChime();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "self-practice") {
    const res = selfPracticeSkill(s, el.dataset.skill);
    if (res.ok) sound.playChime();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "equip-skill") {
    sound.playClick();
    equipSkill(s, el.dataset.skill);
    persist();
    render();
    return;
  }
  if (action === "use-item") {
    const res = useOrEquipItem(s, el.dataset.item);
    if (res.ok) sound.playChime();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "sell-item") {
    const res = sellItem(s, el.dataset.item);
    if (res.ok) sound.playCoin();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "unequip") {
    sound.playClick();
    unequipSlot(s, el.dataset.slot);
    persist();
    render();
    return;
  }

  if (action === "accept-bounty") {
    const res = acceptBounty(s, el.dataset.bounty);
    if (res.ok) {
      sound.playChime();
      ui.modal = null;
    }
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "claim-bounty") {
    const res = claimKillBounty(s);
    if (res.ok) sound.playCoin();
    showToast(res.msg);
    persist();
    render();
    return;
  }
  if (action === "abandon-bounty") {
    sound.playClick();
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
      sound.playChime();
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
    if (existing && !window.confirm(`确定覆盖档位 ${slotNum}（${existing.name} · ${existing.realm}）吗？`)) return;
    saveToSlot(slotNum, s);
    sound.playCoin();
    showToast(`已保存至档位 ${slotNum}。`);
    render();
    return;
  }
  if (action === "load-slot") {
    const slotNum = Number(el.dataset.slot);
    const target = listSlots().find((x) => x.slot === slotNum);
    if (!target?.state) return;
    if (!window.confirm(`读取档位 ${slotNum}（${target.meta.name}）前，当前进度将自动存入「读档前备份」。确认读取？`)) return;
    savePreLoadBackup(s);
    ui.state = target.state;
    ui.modal = null;
    ui.combat = null;
    worldCtrl.syncToLocation(ui.state.location, true);
    persist();
    sound.playChime();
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
    sound.playChime();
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
    if (!window.confirm(`确认导入存档「${res.state.name}」（第 ${res.state.days} 日）？当前进度将先存入读档前备份。`)) return;
    savePreLoadBackup(s);
    ui.state = res.state;
    ui.modal = null;
    worldCtrl.syncToLocation(ui.state.location, true);
    persist();
    sound.playChime();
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

// 游戏全局快捷键（C人物 K武学 B行囊 Q江湖 M舆图 L见闻 Esc关闭 1-4出招）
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
    sound.playClick();
    ui.modal = null;
    render();
    return;
  }

  if (ui.modal?.type === "event") return;

  const k = ev.key.toLowerCase();
  const panelKeyMap = { c: "character", k: "skills", b: "bag", q: "quests", l: "log" };
  if (panelKeyMap[k]) {
    ev.preventDefault();
    sound.playClick();
    const want = panelKeyMap[k];
    if (ui.modal?.type === "panel" && ui.modal.tab === want) ui.modal = null;
    else ui.modal = { type: "panel", tab: want };
    render();
    return;
  }
  if (k === "m") {
    ev.preventDefault();
    sound.playClick();
    ui.modal = ui.modal?.type === "minimap" ? null : { type: "minimap" };
    render();
    return;
  }
  if (ev.key === "S" && ev.shiftKey) {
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
