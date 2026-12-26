// Suoni costruiti al momento: nessun file audio da scaricare.
let ac = null, uscita = null, rumore = null;
export let muto = false;
try { muto = localStorage.getItem('ncc-muto') === '1'; } catch { /* memoria non disponibile */ }

export function sveglia() { // da chiamare al primo tocco: prima i browser non fanno suonare nulla
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); uscita = ac.createGain(); uscita.gain.value = muto ? 0 : .8;
    const lim = ac.createDynamicsCompressor(); uscita.connect(lim).connect(ac.destination);
    rumore = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function zitto(v) { muto = v; if (uscita) uscita.gain.value = v ? 0 : .8; try { localStorage.setItem('ncc-muto', v ? '1' : '0'); } catch { /* */ } }

function fruscio(t, durata, vol, tipo, f0, f1, q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = rumore; s.loop = true; b.type = tipo; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + durata);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + durata);
  s.connect(b).connect(g).connect(uscita); s.start(t, Math.random()); s.stop(t + durata + .05);
}
function tono(t, durata, vol, forma, f0, f1 = f0) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = forma;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + durata);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + durata);
  o.connect(g).connect(uscita); o.start(t); o.stop(t + durata + .05);
}
const SUONI = {
  strappo: t => { fruscio(t, .07, .9, 'highpass', 900, 3200); fruscio(t + .03, .2, .55, 'bandpass', 2600, 700, .7); tono(t, .09, .5, 'sine', 150, 70); },
  foglio: t => { fruscio(t, .32, .32, 'bandpass', 700, 2600, .6); fruscio(t + .3, .22, .22, 'bandpass', 2200, 600, .6); },
  lettera: t => [659, 880, 1175].forEach((f, i) => tono(t + i * .09, i === 2 ? .5 : .16, .2, 'triangle', f)),
  tic: t => tono(t, .05, .16, 'square', 1300, 900),
  toc: t => tono(t, .09, .28, 'square', 1750, 1500),
  campana: t => { for (let i = 0; i < 7; i++) { tono(t + i * .075, .16, .2, 'square', 1870, 1850); tono(t + i * .075, .2, .12, 'sine', 3120, 3090); } },
  carta: t => fruscio(t, .13, .26, 'bandpass', 1500, 3400, .7),
  timbro: t => { fruscio(t, .09, .6, 'lowpass', 700, 120); tono(t, .12, .6, 'sine', 170, 60); },
  salva: t => { tono(t, .14, .22, 'triangle', 587); tono(t + .11, .3, .22, 'triangle', 988); },
  arriva: t => { tono(t, .18, .2, 'triangle', 523); tono(t + .12, .28, .2, 'triangle', 784); },
  no: t => tono(t, .16, .16, 'square', 170, 120),
  vince: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tono(t + i * .15, i === 5 ? .9 : .22, .2, 'triangle', f)),
};
export function suona(nome) { if (ac && ac.state === 'running' && !muto) SUONI[nome](ac.currentTime + .005); }
export function vibra(m) { if (!muto) try { navigator.vibrate?.(m); } catch { /* */ } }
