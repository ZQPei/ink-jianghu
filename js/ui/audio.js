// 墨韵江湖 — 纯 Web Audio 国风五声与武侠打击音效引擎（零外部资源依赖）

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem("ink_jianghu_muted") === "1";
    } catch {
      this.muted = false;
    }
    this.lastStepAt = 0;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem("ink_jianghu_muted", this.muted ? "1" : "0");
    } catch {}
    if (!this.muted) this.playClick();
    return this.muted;
  }

  // 古琴/木鱼轻点（五声宫商角徵羽）
  playClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(392, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // 青石板轻步声
  playStep() {
    const nowMs = performance.now();
    if (nowMs - this.lastStepAt < 260) return;
    this.lastStepAt = nowMs;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.035), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420 + Math.random() * 140;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
  }

  // 刀剑破风 / 重击声
  playSlash(heavy = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 破风噪声扫频
    const dur = heavy ? 0.22 : 0.14;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(heavy ? 1800 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.16 : 0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(now);

    // 金属/内劲低频冲击
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = heavy ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(heavy ? 240 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
    og.gain.setValueAtTime(heavy ? 0.12 : 0.08, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  // 架招清钟 / 回气声
  playChime() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      g.gain.setValueAtTime(0.055, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.32);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.34);
    });
  }

  // 银两叮当 / 奖励声
  playCoin() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.05, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  // 受击低闷声
  playHurt() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const sound = new SoundEngine();
