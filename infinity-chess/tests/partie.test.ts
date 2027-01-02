import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Einstellung, Partie, Stellung, Zug } from '../src/state/typen.ts';
import { antworte, auftraege, browser, scheitere, vor } from './hilfen/spieltisch.ts';

const engine = await import('../src/engine/index.js');
const { partieLager, setzePartie, setzeVorlieben, vorliebenLager } =
  await import('../src/state/partie.ts');
const { tischLager } = await import('../src/state/tisch.ts');
const { raetselLager } = await import('../src/state/raetsel.ts');
const { routeLager } = await import('../src/state/route.ts');
const { bejahe, dialogLager, istOffen } = await import('../src/state/dialog.ts');
const { statistik } = await import('../src/stand/statistik.ts');
const { archiv } = await import('../src/stand/archiv.ts');
const { brichAb, weiter, ziehe } = await import('../src/features/partie/ablauf.ts');
const { deckeAuf, nimmZurueck, setzeRest, tippePartie, waehleHand, zurWende } =
  await import('../src/features/partie/tippen.ts');
const { holeRat, naechsterTipp, schliesseBlase } = await import('../src/features/partie/coach.ts');
const { frageAufgeben, frageRemis } = await import('../src/features/partie/beenden.ts');
const { nachRueckfrage } = await import('../src/features/partie/rueckfrage.ts');
const { neuesSpiel } = await import('../src/features/partie/neu.ts');
const { partieAnsicht } = await import('../src/features/partie/ansicht.ts');

const O: Einstellung = {
  sp: 1,
  art: 'klassisch',
  n: 5,
  elo: 800,
  gewertet: false,
  start: 0,
  zeit: 0,
  hilfe: false,
};
// Felder auf 5 × 5 von oben links, positiv Hell
const stelle = (figuren: Record<number, number>, turn: 0 | 1 = 0): Stellung => ({
  ...engine.stellung(
    engine.feld(5),
    Array.from({ length: 25 }, (_, i) => figuren[i] ?? 0),
  ),
  turn,
});
const MITTE = { 20: 4, 21: 3, 22: 1, 2: -4, 3: -3, 9: -1 };

const partie = (): Partie => partieLager.lies().partie;
const tisch = () => tischLager.lies();
const zug = (g: Stellung, p = (_: Zug) => true): Zug => {
  const m = engine.zuege(g).find(p);
  assert.ok(m);
  return m;
};
const ruhig = (m: Zug) => !partie().g.b[m.to];
const stelleHin = (g: Stellung, o: Partial<Einstellung> = {}, mehr: Partial<Partie> = {}) =>
  setzePartie({
    g,
    o: { ...O, ...o },
    hist: [],
    letzt: null,
    weg: [[], []],
    da: true,
    ...mehr,
  });

beforeEach(async () => {
  brichAb();
  await vor(1000);
  auftraege.length = 0;
  for (const l of [partieLager, tischLager, vorliebenLager, raetselLager, dialogLager])
    l.zuruecksetzen();
  routeLager.setze({ route: 'partie' });
});

test('Nach dem eigenen Zug antwortet der Bot, aber nie schneller als in 550 ms', async () => {
  stelleHin(stelle(MITTE));
  const m = zug(partie().g, ruhig);
  ziehe(m);
  assert.equal(partie().g.turn, 1);
  assert.equal(partie().hist.length, 1);
  assert.equal(tisch().bewegung?.to, m.to);
  assert.ok(tisch().botDenkt);
  weiter(); // doppelt angestoßen sucht er trotzdem nur einmal
  assert.deepEqual(
    auftraege.map((a) => a.fn),
    ['bot'],
  );
  await antworte('bot', zug(partie().g, ruhig));
  await vor(500);
  assert.equal(partie().g.turn, 1);
  await vor(50);
  assert.equal(partie().g.turn, 0);
  assert.equal(partie().hist.length, 2);
  assert.equal(tisch().botDenkt, false);
  const gespeichert = JSON.parse(browser.speicher.get('infinity-schach-2') ?? '');
  assert.equal(gespeichert.hist.length, 2);
  assert.equal(gespeichert.warn, true);
});

test('Geschlagenes, Meldung und Verlauf stehen in der neuen Partie, die alte bleibt unberührt', () => {
  stelleHin(stelle({ 20: 4, 21: 1, 15: -3, 2: -4, 3: -1 }), {}, { aus: 'alt' });
  const alt = partie();
  ziehe(zug(alt.g, (m) => m.from === 20 && m.to === 15));
  assert.deepEqual(partie().weg, [[], [3]]);
  assert.equal(partie().aus, '');
  assert.equal(partie().hist[0].g, alt.g);
  assert.equal(alt.g.b[15], -3);
  assert.deepEqual(partie().letzt, { from: 20, to: 15, t: 4 });
});

test('Zurücknehmen während der Bot sucht: Seine Antwort verfällt', async () => {
  stelleHin(stelle(MITTE));
  const anfang = partie().g;
  ziehe(zug(anfang, ruhig));
  const antwort = zug(partie().g, ruhig);
  nimmZurueck();
  assert.equal(partie().g, anfang);
  assert.ok(partie().zurueck);
  await antworte('bot', antwort);
  await vor(1000);
  assert.equal(partie().g, anfang);
  assert.equal(partie().hist.length, 0);
  // Und der nächste Zug wird ganz normal beantwortet
  ziehe(zug(anfang, ruhig));
  await antworte('bot', zug(partie().g, ruhig));
  await vor(600);
  assert.equal(partie().hist.length, 2);
});

test('B1: Zieht der Bot bei offenem Rätsel, bleibt dessen Auswahl', async () => {
  stelleHin(stelle(MITTE));
  ziehe(zug(partie().g, ruhig));
  const antwort = zug(partie().g, ruhig);
  routeLager.setze({ route: 'aufgabe' });
  raetselLager.setze({ wahl: { auswahl: 7, blick: null } });
  await antworte('bot', antwort);
  await vor(600);
  assert.equal(partie().hist.length, 2, 'im Hintergrund gezogen');
  assert.deepEqual(raetselLager.lies().wahl, { auswahl: 7, blick: null });
  assert.equal(raetselLager.lies().bewegung, null);
  assert.equal(tisch().spruch, null);
});

test('B3: Fällt die Suche zweimal aus, zieht der Bot zufällig und nichts hängt', async () => {
  stelleHin(stelle(MITTE));
  ziehe(zug(partie().g, ruhig));
  const echt = globalThis.structuredClone;
  globalThis.structuredClone = () => {
    throw new Error('auch die Seite kann nicht rechnen');
  };
  try {
    await scheitere('bot');
    await vor(700);
  } finally {
    globalThis.structuredClone = echt;
  }
  assert.equal(partie().hist.length, 2);
  assert.equal(partie().g.turn, 0);
  assert.equal(tisch().botDenkt, false);
});

test('B3: Ohne Antwort hört der Coach auf zu suchen', async () => {
  stelleHin(stelle(MITTE), { hilfe: true });
  const echt = globalThis.structuredClone;
  globalThis.structuredClone = () => {
    throw new Error('kaputt');
  };
  try {
    void holeRat();
    assert.ok(tisch().ratSucht);
    await scheitere('rate');
    await vor(200);
  } finally {
    globalThis.structuredClone = echt;
  }
  assert.equal(tisch().ratSucht, false);
  assert.equal(tisch().rat, null);
});

test('Der Rat kommt in Stufen, verfällt mit dem eigenen Zug und vorgesagte Züge bleiben ohne Kommentar', async () => {
  stelleHin(stelle(MITTE), { hilfe: true });
  const m = zug(partie().g, ruhig);
  naechsterTipp();
  await antworte('rate', { m: { ...m, w: 0 }, statt: null });
  assert.equal(tisch().rat?.stufe, 1);
  assert.equal(tisch().auswahl, m.from);
  schliesseBlase();
  assert.ok(tisch().rat?.zu);
  naechsterTipp(); // öffnet dieselbe Stufe wieder
  assert.deepEqual([tisch().rat?.stufe, tisch().rat?.zu], [1, false]);
  naechsterTipp();
  assert.equal(tisch().rat?.stufe, 2);
  naechsterTipp(); // mehr gibt es ohne Vergleich nicht
  assert.equal(tisch().rat?.stufe, 2);
  tippePartie(m.to);
  assert.equal(tisch().rat, null);
  assert.deepEqual(
    auftraege.map((a) => a.fn),
    ['bot'],
  );
});

test('Der Kommentar wird vor dem Botzug beauftragt und verfällt beim Zurücknehmen', async () => {
  stelleHin(stelle(MITTE), { hilfe: true });
  const g = partie().g;
  const m = zug(g, ruhig);
  const verloren = { w: -engine.WIN, ges: -engine.WIN, bester: false, best: m, antwort: null };
  ziehe(m);
  assert.deepEqual(
    auftraege.map((a) => a.fn),
    ['beurteile', 'bot'],
  );
  await antworte('beurteile', verloren);
  assert.ok(tisch().kommentar);
  assert.ok(partie().verloren);
  const { kommentar } = tisch();
  await antworte('bot', zug(partie().g, ruhig));
  await vor(600);
  assert.equal(tisch().kommentar, kommentar, 'überdauert die Antwort des Bots');

  nimmZurueck();
  auftraege.length = 0;
  ziehe(m);
  nimmZurueck();
  await antworte('beurteile', verloren);
  assert.equal(tisch().kommentar, null);
  assert.equal(partie().verloren, false);
});

test('Zum Fehler: zurück vor den letzten Zug, vor dem noch alles offen war', async () => {
  const g = stelle(MITTE);
  stelleHin(g, { hilfe: true });
  ziehe(zug(g, ruhig));
  await antworte('bot', zug(partie().g, ruhig));
  await vor(600);
  auftraege.length = 0;
  const wende = zurWende();
  assert.ok(tisch().wendeSucht);
  await antworte('beste', { liste: [{ w: 0 }], ges: null, d: 1 });
  await wende;
  assert.equal(partie().g, g);
  assert.equal(partie().hist.length, 0);
  assert.ok(tisch().kommentar);
  assert.equal(tisch().wendeSucht, false);
});

test('Mit Coach wird beim Aufstellen erst gezeigt, der zweite Tipp setzt', () => {
  stelleHin(engine.neu({ n: 5, start: 1 }), { hilfe: true });
  waehleHand(2);
  tippePartie(12);
  assert.equal(tisch().probe, 12);
  assert.equal(partie().hist.length, 0);
  waehleHand(1); // auf diesem Feld genauso erlaubt, die Vorschau bleibt
  assert.equal(tisch().probe, 12);
  const a = partieAnsicht(partie(), tisch(), vorliebenLager.lies().v, false);
  assert.equal(a.g.b[12], 1);
  assert.equal(partie().g.b[12], 0);
  tippePartie(12);
  assert.equal(partie().g.b[12], 1);
  assert.equal(tisch().probe, null);
});

test('Ist die gewählte Figurenart ausgegangen, rückt die nächste nach', () => {
  stelleHin(engine.neu({ n: 5, start: 1 }), { sp: 2 });
  setzeRest();
  assert.equal(engine.setzen(partie().g), false);
  assert.equal(partie().letzt, null);
  stelleHin(
    {
      ...engine.neu({ n: 5, start: 1 }),
      hand: [
        [0, 2, 1, 1, 0, 0],
        [0, 2, 1, 1, 1, 0],
      ],
    },
    { sp: 2 },
  );
  tischLager.setze({ hand: 4 });
  const zuege = partieAnsicht(partie(), tisch(), {}, false);
  assert.equal(zuege.seiten[0].hand, 3);
});

test('Blind zu zweit: übergeben, aufstellen, aufdecken', async () => {
  stelleHin(engine.neu({ n: 5, modus: 'blind', start: 0 }), { sp: 2, art: 'blind' });
  setzeRest();
  assert.equal(partie().decke, 'gib');
  assert.equal(partie().g.turn, 1);
  const hell = partieAnsicht(partie(), tisch(), {}, false);
  assert.equal(hell.marken.versteckt, 0);
  tippePartie(2); // unter der Decke geht nichts
  const figuren = partie().hist.length;
  assert.equal(partie().decke, 'gib');
  deckeAuf();
  setzeRest();
  assert.ok(partie().hist.length > figuren);
  assert.equal(partie().decke, 'auf');
  deckeAuf();
  assert.equal(partie().decke, null);
  assert.equal(engine.setzen(partie().g), false);
});

test('Einzeln gesetzt erscheint die Decke ebenfalls, ohne letzten Zug zu verraten', () => {
  stelleHin(engine.neu({ n: 5, modus: 'blind', start: 0 }), { sp: 2, art: 'blind' });
  while (!partie().decke) ziehe(zug(partie().g));
  assert.equal(partie().decke, 'gib');
  assert.equal(partie().letzt, null);
});

test('Gegen den Bot stellt dieser im Blind-Modus alles auf einmal auf, auch ohne Rechner', async () => {
  stelleHin(engine.neu({ n: 5, modus: 'blind', start: 0 }), { art: 'blind' });
  setzeRest();
  assert.equal(auftraege[0].fn, 'verdeckt');
  const echt = globalThis.structuredClone;
  globalThis.structuredClone = () => {
    throw new Error('kaputt');
  };
  try {
    await scheitere('verdeckt');
    await vor(700);
  } finally {
    globalThis.structuredClone = echt;
  }
  assert.equal(engine.setzen(partie().g), false);
  assert.equal(partie().hist.length, engine.zahl(partie().g, 0) + engine.zahl(partie().g, 1));
});

// Hell schlägt auf 5 die vorletzte Figur
const MATT = { 10: 4, 20: 1, 5: -1, 4: -2 };
const sieg = () => ziehe(zug(partie().g, (m) => m.from === 10 && m.to === 5));

test('Eine gewonnene Partie zählt genau einmal, auch nach Rückgängig', () => {
  statistik.lade();
  stelleHin(stelle(MATT));
  const siege = () => statistik.lies().elo?.s ?? 0;
  const vorher = siege();
  const eintraege = archiv.lies().length;
  sieg();
  assert.equal(engine.ende(partie().g)?.sieger, 0);
  assert.ok(partie().gezaehlt && partie().pid && partie().kronen && partie().erfolge);
  assert.ok(tisch().konfetti.length > 0);
  assert.equal(siege(), vorher + 1);
  const { pid } = partie();
  nimmZurueck();
  assert.deepEqual([partie().gezaehlt, partie().pid, partie().kronen], [true, pid, null]);
  assert.equal(tisch().konfetti.length, 0);
  sieg();
  assert.equal(siege(), vorher + 1);
  assert.equal(partie().kronen, null);
  assert.equal(partie().pid, pid);
  assert.equal(archiv.lies().length, eintraege + 1);
});

test('Aufgeben beendet die Partie, zurückgenommen wird nur die Aufgabe', () => {
  stelleHin(stelle(MITTE), { sp: 2 });
  ziehe(zug(partie().g, ruhig));
  ziehe(zug(partie().g, ruhig));
  const { g, hist } = partie();
  frageAufgeben();
  assert.ok(istOffen('frage'));
  bejahe();
  assert.equal(engine.ende(partie().g)?.grund, 'aufgabe');
  nimmZurueck();
  assert.deepEqual([partie().g.b, partie().g.turn, 'auf' in partie().g], [g.b, g.turn, false]);
  assert.equal(engine.ende(partie().g), null);
  assert.equal(partie().hist, hist);
});

test('Gewinnt der Bot während der Rückfrage, ändert das Ja nichts mehr', async () => {
  // Dunkel schlägt auf 15 und lässt Hell eine Figur
  stelleHin(
    stelle({ 15: 1, 21: 1, 10: -4, 4: -2 }, 1),
    {},
    {
      hist: [{ g: stelle(MITTE), letzt: null, weg: [[], []] }],
    },
  );
  weiter();
  frageAufgeben();
  await antworte(
    'bot',
    zug(partie().g, (m) => m.from === 10 && m.to === 15),
  );
  await vor(600);
  assert.equal(engine.ende(partie().g)?.grund, 'figuren');
  bejahe();
  assert.equal(engine.ende(partie().g)?.grund, 'figuren');
});

const remisLage = (o: Partial<Einstellung> = {}) => {
  const g = stelle(MITTE);
  stelleHin(g, o, { hist: [{ g, letzt: null, weg: [[], []] }] });
};

test('Remis: je Stellung ein Angebot, angenommen endet die Partie', async () => {
  remisLage();
  frageRemis();
  bejahe();
  await antworte('remisAntwort', 'besser');
  assert.ok(istOffen('frage'));
  assert.equal(dialogLager.lies().frage?.nein, null);
  bejahe();
  frageRemis();
  assert.ok(!istOffen('frage'), 'in dieser Stellung kein zweites Mal');
  remisLage();
  setzePartie({ remisBei: null });
  frageRemis();
  bejahe();
  await antworte('remisAntwort', 'ja');
  assert.equal(engine.ende(partie().g)?.grund, 'einigung');
});

test('Remis-Rennen: Nach einem Zug, Zurücknehmen oder Verlassen verfällt die Antwort', async () => {
  const faelle: [string, () => void][] = [
    ['gezogen', () => ziehe(zug(partie().g, ruhig))],
    ['zurückgenommen', nimmZurueck],
    ['neu begonnen', () => neuesSpiel({ ...O, art: 'zufall' })],
    ['verlassen', () => routeLager.setze({ route: 'menue' })],
  ];
  for (const [name, tu] of faelle) {
    remisLage();
    setzePartie({ remisBei: null });
    routeLager.setze({ route: 'partie' });
    frageRemis();
    bejahe();
    tu();
    await antworte('remisAntwort', 'ja');
    assert.equal(engine.ende(partie().g), null, name);
    assert.ok(!istOffen('frage'), name);
  }
});

test('Eine Vorliebe zu ändern macht das Remisangebot nicht hinfällig', async () => {
  remisLage();
  frageRemis();
  bejahe();
  setzeVorlieben({ koord: false });
  setzePartie({ aus: '' });
  await antworte('remisAntwort', 'ja');
  assert.equal(engine.ende(partie().g)?.grund, 'einigung');
});

test('Eine gewertete Partie zu ersetzen kostet eine Niederlage, aber nur eine', async () => {
  const niederlagen = () => statistik.lies().elo?.n ?? 0;
  let begonnen = 0;
  const fn = () => void begonnen++;
  nachRueckfrage(fn);
  assert.equal(begonnen, 1, 'ohne laufende Partie wird nicht gefragt');
  remisLage({ gewertet: true });
  const vorher = niederlagen();
  nachRueckfrage(fn);
  assert.equal(begonnen, 1);
  bejahe();
  assert.deepEqual([begonnen, niederlagen()], [2, vorher + 1]);

  // Der Bot gewinnt, während die Frage offen ist
  stelleHin(
    stelle({ 15: 1, 21: 1, 10: -4, 4: -2 }, 1),
    { gewertet: true },
    {
      hist: [{ g: stelle(MITTE), letzt: null, weg: [[], []] }],
      gezaehlt: false,
    },
  );
  weiter();
  nachRueckfrage(fn);
  await antworte(
    'bot',
    zug(partie().g, (m) => m.from === 10 && m.to === 15),
  );
  await vor(600);
  bejahe();
  assert.deepEqual([begonnen, niederlagen()], [3, vorher + 2]);
});

test('Wer nur aussetzen kann, setzt nach 700 ms aus, und nur einmal', async () => {
  stelleHin(stelle({ 2: 1, 7: 1, 9: -1, 13: -1, 16: -1, 17: -1, 18: -1, 22: -1 }), { sp: 2 });
  weiter();
  weiter();
  await vor(700);
  assert.equal(partie().hist.length, 1);
  assert.match(partie().aus ?? '', /aussetzen|pass/);
});

test('Ein neues Spiel beginnt frisch und behält die Vorlieben', () => {
  setzeVorlieben({ koord: false });
  tischLager.setze({ hand: 2, endeZu: true });
  neuesSpiel(O);
  assert.deepEqual([tisch().hand, tisch().endeZu], [4, false]);
  assert.equal(partie().da, true);
  assert.equal(partie().hist.length, 0);
  assert.equal(vorliebenLager.lies().v.koord, false);
  assert.ok(tisch().spruch, 'der Bot begrüßt');
});
