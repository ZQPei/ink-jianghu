// 墨韵江湖 — 2D 可行走探索水墨世界引擎（平安镇 + 九州江湖）

import { LOCATIONS } from "../data/world.js";
import { NPCS } from "../data/npcs.js";
import { drawWuxiaCharacter, getPlayerVisual, getNpcVisual, roundRect } from "./sprites.js";

const WORLD_W = 1160;
const WORLD_H = 820;

// 每个地点的核心立足点、建筑外观与区域范围
export const WORLD_LAYOUTS = {
  town: {
    width: WORLD_W,
    height: WORLD_H,
    roads: [
      // 中央十字主街
      { x: 525, y: 185, w: 110, h: 565 }, // 南北主街
      { x: 180, y: 375, w: 800, h: 90 },  // 东西主街
      // 北环街
      { x: 250, y: 190, w: 660, h: 62 },
      // 南环街
      { x: 260, y: 585, w: 640, h: 64 },
      // 中心广场扩宽
      { x: 470, y: 340, w: 220, h: 160 },
      // 西郊竹林小径
      { x: 55, y: 392, w: 185, h: 54 },
    ],
    water: { x: 196, y: 30, w: 38, h: 760 }, // 城西清溪
    bridge: { x: 182, y: 388, w: 66, h: 62 }, // 通往西郊竹林木桥
    zones: {
      square: { x: 580, y: 430, radius: 130, spawnX: 580, spawnY: 445 },
      hall: { x: 580, y: 205, radius: 115, spawnX: 580, spawnY: 222 },
      bank: { x: 325, y: 205, radius: 110, spawnX: 325, spawnY: 222 },
      academy: { x: 835, y: 205, radius: 110, spawnX: 835, spawnY: 222 },
      pharmacy: { x: 325, y: 405, radius: 105, spawnX: 325, spawnY: 425 },
      inn: { x: 845, y: 405, radius: 115, spawnX: 845, spawnY: 425 },
      martial_hall: { x: 325, y: 605, radius: 115, spawnX: 325, spawnY: 615 },
      tailor: { x: 445, y: 720, radius: 95, spawnX: 460, spawnY: 668 },
      smithy: { x: 845, y: 605, radius: 115, spawnX: 845, spawnY: 615 },
      bamboo_grove: { x: 110, y: 418, radius: 110, spawnX: 120, spawnY: 418 },
      south_gate: { x: 580, y: 715, radius: 110, spawnX: 580, spawnY: 664 },
    },
    buildings: [
      { id: "bank", name: "通宝钱庄", x: 255, y: 78, w: 140, h: 96, roof: "#4e5d6b", sign: "钱庄", accent: "#c79a44" },
      { id: "hall", name: "镇公所", x: 495, y: 66, w: 170, h: 108, roof: "#364c45", sign: "镇公所", accent: "#b43c33", board: true },
      { id: "academy", name: "青云学堂", x: 765, y: 78, w: 145, h: 96, roof: "#3e5e56", sign: "学堂", accent: "#6d9c82" },
      { id: "pharmacy", name: "回春药堂", x: 258, y: 274, w: 134, h: 92, roof: "#386650", sign: "回春堂", accent: "#5ea87e" },
      { id: "inn", name: "悦来客栈", x: 775, y: 266, w: 150, h: 100, roof: "#6e4439", sign: "悦来客栈", accent: "#d96b43", lantern: true },
      { id: "martial_hall", name: "振威武馆", x: 252, y: 472, w: 146, h: 94, roof: "#4f443d", sign: "振威武馆", accent: "#b5523b", dummy: true },
      { id: "smithy", name: "百炼铁铺", x: 775, y: 474, w: 144, h: 94, roof: "#423c3b", sign: "百炼铁铺", accent: "#d96432", forge: true },
      { id: "tailor", name: "锦绣布庄", x: 300, y: 682, w: 132, h: 88, roof: "#6e4c60", sign: "锦绣布庄", accent: "#c77ea4" },
      { id: "south_gate", name: "平安南门", x: 515, y: 734, w: 130, h: 58, roof: "#47524b", sign: "平安南门", accent: "#2a6347", isGate: true },
    ],
    npcPositions: {
      storyteller: { x: 530, y: 396 },
      beggar_old: { x: 634, y: 400 },
      mayor: { x: 548, y: 204 },
      constable: { x: 618, y: 208 },
      scholar_gu: { x: 836, y: 202 },
      pawn_boss: { x: 325, y: 202 },
      innkeeper: { x: 822, y: 392 },
      wandering_swordsman: { x: 886, y: 404 },
      blacksmith: { x: 846, y: 594 },
      doctor_ping: { x: 325, y: 392 },
      coach_ping: { x: 304, y: 594 },
      sparring_disciple: { x: 368, y: 604 },
      tailor_lin: { x: 454, y: 716 },
      escort_captain: { x: 650, y: 696 },
      bandit_scout: { x: 96, y: 374 },
      drunken_hermit: { x: 102, y: 470 },
    },
    portalSpot: { x: 580, y: 726, targetNode: "south_road", label: "出南门 · 闯九州" },
  },

  jianghu: {
    width: WORLD_W,
    height: WORLD_H,
    roads: [
      // 中原主干官道（南驿 -> 嵩山 -> 黑风崖）
      { x: 538, y: 160, w: 84, h: 560 },
      // 东西大官道（青城 -> 江南驿 -> 逍遥谷）
      { x: 225, y: 476, w: 710, h: 72 },
      // 东西北线（血刀寨 -> 嵩山 -> 论剑台）
      { x: 225, y: 274, w: 710, h: 64 },
      // 西纵线（血刀 -> 青城 -> 唐门）
      { x: 225, y: 274, w: 72, h: 430 },
      // 东纵线（论剑台 -> 逍遥谷）
      { x: 865, y: 274, w: 72, h: 270 },
    ],
    water: { x: 0, y: 582, w: 1160, h: 42 }, // 江南碧江
    bridge: { x: 530, y: 572, w: 100, h: 62 }, // 江南渡桥
    zones: {
      south_road: { x: 580, y: 520, radius: 120, spawnX: 580, spawnY: 516 },
      qingcheng: { x: 260, y: 510, radius: 115, spawnX: 262, spawnY: 515 },
      tangmen: { x: 260, y: 705, radius: 110, spawnX: 262, spawnY: 694 },
      xiaoyao: { x: 900, y: 510, radius: 115, spawnX: 896, spawnY: 515 },
      songshan: { x: 580, y: 310, radius: 115, spawnX: 580, spawnY: 315 },
      xuedao: { x: 260, y: 310, radius: 115, spawnX: 262, spawnY: 315 },
      sword_peak: { x: 900, y: 310, radius: 115, spawnX: 896, spawnY: 315 },
      heifeng: { x: 580, y: 155, radius: 120, spawnX: 580, spawnY: 185 },
    },
    buildings: [
      { id: "heifeng", name: "玄冥殿", x: 492, y: 36, w: 176, h: 108, roof: "#2b2038", sign: "黑风崖 · 玄冥殿", accent: "#a84462", darkAura: true },
      { id: "xuedao", name: "血刀寨", x: 186, y: 158, w: 146, h: 98, roof: "#6e2624", sign: "血刀寨", accent: "#d94f38" },
      { id: "songshan", name: "嵩山禅院", x: 502, y: 176, w: 156, h: 94, roof: "#9c6d2c", sign: "嵩山禅院", accent: "#e3b859" },
      { id: "sword_peak", name: "华岳论剑台", x: 826, y: 162, w: 150, h: 96, roof: "#556873", sign: "华岳论剑台", accent: "#88c2cf", isArena: true },
      { id: "qingcheng", name: "青城剑派", x: 186, y: 366, w: 146, h: 96, roof: "#2a5e4e", sign: "青城剑派", accent: "#6bc29c" },
      { id: "xiaoyao", name: "逍遥谷", x: 826, y: 366, w: 148, h: 96, roof: "#286470", sign: "逍遥谷", accent: "#74c9d6" },
      { id: "tangmen", name: "唐门秘堡", x: 186, y: 636, w: 146, h: 86, roof: "#433159", sign: "唐门秘堡", accent: "#50b387" },
      { id: "south_road", name: "平安驿坊", x: 515, y: 716, w: 130, h: 58, roof: "#3e574a", sign: "返平安镇", accent: "#2a6347", isGate: true },
    ],
    npcPositions: {
      travel_merchant: { x: 525, y: 514 },
      highway_robber: { x: 642, y: 508 },
      master_qingcheng: { x: 230, y: 492 },
      elder_qingcheng: { x: 294, y: 500 },
      master_songshan: { x: 548, y: 296 },
      elder_songshan: { x: 616, y: 300 },
      master_xiaoyao: { x: 866, y: 492 },
      elder_xiaoyao: { x: 932, y: 500 },
      master_tangmen: { x: 232, y: 744 },
      elder_tangmen: { x: 294, y: 744 },
      master_xuedao: { x: 230, y: 286 },
      xuedao_raider: { x: 296, y: 294 },
      arena_keeper: { x: 866, y: 288 },
      nameless_monk: { x: 932, y: 296 },
      xuanming_guard: { x: 532, y: 170 },
      boss_ye_wuhen: { x: 626, y: 168 },
    },
    portalSpot: { x: 580, y: 706, targetNode: "south_gate", label: "← 返回平安镇" },
  },
};

function getQuestNpcTargets(state) {
  const targets = new Set();
  if (state.mainStep === 0) targets.add("doctor_ping");
  else if (state.mainStep === 1) targets.add("bandit_scout");
  else if (state.mainStep === 2 && !state.flags.reported_letter) targets.add("mayor");
  else if (state.mainStep === 3) targets.add("arena_keeper");
  else if (state.mainStep === 4) targets.add("xuanming_guard");
  else if (state.mainStep === 5) targets.add("boss_ye_wuhen");

  if (state.activeBounty) {
    if (state.activeBounty.type === "visit" && state.activeBounty.targetNpc) {
      targets.add(state.activeBounty.targetNpc);
    } else if (state.activeBounty.type === "kill") {
      if ((state.activeBounty.progress || 0) >= state.activeBounty.needCount) {
        targets.add("mayor");
      } else if (state.activeBounty.targetNpc) {
        targets.add(state.activeBounty.targetNpc);
      }
    }
  }
  return targets;
}

export class WorldCanvasController {
  constructor(callbacks) {
    this.cb = callbacks; // { getState, getIsDark, onEnterZone, onSelectNpc, onPortal, isBlocked }
    this.canvas = null;
    this.rafId = null;
    this.region = "town";
    this.player = { x: 580, y: 445, facing: 1, walkPhase: 0, moving: false };
    this.camera = { x: 580, y: 445 };
    this.keys = new Set();
    this.dpadDir = { dx: 0, dy: 0 };
    this.moveTarget = null; // { x, y, npcId?, portal? }
    this.ripples = [];
    this.leaves = Array.from({ length: 16 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      s: 0.5 + Math.random() * 0.8,
      p: Math.random() * Math.PI * 2,
    }));
    this.nearNpcId = null;
    this.lastTime = performance.now();
    this._bindGlobalKeys();
  }

  _bindGlobalKeys() {
    window.addEventListener("keydown", (ev) => {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
      if (this.cb.isBlocked()) return;
      const k = ev.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
        ev.preventDefault();
        this.keys.add(k);
        this.moveTarget = null;
      } else if ((k === " " || k === "enter") && this.nearNpcId) {
        ev.preventDefault();
        this.cb.onSelectNpc(this.nearNpcId);
      }
    });
    window.addEventListener("keyup", (ev) => {
      this.keys.delete(ev.key.toLowerCase());
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.dpadDir = { dx: 0, dy: 0 };
    });
  }

  setDpad(dx, dy) {
    this.dpadDir = { dx, dy };
    if (dx !== 0 || dy !== 0) this.moveTarget = null;
  }

  syncToLocation(locationId, forceTeleport = false) {
    const loc = LOCATIONS[locationId];
    if (!loc) return;
    const layout = WORLD_LAYOUTS[loc.region];
    const zone = layout?.zones?.[locationId];
    if (!zone) return;

    if (this.region !== loc.region || forceTeleport) {
      this.region = loc.region;
      this.player.x = zone.spawnX;
      this.player.y = zone.spawnY;
      this.camera.x = zone.spawnX;
      this.camera.y = zone.spawnY;
      this.moveTarget = null;
    }
  }

  mount(canvas) {
    if (this.canvas === canvas) return;
    this.canvas = canvas;
    canvas.addEventListener("pointerdown", (ev) => this.handlePointer(ev));
    if (!this.rafId) {
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
  }

  unmount() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas = null;
  }

  handlePointer(ev) {
    if (this.cb.isBlocked() || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = rect.width || 640;
    const cssH = rect.height || 380;
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;

    const camLeft = this.camera.x - cssW / 2;
    const camTop = this.camera.y - cssH / 2;
    const wx = camLeft + sx;
    const wy = camTop + sy;

    const layout = WORLD_LAYOUTS[this.region];

    // 1. 检查是否点中 NPC
    let clickedNpc = null;
    let bestDist = 36;
    for (const [nid, pos] of Object.entries(layout.npcPositions)) {
      const dist = Math.hypot(wx - pos.x, wy - (pos.y - 16));
      if (dist < bestDist) {
        bestDist = dist;
        clickedNpc = { id: nid, x: pos.x, y: pos.y };
      }
    }
    if (clickedNpc) {
      // 如果已经在 NPC 旁边直接打开互动，否则走过去
      if (Math.hypot(this.player.x - clickedNpc.x, this.player.y - clickedNpc.y) <= 72) {
        this.moveTarget = null;
        this.cb.onSelectNpc(clickedNpc.id);
      } else {
        this.moveTarget = { x: clickedNpc.x, y: clickedNpc.y + 24, npcId: clickedNpc.id };
        this.ripples.push({ x: clickedNpc.x, y: clickedNpc.y, born: performance.now(), color: "#d99b38" });
      }
      return;
    }

    // 2. 检查是否点中传送门
    if (layout.portalSpot && Math.hypot(wx - layout.portalSpot.x, wy - layout.portalSpot.y) < 58) {
      this.moveTarget = { x: layout.portalSpot.x, y: layout.portalSpot.y, portal: layout.portalSpot.targetNode };
      this.ripples.push({ x: layout.portalSpot.x, y: layout.portalSpot.y, born: performance.now(), color: "#2a6347" });
      return;
    }

    // 3. 点击空地走过去
    const clampedX = Math.max(36, Math.min(WORLD_W - 36, wx));
    const clampedY = Math.max(44, Math.min(WORLD_H - 36, wy));
    this.moveTarget = { x: clampedX, y: clampedY };
    this.ripples.push({ x: clampedX, y: clampedY, born: performance.now(), color: "#2a6347" });
  }

  canStandAt(x, y, layout) {
    if (x < 30 || x > layout.width - 30 || y < 44 || y > layout.height - 26) return false;

    // 建筑碰撞盒（允许贴着门口走）
    for (const b of layout.buildings) {
      if (b.isGate) continue;
      if (x > b.x - 10 && x < b.x + b.w + 10 && y > b.y + 8 && y < b.y + b.h + 6) {
        return false;
      }
    }

    // 河流碰撞（木桥处可通行）
    const w = layout.water;
    const br = layout.bridge;
    if (w && x > w.x - 6 && x < w.x + w.w + 6 && y > w.y && y < w.y + w.h) {
      const onBridge = br && x >= br.x - 4 && x <= br.x + br.w + 4 && y >= br.y - 4 && y <= br.y + br.h + 4;
      if (!onBridge) return false;
    }
    return true;
  }

  update(dt, now) {
    const state = this.cb.getState();
    if (!state || this.cb.isBlocked()) {
      this.player.moving = false;
      return;
    }

    const layout = WORLD_LAYOUTS[this.region];
    let dx = this.dpadDir.dx;
    let dy = this.dpadDir.dy;
    if (this.keys.has("arrowleft") || this.keys.has("a")) dx -= 1;
    if (this.keys.has("arrowright") || this.keys.has("d")) dx += 1;
    if (this.keys.has("arrowup") || this.keys.has("w")) dy -= 1;
    if (this.keys.has("arrowdown") || this.keys.has("s")) dy += 1;

    if (dx === 0 && dy === 0 && this.moveTarget) {
      const tx = this.moveTarget.x - this.player.x;
      const ty = this.moveTarget.y - this.player.y;
      const dist = Math.hypot(tx, ty);
      const stopDist = this.moveTarget.npcId ? 44 : 10;
      if (dist <= stopDist) {
        const target = this.moveTarget;
        this.moveTarget = null;
        if (target.npcId) this.cb.onSelectNpc(target.npcId);
        else if (target.portal) this.cb.onPortal(target.portal);
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }

    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      dx /= len;
      dy /= len;
      const speed = 195;
      const nx = this.player.x + dx * speed * dt;
      const ny = this.player.y + dy * speed * dt;

      let moved = false;
      if (this.canStandAt(nx, ny, layout)) {
        this.player.x = nx;
        this.player.y = ny;
        moved = true;
      } else if (this.canStandAt(nx, this.player.y, layout)) {
        this.player.x = nx;
        moved = true;
      } else if (this.canStandAt(this.player.x, ny, layout)) {
        this.player.y = ny;
        moved = true;
      } else if (this.moveTarget) {
        // 如果点击寻路遇到河岸/建筑阻挡，尝试朝木桥或绕行微调
        const br = layout.bridge;
        if (br && Math.abs(this.player.x - (layout.water?.x || -999)) < 75 && Math.abs(this.player.y - (br.y + br.h / 2)) > 20) {
          const by = br.y + br.h / 2;
          const stepY = Math.sign(by - this.player.y) * speed * dt;
          if (this.canStandAt(this.player.x, this.player.y + stepY, layout)) {
            this.player.y += stepY;
            moved = true;
          }
        }
        if (!moved) this.moveTarget = null;
      }

      if (Math.abs(dx) > 0.1) this.player.facing = dx >= 0 ? 1 : -1;
      this.player.moving = moved;
      if (moved) this.player.walkPhase += dt * 11;
    } else {
      this.player.moving = false;
    }

    // 检测当前最接近的地点区域并同步 state.location
    let closestZone = null;
    let minZoneDist = Infinity;
    for (const [zid, z] of Object.entries(layout.zones)) {
      const d = Math.hypot(this.player.x - z.x, this.player.y - z.y);
      if (d < z.radius && d < minZoneDist) {
        minZoneDist = d;
        closestZone = zid;
      }
    }
    if (closestZone && closestZone !== state.location) {
      this.cb.onEnterZone(closestZone);
    }

    // 检测身旁最近的 NPC（用于高亮与 Space 交互提示）
    let nearId = null;
    let nearDist = 72;
    for (const [nid, pos] of Object.entries(layout.npcPositions)) {
      const d = Math.hypot(this.player.x - pos.x, this.player.y - pos.y);
      if (d < nearDist) {
        nearDist = d;
        nearId = nid;
      }
    }
    this.nearNpcId = nearId;

    // 飘叶环境动画
    for (const lf of this.leaves) {
      lf.x += (12 + lf.s * 8) * dt;
      lf.y += (8 + Math.sin(now * 0.001 + lf.p) * 6) * dt;
      if (lf.x > WORLD_W) lf.x = 0;
      if (lf.y > WORLD_H) lf.y = 0;
    }
  }

  loop(now) {
    this.rafId = requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (!this.canvas || !this.canvas.isConnected) return;
    const state = this.cb.getState();
    if (!state) return;

    this.update(dt, now);
    this.draw(state, now);
  }

  draw(state, now) {
    const canvas = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 680;
    const cssH = canvas.clientHeight || 400;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const layout = WORLD_LAYOUTS[this.region];
    const isDark = this.cb.getIsDark();
    const time = now * 0.001;

    // 平滑相机跟随并限制在世界边界内
    const halfW = cssW / 2;
    const halfH = cssH / 2;
    const targetCamX = cssW >= layout.width ? layout.width / 2 : Math.max(halfW, Math.min(layout.width - halfW, this.player.x));
    const targetCamY = cssH >= layout.height ? layout.height / 2 : Math.max(halfH, Math.min(layout.height - halfH, this.player.y));
    this.camera.x += (targetCamX - this.camera.x) * 0.16;
    this.camera.y += (targetCamY - this.camera.y) * 0.16;

    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    // 清屏底色
    ctx.fillStyle = isDark ? "#1a221d" : "#e5ebd9";
    ctx.fillRect(0, 0, cssW, cssH);

    // 世界相机平移
    ctx.translate(Math.round(halfW - this.camera.x), Math.round(halfH - this.camera.y));

    this.drawTerrain(ctx, layout, isDark, time);
    this.drawBuildings(ctx, layout, isDark, time);
    this.drawPortal(ctx, layout, isDark, time);
    this.drawRipples(ctx, now);

    // 按 Y 轴深度排序渲染人物（真 2.5D 遮挡感！）
    const questTargets = getQuestNpcTargets(state);
    const drawList = [];

    for (const [nid, pos] of Object.entries(layout.npcPositions)) {
      const npc = NPCS[nid];
      if (!npc) continue;
      drawList.push({
        y: pos.y,
        render: () =>
          drawWuxiaCharacter(ctx, pos.x, pos.y, {
            style: getNpcVisual(nid),
            scale: 1.02,
            facing: pos.x > this.player.x ? -1 : 1,
            time: time + pos.x * 0.01,
            highlight: this.nearNpcId === nid,
            questMark: questTargets.has(nid),
            label: npc.name,
            isDark,
          }),
      });
    }

    drawList.push({
      y: this.player.y,
      render: () =>
        drawWuxiaCharacter(ctx, this.player.x, this.player.y, {
          style: getPlayerVisual(state),
          scale: 1.08,
          facing: this.player.facing,
          walkPhase: this.player.walkPhase,
          isMoving: this.player.moving,
          time,
          isPlayer: true,
          label: state.name,
          isDark,
        }),
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.render();

    // 飘落竹叶/微尘
    ctx.fillStyle = isDark ? "rgba(160, 210, 175, 0.25)" : "rgba(55, 110, 75, 0.24)";
    for (const lf of this.leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(time + lf.p);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5 * lf.s, 1.8 * lf.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 屏幕 HUD：附近 NPC 快捷互动提示条（置于上方，避免遮挡移动端方向盘）
    if (this.nearNpcId && NPCS[this.nearNpcId]) {
      const npc = NPCS[this.nearNpcId];
      const hint = cssW < 520 ? `点击「${npc.name}」互动` : `点击「${npc.name}」或按 Space 键交谈/切磋`;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.font = '600 12px "PingFang SC", sans-serif';
      const w = ctx.measureText(hint).width + 24;
      const hx = (cssW - w) / 2;
      const hy = 12;
      ctx.fillStyle = isDark ? "rgba(20, 26, 22, 0.88)" : "rgba(255, 254, 248, 0.94)";
      ctx.strokeStyle = isDark ? "#8ec9a4" : "#2a6347";
      ctx.lineWidth = 1.2;
      roundRect(ctx, hx, hy, w, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isDark ? "#c8ebd4" : "#1f4d36";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hint, cssW / 2, hy + 13.5);
      ctx.restore();
    }
  }

  drawTerrain(ctx, layout, isDark, time) {
    // 背景草地宣纸质感
    ctx.fillStyle = isDark ? "#1e2721" : "#e3ead7";
    ctx.fillRect(0, 0, layout.width, layout.height);

    // 淡雅等高线 / 远山纹饰
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.035)" : "rgba(42, 99, 71, 0.06)";
    ctx.lineWidth = 1.5;
    for (let x = 40; x < layout.width; x += 64) {
      for (let y = 40; y < layout.height; y += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 青石板道路
    ctx.fillStyle = isDark ? "#2c342e" : "#ddd8c8";
    ctx.strokeStyle = isDark ? "#3b473e" : "#c6bfa9";
    ctx.lineWidth = 2;
    for (const r of layout.roads) {
      roundRect(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.stroke();
    }

    // 广场石砖拼花与中心古槐树（平安镇）
    if (this.region === "town") {
      ctx.strokeStyle = isDark ? "rgba(142,201,164,0.14)" : "rgba(42,99,71,0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(580, 420, 52, 0, Math.PI * 2);
      ctx.stroke();
      // 广场北侧小槐树装饰
      this.drawTree(ctx, 580, 344, 24, isDark ? "#2d5c43" : "#4f8a65", time);

      // 西郊翠竹林
      const bambooSpots = [
        [52, 160], [92, 185], [142, 175], [68, 250], [134, 268], [58, 326], [148, 336],
        [54, 495], [138, 528], [76, 585], [140, 635], [68, 695],
      ];
      for (const [bx, by] of bambooSpots) {
        this.drawBamboo(ctx, bx, by, isDark, time);
      }

      // 城中松树点缀
      const trees = [
        [442, 130], [716, 130], [985, 165], [990, 345], [985, 560],
        [445, 540], [722, 545], [275, 760], [755, 735],
      ];
      for (const [tx, ty] of trees) {
        this.drawTree(ctx, tx, ty, 20, isDark ? "#2a523e" : "#568c69", time + tx);
      }
    } else {
      // 九州江湖远山与松林
      const mountains = [
        [100, 120], [415, 95], [755, 95], [1055, 145], [1045, 360], [1045, 695], [95, 695],
      ];
      for (const [mx, my] of mountains) {
        ctx.fillStyle = isDark ? "rgba(110, 145, 126, 0.14)" : "rgba(46, 94, 70, 0.12)";
        ctx.beginPath();
        ctx.moveTo(mx - 65, my + 38);
        ctx.quadraticCurveTo(mx, my - 56, mx + 65, my + 38);
        ctx.closePath();
        ctx.fill();
      }
      const pines = [[390, 210], [740, 210], [390, 420], [740, 420], [410, 690], [740, 690]];
      for (const [tx, ty] of pines) {
        this.drawTree(ctx, tx, ty, 19, isDark ? "#2a5743" : "#4b8262", time + tx);
      }
    }

    // 碧水河道 + 波纹
    if (layout.water) {
      const w = layout.water;
      ctx.fillStyle = isDark ? "#1e3d47" : "#8fc1c7";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = isDark ? "rgba(160, 225, 235, 0.22)" : "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.6;
      const horizontal = w.w > w.h;
      for (let i = 0; i < 14; i++) {
        const offset = (time * 18 + i * 75) % (horizontal ? w.w : w.h);
        ctx.beginPath();
        if (horizontal) {
          const rx = w.x + offset;
          const ry = w.y + 12 + (i % 3) * 10;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + 26, ry);
        } else {
          const rx = w.x + 8 + (i % 3) * 10;
          const ry = w.y + offset;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx, ry + 22);
        }
        ctx.stroke();
      }
    }

    // 木桥
    if (layout.bridge) {
      const b = layout.bridge;
      ctx.fillStyle = isDark ? "#664c34" : "#b88d5e";
      ctx.strokeStyle = isDark ? "#8c6d4e" : "#805e3a";
      ctx.lineWidth = 2;
      roundRect(ctx, b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      ctx.stroke();
      // 桥板纹
      ctx.strokeStyle = "rgba(45, 28, 12, 0.28)";
      ctx.lineWidth = 1.2;
      for (let px = b.x + 10; px < b.x + b.w - 6; px += 10) {
        ctx.beginPath();
        ctx.moveTo(px, b.y + 4);
        ctx.lineTo(px, b.y + b.h - 4);
        ctx.stroke();
      }
    }
  }

  drawTree(ctx, x, y, r, color, t) {
    ctx.save();
    ctx.fillStyle = "rgba(20, 30, 22, 0.16)";
    ctx.beginPath();
    ctx.ellipse(x, y + 6, r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#6e4e35";
    ctx.fillRect(x - 3.5, y - 8, 7, 14);

    const sway = Math.sin(t * 1.4) * 1.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + sway, y - 16, r * 0.85, 0, Math.PI * 2);
    ctx.arc(x - r * 0.45 + sway, y - 10, r * 0.62, 0, Math.PI * 2);
    ctx.arc(x + r * 0.45 + sway, y - 10, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBamboo(ctx, x, y, isDark, time) {
    ctx.save();
    const sway = Math.sin(time * 1.8 + x) * 2.5;
    ctx.strokeStyle = isDark ? "#3f7a58" : "#3a7d54";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.quadraticCurveTo(x + sway * 0.5, y - 16, x + sway, y - 38);
    ctx.stroke();
    ctx.fillStyle = isDark ? "#5da37a" : "#569c6f";
    ctx.beginPath();
    ctx.ellipse(x + sway + 6, y - 34, 8, 2.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + sway - 6, y - 27, 8, 2.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBuildings(ctx, layout, isDark, time) {
    for (const b of layout.buildings) {
      ctx.save();
      // 阴影
      ctx.fillStyle = isDark ? "rgba(0,0,0,0.42)" : "rgba(28,38,30,0.16)";
      roundRect(ctx, b.x + 6, b.y + 10, b.w, b.h, 10);
      ctx.fill();

      // 墙体
      ctx.fillStyle = b.darkAura
        ? isDark ? "#241d2e" : "#342b40"
        : isDark ? "#2d332d" : "#f5f1e4";
      ctx.strokeStyle = isDark ? "#4a544c" : "#b8b09c";
      ctx.lineWidth = 1.6;
      roundRect(ctx, b.x, b.y + 22, b.w, b.h - 22, 6);
      ctx.fill();
      ctx.stroke();

      // 朱红木柱与正门
      ctx.fillStyle = b.darkAura ? "#59283c" : "#803b31";
      ctx.fillRect(b.x + 12, b.y + 38, 6, b.h - 38);
      ctx.fillRect(b.x + b.w - 18, b.y + 38, 6, b.h - 38);

      ctx.fillStyle = isDark ? "#1a1715" : "#4a382c";
      roundRect(ctx, b.x + b.w / 2 - 16, b.y + b.h - 34, 32, 34, 4);
      ctx.fill();

      // 飞檐屋顶
      ctx.fillStyle = b.roof;
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + 34);
      ctx.lineTo(b.x + 14, b.y);
      ctx.lineTo(b.x + b.w - 14, b.y);
      ctx.lineTo(b.x + b.w + 10, b.y + 34);
      ctx.closePath();
      ctx.fill();

      // 屋脊装饰线
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(b.x + 12, b.y + 3);
      ctx.lineTo(b.x + b.w - 12, b.y + 3);
      ctx.stroke();

      // 牌匾
      ctx.font = '700 12.5px "Songti SC", "PingFang SC", serif';
      const sw = Math.max(58, ctx.measureText(b.sign).width + 18);
      const sx = b.x + (b.w - sw) / 2;
      const sy = b.y + 26;
      ctx.fillStyle = "#26211e";
      ctx.strokeStyle = "#d4b05e";
      ctx.lineWidth = 1.3;
      roundRect(ctx, sx, sy, sw, 22, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f2dfb0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.sign, b.x + b.w / 2, sy + 11.5);

      // 特色小装饰：红灯笼 / 锻炉火光 / 木人桩 / 告示榜
      if (b.lantern) {
        const glow = 0.55 + Math.sin(time * 4) * 0.15;
        ctx.fillStyle = `rgba(235, 92, 58, ${glow})`;
        ctx.beginPath();
        ctx.arc(b.x + 24, b.y + 52, 7, 0, Math.PI * 2);
        ctx.arc(b.x + b.w - 24, b.y + 52, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      if (b.forge) {
        const glow = 0.45 + Math.sin(time * 7) * 0.2;
        ctx.fillStyle = `rgba(255, 118, 45, ${glow})`;
        ctx.beginPath();
        ctx.arc(b.x + b.w - 22, b.y + b.h - 14, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      if (b.board) {
        ctx.fillStyle = "#8a623c";
        ctx.fillRect(b.x + b.w + 8, b.y + b.h - 32, 26, 20);
        ctx.fillStyle = "#f5edd8";
        ctx.fillRect(b.x + b.w + 11, b.y + b.h - 29, 9, 12);
        ctx.fillRect(b.x + b.w + 22, b.y + b.h - 29, 9, 10);
      }
      if (b.dummy) {
        ctx.fillStyle = "#9c7246";
        ctx.fillRect(b.x - 18, b.y + b.h - 24, 6, 22);
        ctx.fillRect(b.x - 24, b.y + b.h - 18, 18, 4);
      }

      ctx.restore();
    }
  }

  drawPortal(ctx, layout, isDark, time) {
    const p = layout.portalSpot;
    if (!p) return;
    ctx.save();
    const r = 20 + Math.sin(time * 3.5) * 3;
    ctx.strokeStyle = isDark ? "rgba(142, 201, 164, 0.8)" : "rgba(42, 99, 71, 0.85)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '600 12px "PingFang SC", sans-serif';
    const w = ctx.measureText(p.label).width + 18;
    ctx.fillStyle = isDark ? "#24392c" : "#2a6347";
    roundRect(ctx, p.x - w / 2, p.y - 34, w, 22, 11);
    ctx.fill();
    ctx.fillStyle = isDark ? "#bce8cb" : "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.label, p.x, p.y - 23);
    ctx.restore();
  }

  drawRipples(ctx, now) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      const age = (now - rp.born) / 550;
      if (age >= 1) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, 6 + age * 22, 3 + age * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
