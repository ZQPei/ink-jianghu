// 墨韵江湖 — 高精度国风武侠人物精灵与半身立绘绘制引擎

const SECT_PALETTE = {
  none: { robe: "#2f5749", robeDark: "#1e3b31", inner: "#ebe6d8", sash: "#a83d33", hair: "#1a1f1d", hat: "band", cloak: "#3a6958" },
  qingcheng: { robe: "#246653", robeDark: "#174236", inner: "#eef5f0", sash: "#cfa44e", hair: "#181d1b", hat: "crown", cloak: "#2d7c65" },
  songshan: { robe: "#be7d2a", robeDark: "#875316", inner: "#f5e3c6", sash: "#8f2e28", hair: "#cfa882", hat: "monk", cloak: "#a8382c" },
  xiaoyao: { robe: "#246978", robeDark: "#174650", inner: "#edf7f9", sash: "#dcc588", hair: "#1a2024", hat: "crown", cloak: "#338496" },
  tangmen: { robe: "#483566", robeDark: "#2d1f42", inner: "#e4dcf0", sash: "#42a37a", hair: "#171420", hat: "veil", cloak: "#3a2954" },
  xuedao: { robe: "#8f2626", robeDark: "#5c1616", inner: "#2c1e1f", sash: "#e0ab48", hair: "#1a1414", hat: "straw", cloak: "#6e1c1c" },
};

const NPC_STYLES = {
  storyteller: { robe: "#4e6278", robeDark: "#334252", inner: "#f2eee2", sash: "#ad7d3c", hair: "#484d52", hat: "scholar", prop: "fan", beard: "short" },
  beggar_old: { robe: "#746858", robeDark: "#4f463b", inner: "#9c917e", sash: "#453e34", hair: "#8e8b85", hat: "messy", prop: "staff", beard: "long" },
  mayor: { robe: "#364b66", robeDark: "#233145", inner: "#ece4cf", sash: "#c4923b", hair: "#7e8287", hat: "official", prop: "scroll", beard: "long" },
  constable: { robe: "#263547", robeDark: "#182330", inner: "#a8352d", sash: "#cfa046", hair: "#191e24", hat: "guard", prop: "blade" },
  scholar_gu: { robe: "#465e53", robeDark: "#2c3d35", inner: "#f4f0e4", sash: "#36423d", hair: "#a6aaa8", hat: "scholar", prop: "scroll", beard: "long" },
  pawn_boss: { robe: "#6e5235", robeDark: "#4a3521", inner: "#eed391", sash: "#8f342a", hair: "#2b251f", hat: "cap", prop: "none", beard: "short" },
  innkeeper: { robe: "#964d3d", robeDark: "#693125", inner: "#f7e7d8", sash: "#3e5e4d", hair: "#211918", hat: "hairpin", prop: "none" },
  wandering_swordsman: { robe: "#2d5f52", robeDark: "#1b3d34", inner: "#e4ede8", sash: "#273330", hair: "#191e1c", hat: "straw", prop: "sword", cloak: "#3a7364" },
  blacksmith: { robe: "#57433c", robeDark: "#382a25", inner: "#2e2826", sash: "#bf5830", hair: "#1f1b19", hat: "band", prop: "hammer", beard: "short" },
  doctor_ping: { robe: "#e3dfd1", robeDark: "#c2bda9", inner: "#3e705a", sash: "#56826d", hair: "#b6bab5", hat: "bun", prop: "herb", beard: "long" },
  coach_ping: { robe: "#4a3d35", robeDark: "#302621", inner: "#dfd0ba", sash: "#a3392e", hair: "#241f1c", hat: "band", prop: "fist", beard: "short" },
  sparring_disciple: { robe: "#5f7065", robeDark: "#404d45", inner: "#ebe7da", sash: "#48544c", hair: "#1d211f", hat: "band", prop: "fist" },
  tailor_lin: { robe: "#8c536e", robeDark: "#61364b", inner: "#f7e7ef", sash: "#d9a857", hair: "#21181c", hat: "hairpin", prop: "none" },
  escort_captain: { robe: "#5c4836", robeDark: "#3d2f22", inner: "#dec08e", sash: "#a63a2b", hair: "#2e2620", hat: "straw", prop: "blade", beard: "short" },
  bandit_scout: { robe: "#25292e", robeDark: "#15181c", inner: "#632b32", sash: "#992c2c", hair: "#141618", hat: "mask", prop: "blade" },
  drunken_hermit: { robe: "#6d7d74", robeDark: "#4a5750", inner: "#eceae0", sash: "#a85a36", hair: "#d4d8d5", hat: "messy", prop: "gourd", beard: "long", cloak: "#7b8c82" },
  travel_merchant: { robe: "#9c6b30", robeDark: "#6b471d", inner: "#f5e4b3", sash: "#276b75", hair: "#261c14", hat: "turban", prop: "none", beard: "short" },
  highway_robber: { robe: "#4a312c", robeDark: "#2e1d1a", inner: "#211a19", sash: "#bd4232", hair: "#1a1412", hat: "band", prop: "blade", beard: "short" },
  master_qingcheng: { robe: "#1f5948", robeDark: "#133b2f", inner: "#f2f7f3", sash: "#d9b35b", hair: "#bec4bf", hat: "crown", prop: "sword", beard: "long", cloak: "#2c735e" },
  elder_qingcheng: { robe: "#2f6e5b", robeDark: "#1e4a3d", inner: "#e8f2ec", sash: "#bfa152", hair: "#1b211e", hat: "bun", prop: "sword" },
  master_songshan: { robe: "#c47f25", robeDark: "#8c5614", inner: "#a12d25", sash: "#ebca78", hair: "#dbb995", hat: "monk", prop: "staff", beard: "long", cloak: "#9e2b24" },
  elder_songshan: { robe: "#a86b24", robeDark: "#754815", inner: "#ebd8b9", sash: "#7d3126", hair: "#d6b592", hat: "monk", prop: "fist" },
  master_xiaoyao: { robe: "#1e6370", robeDark: "#12424a", inner: "#f0f9fa", sash: "#dec681", hair: "#2b3538", hat: "crown", prop: "fan", cloak: "#2b7e8e" },
  elder_xiaoyao: { robe: "#337a87", robeDark: "#21535c", inner: "#e6f4f6", sash: "#bda976", hair: "#1d2528", hat: "hairpin", prop: "fan" },
  master_tangmen: { robe: "#422d5e", robeDark: "#291a3d", inner: "#e6dcf5", sash: "#46ad82", hair: "#c7c5cf", hat: "crown", prop: "hidden", cloak: "#523975" },
  elder_tangmen: { robe: "#503b70", robeDark: "#34244a", inner: "#dbd0ed", sash: "#3a966f", hair: "#181421", hat: "veil", prop: "hidden" },
  master_xuedao: { robe: "#992121", robeDark: "#631313", inner: "#261616", sash: "#e6af49", hair: "#a6a09d", hat: "monk", prop: "blade", beard: "long", cloak: "#7a1818" },
  xuedao_raider: { robe: "#782424", robeDark: "#4f1515", inner: "#301f1f", sash: "#bd843b", hair: "#211818", hat: "band", prop: "blade" },
  arena_keeper: { robe: "#455361", robeDark: "#2b3540", inner: "#ede9dd", sash: "#b88e42", hair: "#bcc0c4", hat: "scholar", prop: "scroll", beard: "short" },
  nameless_monk: { robe: "#70746e", robeDark: "#4d504b", inner: "#dcdfd8", sash: "#525550", hair: "#d4d6d0", hat: "monk", prop: "staff", beard: "long", aura: "rgba(218, 195, 130, 0.25)" },
  xuanming_guard: { robe: "#261f33", robeDark: "#161121", inner: "#73398c", sash: "#ad3648", hair: "#14101c", hat: "mask", prop: "blade" },
  boss_ye_wuhen: { robe: "#1b1424", robeDark: "#0e0a14", inner: "#99324a", sash: "#a862d9", hair: "#e0dae8", hat: "crown", prop: "sword", cloak: "#341c47", aura: "rgba(168, 98, 217, 0.36)" },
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
    robe: "#445750",
    robeDark: "#2c3834",
    inner: "#ebe7dc",
    sash: "#a34639",
    hair: "#1e2220",
    hat: "bun",
    prop: "sword",
  };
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

/**
 * 绘制精细古风武侠全身精灵（用于 2D 地图探索与战斗舞台）
 */
export function drawWuxiaCharacter(ctx, x, y, opts = {}) {
  const {
    style = SECT_PALETTE.none,
    scale = 1,
    facing = 1,
    walkPhase = 0,
    isMoving = false,
    time = 0,
    pose = "idle", // idle | attack | special | guard | hurt
    isPlayer = false,
    highlight = false,
    questMark = false,
    label = "",
    isDark = false,
    alpha = 1,
    flashWhite = false,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * -3.5 : Math.sin(time * 2.8) * 1.1;
  const legSwing = isMoving ? Math.sin(walkPhase) * 5.2 : 0;
  const wind = Math.sin(time * 3.4 + x * 0.02) * 2.2;

  // 地面柔和投影 + 选中/主角光圈
  if (alpha > 0.7) {
    if (highlight || isPlayer) {
      const pulse = 1 + Math.sin(time * 4) * 0.06;
      ctx.beginPath();
      ctx.ellipse(0, -1, 17 * scale * pulse, 7 * scale * pulse, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isPlayer
        ? isDark ? "rgba(142, 212, 168, 0.85)" : "rgba(38, 102, 71, 0.78)"
        : "rgba(222, 166, 68, 0.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 1, 14 * scale, 5.4 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.5)" : "rgba(25, 38, 30, 0.22)";
    ctx.fill();
  }

  // 高手/Boss 气场光晕
  if (style.aura && alpha > 0.7) {
    const r = (28 + Math.sin(time * 3.6) * 3.5) * scale;
    const grad = ctx.createRadialGradient(0, -24 * scale, 3, 0, -24 * scale, r);
    grad.addColorStop(0, style.aura);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -24 * scale, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 人物本体
  ctx.save();
  ctx.scale(scale * facing, scale);

  let tilt = 0;
  let shiftX = 0;
  if (pose === "attack") { tilt = 0.16; shiftX = 5; }
  else if (pose === "special") { tilt = 0.25; shiftX = 8; }
  else if (pose === "hurt") { tilt = -0.22; shiftX = -6; }
  else if (pose === "guard") { tilt = -0.07; }

  ctx.translate(shiftX, bob);
  ctx.rotate(tilt);

  // 飘动披风（若有）
  if (style.cloak) {
    ctx.fillStyle = style.cloak;
    ctx.beginPath();
    ctx.moveTo(-6, -27);
    ctx.quadraticCurveTo(-15 - wind * 0.7, -16, -15 - wind, -4);
    ctx.lineTo(-4, -6);
    ctx.closePath();
    ctx.fill();
  }

  // 飘动发带/脑后长发
  if (style.hat !== "monk") {
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.quadraticCurveTo(-11 - wind * 0.5, -24, -10 - wind * 0.8, -17);
    ctx.lineTo(-5, -20);
    ctx.closePath();
    ctx.fill();
  }

  // 双腿与布靴
  ctx.strokeStyle = "#232624";
  ctx.lineWidth = 3.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.lineTo(-4.5 - legSwing * 0.6, -1.5);
  ctx.moveTo(4, -9);
  ctx.lineTo(4.5 + legSwing * 0.6, -1.5);
  ctx.stroke();

  // 下摆与长袍主体（带明暗渐变）
  const robeGrad = ctx.createLinearGradient(-12, -28, 12, -5);
  robeGrad.addColorStop(0, style.robe);
  robeGrad.addColorStop(1, style.robeDark || style.robe);
  ctx.fillStyle = flashWhite ? "#ffffff" : robeGrad;
  ctx.beginPath();
  ctx.moveTo(-8.5, -27);
  ctx.lineTo(8.5, -27);
  ctx.quadraticCurveTo(11, -15, 12.5 + (isMoving ? Math.sin(walkPhase) * 1.4 : 0), -5.5);
  ctx.lineTo(-12.5 - (isMoving ? Math.sin(walkPhase) * 1.4 : 0), -5.5);
  ctx.quadraticCurveTo(-11, -15, -8.5, -27);
  ctx.closePath();
  ctx.fill();

  // 衣摆滚边与中缝
  ctx.strokeStyle = style.inner;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, -6.5);
  ctx.lineTo(11, -6.5);
  ctx.stroke();

  // 交领中衣
  ctx.fillStyle = style.inner;
  ctx.beginPath();
  ctx.moveTo(-5, -27);
  ctx.lineTo(5, -27);
  ctx.lineTo(1, -17.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = style.robeDark || "#222";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-5, -27);
  ctx.lineTo(2.5, -17);
  ctx.moveTo(5, -27);
  ctx.lineTo(-0.5, -20.5);
  ctx.stroke();

  // 束腰宽带与垂绦
  ctx.fillStyle = style.sash;
  roundRect(ctx, -9.5, -17.5, 19, 3.8, 1.5);
  ctx.fill();
  ctx.fillRect(1.5, -14, 2.8, 7.5);
  // 腰佩玉扣
  ctx.fillStyle = "#e6cb7a";
  ctx.beginPath();
  ctx.arc(0, -15.6, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // 后臂宽袖
  ctx.fillStyle = style.robeDark || style.robe;
  ctx.beginPath();
  ctx.ellipse(-9, -21, 3.6, 6.2, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // 颈部与头部
  ctx.fillStyle = "#eac7a2";
  ctx.fillRect(-2.4, -30, 4.8, 4);

  ctx.fillStyle = flashWhite ? "#ffffff" : "#f5d8b8";
  ctx.beginPath();
  ctx.arc(0, -35.5, 8.6, 0, Math.PI * 2);
  ctx.fill();

  // 淡雅颊红
  ctx.fillStyle = "rgba(218, 118, 102, 0.22)";
  ctx.beginPath();
  ctx.ellipse(5.2, -33.2, 2.1, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // 蒙面巾
  if (style.hat === "mask" || style.hat === "veil") {
    ctx.fillStyle = style.hat === "mask" ? "#1e2026" : "#513f6e";
    ctx.beginPath();
    ctx.arc(0, -34.2, 8.6, 0.06 * Math.PI, 0.94 * Math.PI);
    ctx.fill();
  }

  // 眉眼
  ctx.strokeStyle = "#26201c";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0.8, -38.3);
  ctx.lineTo(3.8, -38.1);
  ctx.moveTo(4.6, -38.1);
  ctx.lineTo(7.1, -38.4);
  ctx.stroke();

  ctx.fillStyle = "#191817";
  ctx.beginPath();
  ctx.arc(2.5, -35.8, 1.25, 0, Math.PI * 2);
  ctx.arc(5.8, -35.8, 1.15, 0, Math.PI * 2);
  ctx.fill();
  // 眼神微高光
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(2.9, -36.2, 0.42, 0, Math.PI * 2);
  ctx.arc(6.1, -36.2, 0.38, 0, Math.PI * 2);
  ctx.fill();

  // 胡须
  if (style.beard === "long") {
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.moveTo(1.5, -30.5);
    ctx.quadraticCurveTo(4.5, -24, 2.2, -21);
    ctx.quadraticCurveTo(0, -25, 0, -30.5);
    ctx.closePath();
    ctx.fill();
  } else if (style.beard === "short") {
    ctx.fillStyle = style.hair;
    ctx.fillRect(1.5, -31.2, 4.5, 1.8);
  }

  // 头发与古风冠帽
  drawHairAndHat(ctx, style, wind);

  // 前臂袖口与兵器
  ctx.fillStyle = style.robe;
  ctx.beginPath();
  ctx.ellipse(8.2, -21, 3.8, 6.2, pose === "attack" ? -0.75 : -0.25, 0, Math.PI * 2);
  ctx.fill();

  drawHeldProp(ctx, style.prop, pose, time);

  // 架招太极护盾弧
  if (pose === "guard") {
    ctx.strokeStyle = "rgba(102, 212, 160, 0.9)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(3, -22, 26, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }

  ctx.restore();

  // 头顶主线/悬赏朱砂惊叹印
  if (questMark && alpha > 0.7) {
    const qy = (-58 - Math.sin(time * 4.8) * 3) * scale;
    ctx.save();
    ctx.fillStyle = "#bf3930";
    ctx.beginPath();
    ctx.arc(0, qy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 0, qy + 0.5);
    ctx.restore();
  }

  // 精致名牌
  if (label && alpha > 0.7) {
    ctx.save();
    ctx.font = '600 11.5px "PingFang SC", sans-serif';
    const w = ctx.measureText(label).width + 14;
    const ly = 13;
    ctx.fillStyle = isDark ? "rgba(18, 24, 20, 0.86)" : "rgba(255, 253, 246, 0.92)";
    ctx.strokeStyle = isPlayer
      ? isDark ? "#8ec9a4" : "#266346"
      : isDark ? "rgba(255,255,255,0.16)" : "rgba(35,45,38,0.18)";
    ctx.lineWidth = 1.1;
    roundRect(ctx, -w / 2, ly - 8.5, w, 17, 8.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isPlayer
      ? isDark ? "#b5edd0" : "#1d5439"
      : isDark ? "#eaece6" : "#1f2922";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, ly + 0.6);
    ctx.restore();
  }

  ctx.restore();
}

function drawHairAndHat(ctx, style, wind) {
  if (style.hat !== "monk") {
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.arc(0, -37.2, 8.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    // 额前碎发
    ctx.beginPath();
    ctx.moveTo(-6, -40);
    ctx.lineTo(-2, -37.5);
    ctx.lineTo(1, -40);
    ctx.lineTo(4.5, -37.5);
    ctx.lineTo(7, -40);
    ctx.closePath();
    ctx.fill();
  }

  if (style.hat === "bun" || style.hat === "crown" || style.hat === "hairpin") {
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.arc(-0.5, -46, 3.9, 0, Math.PI * 2);
    ctx.fill();
    if (style.hat === "crown") {
      ctx.fillStyle = "#dbb258";
      roundRect(ctx, -4, -48, 8, 3.4, 1);
      ctx.fill();
    } else if (style.hat === "hairpin") {
      ctx.strokeStyle = "#e3b859";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, -45.5);
      ctx.lineTo(6.5, -46.5);
      ctx.stroke();
      ctx.fillStyle = "#c7483e";
      ctx.beginPath();
      ctx.arc(7, -46.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style.hat === "straw") {
    const hatGrad = ctx.createLinearGradient(0, -52, 0, -39);
    hatGrad.addColorStop(0, "#dfca99");
    hatGrad.addColorStop(1, "#ad9058");
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = "#7a6134";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-18, -39.5);
    ctx.quadraticCurveTo(0, -54, 18, -39.5);
    ctx.quadraticCurveTo(0, -37.5, -18, -39.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style.hat === "scholar" || style.hat === "official") {
    ctx.fillStyle = style.hat === "official" ? "#263140" : "#35423c";
    roundRect(ctx, -7.5, -47, 15, 6.5, 2);
    ctx.fill();
    ctx.fillRect(-10.5, -41.5, 21, 2.2);
    if (style.hat === "official") {
      ctx.fillStyle = "#263140";
      ctx.fillRect(-15, -44.5, 5, 2.2);
      ctx.fillRect(10, -44.5, 5, 2.2);
    }
  } else if (style.hat === "band") {
    ctx.fillStyle = style.sash;
    ctx.fillRect(-8.4, -41, 16.8, 2.8);
    // 飘动抹额尾带
    ctx.strokeStyle = style.sash;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -39.5);
    ctx.quadraticCurveTo(-13, -38, -14 - wind * 0.5, -34);
    ctx.stroke();
  } else if (style.hat === "cap") {
    ctx.fillStyle = "#4d3622";
    ctx.beginPath();
    ctx.arc(0, -39, 8.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#d9b052";
    ctx.beginPath();
    ctx.arc(0, -47.2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hat === "turban") {
    ctx.fillStyle = "#f2ead4";
    ctx.beginPath();
    ctx.ellipse(0, -42, 10.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b7a85";
    ctx.beginPath();
    ctx.arc(3, -43, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hat === "guard") {
    ctx.fillStyle = "#293442";
    ctx.beginPath();
    ctx.moveTo(-12, -40);
    ctx.lineTo(0, -50);
    ctx.lineTo(12, -40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b8382e";
    ctx.beginPath();
    ctx.arc(0, -50.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hat === "monk") {
    ctx.fillStyle = "#a38060";
    ctx.beginPath();
    ctx.arc(1.5, -40.2, 0.85, 0, Math.PI * 2);
    ctx.arc(3.8, -40.2, 0.85, 0, Math.PI * 2);
    ctx.arc(2.6, -42.1, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeldProp(ctx, prop, pose, time) {
  ctx.save();
  const swing = pose === "attack" ? 0.95 : pose === "special" ? 1.25 : Math.sin(time * 2.4) * 0.05;
  ctx.translate(10, -19);
  ctx.rotate(swing);

  if (prop === "sword") {
    // 剑刃高光
    ctx.strokeStyle = "#e6f0f5";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(16, -20);
    ctx.stroke();
    ctx.strokeStyle = "#8aa5b5";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.lineTo(15, -19);
    ctx.stroke();
    // 护手与剑穗
    ctx.strokeStyle = "#d4a84c";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-3.5, -1);
    ctx.lineTo(4.5, 4.5);
    ctx.stroke();
  } else if (prop === "blade") {
    ctx.strokeStyle = "#c8d2d8";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(12, -8, 15, -20);
    ctx.stroke();
    ctx.strokeStyle = "#943027";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, 5);
    ctx.lineTo(2, 0);
    ctx.stroke();
  } else if (prop === "staff") {
    ctx.strokeStyle = "#825b34";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, 16);
    ctx.lineTo(5, -24);
    ctx.stroke();
  } else if (prop === "fan") {
    ctx.fillStyle = "#f7f3e8";
    ctx.strokeStyle = "#59635d";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 12, -1.3, -0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === "hammer") {
    ctx.strokeStyle = "#6e4e32";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(9, -13);
    ctx.stroke();
    ctx.fillStyle = "#484f57";
    roundRect(ctx, 4, -18, 11, 7, 1.5);
    ctx.fill();
  } else if (prop === "gourd") {
    ctx.fillStyle = "#cf8d3a";
    ctx.beginPath();
    ctx.arc(3, 1, 4.8, 0, Math.PI * 2);
    ctx.arc(3, -5.2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a8362a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, -2.5);
    ctx.lineTo(7, -2.5);
    ctx.stroke();
  } else if (prop === "scroll") {
    ctx.fillStyle = "#f2e9cf";
    ctx.fillRect(-1.5, -7, 6, 12);
    ctx.fillStyle = "#8c4a2e";
    ctx.fillRect(-2.5, -8, 8, 2.2);
    ctx.fillRect(-2.5, 4.5, 8, 2.2);
  } else if (prop === "hidden") {
    ctx.fillStyle = "#80cbff";
    ctx.beginPath();
    ctx.moveTo(1, -4);
    ctx.lineTo(14, -9);
    ctx.lineTo(5, 1);
    ctx.closePath();
    ctx.fill();
  } else if (prop === "herb") {
    ctx.fillStyle = "#488f64";
    ctx.beginPath();
    ctx.arc(3, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d9c89c";
    ctx.fillRect(1, 0, 4, 6);
  }
  ctx.restore();
}

/**
 * 绘制圆形国风半身头像（用于左上角侠客玉牌与 NPC 互动卡片）
 */
export function renderPortraitDataURL(style, isDark = false) {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext("2d");

  const grad = ctx.createRadialGradient(48, 36, 6, 48, 48, 52);
  if (isDark) {
    grad.addColorStop(0, "#2f4036");
    grad.addColorStop(1, "#18211c");
  } else {
    grad.addColorStop(0, "#faf6ea");
    grad.addColorStop(1, "#dde4d5");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);

  // 远山微景
  ctx.fillStyle = isDark ? "rgba(142,201,164,0.12)" : "rgba(42,99,71,0.12)";
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.quadraticCurveTo(32, 48, 62, 68);
  ctx.quadraticCurveTo(80, 56, 96, 70);
  ctx.lineTo(96, 96);
  ctx.lineTo(0, 96);
  ctx.closePath();
  ctx.fill();

  drawWuxiaCharacter(ctx, 48, 124, {
    style,
    scale: 1.95,
    facing: 1,
    time: 0,
    isDark,
  });

  return c.toDataURL("image/png");
}
