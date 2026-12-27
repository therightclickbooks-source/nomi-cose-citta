// Schermate e collegamento tra i telefoni. Le regole stanno in partita.js, il controllo delle parole in parole.js.
import { CATEGORIE, CAT, LETTERE as FOGLIO, chiave, carica, pronti, punti } from './parole.js';
import { posti, L, H } from './foglio.js';
import * as M from './partita.js';
import { apriRete } from './rete.js';
import { bollino, segno, matita, foglio, coccarda, copertina, figura, gomma, temperino, nastro, podio, coriandoli } from './disegni.js';
import { suona, sveglia, vibra, zitto, muto } from './suoni.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };
const MEM = {
  leggi(k, dove = 'localStorage') { try { return JSON.parse(window[dove].getItem('ncc-' + k)); } catch { return null; } },
  scrivi(k, v, dove = 'localStorage') { try { v == null ? window[dove].removeItem('ncc-' + k) : window[dove].setItem('ncc-' + k, JSON.stringify(v)); } catch { /* memoria non disponibile */ } },
};
const CONSONANTI = 'BCDFGLMNPRSTVZ'; // codici senza vocali: facili da dettare, e non escono parole
const caso = (n, da) => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => da[x % da.length]).join('');
const nuovoId = () => caso(8, 'abcdefghijkmnpqrstuvwxyz23456789');
const pulisci = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const nomePulito = s => pulisci(s, 12) || 'Senza nome';
const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);
const elenco = l => l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);
const ICONE = {
  indietro: '<svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg>', esci: '<svg viewBox="0 0 24 24"><path d="M6 6L18 18M18 6L6 18"/></svg>',
  true: '<svg viewBox="0 0 24 24"><path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4ZM16 9.5L21 14.5M21 9.5L16 14.5"/></svg>', false: '<svg viewBox="0 0 24 24"><path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4ZM15.5 9Q17.5 12 15.5 15M18.3 6.5Q22 12 18.3 17.5"/></svg>',
};
const VERSIONE = new URL(import.meta.url).searchParams.get('v') || '';
const inProva = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search);
const ASSENTE = +(inProva && inProva.get('assente')) || 13000; // ms senza notizie prima di considerare uno scollegato

let G = null; // partita in corso

// ───────────────────────── schermate ─────────────────────────

const senza = R => { const l = M.spente(R).map(c => CAT[c].nome); return l.length ? `. Con la ${R.let} non si gioca: ${l.join(', ')}.` : ''; };
const calma = matchMedia('(prefers-reduced-motion: reduce)');
let attiva = 'casa';
function vai(id) { if (attiva === id) return; attiva = id; document.querySelectorAll('.schermo').forEach(s => s.classList.toggle('attivo', s.id === id)); if (id === 'casa') preparaRiprendi(); }
let orAvviso;
function avviso(t) { const a = $('avviso'); a.textContent = t; a.classList.add('su'); clearTimeout(orAvviso); orAvviso = setTimeout(() => a.classList.remove('su'), 2800); }

$('quaderno').innerHTML = copertina; $('attrezzi').innerHTML = gomma + temperino; $('v-chiudi').innerHTML = ICONE.indietro;
document.querySelector('.pagella').insertAdjacentHTML('afterbegin', nastro);
document.querySelectorAll('.indietro').forEach(b => { b.innerHTML = ICONE.indietro; });
document.querySelectorAll('.esci').forEach(b => { b.innerHTML = ICONE.esci; b.onclick = () => { $('x-testo').textContent = aMeta() ? `Gli altri continuano. Puoi rientrare quando vuoi con il codice ${G.codice}: ritrovi il tuo posto e i tuoi punti.` : 'Gli altri restano nella stanza.'; $('chiudi').showModal(); }; });
const audio = document.querySelectorAll('.audio'), disegnaAudio = () => audio.forEach(b => { b.innerHTML = ICONE[muto]; b.setAttribute('aria-label', muto ? 'Accendi i suoni' : 'Spegni i suoni'); });
audio.forEach(b => { b.onclick = () => { zitto(!muto); disegnaAudio(); }; }); disegnaAudio();
addEventListener('pointerdown', sveglia, true); addEventListener('keydown', sveglia, true);
$('x-no').onclick = () => $('chiudi').close(); $('x-si').onclick = () => { $('chiudi').close(); esci(); };

const togliCancelletto = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
$('v-crea').onclick = () => { $('c-nome').value = MEM.leggi('nome') || ''; vai('crea'); };
$('v-entra').onclick = () => apriEntra('');
$('crea').querySelector('.indietro').onclick = $('entra').querySelector('.indietro').onclick = () => { togliCancelletto(); vai('casa'); };
$('sala').querySelector('.indietro').onclick = $('attesa').querySelector('.indietro').onclick = () => esci();
function apriEntra(c) { $('e-nome').value = MEM.leggi('nome') || ''; $('e-codice').value = c; $('e-errore').textContent = ''; vai('entra'); }
$('e-codice').oninput = e => { const v = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); if (v !== e.target.value) e.target.value = v; $('e-errore').textContent = ''; };
$('crea').querySelector('form').onsubmit = e => {
  e.preventDefault(); const n = nomePulito($('c-nome').value); MEM.scrivi('nome', n); const S = nuovoStato(nuovoId(), n);
  avvia({ codice: caso(5, CONSONANTI), S, R: M.nuovaRegia(S.p, foglioSalvato()) });
};
$('entra').querySelector('form').onsubmit = e => {
  e.preventDefault(); const n = nomePulito($('e-nome').value), c = $('e-codice').value;
  if (!codiceBuono(c)) { $('e-errore').textContent = 'Il codice ha cinque lettere, senza vocali. Ricontrollalo.'; return; }
  const d = recente(MEM.leggi('partita')); if (d?.codice === c && stessoNome(d.S.n, n)) return riprendi(d); // ero già dentro: stesso posto, stessi punti
  MEM.scrivi('nome', n); avvia({ codice: c, S: nuovoStato(nuovoId(), n), R: null });
};
// il foglio con i suoi buchi resta sul telefono: anche in una stanza nuova le lettere già uscite non tornano prima delle altre
const buchiBuoni = l => Array.isArray(l) && l.length <= FOGLIO.length && l.every(b => Array.isArray(b) && num(b[0]) && num(b[1]) && FOGLIO.includes(b[2])) && new Set(l.map(b => b[2])).size === l.length;
function foglioSalvato() { const f = MEM.leggi('foglio'); return f && int(f.seme, 0, 2 ** 31) && buchiBuoni(f.buchi) && f.buchi.length && FOGLIO.includes(f.let) ? { seme: f.seme, buchi: f.buchi, let: f.let } : undefined; }
const codiceBuono = c => c.length === 5 && [...c].every(l => CONSONANTI.includes(l));

// ───────────────────────── stato condiviso ─────────────────────────
// Quello che pubblico io: p id, n nome, c colore, s simbolo, r revisione, o orologio, u uscito, k lettera a cui si riferisce il resto,
// b dove ho bucato, st ho premuto STOP, f caselle piene, w parole (solo a tempo scaduto), vo miei voti sui punti degli altri, pa sto correggendo (il tempo si ferma),
// z chiedo di entrare a partita cominciata, q chi occupa il posto (vedi TURNI),
// via quante volte sono uscito dal gioco mentre si scriveva, R la regia (solo se sono il capo).

// Lo stesso posto può essere aperto due volte (link riaperto, altro telefono): vale chi ha q più alto.
// q = passaggi di telefono * TURNI + ora di apertura.
const TURNI = 1e13, passaggi = q => Math.floor((q || 0) / TURNI);
function nuovoStato(p, n) { const g = MEM.leggi('gusti') || {}; return { v: 1, p, n, c: M.COLORI[g.c] ? g.c : caso(1, Object.keys(M.COLORI)), s: M.SEGNI.includes(g.s) ? g.s : caso(1, M.SEGNI), r: 1, o: 0, u: 0, k: 0, b: null, st: 0, f: 0, w: null, vo: [], via: 0, z: 0, q: 0, pa: 0, cv: M.CV, R: null }; }

// I dati arrivano da altri telefoni: si accetta solo la forma prevista.
const eId = x => typeof x === 'string' && /^[a-z0-9]{3,12}$/.test(x), int = (x, a = 0, b = 1e9) => Number.isInteger(x) && x >= a && x <= b, num = x => typeof x === 'number' && Number.isFinite(x);
const persona = o => ({ p: o.p, n: nomePulito(o.n), c: M.COLORI[o.c] ? o.c : 'rosso', s: M.SEGNI.includes(o.s) ? o.s : 'stella' });
function sanaR(R) {
  if (!R || !int(R.e, 1) || !int(R.rv, 1) || !eId(R.k) || !int(R.g, 1) || !int(R.m, 0, 9) || !M.FASI.includes(R.fase) || !num(R.t) || !int(R.tu, 0, 9) || !int(R.j, 0, 8) || !int(R.seme, 0, 2 ** 31)) return null;
  const o = R.op, ord = Array.isArray(R.ord) && R.ord.length <= M.MAX && R.ord.every(p => p && eId(p.p)) ? R.ord.map(persona) : null;
  if (!ord || !o || !Array.isArray(o.cat) || o.cat.length < 3 || !o.cat.every(c => CAT[c]) || !M.SCELTE.n.includes(o.n) || !M.SCELTE.conto.includes(o.conto)) return null;
  if (R.fase !== 'sala' && (!ord.length || R.tu >= ord.length)) return null;
  if (!buchiBuoni(R.buchi)) return null;
  if (!R.lett) R = { ...R, lett: R.buchi.map(b => b[2]).slice(-10) }; // partita salvata dalla prima versione
  if (!Array.isArray(R.lett) || R.lett.length > 10 || !R.lett.every(l => FOGLIO.includes(l))) return null;
  const cat = CATEGORIE.map(c => c.id).filter(c => o.cat.includes(c)), let_ = FOGLIO.includes(R.let) ? R.let : '', w = {}, es = {}, pt = {}, via = {};
  if (!let_ && !['sala', 'buca'].includes(R.fase)) return null;
  for (const p of ord) { pt[p.p] = Array.isArray(R.pt?.[p.p]) ? R.pt[p.p].filter(x => int(x, 0, 90)).slice(0, 10) : []; if (Array.isArray(R.w?.[p.p])) w[p.p] = R.w[p.p].slice(0, 9).map(x => pulisci(x, 28)); if (int(R.via?.[p.p], 1)) via[p.p] = R.via[p.p]; }
  for (const c of cat) if (Array.isArray(R.es?.[c]) && R.es[c].length === ord.length) es[c] = R.es[c].map(v => ({ a: (v?.a ?? v?.e) ? 1 : 0, e: v?.e ? 1 : 0, k: pulisci(v?.k, 40), q: pulisci(v?.q, 90), f: pulisci(v?.f, 40), r: v?.r ? 1 : 0, b: v?.b ? 1 : 0, s: v?.s ? 1 : 0, o: v?.o === 5 || v?.o === 10 ? v.o : 0 }));
  const S = { e: R.e, rv: R.rv, k: R.k, g: R.g, m: R.m, fase: R.fase, t: R.t, op: { cat, n: o.n, conto: o.conto, cv: int(o.cv, 0, 99) ? o.cv : 0 }, ord, seme: R.seme, buchi: R.buchi.map(b => [b[0], b[1], b[2]]), let: let_, lett: [...R.lett], tu: R.tu, stop: eId(R.stop) ? R.stop : null, w, es, j: R.j, pt, via, nv: int(R.nv) ? R.nv : 0, tv: num(R.tv) ? R.tv : 0 };
  return R.fase === 'scopri' && (R.j >= M.caselle(S).length || M.caselle(S).some(c => !es[c])) ? null : S;
}
function sano(o) {
  if (!o || o.v !== 1 || !eId(o.p) || !int(o.r)) return null;
  return { v: 1, ...persona(o), r: o.r, o: num(o.o) ? o.o : 0, u: o.u ? 1 : 0, k: int(o.k) ? o.k : 0, b: Array.isArray(o.b) && num(o.b[0]) && num(o.b[1]) ? [o.b[0], o.b[1]] : null, st: o.st ? 1 : 0, f: int(o.f, 0, 9) ? o.f : 0, pa: o.pa ? 1 : 0, cv: int(o.cv, 0, 99) ? o.cv : 'pa' in o ? 1 : 0,
    w: Array.isArray(o.w) ? o.w.slice(0, 9).map(x => pulisci(x, 28)) : null, vo: Array.isArray(o.vo) ? o.vo.filter(x => typeof x === 'string' && /^[a-z]{3,12}\/[a-z0-9]{3,12}\/(v|10|5|0)$/.test(x)).slice(0, 120) : [], via: int(o.via, 0, 99) ? o.via : 0, z: o.z === 0 ? 0 : 1, q: int(o.q, 0, 9e15) ? o.q : 0, R: o.R?.k === o.p ? sanaR(o.R) : null };
}

const io = () => G.S.p, capo = () => G.R?.k === io();
const statoDi = p => p === io() ? G.S : G.P.get(p)?.st;
// appena rientrato (pagina ricaricata, telefono riacceso, rete tornata) non so ancora chi c'è: do a tutti il tempo di farsi sentire
const appenaQui = () => Date.now() - G.da < ASSENTE;
const presente = p => p === io() || (!statoDi(p)?.u && (Date.now() - (G.P.get(p)?.seen || 0) < ASSENTE || (appenaQui() && !!G.R && G.R.fase !== 'sala' && !!inGioco(p))));
const scarto = p => p === io() ? 0 : G.scarti.get(p) ?? 0;
const ora = () => Date.now() - scarto(G.R.k); // tutti contano il tempo con l'orologio del capo
const inGioco = p => G.R.ord.find(x => x.p === p), nomeDi = p => inGioco(p)?.n || statoDi(p)?.n || 'Qualcuno';
const turno = () => G.R.ord[G.R.tu];

async function avvia({ codice, S, R }) {
  const g = G = { codice, S, R, P: new Map(), arrivi: [], scarti: new Map(), linea: [0, 3], da: Date.now(), bozza: MEM.leggi('bozza') || {}, firma: {} };
  if (g.bozza.c !== codice) g.bozza = {};
  S.z ||= 0; S.pa = 0; S.cv = M.CV; S.q = passaggi(S.q) * TURNI + Date.now();
  carica().then(() => G === g && aggiorna()).catch(() => {}); // gli elenchi delle parole si scaricano mentre si aspetta
  vai('sala'); aggiorna();
  try {
    const rete = await apriRete(codice, S.p, {
      stato(id, dati, vivo) {
        if (G !== g) return; const st = sano(dati); if (!st || st.p !== id || id === io()) return;
        const era = g.P.get(id); if (era && era.st.r >= st.r) return;
        g.P.set(id, { st, seen: vivo ? Date.now() : era?.seen || 0 }); if (!g.arrivi.includes(id)) g.arrivi.push(id);
        aggiorna();
      },
      doppio(o, vivo) {
        if (G !== g) return; const q = int(o.q, 0, 9e15) ? o.q : 0;
        if (q > S.q) altrove(passaggi(q) > passaggi(S.q)); else if (q < S.q && vivo) pubblica(); // la finestra vecchia ha parlato sopra di me
      },
      visto(id, o) {
        if (G !== g) return;
        if (num(o) && o) { const d = Date.now() - o; if (!(g.scarti.get(id) <= d)) g.scarti.set(id, d); } // il ritardo più breve è la stima migliore
        const q = g.P.get(id); if (q) { const era = presente(id); q.seen = Date.now(); if (!era) aggiorna(); }
      },
      lampo(o) { if (G === g && g.R?.fase === 'buca' && o.p === turno()?.p && num(o.x) && num(o.y)) posaMatita(o.x, o.y, true); },
      linea(n, t) { if (G !== g) return; if (n && !g.linea[0]) g.da = Date.now(); g.linea = [n, t]; aggiorna(); },
    });
    if (G !== g) return rete.chiudi();
    g.rete = rete; pubblica(); luceAccesa();
  } catch (e) { console.error(e); if (G === g) { G = null; vai('casa'); avviso('Collegamento non riuscito. Riprova.'); } }
}
function pubblica() { if (!G) return; const S = G.S; S.r++; S.o = Date.now(); S.R = capo() ? G.R : null; G.rete?.pubblica(structuredClone(S)); salva(); }
function salva() { if (G.R && (capo() || G.R.buchi.length)) MEM.scrivi('foglio', { seme: G.R.seme, buchi: G.R.buchi, let: G.R.let }); const d = { codice: G.codice, S: G.S, R: G.R, t: Date.now() }; MEM.scrivi('partita', d); MEM.scrivi('partita', d, 'sessionStorage'); }
function dimentica() { MEM.scrivi('partita', null); MEM.scrivi('partita', null, 'sessionStorage'); MEM.scrivi('bozza', null); }

// ───────────────────────── avanzamento ─────────────────────────

/** Punto unico: qualunque cosa cambi, si riparte da qui. */
function aggiorna() {
  if (!G) return;
  let R = G.R; for (const { st } of G.P.values()) R = M.migliore(R, st.R);
  G.R = R; if (!R) return disegnaSala();
  if (R.fase !== 'sala' && G.S.k !== M.giro(R)) { // lettera nuova: si azzerano le mie mosse
    Object.assign(G.S, { k: M.giro(R), b: null, st: 0, f: 0, w: null, vo: [], via: 0, pa: 0 }); G.bucato = false; G.apri = null; G.rivedi = false;
    if (G.bozza.k !== G.S.k) G.bozza = { c: G.codice, k: G.S.k, w: {} };
    pubblica();
  }
  if (capo()) guida(); else sorveglia();
  consegna(); disegna();
}
const inSala = () => { const l = G.arrivi.filter(p => presente(p) && G.P.get(p)?.st); return (capo() ? [io(), ...l] : G.R ? [G.R.k, ...[io(), ...l].filter(p => p !== G.R.k)] : [io()]).filter(p => statoDi(p)); };
const contesto = () => ({ ora: Date.now(), stato: statoDi, presente, arrivi: G.arrivi.filter(presente).map(statoDi).filter(s => s.z) });

function guida(salta = false) { // solo il capo
  if (G.R.fase === 'sala') { if ((G.R.op.cv || 0) < M.CV) { G.R = M.passo(G.R, contesto()) || G.R; pubblica(); } return; } // stanza nata prima di una categoria nuova
  if (G.R.ord.length > 1 && (!G.linea[0] || Date.now() - G.da < 1500)) return; // senza rete non si va avanti da soli; appena rientrato ascolto prima gli altri
  if (G.R.fase === 'raccolta' && !pronti()) return;
  if (!inGioco(io())) return;
  for (let k = 0; k < 4; k++) { const n = M.passo(G.R, contesto(), salta && !k); if (!n) return; G.R = n; if (G.S.k !== M.giro(n)) return queueMicrotask(aggiorna); pubblica(); }
}
function sorveglia() { // il capo non dà più notizie: continua il primo che è ancora collegato
  const R = G.R; if (!G.linea[0] || (appenaQui() && !statoDi(R.k)?.u) || presente(R.k)) return;
  const lista = R.fase === 'sala' ? [io(), ...G.arrivi].sort() : R.ord.map(p => p.p), primo = lista.find(p => p !== R.k && presente(p));
  if (!primo && R.fase !== 'sala' && (G.S.z || R.fase === 'fine' || Date.now() - G.da > 60000) && [io(), ...G.arrivi].sort().find(presente) === io()) { G.R = M.ricomincia(M.subentra(R, io(), 0)); pubblica(); return queueMicrotask(aggiorna); } // stanza abbandonata: si riparte
  if (primo !== io()) return;
  G.R = M.subentra(R, io(), scarto(R.k)); pubblica(); queueMicrotask(aggiorna);
}
/** A tempo scaduto le mie parole partono, anche se non ho finito. */
function consegna(fermo = false) {
  const R = G.R, S = G.S; if (!inGioco(io()) || S.w || S.k !== M.giro(R)) return;
  if (!fermo && R.fase !== 'raccolta' && !(R.fase === 'conto' && ora() - R.t >= R.op.conto * 1000)) return;
  S.w = M.caselle(R).map(c => pulisci(G.bozza.w?.[c], 28)); S.st = fermo ? 1 : S.st; S.f = S.w.filter(Boolean).length; pubblica();
}

function disegna() {
  const R = G.R; if (R.fase === 'sala') return disegnaSala();
  if ($('s-regole').open) $('s-regole').open = false;
  if (!inGioco(io())) return disegnaAttesa();
  ({ buca: disegnaBuca, mostra: disegnaBuca, scrivi: disegnaScrivi, conto: disegnaScrivi, raccolta: disegnaScrivi, scopri: disegnaScopri, punti: G.rivedi ? disegnaRivedi : disegnaPunti, fine: G.rivedi ? disegnaRivedi : disegnaPunti })[R.fase]();
}
setInterval(() => { if (!G) return; const adesso = Date.now(); if (adesso - (G.tic || adesso) > 3000) G.da = adesso; G.tic = adesso; if (!G.R || G.R.fase === 'sala') { if (Date.now() - (G.ultimoGiro || 0) < 1500) return; G.ultimoGiro = Date.now(); return aggiorna(); } if (capo()) guida(); else sorveglia(); consegna(); disegna(); }, 200);
/** Vero solo quando la firma cambia: evita di rifare pezzi di pagina uguali. */
const nuovo = (dove, f) => { f = JSON.stringify(f); if (G.firma[dove] === f) return false; G.firma[dove] = f; return true; };

// ───────────────────────── stanza ─────────────────────────

const linkStanza = () => location.origin + location.pathname.replace(/index\.html$/, '') + (VERSIONE ? '?v=' + VERSIONE : '') + '#' + G.codice; // con la versione nessun telefono apre una copia vecchia
function disegnaSala() {
  vai('sala'); const R = G.R, S = G.S, l = inSala(), altri = l.filter(p => p !== io()).map(statoDi), mia = capo();
  // due con lo stesso colore: cambia chi è entrato dopo
  if (R && !mia) { const prima = altri.filter(a => a.p === R.k || a.p < S.p), io_ = M.assegna([S], prima)[0]; if (io_.c !== S.c || io_.s !== S.s) { S.c = io_.c; S.s = io_.s; pubblica(); } }
  if (nuovo('mio', [S.c, S.s, S.n])) { $('s-mio').innerHTML = bollino(S); $('s-nome').textContent = S.n; $('sala').style.setProperty('--mio', M.COLORI[S.c]); }
  if (nuovo('gusti', [S.c, S.s, altri.map(a => [a.c, a.s])])) {
    const scelta = (k, v, html, stile) => { const b = el('button'); b.type = 'button'; b.innerHTML = html; if (stile) b.style.setProperty('--c', stile); b.setAttribute('aria-label', v); b.setAttribute('aria-pressed', S[k] === v); b.disabled = altri.some(a => a[k] === v); b.onclick = () => { S[k] = v; MEM.scrivi('gusti', { c: S.c, s: S.s }); suona('carta'); pubblica(); disegnaSala(); }; return b; };
    $('s-colori').replaceChildren(...Object.entries(M.COLORI).map(([k, v]) => scelta('c', k, '', v)));
    $('s-segni').replaceChildren(...M.SEGNI.map(s => scelta('s', s, S.s === s ? segno(s, S.c === 'giallo' ? '#3b2b00' : '#fff', M.COLORI[S.c]) : segno(s, '#12261f', '#e5f1ed'))));
  }
  if (nuovo('lista', l.map(p => { const s = statoDi(p); return [p, s.n, s.c, s.s]; }))) {
    if (G.quanti && l.length > G.quanti) { suona('arriva'); vibra(40); } G.quanti = l.length;
    const vuoti = Math.min(M.MAX, Math.ceil((l.length + 1) / 4) * 4) - l.length;
    $('s-lista').replaceChildren(...l.map(p => { const s = statoDi(p), li = el('li'); li.innerHTML = bollino(s); li.append(el('span', '', s.n), ...(p === io() ? [el('small', '', 'tu')] : [])); return li; }), ...Array.from({ length: Math.max(0, vuoti) }, () => { const li = el('li', 'vuoto'); li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<i></i>'; return li; })); $('s-quanti').textContent = `${l.length} su ${M.MAX}`;
  }
  if (nuovo('codice', G.codice)) { $('s-codice').textContent = G.codice; const q = qrcode(0, 'M'); q.addData(linkStanza()); q.make(); $('s-qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
  const [n] = G.linea, attesa = Date.now() - G.da;
  const fermi = mia ? altri.filter(a => a.cv < M.CV).map(a => a.n) : [];
  $('s-linea').textContent = fermi.length ? `${elenco(fermi)} ${fermi.length > 1 ? 'hanno la pagina vecchia e non possono' : 'ha la pagina vecchia e non può'} giocare: va chiusa, poi si riapre il link.` : !n ? (attesa > 9000 ? 'Non riesco a collegarmi. Controlla la connessione: continuo a provare.' : 'Mi collego…')
    : !R ? (attesa > 9000 ? 'Nessuno risponde con questo codice. Ricontrolla le lettere e chiedi a chi ti ha invitato di tenere il gioco aperto.' : 'Cerco la stanza…')
    : mia ? (l.length < 2 ? 'Manda il link: chi lo apre entra qui dentro.' : 'Quando ci siete tutti, tocca «Si comincia».') : `Sei dentro. ${statoDi(R.k)?.n || 'Chi ti ha invitato'} fa partire la partita.`;
  $('s-via').hidden = !mia; $('s-via').parentNode.classList.toggle('due', mia); $('s-regole').hidden = !R;
  if (mia) { const p = pronti(); $('s-via').disabled = !p; $('s-via').textContent = !p ? 'Carico l\'elenco delle parole…' : l.length < 2 ? 'Provo da solo' : 'Si comincia'; }
  if (R && nuovo('op', [R.op, mia])) disegnaRegole(R.op, mia);
  if (R && nuovo('foglioS', [R.buchi, mia])) {
    const u = R.buchi.map(b => b[2]), restano = FOGLIO.length - u.length;
    $('o-foglio').textContent = !u.length ? `Foglio intero: ${FOGLIO.length} lettere, nessuna torna prima che siano uscite tutte.` : !restano ? 'Sono uscite tutte: si riparte con un foglio nuovo.' : `Già uscite: ${u.join(', ')}. ${restano === 1 ? 'Ne resta 1' : `Ne restano ${restano}`}, poi si ricomincia.`;
    $('o-nuovo').hidden = !mia || !u.length;
  }
}
function disegnaRegole(o, mia) {
  $('s-riassunto').textContent = `Regole: ${o.n} lettere, ${o.conto} secondi dopo lo STOP, ${o.cat.length} categorie`;
  document.querySelector('.regole').classList.toggle('ferme', !mia);
  const cambia = c => { if (!capo() || G.R.fase !== 'sala') return; G.R = { ...G.R, op: { ...G.R.op, ...c }, rv: G.R.rv + 1 }; pubblica(); disegnaSala(); };
  for (const k of ['n', 'conto']) $('o-' + k).replaceChildren(...M.SCELTE[k].map(v => { const b = el('button', '', v); b.type = 'button'; b.setAttribute('aria-pressed', o[k] === v); b.onclick = () => cambia({ [k]: v }); return b; }));
  $('o-cat').replaceChildren(...CATEGORIE.map(c => { const b = el('button', '', c.nome), si = o.cat.includes(c.id); b.insertAdjacentHTML('afterbegin', figura(c.id)); b.type = 'button'; b.setAttribute('aria-pressed', si); b.onclick = () => { const cat = CATEGORIE.map(x => x.id).filter(x => x === c.id ? !si : o.cat.includes(x)); if (cat.length < 3) return avviso('Servono almeno tre categorie'); cambia({ cat }); }; return b; }));
}
for (const d of ['s-regole', 's-altro']) $(d).ontoggle = () => { if ($(d).open) $(d).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
$('o-nuovo').onclick = () => { if (!capo() || G.R.fase !== 'sala') return; G.R = M.foglioNuovo(G.R); suona('foglio'); pubblica(); disegnaSala(); };
$('s-via').onclick = () => { if (!capo() || !pronti()) return; G.R = M.comincia(G.R, inSala().map(statoDi), Date.now()); aggiorna(); pubblica(); };
$('s-copia').onclick = async () => { try { await navigator.clipboard.writeText(linkStanza()); avviso('Link copiato'); } catch { avviso(linkStanza()); } };
$('s-invia').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent('Giochiamo a Nomi, cose, città? Apri il link ed entri nella stanza: ' + linkStanza()), '_blank', 'noopener');

function disegnaAttesa() {
  vai('attesa'); const R = G.R, S = G.S, piena = R.ord.length >= M.MAX, subito = M.AMMETTE.includes(R.fase), ultima = !subito && (R.fase === 'fine' || R.m + 1 >= R.op.n);
  const liberi = R.ord.filter(p => libero(p.p)), omonimo = R.ord.find(p => stessoNome(p.n, S.n)), controllo = !!omonimo && !libero(omonimo.p) && Date.now() - G.da < LIBERO + 500;
  $('a-testo').textContent = controllo && !S.z ? `C'è già un posto a nome ${omonimo.n}. Se è il tuo, aspetta qualche secondo: controllo se è libero.`
    : piena ? 'Ci sono già dieci giocatori: appena la partita finisce puoi entrare nella prossima.' : ultima ? 'Questa è l\'ultima lettera: resta qui ed entri nella prossima partita.'
    : S.z ? (subito ? 'Ti faccio posto…' : 'Entri dalla prossima lettera. Tieni aperta questa pagina.') : subito ? 'Puoi entrare adesso e giocare già questa lettera.' : 'Stanno scoprendo le parole: puoi entrare dalla prossima lettera.';
  const b = $('a-entra'); b.hidden = !!S.z || piena || ultima; b.disabled = controllo; b.textContent = controllo ? 'Controllo i posti…' : liberi.length ? 'Entra come nuovo giocatore' : subito ? 'Entra adesso' : 'Entra dalla prossima lettera';
  $('a-posti').hidden = !liberi.length;
  if (nuovo('posti', liberi.map(p => [p, M.totale(R, p.p)]))) $('a-liberi').replaceChildren(...liberi.map(p => { const b = el('button', 'posto'), t = M.totale(R, p.p); b.type = 'button'; b.innerHTML = bollino(p); b.append(el('b', '', p.n), el('span', '', t === 1 ? '1 punto' : `${t} punti`)); b.onclick = () => prendiPosto(p.p); return b; }));
  const altri = R.ord.filter(p => !liberi.includes(p)); $('a-altri').hidden = !altri.length;
  if (nuovo('attesa', altri)) $('a-lista').replaceChildren(...altri.map(p => { const li = el('li'); li.innerHTML = bollino(p); li.append(p.n); return li; }));
}
$('a-entra').onclick = () => { if (!G || G.S.z) return; G.S.z = 1; pubblica(); aggiorna(); };
// Un posto è libero se chi lo occupava è uscito o non dà notizie da un po'.
const LIBERO = Math.max(5500, ASSENTE * .7), libero = p => p !== io() && (!!statoDi(p)?.u || Date.now() - Math.max(G.P.get(p)?.seen || 0, G.da) > LIBERO);
const stessoNome = (a, b) => a.toLowerCase() === b.toLowerCase() || (!!chiave(a) && chiave(a) === chiave(b));
/** Rientro da un altro telefono: prendo il posto di prima, con i suoi punti. */
function prendiPosto(id) {
  const g = G, o = inGioco(id), v = g.P.get(id)?.st; if (!o || !libero(id)) return;
  const S = { ...nuovoStato(id, o.n), c: o.c, s: o.s, r: (v?.r || 0) + 1000, q: (passaggi(v?.q) + 1) * TURNI }; if (v) for (const k of ['k', 'b', 'st', 'f', 'w', 'vo', 'via']) S[k] = v[k];
  g.rete?.pubblica({ ...g.S, u: 1, r: g.S.r + 1, R: null }); g.rete?.chiudi([g.S.p]); G = null; suona('arriva'); avvia({ codice: g.codice, S, R: g.R });
}

// ───────────────────────── si buca ─────────────────────────

const scena = $('scena'), carta = $('foglio'), mat = $('matita');
mat.innerHTML = `<svg>${matita(36, .9, 30)}</svg>`;
let presa = false, ultimoLampo = 0;
/** x, y nelle misure del foglio visto da dietro. */
function posaMatita(x, y, dolce) { const r = carta.getBoundingClientRect(), s = scena.getBoundingClientRect(); mat.classList.toggle('dolce', !!dolce); G.punta = [x, y]; mat.style.transform = `translate(${r.left - s.left + x / L * r.width}px,${r.top - s.top + y / H * r.height}px)`; }
const suFoglio = e => { const r = carta.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * L, (e.clientY - (e.pointerType === 'touch' ? 38 : 0) - r.top) / r.height * H]; };
const toccaAMe = () => G?.R?.fase === 'buca' && turno().p === io() && !G.bucato;
function segui(e) { const [x, y] = suFoglio(e); posaMatita(x, y); if (Date.now() - ultimoLampo > 130) { ultimoLampo = Date.now(); G.rete?.lampo({ x: Math.round(x), y: Math.round(y) }); } }
scena.onpointerdown = e => { if (!toccaAMe()) return; presa = true; scena.setPointerCapture(e.pointerId); segui(e); };
scena.onpointermove = e => { if (toccaAMe() && (presa || e.pointerType === 'mouse')) segui(e); };
scena.onpointercancel = () => { presa = false; };
scena.onpointerup = e => {
  if (!presa) return; presa = false; if (!toccaAMe()) return;
  const [x, y] = suFoglio(e), { h } = M.prova(G.R, L - x, y);
  if (h === 'fuori') { suona('no'); return avviso('Fuori dal foglio: riprova'); }
  if (h === 'gia') { suona('no'); vibra(30); return avviso(G.R.buchi.length ? 'Quella lettera è già uscita: spostati un po\'' : 'Riprova'); }
  G.S.b = [h.x, h.y]; G.bucato = true; pungi([h.x, h.y, h.l]); pubblica(); aggiorna();
};
function pungi(b) { // la matita scende e la carta si strappa
  posaMatita(L - b[0], b[1]); mat.classList.add('giu'); const g = G;
  setTimeout(() => { if (G !== g) return; const buchi = g.R.buchi.some(x => x[2] === b[2]) ? g.R.buchi : [...g.R.buchi, b]; carta.innerHTML = foglio(false, posti(g.R.seme), buchi) + foglio(true, posti(g.R.seme), buchi); suona('strappo'); vibra(45); scena.classList.add('trema'); }, 130);
  setTimeout(() => scena.classList.remove('trema'), 420);
}
function disegnaBuca() {
  const R = G.R, chi = turno(), mio = chi.p === io(), P = posti(R.seme), mostra = R.fase === 'mostra', dt = ora() - R.t;
  if (attiva !== 'buca') { vai('buca'); G.firma.foglio = null; document.activeElement?.blur?.(); }
  scena.classList.toggle('mia', mio && !mostra);
  if (nuovo('foglio', [M.giro(R), R.fase, R.seme])) {
    const g = G, q = M.giro(R);
    if (!mostra) { carta.classList.remove('girato'); mat.classList.remove('giu', 'via'); carta.innerHTML = foglio(false, P, R.buchi) + foglio(true, P, R.buchi, '', M.vietate(R)); requestAnimationFrame(() => posaMatita(165, 200)); if (mio) { suona('arriva'); vibra([40, 60, 40]); } }
    else {
      const b = R.buchi.at(-1), gira = () => { if (G !== g || M.giro(g.R) !== q || g.R.fase !== 'mostra') return; carta.innerHTML = foglio(false, P, g.R.buchi) + foglio(true, P, g.R.buchi, R.let, R.lett); mat.classList.add('via'); suona('foglio'); requestAnimationFrame(() => carta.classList.add('girato')); setTimeout(() => G === g && suona('lettera'), 800); };
      if (!G.bucato) pungi(b); setTimeout(gira, G.bucato ? 250 : 750);
    }
  }
  if (nuovo('chi', [chi, mostra, G.bucato, presente(chi.p)])) {
    $('b-chi').innerHTML = bollino(chi);
    $('b-titolo').textContent = mostra ? (mio ? 'Hai preso la lettera' : `${chi.n} ha preso la lettera`) : mio ? 'Tocca a te: buca il foglio!' : presente(chi.p) ? `${chi.n} sta per bucare il foglio` : `${chi.n} non risponde: un attimo`;
  }
  const scoperta = mostra && dt > 1700; $('b-lettera').hidden = !scoperta;
  if (scoperta) { $('b-lettera').firstChild.textContent = R.let; $('b-lettera').lastChild.textContent = `Pronti con le dita: si parte tra ${Math.max(1, Math.ceil((M.T.mostra - dt) / 1000))}${senza(R)}`; }
  const prima = R.buchi.slice(0, mostra ? -1 : undefined); $('b-uscite').hidden = scoperta;
  if (nuovo('uscite', [prima, R.m, R.let, mio && !mostra])) { $('b-uscite').classList.toggle('tante', prima.length > 7); $('b-uscite').replaceChildren(...(mio && !mostra ? [el('p', '', 'Trascina la matita dove vuoi e alza il dito per bucare.')] : []), el('span', '', `Lettera ${R.m + 1} di ${R.op.n}, stanza ${G.codice}${prima.length ? '. Già uscite:' : R.let && !mostra ? '. Foglio nuovo: sono uscite tutte!' : ''}`), ...prima.map(b => el('i', '', b[2]))); }
}

// ───────────────────────── si scrive ─────────────────────────

const righe = $('w-righe'), campi = () => [...righe.querySelectorAll('input')];
const iniziaBene = (v, l) => { const k = chiave(v); return k.length > 1 && k[0] === l.toLowerCase(); };
function conta() { const R = G.R, tutti = campi(), pieni = tutti.filter(c => c.value.trim()).length, buoni = tutti.filter(c => iniziaBene(c.value, R.let)).length; return { tutti: tutti.length, pieni, buoni }; }
let orF;
function scrittoQualcosa(c) {
  const R = G.R, v = c.value; G.bozza.w[c.dataset.c] = v; MEM.scrivi('bozza', G.bozza);
  c.parentNode.classList.toggle('male', !!chiave(v) && chiave(v)[0] !== R.let.toLowerCase()); disegnaStop();
  clearTimeout(orF); orF = setTimeout(() => { if (G?.R && G.S.k === M.giro(G.R) && !G.S.w) { const f = conta().buoni; if (f !== G.S.f) { G.S.f = f; pubblica(); } } }, 700);
}
function disegnaStop() { const n = conta(), manca = n.tutti - n.buoni, b = $('w-stop'), chiuso = !!G.S.w; b.disabled = manca > 0 || chiuso; b.lastChild.textContent = chiuso ? 'penna giù' : !manca ? 'ho finito!' : n.pieni === n.tutti ? `controlla le ${G.R.let}` : manca === 1 ? 'ne manca 1' : `ne mancano ${manca}`; }
righe.oninput = e => scrittoQualcosa(e.target);
righe.onsubmit = e => { e.preventDefault(); const l = campi(), i = l.indexOf(document.activeElement), poi = [...l.slice(i + 1), ...l.slice(0, i)].find(c => !c.value.trim()); if (poi) poi.focus(); else if (!$('w-stop').disabled) $('w-stop').click(); };
$('w-stop').onclick = () => { if (!G || G.S.w || conta().buoni < campi().length || !['scrivi', 'conto'].includes(G.R.fase)) return; document.activeElement?.blur?.(); consegna(true); suona('campana'); vibra([60, 40, 60]); aggiorna(); };

function disegnaScrivi() {
  const R = G.R, q = M.giro(R), cat = M.caselle(R), dt = ora() - R.t, sez = $('scrivi'), conto = R.fase !== 'scrivi', chiuso = !!G.S.w || R.fase === 'raccolta';
  if (nuovo('righe', [q, cat])) {
    $('w-lettera').textContent = R.let;
    righe.replaceChildren(...cat.map((c, i) => { const l = el('label'), inp = el('input'); l.innerHTML = figura(c); l.append(el('span', '', CAT[c].corto || CAT[c].nome), inp); Object.assign(inp, { value: G.bozza.w?.[c] || '', maxLength: 28, autocomplete: 'off', spellcheck: false, autocapitalize: 'words', enterKeyHint: i === cat.length - 1 ? 'done' : 'next', type: 'text' }); inp.dataset.c = c; inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', `${CAT[c].nome} con la ${R.let}`); return l; }));
    const btn = el('button', 'nascosto'); btn.tabIndex = -1; btn.setAttribute('aria-hidden', 'true'); righe.append(btn); // serve a far funzionare «avanti» sulla tastiera
    campi().forEach(c => c.parentNode.classList.toggle('male', !!chiave(c.value) && chiave(c.value)[0] !== R.let.toLowerCase()));
  }
  if (attiva !== 'scrivi') { vai('scrivi'); if (!chiuso) setTimeout(() => campi().find(c => !c.value)?.focus({ preventScroll: true }), 50); }
  sez.classList.toggle('conto', conto); righe.classList.toggle('chiuso', chiuso); campi().forEach(c => { c.readOnly = chiuso; });
  if (nuovo('stop', [R.fase, R.stop, chiuso])) {
    const c = $('w-chi'); c.innerHTML = ''; const p = inGioco(R.stop);
    if (p) c.innerHTML = bollino(p); c.append(el('span', '', R.fase === 'raccolta' ? 'Penne giù!' : !conto ? '' : R.stop === io() ? 'Hai finito!' : p ? `${p.n} ha finito!` : 'Tempo quasi scaduto!'));
    if (R.fase === 'conto' && R.stop !== io()) { suona('campana'); vibra([120, 60, 120]); }
    if (conto) $('w-tacche').innerHTML = '<i></i>'.repeat(R.op.conto);
    if (chiuso) document.activeElement?.blur?.();
  }
  if (conto) {
    const s = R.fase === 'raccolta' ? 0 : Math.max(0, Math.ceil(R.op.conto - dt / 1000)); $('w-tempo').textContent = s;
    if (G.battito !== s) { G.battito = s; if (!calma.matches) $('w-tempo').animate([{ scale: 1.3 }, { scale: 1 }], { duration: 260, easing: 'ease-out' }); }
    if (nuovo('tic', [q, s])) { [...$('w-tacche').children].forEach((t, i) => t.classList.toggle('no', i >= s)); if (s && !chiuso) suona(s <= 5 ? 'toc' : 'tic'); }
  } else { const s = Math.max(0, Math.ceil((M.T.massimo - dt) / 1000)); $('w-tempo').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; }
  if (nuovo('altri', R.ord.map(p => [p.p, statoDi(p.p)?.k === q ? statoDi(p.p).f : 0]))) $('w-altri').replaceChildren(...R.ord.map(p => { const s = el('span'), n = statoDi(p.p)?.k === q ? statoDi(p.p).f : 0; s.innerHTML = bollino(p); s.style.setProperty('--q', n / cat.length); s.title = `${p.n}: ${n} su ${cat.length}`; return s; }));
  disegnaStop();
}
// con la tastiera aperta la pagina occupa solo lo spazio che resta
const vv = window.visualViewport, misura = () => $('scrivi').style.setProperty('--alta', (vv?.height || innerHeight) + 'px'); vv?.addEventListener('resize', misura); vv?.addEventListener('scroll', () => scrollTo(0, 0)); addEventListener('resize', () => { misura(); if (G?.punta && attiva === 'buca') posaMatita(...G.punta); }); misura();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && G?.R && ['scrivi', 'conto'].includes(G.R.fase) && inGioco(io()) && !G.S.w) { G.S.via++; pubblica(); } });

// ───────────────────────── si scoprono le parole ─────────────────────────

/** Voto sui punti di una parola; ripetere lo stesso voto lo ritira. */
function vota(id, val) {
  const mio = G.S.vo.find(x => x.startsWith(id + '/')); G.S.vo = G.S.vo.filter(x => x !== mio); if (mio !== `${id}/${val}`) G.S.vo.push(`${id}/${val}`);
  G.apri = null; suona('carta'); if (G.rivedi) pausa(true); else G.S.pa = 0; pubblica(); aggiorna();
}
let orPausa; // il tempo si ferma mentre correggo, ma non per sempre
function pausa(si) {
  clearTimeout(orPausa); if (!G) return; if (!!G.S.pa !== si) { G.S.pa = si ? 1 : 0; pubblica(); }
  if (si) { const g = G; orPausa = setTimeout(() => { if (G !== g) return; G.apri = null; G.rivedi = false; pausa(false); aggiorna(); }, G.rivedi ? 60000 : 25000); }
}
const PUNTI = { 10: 'dieci', 5: 'cinque', 0: 'zero' }, quanti = x => x === 'v' ? 'farla valere' : `${x} punti`;

/** Riquadro di una parola, uguale mentre si scopre e quando si rivede dalla pagella. */
function riga(R, k, i, { su = true, timbrati = true, gira = false, batti = false } = {}) {
  const c = contesto(), p = R.ord[i], v = R.es[k][i], w = R.w[p.p]?.[M.caselle(R).indexOf(k)] || '', tutti = M.voci(R, k), pt = punti(tutti)[p.p], id = `${k}/${p.p}`, n = M.voti(R, k, p.p, c);
  const posso = timbrati && !!w && M.correttori(R, p.p, c).some(x => x.p === io()), mio = G.S.vo.find(x => x.startsWith(id + '/'))?.split('/')[2], cima = ['v', '10', '5', '0'].sort((a, b) => n[b].length - n[a].length)[0], proposta = timbrati && n.dati > 0 && !v.s, aperta = posso && G.apri === id;
  const li = el('li', (su ? '' : 'cop ') + (timbrati && !v.e && w ? 'no ' : '') + (v.s ? 'salva ' : '') + (gira ? 'gira ' : '') + (aperta ? 'aperta' : '')); li.style.setProperty('--t', M.COLORI[p.c]); li.innerHTML = bollino(p);
  const testo = el('div'); testo.append(el('small', '', p.n), el('em', '', !w ? '\u00a0' : v.b && !v.s ? w[0] + '•'.repeat(Math.max(3, w.length - 1)) : maiuscola(w)));
  const bollo = el('button', `pt ${PUNTI[pt]}${batti ? ' batti' : ''}${posso ? ' tocca' : ''}`, pt); bollo.type = 'button'; bollo.hidden = !timbrati; bollo.setAttribute('aria-label', `${p.n}: ${pt} punti${posso ? '. Cambia' : ''}`); bollo.setAttribute('aria-expanded', aperta);
  bollo.onclick = () => { if (!w) return avviso('Casella vuota: qui non si danno punti'); if (!posso) return avviso(p.p === io() ? 'I tuoi punti li possono cambiare solo gli altri' : 'Adesso non puoi cambiarli'); G.apri = aperta ? null : id; pausa(!!G.apri || !!G.rivedi); suona('carta'); aggiorna(); };
  const gemelli = pt === 5 && !v.o ? R.ord.filter((x, j) => j !== i && tutti[j].esito === 'vale' && tutti[j].o !== 10 && tutti[j].k === v.k).map(x => x.n) : [];
  const per = el('span', 'per', !timbrati ? '' : proposta ? `${elenco(n[cima].map(nomeDi))} propone ${quanti(cima)}: ${n[cima].length} su ${n.servono}` : v.s ? (v.a ? 'Deciso dal gruppo' : 'Salvata dal gruppo')
    : v.e ? (gemelli.length ? (gemelli.length > 2 ? `Come altri ${gemelli.length}` : `Come ${elenco(gemelli)}`) : '') : maiuscola(v.q) + (v.f && !w.trim().includes(' ') ? `: forse ${maiuscola(v.f)}` : ''));
  if (proposta || (v.e && !v.s)) per.classList.add('quieto');
  const azione = el('span', 'azione'), tasto = (t, val) => { const b = el('button', 'vale', t); b.type = 'button'; b.setAttribute('aria-pressed', mio === String(val)); b.onclick = () => vota(id, val); azione.append(b); };
  if (posso && !aperta) { if (proposta && mio !== cima) tasto('D\'accordo', cima); else if (v.r && !v.a && (!v.s || mio === 'v')) tasto('Vale lo stesso', 'v'); else if (proposta) tasto('Ritira', cima); }
  li.append(testo, bollo, per, azione);
  if (aperta) { const d = el('div', 'cambia'); d.append(el('span', '', 'Quanti punti merita?'), ...[10, 5, 0].map(x => { const b = el('button', `pt ${PUNTI[x]}`, x); b.type = 'button'; b.setAttribute('aria-pressed', mio === String(x)); b.setAttribute('aria-label', `${x} punti`); b.onclick = () => vota(id, x); return b; })); li.append(d); }
  return li;
}
const firmaVoti = R => [R.es, R.ord.map(p => [presente(p.p), statoDi(p.p)?.k === M.giro(R) ? statoDi(p.p).vo : 0]), G.S.vo, G.apri];
const chiCorregge = R => { const p = M.corregge(R, contesto()); return p ? (p.p === io() ? 'Tempo fermo: correggi con calma.' : `Tempo fermo: ${p.n} sta correggendo.`) : ''; };

function disegnaScopri() {
  const R = G.R, cat = M.caselle(R), k = cat[R.j], dt = ora() - R.t, passo = M.passoDi(R.ord.length), viste = Math.min(R.ord.length, Math.floor(dt / passo) + (dt >= 0 ? 1 : 0)), timbrati = dt >= M.scoperte(R), lista = $('r-lista'), dove = [M.giro(R), R.j].join();
  if (attiva !== 'scopri') { vai('scopri'); document.activeElement?.blur?.(); }
  if (nuovo('riquadro', [dove])) {
    if (G.apri) { G.apri = null; pausa(false); }
    $('r-cat').textContent = CAT[k].nome; $('r-fig').innerHTML = figura(k); $('r-let').textContent = R.let; lista.scrollTop = 0; lista.classList.toggle('tanti', R.ord.length > 6); lista.classList.toggle('pochi', R.ord.length < 5); G.vista = Math.max(0, viste - 1); G.battuti = timbrati;
    $('r-giro').innerHTML = cat.map((c, i) => `<span class="${i < R.j ? 'fatta' : i === R.j ? 'ora' : ''}">${figura(c)}</span>`).join('');
  }
  if (nuovo('righeS', [dove, viste, timbrati, firmaVoti(R)])) {
    lista.replaceChildren(...R.ord.map((_, i) => riga(R, k, i, { su: i < viste, timbrati, gira: i < viste && i >= G.vista, batti: timbrati && !G.battuti })));
    R.es[k].forEach((v, i) => { const m = 's' + dove + i + v.e + v.o; if (v.s && !G[m]) { G[m] = 1; suona('salva'); } });
    if (viste > G.vista) { lista.children[viste - 1]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (!timbrati) suona('carta'); } if (timbrati && !G.battuti && lista.scrollTop) lista.scrollTo({ top: 0, behavior: 'smooth' }); if (timbrati && !G.battuti) { suona('timbro'); vibra(25); } G.vista = viste; G.battuti = timbrati;
    if (G.apri) lista.querySelector('.aperta')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  const via = R.j ? [] : R.ord.filter(p => R.via[p.p]).map(p => `Mentre si scriveva, ${p.n} ha lasciato il gioco ${R.via[p.p] === 1 ? 'una volta' : R.via[p.p] + ' volte'}.`), fermo = chiCorregge(R);
  $('r-nota').textContent = fermo || via.join(' ') || (timbrati ? 'Un punteggio è sbagliato? Toccalo e cambialo.' : '\u00a0');
  const inizio = M.scoperte(R), tot = M.durataScopri(R, contesto()); $('r-barra').classList.toggle('ferma', !!fermo); $('r-barra').firstChild.style.transform = `scaleX(${fermo ? 1 : Math.min(1, Math.max(0, (dt - inizio) / (tot - inizio)))})`;
  $('r-avanti').hidden = !capo() || !timbrati; $('r-avanti').textContent = R.j < cat.length - 1 ? `Avanti: ${CAT[cat[R.j + 1]].nome}` : 'Avanti: i punti';
}

/** Dalla pagella si rivedono tutte le parole della lettera e si correggono ancora i punti. */
function disegnaRivedi() {
  const R = G.R; if (attiva !== 'rivedi') { vai('rivedi'); G.firma.rivedi = null; $('v-corpo').scrollTop = 0; }
  if (!nuovo('rivedi', [M.giro(R), firmaVoti(R)])) return;
  $('v-titolo').textContent = `Le parole con la ${R.let}`;
  $('v-corpo').replaceChildren(el('p', 'piccolo', R.ord.length > 1 ? 'Tocca i punti di un altro giocatore per cambiarli. Il cambio vale quando è d\'accordo almeno la metà degli altri.' : 'Tocca i punti per cambiarli.'), ...M.caselle(R).map(k => { const d = el('div', 'gruppo'), h = el('h3', '', CAT[k].nome), l = el('ol', 'parole tanti'); h.insertAdjacentHTML('afterbegin', figura(k)); l.append(...R.ord.map((_, i) => riga(R, k, i))); d.append(h, l); return d; }));
}
$('p-rivedi').onclick = () => { if (!G) return; G.rivedi = true; pausa(true); suona('carta'); aggiorna(); };
$('v-chiudi').onclick = () => { if (!G) return; G.rivedi = false; G.apri = null; pausa(false); aggiorna(); };
$('v-corpo').addEventListener('scroll', () => { if (G?.rivedi) pausa(true); }, { passive: true });
$('r-avanti').onclick = () => { if (capo() && G.R.fase === 'scopri') { guida(true); aggiorna(); } };

// ───────────────────────── punti e pagella ─────────────────────────

function disegnaPunti() {
  const R = G.R, fine = R.fase === 'fine', l = M.classifica(R), dt = ora() - R.t;
  if (attiva !== 'punti') { vai('punti'); document.activeElement?.blur?.(); }
  if (nuovo('pagella', [M.giro(R), R.fase, R.pt, R.ord.map(p => presente(p.p))])) {
    const primi = l.filter(p => p.t === l[0].t);
    $('p-titolo').textContent = fine ? 'Partita finita' : `Dopo la ${R.let}`; $('p-vince').innerHTML = !fine ? '' : l.length > 1 ? podio(l.slice(0, 3)) : coccarda(l[0]);
    if (fine && !$('p-festa').firstChild && !calma.matches) $('p-festa').innerHTML = coriandoli(); if (!fine) $('p-festa').innerHTML = '';
    if (fine) $('p-vince').append(el('span', '', l.length === 1 ? `${l[0].t} punti!` : primi.length > 1 ? `Vincono ${elenco(primi.map(p => p.n))}!` : primi[0].p === io() ? 'Hai vinto tu!' : `Vince ${primi[0].n}!`));
    document.querySelector('.pagella .lode').hidden = !fine; document.querySelector('.pagella table').classList.toggle('lunga', R.lett.length > 5);
    const tr = el('tr'); tr.append(el('th'), ...R.lett.map(l => el('th', '', l)), el('th')); $('p-testa').replaceChildren(tr);
    $('p-righe').replaceChildren(...l.map(p => { const r = el('tr', (p.p === io() ? 'me ' : '') + (presente(p.p) ? '' : 'via')), td = el('td'), s = el('span'); s.innerHTML = bollino(p); s.append(p.n); const b = el('div', 'gara'), q = el('i'); q.style.cssText = `width:${l[0].t ? Math.max(3, p.t / l[0].t * 100) : 3}%;background:${M.COLORI[p.c]}`; b.append(q); td.append(s, b); r.append(td, ...R.pt[p.p].map(x => el('td', '', x)), el('td', '', p.t)); return r; }));
    if (G.suonato !== M.giro(R) + R.fase) { G.suonato = M.giro(R) + R.fase; suona(fine ? 'vince' : 'lettera'); if (fine) vibra([60, 60, 60, 60, 200]); }
  }
  const fermo = fine ? '' : chiCorregge(R); $('p-rivedi').hidden = M.caselle(R).some(c => !R.es[c]); $('p-barra').classList.toggle('ferma', !!fermo);
  $('p-esci').hidden = !fine; $('p-barra').hidden = fine; $('p-avanti').hidden = !capo();
  $('p-nota').textContent = (fermo ? fermo + ' ' : '') + (fine && !capo() ? `${nomeDi(R.k)} può far partire un'altra partita: resta qui. ` : '') + `Codice della stanza: ${G.codice}`;
  if (fine) $('p-avanti').textContent = 'Giochiamo di nuovo'; else { $('p-avanti').textContent = 'Prossima lettera'; $('p-barra').firstChild.style.transform = `scaleX(${fermo ? 1 : Math.min(1, Math.max(0, dt / M.T.punti))})`; }
}
$('p-avanti').onclick = () => { if (!capo()) return; if (G.R.fase === 'fine') { G.R = M.ricomincia(G.R); pubblica(); } else guida(true); aggiorna(); };
$('p-esci').onclick = () => esci();

// ───────────────────────── vita della pagina ─────────────────────────

function esci() {
  const g = G; if (!g) return vai('casa');
  const torna = aMeta(); // esco a metà partita: il posto resta mio e posso rientrare
  if (capo() && g.R.fase === 'sala' && !g.arrivi.some(presente)) g.R = null;
  const S = { ...g.S, u: 1, r: g.S.r + 1, o: Date.now(), R: g.R?.k === g.S.p ? g.R : null }; g.rete?.pubblica(S);
  g.rete?.chiudi(g.arrivi.some(p => presente(p)) ? [] : [g.S.p, ...g.arrivi]); // l'ultimo che esce pulisce i server
  G = null; if (torna) { MEM.scrivi('partita', null, 'sessionStorage'); MEM.scrivi('partita', { codice: g.codice, S: { ...S, R: null }, R: g.R, t: Date.now() }); } else dimentica();
  lascia();
}
const aMeta = () => !!G?.R && !['sala', 'fine'].includes(G.R.fase) && !!inGioco(io());
function lascia() { togliCancelletto(); vai('casa'); lampada?.release?.().catch(() => {}); lampada = null; }
/** Il mio posto è stato riaperto altrove: qui mi fermo, senza toccare la partita. */
function altrove(altroTelefono) {
  const g = G; g.rete?.chiudi(); G = null; if (altroTelefono) dimentica(); else MEM.scrivi('partita', null, 'sessionStorage');
  lascia(); avviso(altroTelefono ? 'Il tuo posto è passato a un altro telefono' : 'La partita continua nell\'altra finestra');
}
let lampada = null; // tiene acceso lo schermo
async function luceAccesa() { try { if (!lampada || lampada.released) lampada = await navigator.wakeLock?.request('screen'); } catch { /* non permesso */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G) { luceAccesa(); aggiorna(); } });

const recente = d => d?.codice && d.S && Date.now() - d.t < 3 * 3600e3 ? d : null;
const riprendi = d => { d.S.u = 0; avvia({ codice: d.codice, S: d.S, R: sanaR(d.R) }); };
function preparaRiprendi() { const d = recente(MEM.leggi('partita')), b = $('riprendi'); b.hidden = !d; $('v-crea').className = d ? 'bt b' : 'bt r'; if (d) { b.textContent = `Rientra nella partita ${d.codice}`; b.onclick = () => riprendi(d); } }
function daIndirizzo() {
  const c = location.hash.slice(1).toUpperCase(); if (!codiceBuono(c)) return false; if (G) return G.codice === c;
  const d = recente(MEM.leggi('partita')); if (d?.codice === c) riprendi(d); else apriEntra(c); return true;
}
addEventListener('hashchange', daIndirizzo);
// Se è uscita una versione nuova la pagina si rinnova da sola, ma mai mentre si gioca: solo all'inizio o in stanza.
let uscita = '';
async function cercaNuova() { try { const t = await (await fetch(`${location.pathname}?controllo=${Date.now()}`, { cache: 'no-store' })).text(), v = t.match(/app\.js\?v=(\d+)/)?.[1]; if (+v > +VERSIONE) uscita = v; } catch { /* senza rete si riprova dopo */ } rinnova(); }
function rinnova() {
  if (!uscita || document.visibilityState !== 'visible' || MEM.leggi('rinnovata', 'sessionStorage') === uscita || !(G ? !G.R || G.R.fase === 'sala' : attiva === 'casa')) return;
  MEM.scrivi('rinnovata', uscita, 'sessionStorage'); const u = new URL(location); u.searchParams.set('v', uscita); location.replace(u);
}
cercaNuova(); setInterval(cercaNuova, 10 * 60e3); setInterval(rinnova, 4000); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && cercaNuova());

// …/?nuova dimentica la stanza di prima e ne apre una da zero
const daZero = new URLSearchParams(location.search).has('nuova');
if (daZero) { const u = new URL(location); u.searchParams.delete('nuova'); u.hash = ''; history.replaceState(null, '', u); dimentica(); }
const qui = recente(MEM.leggi('partita', 'sessionStorage'));
if (qui && (!location.hash || location.hash.slice(1).toUpperCase() === qui.codice)) riprendi(qui); else if (!daIndirizzo()) preparaRiprendi();
if (daZero) $('v-crea').click();
window.__ncc = { get G() { return G; }, M, posti }; // usato solo dalle prove automatiche
