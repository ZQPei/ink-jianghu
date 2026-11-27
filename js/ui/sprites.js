// 墨韵江湖 — 国风极简矢量角色精灵绘制器（支持地图漫步与战斗演出）

const SECT_PALETTE = {
  none: { robe: "#3a5a4e", trim: "#d7ccb8", sash: "#9e4036", hair: "#1f2421", hat: "band" },
  qingcheng: { robe: "#2c6b58", trim: "#e6efe9", sash: "#c9a85c", hair: "#1e2220", hat: "bun" },
  songshan: { robe: "#b57a2e", trim: "#f2dec0", sash: "#8c332b", hair: "#c8a98a", hat: "monk" },
  xiaoyao: { robe: "#2c6f7a", trim: "#e4f2f4", sash: "#d8c493", hair: "#1c2224", hat: "crown" },
  tangmen: { robe: "#4c3b68", trim: "#ded5ec", sash: "#4fa882", hair: "#1b1824", hat: "veil" },
  xuedao: { robe: "#8f2b29", trim: "#2d1f20", sash: "#e0a952", hair: "#1c1515", hat: "straw" },
};

const NPC_STYLES = {
  storyteller: { robe: "#5b6d82", trim: "#ece9df", sash: "#a6793b", hair: "#4a4e52", hat: "scholar", prop: "fan" },
  beggar_old: { robe: "#766c5c", trim: "#a89d8a", sash: "#4b453b", hair: "#8c8984", hat: "none", prop: "staff" },
  mayor: { robe: "#3f536e", trim: "#dfd6be", sash: "#b8893a", hair: "#777b80", hat: "official", prop: "scroll" },
  constable: { robe: "#2d3b4d", trim: "#96342c", sash: "#c49642", hair: "#1d2228", hat: "guard", prop: "blade" },
  scholar_gu: { robe: "#4e6158", trim: "#f2eee2", sash: "#3a4540", hair: "#9ea2a0", hat: "scholar", prop: "scroll" },
  pawn_boss: { robe: "#6e553b", trim: "#e4c47a", sash: "#8a382e", hair: "#322b25", hat: "cap", prop: "none" },
  innkeeper: { robe: "#945242", trim: "#f3e3d3", sash: "#466353", hair: "#241d1c", hat: "bun", prop: "none" },
  wandering_swordsman: { robe: "#38685c", trim: "#dfe9e4", sash: "#2d3936", hair: "#1d2220", hat: "straw", prop: "sword" },
  blacksmith: { robe: "#594842", trim: "#2f2a28", sash: "#b85b35", hair: "#211d1b", hat: "band", prop: "hammer" },
  doctor_ping: { robe: "#e3e0d3", trim: "#467560", sash: "#638a76", hair: "#b8bab5", hat: "bun", prop: "herb" },
  coach_ping: { robe: "#4d4039", trim: "#d9c9b2", sash: "#9e3b30", hair: "#2b2522", hat: "band", prop: "fist" },
  sparring_disciple: { robe: "#68786d", trim: "#e6e2d5", sash: "#525e56", hair: "#222623", hat: "band", prop: "fist" },
  tailor_lin: { robe: "#8a5a73", trim: "#f3e4ec", sash: "#d4a65a", hair: "#241b20", hat: "bun", prop: "none" },
  escort_captain: { robe: "#5e4c3a", trim: "#d4b584", sash: "#a33c2e", hair: "#362d26", hat: "straw", prop: "blade" },
  bandit_scout: { robe: "#2a2d30", trim: "#593036", sash: "#8f2c2c", hair: "#17181a", hat: "mask", prop: "blade" },
  drunken_hermit: { robe: "#78857d", trim: "#e8e6dc", sash: "#a15838", hair: "#cfd3d0", hat: "none", prop: "gourd" },
  travel_merchant: { robe: "#996c34", trim: "#f0dfa8", sash: "#2e6d75", hair: "#2a2016", hat: "turban", prop: "none" },
  highway_robber: { robe: "#4d3531", trim: "#241d1c", sash: "#b54233", hair: "#1d1715", hat: "band", prop: "blade" },
  master_qingcheng: { robe: "#255e4d", trim: "#eef5f0", sash: "#d4b05e", hair: "#b8beb9", hat: "crown", prop: "sword" },
  elder_qingcheng: { robe: "#367360", trim: "#e4efe8", sash: "#b89c52", hair: "#1e2421", hat: "bun", prop: "sword" },
  master_songshan: { robe: "#c28029", trim: "#9c2f27", sash: "#e5c67a", hair: "#d8b896", hat: "monk", prop: "staff" },
  elder_songshan: { robe: "#a66d28", trim: "#e8d5b5", sash: "#7a3329", hair: "#d4b492", hat: "monk", prop: "fist" },
  master_xiaoyao: { robe: "#256975", trim: "#eef7f8", sash: "#d9c282", hair: "#313b3d", hat: "crown", prop: "fan" },
  elder_xiaoyao: { robe: "#3b808c", trim: "#e4f2f4", sash: "#b8a878", hair: "#21292b", hat: "bun", prop: "fan" },
  master_tangmen: { robe: "#473263", trim: "#e2d8f0", sash: "#4ca67e", hair: "#c2c0c9", hat: "crown", prop: "hidden" },
  elder_tangmen: { robe: "#564175", trim: "#d7cce8", sash: "#3f9470", hair: "#1c1824", hat: "veil", prop: "hidden" },
  master_xuedao: { robe: "#962424", trim: "#291818", sash: "#e0ab48", hair: "#9e9896", hat: "monk", prop: "blade" },
  xuedao_raider: { robe: "#782828", trim: "#332222", sash: "#b8823c", hair: "#241b1b", hat: "band", prop: "blade" },
  arena_keeper: { robe: "#4d5966", trim: "#e8e4d8", sash: "#b08942", hair: "#b8bcc0", hat: "scholar", prop: "scroll" },
  nameless_monk: { robe: "#7a7d78", trim: "#d8dad4", sash: "#565954", hair: "#cfd1cc", hat: "monk", prop: "staff" },
  xuanming_guard: { robe: "#2b2436", trim: "#6e3b85", sash: "#a8384a", hair: "#18141f", hat: "mask", prop: "blade" },
  boss_ye_wuhen: { robe: "#1e1726", trim: "#8f3448", sash: "#9e5ec9", hair: "#d9d4e3", hat: "crown", prop: "sword", aura: "#9e5ec9" },
};

export function getPlayerVisual(state) {
  const base = SECT_PALETTE[state?.sect] || SECT_PALETTE.none;
  let prop = "fist";
  const wId = state?.equipment?.weapon || "";
  if (wId.includes("sword")) prop = "sword";
  else if (wId.includes("blade")) prop = "blade";
  else if (wId.includes("dart") || wId.includes("box")) prop = "hidden";
  return { ...base, prop };
}

export function getNpcVisual(npcId) {
  return NPC_STYLES[npcId] || {
    robe: "#4c5c56",
    trim: "#e6e2d6",
    sash: "#9e483c",
    hair: "#242826",
    hat: "bun",
    prop: "sword",
  };
}

/**
 * 绘制精致国风矢量小侠客
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x 脚底中心 X
 * @param {number} y 脚底中心 Y
 * @param {object} opts
 */
export function drawWuxiaCharacter(ctx, x, y, opts = {}) {
  const {
    style = SECT_PALETTE.none,
    scale = 1,
    facing = 1, // 1 朝右, -1 朝左
    walkPhase = 0, // 行走周期弧度
    isMoving = false,
    time = 0,
    pose = "idle", // idle | attack | special | guard | hurt
    isPlayer = false,
    highlight = false,
    questMark = false,
    label = "",
    isDark = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * -3.2 : Math.sin(time * 3.1) * 1.1;
  const legSwing = isMoving ? Math.sin(walkPhase) * 4.5 : 0;

  // 脚下阴影与光环
  ctx.save();
  if (highlight || isPlayer) {
    ctx.beginPath();
    ctx.ellipse(0, -1, 15 * scale, 6.2 * scale, 0, 0, Math.PI * 2);
    ctx.strokeStyle = isPlayer ? (isDark ? "rgba(142,201,164,0.85)" : "rgba(42,99,71,0.75)") : "rgba(218,162,72,0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 12 * scale, 4.8 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? "rgba(0,0,0,0.45)" : "rgba(25,35,28,0.22)";
  ctx.fill();
  ctx.restore();

  // Boss 气场
  if (style.aura) {
    ctx.save();
    const r = (20 + Math.sin(time * 4) * 3) * scale;
    const grad = ctx.createRadialGradient(0, -18 * scale, 2, 0, -18 * scale, r);
    grad.addColorStop(0, "rgba(158, 94, 201, 0.34)");
    grad.addColorStop(1, "rgba(158, 94, 201, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -18 * scale, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 角色本体（应用朝向与动作倾斜）
  ctx.save();
  ctx.scale(scale * facing, scale);
  let tilt = 0;
  let shiftX = 0;
  if (pose === "attack") { tilt = 0.16; shiftX = 4; }
  else if (pose === "special") { tilt = 0.24; shiftX = 7; }
  else if (pose === "hurt") { tilt = -0.22; shiftX = -5; }
  else if (pose === "guard") { tilt = -0.06; }
  ctx.translate(shiftX, bob);
  ctx.rotate(tilt);

  // 双足
  ctx.strokeStyle = "#222624";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.lineTo(-4 - legSwing * 0.55, -1);
  ctx.moveTo(4, -6);
  ctx.lineTo(4 + legSwing * 0.55, -1);
  ctx.stroke();

  // 披风/衣摆
  ctx.fillStyle = style.robe;
  ctx.beginPath();
  ctx.moveTo(-8, -22);
  ctx.lineTo(8, -22);
  ctx.lineTo(11 + (isMoving ? Math.sin(walkPhase) * 1.5 : 0), -5);
  ctx.lineTo(-11 - (isMoving ? Math.sin(walkPhase) * 1.5 : 0), -5);
  ctx.closePath();
  ctx.fill();

  // 交领白边/滚边
  ctx.strokeStyle = style.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(2, -13);
  ctx.moveTo(4, -22);
  ctx.lineTo(-1, -16);
  ctx.stroke();

  // 腰带
  ctx.fillStyle = style.sash;
  ctx.fillRect(-8.5, -14.5, 17, 3.2);

  // 头部
  ctx.fillStyle = "#f2d6b6";
  ctx.beginPath();
  ctx.arc(0, -29, 7.6, 0, Math.PI * 2);
  ctx.fill();

  // 蒙面巾
  if (style.hat === "mask" || style.hat === "veil") {
    ctx.fillStyle = style.hat === "mask" ? "#23252a" : "#5a4975";
    ctx.beginPath();
    ctx.arc(0, -28.2, 7.5, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.fill();
  }

  // 眼睛（朝右看）
  ctx.fillStyle = "#1b1d1c";
  ctx.beginPath();
  ctx.arc(2.8, -29.3, 1.15, 0, Math.PI * 2);
  ctx.arc(5.4, -29.3, 1.05, 0, Math.PI * 2);
  ctx.fill();

  // 头发与帽饰
  if (style.hat !== "monk") {
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.arc(0, -30.5, 7.8, Math.PI * 0.95, Math.PI * 2.08);
    ctx.fill();
  }

  if (style.hat === "bun" || style.hat === "crown") {
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.arc(-0.5, -38.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    if (style.hat === "crown") {
      ctx.fillStyle = "#d9b25f";
      ctx.fillRect(-3.2, -40.2, 6.4, 2.4);
    }
  } else if (style.hat === "straw") {
    // 江湖斗笠
    ctx.fillStyle = "#cdb482";
    ctx.strokeStyle = "#8a7248";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-15, -33.5);
    ctx.quadraticCurveTo(0, -45, 15, -33.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style.hat === "scholar" || style.hat === "official") {
    ctx.fillStyle = style.hat === "official" ? "#2a3340" : "#3a4540";
    ctx.fillRect(-7, -39, 14, 5.5);
    ctx.fillRect(-9.5, -34.5, 19, 2);
  } else if (style.hat === "band") {
    ctx.fillStyle = style.sash;
    ctx.fillRect(-7.5, -34.2, 15, 2.4);
  } else if (style.hat === "cap") {
    ctx.fillStyle = "#4d3826";
    ctx.beginPath();
    ctx.arc(0, -32.5, 7.5, Math.PI, 0);
    ctx.fill();
  } else if (style.hat === "turban") {
    ctx.fillStyle = "#eee5cc";
    ctx.beginPath();
    ctx.ellipse(0, -35.5, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hat === "monk") {
    // 僧侣戒疤点
    ctx.fillStyle = "#947455";
    ctx.beginPath();
    ctx.arc(1.5, -33.5, 0.8, 0, Math.PI * 2);
    ctx.arc(3.8, -33.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 手持兵器 / 道具
  drawHeldProp(ctx, style.prop, pose, time);

  // 架招太极护盾光环
  if (pose === "guard") {
    ctx.strokeStyle = "rgba(110, 200, 155, 0.85)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, -18, 22, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }

  ctx.restore();

  // 头顶任务朱砂标记（主线/悬赏目标）
  if (questMark) {
    const qy = (-50 - Math.sin(time * 5) * 2.5) * scale;
    ctx.save();
    ctx.fillStyle = "#c43b31";
    ctx.beginPath();
    ctx.arc(0, qy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 0, qy + 0.5);
    ctx.restore();
  }

  // 脚下或头顶名牌
  if (label) {
    ctx.save();
    ctx.font = `600 ${Math.max(11, Math.round(11.5 * Math.min(scale, 1.1)))}px "PingFang SC", sans-serif`;
    const w = ctx.measureText(label).width + 12;
    const ly = 11;
    ctx.fillStyle = isDark ? "rgba(22, 28, 24, 0.84)" : "rgba(255, 254, 250, 0.9)";
    ctx.strokeStyle = isPlayer
      ? isDark ? "#8ec9a4" : "#2a6347"
      : isDark ? "rgba(255,255,255,0.16)" : "rgba(30,40,34,0.16)";
    ctx.lineWidth = 1;
    roundRect(ctx, -w / 2, ly - 8, w, 17, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isPlayer
      ? isDark ? "#a7e3bd" : "#1f553a"
      : isDark ? "#e6ebe4" : "#1f2822";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, ly + 0.8);
    ctx.restore();
  }

  ctx.restore();
}

function drawHeldProp(ctx, prop, pose, time) {
  ctx.save();
  const swing = pose === "attack" ? 0.85 : pose === "special" ? 1.15 : Math.sin(time * 2.5) * 0.05;
  ctx.translate(8, -16);
  ctx.rotate(swing);

  if (prop === "sword") {
    ctx.strokeStyle = "#d9e3e8";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(13, -15);
    ctx.stroke();
    ctx.strokeStyle = "#c79a44";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, -1);
    ctx.lineTo(4, 4);
    ctx.stroke();
  } else if (prop === "blade") {
    ctx.strokeStyle = "#b8c2c7";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(10, -6, 13, -15);
    ctx.stroke();
    ctx.strokeStyle = "#8a322a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(2, 0);
    ctx.stroke();
  } else if (prop === "staff") {
    ctx.strokeStyle = "#825b36";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2, 14);
    ctx.lineTo(4, -20);
    ctx.stroke();
  } else if (prop === "fan") {
    ctx.fillStyle = "#f2efe4";
    ctx.strokeStyle = "#5c6660";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 10, -1.2, -0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === "hammer") {
    ctx.strokeStyle = "#6e4e32";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(8, -11);
    ctx.stroke();
    ctx.fillStyle = "#484d52";
    ctx.fillRect(4, -15, 9, 6);
  } else if (prop === "gourd") {
    ctx.fillStyle = "#c98b3c";
    ctx.beginPath();
    ctx.arc(3, 1, 4.2, 0, Math.PI * 2);
    ctx.arc(3, -4.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === "scroll") {
    ctx.fillStyle = "#efe6cc";
    ctx.fillRect(-1, -6, 5, 10);
    ctx.fillStyle = "#8c4a2e";
    ctx.fillRect(-1.5, -7, 6, 2);
    ctx.fillRect(-1.5, 4, 6, 2);
  } else if (prop === "hidden") {
    ctx.fillStyle = "#87c9ff";
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(12, -8);
    ctx.lineTo(5, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
