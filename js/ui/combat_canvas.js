// 墨韵江湖 — 电影级 2D 武侠动画战斗舞台 Canvas（身法残影、门派剑气刀罡、Hitstop、受击闪白与音效联动）

import { LOCATIONS } from "../data/world.js";
import { drawWuxiaCharacter, getPlayerVisual, getNpcVisual } from "./sprites.js";
import { sound } from "./audio.js";

export class CombatStageController {
  constructor() {
    this.canvas = null;
    this.rafId = null;
    this.anim = null;
    this.particles = [];
    this.slashes = [];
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
    const skillCat = session.player.atkSkill?.weaponReq || session.player.atkSkill?.category || "unarmed";

    for (const entry of latestEntries) {
      const numMatch = entry.text.match(/(\d+)\s*点/);
      const num = numMatch ? numMatch[1] : "";

      if (entry.kind === "special") {
        this.anim = { actor: "player", kind: "special", skillCat, start: now, duration: 600 };
        const color = skillCat === "blade" ? "#eb5946" : skillCat === "hidden" ? "#77c2ff" : skillCat === "unarmed" ? "#f0be51" : "#67e0ad";
        this.spawnBurst(430, 134, color, 26);
        this.slashes.push({ x: 430, y: 126, color, radius: 52, born: now, heavy: true, skillCat });
        sound.playSlash(true);
        const critTag = entry.text.includes("暴击") || entry.text.includes("会心") ? " 暴击!" : "";
        if (num) this.floats.push({ x: 445, y: 84, text: `-${num}${critTag}`, color: critTag ? "#f5c451" : "#80ebb8", big: Boolean(critTag), born: now });
      } else if (entry.kind === "action") {
        this.anim = { actor: "player", kind: "attack", skillCat, start: now, duration: 460 };
        const color = skillCat === "blade" ? "#e87e6b" : skillCat === "hidden" ? "#8fd3ff" : "#96e3c2";
        this.spawnBurst(430, 138, color, 14);
        this.slashes.push({ x: 430, y: 132, color, radius: 36, born: now, heavy: false, skillCat });
        sound.playSlash(false);
        if (num) this.floats.push({ x: 445, y: 88, text: `-${num}`, color: "#f7faf7", big: false, born: now });
      } else if (entry.kind === "enemy" || entry.kind === "debuff") {
        this.anim = { actor: "enemy", kind: "attack", skillCat: "blade", start: now, duration: 500 };
        const isPoison = entry.text.includes("毒");
        const color = isPoison ? "#b56ef0" : "#e86458";
        this.spawnBurst(175, 136, color, 16);
        this.slashes.push({ x: 175, y: 130, color, radius: 40, born: now, heavy: entry.text.includes("【"), skillCat: "blade" });
        sound.playHurt();
        if (num) this.floats.push({ x: 158, y: 86, text: `-${num}`, color: isPoison ? "#cf94ff" : "#f07265", big: false, born: now });
      } else if (entry.kind === "heal") {
        if (entry.text.includes("避开") || entry.text.includes("躲过")) {
          this.floats.push({ x: 162, y: 86, text: "轻功闪避", color: "#8ad7f0", big: false, born: now });
        } else {
          this.anim = { actor: "player", kind: "guard", start: now, duration: 520 };
          this.spawnBurst(170, 134, "#67e0a8", 16);
          sound.playChime();
          this.floats.push({ x: 162, y: 82, text: "运功调息", color: "#76eba9", big: false, born: now });
        }
      } else if (entry.kind === "miss") {
        this.floats.push({ x: 442, y: 90, text: "身法闪避", color: "#a4b8ac", big: false, born: now });
      }
    }
  }

  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 4.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.1,
        r: 2 + Math.random() * 3.4,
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
    const cssW = this.canvas.clientWidth || 640;
    const cssH = this.canvas.clientHeight || 220;
    if (this.canvas.width !== Math.round(cssW * dpr) || this.canvas.height !== Math.round(cssH * dpr)) {
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
    }

    const ctx = this.canvas.getContext("2d");
    ctx.save();
    const fitScale = Math.min(cssW / 640, cssH / 220);
    const offsetX = (cssW - 640 * fitScale) / 2;
    const offsetY = (cssH - 220 * fitScale) / 2;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = isDark ? "#18221d" : "#dce5d2";
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.translate(offsetX, offsetY);
    ctx.scale(fitScale, fitScale);

    const time = now * 0.001;
    let shakeX = 0;
    let shakeY = 0;
    let pPose = combat.player.guarding ? "guard" : "idle";
    let ePose = "idle";
    let pOffsetX = 0;
    let eOffsetX = 0;
    let pFlash = false;
    let eFlash = false;
    let ghosts = [];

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
            pOffsetX = lunge * 168;
            // 3 道水墨突进残影
            for (let g = 1; g <= 3; g++) {
              ghosts.push({
                isPlayer: true,
                x: 168 + Math.max(0, pOffsetX - g * 28),
                alpha: 0.24 - g * 0.06,
                pose: pPose,
              });
            }
            if (prog > 0.34 && prog < 0.72) {
              ePose = "hurt";
              eFlash = prog > 0.38 && prog < 0.54;
              const amp = this.anim.kind === "special" ? 5.5 : 3;
              shakeX = Math.sin(now * 0.11) * amp;
              shakeY = Math.cos(now * 0.09) * amp * 0.5;
            }
          }
        } else {
          ePose = "attack";
          eOffsetX = -lunge * 168;
          for (let g = 1; g <= 3; g++) {
            ghosts.push({
              isPlayer: false,
              x: 472 + Math.min(0, eOffsetX + g * 28),
              alpha: 0.24 - g * 0.06,
              pose: "attack",
            });
          }
          if (prog > 0.34 && prog < 0.72) {
            pPose = "hurt";
            pFlash = prog > 0.38 && prog < 0.54;
            shakeX = Math.sin(now * 0.11) * 4;
          }
        }
      }
    }

    ctx.translate(shakeX, shakeY);
    this.drawBackdrop(ctx, state, combat, isDark, time);

    const pStyle = getPlayerVisual(state);
    const eStyle = getNpcVisual(combat.npcId || "wandering_swordsman");

    // 残影
    for (const gh of ghosts) {
      drawWuxiaCharacter(ctx, gh.x, 182, {
        style: gh.isPlayer ? pStyle : eStyle,
        scale: 1.56,
        facing: gh.isPlayer ? 1 : -1,
        time,
        pose: gh.pose,
        alpha: gh.alpha,
        isDark,
      });
    }

    // 玩家与对手实体
    drawWuxiaCharacter(ctx, 168 + pOffsetX, 182, {
      style: pStyle,
      scale: 1.56,
      facing: 1,
      time,
      pose: pPose,
      isPlayer: true,
      flashWhite: pFlash,
      label: state.name,
      isDark,
    });

    drawWuxiaCharacter(ctx, 472 + eOffsetX, 182, {
      style: eStyle,
      scale: 1.56,
      facing: -1,
      time: time + 1.1,
      pose: ePose,
      highlight: Boolean(combat.enemy.telegraph),
      flashWhite: eFlash,
      label: combat.enemy.name,
      isDark,
    });

    // 剑气 / 刀罡 / 震波弧光
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const sl = this.slashes[i];
      const age = (now - sl.born) / 380;
      if (age >= 1) {
        this.slashes.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = (sl.heavy ? 6.5 : 3.8) * (1 - age * 0.5);
      if (sl.skillCat === "unarmed") {
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, 14 + age * sl.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (sl.skillCat === "hidden") {
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(sl.x - 80 + age * 70, sl.y + k * 14);
          ctx.lineTo(sl.x - 20 + age * 70, sl.y + k * 10);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, sl.radius, -1.1 + age * 0.4, 1.1 + age * 0.4);
        ctx.stroke();
        if (sl.heavy) {
          ctx.beginPath();
          ctx.arc(sl.x - 10, sl.y - 4, sl.radius * 0.72, -1.3, 0.9);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 粒子火花
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.1;
      pt.life -= 0.036;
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

    // 书法风伤害飘字
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      const age = (now - f.born) / 1050;
      if (age >= 1) {
        this.floats.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - Math.pow(age, 1.8);
      const pop = age < 0.15 ? 0.8 + (age / 0.15) * 0.35 : 1.05;
      ctx.translate(f.x, f.y - age * 44);
      ctx.scale(pop, pop);
      ctx.font = `800 ${f.big ? 24 : 19}px "Songti SC", "PingFang SC", serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillText(f.text, 1.5, 1.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  drawBackdrop(ctx, state, combat, isDark, time) {
    const loc = LOCATIONS[state.location];
    const isBoss = combat.mode === "boss" || state.location === "heifeng";
    const isArena = combat.mode === "arena" || state.location === "sword_peak";

    // 天幕渐变
    const sky = ctx.createLinearGradient(0, 0, 0, 220);
    if (isBoss) {
      sky.addColorStop(0, "#171124");
      sky.addColorStop(1, "#2b1d38");
    } else if (isArena) {
      sky.addColorStop(0, isDark ? "#17242c" : "#dce8ed");
      sky.addColorStop(1, isDark ? "#23323b" : "#eef2eb");
    } else if (isDark) {
      sky.addColorStop(0, "#131d19");
      sky.addColorStop(1, "#202e27");
    } else {
      sky.addColorStop(0, "#ecefe3");
      sky.addColorStop(1, "#d9e2cf");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-15, -10, 670, 240);

    // 孤月 / 朝阳
    ctx.fillStyle = isBoss
      ? "rgba(182, 92, 148, 0.28)"
      : isDark
      ? "rgba(244, 232, 190, 0.22)"
      : "rgba(218, 128, 72, 0.22)";
    ctx.beginPath();
    ctx.arc(320, 62, 34, 0, Math.PI * 2);
    ctx.fill();

    // 远山两层水墨剪影
    ctx.fillStyle = isBoss
      ? "rgba(92, 48, 124, 0.25)"
      : isDark
      ? "rgba(86, 132, 108, 0.16)"
      : "rgba(46, 102, 74, 0.12)";
    ctx.beginPath();
    ctx.moveTo(-10, 175);
    ctx.quadraticCurveTo(120, 74, 260, 142);
    ctx.quadraticCurveTo(400, 66, 540, 136);
    ctx.lineTo(660, 175);
    ctx.lineTo(660, 225);
    ctx.lineTo(-10, 225);
    ctx.closePath();
    ctx.fill();

    // 飘动云雾带
    ctx.fillStyle = isDark || isBoss ? "rgba(255,255,255,0.045)" : "rgba(255,255,255,0.38)";
    const cx = (time * 16) % 680;
    ctx.beginPath();
    ctx.ellipse(cx - 100, 138, 140, 18, 0, 0, Math.PI * 2);
    ctx.ellipse((cx + 260) % 680 - 40, 118, 120, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 两侧竹影（非玄冥殿）
    if (!isBoss) {
      ctx.strokeStyle = isDark ? "rgba(128, 192, 154, 0.18)" : "rgba(42, 99, 71, 0.18)";
      ctx.lineWidth = 3.5;
      for (const bx of [36, 54, 586, 606]) {
        ctx.beginPath();
        ctx.moveTo(bx, 195);
        ctx.quadraticCurveTo(bx + Math.sin(time * 1.6 + bx) * 4, 100, bx + Math.sin(time * 1.6 + bx) * 7, 14);
        ctx.stroke();
      }
    }

    // 石台演武地面
    ctx.fillStyle = isBoss ? "#1e1629" : isDark ? "#242e28" : "#d3cebc";
    ctx.fillRect(-15, 182, 670, 48);
    ctx.strokeStyle = isBoss ? "rgba(182, 112, 228, 0.35)" : isDark ? "rgba(142,201,164,0.22)" : "rgba(70,88,75,0.25)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 182);
    ctx.lineTo(640, 182);
    ctx.stroke();

    // 地域水墨印记
    if (loc) {
      ctx.font = '600 11px "Songti SC", serif';
      ctx.fillStyle = isDark || isBoss ? "rgba(255,255,255,0.28)" : "rgba(40,56,46,0.34)";
      ctx.textAlign = "center";
      ctx.fillText(`— ${loc.name} · 决战台 —`, 320, 26);
    }
  }
}
