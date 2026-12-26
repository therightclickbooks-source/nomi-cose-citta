// Il foglio con le lettere: dove stanno e quale viene bucata. Funzioni pure, uguali su tutti i telefoni.
import { LETTERE } from './parole.js';
export const L = 300, H = 380; // misure del foglio; x si misura sulla faccia con le lettere

export function dado(seme) { let a = seme >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Posizione delle 19 lettere, mescolate a ogni partita. */
export function posti(seme) {
  const d = dado(seme), l = [...LETTERE];
  for (let i = l.length - 1; i > 0; i--) { const k = d() * (i + 1) | 0; [l[i], l[k]] = [l[k], l[i]]; }
  return l.map((l, i) => { const r = i / 4 | 0, c = i % 4; return { l, x: (i < 16 ? 46 + c * 69 : 78 + c * 72) + (d() - .5) * 17, y: 50 + r * 70 + (d() - .5) * 15, g: (d() - .5) * 26 }; });
}
const uscita = (l, buchi, vietate) => buchi.some(b => b[2] === l) || vietate.includes(l);
/** Punta in (x, y): restituisce il buco {x, y, l}, 'fuori' oppure 'gia' se quella lettera è già uscita. */
export function colpisci(P, buchi, x, y, vietate = []) {
  if (!(x >= 4 && x <= L - 4 && y >= 4 && y <= H - 4)) return 'fuori';
  const p = P.map(q => ({ q, d: Math.hypot(q.x - x, q.y - y) })).sort((a, b) => a.d - b.d)[0];
  if (uscita(p.q.l, buchi, vietate)) return 'gia';
  const k = p.d > 14 ? 14 / p.d : 1; // il buco finisce sempre sulla lettera più vicina
  return { x: Math.round(p.q.x + (x - p.q.x) * k), y: Math.round(p.q.y + (y - p.q.y) * k), l: p.q.l };
}
/** Primo buco di un foglio nuovo: nessuno ha ancora visto dove sono le lettere, quindi se lì ne capita una vietata si rimescola. */
export function primoBuco(seme, x, y, vietate) {
  for (let s = seme; ; s = (s + 1) % 2 ** 31) { const h = colpisci(posti(s), [], x, y, vietate); if (h !== 'gia') return { seme: s, h }; }
}
export function aCaso(P, buchi, rnd = Math.random, vietate = []) {
  const l = P.filter(p => !uscita(p.l, buchi, vietate)), p = l[rnd() * l.length | 0];
  return { x: Math.round(p.x + (rnd() - .5) * 18), y: Math.round(p.y + (rnd() - .5) * 18), l: p.l };
}
