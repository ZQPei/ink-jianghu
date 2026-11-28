// 墨韵江湖 — 精致国风 2D 水墨开放世界引擎（离屏精细地表纹理 + 宋代飞檐建筑 + 光影夜景 + 迷你雷达）

import { LOCATIONS } from "../data/world.js";
import { NPCS } from "../data/npcs.js";
import { drawWuxiaCharacter, getPlayerVisual, getNpcVisual, roundRect } from "./sprites.js";
import { sound } from "./audio.js";

const WORLD_W = 1240;
const WORLD_H = 860;

export const WORLD_LAYOUTS = {
  town: {
    width: WORLD_W,
    height: WORLD_H,
    roads: [
      { x: 565, y: 185, w: 110, h: 590 }, // 南北主街
      { x: 205, y: 390, w: 830, h: 92 },  // 东西主街
      { x: 270, y: 196, w: 700, h: 66 },  // 北环街
      { x: 270, y: 604, w: 700, h: 66 },  // 南环街
      { x: 500, y: 350, w: 240, h: 172 }, // 中心石板广场
      { x: 64, y: 408, w: 190, h: 56 },   // 西郊竹林石径
    ],
    water: { x: 208, y: 0, w: 46, h: WORLD_H },
    bridge: { x: 192, y: 400, w: 78, h: 72 },
    zones: {
      square: { x: 620, y: 440, radius: 135, spawnX: 620, spawnY: 454 },
      hall: { x: 620, y: 214, radius: 120, spawnX: 620, spawnY: 230 },
      bank: { x: 350, y: 214, radius: 115, spawnX: 350, spawnY: 230 },
      academy: { x: 890, y: 214, radius: 115, spawnX: 890, spawnY: 230 },
      pharmacy: { x: 350, y: 424, radius: 110, spawnX: 350, spawnY: 438 },
      inn: { x: 895, y: 424, radius: 120, spawnX: 895, spawnY: 438 },
      martial_hall: { x: 350, y: 625, radius: 120, spawnX: 350, spawnY: 634 },
      tailor: { x: 472, y: 742, radius: 100, spawnX: 486, spawnY: 690 },
      smithy: { x: 895, y: 625, radius: 120, spawnX: 895, spawnY: 634 },
      bamboo_grove: { x: 118, y: 436, radius: 115, spawnX: 128, spawnY: 436 },
      south_gate: { x: 620, y: 742, radius: 115, spawnX: 620, spawnY: 688 },
    },
    buildings: [
      { id: "bank", name: "通宝钱庄", x: 278, y: 74, w: 146, h: 104, roof: "#3b4c5c", roofLight: "#51677a", sign: "通宝钱庄", accent: "#d4a64a", style: "shop" },
      { id: "hall", name: "镇公所", x: 528, y: 58, w: 184, h: 118, roof: "#2c423b", roofLight: "#3f5d54", sign: "平安镇公所", accent: "#bd3e34", board: true, style: "yamen" },
      { id: "academy", name: "青云学堂", x: 816, y: 74, w: 150, h: 104, roof: "#315249", roofLight: "#456e63", sign: "青云学堂", accent: "#78ad8f", style: "academy" },
      { id: "pharmacy", name: "回春药堂", x: 280, y: 278, w: 142, h: 100, roof: "#2c5b46", roofLight: "#3f7a60", sign: "回春药堂", accent: "#62b587", herbRack: true, style: "shop" },
      { id: "inn", name: "悦来客栈", x: 818, y: 268, w: 158, h: 110, roof: "#63362b", roofLight: "#82493b", sign: "悦来客栈", accent: "#e07b48", lantern: true, wineFlag: true, style: "inn" },
      { id: "martial_hall", name: "振威武馆", x: 276, y: 484, w: 152, h: 102, roof: "#473b34", roofLight: "#615148", sign: "振威武馆", accent: "#bf523b", dummy: true, style: "dojo" },
      { id: "smithy", name: "百炼铁铺", x: 820, y: 486, w: 150, h: 102, roof: "#3a3433", roofLight: "#524a48", sign: "百炼铁铺", accent: "#e66e33", forge: true, style: "smithy" },
      { id: "tailor", name: "锦绣布庄", x: 318, y: 702, w: 140, h: 96, roof: "#613f54", roofLight: "#7f546f", sign: "锦绣布庄", accent: "#d68cb2", style: "shop" },
      { id: "south_gate", name: "平安南门", x: 544, y: 752, w: 152, h: 66, roof: "#3a453e", roofLight: "#505f56", sign: "平安南门", accent: "#2a6347", isGate: true, lantern: true },
    ],
    npcPositions: {
      storyteller: { x: 562, y: 410 },
      beggar_old: { x: 676, y: 414 },
      mayor: { x: 584, y: 208 },
      constable: { x: 658, y: 212 },
      scholar_gu: { x: 892, y: 208 },
      pawn_boss: { x: 352, y: 208 },
      innkeeper: { x: 866, y: 406 },
      wandering_swordsman: { x: 938, y: 418 },
      blacksmith: { x: 896, y: 616 },
      doctor_ping: { x: 352, y: 406 },
      coach_ping: { x: 326, y: 616 },
      sparring_disciple: { x: 392, y: 624 },
      tailor_lin: { x: 478, y: 734 },
      escort_captain: { x: 694, y: 716 },
      bandit_scout: { x: 102, y: 386 },
      drunken_hermit: { x: 108, y: 492 },
    },
    portalSpot: { x: 620, y: 742, targetNode: "south_road", label: "出南门 · 闯九州" },
  },

  jianghu: {
    width: WORLD_W,
    height: 940,
    roads: [
      { x: 576, y: 155, w: 88, h: 660 },
      { x: 245, y: 536, w: 750, h: 74 },
      { x: 245, y: 344, w: 750, h: 68 },
      { x: 245, y: 344, w: 76, h: 460 },
      { x: 916, y: 344, w: 76, h: 266 },
    ],
    water: { x: 0, y: 650, w: WORLD_W, h: 48 },
    bridge: { x: 564, y: 638, w: 112, h: 72 },
    zones: {
      south_road: { x: 620, y: 576, radius: 125, spawnX: 620, spawnY: 574 },
      qingcheng: { x: 282, y: 570, radius: 120, spawnX: 284, spawnY: 574 },
      tangmen: { x: 282, y: 802, radius: 115, spawnX: 284, spawnY: 794 },
      xiaoyao: { x: 954, y: 570, radius: 120, spawnX: 952, spawnY: 574 },
      songshan: { x: 620, y: 378, radius: 120, spawnX: 620, spawnY: 382 },
      xuedao: { x: 282, y: 378, radius: 120, spawnX: 284, spawnY: 382 },
      sword_peak: { x: 954, y: 378, radius: 120, spawnX: 952, spawnY: 382 },
      heifeng: { x: 620, y: 175, radius: 125, spawnX: 620, spawnY: 192 },
    },
    buildings: [
      { id: "heifeng", name: "玄冥殿", x: 524, y: 24, w: 192, h: 112, roof: "#231930", roofLight: "#37274d", sign: "黑风崖 · 玄冥殿", accent: "#b84469", darkAura: true, lantern: true },
      { id: "xuedao", name: "血刀寨", x: 204, y: 218, w: 156, h: 106, roof: "#661e1c", roofLight: "#872a27", sign: "血刀寨", accent: "#e3533b", warFlag: true },
      { id: "songshan", name: "嵩山禅院", x: 536, y: 224, w: 168, h: 102, roof: "#946322", roofLight: "#bd8133", sign: "嵩山禅院", accent: "#ecc363", lantern: true },
      { id: "sword_peak", name: "华岳论剑台", x: 874, y: 218, w: 162, h: 104, roof: "#4a5d69", roofLight: "#667f8f", sign: "华岳论剑台", accent: "#8fd0de", isArena: true },
      { id: "qingcheng", name: "青城剑派", x: 204, y: 420, w: 156, h: 104, roof: "#215444", roofLight: "#31735e", sign: "青城剑派", accent: "#6ec9a1", lantern: true },
      { id: "xiaoyao", name: "逍遥谷", x: 874, y: 420, w: 160, h: 104, roof: "#205966", roofLight: "#307887", sign: "逍遥谷", accent: "#78d2e0", lantern: true },
      { id: "tangmen", name: "唐门秘堡", x: 204, y: 710, w: 156, h: 94, roof: "#3a294f", roofLight: "#533c70", sign: "唐门秘堡", accent: "#50bd8e" },
      { id: "south_road", name: "平安驿坊", x: 544, y: 806, w: 152, h: 64, roof: "#354f42", roofLight: "#4a6e5c", sign: "返平安镇", accent: "#2a6347", isGate: true, lantern: true },
    ],
    npcPositions: {
      travel_merchant: { x: 558, y: 572 },
      highway_robber: { x: 686, y: 566 },
      master_qingcheng: { x: 248, y: 552 },
      elder_qingcheng: { x: 318, y: 560 },
      master_songshan: { x: 584, y: 360 },
      elder_songshan: { x: 658, y: 364 },
      master_xiaoyao: { x: 920, y: 552 },
      elder_xiaoyao: { x: 990, y: 560 },
      master_tangmen: { x: 250, y: 830 },
      elder_tangmen: { x: 318, y: 830 },
      master_xuedao: { x: 248, y: 354 },
      xuedao_raider: { x: 318, y: 362 },
      arena_keeper: { x: 920, y: 354 },
      nameless_monk: { x: 990, y: 362 },
      xuanming_guard: { x: 568, y: 170 },
      boss_ye_wuhen: { x: 668, y: 168 },
    },
    portalSpot: { x: 620, y: 794, targetNode: "south_gate", label: "← 返回平安镇" },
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

// 确定性伪随机，保证地表碎石/小草纹理稳定不闪烁
function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class WorldCanvasController {
  constructor(callbacks) {
    this.cb = callbacks;
    this.canvas = null;
    this.rafId = null;
    this.region = "town";
    this.player = { x: 620, y: 454, facing: 1, walkPhase: 0, moving: false };
    this.camera = { x: 620, y: 454 };
    this.keys = new Set();
    this.dpadDir = { dx: 0, dy: 0 };
    this.moveTarget = null;
    this.ripples = [];
    this.terrainCache = new Map(); // key: `${region}:${isDark}` -> offscreen canvas
    this.leaves = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 97) % WORLD_W,
      y: (i * 61) % WORLD_H,
      s: 0.55 + (i % 4) * 0.2,
      p: i * 0.9,
    }));
    this.birds = [
      { x: 120, y: 180, speed: 34, phase: 0 },
      { x: 145, y: 196, speed: 34, phase: 1.4 },
    ];
    this.nearNpcId = null;
    this.lastNotifiedNearNpc = null;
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
        sound.playClick();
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
    const cssW = rect.width || 960;
    const cssH = rect.height || 620;
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;

    // 检查是否点击了右上角内置迷你雷达小地图
    const mmW = 148;
    const mmH = 102;
    const mmX = cssW - mmW - 16;
    const mmY = 66;
    if (cssW >= 680 && sx >= mmX && sx <= mmX + mmW && sy >= mmY && sy <= mmY + mmH) {
      sound.playClick();
      this.cb.onOpenMinimap?.();
      return;
    }

    const camLeft = this.camera.x - cssW / 2;
    const camTop = this.camera.y - cssH / 2;
    const wx = camLeft + sx;
    const wy = camTop + sy;

    const layout = WORLD_LAYOUTS[this.region];

    // 1. 点击 NPC
    let clickedNpc = null;
    let bestDist = 42;
    for (const [nid, pos] of Object.entries(layout.npcPositions)) {
      const dist = Math.hypot(wx - pos.x, wy - (pos.y - 20));
      if (dist < bestDist) {
        bestDist = dist;
        clickedNpc = { id: nid, x: pos.x, y: pos.y };
      }
    }
    if (clickedNpc) {
      sound.playClick();
      if (Math.hypot(this.player.x - clickedNpc.x, this.player.y - clickedNpc.y) <= 78) {
        this.moveTarget = null;
        this.cb.onSelectNpc(clickedNpc.id);
      } else {
        this.moveTarget = { x: clickedNpc.x, y: clickedNpc.y + 26, npcId: clickedNpc.id };
        this.ripples.push({ x: clickedNpc.x, y: clickedNpc.y, born: performance.now(), color: "#d99b38" });
      }
      return;
    }

    // 2. 点击传送门
    if (layout.portalSpot && Math.hypot(wx - layout.portalSpot.x, wy - layout.portalSpot.y) < 62) {
      sound.playClick();
      this.moveTarget = { x: layout.portalSpot.x, y: layout.portalSpot.y, portal: layout.portalSpot.targetNode };
      this.ripples.push({ x: layout.portalSpot.x, y: layout.portalSpot.y, born: performance.now(), color: "#2a6347" });
      return;
    }

    // 3. 点击地面漫步
    const clampedX = Math.max(36, Math.min(layout.width - 36, wx));
    const clampedY = Math.max(46, Math.min(layout.height - 36, wy));
    this.moveTarget = { x: clampedX, y: clampedY };
    this.ripples.push({ x: clampedX, y: clampedY, born: performance.now(), color: "#2f7856" });
  }

  canStandAt(x, y, layout) {
    if (x < 30 || x > layout.width - 30 || y < 44 || y > layout.height - 26) return false;
    for (const b of layout.buildings) {
      if (b.isGate) continue;
      if (x > b.x - 10 && x < b.x + b.w + 10 && y > b.y + 12 && y < b.y + b.h + 6) {
        return false;
      }
    }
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
      const stopDist = this.moveTarget.npcId ? 48 : 10;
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
      const speed = 215;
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
        const br = layout.bridge;
        if (br && Math.abs(this.player.x - (layout.water?.x || -999)) < 80 && Math.abs(this.player.y - (br.y + br.h / 2)) > 20) {
          const stepY = Math.sign(br.y + br.h / 2 - this.player.y) * speed * dt;
          if (this.canStandAt(this.player.x, this.player.y + stepY, layout)) {
            this.player.y += stepY;
            moved = true;
          }
        }
        if (!moved) this.moveTarget = null;
      }

      if (Math.abs(dx) > 0.1) this.player.facing = dx >= 0 ? 1 : -1;
      this.player.moving = moved;
      if (moved) {
        this.player.walkPhase += dt * 11.5;
        sound.playStep();
      }
    } else {
      this.player.moving = false;
    }

    // 区域感知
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

    // 附近 NPC 感知
    let nearId = null;
    let nearDist = 78;
    for (const [nid, pos] of Object.entries(layout.npcPositions)) {
      const d = Math.hypot(this.player.x - pos.x, this.player.y - pos.y);
      if (d < nearDist) {
        nearDist = d;
        nearId = nid;
      }
    }
    this.nearNpcId = nearId;
    if (nearId !== this.lastNotifiedNearNpc) {
      this.lastNotifiedNearNpc = nearId;
      this.cb.onNearNpcChange?.(nearId);
    }

    // 环境粒子与飞鸟
    for (const lf of this.leaves) {
      lf.x += (14 + lf.s * 8) * dt;
      lf.y += (8 + Math.sin(now * 0.001 + lf.p) * 7) * dt;
      if (lf.x > WORLD_W) lf.x = 0;
      if (lf.y > WORLD_H) lf.y = 0;
    }
    for (const b of this.birds) {
      b.x += b.speed * dt;
      b.y += Math.sin(now * 0.0015 + b.phase) * 10 * dt;
      if (b.x > WORLD_W + 80) {
        b.x = -60;
        b.y = 90 + Math.random() * 480;
      }
    }
  }

  getStaticTerrain(region, isDark) {
    const key = `${region}:${isDark ? "dark" : "light"}`;
    if (this.terrainCache.has(key)) return this.terrainCache.get(key);

    const layout = WORLD_LAYOUTS[region];
    const off = document.createElement("canvas");
    off.width = layout.width;
    off.height = layout.height;
    const ctx = off.getContext("2d");
    const rand = seededRand(region === "town" ? 20261128 : 991128);

    // 1. 宣纸水墨渐变底色
    const bgGrad = ctx.createLinearGradient(0, 0, layout.width, layout.height);
    if (isDark) {
      bgGrad.addColorStop(0, "#17201b");
      bgGrad.addColorStop(0.5, "#1b2620");
      bgGrad.addColorStop(1, "#141d18");
    } else {
      bgGrad.addColorStop(0, "#e6ecd9");
      bgGrad.addColorStop(0.5, "#dde5d0");
      bgGrad.addColorStop(1, "#d5dfca");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, layout.width, layout.height);

    // 2. 水墨淡彩草坡晕染斑块
    for (let i = 0; i < 42; i++) {
      const cx = rand() * layout.width;
      const cy = rand() * layout.height;
      const rx = 50 + rand() * 110;
      const ry = 35 + rand() * 75;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      if (isDark) {
        g.addColorStop(0, i % 2 === 0 ? "rgba(44, 78, 58, 0.18)" : "rgba(18, 28, 23, 0.24)");
      } else {
        g.addColorStop(0, i % 2 === 0 ? "rgba(128, 166, 122, 0.16)" : "rgba(248, 245, 232, 0.25)");
      }
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. 宣纸草地碎草簇与野花点缀
    for (let i = 0; i < 180; i++) {
      const gx = rand() * layout.width;
      const gy = rand() * layout.height;
      ctx.strokeStyle = isDark ? "rgba(92, 138, 105, 0.25)" : "rgba(74, 118, 82, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 2.5, gy - 6);
      ctx.moveTo(gx + 2, gy);
      ctx.lineTo(gx + 4.5, gy - 5);
      ctx.stroke();
      if (i % 9 === 0) {
        ctx.fillStyle = isDark ? "rgba(218, 185, 115, 0.35)" : "rgba(214, 108, 92, 0.5)";
        ctx.beginPath();
        ctx.arc(gx + 1, gy - 6, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. 九州江湖多层国画远山剪影
    if (region === "jianghu") {
      const peaks = [
        [105, 135, 95], [430, 92, 110], [795, 92, 110], [1120, 150, 105],
        [1110, 390, 95], [1110, 720, 100], [105, 730, 95], [435, 725, 85],
      ];
      for (const [mx, my, mw] of peaks) {
        const mg = ctx.createLinearGradient(mx, my - mw * 0.7, mx, my + 48);
        if (isDark) {
          mg.addColorStop(0, "rgba(86, 128, 106, 0.28)");
          mg.addColorStop(1, "rgba(24, 34, 29, 0)");
        } else {
          mg.addColorStop(0, "rgba(52, 104, 80, 0.22)");
          mg.addColorStop(1, "rgba(221, 229, 208, 0)");
        }
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(mx - mw, my + 46);
        ctx.quadraticCurveTo(mx - mw * 0.2, my - mw * 0.72, mx, my - mw * 0.56);
        ctx.quadraticCurveTo(mx + mw * 0.28, my - mw * 0.4, mx + mw, my + 46);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. 青石板路（先画路沿石，再逐块绘制错缝石砖纹理！）
    ctx.save();
    for (const r of layout.roads) {
      ctx.fillStyle = isDark ? "#333e36" : "#bdb6a2";
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 16);
      ctx.fill();
    }
    ctx.beginPath();
    for (const r of layout.roads) {
      roundRect(ctx, r.x, r.y, r.w, r.h, 13);
    }
    ctx.clip();

    ctx.fillStyle = isDark ? "#28312b" : "#ded8c7";
    ctx.fillRect(0, 0, layout.width, layout.height);

    // 错缝青石板纹理
    const tileW = 28;
    const tileH = 18;
    for (let row = 0; row * tileH < layout.height; row++) {
      const offset = (row % 2) * (tileW / 2);
      for (let col = -1; col * tileW < layout.width; col++) {
        const bx = col * tileW + offset;
        const by = row * tileH;
        const shade = (rand() - 0.5) * 10;
        ctx.fillStyle = isDark
          ? `rgba(${46 + shade}, ${56 + shade}, ${50 + shade}, 0.55)`
          : `rgba(${216 + shade}, ${210 + shade}, ${193 + shade}, 0.75)`;
        ctx.fillRect(bx + 1, by + 1, tileW - 2, tileH - 2);
      }
    }

    // 平安镇中心广场八卦/莲纹石雕地砖
    if (region === "town") {
      ctx.strokeStyle = isDark ? "rgba(142, 201, 164, 0.22)" : "rgba(74, 102, 84, 0.24)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(620, 436, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(620, 436, 46, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(620 + Math.cos(ang) * 46, 436 + Math.sin(ang) * 46);
        ctx.lineTo(620 + Math.cos(ang) * 62, 436 + Math.sin(ang) * 62);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 6. 碧水河道与石岸护堤
    if (layout.water) {
      const w = layout.water;
      const horiz = w.w > w.h;
      ctx.fillStyle = isDark ? "#2d3a36" : "#b8b39e";
      if (horiz) ctx.fillRect(w.x, w.y - 5, w.w, w.h + 10);
      else ctx.fillRect(w.x - 5, w.y, w.w + 10, w.h);

      const wg = horiz
        ? ctx.createLinearGradient(0, w.y, 0, w.y + w.h)
        : ctx.createLinearGradient(w.x, 0, w.x + w.w, 0);
      if (isDark) {
        wg.addColorStop(0, "#15323b");
        wg.addColorStop(0.5, "#1f4a57");
        wg.addColorStop(1, "#15323b");
      } else {
        wg.addColorStop(0, "#6faab5");
        wg.addColorStop(0.5, "#94cad1");
        wg.addColorStop(1, "#6faab5");
      }
      ctx.fillStyle = wg;
      ctx.fillRect(w.x, w.y, w.w, w.h);
    }

    // 7. 带朱漆栏杆的木石拱桥
    if (layout.bridge) {
      const b = layout.bridge;
      ctx.fillStyle = isDark ? "rgba(0,0,0,0.4)" : "rgba(35, 50, 45, 0.22)";
      roundRect(ctx, b.x + 4, b.y + 6, b.w, b.h, 8);
      ctx.fill();

      const bg = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      bg.addColorStop(0, isDark ? "#705338" : "#c79a68");
      bg.addColorStop(1, isDark ? "#523b26" : "#a3794d");
      ctx.fillStyle = bg;
      roundRect(ctx, b.x, b.y, b.w, b.h, 6);
      ctx.fill();

      ctx.strokeStyle = "rgba(42, 24, 10, 0.3)";
      ctx.lineWidth = 1.4;
      for (let px = b.x + 10; px < b.x + b.w - 6; px += 10) {
        ctx.beginPath();
        ctx.moveTo(px, b.y + 6);
        ctx.lineTo(px, b.y + b.h - 6);
        ctx.stroke();
      }
      // 朱漆栏杆与望柱
      ctx.fillStyle = isDark ? "#7d3028" : "#9c3b31";
      ctx.fillRect(b.x + 2, b.y + 1, b.w - 4, 6);
      ctx.fillRect(b.x + 2, b.y + b.h - 7, b.w - 4, 6);
      ctx.fillStyle = "#e0c27d";
      for (const cx of [b.x + 6, b.x + b.w / 2, b.x + b.w - 6]) {
        ctx.beginPath();
        ctx.arc(cx, b.y + 4, 3, 0, Math.PI * 2);
        ctx.arc(cx, b.y + b.h - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.terrainCache.set(key, off);
    return off;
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
    const cssW = canvas.clientWidth || window.innerWidth;
    const cssH = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const layout = WORLD_LAYOUTS[this.region];
    const isDark = this.cb.getIsDark();
    const time = now * 0.001;

    const halfW = cssW / 2;
    const halfH = cssH / 2;
    const targetCamX = cssW >= layout.width ? layout.width / 2 : Math.max(halfW, Math.min(layout.width - halfW, this.player.x));
    const targetCamY = cssH >= layout.height ? layout.height / 2 : Math.max(halfH, Math.min(layout.height - halfH, this.player.y));
    this.camera.x += (targetCamX - this.camera.x) * 0.14;
    this.camera.y += (targetCamY - this.camera.y) * 0.14;

    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    // 视口填充底色
    ctx.fillStyle = isDark ? "#131b16" : "#d9e2cd";
    ctx.fillRect(0, 0, cssW, cssH);

    // 世界相机空间
    ctx.save();
    ctx.translate(Math.round(halfW - this.camera.x), Math.round(halfH - this.camera.y));

    // 1. 离屏精细水墨地表
    const staticBg = this.getStaticTerrain(this.region, isDark);
    ctx.drawImage(staticBg, 0, 0);

    // 2. 流动水波高光
    this.drawWaterShimmer(ctx, layout, isDark, time);

    // 3. 传送门灵阵
    this.drawPortal(ctx, layout, isDark, time);

    // 4. 地面点击涟漪
    this.drawRipples(ctx, now);

    // 5. 按 Y 轴深度严格排序绘制：建筑 + 古树 + 翠竹 + 所有 NPC + 玩家
    const questTargets = getQuestNpcTargets(state);
    const drawables = [];

    for (const b of layout.buildings) {
      drawables.push({
        y: b.y + b.h,
        render: () => this.drawDetailedBuilding(ctx, b, isDark, time),
      });
    }

    if (this.region === "town") {
      // 广场古槐 + 城中劲松
      const trees = [
        [620, 348, 28], [462, 148, 24], [774, 148, 24], [1054, 178, 25],
        [1060, 366, 23], [1056, 588, 24], [476, 562, 22], [770, 568, 22],
        [278, 795, 22], [798, 765, 25],
      ];
      for (const [tx, ty, tr] of trees) {
        drawables.push({ y: ty, render: () => this.drawInkTree(ctx, tx, ty, tr, isDark, time + tx) });
      }
      // 西郊摇曳竹林
      const bamboos = [
        [54, 150], [98, 176], [156, 166], [70, 244], [148, 264], [58, 336], [160, 344],
        [56, 526], [150, 548], [80, 615], [154, 668], [72, 742],
      ];
      for (const [bx, by] of bamboos) {
        drawables.push({ y: by, render: () => this.drawBambooCluster(ctx, bx, by, isDark, time) });
      }
    } else {
      const pines = [
        [420, 220, 24], [810, 220, 24], [420, 442, 23], [810, 442, 23],
        [435, 725, 22], [805, 725, 24], [120, 450, 25], [1110, 450, 25],
      ];
      for (const [tx, ty, tr] of pines) {
        drawables.push({ y: ty, render: () => this.drawInkTree(ctx, tx, ty, tr, isDark, time + tx) });
      }
    }

    for (const [nid, pos] of Object.entries(layout.npcPositions)) {
      const npc = NPCS[nid];
      if (!npc) continue;
      drawables.push({
        y: pos.y,
        render: () =>
          drawWuxiaCharacter(ctx, pos.x, pos.y, {
            style: getNpcVisual(nid),
            scale: 1.04,
            facing: pos.x > this.player.x ? -1 : 1,
            time: time + pos.x * 0.01,
            highlight: this.nearNpcId === nid,
            questMark: questTargets.has(nid),
            label: npc.name,
            isDark,
          }),
      });
    }

    drawables.push({
      y: this.player.y,
      render: () =>
        drawWuxiaCharacter(ctx, this.player.x, this.player.y, {
          style: getPlayerVisual(state),
          scale: 1.1,
          facing: this.player.facing,
          walkPhase: this.player.walkPhase,
          isMoving: this.player.moving,
          time,
          isPlayer: true,
          label: state.name,
          isDark,
        }),
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.render();

    // 6. 飘落竹叶 & 掠过飞鸟
    ctx.fillStyle = isDark ? "rgba(155, 212, 175, 0.28)" : "rgba(56, 112, 76, 0.28)";
    for (const lf of this.leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(time * 1.2 + lf.p);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8 * lf.s, 1.8 * lf.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = isDark ? "rgba(210, 226, 216, 0.35)" : "rgba(42, 58, 48, 0.35)";
    ctx.lineWidth = 1.6;
    for (const b of this.birds) {
      const wing = Math.sin(time * 8 + b.phase) * 4;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y + wing);
      ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 8, b.y + wing);
      ctx.stroke();
    }

    // 7. 夜景暖光氛围叠加
    if (isDark) {
      this.drawNightGlows(ctx, layout, time);
    }

    ctx.restore(); // 结束世界坐标

    // 8. 轻柔宣纸暗角与右上角内置迷你雷达小地图（桌面端）
    const vignette = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.38, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, isDark ? "rgba(5, 10, 7, 0.36)" : "rgba(38, 52, 42, 0.12)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, cssW, cssH);

    if (cssW >= 680) {
      this.drawMinimapOverlay(ctx, cssW, layout, state, questTargets, isDark);
    }

    ctx.restore();
  }

  drawWaterShimmer(ctx, layout, isDark, time) {
    const w = layout.water;
    if (!w) return;
    const horiz = w.w > w.h;
    ctx.save();
    ctx.strokeStyle = isDark ? "rgba(155, 224, 236, 0.25)" : "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      const off = (time * 22 + i * 74) % (horiz ? w.w : w.h);
      ctx.beginPath();
      if (horiz) {
        const rx = w.x + off;
        const ry = w.y + 10 + (i % 3) * 12;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 26, ry);
      } else {
        const rx = w.x + 9 + (i % 3) * 12;
        const ry = w.y + off;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, ry + 24);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDetailedBuilding(ctx, b, isDark, time) {
    ctx.save();

    // 柔和落地阴影
    ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.48)" : "rgba(28, 40, 32, 0.18)";
    roundRect(ctx, b.x + 8, b.y + 14, b.w, b.h - 4, 10);
    ctx.fill();

    // 青石台基与台阶
    ctx.fillStyle = isDark ? "#3b423c" : "#c7c1b0";
    roundRect(ctx, b.x - 4, b.y + b.h - 12, b.w + 8, 14, 4);
    ctx.fill();
    ctx.fillStyle = isDark ? "#4a544c" : "#dad4c3";
    ctx.fillRect(b.x + b.w / 2 - 22, b.y + b.h - 4, 44, 7);

    // 粉墙主体
    const wallGrad = ctx.createLinearGradient(b.x, b.y + 28, b.x, b.y + b.h);
    if (b.darkAura) {
      wallGrad.addColorStop(0, "#261d33");
      wallGrad.addColorStop(1, "#181221");
    } else if (isDark) {
      wallGrad.addColorStop(0, "#2e3530");
      wallGrad.addColorStop(1, "#232925");
    } else {
      wallGrad.addColorStop(0, "#f7f3e8");
      wallGrad.addColorStop(1, "#e8e1ce");
    }
    ctx.fillStyle = wallGrad;
    ctx.strokeStyle = isDark ? "#4a544d" : "#bfb69f";
    ctx.lineWidth = 1.5;
    roundRect(ctx, b.x, b.y + 28, b.w, b.h - 34, 4);
    ctx.fill();
    ctx.stroke();

    // 朱红廊柱
    ctx.fillStyle = b.darkAura ? "#5e2540" : "#8a392e";
    for (const px of [b.x + 8, b.x + b.w - 14]) {
      ctx.fillRect(px, b.y + 34, 6, b.h - 42);
    }

    // 雕花木格窗（深色模式透出暖橙灯火！）
    const winColor = b.darkAura
      ? "#9e4ec9"
      : isDark
      ? "#e3a652"
      : "#635547";
    const winSpots = b.isGate ? [] : [b.x + 22, b.x + b.w - 44];
    for (const wx of winSpots) {
      const wy = b.y + b.h - 46;
      ctx.fillStyle = winColor;
      roundRect(ctx, wx, wy, 22, 22, 2);
      ctx.fill();
      ctx.strokeStyle = b.darkAura ? "#2b1c3b" : "#4a3326";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(wx, wy, 22, 22);
      ctx.beginPath();
      ctx.moveTo(wx + 11, wy);
      ctx.lineTo(wx + 11, wy + 22);
      ctx.moveTo(wx, wy + 11);
      ctx.lineTo(wx + 22, wy + 11);
      ctx.stroke();
    }

    // 对开朱漆木门与铜环
    const doorW = b.isGate ? 46 : 34;
    const doorH = b.isGate ? 34 : 36;
    const dx = b.x + (b.w - doorW) / 2;
    const dy = b.y + b.h - doorH - 6;
    ctx.fillStyle = b.isGate ? (isDark ? "#121614" : "#3a3530") : b.darkAura ? "#36182b" : "#613227";
    roundRect(ctx, dx, dy, doorW, doorH, 3);
    ctx.fill();
    if (!b.isGate) {
      ctx.strokeStyle = "#3d1e17";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(dx + doorW / 2, dy);
      ctx.lineTo(dx + doorW / 2, dy + doorH);
      ctx.stroke();
      ctx.fillStyle = "#dfb860";
      ctx.beginPath();
      ctx.arc(dx + doorW / 2 - 4, dy + doorH * 0.55, 1.8, 0, Math.PI * 2);
      ctx.arc(dx + doorW / 2 + 4, dy + doorH * 0.55, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 宋式起翘飞檐屋顶
    const roofGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + 42);
    roofGrad.addColorStop(0, b.roofLight || b.roof);
    roofGrad.addColorStop(1, b.roof);
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(b.x - 16, b.y + 38);
    ctx.quadraticCurveTo(b.x - 2, b.y + 24, b.x + 18, b.y);
    ctx.lineTo(b.x + b.w - 18, b.y);
    ctx.quadraticCurveTo(b.x + b.w + 2, b.y + 24, b.x + b.w + 16, b.y + 38);
    ctx.quadraticCurveTo(b.x + b.w / 2, b.y + 43, b.x - 16, b.y + 38);
    ctx.closePath();
    ctx.fill();

    // 屋顶瓦垄细线
    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 1.1;
    const cols = Math.floor(b.w / 14);
    for (let i = 1; i < cols; i++) {
      const rxTop = b.x + 18 + ((b.w - 36) * i) / cols;
      const rxBot = b.x - 8 + ((b.w + 16) * i) / cols;
      ctx.beginPath();
      ctx.moveTo(rxTop, b.y + 3);
      ctx.lineTo(rxBot, b.y + 38);
      ctx.stroke();
    }

    // 屋脊正脊与吻兽
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(b.x + 16, b.y + 2);
    ctx.lineTo(b.x + b.w - 16, b.y + 2);
    ctx.stroke();
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.arc(b.x + 16, b.y + 2, 3.2, 0, Math.PI * 2);
    ctx.arc(b.x + b.w - 16, b.y + 2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // 黑底金字匾额
    ctx.font = '700 12.5px "Songti SC", "STSong", serif';
    const sw = Math.max(66, ctx.measureText(b.sign).width + 20);
    const sx = b.x + (b.w - sw) / 2;
    const sy = b.y + 25;
    ctx.fillStyle = "#1f1b18";
    ctx.strokeStyle = "#d9b45b";
    ctx.lineWidth = 1.4;
    roundRect(ctx, sx, sy, sw, 23, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f5e3b3";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.sign, b.x + b.w / 2, sy + 12);

    // 建筑特色陈设
    if (b.lantern) {
      const sway = Math.sin(time * 3 + b.x) * 1.5;
      for (const lx of [b.x + 18, b.x + b.w - 18]) {
        ctx.fillStyle = b.darkAura ? "#b85be6" : "#db4a37";
        ctx.beginPath();
        ctx.ellipse(lx + sway, b.y + 49, 5.5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f2c65e";
        ctx.fillRect(lx + sway - 2.5, b.y + 42, 5, 2);
        ctx.fillRect(lx + sway - 2.5, b.y + 55, 5, 2);
      }
    }
    if (b.wineFlag) {
      // 悦来客栈随风飘摆「酒」字招旗
      const wave = Math.sin(time * 4.2) * 3;
      const fx = b.x + b.w + 8;
      const fy = b.y + 38;
      ctx.strokeStyle = "#6e4e32";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 48);
      ctx.lineTo(fx, fy - 12);
      ctx.lineTo(fx + 22, fy - 10);
      ctx.stroke();
      ctx.fillStyle = "#c94334";
      ctx.beginPath();
      ctx.moveTo(fx + 6, fy - 9);
      ctx.lineTo(fx + 22, fy - 9);
      ctx.lineTo(fx + 22 + wave, fy + 16);
      ctx.lineTo(fx + 6 + wave, fy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#faf2dc";
      ctx.font = '700 11px "Songti SC", serif';
      ctx.fillText("酒", fx + 14 + wave * 0.5, fy + 4);
    }
    if (b.forge) {
      const flick = 0.65 + Math.sin(time * 9) * 0.25;
      ctx.fillStyle = "#3a3533";
      roundRect(ctx, b.x + b.w + 6, b.y + b.h - 28, 22, 18, 4);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 118, 38, ${flick})`;
      ctx.beginPath();
      ctx.arc(b.x + b.w + 17, b.y + b.h - 22, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.board) {
      ctx.fillStyle = "#7a5330";
      ctx.fillRect(b.x + b.w + 8, b.y + b.h - 36, 30, 22);
      ctx.fillRect(b.x + b.w + 12, b.y + b.h - 14, 4, 12);
      ctx.fillRect(b.x + b.w + 30, b.y + b.h - 14, 4, 12);
      ctx.fillStyle = "#f7eed6";
      ctx.fillRect(b.x + b.w + 11, b.y + b.h - 33, 10, 14);
      ctx.fillRect(b.x + b.w + 24, b.y + b.h - 33, 10, 12);
    }
    if (b.dummy) {
      ctx.fillStyle = "#8f653b";
      ctx.fillRect(b.x - 20, b.y + b.h - 28, 7, 26);
      ctx.fillRect(b.x - 27, b.y + b.h - 21, 21, 5);
    }
    if (b.warFlag) {
      const wave = Math.sin(time * 4.5) * 4;
      ctx.strokeStyle = "#4d3528";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + b.h - 4);
      ctx.lineTo(b.x - 10, b.y + 22);
      ctx.stroke();
      ctx.fillStyle = "#a62424";
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + 24);
      ctx.lineTo(b.x - 32 + wave, b.y + 34);
      ctx.lineTo(b.x - 10, b.y + 44);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawInkTree(ctx, x, y, r, isDark, t) {
    ctx.save();
    const sway = Math.sin(t * 1.3) * 1.6;
    // 地面树影
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.42)" : "rgba(25, 42, 30, 0.16)";
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 4, r * 1.05, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // 苍劲分叉树干
    ctx.strokeStyle = isDark ? "#4a3829" : "#6b4c34";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.quadraticCurveTo(x - 2, y - 10, x + sway * 0.3, y - 18);
    ctx.stroke();

    // 多层次水墨云团树冠（暗部 -> 主体 -> 受光高光）
    const cDark = isDark ? "#1e4231" : "#326949";
    const cMid = isDark ? "#2c5e45" : "#498761";
    const cLight = isDark ? "#3e7a5a" : "#6ba67d";

    ctx.fillStyle = cDark;
    ctx.beginPath();
    ctx.arc(x - r * 0.42 + sway, y - 18, r * 0.62, 0, Math.PI * 2);
    ctx.arc(x + r * 0.45 + sway, y - 17, r * 0.58, 0, Math.PI * 2);
    ctx.arc(x + sway, y - 24, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.arc(x - r * 0.28 + sway, y - 24, r * 0.54, 0, Math.PI * 2);
    ctx.arc(x + r * 0.3 + sway, y - 23, r * 0.52, 0, Math.PI * 2);
    ctx.arc(x + sway, y - 31, r * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cLight;
    ctx.beginPath();
    ctx.arc(x - r * 0.18 + sway, y - 33, r * 0.36, 0, Math.PI * 2);
    ctx.arc(x + r * 0.18 + sway, y - 29, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBambooCluster(ctx, x, y, isDark, time) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 9;
      const h = 42 + (i % 2) * 12;
      const sway = Math.sin(time * 1.9 + x + i) * 3;
      ctx.strokeStyle = isDark ? "#3b7553" : "#34754d";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 4);
      ctx.quadraticCurveTo(x + ox + sway * 0.4, y - h * 0.5, x + ox + sway, y - h);
      ctx.stroke();

      // 竹节横纹
      ctx.strokeStyle = isDark ? "#66ad82" : "#78b88c";
      ctx.lineWidth = 1.4;
      for (const frac of [0.35, 0.68]) {
        const jx = x + ox + sway * frac;
        const jy = y + 4 - (h + 4) * frac;
        ctx.beginPath();
        ctx.moveTo(jx - 2.5, jy);
        ctx.lineTo(jx + 2.5, jy);
        ctx.stroke();
      }

      // 锐利竹叶簇
      ctx.fillStyle = isDark ? "#5ca377" : "#4d9464";
      for (const [dx, dy, rot] of [[7, -h + 4, -0.45], [-7, -h + 10, 0.45], [6, -h + 17, -0.3]]) {
        ctx.beginPath();
        ctx.ellipse(x + ox + sway + dx, y + dy, 8.5, 2.3, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawNightGlows(ctx, layout, time) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const b of layout.buildings) {
      if (b.lantern || b.forge || b.darkAura) {
        const gx = b.x + b.w / 2;
        const gy = b.y + b.h - 22;
        const rad = (b.darkAura ? 115 : 88) + Math.sin(time * 3.5 + b.x) * 6;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, rad);
        if (b.darkAura) {
          g.addColorStop(0, "rgba(150, 72, 210, 0.28)");
          g.addColorStop(1, "rgba(0,0,0,0)");
        } else {
          g.addColorStop(0, "rgba(240, 152, 68, 0.24)");
          g.addColorStop(1, "rgba(0,0,0,0)");
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawPortal(ctx, layout, isDark, time) {
    const p = layout.portalSpot;
    if (!p) return;
    ctx.save();
    const r = 24 + Math.sin(time * 3.5) * 3.5;
    ctx.strokeStyle = isDark ? "rgba(142, 212, 168, 0.85)" : "rgba(38, 102, 71, 0.88)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '600 12px "PingFang SC", sans-serif';
    const w = ctx.measureText(p.label).width + 20;
    ctx.fillStyle = isDark ? "rgba(28, 52, 39, 0.94)" : "rgba(36, 94, 66, 0.94)";
    roundRect(ctx, p.x - w / 2, p.y - 36, w, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.label, p.x, p.y - 24);
    ctx.restore();
  }

  drawRipples(ctx, now) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      const age = (now - rp.born) / 560;
      if (age >= 1) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, 7 + age * 24, 3.5 + age * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawMinimapOverlay(ctx, cssW, layout, state, questTargets, isDark) {
    const mmW = 148;
    const mmH = 102;
    const mmX = cssW - mmW - 16;
    const mmY = 66;
    const sx = mmW / layout.width;
    const sy = mmH / layout.height;

    ctx.save();
    ctx.fillStyle = isDark ? "rgba(18, 24, 20, 0.84)" : "rgba(255, 253, 246, 0.88)";
    ctx.strokeStyle = isDark ? "rgba(142, 201, 164, 0.32)" : "rgba(42, 99, 71, 0.28)";
    ctx.lineWidth = 1.4;
    roundRect(ctx, mmX, mmY, mmW, mmH, 12);
    ctx.fill();
    ctx.stroke();

    // 道路简影
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(120, 115, 95, 0.28)";
    for (const r of layout.roads) {
      ctx.fillRect(mmX + r.x * sx, mmY + r.y * sy, Math.max(2, r.w * sx), Math.max(2, r.h * sy));
    }

    // 建筑点位
    ctx.fillStyle = isDark ? "rgba(170, 190, 178, 0.45)" : "rgba(58, 78, 66, 0.45)";
    for (const b of layout.buildings) {
      ctx.fillRect(mmX + b.x * sx, mmY + b.y * sy, Math.max(4, b.w * sx), Math.max(3, b.h * sy));
    }

    // 任务目标红点
    ctx.fillStyle = "#d94338";
    for (const nid of questTargets) {
      const pos = layout.npcPositions[nid];
      if (!pos) continue;
      ctx.beginPath();
      ctx.arc(mmX + pos.x * sx, mmY + pos.y * sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 玩家光点
    ctx.fillStyle = isDark ? "#92e6b4" : "#1f6b47";
    ctx.beginPath();
    ctx.arc(mmX + this.player.x * sx, mmY + this.player.y * sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 角落提示
    ctx.font = '600 10px "PingFang SC", sans-serif';
    ctx.fillStyle = isDark ? "rgba(210,225,215,0.75)" : "rgba(45,65,52,0.75)";
    ctx.textAlign = "right";
    ctx.fillText("点击展开舆图", mmX + mmW - 8, mmY + mmH - 7);
    ctx.restore();
  }
}
