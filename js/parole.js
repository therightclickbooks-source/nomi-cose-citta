// Controllo delle parole. Funzioni pure più il caricamento degli elenchi in parole/.
// Tutti i telefoni hanno gli stessi elenchi, ma il verdetto che conta è quello di chi tiene la partita.

export const CATEGORIE = [
  { id: 'nomi', nome: 'Nomi', uno: 'un nome', tra: 'tra i nomi' },
  { id: 'cognomi', nome: 'Cognomi', uno: 'un cognome', tra: 'tra i cognomi' },
  { id: 'citta', nome: 'Città', uno: 'una città', tra: 'tra le città' },
  { id: 'animali', nome: 'Animali', uno: 'un animale', tra: 'tra gli animali' },
  { id: 'cose', nome: 'Cose', uno: 'una cosa', tra: 'tra le cose' },
  { id: 'indumenti', nome: 'Indumenti e accessori', corto: 'Indumenti', uno: 'una cosa da indossare', tra: 'tra le cose da indossare' },
  { id: 'mestieri', nome: 'Mestieri', uno: 'un mestiere', tra: 'tra i mestieri' },
  { id: 'colori', nome: 'Colori', uno: 'un colore', tra: 'tra i colori' },
  { id: 'frutta', nome: 'Frutta e verdura', corto: 'Frutta, verdura', uno: 'un frutto o una verdura', tra: 'tra frutta e verdura' },
];
export const CAT = Object.fromEntries(CATEGORIE.map(c => [c.id, c]));
const PROPRI = new Set(['nomi', 'cognomi', 'citta']); // qui non si toccano plurali e femminili: Mario e Maria sono due nomi

/** Lettere del foglio: H e Q restano fuori. */
export const LETTERE = [...'ABCDEFGILMNOPRSTUVZ'];
/** Caselle spente per tutti con certe lettere, perché non esiste una parola facile. */
export const SPENTE = { colori: 'DEUZ', frutta: 'EG', indumenti: 'ENU' };
export const attive = (categorie, lettera) => categorie.filter(c => !SPENTE[c]?.includes(lettera));

export const chiave = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

/** Un elenco è un unico testo "\na\nb\n": cercarci dentro costa pochissimo e non riempie la memoria del telefono. */
export class Elenco {
  constructor(testo) { this.t = '\n' + testo.replace(/\r/g, '').trim() + '\n'; }
  ha(k) { return k.length > 0 && this.t.includes('\n' + k + '\n'); }
  /** Voci che cominciano con p. */
  con(p) { let i = this.t.indexOf('\n' + p); if (i < 0) return []; const out = []; while (i >= 0 && this.t.startsWith('\n' + p, i)) { const f = this.t.indexOf('\n', i + 1); out.push(this.t.slice(i + 1, f)); i = f; } return out; }
}

const FILE = [...CATEGORIE.map(c => c.id), 'volgari', 'dizionario'];
let elenchi = null, carico = null;
export const pronti = () => !!elenchi;
export function carica(prendi = async f => { const r = await fetch(new URL(`../parole/${f}.txt`, import.meta.url)); if (!r.ok) throw new Error(f); return r.text(); }) {
  return carico ||= Promise.all(FILE.map(async f => [f, new Elenco(await prendi(f))])).then(l => { elenchi = Object.fromEntries(l); return elenchi; }).catch(e => { carico = null; throw e; });
}

/** Forme al singolare e al maschile da provare quando la parola così com'è non c'è. */
function forme(k, generi) {
  const f = [], r = k.slice(0, -1), u = k.at(-1);
  if (k.endsWith('chi') || k.endsWith('ghi')) f.push(k.slice(0, -2) + 'o', k.slice(0, -2) + 'a');
  else if (k.endsWith('che') || k.endsWith('ghe')) f.push(k.slice(0, -2) + 'a');
  if (u === 'i') f.push(r + 'o', r + 'e', r + 'io', r + 'a', k + 'o');
  if (u === 'e') f.push(r + 'a', r + 'ia');
  if (generi) {
    if (k.endsWith('trice')) f.push(k.slice(0, -5) + 'tore'); if (k.endsWith('trici')) f.push(k.slice(0, -5) + 'tore');
    if (k.endsWith('essa')) f.push(k.slice(0, -4) + 'e', k.slice(0, -4) + 'a', k.slice(0, -4) + 'o');
    if (k.endsWith('iera')) f.push(r + 'e'); if (u === 'a') f.push(r + 'o', r + 'e');
  }
  return f;
}
const GENERI = new Set(['animali', 'mestieri', 'colori']);
/** Parte comune a maschile, femminile, singolare e plurale: attore/attrice, dottore/dottoressa, gatto/gatte. */
const UGUALI = { aranc: 'arancion', bord: 'bordeaux', cachi: 'kak', cach: 'kak', khak: 'kak', bleu: 'blu', bruno: 'marron' };
const radice = k => { const r = tronco(k); return UGUALI[r] || r; };
const tronco = k => k.length < 4 ? k : k.replace(/tric[ei]$/, 'tor').replace(/(?<=..)ess[ae]$/, '').replace(/[aeio]+$/, '').replace(/([cg])h$/, '$1');
const PARTICELLE = new Set(['il', 'lo', 'la', 'l', 'i', 'gli', 'le', 'un', 'uno', 'una', 'di', 'da', 'del', 'della', 'dei', 'a', 'al', 'con', 'per', 'e', 'd']);

/** Distanza di un solo errore di battitura (lettera in più, in meno, sbagliata o scambiata). */
export function quasi(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** La parola sta nella categoria? Restituisce la forma che serve al confronto tra giocatori, oppure null. */
function trova(cat, testo, E = elenchi) {
  const k = chiave(testo), el = E[cat], c = el.ha(k), generi = GENERI.has(cat);
  if (PROPRI.has(cat)) return c ? k : null;
  if (cat === 'colori') { const p = chiave(testo.trim().split(/[\s'’-]+/)[0]); if (p !== k && trova(cat, p, E)) return radice(p); } // "verde acqua" è pur sempre verde
  if (cat === 'indumenti') { const p = testo.trim().split(/[\s'’-]+/)[0]; if (chiave(p) !== k && chiave(p).length > 3) { const t = trova(cat, p, E); if (t) return t; } } // occhiali da sole sono occhiali
  const s = forme(k, generi).find(f => el.ha(f)); // mele e mela, cuoca e cuoco sono la stessa parola
  if (c || s) return generi ? radice(k) : s || k;
  const pezzi = testo.trim().split(/[\s'’-]+/).filter(Boolean); // "matita rossa": conta matita
  if (pezzi.length > 1 && !PARTICELLE.has(chiave(pezzi[0]))) return trova(cat, pezzi[0], E);
  return null;
}

/**
 * Verdetto automatico. esito: 'vale' | 'no'. k: forma per il confronto. perche: motivo da mostrare.
 * ricorso: true se il gioco propone subito agli altri di salvarla (parola non trovata, ma con la lettera giusta).
 * Gli altri possono comunque cambiare i punti di qualunque parola scritta.
 */
export function controlla(cat, lettera, testo, E = elenchi) {
  const t = String(testo ?? '').trim(), k = chiave(t), c = CAT[cat];
  if (!k) return { esito: 'no', k: '', perche: 'casella vuota' };
  if (k[0] !== lettera.toLowerCase()) return { esito: 'no', k, perche: `non comincia con ${lettera}` };
  if (k.length < 2) return { esito: 'no', k, perche: 'troppo corta' };
  if (!E) return { esito: 'no', k, perche: 'controllo non disponibile', ricorso: true };
  const f = trova(cat, t, E);
  if (f) return { esito: 'vale', k: f, perche: '' };
  if (E.volgari.ha(k)) return { esito: 'no', k, perche: 'parola vietata', brutta: true };
  // non risulta: si spiega perché, così gli altri sanno se salvarla
  let perche, forse = '';
  const nota = E.dizionario.ha(k), altra = ['animali', 'mestieri', 'frutta', 'indumenti', 'cose', 'citta'].find(o => o !== cat && (o !== 'citta' || !nota) && (E[o].ha(k) || (!nota && trova(o, t, E))));
  if (altra) perche = cat !== 'indumenti' ? `è ${CAT[altra].uno}, non ${c.uno}` : altra === 'cose' ? 'non si indossa' : `è ${CAT[altra].uno}, non si indossa`;
  else if (nota) perche = `esiste, ma non risulta ${c.tra}`;
  else {
    if (cat !== 'nomi' && cat !== 'cognomi' && k.length > 3) forse = E[cat].con(k[0]).filter(v => quasi(k, v)).sort((x, y) => y.length - x.length)[0] || ''; // prima le lettere dimenticate
    perche = forse ? 'scritta male' : PROPRI.has(cat) ? `non risulta ${c.tra}` : 'parola inventata';
  }
  return { esito: 'no', k: forse ? trova(cat, forse, E) : k, perche, forse, ricorso: true };
}

/** Punti di una categoria. voci: [{p, esito, k, o}] → {p: punti}. Unica 10, uguale a un'altra 5, non valida 0. o: punti decisi dal gruppo (5 o 10). */
export function punti(voci) {
  const n = {}; for (const v of voci) if (v.esito === 'vale' && v.o !== 10) n[v.k] = (n[v.k] || 0) + 1; // dichiarata diversa dal gruppo: non è più uguale a nessuna
  return Object.fromEntries(voci.map(v => [v.p, v.esito !== 'vale' ? 0 : v.o || (n[v.k] > 1 ? 5 : 10)]));
}
