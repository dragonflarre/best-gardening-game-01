// Verdant Seasons — synthesized sound: no audio files, no network.
// A tiny WebAudio blip per action, plus a soft pentatonic pluck on new days.

let audioCtx = null;

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0, slideTo = null) {
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function makeSfx(state) {
  return function sfx(name) {
    if (state.muted) return;
    try {
      if (name === 'click') tone(660, 0.06, 'square', 0.03);
      else if (name === 'plant') { tone(392, 0.1, 'triangle', 0.07); tone(523, 0.12, 'triangle', 0.06, 0.07); }
      else if (name === 'water') { tone(880, 0.08, 'sine', 0.05, 0, 440); tone(660, 0.1, 'sine', 0.04, 0.08, 330); }
      else if (name === 'harvest') { tone(523, 0.1, 'triangle', 0.08); tone(659, 0.1, 'triangle', 0.08, 0.08); tone(784, 0.16, 'triangle', 0.08, 0.16); }
      else if (name === 'squash') tone(220, 0.12, 'sawtooth', 0.05, 0, 110);
      else if (name === 'clear') tone(330, 0.09, 'triangle', 0.06, 0, 180);
      else if (name === 'buy') { tone(988, 0.07, 'square', 0.04); tone(1319, 0.09, 'square', 0.04, 0.06); }
      else if (name === 'sell') { tone(784, 0.1, 'triangle', 0.07); tone(1047, 0.18, 'triangle', 0.07, 0.09); }
      else if (name === 'day') { tone(262, 0.14, 'triangle', 0.05); tone(330, 0.14, 'triangle', 0.05, 0.1); tone(392, 0.2, 'triangle', 0.05, 0.2); }
      else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.13)); }
      else if (name === 'lose') { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, i * 0.16)); }
    } catch {
      // Audio is decoration; never break the game.
    }
  };
}
