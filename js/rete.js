// Collegamento tra i telefoni.
// Ogni giocatore pubblica il PROPRIO stato completo; gli altri lo leggono. Nessun messaggio è "di differenza",
// quindi se uno si perde basta quello dopo, e chi rientra dopo aver bloccato lo schermo recupera tutto da solo.
// Tre server MQTT pubblici insieme: basta che ne risponda uno. Il contenuto è cifrato con il codice stanza.

const SERVER = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
const PREFISSO = 'nomi-cose-citta-v1';

// ───────────────────────── MQTT ─────────────────────────

const enc = new TextEncoder(), dec = new TextDecoder();
const impronta = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esa = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');

/** cb: stato(id, dati, dalVivo) · doppio(dati, dalVivo) · visto(id, orologio) · lampo(dati) · linea(collegati, totale) */
export async function apriRete(codice, id, cb) {
  const radice = `${PREFISSO}/${esa((await impronta(`stanza/${codice}`)).slice(0, 12))}`;
  const chiave = await crypto.subtle.importKey('raw', await impronta(`chiave/${codice}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const cifra = async o => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, enc.encode(JSON.stringify(o))));
    const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out;
  };
  const decifra = async u => {
    try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, chiave, u.slice(12)))); }
    catch { return null; } // messaggio di altri o rovinato: si ignora
  };

  let ultimo = null, chiusa = false;
  const viste = new Map(); // id → revisione più alta ricevuta
  const locale = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server');
  const fili = (locale ? locale.split(',') : SERVER).map(url => new Filo(url, `${radice}/#`, {
    aperto: async f => { linea(); if (ultimo) f.invia(`${radice}/s/${id}`, await cifra(ultimo), true); batti(); },
    chiuso: () => linea(),
    arriva: async (tema, corpo, tenuto) => {
      if (chiusa || !corpo.length) return;
      const o = await decifra(corpo);
      if (!o || typeof o !== 'object') return;
      const [, , tipo, chi] = tema.split('/');
      if (tipo === 's') {
        if (o.p !== chi) return;
        if (chi === id) return cb.doppio(o, !tenuto); // è il mio stesso posto: eco, oppure un'altra finestra o un altro telefono
        if (!tenuto) cb.visto(chi, o.o);
        if ((viste.get(chi) ?? -1) >= o.r) return; // stesso messaggio arrivato da un altro server
        viste.set(chi, o.r);
        cb.stato(chi, o, !tenuto);
      } else if (tipo === 'm') {
        if (!tenuto && o.p !== id) cb.lampo(o); // posizione della matita: se si perde pazienza
      } else if (tipo === 'h') {
        if (o.chiedi === id && ultimo) return manda(`${radice}/s/${id}`, ultimo, true);
        if (!o.p || o.p === id) return;
        cb.visto(o.p, o.o);
        if (o.r > (viste.get(o.p) ?? -1)) manda(`${radice}/h`, { chiedi: o.p }, false); // mi manca qualcosa: richiedilo
      }
    },
  }));
  const linea = () => { if (!chiusa) cb.linea(fili.filter(f => f.pronto).length, fili.length); };
  const manda = async (tema, o, tieni) => { const c = o ? await cifra(o) : new Uint8Array(); fili.forEach(f => f.invia(tema, c, tieni)); };
  const batti = () => { if (ultimo && !chiusa) manda(`${radice}/h`, { p: id, r: ultimo.r, o: Date.now() }, false); };
  const orologio = setInterval(batti, 4000);
  const sveglia = () => { if (document.visibilityState === 'visible') { fili.forEach(f => f.controlla()); batti(); } };
  document.addEventListener('visibilitychange', sveglia);
  addEventListener('online', sveglia);

  return {
    pubblica(s) { ultimo = s; return manda(`${radice}/s/${id}`, s, true); },
    lampo(o) { return manda(`${radice}/m`, { ...o, p: id }, false); },
    /** pulisci: id di cui cancellare la copia rimasta sui server */
    async chiudi(pulisci = []) {
      if (chiusa) return;
      for (const p of pulisci) await manda(`${radice}/s/${p}`, null, true);
      chiusa = true;
      clearInterval(orologio);
      document.removeEventListener('visibilitychange', sveglia);
      removeEventListener('online', sveglia);
      setTimeout(() => fili.forEach(f => f.chiudi()), 400);
    },
  };
}

/** Client MQTT 3.1.1 ridotto all'osso: collegati, ascolta un tema, pubblica (QoS 0). */
export class Filo {
  constructor(url, tema, cb) { Object.assign(this, { url, tema, cb, pronto: false, attesa: 1000, finito: false }); this.apri(); }

  apri() {
    clearTimeout(this.riprova);
    let ws;
    try { ws = new WebSocket(this.url, ['mqtt']); } catch { return this.caduto(); }
    this.ws = ws; this.resto = new Uint8Array();
    ws.binaryType = 'arraybuffer';
    this.limite = setTimeout(() => ws.close(), 9000);
    ws.onopen = () => {
      const nome = 'nc' + esa(crypto.getRandomValues(new Uint8Array(9)));
      ws.send(pacchetto(0x10, [...testo('MQTT'), 4, 2, 0, 40, ...testo(nome)]));
    };
    ws.onmessage = e => { if (ws === this.ws) this.leggi(new Uint8Array(e.data)); };
    ws.onclose = () => { if (ws === this.ws) this.caduto(); };
    ws.onerror = () => {};
  }

  caduto() {
    clearTimeout(this.limite); clearInterval(this.ping); clearTimeout(this.silenzio);
    const era = this.pronto; this.pronto = false; this.ws = null;
    if (era) this.cb.chiuso();
    if (this.finito) return;
    this.riprova = setTimeout(() => this.apri(), this.attesa * (0.8 + Math.random() * 0.4));
    this.attesa = Math.min(this.attesa * 2, 12000);
  }

  leggi(u) {
    let b = this.resto.length ? unisci(this.resto, u) : u;
    for (;;) {
      if (b.length < 2) break;
      let n = 0, k = 0, i = 1, fine = false;
      while (i < b.length && i < 5) { const x = b[i++]; n += (x & 127) << (7 * k++); if (!(x & 128)) { fine = true; break; } }
      if (!fine || b.length < i + n) break;
      this.pacchetto(b[0], b.subarray(i, i + n));
      b = b.subarray(i + n);
    }
    this.resto = b.slice();
  }

  pacchetto(testa, p) {
    clearTimeout(this.silenzio);
    const tipo = testa >> 4;
    if (tipo === 2) {
      if (p[1] !== 0) return this.ws.close();
      this.ws.send(pacchetto(0x82, [0, 1, ...testo(this.tema), 0]));
    } else if (tipo === 9) {
      clearTimeout(this.limite);
      this.pronto = true; this.attesa = 1000;
      this.ping = setInterval(() => this.controlla(), 25000);
      this.cb.aperto(this);
    } else if (tipo === 3) {
      const n = p[0] << 8 | p[1], q = testa >> 1 & 3, i = 2 + n + (q ? 2 : 0);
      this.cb.arriva(dec.decode(p.subarray(2, 2 + n)), p.slice(i), !!(testa & 1));
    }
  }

  invia(tema, corpo, tieni) {
    if (!this.pronto || this.ws?.readyState !== 1) return;
    this.ws.send(unisci(pacchetto(0x30 | (tieni ? 1 : 0), testo(tema), corpo.length), corpo));
  }

  /** Il filo è vivo? Se non risponde in 5 secondi lo riapre (capita dopo il blocco schermo). */
  controlla() {
    if (this.finito) return;
    if (!this.ws) { this.attesa = 1000; return this.apri(); }
    if (!this.pronto || this.ws.readyState !== 1) return;
    this.ws.send(new Uint8Array([0xC0, 0]));
    clearTimeout(this.silenzio);
    this.silenzio = setTimeout(() => { const w = this.ws; this.attesa = 1000; this.caduto(); w?.close(); }, 5000);
  }

  chiudi() { this.finito = true; clearTimeout(this.riprova); const w = this.ws; this.caduto(); w?.close(); }
}

const testo = s => { const u = enc.encode(s); return [u.length >> 8, u.length & 255, ...u]; };
const unisci = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
function pacchetto(testa, corpo, extra = 0) {
  let n = corpo.length + extra; const l = [];
  do { let x = n % 128; n = n / 128 | 0; if (n) x |= 128; l.push(x); } while (n);
  return new Uint8Array([testa, ...l, ...corpo]);
}
