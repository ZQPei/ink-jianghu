// 墨韵江湖 — 应用主入口、交互控制、键盘快捷键与主题同步

import { LOCATIONS } from "./data/world.js";
import { ARENA_TIERS } from "./data/npcs.js";
import { ORIGINS, RANDOM_NAMES } from "./data/events.js";
import {
  createInitialState,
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
import { renderApp } from "./ui/render.js";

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
  // 在出身基准上做轻微随机波动，保证总和为 70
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

function showToast(msg) {
  if (!msg) return;
  ui.toast = msg;
  if (ui.toastTimer) clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    ui.toast = "";
    render();
  }, 2600);
}

function persist() {
  if (ui.state) {
    saveAuto(ui.state);
    ui.hasAutoSave = true;
  }
}

function render() {
  appEl.innerHTML = renderApp(ui);
  // 保持捏人输入框绑定
  const nameInput = document.getElementById("hero-name-input");
  if (nameInput) {
    nameInput.addEventListener("input", (e) => {
      ui.draft.name = e.target.value;
    });
  }
}

function handleAction(action, el) {
  // 全局动作
  if (action === "toggle-theme") {
    toggleTheme();
    return;
  }

  // 标题界面动作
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
      showToast(`踏入平安镇，一段江湖传奇就此展开！`);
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

  // 导航与弹窗开关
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

  // 地图移动
  if (action === "move") {
    const res = moveToLocation(s, el.dataset.target);
    if (!res.ok) {
      showToast(res.msg);
    } else if (res.randomEvent) {
      ui.modal = { type: "event", event: res.randomEvent };
    }
    persist();
    render();
    return;
  }

  // 地点场景动作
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
    if (res.randomEvent) {
      ui.modal = { type: "event", event: res.randomEvent };
    } else if (res.msg) {
      showToast(res.msg);
    }
    persist();
    render();
    return;
  }

  // NPC 交互
  if (action === "npc-talk") {
    const res = talkToNpc(s, el.dataset.npc);
    if (res.msg) showToast(res.msg);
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

  // 战斗系统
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
    ui.combat = null;
    if (justBeatBoss) {
      s.flags.ending_seen = true;
      ui.modal = { type: "ending" };
    }
    persist();
    render();
    return;
  }

  // 商店、请教、武学与物品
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

  // 悬赏与奇遇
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

  // 存档管理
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

// 统一事件委托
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

// 全局快捷键（方向键 / WASD 移动，战斗 1~4，S 存档，Esc 关闭弹窗）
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

  if (ui.modal) return;

  const dirKeyMap = {
    ArrowUp: "north",
    w: "north",
    W: "north",
    ArrowDown: "south",
    s: "south",
    ArrowLeft: "west",
    a: "west",
    A: "west",
    ArrowRight: "east",
    d: "east",
    D: "east",
  };

  if (ev.key === "S" && ev.shiftKey) {
    ui.modal = { type: "save" };
    render();
    return;
  }

  const dir = dirKeyMap[ev.key];
  if (dir) {
    const curLoc = LOCATIONS[ui.state.location];
    const nextId = curLoc?.exits?.[dir];
    if (nextId) {
      ev.preventDefault();
      const res = moveToLocation(ui.state, nextId);
      if (res.randomEvent) ui.modal = { type: "event", event: res.randomEvent };
      persist();
      render();
    }
  }
});

systemTheme.addEventListener("change", () => {
  if (!rootEl.dataset.theme) {
    ui.isDark = systemTheme.matches;
    render();
  }
});

render();
