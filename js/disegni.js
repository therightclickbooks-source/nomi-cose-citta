// Disegni in SVG: bollini dei giocatori, matita rossa e blu, foglio, coccarda.
import { COLORI } from './partita.js';
import { dado, L, H } from './foglio.js';

const SEGNI = {
  stella: '<path d="M24 6l5.4 11.6 12.6 1.6-9.3 8.7 2.4 12.6L24 34.3 12.9 40.5l2.4-12.6L6 19.2l12.6-1.6z"/>',
  razzo: '<path d="M24 4c7 6 9 14 8 22l5 6v7l-8-4H19l-8 4v-7l5-6C15 18 17 10 24 4z"/><circle cx="24" cy="18" r="4.2" fill="var(--f)"/><path d="M20 37h8l-4 8z"/>',
  gatto: '<path d="M9 8l9 6h12l9-6v19c0 8-7 14-15 14S9 35 9 27z"/><g fill="var(--f)"><ellipse cx="18" cy="24" rx="2.4" ry="3.6"/><ellipse cx="30" cy="24" rx="2.4" ry="3.6"/><path d="M21 30h6l-3 4z"/></g>',
  pesce: '<path d="M5 24c6-10 19-13 28-3l9-8v22l-9-8c-9 10-22 7-28-3z"/><circle cx="14.5" cy="22" r="2.6" fill="var(--f)"/><path d="M22 17c3 4 3 10 0 14" fill="none" stroke="var(--f)" stroke-width="2.2" stroke-linecap="round"/>',
  fiore: [0, 72, 144, 216, 288].map(a => `<ellipse cx="24" cy="13.5" rx="7" ry="8.5" transform="rotate(${a} 24 24)"/>`).join('') + '<circle cx="24" cy="24" r="5.4" fill="var(--f)"/>',
  fulmine: '<path d="M28 4L11 27h11l-3 17 18-25H26z"/>',
  fungo: '<path d="M6 25C6 13 14 7 24 7s18 6 18 18c0 3-36 3-36 0z"/><path d="M18 29h12l2 10c0 3-16 3-16 0z"/><g fill="var(--f)"><circle cx="17" cy="18" r="3.4"/><circle cx="29" cy="14" r="2.8"/><circle cx="33" cy="21.5" r="2.4"/></g>',
  barca: '<path d="M24 8l11 18H13z"/><path d="M4 26l9.5 1.5h21L44 26l-8 13H12z"/><path d="M24 8v18" stroke="var(--f)" stroke-width="2"/>',
  aereo: '<path d="M4 23L44 7 32 40l-9-10z"/><path d="M44 7L23 30v11l5.5-6" fill="none" stroke="var(--f)" stroke-width="2.2" stroke-linejoin="round"/>',
  fantasma: '<path d="M10 42V22c0-9 6-15 14-15s14 6 14 15v20l-5-4-4.500 4-4.500-4-4.500 4-4.500-4z"/><g fill="var(--f)"><ellipse cx="19" cy="21" rx="2.5" ry="3.6"/><ellipse cx="29" cy="21" rx="2.5" ry="3.6"/><ellipse cx="24" cy="29" rx="2.5" ry="2"/></g>',
  luna: '<path d="M30 6a18.500 18.500 0 1 0 12 26A16 16 0 0 1 30 6z"/>',
  cuore: '<path d="M24 41C10 31 6 25 6 18.500 6 8 19 6 24 15 29 6 42 8 42 18.500 42 25 38 31 24 41z"/>',
};
export const segno = (s, colore, fondo) => `<svg viewBox="0 0 48 48" fill="${colore}" style="--f:${fondo}" aria-hidden="true">${SEGNI[s]}</svg>`;
const ONDA = (() => { let d = ''; const p = (r, t) => `${(32 + r * Math.cos(t)).toFixed(1)} ${(32 + r * Math.sin(t)).toFixed(1)}`; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; d += (i ? '' : 'M' + p(27.5, a)) + `Q${p(33.5, a + Math.PI / 16)} ${p(27.5, a + Math.PI / 8)}`; } return d + 'z'; })();
/** g: {c: colore, s: simbolo}, già controllati. */
export function bollino(g) {
  const c = COLORI[g.c], s = g.c === 'giallo' ? '#3b2b00' : '#fff';
  return `<svg class="bol" viewBox="0 0 64 64" role="img" aria-label="${g.s} ${g.c}"><path d="${ONDA}" fill="${c}"/><circle cx="32" cy="32" r="23.5" fill="none" stroke="${s}" stroke-opacity=".55" stroke-width="1.5"/><g transform="translate(14.5 14.5) scale(.73)" fill="${s}" style="--f:${c}">${SEGNI[g.s]}</g></svg>`;
}

/** Matita con la punta in (0,0), inclinata di `gradi`, sollevata di `alta`. */
export function matita(gradi, scala = 1, alta = 0) {
  const corpo = (y, h, a, b, c) => `<path d="M-12 ${y}h7v${h}h-7z" fill="${a}"/><path d="M-5 ${y}h10v${h}h-10z" fill="${b}"/><path d="M5 ${y}h7v${h}h-7z" fill="${c}"/>`;
  return `<g transform="scale(${scala})"><path class="ombra" d="M0 0L-10-34V-296L0-330 10-296V-34z" fill="#0b1f18" opacity=".2" transform="translate(${8 + alta * .5} ${5 + alta * .4}) rotate(${gradi + 9})"/>
  <g class="su" style="transform:translate(${alta * .35}px,${-alta}px)"><g transform="rotate(${gradi})">
  <path d="M0 0L-12-36H12z" fill="#efcf9b"/><path d="M0 0L5-36H12z" fill="#d6ac6e"/><path d="M0 0L-4.300-13Q0-10 4.300-13z" fill="#d8262c"/>
  ${corpo(-292, 130, '#4b72e0', '#2747c4', '#1a318f')}${corpo(-162, 128, '#f0555a', '#d8262c', '#a3171c')}
  <path d="M-12-34q3.500-7 7 0q5-8 10 0q3.500-7 7 0v3q-3.500-6-7 0q-5-7-10 0q-3.500-6-7 0z" fill="#efcf9b"/>
  <path d="M0-330L-12-292H12z" fill="#efcf9b"/><path d="M0-330L5-292H12z" fill="#d6ac6e"/><path d="M0-330L-4.300-317Q0-320 4.300-317z" fill="#2747c4"/>
  <path d="M-12-292q3.500 7 7 0q5 8 10 0q3.500 7 7 0v-2H-12z" fill="#efcf9b"/><path d="M-3-290V-36" stroke="#fff" stroke-opacity=".35" stroke-width="2"/></g></g></g>`;
}

const F = v => v.toFixed(1);
function buco(x, y, seme, uscita) {
  const d = dado(seme * 7919 + 13), N = 9, p = Array.from({ length: N }, (_, i) => { const a = i * 2 * Math.PI / N + (d() - .5) * .4, r = 8 + d() * 3.2; return { a, r, x: x + r * Math.cos(a), y: y + r * Math.sin(a) }; });
  const tondo = (k, dx, dy) => { const q = p.map(o => [x + dx + (o.x - x) * k, y + dy + (o.y - y) * k]), m = q.map((o, i) => { const s = q[(i + 1) % N]; return [(o[0] + s[0]) / 2, (o[1] + s[1]) / 2]; }); return 'M' + m[N - 1].map(F).join(' ') + q.map((o, i) => `Q${o.map(F).join(' ')} ${m[i].map(F).join(' ')}`).join('') + 'z'; };
  // dal lato d'uscita la carta si apre in lembi, dal lato d'entrata resta solo la conca
  const lembi = !uscita ? [] : p.map((o, i) => {
    const q = p[(i + 1) % N], a = o.a + ((q.a - o.a + 6.2832) % 6.2832) * (.3 + d() * .4), R = (o.r + q.r) / 2 + 3 + d() * 9, t = [x + R * Math.cos(a), y + R * Math.sin(a)];
    const c = s => [s.x + (t[0] - s.x) * .5 + Math.cos(a) * 1.5, s.y + (t[1] - s.y) * .5 + Math.sin(a) * 1.5];
    const via = (dx, dy) => { const f = ([u, v]) => `${F(u + dx)} ${F(v + dy)}`; return `M${f([o.x, o.y])}Q${f(c(o))} ${f(t)}Q${f(c(q))} ${f([q.x, q.y])}z`; };
    return [`<path d="${via(2, 2.8)}" fill="#0b1f18" opacity=".2"/>`, `<path d="${via(0, 0)}" fill="${Math.cos(a - .785) > 0 ? '#dfe8f0' : '#fff'}" stroke="#8ea2b4" stroke-width=".8" stroke-linejoin="round"/>`];
  });
  const crepe = [0, 1, 2].map(i => { const a = i * 2.09 + d() * 1.4, s = 17 + d() * 9, u = a + .25; return `<path d="M${F(x + 10 * Math.cos(a))} ${F(y + 10 * Math.sin(a))}Q${F(x + 15 * Math.cos(u))} ${F(y + 15 * Math.sin(u))} ${F(x + s * Math.cos(a))} ${F(y + s * Math.sin(a))}" stroke="#a9bccb" stroke-width="1.1" fill="none"/>`; }).join('');
  return (uscita ? '' : `<path d="${tondo(1.55, .5, .5)}" fill="#dbe4ec"/><path d="${tondo(1.3, .8, 1)}" fill="#c6d3de"/>`) + crepe + `<path d="${tondo(1.08, 0, 0)}" fill="#1d493d"/><path d="${tondo(.86, 1.3, 2)}" fill="#4f9a82"/>` + lembi.map(l => l[0]).join('') + lembi.map(l => l[1]).join('');
}

/** davanti: faccia con le lettere. P: posizioni. buchi: [[x, y, lettera]]. cerchiata: lettera appena uscita. spente: già uscite in questa partita, su un foglio prima. */
export function foglio(davanti, P, buchi, cerchiata, spente = []) {
  const id = davanti ? 'qa' : 'qb', x = v => davanti ? v : L - v, usc = new Set([...buchi.map(b => b[2]), ...spente]), c = P.find(p => p.l === cerchiata);
  const lettere = !davanti ? '' : P.map(p => `<text x="${F(p.x)}" y="${F(p.y + 15)}" transform="rotate(${F(p.g)} ${F(p.x)} ${F(p.y)})" fill="${usc.has(p.l) && p.l !== cerchiata ? '#9fb0c4' : '#1f3fae'}">${p.l}</text>`).join('');
  const cerchio = davanti && c ? `<path class="cerchio" pathLength="1" d="M${F(c.x - 26)} ${F(c.y + 4)}c-3-24 18-34 33-29 20 6 24 30 10 44-15 14-41 9-44-10-2-14 8-26 20-29" fill="none" stroke="#d8262c" stroke-width="4" stroke-linecap="round"/>` : '';
  const orecchia = davanti ? '<path d="M0 352V380H28z" fill="var(--banco)"/><path d="M0 352L28 380 24 356z" fill="#d7e2ea"/>' : '<path d="M300 352V380H272z" fill="var(--banco)"/><path d="M300 352L272 380 276 356z" fill="#d7e2ea"/>';
  return `<svg class="${davanti ? 'davanti' : 'dietro'}" viewBox="0 0 ${L} ${H}" aria-hidden="true"><defs><pattern id="${id}" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" fill="none" stroke="#cfe1f3"/></pattern></defs>
  <path d="M7 9H307V389H7z" fill="#0b1f18" opacity=".16"/><path d="M0 0H300V380H0z" fill="#fff"/><path d="M0 0H300V380H0z" fill="url(#${id})" opacity="${davanti ? 1 : .55}"/>${davanti ? '' : '<path d="M150 0V380M0 190H300" stroke="#dbe5ee" stroke-width="2.5"/>'}
  <g font-family="Stampatello,sans-serif" font-weight="800" font-size="43" text-anchor="middle">${lettere}</g>${buchi.map(b => buco(x(b[0]), b[1], b[0] + b[1], davanti)).join('')}${cerchio}${orecchia}</svg>`;
}

export const coccarda = g => `<svg viewBox="0 0 120 128" class="coccarda" aria-hidden="true"><path d="M38 74L22 124l19-9 9 13 14-46zM82 74l16 50-19-9-9 13-14-46z" fill="#a3171c"/><g transform="translate(60 52)">${Array.from({ length: 14 }, (_, i) => `<path d="M-12-30L0-52 12-30z" fill="${i % 2 ? '#d8262c' : '#f0555a'}" transform="rotate(${(i * 25.714).toFixed(1)})"/>`).join('')}<circle r="37" fill="#fff"/></g><svg x="25" y="17" width="70" height="70" viewBox="0 0 64 64">${bollino(g)}</svg></svg>`;

/** Il quaderno sul banco della prima schermata. */
export const copertina = `<g transform="rotate(-3 165 230)"><path d="M34 22H330q13 0 13 13V446q0 13-13 13H34z" fill="#0b1f18" opacity=".16" transform="translate(12 13)"/><path d="M30 14H326q12 0 12 12V436q0 12-12 12H30z" fill="#b9c4d2" transform="translate(7 3)"/><path d="M30 14H326q12 0 12 12V436q0 12-12 12H30z" fill="#eef3f8" transform="translate(4 1)"/>
  <path d="M24 10H318q13 0 13 13V435q0 13-13 13H24q-4 0-4-4V14q0-4 4-4z" fill="#23398c"/><path d="M20 14q0-4 4-4H44V448H24q-4 0-4-4z" fill="#17265f"/><path d="M44 10h3.500V448H44z" fill="#3553b8"/>
  <rect x="68" y="76" width="236" height="164" rx="12" fill="#fff"/><rect x="69.500" y="77.500" width="233" height="161" rx="11" fill="none" stroke="#d8262c" stroke-width="3"/><rect x="77" y="85" width="218" height="146" rx="6" fill="none" stroke="#d8262c" stroke-width="1.500"/>
  <g font-family="Corsivo,cursive" font-size="34" fill="#23398c"><text x="94" y="146">Nomi,</text><text x="94" y="204">cose, città</text></g>
  <g font-family="Stampatello,sans-serif" font-weight="600" font-size="17" fill="#fff"><text x="80" y="279">Da 2 a 10 giocatori,</text><text x="80" y="302">ognuno dal suo telefono</text></g></g>
  <g transform="translate(40 436)">${matita(68, .98)}</g>`;

// ───────── categorie: una figurina per ognuna, stesso tratto dei bollini
const FIG = {
  nomi: '<rect x="5" y="13" width="38" height="25" rx="5" fill="#d8262c"/><rect x="9" y="22" width="30" height="12" rx="2" fill="#fff"/><path d="M13 30c3-6 5-6 5-1s3 3 5-1 4 4 6 1 3-2 5-2" fill="none" stroke="#1f3fae" stroke-width="2" stroke-linecap="round"/><rect x="20" y="9" width="8" height="8" rx="2" fill="#8e9db0"/><path d="M13 18h22" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
  cognomi: '<rect x="9" y="5" width="30" height="38" rx="5" fill="#c79a3b"/><rect x="12" y="8" width="24" height="32" rx="3" fill="#e8c36a"/><g fill="#fff"><rect x="15" y="12" width="13" height="6" rx="1.5"/><rect x="15" y="21" width="13" height="6" rx="1.5"/><rect x="15" y="30" width="13" height="6" rx="1.5"/></g><g fill="#7a5414"><circle cx="32" cy="15" r="2.2"/><circle cx="32" cy="24" r="2.2"/><circle cx="32" cy="33" r="2.2"/></g>',
  citta: '<path d="M5 42V21h11v21z" fill="#ef5fa4"/><path d="M16 42V9l7-4 7 4v33z" fill="#2747c4"/><path d="M30 42V25l7-6 7 6v17z" fill="#f07a1f"/><g fill="#fff3c4"><path d="M8 25h5v4H8zM8 32h5v4H8zM20 13h6v4h-6zM20 20h6v4h-6zM20 27h6v4h-6z"/><path d="M34 28h6v4h-6z"/></g><path d="M20.500 42v-7h5v7zM34.500 42v-6h5v6z" fill="#17265f"/>',
  animali: '<path d="M8 10l9 5h14l9-5v18c0 9-7 14-16 14S8 37 8 28z" fill="#f07a1f"/><path d="M11 15l5 3-5 4zM37 15l-5 3 5 4z" fill="#ffc9a0"/><ellipse cx="24" cy="33" rx="8.500" ry="6.500" fill="#fff"/><circle cx="17.500" cy="25" r="2.500" fill="#12261f"/><circle cx="30.500" cy="25" r="2.500" fill="#12261f"/><path d="M21.500 29.500h5L24 32.500z" fill="#12261f"/><path d="M24 32.500v3M24 35.500q-3 2-5 0M24 35.500q3 2 5 0" stroke="#12261f" stroke-width="1.600" fill="none" stroke-linecap="round"/>',
  cose: '<path d="M13 5h4v22h-4z" fill="#a8692f"/><path d="M13 8h18v4H13zM13 15h18v4H13z" fill="#c98544"/><path d="M29 5h4v22h-4z" fill="#a8692f"/><path d="M9 26h30v5H9z" fill="#e0a765"/><path d="M11 31h4v12h-4zM33 31h4v12h-4z" fill="#a8692f"/><path d="M15 35h18v3H15z" fill="#c98544"/>',
  indumenti: '<path d="M17 7l-12 7 4 10 5-2v20h20V22l5 2 4-10-12-7c-1 5-13 5-14 0z" fill="#17a3a3"/><path d="M17 7c1 5 13 5 14 0l3 1.700c-2 8-18 8-20 0z" fill="#0d7474"/><path d="M14 28h20v5H14z" fill="#fff"/><path d="M14 36h20v2.500H14z" fill="#f6c21c"/>',
  mestieri: '<path d="M10 23C3 21 4 10 13 11c2-8 20-8 22 0 9-1 10 10 3 12v9H10z" fill="#fff"/><path d="M10 23C3 21 4 10 13 11c2-8 20-8 22 0 9-1 10 10 3 12v9H10z" fill="none" stroke="#8ea2b4" stroke-width="1.800"/><path d="M10 32h28v10H10z" fill="#d8262c"/><path d="M18 22v7M24 20v9M30 22v7" stroke="#b9c7d4" stroke-width="2.200" stroke-linecap="round"/>',
  colori: '<path d="M24 6C12 6 4 14 4 24s8 18 19 18c5 0 5-4 3-7-2-4 0-7 5-7h6c5 0 7-3 7-7C44 12 35 6 24 6z" fill="#d9a066"/><circle cx="14" cy="19" r="4" fill="#d8262c"/><circle cx="24" cy="13.500" r="4" fill="#f6c21c"/><circle cx="34.500" cy="18.500" r="4" fill="#2747c4"/><circle cx="13" cy="30" r="4" fill="#2f9a4a"/>',
  frutta: '<path d="M24 15c-5-5-18-3-18 11 0 10 7 17 12 17 3 0 4-1.500 6-1.500S27 43 30 43c5 0 12-7 12-17 0-14-13-16-18-11z" fill="#d8262c"/><path d="M12 24c0-4 2-6 5-7" stroke="#ff9a9d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 15c0-4 1-7 4-10" stroke="#7a4a1e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M27 10c3-6 10-6 13-4-2 5-8 8-13 4z" fill="#2f9a4a"/>',
};
export const figura = id => `<svg class="fig" viewBox="0 0 48 48" aria-hidden="true">${FIG[id]}</svg>`;

/** Cose da scuola attorno al foglio: gomma e temperino. */
export const gomma = '<svg viewBox="0 0 90 60" class="gomma" aria-hidden="true"><g transform="rotate(-14 45 30)"><path d="M10 18h68q6 0 6 6v18q0 6-6 6H10q-6 0-6-6V24q0-6 6-6z" fill="#0b1f18" opacity=".18" transform="translate(4 5)"/><path d="M8 14h34v28H8q-6 0-6-6V20q0-6 6-6z" fill="#ef7f86"/><path d="M42 14h36q6 0 6 6v16q0 6-6 6H42z" fill="#3f6fd8"/><path d="M42 14h5v28h-5z" fill="#fff"/><path d="M4 36q2 6 8 6h66q6 0 6-6v-3H2z" fill="#0b1f18" opacity=".12"/></g></svg>';
export const temperino = '<svg viewBox="0 0 80 70" class="temperino" aria-hidden="true"><g transform="rotate(12 40 35)"><path d="M14 16h46l8 38H8z" fill="#0b1f18" opacity=".18" transform="translate(4 5)"/><path d="M14 12h46l8 38H6z" fill="#f6c21c"/><path d="M6 50h62l-1-7H7z" fill="#cf9a0c"/><path d="M22 18h30l5 24H17z" fill="#dfe6ee"/><path d="M24 22h26l3 15H21z" fill="#b5c1cf"/><circle cx="37" cy="29.500" r="4" fill="#6d7c8f"/><path d="M34.500 29.500h5" stroke="#dfe6ee" stroke-width="1.500"/></g><path d="M58 56c6-6 14-2 12 4s-10 5-9 0" fill="none" stroke="#e0b277" stroke-width="3.500" stroke-linecap="round"/><path d="M58 56c6-6 14-2 12 4" fill="none" stroke="#d8262c" stroke-width="1.300" stroke-linecap="round"/></svg>';
export const nastro = '<svg viewBox="0 0 100 34" class="nastro" aria-hidden="true"><path d="M3 6l94-3-2 6 3 5-3 5 2 6-94 3 2-6-3-5 3-5z" fill="#f7e29a" opacity=".85"/><path d="M8 11l84-2.500" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></svg>';

/** Podio con i primi tre. l: classifica con i totali. */
export function podio(l) {
  const alti = [96, 68, 48], x = [120, 22, 218], posto = i => l.findIndex(p => p.t === l[i].t);
  return `<svg class="podio" viewBox="0 0 320 236" role="img" aria-label="Podio">${[1, 2, 0].filter(i => l[i]).map(i => { const q = posto(i), h = alti[q], X = x[i], y = 216 - h;
    return `<g class="gradino g${i}"><path d="M${X} ${y}h80v${h}h-80z" fill="${['#d8262c', '#2747c4', '#23398c'][q]}"/><path d="M${X} ${y}h80v9h-80z" fill="#fff" opacity=".28"/><text x="${X + 40}" y="${y + h / 2 + 19}" text-anchor="middle" font-family="Stampatello" font-weight="800" font-size="36" fill="#fff">${q + 1}</text><svg x="${X + 8}" y="${y - 66}" width="64" height="64" viewBox="0 0 64 64">${bollino(l[i])}</svg>${q ? '' : `<path d="M${X + 20} ${y - 66}l5-19 10 10 5-14 5 14 10-10 5 19z" fill="#f6c21c" stroke="#b98a08" stroke-width="1.500" stroke-linejoin="round"/>`}</g>`; }).join('')}<path d="M8 216h304v8H8z" fill="#0b1f18" opacity=".2"/></svg>`;
}
export function coriandoli(n = 46) { const c = Object.values(COLORI); return Array.from({ length: n }, (_, i) => `<i style="left:${(i * 61.8) % 100}%;background:${c[i % 10]};animation-delay:${(i * .13 % 2.2).toFixed(2)}s;animation-duration:${(2.6 + i % 5 * .4).toFixed(1)}s;width:${7 + i % 3 * 3}px;height:${10 + i % 4 * 2}px"></i>`).join(''); }
