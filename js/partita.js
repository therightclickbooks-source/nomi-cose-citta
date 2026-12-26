// Svolgimento della partita. Un solo telefono, il capo, fa avanzare la "regia" R; gli altri mandano le proprie mosse
// e mostrano quello che dice R. Se il capo sparisce, un altro prosegue dalla copia che ha già.
import { CATEGORIE, LETTERE, attive, controlla, punti } from './parole.js';
import { posti, colpisci, primoBuco, aCaso } from './foglio.js';

export const MAX = 10;
export const COLORI = { rosso: '#dc2f35', arancio: '#f07a1f', giallo: '#f6c21c', verde: '#2f9a4a', acqua: '#17a3a3', azzurro: '#3aa0ee', blu: '#2747c4', viola: '#8439c4', rosa: '#ef5fa4', marrone: '#87553a' };
export const SEGNI = ['stella', 'razzo', 'gatto', 'pesce', 'fiore', 'fulmine', 'fungo', 'barca', 'aereo', 'fantasma', 'luna', 'cuore'];
export const SCELTE = { n: [3, 5, 10], conto: [10, 20, 30] };
export const FASI = ['sala', 'buca', 'mostra', 'scrivi', 'conto', 'raccolta', 'scopri', 'punti', 'fine'];
export const AMMETTE = ['buca', 'mostra', 'scrivi']; // fasi in cui chi arriva gioca già la lettera in corso
export const T = { buca: 45000, assente: 4000, mostra: 6000, massimo: 180000, raccolta: 5000, prima: 700, resta: 5000, ricorso: 6000, punti: 9000 };
export const passoDi = n => n > 6 ? 700 : 950; // ogni quanto si scopre una parola

export const opzioni = () => ({ cat: CATEGORIE.map(c => c.id), n: 5, conto: 20 });
export const giro = R => R.g * 100 + R.m; // numero unico di ogni lettera giocata
export const caselle = R => attive(R.op.cat, R.let);
// Il foglio (seme, buchi) passa da una partita all'altra: si cambia solo quando sono uscite tutte le lettere.
// lett: lettere di questa partita. let: ultima lettera uscita, anche mentre si aspetta il buco dopo.
const VUOTO = { seme: 0, buchi: [], let: '' };
export const nuovaRegia = (capo, vecchio = VUOTO) => ({ e: 1, rv: 1, k: capo, g: 1, m: 0, fase: 'sala', t: 0, op: opzioni(), ord: [], seme: vecchio.seme, buchi: vecchio.buchi, let: vecchio.let, lett: [], tu: 0, stop: null, w: {}, es: {}, j: 0, pt: {}, via: {} });

/** Tra due regie vale quella del capo più recente, poi la più avanti. */
export function migliore(a, b) {
  if (!a || !b) return a || b;
  if (a.e !== b.e) return a.e > b.e ? a : b;
  if (a.k !== b.k) return a.k < b.k ? a : b;
  return a.rv >= b.rv ? a : b;
}

/** Dà a ognuno un colore e un simbolo diversi, tenendo quelli scelti quando si può. */
export function assegna(lista, gia = []) {
  const c = new Set(gia.map(p => p.c)), s = new Set(gia.map(p => p.s));
  return lista.map(p => {
    const col = COLORI[p.c] && !c.has(p.c) ? p.c : Object.keys(COLORI).find(x => !c.has(x)), seg = SEGNI.includes(p.s) && !s.has(p.s) ? p.s : SEGNI.find(x => !s.has(x));
    c.add(col); s.add(seg); return { p: p.p, n: p.n, c: col, s: seg };
  });
}

const avanza = (R, cambi) => ({ ...R, ...cambi, rv: R.rv + 1 });

export const foglioNuovo = R => avanza(R, VUOTO);
const foglioPronto = (R, rnd) => !R.buchi.length || R.buchi.length >= LETTERE.length ? { seme: rnd() * 2 ** 31 | 0, buchi: [] } : {};
/** Lettere che non possono uscire anche se il foglio è nuovo: quelle di questa partita e l'ultima della partita prima. */
export const vietate = R => R.buchi.length || !R.let ? R.lett : [...R.lett, R.let];
/** Buco in (x, y) per la regia R: {seme, h}. Lo calcolano allo stesso modo chi buca e chi fa da capo. */
export const prova = (R, x, y) => R.buchi.length ? { seme: R.seme, h: colpisci(posti(R.seme), R.buchi, x, y, vietate(R)) } : primoBuco(R.seme, x, y, vietate(R));

/** Il capo dà il via. giocatori: stati di chi è in sala, in ordine di arrivo. */
export function comincia(R, giocatori, ora, rnd = Math.random) {
  const ord = assegna(giocatori.slice(0, MAX));
  for (let i = ord.length - 1; i > 0; i--) { const k = rnd() * (i + 1) | 0; [ord[i], ord[k]] = [ord[k], ord[i]]; } // chi buca per primo lo decide la sorte
  return avanza(R, { ord, m: 0, tu: 0, ...foglioPronto(R, rnd), lett: [], pt: Object.fromEntries(ord.map(p => [p.p, []])), fase: 'buca', t: ora, stop: null, w: {}, es: {}, j: 0, via: {} });
}
export const ricomincia = R => avanza(R, { g: R.g + 1, m: 0, fase: 'sala', ord: [], lett: [], stop: null, w: {}, es: {}, j: 0, pt: {}, via: {} });

function prossimo(R, da, presente) { // chi buca: il primo collegato a partire da `da`
  const n = R.ord.length; for (let i = 0; i < n; i++) if (presente(R.ord[(da + i) % n].p)) return (da + i) % n;
  return da % n;
}

export const voci = (R, cat) => R.ord.map((p, i) => ({ p: p.p, esito: R.es[cat]?.[i]?.e ? 'vale' : 'no', k: R.es[cat]?.[i]?.k || '' }));
export const totale = (R, p) => (R.pt[p] || []).reduce((a, b) => a + b, 0);
export function classifica(R) { return R.ord.map(p => ({ ...p, t: totale(R, p.p) })).sort((a, b) => b.t - a.t); }
export const scoperte = R => R.ord.length * passoDi(R.ord.length) + T.prima; // quando si timbrano i punti
const votanti = (R, autore, c) => R.ord.filter(p => p.p !== autore && c.presente(p.p)).length;
export function durataScopri(R, c) {
  const cat = caselle(R)[R.j], aperti = R.es[cat].some((v, i) => v.r && !v.e && votanti(R, R.ord[i].p, c));
  return scoperte(R) + T.resta + (aperti ? T.ricorso : 0);
}

/** Fa posto a chi arriva a partita cominciata: parte da zero nelle lettere già finite. */
function accogli(R, arrivi, finite) {
  const nuovi = assegna(arrivi.filter(s => !R.ord.some(p => p.p === s.p)).slice(0, MAX - R.ord.length), R.ord); if (!nuovi.length) return null;
  return { ord: [...R.ord, ...nuovi], pt: { ...R.pt, ...Object.fromEntries(nuovi.map(p => [p.p, Array(finite).fill(0)])) } };
}

/**
 * Un passo avanti, se è ora. c: { ora, stato(id), presente(id), arrivi: stati di chi vorrebbe entrare, rnd, controlla }.
 * Restituisce la nuova regia oppure null se non cambia nulla.
 */
export function passo(R, c, salta = false) {
  const da = c.ora - R.t, q = giro(R), rnd = c.rnd || Math.random, verdetto = c.controlla || controlla;
  const st = p => { const s = c.stato(p); return s && s.k === q ? s : null; }, presenti = R.ord.filter(p => c.presente(p.p));

  if (AMMETTE.includes(R.fase)) { const a = accogli(R, c.arrivi || [], R.m); if (a) return avanza(R, a); }
  if (R.fase === 'buca') {
    const chi = R.ord[R.tu], b = st(chi.p)?.b;
    let { seme, h } = b ? prova(R, b[0], b[1]) : { seme: R.seme, h: null };
    if (!h || typeof h === 'string') {
      if (!c.presente(chi.p) && da > T.assente && presenti.length) return avanza(R, { tu: prossimo(R, R.tu + 1, c.presente), t: c.ora });
      if (da < T.buca) return null;
      seme = R.seme; h = aCaso(posti(seme), R.buchi, rnd, vietate(R)); // la matita è rimasta ferma troppo a lungo: cade da sola
    }
    return avanza(R, { seme, buchi: [...R.buchi, [h.x, h.y, h.l]], let: h.l, lett: [...R.lett, h.l], fase: 'mostra', t: c.ora });
  }
  if (R.fase === 'mostra') return da >= T.mostra ? avanza(R, { fase: 'scrivi', t: c.ora, stop: null }) : null;
  if (R.fase === 'scrivi') {
    const primo = R.ord.find(p => st(p.p)?.st);
    return primo || da >= T.massimo ? avanza(R, { fase: 'conto', t: c.ora, stop: primo?.p || null }) : null;
  }
  if (R.fase === 'conto') return da >= R.op.conto * 1000 || (presenti.length && presenti.every(p => st(p.p)?.st)) ? avanza(R, { fase: 'raccolta', t: c.ora }) : null;
  if (R.fase === 'raccolta') {
    if (!presenti.every(p => st(p.p)?.w) && da < T.raccolta) return null;
    const cat = caselle(R), w = {}, via = {};
    for (const p of R.ord) { w[p.p] = cat.map((_, i) => st(p.p)?.w?.[i] || ''); if (st(p.p)?.via) via[p.p] = st(p.p).via; }
    const es = Object.fromEntries(cat.map((k, i) => [k, R.ord.map(p => { const v = verdetto(k, R.let, w[p.p][i]); return { e: v.esito === 'vale' ? 1 : 0, k: v.k, q: v.perche || '', f: v.forse || '', r: v.ricorso ? 1 : 0, b: v.brutta ? 1 : 0, s: 0 }; })]));
    return avanza(R, { fase: 'scopri', t: c.ora, j: 0, w, es, via });
  }
  if (R.fase === 'scopri') {
    const cat = caselle(R), k = cat[R.j]; let salvate = false;
    const riga = R.es[k].map((v, i) => { // parole respinte che gli altri accettano lo stesso: basta la metà di chi è collegato
      if (v.e || !v.r) return v;
      const a = R.ord[i].p, si = R.ord.filter(p => p.p !== a && c.presente(p.p) && st(p.p)?.vo?.includes(`${k}/${a}`)).length;
      if (!si || si * 2 < votanti(R, a, c)) return v;
      salvate = true; return { ...v, e: 1, s: 1 };
    });
    if (salvate) return avanza(R, { es: { ...R.es, [k]: riga } });
    if (!salta && da < durataScopri(R, c)) return null;
    if (R.j < cat.length - 1) return avanza(R, { j: R.j + 1, t: c.ora });
    const pt = {}; for (const p of R.ord) pt[p.p] = [...R.pt[p.p], cat.reduce((s, k) => s + punti(voci(R, k))[p.p], 0)];
    return avanza(R, { pt, fase: R.m + 1 >= R.op.n ? 'fine' : 'punti', t: c.ora });
  }
  if (R.fase === 'punti') {
    if (!salta && da < T.punti) return null;
    const S = { ...R, ...accogli(R, c.arrivi || [], R.m + 1) }; return avanza(S, { m: R.m + 1, tu: prossimo(S, R.tu + 1, c.presente), fase: 'buca', t: c.ora, ...foglioPronto(R, rnd), stop: null, w: {}, es: {}, j: 0, via: {} });
  }
  return null;
}

/** Il capo non risponde: prosegue io. scarto: differenza tra il mio orologio e il suo. */
export const subentra = (R, io, scarto) => ({ ...R, e: R.e + 1, rv: R.rv + 1, k: io, t: R.t + scarto });
