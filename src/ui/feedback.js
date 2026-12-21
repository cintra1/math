// Feedback sonoro (Web Audio) e tátil. Nunca lança: qualquer falha é ignorada.

export function createFeedback(settings) {
  let audio = null;

  function getContext() {
    if (audio) return audio;
    try {
      const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
      return audio;
    } catch {
      return null;
    }
  }

  // Uma senoide/quadrada curta com ataque e queda suaves (evita estalo).
  function tone(ctx, { freq, type, ms, gain, at = 0 }) {
    const start = ctx.currentTime + at;
    const end = start + ms / 1000;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  function play(build) {
    try {
      if (!settings.get().sound) return;
      const ctx = getContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume?.().catch(() => {});
      build(ctx);
    } catch {
      // som é opcional
    }
  }

  function vibrate(ms) {
    try {
      if (settings.get().vibration) navigator.vibrate?.(ms);
    } catch {
      // vibração é opcional
    }
  }

  return {
    correct() {
      play((ctx) => tone(ctx, { freq: 880, type: 'sine', ms: 70, gain: 0.08 }));
    },
    wrong() {
      play((ctx) => tone(ctx, { freq: 196, type: 'square', ms: 140, gain: 0.05 }));
      vibrate(40);
    },
    finish() {
      play((ctx) => {
        tone(ctx, { freq: 523, type: 'sine', ms: 90, gain: 0.08, at: 0 });
        tone(ctx, { freq: 659, type: 'sine', ms: 90, gain: 0.08, at: 0.09 });
        tone(ctx, { freq: 784, type: 'sine', ms: 90, gain: 0.08, at: 0.18 });
      });
    },
  };
}
