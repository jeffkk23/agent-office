// Agent Office — Real-time Web Audio Physical Mechanical Keyboard & UI Alert Engine
// Default muted; when toggled on, synthesizes realistic subtle tactile ("thocky") keystrokes
// proportional to the number of currently busy AI workers + crisp chime on approval alerts.
window.AGENT_OFFICE_SOUND = (() => {
  let ctx = null;
  let enabled = false;
  let timer = null;
  let busyCount = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playKeystroke(heavy = false) {
    const c = ensureCtx();
    if (!c || !enabled) return;
    const now = c.currentTime;

    // 1) Low-end keycap "thock" body resonance (150-240Hz)
    const osc = c.createOscillator();
    const g1 = c.createGain();
    osc.type = 'triangle';
    const baseF = heavy ? 135 + Math.random() * 25 : 185 + Math.random() * 55;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.032);
    g1.gain.setValueAtTime(heavy ? 0.055 : 0.036, now);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    osc.connect(g1).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.04);

    // 2) Short filtered tactile switch click transient (1.6-3.2kHz)
    const len = Math.floor(c.sampleRate * 0.014);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.0024));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1750 + Math.random() * 1100, now);
    bp.Q.setValueAtTime(1.8, now);
    const g2 = c.createGain();
    g2.gain.setValueAtTime(heavy ? 0.045 : 0.032, now);
    src.connect(bp).connect(g2).connect(c.destination);
    src.start(now);
  }

  function playAlertChime() {
    const c = ensureCtx();
    if (!c || !enabled) return;
    const now = c.currentTime;
    [880, 1174.66].forEach((freq, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.065, now + i * 0.09 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.32);
      o.connect(g).connect(c.destination);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 0.34);
    });
  }

  function scheduleLoop() {
    clearTimeout(timer);
    if (!enabled) return;
    if (busyCount > 0 && !document.hidden) {
      playKeystroke(Math.random() < 0.16);
      // Typing cadence scales naturally with busy worker count (human bursts)
      const density = Math.min(8, busyCount);
      const baseMs = Math.max(85, 340 - density * 30);
      const jitter = Math.random() * 140 + (Math.random() < 0.14 ? 260 : 0);
      timer = setTimeout(scheduleLoop, baseMs + jitter);
    } else {
      timer = setTimeout(scheduleLoop, 600);
    }
  }

  return {
    toggle() {
      enabled = !enabled;
      if (enabled) {
        ensureCtx();
        playKeystroke(true);
        scheduleLoop();
      } else {
        clearTimeout(timer);
      }
      return enabled;
    },
    isOn: () => enabled,
    setBusyCount(n) {
      busyCount = Math.max(0, Number(n) || 0);
    },
    alert: playAlertChime,
  };
})();
