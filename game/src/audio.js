// Emberfall Isle — tiny synthesized sounds. No audio files: every effect is a
// short WebAudio oscillator blip, so the game stays fully offline and silent
// until the player first presses a key or clicks.
let audioCtx = null;

function audioEnsure() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
  return audioCtx;
}

function beep(freq, dur, type, vol, slideTo) {
  const ctx = audioEnsure();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (e) { /* sound is decoration; never break the game */ }
}

function sfxChop() { beep(180, 0.09, 'square', 0.05, 90); }
function sfxPickup() { beep(660, 0.12, 'sine', 0.07, 990); }
function sfxEat() { beep(520, 0.1, 'sine', 0.06, 780); beep(780, 0.14, 'sine', 0.05, 1040); }
function sfxBuild() { beep(140, 0.16, 'triangle', 0.09, 70); beep(220, 0.12, 'triangle', 0.06, 110); }
function sfxHurt() { beep(220, 0.22, 'sawtooth', 0.08, 110); }
function sfxSwing() { beep(900, 0.08, 'sine', 0.04, 300); }
function sfxHowl() { beep(620, 0.7, 'sine', 0.05, 880); beep(880, 0.5, 'sine', 0.035, 620); }
function sfxWin() { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.25, 'sine', 0.07); }, i * 140); }); }
function sfxLose() { [400, 320, 240, 160].forEach(function (f, i) { setTimeout(function () { beep(f, 0.3, 'triangle', 0.07); }, i * 160); }); }
function sfxDawn() { beep(440, 0.3, 'sine', 0.05, 660); }
