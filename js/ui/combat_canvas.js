// 墨韵江湖 — 实时动画战斗舞台 Canvas（人物对峙、刀光剑影、受击飘字）

import { drawWuxiaCharacter, getPlayerVisual, getNpcVisual } from "./sprites.js";

export class CombatStageController {
  constructor() {
    this.canvas = null;
    this.rafId = null;
    this.anim = null; // { kind, startTime, duration, dmgText, color, actor }
    this.particles = [];
    this.floats = [];
    this.lastLogCount = 0;
    this.lastSessionId = null;
    this.getContext = null;
  }

  mount(canvas, getContext) {
    this.canvas = canvas;
    this.getContext = getContext;
    if (!this.rafId) {
      this.loop(performance.now());
    }
  }

  unmount() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas = null;
  }

  triggerFromCombatDiff(session) {
    if (!session) return;
    const sid = `${session.npcId || session.arenaTier}-${session.log.length}`;
    if (this.lastSessionId === sid) return;
    const prevCount = this.lastLogCount;
    this.lastSessionId = sid;
    this.lastLogCount = session.log.length;
    if (prevCount === 0 || session.log.length <= prevCount) return;

    const latestEntries = session.log.slice(0, Math.min(3, session.log.length - prevCount));
    const now = performance.now();

    for (const entry of latestEntries) {
      const numMatch = entry.text.match(/(\d+)\s*点/);
      const num = numMatch ? numMatch[1] : "";
      if (entry.kind === "special") {
        this.anim = { actor: "player", kind: "special", start: now, duration: 540 };
        this.spawnSlash(390, 108, "#4bc493", 18);
        const critTag = entry.text.includes("暴击") || entry.text.includes("会心") ? " 暴击!" : "";
        if (num) this.floats.push({ x: 430, y: 74, text: `-${num}${critTag}`, color: critTag ? "#e8b343" : "#7ee2b4", born: now });
      } else if (entry.kind === "action") {
        this.anim = { actor: "player", kind: "attack", start: now, duration: 420 };
        this.spawnSlash(395, 112, "#8fd6ba", 11);
        if (num) this.floats.push({ x: 430, y: 78, text: `-${num}`, color: "#f0f4f1", born: now });
      } else if (entry.kind === "enemy" || entry.kind === "debuff") {
        this.anim = { actor: "enemy", kind: "attack", start: now, duration: 460 };
        this.spawnSlash(175, 112, "#e06458", 13);
        if (num) this.floats.push({ x: 150, y: 76, text: `-${num}`, color: "#e86a5e", born: now });
      } else if (entry.kind === "heal") {
        if (entry.text.includes("避开") || entry.text.includes("躲过")) {
          this.floats.push({ x: 155, y: 74, text: "轻功闪避", color: "#8bd4eb", born: now });
        } else {
          this.anim = { actor: "player", kind: "guard", start: now, duration: 480 };
          this.spawnSlash(160, 108, "#58c996", 12);
          this.floats.push({ x: 155, y: 74, text: "运功调息", color: "#6be0a6", born: now });
        }
      } else if (entry.kind === "miss") {
        this.floats.push({ x: 430, y: 80, text: "闪避", color: "#9eb0a5", born: now });
      }
    }
  }

  spawnSlash(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 3.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.8,
        r: 2 + Math.random() * 2.8,
        color,
        life: 1,
      });
    }
  }

  loop(now) {
    this.rafId = requestAnimationFrame((t) => this.loop(t));
    if (!this.canvas || !this.canvas.isConnected || !this.getContext) return;
    const { state, combat, isDark } = this.getContext();
    if (!state || !combat || !combat.active) return;

    this.triggerFromCombatDiff(combat);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = this.canvas.clientWidth || 620;
    const cssH = this.canvas.clientHeight || 175;
    if (this.canvas.width !== Math.round(cssW * dpr) || this.canvas.height !== Math.round(cssH * dpr)) {
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
    }

    const ctx = this.canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr * (cssW / 600), dpr * (cssH / 176));

    const time = now * 0.001;
    let shakeX = 0;
    let pPose = combat.player.guarding ? "guard" : "idle";
    let ePose = "idle";
    let pOffsetX = 0;
    let eOffsetX = 0;

    if (this.anim) {
      const prog = (now - this.anim.start) / this.anim.duration;
      if (prog >= 1) {
        this.anim = null;
      } else {
        const lunge = Math.sin(prog * Math.PI);
        if (this.anim.actor === "player") {
          if (this.anim.kind === "guard") {
            pPose = "guard";
          } else {
            pPose = this.anim.kind;
            pOffsetX = lunge * 115;
            if (prog > 0.35 && prog < 0.72) {
              ePose = "hurt";
              shakeX = Math.sin(now * 0.09) * 3.5;
            }
          }
        } else {
          ePose = "attack";
          eOffsetX = -lunge * 115;
          if (prog > 0.35 && prog < 0.72) {
            pPose = "hurt";
            shakeX = Math.sin(now * 0.09) * 3.5;
          }
        }
      }
    }

    ctx.translate(shakeX, 0);

    // 水墨远山与地面背景
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 176);
    if (isDark) {
      bgGrad.addColorStop(0, "#18211d");
      bgGrad.addColorStop(1, "#222b26");
    } else {
      bgGrad.addColorStop(0, "#eef0e6");
      bgGrad.addColorStop(1, "#e2e6d9");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-10, 0, 620, 176);

    // 远山剪影
    ctx.fillStyle = isDark ? "rgba(110, 150, 128, 0.12)" : "rgba(42, 99, 71, 0.1)";
    ctx.beginPath();
    ctx.moveTo(0, 130);
    ctx.quadraticCurveTo(110, 62, 230, 112);
    ctx.quadraticCurveTo(360, 56, 480, 108);
    ctx.quadraticCurveTo(545, 78, 600, 124);
    ctx.lineTo(600, 176);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();

    // 竹影点缀
    ctx.strokeStyle = isDark ? "rgba(140, 195, 162, 0.15)" : "rgba(42, 99, 71, 0.14)";
    ctx.lineWidth = 3;
    for (const bx of [46, 62, 535, 554]) {
      ctx.beginPath();
      ctx.moveTo(bx, 150);
      ctx.lineTo(bx + Math.sin(time + bx) * 3, 18);
      ctx.stroke();
    }

    // 地面水墨线
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(35,50,40,0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(30, 144);
    ctx.lineTo(570, 144);
    ctx.stroke();

    // 剑气拖尾弧光
    if (this.anim && this.anim.kind !== "guard") {
      const prog = (now - this.anim.start) / this.anim.duration;
      if (prog > 0.25 && prog < 0.7) {
        ctx.save();
        ctx.strokeStyle =
          this.anim.actor === "player"
            ? this.anim.kind === "special" ? "#e8b343" : "#6bd4a5"
            : "#e06458";
        ctx.lineWidth = this.anim.kind === "special" ? 5 : 3;
        ctx.globalAlpha = 1 - Math.abs(prog - 0.48) * 4;
        const cx = this.anim.actor === "player" ? 415 : 185;
        ctx.beginPath();
        ctx.arc(cx, 110, 36, -0.9, 1.1);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 绘制双方侠客
    drawWuxiaCharacter(ctx, 165 + pOffsetX, 142, {
      style: getPlayerVisual(state),
      scale: 1.42,
      facing: 1,
      time,
      pose: pPose,
      isPlayer: true,
      label: state.name,
      isDark,
    });

    drawWuxiaCharacter(ctx, 435 + eOffsetX, 142, {
      style: getNpcVisual(combat.npcId || "wandering_swordsman"),
      scale: 1.42,
      facing: -1,
      time: time + 1.2,
      pose: ePose,
      highlight: Boolean(combat.enemy.telegraph),
      label: combat.enemy.name,
      isDark,
    });

    // 粒子特效
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.08;
      pt.life -= 0.04;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 飘字伤害
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      const age = (now - f.born) / 950;
      if (age >= 1) {
        this.floats.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.font = '700 18px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#111";
      ctx.fillText(f.text, f.x + 1, f.y - age * 36 + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - age * 36);
      ctx.restore();
    }

    ctx.restore();
  }
}
