# Nomi, cose, città

Il gioco di sempre, da 2 a 10 giocatori, ognuno dal proprio telefono anche a distanza. Si apre un link, niente da installare.

**Gioca:** https://therightclickbooks-source.github.io/nomi-cose-citta/

## Come si gioca

1. Uno crea la partita e manda il link su WhatsApp. Ognuno sceglie nome, colore e simbolo.
2. A turno si buca con la matita il foglio girato: la lettera colpita è quella del giro. I buchi restano: nessuna lettera torna prima che siano uscite tutte e 19, nemmeno nelle partite dopo. Poi si riparte con un foglio nuovo.
3. Si riempiono le caselle: nomi, cognomi, città, animali, cose, indumenti e accessori (tutto ciò che si indossa), mestieri, colori, frutta e verdura.
4. Chi finisce preme STOP e gli altri hanno 20 secondi. Se nessuno finisce, il conto parte dopo 3 minuti.
5. Le parole si scoprono una persona alla volta, una categoria alla volta.

| Parola | Punti |
|---|---|
| Valida, scritta solo da te | 10 |
| Valida, scritta anche da altri | 5 |
| Vuota, inventata o fuori categoria | 0 |

Singolare e plurale, maschile e femminile dello stesso animale o mestiere contano come la stessa parola.

Il foglio ha 19 lettere: mancano H, Q e quelle straniere. Con D, E, U, Z non si gioca «Colori», con E e G non si gioca «Frutta e verdura», con E, N, U non si gioca «Indumenti e accessori»: le parole facili sono troppo poche.

Chi crea la partita può cambiare il numero di lettere (3, 5, 10), i secondi dopo lo STOP (10, 20, 30) e spegnere delle categorie per i più piccoli.

## Uscire e rientrare

Chi esce per sbaglio riapre il link, tocca «Rientra nella partita» o rimette codice e nome: ritrova posto, punti e parole già scritte. Da un altro telefono si entra con il codice e si tocca il proprio nome. Chi non c'era può entrare a partita cominciata, partendo da zero.

## Controllo delle parole

Ogni parola viene cercata nell'elenco della sua categoria (cartella `parole/`), direttamente sul telefono. Se non c'è vale zero e il gioco dice perché. Nessun elenco è completo, quindi l'ultima parola è dei giocatori: toccando i punti di un altro si possono portare a 10, 5 o 0, sia per le parole respinte sia per quelle accettate. Il cambio vale quando è d'accordo almeno metà degli altri. Si può fare mentre si scoprono le parole (il tempo si ferma) oppure dopo, dalla pagella, con «Rivedi le parole».

Per aggiungere parole di animali, cose, indumenti, mestieri, colori, frutta o nomi si scrive nei file di `strumenti/a-mano/` e si rilancia `strumenti/costruisci_elenchi.py` con le fonti qui sotto.

## Com'è fatto

Pagine statiche, senza server proprio. I telefoni si parlano attraverso tre server MQTT pubblici (EMQX, HiveMQ, Mosquitto) con messaggi cifrati usando il codice della stanza. Il telefono di chi crea la partita fa da arbitro; se si scollega, subentra un altro giocatore.

Prove: `cd test && npm install && sh prove.sh` (serve Playwright con Chromium).

## Fonti e licenze

- [Wikidata](https://www.wikidata.org) (CC0): nomi, cognomi, città, animali, mestieri
- [ISTAT](https://www.istat.it) (CC BY), anche tramite [comuni-json](https://github.com/matteocontrini/comuni-json): comuni italiani
- [paroleitaliane](https://github.com/napolux/paroleitaliane) (MIT): dizionario, nomi e cognomi
- [MultiWordNet](https://multiwordnet.fbk.eu) (CC BY 3.0), ItalWordNet (ODC-BY) e [WordNet](https://wordnet.princeton.edu) (Princeton University): significato delle parole

Gli elenchi sono stati uniti, filtrati e ridotti alle sole lettere a-z.

Caratteri: Playwrite IT Moderna, Grandstander e Lexend (SIL Open Font License). QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) di Kazuhiko Arase (MIT).

## Pubblicare una versione nuova

Aumentare il numero `?v=` in tutte le righe di `index.html`. Le pagine aperte lo controllano e si rinnovano da sole, solo nella schermata iniziale o in stanza, mai mentre si gioca. Se si aggiunge una categoria va aumentato anche `CV` in `js/partita.js` e segnata in `NATE`: così la ricevono anche le stanze già aperte. L'indirizzo con `?nuova` in fondo dimentica la stanza di prima e ne apre una da zero.
