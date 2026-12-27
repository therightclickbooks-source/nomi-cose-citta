import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs/promises';
import { carica, controlla, punti, attive, CATEGORIE, LETTERE, quasi } from '../js/parole.js';
import { posti, colpisci, aCaso, L } from '../js/foglio.js';
import * as M from '../js/partita.js';
await carica(f => fs.readFile(new URL(`../parole/${f}.txt`, import.meta.url), 'utf8'));
const iniz = w => w.normalize('NFD')[0].toUpperCase(), v = (c, w, l = iniz(w)) => controlla(c, l, w);

const VALGONO = {
  nomi: "Marco Maria Kevin Samuele Ciro Pina Enzo Mohamed Aurora Vittoria Margherita Zaira Ugo Nicolò Zoe Uma",
  cognomi: "Rossi Esposito D'Angelo Scognamiglio Zappalà Ibrahimovic Quagliarella Uva Zurlo Maradona Abagnale Longobardi",
  citta: "Napoli Pompei L'Aquila Aquila Torre_del_Greco New_York Londra Udine Zurigo Otranto Boscoreale Dubai Eboli Iseo Cairo",
  animali: "Mucca Mucche Gatta Zebra Leonessa Elefanti Pesce_spada Usignolo Istrice Ragni Dinosauro Iena Unicorno Nasello Pitbull",
  cose: "Matita Matite Matita_rossa Tavolo Zaino Ombrello Quaderno Iphone Imbuto Unghia Elica Dado Forbici Astuccio Righello",
  indumenti: "Maglietta Scarpe Scarpe_da_ginnastica Occhiali Orologio Zaino Collana Bracciale Cintura Pantaloncini Felpa Mutande Calzini Stivali Borsa Tuta Ciabatte Infradito Divisa Dolcevita Impermeabile Leggings Reggiseno Zoccoli Ombrello Lenti_a_contatto Accappatoio Fermaglio",
  mestieri: "Maestra Cuoca Dottoressa Pompiere Muratore Zoologo Usciere Notaio Elettricista Idraulico Tiktoker Falegname Nutrizionista",
  colori: "Rosso Rossa Verde_acqua Azzurra Lilla Marrone Fucsia Turchese Indaco Oro Nero Panna",
  frutta: "Mela Zucchine Pomodori Ciliege Arance Funghi Uva Kiwi Noci Insalata Friarielli Rape Datteri",
};
const NO = {
  nomi: 'Tavolo Mucca Mircola Brunolfo Palla', cognomi: 'Mucciolazzi Pentolazzi Forchettoni Sediazzi Mortadelli', citta: 'Paperopoli Milno Topolinia Francia',
  animali: 'Tavolo Mucciolo Sgrunfio Testa', indumenti: 'Tavolo Mucca Pizza Sgrunfio Magliett', cose: 'Mucca Sgrunfolo Correre Felicità Macchna', mestieri: 'Mucca Mamma Nonno Sgrunfatore', colori: 'Tavolo Zebra Mucca', frutta: 'Pizza Mucca Tavolo',
};
test('il controllo accetta parole vere in ogni categoria', () => { for (const [c, s] of Object.entries(VALGONO)) for (const w of s.split(' ').map(x => x.replaceAll('_', ' '))) assert.equal(v(c, w).esito, 'vale', `${c}: ${w}`); });
test('e respinge quelle inventate o di un\'altra categoria, spiegando perché', () => {
  for (const [c, s] of Object.entries(NO)) for (const w of s.split(' ')) { const r = v(c, w); assert.equal(r.esito, 'no', `${c}: ${w}`); assert.ok(r.perche && r.ricorso, w); }
  assert.match(v('mestieri', 'Mucca').perche, /animale/); assert.equal(v('citta', 'Milno').forse, 'milano'); assert.equal(v('cose', 'Macchna').forse, 'macchina');
});
test('casella vuota, lettera sbagliata, parolacce', () => {
  assert.equal(v('nomi', '', 'M').ricorso, undefined); assert.match(controlla('nomi', 'M', 'Luca').perche, /non comincia con M/); assert.equal(controlla('nomi', 'M', 'm').esito, 'no');
  assert.equal(v('cose', 'Merda').brutta, true); assert.equal(controlla('citta', 'E', 'Èboli').esito, 'vale');
});
test('parole uguali: plurali, femminili, sfumature', () => {
  const u = (c, a, b) => v(c, a).k === v(c, b).k;
  for (const [c, a, b] of [['frutta', 'Mela', 'Mele'], ['mestieri', 'Cuoca', 'Cuoco'], ['mestieri', 'Attrice', 'Attore'], ['mestieri', 'Dottoressa', 'Dottore'], ['mestieri', 'Ingegnere', 'Ingegnera'], ['colori', 'Verde acqua', 'Verde'], ['colori', 'Arancio', 'Arancione'], ['cose', 'Matita rossa', 'Matite'], ['animali', 'Gatta', 'Gatti'], ['indumenti', 'Scarpa', 'Scarpe da ginnastica'], ['indumenti', 'Occhiali da sole', 'Occhiali']]) assert.ok(u(c, a, b), a + '=' + b);
  for (const [c, a, b] of [['nomi', 'Mario', 'Maria'], ['cose', 'Porta', 'Porto'], ['cose', 'Palla', 'Palo'], ['animali', 'Pesce spada', 'Pesce palla'], ['cognomi', 'Russo', 'Russi']]) assert.ok(!u(c, a, b), a + '≠' + b);
  assert.deepEqual(punti([{ p: 'a', esito: 'vale', k: 'mela' }, { p: 'b', esito: 'vale', k: 'mela' }, { p: 'c', esito: 'vale', k: 'mora' }, { p: 'd', esito: 'no', k: 'mela' }]), { a: 5, b: 5, c: 10, d: 0 });
  assert.ok(quasi('milno', 'milano') && quasi('gtato', 'gatto') && !quasi('gatto', 'gatto') && !quasi('cane', 'capra'));
});
test('ogni casella accesa ha almeno due parole facili, scritte a mano, per ogni lettera del foglio', async () => {
  const mano = {}; for (const c of ['nomi', 'animali', 'cose', 'indumenti', 'mestieri', 'colori', 'frutta']) mano[c] = (await fs.readFile(new URL(`../strumenti/a-mano/${c}.txt`, import.meta.url), 'utf8')).split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  for (const l of LETTERE) for (const c of attive(Object.keys(mano), l)) { const n = mano[c].filter(w => iniz(w) === l && v(c, w).esito === 'vale').length; assert.ok(n >= 2, `${c} con la ${l}: ${n}`); }
  for (const c of Object.keys(mano)) for (const w of mano[c]) assert.equal(v(c, w).esito, 'vale', `${c}: ${w}`);
});
test('foglio: 19 lettere, mai due volte la stessa', () => {
  for (let s = 1; s < 40; s++) { const P = posti(s), b = []; assert.equal(new Set(P.map(p => p.l)).size, 19); assert.ok(P.every(p => p.x > 20 && p.x < L - 20 && p.y > 20 && p.y < 360));
    for (let i = 0; i < 19; i++) { const h = aCaso(P, b); assert.equal(colpisci(P, b, h.x, h.y).l, h.l); b.push([h.x, h.y, h.l]); assert.equal(colpisci(P, b, h.x, h.y), 'gia'); } }
  assert.equal(colpisci(posti(1), [], -5, 20), 'fuori');
});

// Partita simulata: un orologio finto e giocatori finti.
function tavolo(nomi, op = {}) {
  let ora = 1000; const S = new Map(nomi.map((n, i) => [n, { p: n, n, c: 'rosso', s: 'gatto', k: 0 }])), via = new Set();
  let R = M.nuovaRegia(nomi[0]); R.op = { ...R.op, ...op };
  const c = { get ora() { return ora; }, stato: p => S.get(p), presente: p => !via.has(p), arrivi: [], rnd: Math.random };
  const t = { get R() { return R; }, S, via, c, get ora() { return ora; },
    ancora() { R = M.comincia(M.ricomincia(R), [...S.values()], ora); }, via_() { R = M.comincia(R, [...S.values()], ora); }, fai(p, o) { Object.assign(S.get(p), S.get(p).k === M.giro(R) ? {} : { k: M.giro(R), b: null, st: 0, w: null, vo: [], via: 0 }, o); },
    corri(ms) { for (const f = ora + ms; ora < f; ora += 250) for (let n; (n = M.passo(R, c));) R = n; }, salta() { R = M.passo(R, c, true) || R; }, fino(f, max = 400000) { for (const l = ora + max; R.fase !== f && ora < l;) t.corri(250); assert.equal(R.fase, f); } };
  t.via_(); return t;
}
const scrivi = (t, p, parole, st = 0) => t.fai(p, { w: M.caselle(t.R).map(c => parole[c] || ''), st });
function lettera(t, l) { const P = posti(t.R.seme).find(q => q.l === l); t.fai(t.R.ord[t.R.tu].p, { b: [P.x, P.y] }); t.fino('mostra'); assert.equal(t.R.let, l); t.fino('scrivi'); }

test('partita: stop, conto di 20 secondi, verdetti, salvataggio e punti', () => {
  const t = tavolo(['a', 'b', 'c'], { n: 3 }); assert.equal(new Set(t.R.ord.map(p => p.c)).size, 3, 'colori diversi');
  lettera(t, 'M'); scrivi(t, 'a', { nomi: 'Marco', animali: 'Mucca', cose: 'Mxzzq', citta: 'Milano' }, 1); t.corri(500); assert.equal(t.R.fase, 'conto'); assert.equal(t.R.stop, 'a');
  t.corri(19000); assert.equal(t.R.fase, 'conto', 'a 19 secondi si scrive ancora'); scrivi(t, 'b', { nomi: 'Marco', animali: 'Merlo' }); scrivi(t, 'c', { nomi: 'Maria', animali: 'Mucche' }); t.corri(1500); assert.equal(t.R.fase, 'scopri');
  assert.deepEqual(punti(M.voci(t.R, 'nomi')), { a: 5, b: 5, c: 10 }); assert.deepEqual(punti(M.voci(t.R, 'animali')), { a: 5, b: 10, c: 5 });
  while (M.caselle(t.R)[t.R.j] !== 'cose') t.salta();
  t.fai('a', { vo: ['cose/a/v'] }); t.corri(500); assert.equal(punti(M.voci(t.R, 'cose')).a, 0, 'non ci si salva da soli');
  t.fai('b', { vo: ['cose/a/v'] }); t.corri(500); assert.equal(punti(M.voci(t.R, 'cose')).a, 10, 'metà degli altri basta');
  t.fino('punti'); assert.deepEqual([M.totale(t.R, 'a'), M.totale(t.R, 'b'), M.totale(t.R, 'c')], [30, 15, 15]);
  t.fino('buca'); assert.equal(t.R.m, 1); assert.equal(t.R.buchi.length, 1); assert.equal(t.R.tu, 1);
});
test('il gruppo cambia qualsiasi punteggio: respinte, accettate, uguali; ritirare il voto rimette tutto com\'era', () => {
  const t = tavolo(['a', 'b', 'c', 'd'], { n: 3 }), p = k => punti(M.voci(t.R, k)); lettera(t, 'M');
  scrivi(t, 'a', { nomi: 'Marco', animali: 'Merlo', cose: 'Mxz', frutta: 'Tavolo' }, 1); scrivi(t, 'b', { nomi: 'Marco', animali: 'Mucca', cose: 'Mxz' }, 1); scrivi(t, 'c', { nomi: 'Mia' }, 1); scrivi(t, 'd', {}, 1); t.corri(500);
  const vota = (chi, ...vo) => { t.fai(chi, { vo }); t.corri(250); }; assert.equal(t.R.fase, 'scopri'); assert.deepEqual(p('nomi'), { a: 5, b: 5, c: 10, d: 0 });
  vota('b', 'nomi/a/10'); assert.equal(p('nomi').a, 5, 'uno su tre non basta'); vota('c', 'nomi/a/10'); assert.deepEqual(p('nomi'), { a: 10, b: 10, c: 10, d: 0 }, 'se è diversa non è più uguale per nessuno');
  vota('a', 'nomi/c/0', 'nomi/a/10'); vota('d', 'nomi/c/0'); assert.equal(p('nomi').c, 0, 'accettata dal gioco, tolta dal gruppo'); vota('d'); assert.equal(p('nomi').c, 10, 'voto ritirato');
  vota('d', 'nomi/d/10', 'frutta/a/10', 'cose/a/v', 'cose/b/v'); vota('c', 'nomi/d/10', 'frutta/a/10', 'cose/a/v', 'cose/b/v'); assert.equal(p('nomi').d, 0, 'una casella vuota resta zero'); assert.equal(p('frutta').a, 10, 'anche con la lettera sbagliata decide il gruppo'); assert.deepEqual([p('cose').a, p('cose').b], [5, 5], 'salvate tutte e due, ma uguali');
  while (t.R.fase === 'scopri') t.salta(); assert.equal(t.R.fase, 'punti'); const prima = M.totale(t.R, 'b'); vota('a', 'animali/b/5'); vota('c', 'animali/b/5'); vota('d', 'animali/b/5'); assert.equal(M.totale(t.R, 'b'), prima - 5 - 5, 'corretto anche dalla pagella: 5 invece di 10, e senza i voti di prima le altre tornano com\'erano');
  for (const x of 'abcd') assert.equal(M.totale(t.R, x), M.caselle(t.R).reduce((s, k) => s + p(k)[x], 0));
});
test('mentre qualcuno corregge il tempo si ferma, ma non per sempre', () => {
  const t = tavolo(['a', 'b'], { n: 3 }); lettera(t, 'M'); for (const x of 'ab') scrivi(t, x, { nomi: 'Marco' }, 1); t.corri(500); assert.equal(t.R.j, 0); t.fai('b', { pa: 1 }); t.corri(60000); assert.equal(t.R.j, 0); t.fai('b', { pa: 0 }); t.corri(1000); assert.equal(t.R.j, 1); t.fai('b', { pa: 1 }); t.corri(95000); assert.ok(t.R.j > 1);
});
test('da soli ci si corregge da sé', () => { const t = tavolo(['a'], { n: 3 }); lettera(t, 'M'); scrivi(t, 'a', { nomi: 'Mxz' }, 1); t.corri(500); t.fai('a', { vo: ['nomi/a/v'] }); t.corri(250); assert.equal(punti(M.voci(t.R, 'nomi')).a, 10); });
test('nessuno finisce: dopo 3 minuti parte il conto; nessuno buca: la matita cade da sola', () => {
  const t = tavolo(['a', 'b'], { n: 3 }); t.fino('mostra'); assert.ok(t.ora > 45000); t.fino('scrivi'); const da = t.ora; t.fino('conto'); assert.ok(t.ora - da >= 180000 && t.ora - da < 181000); assert.equal(t.R.stop, null);
  t.fino('fine', 2e6); assert.equal(t.R.buchi.length, 3); assert.equal(new Set(t.R.buchi.map(b => b[2])).size, 3);
});
test('le lettere non si ripetono finché non sono uscite tutte, anche tra una partita e l\'altra', () => {
  for (const [n, partite] of [[3, 20], [5, 12], [10, 8]]) {
    const t = tavolo(['a', 'b'], { n }), tutte = [];
    for (let g = 0; g < partite; g++) {
      for (let m = 0; m < n; m++) {
        assert.equal(t.R.fase, 'buca'); const x = 10 + Math.random() * 280, y = 10 + Math.random() * 360; // chi buca punta a caso, anche dove non si può
        t.fai(t.R.ord[t.R.tu].p, { b: [x, y] }); t.fino('mostra'); tutte.push(t.R.let); assert.equal(t.R.buchi.at(-1)[2], t.R.let);
        const P = posti(t.R.seme).find(p => p.l === t.R.let), b = t.R.buchi.at(-1); assert.ok(Math.hypot(P.x - b[0], P.y - b[1]) < 16, 'il buco è sulla lettera');
        t.fino('scrivi'); for (const p of 'ab') t.fai(p, { w: [], st: 1 }); t.fino('scopri'); while (t.R.fase === 'scopri') t.salta(); if (t.R.fase === 'punti') { t.salta(); }
      }
      assert.equal(t.R.fase, 'fine'); assert.equal(new Set(t.R.lett).size, n, 'diverse dentro la partita'); assert.deepEqual(t.R.lett, tutte.slice(-n)); t.ancora();
    }
    for (let i = 0; i + 19 <= tutte.length; i += 19) assert.equal(new Set(tutte.slice(i, i + 19)).size, 19, `giro ${i / 19 + 1}: ${tutte.slice(i, i + 19)}`);
    for (let i = 1; i < tutte.length; i++) assert.notEqual(tutte[i], tutte[i - 1], 'mai due volte di fila');
  }
});
test('foglio nuovo a richiesta e foglio ripreso in un\'altra stanza', () => {
  const t = tavolo(['a'], { n: 3 }); t.fino('mostra'); const { seme, buchi } = t.R, R = M.nuovaRegia('z', { seme, buchi, let: t.R.let });
  const p = M.comincia(R, [{ p: 'z', n: 'z', c: 'blu', s: 'luna' }], 0); assert.equal(p.seme, seme); assert.deepEqual(p.buchi, buchi); assert.deepEqual(p.lett, []); assert.equal(M.foglioNuovo(R).buchi.length, 0);
});
test('chi sparisce non blocca nessuno, chi arriva tardi entra alla lettera dopo', () => {
  const t = tavolo(['a', 'b', 'c'], { n: 3 }); const chi = t.R.ord[0].p; t.via.add(chi); t.corri(5000); assert.notEqual(t.R.ord[t.R.tu].p, chi);
  lettera(t, 'S'); for (const p of ['a', 'b', 'c'].filter(p => p !== chi)) scrivi(t, p, { nomi: 'Sara' }, 1); t.corri(1000); assert.equal(t.R.fase, 'scopri', 'tutti hanno finito: niente attesa');
  t.fino('punti'); const d = { p: 'd', n: 'd', c: 'rosso', s: 'gatto', k: 0 }; t.S.set('d', d); t.c.arrivi = [d]; t.fino('buca'); assert.equal(t.R.ord.length, 4); assert.deepEqual(t.R.pt.d, [0]); assert.equal(new Set(t.R.ord.map(p => p.c)).size, 4);
});
test('chi arriva mentre si buca o si scrive gioca subito, durante il conto aspetta', () => {
  const t = tavolo(['a', 'b'], { n: 3 }), d = n => { const x = { p: n, n, c: 'rosso', s: 'gatto', k: 0 }; t.S.set(n, x); t.c.arrivi = [x]; };
  lettera(t, 'M'); d('c'); t.corri(250); assert.equal(t.R.fase, 'scrivi'); assert.equal(t.R.ord.length, 3); assert.deepEqual(t.R.pt.c, []); scrivi(t, 'c', { nomi: 'Mia' }); scrivi(t, 'a', { nomi: 'Marco' }, 1); t.corri(250); assert.equal(t.R.fase, 'conto');
  d('d'); t.corri(1000); assert.equal(t.R.ord.length, 3); t.fino('punti'); assert.equal(M.totale(t.R, 'c'), 10); t.fino('buca'); assert.equal(t.R.ord.length, 4); assert.deepEqual(t.R.pt.d, [0]); assert.ok(Object.values(t.R.pt).every(x => x.length === 1));
});
test('cambio di capo: vince la regia più recente e il tempo resta giusto', () => {
  const t = tavolo(['a', 'b']), n = M.subentra(t.R, 'b', 7000); assert.equal(n.t, t.R.t + 7000); assert.equal(M.migliore(t.R, n), n); assert.equal(M.migliore(n, { ...t.R, rv: 999 }), n);
});
test('lettere senza colori o frutta facili: casella spenta', () => { for (const l of 'DEUZ') assert.ok(!attive(M.opzioni().cat, l).includes('colori')); assert.ok(!attive(M.opzioni().cat, 'E').includes('frutta')); assert.equal(attive(M.opzioni().cat, 'M').length, 9); for (const l of 'ENU') assert.ok(!attive(M.opzioni().cat, l).includes('indumenti')); });

test('una stanza nata prima degli indumenti li riceve dalla lettera dopo, se tutti hanno la pagina nuova', () => {
  const vecchie = M.opzioni().cat.filter(c => !['indumenti', 'colori'].includes(c)), t = tavolo(['a', 'b'], { n: 3, cat: vecchie, cv: 0 }); t.fai('a', { cv: 1 });
  lettera(t, 'M'); assert.ok(!t.R.op.cat.includes('indumenti'), 'b ha ancora la pagina vecchia'); t.fino('punti'); t.fai('b', { cv: 1 }); assert.ok(!t.R.op.cat.includes('indumenti'), 'mai a metà lettera');
  t.fino('buca'); t.corri(300); assert.ok(t.R.op.cat.includes('indumenti')); assert.ok(!t.R.op.cat.includes('colori'), 'quella spenta a mano resta spenta'); assert.equal(t.R.op.cv, M.CV);
  assert.deepEqual(M.spente({ ...t.R, let: 'E' }), ['indumenti', 'frutta']);
});
