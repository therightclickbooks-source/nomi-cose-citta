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
export const T = { buca: 45000, assente: 4000, mostra: 6000, massimo: 180000, raccolta: 5000, prima: 700, resta: 5000, ricorso: 6000, punti: 9000, accordo: 9000, visto: 2800, fermo: 90000 };
export const passoDi = n => n > 6 ? 700 : 950; // ogni quanto si scopre una parola

/** Generazione delle categorie: sale di uno quando se ne aggiunge una, che va segnata in NATE. */
export const CV = 1; const NATE = { indumenti: 1 };
export const opzioni = () => ({ cat: CATEGORIE.map(c => c.id), n: 5, conto: 20, cv: CV });
/** Una stanza creata prima della categoria nuova la riceve; quelle spente a mano restano spente. */
const conNuove = o => ({ ...o, cat: CATEGORIE.map(c => c.id).filter(c => o.cat.includes(c) || NATE[c] > (o.cv || 0)), cv: CV });
export const spente = R => R.op.cat.filter(c => !caselle(R).includes(c));
export const giro = R => R.g * 100 + R.m; // numero unico di ogni lettera giocata
export const caselle = R => attive(R.op.cat, R.let);
// Il foglio (seme, buchi) passa da una partita all'altra: si cambia solo quando sono uscite tutte le lettere.
// lett: lettere di questa partita. let: ultima lettera uscita, anche mentre si aspetta il buco dopo.
const VUOTO = { seme: 0, buchi: [], let: '' };
export const nuovaRegia = (capo, vecchio = VUOTO) => ({ e: 1, rv: 1, k: capo, g: 1, m: 0, fase: 'sala', t: 0, op: opzioni(), ord: [], seme: vecchio.seme, buchi: vecchio.buchi, let: vecchio.let, lett: [], tu: 0, stop: null, w: {}, es: {}, j: 0, pt: {}, via: {}, nv: 0, tv: 0 });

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

export const voci = (R, cat) => R.ord.map((p, i) => { const v = R.es[cat]?.[i]; return { p: p.p, esito: v?.e ? 'vale' : 'no', k: v?.k || '', o: v?.o || 0 }; });
export const totale = (R, p) => (R.pt[p] || []).reduce((a, b) => a + b, 0);
export function classifica(R) { return R.ord.map(p => ({ ...p, t: totale(R, p.p) })).sort((a, b) => b.t - a.t); }
export const scoperte = R => R.ord.length * passoDi(R.ord.length) + T.prima; // quando si timbrano i punti

// ── correzioni ── I punti di ogni parola scritta li possono cambiare gli altri giocatori, a maggioranza.
// Voto: "categoria/autore/valore", valore = v (vale, i punti li conta il gioco), 10, 5 oppure 0.
const mosse = (R, c) => p => { const s = c.stato(p); return s && s.k === giro(R) ? s : null; };
/** Chi può correggere la parola di `autore`: tutti gli altri; da soli ci si corregge da sé. */
export const correttori = (R, autore, c) => R.ord.length === 1 ? R.ord : R.ord.filter(p => p.p !== autore && (c.presente(p.p) || mosse(R, c)(p.p)?.vo?.length));
/** Voti sulla parola: {v, 10, 5, 0} con chi li ha dati, più quanti ne servono. */
export function voti(R, cat, autore, c) {
  const n = { v: [], 10: [], 5: [], 0: [] }, chi = correttori(R, autore, c);
  for (const p of chi) { const x = mosse(R, c)(p.p)?.vo?.find(x => x.startsWith(`${cat}/${autore}/`))?.split('/')[2]; if (n[x]) n[x].push(p.p); }
  return { ...n, servono: Math.max(1, Math.ceil(chi.length / 2)), dati: n.v.length + n[10].length + n[5].length + n[0].length };
}
/** Esito dopo i voti. Dipende solo dal verdetto del gioco e dai voti presenti: ritirarne uno rimette tutto com'era. */
function deciso(v, n) {
  const si = n.v.length + n[10].length + n[5].length, no = n[0].length;
  const e = no >= n.servono && no > si ? 0 : si >= n.servono && si > no ? 1 : v.a, o = !e ? 0 : n[10].length >= n.servono && n[10].length > n[5].length ? 10 : n[5].length >= n.servono && n[5].length > n[10].length ? 5 : 0;
  return { ...v, e, o, s: e !== v.a || o ? 1 : 0 };
}
/** C'è una proposta non ancora decisa? */
const sospesa = (R, k, i, c) => { const n = voti(R, k, R.ord[i].p, c), v = R.es[k][i]; return n.dati > 0 && !v.s && n.dati < n.servono; };
function correggi(R, c) {
  const cat = caselle(R), es = {}; let nv = 0, diverso = false;
  for (const k of cat) es[k] = R.es[k].map((v, i) => { if (!R.w[R.ord[i].p]?.[cat.indexOf(k)]) return v; const n = voti(R, k, R.ord[i].p, c), d = deciso(v, n); nv += n.dati; if (d.e !== v.e || d.o !== v.o) diverso = true; return d; });
  if (!diverso && nv === R.nv) return null;
  const S = { ...R, es, nv }; return { es, nv, tv: c.ora, ...(R.fase === 'scopri' ? {} : { pt: Object.fromEntries(R.ord.map(p => [p.p, [...R.pt[p.p].slice(0, R.m), somma(S, p.p)]])) }) };
}
const somma = (R, p) => caselle(R).reduce((s, k) => s + punti(voci(R, k))[p], 0);
/** Chi sta correggendo adesso: finché ce n'è uno il tempo si ferma. */
export const corregge = (R, c) => R.ord.find(p => c.presente(p.p) && mosse(R, c)(p.p)?.pa);

export function durataScopri(R, c) {
  const k = caselle(R)[R.j], righe = R.es[k], respinte = righe.some((v, i) => v.r && !v.e && correttori(R, R.ord[i].p, c).length), aperte = righe.some((_, i) => sospesa(R, k, i, c));
  return Math.max(scoperte(R) + T.resta + (respinte ? T.ricorso : 0), R.tv ? R.tv - R.t + (aperte ? T.accordo : T.visto) : 0);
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

  if ((R.op.cv || 0) < CV && (R.fase === 'sala' || (R.fase === 'buca' && presenti.every(p => c.stato(p.p)?.cv >= CV)))) return avanza(R, { op: conNuove(R.op) });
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
    const es = Object.fromEntries(cat.map((k, i) => [k, R.ord.map(p => { const v = verdetto(k, R.let, w[p.p][i]); const a = v.esito === 'vale' ? 1 : 0; return { a, e: a, k: v.k, q: v.perche || '', f: v.forse || '', r: v.ricorso ? 1 : 0, b: v.brutta ? 1 : 0, s: 0, o: 0 }; })]));
    return avanza(R, { fase: 'scopri', t: c.ora, j: 0, w, es, via, nv: 0, tv: 0 });
  }
  if (['scopri', 'punti', 'fine'].includes(R.fase)) { const n = correggi(R, c); if (n) return avanza(R, n); }
  const fermo = da < T.fermo && corregge(R, c);
  if (R.fase === 'scopri') {
    const cat = caselle(R);
    if (!salta && (fermo || da < durataScopri(R, c))) return null;
    if (R.j < cat.length - 1) return avanza(R, { j: R.j + 1, t: c.ora });
    const pt = {}; for (const p of R.ord) pt[p.p] = [...R.pt[p.p], somma(R, p.p)];
    return avanza(R, { pt, fase: R.m + 1 >= R.op.n ? 'fine' : 'punti', t: c.ora });
  }
  if (R.fase === 'punti') {
    if (!salta && (fermo || da < Math.max(T.punti, R.tv > R.t ? R.tv - R.t + T.visto : 0))) return null;
    const S = { ...R, ...accogli(R, c.arrivi || [], R.m + 1) }; return avanza(S, { m: R.m + 1, tu: prossimo(S, R.tu + 1, c.presente), fase: 'buca', t: c.ora, ...foglioPronto(R, rnd), stop: null, w: {}, es: {}, j: 0, via: {} });
  }
  return null;
}

/** Il capo non risponde: prosegue io. scarto: differenza tra il mio orologio e il suo. */
export const subentra = (R, io, scarto) => ({ ...R, e: R.e + 1, rv: R.rv + 1, k: io, t: R.t + scarto });
