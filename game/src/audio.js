// Emberline Rescue — procedural engine, wind, scoop and drop sound.
// No audio files: two oscillators and filtered noise, started on first input.

export function createAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let windGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 420;
    engine.connect(lowpass).connect(engineGain).connect(ctx.destination);
    engine.start();

    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function blip(freq, seconds, type = 'sine', volume = 0.12) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    unlock: ensure,
    update(game) {
      if (!ctx) return;
      const p = game.plane;
      const flying = game.phase === 'flying';
      engine.frequency.value = 46 + p.throttle * 74 + p.speed * 0.25;
      engineGain.gain.value = flying ? 0.018 + p.throttle * 0.05 : 0;
      windGain.gain.value = flying && p.airborne
        ? Math.min(0.09, p.speed / 1400) + (p.dropping > 0 || p.scooping ? 0.05 : 0)
        : 0;
    },
    drop() { blip(320, 0.5, 'triangle', 0.1); },
    fireOut() { blip(660, 0.22); setTimeout(() => blip(880, 0.3), 130); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.4), i * 150)); },
    lose() { blip(196, 0.8, 'triangle', 0.14); },
  };
}
