#!/usr/bin/env python3
"""Costruisce gli elenchi del controllo parole (cartella parole/).

Uso: python3 costruisci_elenchi.py CARTELLA_FONTI
Le fonti si scaricano a parte (vedi README): Wikidata (CC0), comuni ISTAT (CC BY), paroleitaliane (MIT),
MultiWordNet (CC BY 3.0), ItalWordNet (ODC-BY), WordNet. Gli elenchi in a-mano/ sono scritti per questo gioco.
Ogni file: una voce per riga, già ridotta alle sole lettere a-z ("L'Aquila" -> laquila), in ordine alfabetico.
"""
import csv, glob, json, re, sys, unicodedata
from collections import defaultdict
from pathlib import Path

QUI = Path(__file__).parent; F = Path(sys.argv[1]); USCITA = QUI.parent / 'parole'; USCITA.mkdir(exist_ok=True)

def chiave(s):
    s = s.lower().replace('ø', 'o').replace('ł', 'l').replace('ß', 'ss').replace('æ', 'ae').replace('đ', 'd').replace('ı', 'i')
    return re.sub('[^a-z]', '', ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)))
LATINO = re.compile(r"^[A-Za-zÀ-ɏ' .’\-]+$")
def righe(f): return [x.strip() for x in open(F / f, encoding='utf8') if x.strip()]
def wd(f):
    out = []
    for r in csv.reader(open(F / f, encoding='utf8', errors='replace')):
        if r and LATINO.match(r[0]) and 'jetty' not in r[0] and 'java' not in r[0].lower() and len(r[0]) < 40: out.append(r[0])
    return out[1:]
def mano(f): return [x.strip() for x in re.split(r'[,\n]', open(QUI / 'a-mano' / f, encoding='utf8').read()) if x.strip()]
def chiavi(l, minimo=2): return {k for k in map(chiave, l) if minimo <= len(k) <= 30}

# ── WordNet: significato delle parole italiane ──
padri = defaultdict(set); nomi_sin = {}
for riga in open(F / 'wn/wordnet/data.noun', encoding='latin1'):
    if riga.startswith(' '): continue
    p = riga.split(' '); sid = p[0]; n = int(p[3], 16); nomi_sin[sid] = [p[4 + 2 * i] for i in range(n)]
    k = 4 + 2 * n; q = int(p[k])
    for i in range(q):
        if p[k + 1 + 4 * i] in ('@', '@i'): padri[sid].add(p[k + 2 + 4 * i])
def sin(nome, contiene):  # synset che ha `nome` come prima parola e un padre che contiene `contiene`
    for s, l in nomi_sin.items():
        if l[0] == nome and any(contiene in nomi_sin[q] for q in padri[s]): return s
    raise KeyError(nome)
def sotto(*radici):
    figli = defaultdict(set)
    for s, pp in padri.items():
        for q in pp: figli[q].add(s)
    out, coda = set(), list(radici)
    while coda:
        s = coda.pop()
        if s in out: continue
        out.add(s); coda += figli[s]
    return out
ita = defaultdict(set)
for f in ('wn/omw-1.4/ita/wn-data-ita.tab', 'wn/omw-1.4/iwn/wn-data-ita.tab'):
    for riga in open(F / f, encoding='utf8'):
        p = riga.rstrip('\n').split('\t')
        if len(p) >= 3 and p[0].endswith('-n') and p[1] == 'ita:lemma': ita[p[0][:8]].add(p[2].replace('_', ' '))
def parole(*sinsiemi): return [w for g in sinsiemi for s in g for w in ita.get(s, ()) if LATINO.match(w)]

S = {
    'animale': sotto(sin('animal', 'organism')), 'persona': sotto(sin('person', 'organism')),
    'manufatto': sotto(sin('artifact', 'whole')), 'naturale': sotto(sin('natural_object', 'whole')),
    'pianta': sotto(sin('plant', 'organism')), 'cibo': sotto(sin('food', 'substance')) | sotto(sin('food', 'solid')),
    'terra': sotto(sin('geological_formation', 'object')), 'corpo': sotto(sin('body_part', 'part')),
    'frutto': sotto(sin('edible_fruit', 'produce')), 'verdura': sotto(sin('vegetable', 'produce')),
    'indossabile': sotto(sin('clothing', 'covering'), sin('footwear', 'covering'), sin('jewelry', 'adornment'), sin('spectacles', 'optical_instrument'), sin('watch', 'timepiece'), sin('adornment', 'decoration'), sin('body_armor', 'armor')),
    'lavoro': sotto(sin('worker', 'person'), sin('professional', 'adult'), sin('entertainer', 'person'), sin('creator', 'person'), sin('scientist', 'person'), sin('athlete', 'contestant')),
}
print({k: len(v) for k, v in S.items()})

comuni_60k = chiavi(righe('60000_parole_italiane.txt')); volgari = chiavi(righe('lista_badwords.txt'))
E = {}

# ── nomi: una parola comune (palla, vaso, bene) passa solo se è un nome per entrambe le fonti e non è in non-nomi.txt ──
wn = chiavi(wd('w_nomi.csv') + wd('wd_nomi_it.csv')); mit = chiavi(righe('9000_nomi_propri.txt'))
E['nomi'] = {k for k in mit | wn if k not in comuni_60k or (k in mit and k in wn)} - chiavi(mano('non-nomi.txt')) | chiavi(mano('nomi.txt'))
# ── cognomi ──
E['cognomi'] = chiavi(righe('lista_38000_cognomi.txt') + righe('lista_cognomi.txt') + wd('wd_cognomi_it.csv') + wd('w_cogn.csv') + wd('w_calc.csv')) | {'maradona', 'nastri', 'ronaldo', 'vastola'}
# ── città: tutti i comuni italiani, le città del mondo sopra i 100.000 abitanti o molto note, qualche frazione famosa ──
citta = [c['nome'] for c in json.load(open(F / '../comuni.json', encoding='utf8'))]
for r in csv.reader(open(F / '../istat.csv', encoding='latin1'), delimiter=';'):
    if len(r) > 7: citta += [r[6]] + r[5].split('/') + r[7].split('/')
citta += [x for x in wd('wd_citta.csv') + wd('wd_capitali.csv') + wd('w_citta_note.csv')]
citta += 'Ostia, Mestre, Marghera, Torre Annunziata Sud, Montecarlo, Monaco, Zurigo, Ibiza, Honolulu, Las Vegas, New York, Washington, Gerusalemme, Betlemme, Ginevra, Dubai, Doha, Urbino, Versailles, Zanzibar, Hollywood, Yalta, Zermatt, Quarto, Uppsala, Helsinki, Edimburgo, Oxford, Cambridge, Bruges, Bruxelles, Salisburgo, Innsbruck, Nizza, Cannes, Avignone, Lourdes, Napoli, Mykonos, Santorini, Mondello, Taormina, Cortina, Courmayeur, Madonna di Campiglio, Milano Marittima, Santa Maria Capua Vetere'.split(', ')
cc = set()
for c in citta:
    cc.add(chiave(c)); m = re.match(r"(?:L'|La |Il |Lo |Le |I |Gli |Los |Las |El )\s*(.+)", c, re.I)
    if m: cc.add(chiave(m[1]))  # L'Aquila vale anche con la A
E['citta'] = {k for k in cc if 2 <= len(k) <= 30}
# ── animali ──
taxa = []
for f in glob.glob(str(F / 'w_an_*.csv')):
    for w in wd(Path(f).name): taxa += [w] + [p for p in w.split(' ')[:1] if chiave(p) not in comuni_60k]
E['animali'] = chiavi(mano('animali.txt') + parole(S['animale']) + taxa, 3)
# ── mestieri ──
E['mestieri'] = chiavi(mano('mestieri.txt') + wd('wd_mestieri.csv') + wd('w_mest_f.csv') + parole(S['lavoro']), 2)
# ── colori ──
base = chiavi(mano('colori.txt'))  # da Wikidata solo le sfumature di un colore che conosciamo ("verde bottiglia")
E['colori'] = base | {k for w in wd('wd_colori.csv') if ' ' in w and chiave(w.split(' ')[0]) in base and 'TPRL' not in w for k in [chiave(w)]}
# ── frutta e verdura ──
E['frutta'] = chiavi(mano('frutta.txt') + parole(S['frutto'], S['verdura']), 3)
# ── indumenti e accessori: tutto quello che si può indossare ──
non_si_indossa = 'accessorio accessori acconciatura addobbo addobbi attacco balza banda bardatura bordino bucato busta cambio chicco clip cocuzzolo cordellina cordoncino cordone corredo cupola diamante ensemble falbala falpala filetto filo frangiatura frappa gala gallone gemma gingillo gioia guarnitura guarnizione innesto insieme lista mosca neo ninnolo oreficeria pianeta pietrapreziosa pipistrello pitturediguerra piuma presa presadicorrente riduttore riga robadastirare rosetta slotdiespansione telacerata tesseradeldomino treccina vestire vezzo volant corredodasposa spighetta posticcio domino'.split()
E['indumenti'] = (chiavi(parole(S['indossabile']), 2) - set(non_si_indossa)) | chiavi(mano('indumenti.txt'))
# ── cose: tutto quello che si può toccare, tranne animali e persone ──
cose = chiavi(parole(S['manufatto'], S['naturale'], S['cibo'], S['terra'], S['pianta'], S['corpo']), 2)
vivi = chiavi(parole(S['animale'], S['persona']) + mano('animali.txt') + mano('mestieri.txt'))
sole_cose = chiavi(mano('cose.txt'))
E['cose'] = sole_cose | {k for k in cose if k not in vivi or k in sole_cose} | chiavi(mano('frutta.txt') + mano('indumenti.txt'))
E['cose'] -= volgari - sole_cose - chiavi(mano('indumenti.txt'))

scarta = {'animali': 'animale bestia essere maschio femmina coppia corpo uomo donna bambino vittima preda specie re regina papa'.split(),
          'mestieri': {k for k in E['mestieri'] if re.search('(mento|zione|aggio)$', k)} | set('dio santo manichino bagnante padre madre amico ladro mostro'.split())}
for c, l in scarta.items(): E[c] -= set(l) if c != 'animali' else set(l) - {'bestia'}
# dizionario generale: serve solo a dire se una parola bocciata esiste o è inventata
E['dizionario'] = {k for k in chiavi(righe('280000_parole_italiane.txt')) if len(k) > 2}
E['volgari'] = volgari
for n, s in E.items():
    (USCITA / f'{n}.txt').write_text('\n'.join(sorted(s)) + '\n', encoding='ascii')
    print(f'{n:11} {len(s):7}')
