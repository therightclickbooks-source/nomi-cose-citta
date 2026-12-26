// Prove complete con telefoni simulati (Chromium) e server di messaggi locale. Uso: node telefoni.mjs [cartella foto] [prova]
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { sito, broker } from './server.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [, , foto = '', solo = ''] = process.argv, base = 8090 + (+solo || 0) * 10;
const web = await sito(base), br = await chromium.launch(), errori = [], attese = ms => new Promise(r => setTimeout(r, ms));
const brk = {}; for (const i of [1, 2, 3]) brk[i] = await broker(base + i);

async function telefono(nome, porte = [1], largo = 384, alto = 740) {
  const c = await br.newContext({ ...devices['Galaxy S9+'], viewport: { width: largo, height: alto }, deviceScaleFactor: foto && foto !== '-' ? 2 : 1 }), p = await c.newPage();
  p.setDefaultTimeout(12000); p.nome = nome; p.base = `http://localhost:${base}/?assente=6000&server=${porte.map(x => 'ws://localhost:' + (base + x)).join()}`;
  p.on('pageerror', e => errori.push(`${nome}: ${e.stack}`)); p.on('console', m => m.type() === 'error' && !/WebSocket|ERR_/.test(m.text()) && errori.push(`${nome}: ${m.text()}`)); return p;
}
const crea = async p => { await p.goto(p.base); await p.click('#v-crea'); await p.fill('#c-nome', p.nome); await p.click('#crea .r'); await p.waitForFunction(() => __ncc.G?.linea[0]); return p.evaluate(() => __ncc.G.codice); };
const entra = async (p, cod) => { await p.goto(p.base + '#' + cod); await p.fill('#e-nome', p.nome); await p.click('#entra .r'); };
const fase = (p, f, t = 25000) => p.waitForFunction(f => f.includes(window.__ncc?.G?.R?.fase), [].concat(f), { timeout: t });
const R = p => p.evaluate(() => __ncc.G.R), mio = p => p.evaluate(() => __ncc.G.S.p);
const scatta = (p, n) => foto && foto !== '-' && p.screenshot({ path: `${foto}/${n}.png` });
const senzaScroll = async p => assert.deepEqual(await p.evaluate(() => [...(document.documentElement.scrollWidth > innerWidth ? ['pagina'] : []), ...[...document.querySelectorAll('.schermo.attivo *')].filter(e => { const q = e.getBoundingClientRect(), su = e.parentElement.getBoundingClientRect(); return q.width > 1 && !e.closest('svg,#scena,details:not([open])') && !/absolute|fixed/.test(getComputedStyle(e).position) && (q.right > innerWidth + 1 || q.left < -1 || q.right > su.right + 2 || (q.bottom > su.bottom + 3 && getComputedStyle(e.parentElement).overflowY === 'visible')); }).map(e => e.id || e.parentElement.id + '>' + e.tagName + '.' + e.className)]), [], 'esce dai bordi');
const diTurno = async pp => { const r = await R(pp[0]), id = r.ord[r.tu].p; for (const p of pp) if (await mio(p) === id) return p; };
/** Buca con il dito sulla lettera voluta. */
async function buca(p, lettera) {
  await p.waitForFunction(() => document.querySelector('#scena.mia') && !document.querySelector('#foglio.girato')); await attese(950);
  const q = await p.evaluate(l => { const { seme } = __ncc.G.R, b = document.getElementById('foglio').getBoundingClientRect(), o = __ncc.posti(seme).find(x => x.l === l); return [b.left + (300 - o.x) / 300 * b.width, b.top + o.y / 380 * b.height]; }, lettera);
  const cdp = await p.context().newCDPSession(p), t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + 38 }] });
  await t('touchStart', q[0] - 40, q[1] + 30); for (let i = 1; i <= 5; i++) { await t('touchMove', q[0] - 40 + 8 * i, q[1] + 30 - 6 * i); await attese(30); } await t('touchEnd');
}
const scrivi = async (p, parole) => { for (const [c, w] of Object.entries(parole)) await p.fill(`#w-righe input[data-c=${c}]`, w); };
const M_ = { nomi: 'Marco', cognomi: 'Morelli', citta: 'Milano', animali: 'Mucca', cose: 'Matita', mestieri: 'Maestra', colori: 'Marrone', frutta: 'Mela' };
const S_ = { nomi: 'Sara', cognomi: 'Santoro', citta: 'Salerno', animali: 'Serpente', cose: 'Sedia', mestieri: 'Sarto', colori: 'Salmone', frutta: 'Susina' };
const avanti = async (capo, f) => { for (let i = 0; i < 12; i++) { await attese(120); const r = await R(capo); if (r.fase !== 'scopri') break; const j = r.j; await capo.waitForSelector('#r-avanti:not([hidden])', { timeout: 15000 }); await f?.(r); await capo.click('#r-avanti'); await capo.waitForFunction(j => __ncc.G.R.fase !== 'scopri' || __ncc.G.R.j !== j, j); } };
async function uguali(...pp) { let n; for (let k = 0; k < 60; k++) { n = await Promise.all(pp.map(async p => { const { t, ...r } = await R(p); return JSON.stringify(r); })); if (new Set(n).size === 1) return; await attese(100); } assert.fail('i telefoni non vedono la stessa partita'); }

/** Partita già avviata tra due telefoni, tre categorie e tre lettere. */
async function corta(a, b) { const cod = await crea(a); await entra(b, cod); await a.waitForFunction(() => document.querySelectorAll('#s-lista li').length === 2); await a.click('#s-regole summary'); await a.click('#o-n button:text-is("3")'); for (const c of ['Cognomi', 'Mestieri', 'Colori', 'Città', 'Frutta e verdura']) await a.click(`#o-cat button:text-is("${c}")`); await a.waitForSelector('#s-via:not(:disabled)'); await a.click('#s-via'); await Promise.all([a, b].map(p => fase(p, 'buca'))); return cod; }

const PROVE = {
  async 'due giocatori: partita intera con controllo, salvataggio, pagella e rivincita'() {
    const a = await telefono('Marco'), b = await telefono('Giulia'); await a.goto(a.base); await attese(200); await scatta(a, '1-casa'); await senzaScroll(a);
    const cod = await crea(a); await entra(b, cod); await a.waitForFunction(() => document.querySelectorAll('#s-lista li').length === 2);
    await a.click('#s-regole summary'); await a.click('#o-n button:text-is("3")'); await scatta(a, '2-regole'); await senzaScroll(a); await a.click('#s-regole summary');
    await b.waitForFunction(() => __ncc.G.R?.op.n === 3); await b.click('#s-colori button:not(:disabled)[aria-pressed=false]'); await attese(300); await scatta(b, '2-stanza'); await senzaScroll(b);
    assert.match(await b.textContent('#s-riassunto'), /3 lettere, 20 secondi dopo lo STOP, 8 categorie/);
    await a.waitForSelector('#s-via:not(:disabled)'); await a.click('#s-via'); await Promise.all([a, b].map(p => fase(p, 'buca'))); let x = await diTurno([a, b]), y = x === a ? b : a;
    await attese(1000); await scatta(y, '3-guarda'); await scatta(x, '3-buca'); await buca(x, 'M'); await fase(y, 'mostra'); await attese(2300); await scatta(y, '4-lettera'); await senzaScroll(y);
    assert.equal((await R(y)).let, 'M'); await Promise.all([a, b].map(p => fase(p, 'scrivi')));
    await scrivi(a, M_); await scrivi(b, { nomi: 'Marco', cognomi: 'Mucciolazzi', animali: 'Tavolo', cose: 'Macchna' }); await attese(900); await scatta(b, '5-scrivi'); await senzaScroll(b); await b.setViewportSize({ width: 384, height: 430 }); await attese(300); await scatta(b, '5-tastiera'); assert.ok(await b.evaluate(() => document.querySelector('#w-righe label:last-of-type').getBoundingClientRect().bottom <= innerHeight + 1), 'con la tastiera aperta si vedono tutte le caselle'); await b.setViewportSize({ width: 384, height: 740 });
    assert.equal(await b.isDisabled('#w-stop'), true); await a.click('#w-stop'); await fase(b, 'conto'); const da = Date.now(); assert.match(await b.textContent('#w-chi'), /Marco ha finito/); assert.ok(+await b.textContent('#w-tempo') >= 19, 'il conto parte da 20'); await attese(1200); await scatta(b, '6-conto'); await senzaScroll(b);
    await scrivi(b, { animali: 'Mucche' }); await fase(b, 'scopri'); const s = (Date.now() - da) / 1000; assert.ok(s > 18.5 && s < 23, `durata del conto: ${s}`);
    await attese(1300); await scatta(b, '7-scopri-a');
    await avanti(a, async r => {
      const k = (await a.evaluate(() => __ncc.M.caselle(__ncc.G.R)))[r.j], i = r.ord.findIndex(p => p.n === 'Giulia'), riga = `#r-lista li:nth-child(${i + 1})`;
      if (k === 'cognomi') { await b.waitForSelector(riga + ' .pt:not([hidden])'); await attese(300); await scatta(a, '7-scopri-b'); await senzaScroll(a); assert.equal(await a.textContent(riga + ' .pt'), '0'); await a.click('.vale'); await b.waitForFunction(q => document.querySelector(q + ' .pt').textContent === '10', riga); await attese(300); await scatta(b, '7-salvata'); }
      if (k === 'cose') { await attese(200); assert.match(await a.textContent(riga + ' .per'), /forse Macchina/); await scatta(a, '7-scopri-c'); }
    });
    await fase(b, 'punti'); await uguali(a, b); await attese(400); await scatta(b, '8-punti'); let r = await R(a); const pt = n => r.pt[r.ord.find(p => p.n === n).p];
    // Marco 5 (nome uguale) + 10 + 10 + 5 (mucca = mucche) + 10 + 10 + 10 + 10; Giulia 5 + 10 (salvato) + 5
    assert.deepEqual([pt('Marco'), pt('Giulia')], [[70], [20]]);
  },
  async 'partita corta con tre categorie: pagella, vincitore e rivincita'() {
    const a = await telefono('Marco'), b = await telefono('Giulia'), cod = await crea(a); await entra(b, cod); await a.waitForFunction(() => document.querySelectorAll('#s-lista li').length === 2); await a.click('#s-regole summary'); await a.click('#o-n button:text-is("3")'); for (const c of ['Cognomi', 'Mestieri', 'Colori', 'Città', 'Frutta e verdura', 'Cose']) await a.click(`#o-cat button:text-is("${c}")`);
    assert.equal(await a.locator('#o-cat [aria-pressed=true]').count(), 3, 'non si scende sotto tre categorie'); await a.waitForSelector('#s-via:not(:disabled)'); await a.click('#s-via');
    const P = { M: ['Marco', 'Mucca', 'Mela', 'Mia', 'Merlo', 'Mano'], S: ['Sara', 'Serpente', 'Sedia', 'Simone', 'Scimmia', 'Sapone'], C: ['Carlo', 'Cane', 'Casa', 'Chiara', 'Cane', 'Cubo'] };
    for (const l of 'MSC') { await fase(a, 'buca'); await fase(b, 'buca'); await buca(await diTurno([a, b]), l); await Promise.all([a, b].map(p => fase(p, 'scrivi'))); const w = P[l], c = await a.evaluate(() => __ncc.M.caselle(__ncc.G.R)); assert.equal(c.length, 3); const di = { nomi: 0, animali: 1, cose: 2 }; await scrivi(b, Object.fromEntries(c.map(k => [k, w[di[k] ?? 0]]))); await scrivi(a, Object.fromEntries(c.map(k => [k, l === 'S' ? 'Szq' : w[(di[k] ?? 0) + 3]]))); await a.click('#w-stop'); await b.click('#w-stop'); await fase(b, 'scopri', 4000); await avanti(a); if (l !== 'C') { await fase(a, 'punti'); await attese(200); await a.click('#p-avanti'); } }
    let r;
    await fase(b, 'fine'); await uguali(a, b); await attese(500); await scatta(b, '9-pagella'); await senzaScroll(b); assert.match(await b.textContent('#p-vince'), /Hai vinto tu/); assert.match(await a.textContent('#p-vince'), /Vince Giulia/);
    r = await R(a); assert.equal(new Set(r.buchi.map(h => h[2])).size, 3); await a.click('#p-avanti'); await b.waitForSelector('#sala.attivo'); await attese(300); await a.click('#s-via'); await fase(b, 'buca'); assert.equal((await R(b)).g, 2); const q = await R(b); assert.equal(q.seme, r.seme, 'il foglio è lo stesso'); assert.deepEqual(q.buchi, r.buchi); assert.deepEqual(q.lett, []);
    let z = await diTurno([a, b]); await buca(z, 'S'); await attese(600); assert.equal((await R(b)).fase, 'buca', 'la S era uscita nella partita prima'); assert.match(await z.textContent('#avviso'), /già uscita/); await scatta(z, '10-gia'); await buca(z, 'T'); await fase(b, 'mostra'); assert.deepEqual((await R(b)).buchi.map(h => h[2]).join(''), 'MSCT');
    await attese(500); for (const p of [a, b]) { await p.click('#buca .esci'); await p.click('#x-si'); await p.waitForSelector('#casa.attivo'); } await crea(b); await b.click('#s-regole summary'); await attese(400); await scatta(b, '11-foglio'); await senzaScroll(b); assert.match(await b.textContent('#o-foglio'), /Già uscite: M, S, C, T. Ne restano 15/); await b.click('#o-nuovo'); assert.match(await b.textContent('#o-foglio'), /Foglio intero/);
  },
  async 'pagina ricaricata mentre si scrive: chi ospita e chi no ritrovano le parole'() {
    const a = await telefono('Anna'), b = await telefono('Luca'), cod = await crea(a); await entra(b, cod); await a.waitForFunction(() => document.querySelectorAll('#s-lista li').length === 2); await a.waitForSelector('#s-via:not(:disabled)'); await a.click('#s-via');
    await fase(b, 'buca'); await buca(await diTurno([a, b]), 'M'); await Promise.all([a, b].map(p => fase(p, 'scrivi'))); await scrivi(b, { nomi: 'Mario', cose: 'Mela' }); await scrivi(a, { nomi: 'Mia' });
    await b.reload(); await fase(b, 'scrivi'); await b.waitForSelector('#scrivi.attivo'); assert.equal(await b.inputValue('input[data-c=nomi]'), 'Mario'); assert.equal(await b.inputValue('input[data-c=cose]'), 'Mela');
    await a.reload(); await fase(a, 'scrivi'); await a.waitForSelector('#scrivi.attivo'); assert.equal(await a.inputValue('input[data-c=nomi]'), 'Mia'); await scrivi(a, M_); await a.click('#w-stop'); await fase(b, 'scopri'); await uguali(a, b);
    assert.equal(Object.values((await R(a)).w).flat().filter(Boolean).length, 10); assert.equal((await R(a)).k, await mio(a), 'chi ospita resta lo stesso');
  },
  async 'dieci giocatori, l\'undicesimo aspetta, chi ospita sparisce mentre si scrive'() {
    const nomi = ['Marco', 'Giulia', 'Nonna Pina', 'Leo', 'Sofia', 'Zio Enzo', 'Emma', 'Tommaso', 'Alessandra', 'Francescopio'], pp = []; for (const n of nomi) pp.push(await telefono(n, [1, 2], n === 'Leo' ? 360 : 384, n === 'Leo' ? 640 : 740));
    const cod = await crea(pp[0]); await Promise.all(pp.slice(1).map(p => entra(p, cod))); await pp[0].waitForFunction(() => document.querySelectorAll('#s-lista li').length === 10, null, { timeout: 20000 });
    for (let k = 0; k < 60; k++) { const g = await Promise.all(pp.map(p => p.evaluate(() => __ncc.G.S.c + ' ' + __ncc.G.S.s))); if (new Set(g.map(x => x.split(' ')[0])).size === 10 && new Set(g.map(x => x.split(' ')[1])).size === 10) break; assert.ok(k < 59, 'colori ripetuti: ' + g); await attese(200); }
    await attese(300); await scatta(pp[3], 'x-stanza10'); await senzaScroll(pp[3]);
    await pp[0].waitForSelector('#s-via:not(:disabled)'); await pp[0].click('#s-via'); await Promise.all(pp.map(p => fase(p, 'buca'))); const u = await telefono('Ultimo'); await entra(u, cod); await u.waitForSelector('#attesa.attivo'); await attese(200); await scatta(u, 'x-attesa'); assert.match(await u.textContent('#a-testo'), /dieci giocatori/); assert.equal(await u.isVisible('#a-entra'), false);
    await buca(await diTurno(pp), 'M'); await Promise.all(pp.map(p => fase(p, 'scrivi'))); const vivi = pp.slice(1), parole = ['Marco', 'Maria', 'Mirco', 'Marta', 'Mattia', 'Martina', 'Michele', 'Monica', 'Matilde'];
    await Promise.all(vivi.map((p, i) => scrivi(p, { nomi: parole[i], animali: 'Mucca', cose: i % 2 ? 'Mano' : 'Mxqlo' }))); await attese(900); await scatta(pp[3], 'x-scrivi10'); await senzaScroll(pp[3]);
    await pp[0].context().close(); await vivi[0].waitForFunction(k => __ncc.G.R.k !== k, (await R(vivi[0])).k, { timeout: 20000 }); await uguali(...vivi); assert.equal((await R(vivi[0])).fase, 'scrivi');
    await scrivi(vivi[2], { ...M_, nomi: 'Mirco' }); await vivi[2].click('#w-stop'); await Promise.all(vivi.map(p => fase(p, 'conto'))); await attese(700); await scatta(pp[3], 'x-conto10'); await senzaScroll(pp[3]); await Promise.all(vivi.map(p => fase(p, 'scopri'))); await uguali(...vivi);
    const r = await R(vivi[0]); let capo; for (const p of vivi) if (await mio(p) === r.k) capo = p;
    await avanti(capo, async q => { const k = (await capo.evaluate(() => __ncc.M.caselle(__ncc.G.R)))[q.j]; if (k === 'animali') { const v = await capo.$$eval('#r-lista .pt', l => l.map(x => x.textContent).sort().join()); assert.equal(v, '0,5,5,5,5,5,5,5,5,5'); } if (k === 'cose') { await attese(300); await scatta(pp[3], 'x-scopri10'); await senzaScroll(pp[3]); } });
    await Promise.all(vivi.map(p => fase(p, ['punti', 'buca']))); await uguali(...vivi); await attese(200); await scatta(pp[3], 'x-punti10');
  },
  async 'chi arriva a partita cominciata gioca subito; chi esce non blocca'() {
    const a = await telefono('Ada'), b = await telefono('Bea'), c = await telefono('Ciro'), cod = await crea(a); await entra(b, cod); await a.waitForFunction(() => document.querySelectorAll('#s-lista li').length === 2); await a.waitForSelector('#s-via:not(:disabled)'); await a.click('#s-via'); await fase(b, 'buca'); await buca(await diTurno([a, b]), 'M'); await Promise.all([a, b].map(p => fase(p, 'scrivi'))); await entra(c, cod); await c.waitForSelector('#attesa.attivo'); await attese(300); await scatta(c, '20-arriva'); await c.click('#a-entra'); await c.waitForSelector('#scrivi.attivo');
    for (const p of [a, b, c]) { await scrivi(p, M_); await p.click('#w-stop'); } await fase(a, 'scopri', 4000); await avanti(a); await a.click('#p-avanti'); await fase(c, 'buca'); await c.waitForSelector('#buca.attivo'); assert.equal((await R(c)).ord.length, 3); await uguali(a, b, c);
    const x = await diTurno([a, b, c]); assert.notEqual(x, c); await x.click('#buca .esci'); await x.click('#x-si'); await x.waitForSelector('#casa.attivo'); const resto = [a, b, c].filter(p => p !== x), t = await (async () => { for (let k = 0; k < 150; k++) { const y = await diTurno(resto); if (y) return y; await attese(100); } })(); assert.ok(t, 'il turno passa a un altro'); await buca(t, 'S'); await Promise.all(resto.map(p => fase(p, 'scrivi')));
  },
  async 'chi esce per sbaglio rientra con codice, link o pulsante: stesso posto, punti e parole'() {
    const a = await telefono('Ada'), b = await telefono('Bea'), cod = await corta(a, b), W = { nomi: 'Mia', animali: 'Mucca', cose: 'Mela' }, idb = await mio(b), ida = await mio(a);
    await buca(await diTurno([a, b]), 'M'); await Promise.all([a, b].map(p => fase(p, 'scrivi'))); for (const p of [a, b]) { await scrivi(p, W); await p.click('#w-stop'); } await fase(a, 'scopri', 4000);
    await b.waitForSelector('#scopri.attivo'); await b.click('#scopri .esci'); await attese(200); await scatta(b, '21-esco'); assert.match(await b.textContent('#x-testo'), new RegExp(cod)); await b.click('#x-si'); await b.waitForSelector('#casa.attivo'); await attese(200); await scatta(b, '22-casa'); await senzaScroll(b); await avanti(a); await fase(a, 'punti');
    await b.click('#v-entra'); await b.fill('#e-codice', cod); await b.fill('#e-nome', 'bea'); await b.click('#entra .r'); await b.waitForFunction(() => ['punti', 'buca'].includes(document.querySelector('.schermo.attivo').id)); assert.equal(await mio(b), idb, 'stesso posto'); assert.equal((await R(b)).ord.length, 2); assert.deepEqual((await R(b)).pt[idb], [15]);
    await fase(a, 'buca'); await fase(b, 'buca'); await buca(await diTurno([a, b]), 'S'); await Promise.all([a, b].map(p => fase(p, 'scrivi'))); await scrivi(b, { nomi: 'Sara', animali: 'Serpente' });
    const b2 = await b.context().newPage(); b2.setDefaultTimeout(12000); b2.on('pageerror', e => errori.push(e.stack)); await b2.goto(b.base + '#' + cod); await b2.waitForSelector('#scrivi.attivo'); assert.equal(await mio(b2), idb); assert.equal(await b2.inputValue('input[data-c=animali]'), 'Serpente', 'le parole scritte ci sono ancora');
    await b.waitForSelector('#casa.attivo'); assert.match(await b.textContent('#avviso'), /altra finestra/); await b.close(); await attese(500); assert.equal(await b2.locator('#scrivi.attivo').count(), 1, 'la finestra nuova resta in gioco');
    // chi ospita chiude tutto e riapre il link: nel frattempo la partita va avanti con l'altra
    const ctx = a.context(); await a.close(); await b2.waitForFunction(k => __ncc.G.R.k === k, idb, { timeout: 15000 }); await scrivi(b2, { cose: 'Sedia' }); await b2.click('#w-stop'); await fase(b2, ['scopri', 'conto']); const a2 = await ctx.newPage(); a2.setDefaultTimeout(12000); a2.on('pageerror', e => errori.push(e.stack)); await a2.goto(b.base); await a2.waitForSelector('#riprendi:not([hidden])'); await a2.click('#riprendi'); await fase(a2, ['scopri', 'punti']); assert.equal(await mio(a2), ida); await uguali(a2, b2); assert.equal((await R(a2)).k, idb); await avanti(b2); await fase(a2, 'punti'); assert.equal((await R(a2)).pt[ida].length, 2);
    // escono tutti e due, poi tornano
    for (const p of [a2, b2]) { await p.waitForSelector('#punti.attivo'); await p.click('#punti .esci'); await p.click('#x-si'); await p.waitForSelector('#casa.attivo'); } await attese(600); await a2.click('#riprendi'); await b2.click('#riprendi'); await Promise.all([a2, b2].map(p => fase(p, 'buca'))); await uguali(a2, b2); assert.equal((await R(a2)).ord.length, 2); assert.equal((await R(a2)).pt[idb][0], 15);
  },
  async 'rientro da un altro telefono: tocca il proprio nome, il vecchio si ferma'() {
    const a = await telefono('Ada'), b = await telefono('Bea'), cod = await corta(a, b), W = { nomi: 'Mia', animali: 'Mucca', cose: 'Mela' }, idb = await mio(b), ctx = b.context();
    await buca(await diTurno([a, b]), 'M'); await Promise.all([a, b].map(p => fase(p, 'scrivi'))); for (const p of [a, b]) { await scrivi(p, W); await p.click('#w-stop'); } await fase(a, 'scopri', 4000); await b.close(); await avanti(a); await fase(a, 'punti');
    const c = await telefono('Bea'); await entra(c, cod); await c.waitForSelector('#attesa.attivo'); await attese(300); await scatta(c, '23-controllo'); assert.equal(await c.isDisabled('#a-entra'), true, 'prima controlla se il posto è suo'); await c.waitForSelector('.posto'); await attese(200); await scatta(c, '24-posto'); await senzaScroll(c); assert.match(await c.textContent('.posto'), /Bea15 punti/); await c.click('.posto'); await c.waitForSelector('#attesa:not(.attivo)', { state: 'attached' }); await fase(c, ['buca', 'punti']); assert.equal(await mio(c), idb); await fase(a, 'buca'); await uguali(a, c); assert.equal((await R(a)).ord.length, 2, 'nessun doppione');
    const v = await ctx.newPage(); v.setDefaultTimeout(12000); await v.goto(b.base + '#' + cod); await v.waitForFunction(() => /altro telefono/.test(document.getElementById('avviso').textContent)); assert.equal(await v.locator('#casa.attivo').count(), 1); await attese(600); assert.equal(await mio(c), idb); await buca(await diTurno([a, c]), 'S'); await Promise.all([a, c].map(p => fase(p, 'scrivi'))); for (const p of [a, c]) { await scrivi(p, { nomi: 'Sara', animali: 'Serpente', cose: 'Sedia' }); await p.click('#w-stop'); } await fase(c, 'scopri', 4000); assert.equal((await R(a)).w[idb].join(), 'Sara,Serpente,Sedia');
  },
  async 'foglio quasi finito: si passa a quello nuovo a metà partita'() {
    const a = await telefono('Solo'); await a.goto(a.base); await a.evaluate(() => { const P = __ncc.posti(77), f = P.filter(p => p.l !== 'M').map(p => [p.x | 0, p.y | 0, p.l]); localStorage.setItem('ncc-foglio', JSON.stringify({ seme: 77, buchi: f, let: f.at(-1)[2] })); });
    await crea(a); await a.waitForSelector('#s-via:not(:disabled)'); await a.click('#s-via'); await attese(900); await scatta(a, '12-diciotto'); await senzaScroll(a); await buca(a, 'M'); await fase(a, 'scrivi'); await scrivi(a, M_); await a.click('#w-stop'); await fase(a, 'scopri', 4000); await avanti(a); await a.click('#p-avanti'); await fase(a, 'buca'); await attese(900); assert.equal((await R(a)).buchi.length, 0); assert.match(await a.textContent('#b-uscite'), /Foglio nuovo/); await scatta(a, '13-nuovo');
    await buca(a, 'M'); await fase(a, 'mostra'); const r = await R(a); assert.notEqual(r.let, 'M', 'la M è già uscita in questa partita'); assert.equal(r.lett.length, 2); await attese(2300); await scatta(a, '14-spenta');
  },
  async 'da solo; server che cadono e tornano'() {
    const a = await telefono('Solo', [1, 2, 3]); await crea(a); await a.waitForSelector('#s-via:not(:disabled)'); assert.equal(await a.textContent('#s-via'), 'Provo da solo'); await a.click('#s-via'); await buca(a, 'E'); await fase(a, 'scrivi'); assert.equal(await a.locator('#w-righe input').count(), 6, 'con la E niente colori e niente frutta');
    brk[1].chiudi(); brk[2].chiudi(); await scrivi(a, { nomi: 'Elena', cognomi: 'Esposito', citta: 'Ercolano', animali: 'Elefante', cose: 'Elica', mestieri: 'Elettricista' }); await a.click('#w-stop'); await fase(a, 'scopri', 4000); await avanti(a); await fase(a, 'punti'); assert.deepEqual(Object.values((await R(a)).pt), [[60]]);
  },
};
let male = 0; for (const [i, [n, f]] of Object.entries(PROVE).entries()) { if (solo && +solo !== i + 1) continue; const t = Date.now(); try { await f(); console.log(`OK  ${n} (${((Date.now() - t) / 1000).toFixed(0)} s)`); } catch (e) { male++; console.log(`NO  ${n}\n${e.stack.split('\n').slice(0, 12).join('\n')}`); if (foto && foto !== '-') for (const [k, c] of br.contexts().entries()) await c.pages()[0]?.screenshot({ path: `${foto}/errore-${i + 1}-${k}.png` }).catch(() => {}); } for (const c of br.contexts()) await c.close(); }
if (errori.length) { male++; console.log('ERRORI DI PAGINA\n' + [...new Set(errori)].slice(0, 8).join('\n')); }
await br.close(); process.exit(male ? 1 : 0);
