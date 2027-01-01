import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import * as engine from '../src/engine/index.js';
import type { Archivpartie } from '../src/stand/archiv.ts';
import type { Partie, Spielverlauf, Verlaufseintrag, Zug } from '../src/state/typen.ts';
import { baueBrowser } from './hilfen/browser.ts';
import { baueRechner, baueSeite, ruhe } from './hilfen/rechner.ts';

baueBrowser();
baueSeite();
const rechner = baueRechner();

const { ELTERN, routeLager } = await import('../src/state/route.ts');
const { anfangspartie, partieLager } = await import('../src/state/partie.ts');
const { rueckblickLager } = await import('../src/state/rueckblick.ts');
const { aufgegeben, nachZug } = await import('../src/state/stellung.ts');
const { tischLager } = await import('../src/state/tisch.ts');
const { setzeSprache } = await import('../src/i18n/sprache.ts');
setzeSprache('de');
const { geheZu, geheZurueck, starteRouter } = await import('../src/router.ts');
const { rueckblickHaken } = await import('../src/features/rueckblick/route.ts');
const { rueckblick, werteAus } = await import('../src/features/rueckblick/analyse.ts');
const { blaettere, springe } = await import('../src/features/rueckblick/blaettern.ts');
const { abHier } = await import('../src/features/rueckblick/steuerung.ts');
const { zugnote } = await import('../src/features/rueckblick/ansicht.ts');
const { gezeigteGroesse } = await import('../src/features/profil/elo.ts');

starteRouter({
  ...(Object.fromEntries(Object.keys(ELTERN).map((k) => [k, {}])) as Parameters<
    typeof starteRouter
  >[0]),
  rueckblick: rueckblickHaken,
});

// Vier Züge, dann gibt Hell auf
function beendet(sp: 1 | 2 = 1): Partie {
  let g = engine.stellung(engine.feld(5), engine.liesFiguren('2p2p6R6P5'));
  const hist: Verlaufseintrag[] = [];
  let letzt: Zug | null = null;
  for (let i = 0; i < 4; i++) {
    hist.push({ g, letzt, weg: [[], []] });
    const still: Zug[] = engine.zuege(g).filter((m) => !g.b[m.to]);
    letzt = still[0];
    g = nachZug(g, letzt);
  }
  return {
    ...anfangspartie(),
    o: { ...anfangspartie().o, sp, hilfe: false },
    g: aufgegeben(g, 0),
    hist,
    letzt,
    weg: [[], []],
    da: true,
    zurueck: true,
    pid: 7,
  };
}

const r = () => {
  const x = rueckblickLager.lies().r;
  assert.ok(x);
  return x;
};
const vor = async (ms: number) => {
  mock.timers.tick(ms);
  await ruhe();
};
const analyse = (w: number, ges = w) => ({
  liste: [
    { ...engine.zuege(engine.kopie(partieLager.lies().partie.hist[0].g))[0], w },
    { ...engine.zuege(engine.kopie(partieLager.lies().partie.hist[0].g))[1], w: w - 50 },
  ],
  ges,
  d: 1,
});
const antworte = async (x: unknown = analyse(0)) => {
  rechner.antworte(x);
  await ruhe();
};
async function oeffne() {
  geheZu('rueckblick');
  for (let i = 0; i < 4; i++) await antworte();
  await vor(450);
}

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  rechner.leere();
  tischLager.zuruecksetzen();
  partieLager.setze({ partie: beendet() });
  geheZu('menue', true);
});
afterEach(() => mock.timers.reset());

test('Ohne beendete Partie führt der Weg zum Menü', () => {
  partieLager.setze({ partie: anfangspartie() });
  geheZu('rueckblick');
  assert.equal(routeLager.lies().route, 'menue');
  assert.equal(rueckblickLager.lies().r, null);
});

test('Analyse: Stellung für Stellung, dann steht der Rückblick am Wendepunkt', async () => {
  geheZu('rueckblick');
  assert.equal(routeLager.lies().route, 'rueckblick');
  assert.deepEqual([r().pos.length, r().i, r().fertig, rechner.offen()], [5, 4, false, 1]);
  await antworte();
  assert.equal(r().ana.length, 1);
  await antworte();
  await antworte(analyse(0, -800)); // dritter Zug, Hell
  await antworte();
  assert.deepEqual([r().fertig, r().wende, r().i, r().vorher], [true, 2, 2, true]);
  assert.equal(r().hell.length, 5);
  assert.equal(r().hell[4], 0); // Hell hat aufgegeben
  await vor(450);
  assert.equal(r().vorher, false);
  const { bewegung } = rueckblickLager.lies();
  assert.equal(bewegung?.to, r().pos[2].m?.to);
  assert.equal(bewegung?.lang, true);
  assert.equal(zugnote(r().ana[2])[0], 'Grober Fehler');
});

test('Verlassen bricht die Analyse ab, eine neue bekommt keine alten Antworten', async () => {
  geheZu('rueckblick');
  geheZu('menue');
  assert.equal(rueckblickLager.lies().r, null);
  assert.equal(tischLager.lies().endeZu, true);
  const { hist, ...partie } = beendet();
  const q: Spielverlauf = { ...partie, hist };
  void rueckblick(q, 42);
  const neu = r();
  await antworte(); // gehört zur ersten
  assert.equal(r(), neu);
  assert.equal(rechner.offen(), 1);
  await antworte();
  assert.equal(r().ana.length, 1);
});

test('Fällt der Rechner aus, geht es zurück', async () => {
  const clone = globalThis.structuredClone;
  geheZu('rueckblick');
  globalThis.structuredClone = () => {
    throw new Error('kaputt');
  };
  rechner.falleAus();
  await vor(60);
  globalThis.structuredClone = clone;
  assert.equal(routeLager.lies().route, 'partie');
  assert.equal(rueckblickLager.lies().r, null);
});

test('Blättern: vor und zurück animiert, am Rand geschieht nichts', async () => {
  await oeffne();
  const start = r().i;
  assert.equal(start, 0);
  blaettere(-1);
  assert.equal(r().i, 0);
  blaettere(1);
  const { bewegung } = rueckblickLager.lies();
  assert.deepEqual([r().i, bewegung?.to], [1, r().pos[1].m?.to]);
  blaettere(-1);
  const zurueck = rueckblickLager.lies().bewegung;
  assert.equal(zurueck?.to, r().pos[1].m?.from); // derselbe Zug rückwärts
  assert.notEqual(zurueck?.nr, bewegung?.nr);
  void springe(4);
  assert.deepEqual([r().i, r().vorher], [4, false]);
  blaettere(1);
  assert.equal(r().i, 4);
});

test('Springen: Der letzte Sprung gilt, Blättern während der Pause springt mit', async () => {
  await oeffne();
  void springe(1);
  void springe(2);
  await vor(200);
  blaettere(1); // noch in der Pause: springt zu 3
  assert.deepEqual([r().i, r().vorher], [3, true]);
  await vor(250); // hier endeten die ersten beiden
  assert.equal(r().vorher, true);
  await vor(200);
  assert.deepEqual([r().i, r().vorher], [3, false]);
  // Alternative statt des echten Zugs, Blättern beendet sie
  void springe(3, 1);
  await vor(450);
  assert.equal(rueckblickLager.lies().bewegung?.to, r().ana[3].liste[1].to);
  blaettere(-1);
  assert.deepEqual([r().i, r().alt, r().vorher], [2, null, true]);
  geheZu('menue');
  await vor(450);
  assert.equal(rueckblickLager.lies().r, null);
});

test('Zug neu spielen: dieselbe Stellung, mit Coach, ohne Wertung', async () => {
  await oeffne();
  void springe(2);
  await vor(450);
  const { g, letzt } = r().q.hist[2];
  abHier();
  const { partie } = partieLager.lies();
  assert.equal(routeLager.lies().route, 'partie');
  assert.equal(rueckblickLager.lies().r, null);
  assert.equal(partie.g, g);
  assert.equal(partie.letzt, letzt);
  assert.deepEqual([partie.hist.length, partie.o.hilfe, partie.o.wahl], [2, true, false]);
  assert.deepEqual(
    [partie.variante, partie.gezaehlt, partie.pid, partie.zurueck],
    [true, true, null, true],
  );
  assert.equal(tischLager.lies().endeZu, false);
});

test('Aus dem Archiv führt Zurück dorthin, das Ende der eigenen Partie bleibt offen', async () => {
  geheZu('partien');
  void rueckblick(beendet(2), 42);
  assert.equal(r().archiv, 42);
  geheZurueck();
  assert.equal(routeLager.lies().route, 'partien');
  assert.equal(tischLager.lies().endeZu, false);
});

test('Auswertung: schon beim Aufstellen entschieden heißt kein Wendepunkt', () => {
  const { hist, g } = beendet();
  const pos = [...hist.map((h, i) => ({ g: h.g, h: i, m: hist[i + 1]?.letzt ?? null }))];
  const roh = pos.map(({ g }) => {
    const w = g.turn ? 1500 : -1500;
    return { best: { from: 0, to: 0, t: 1, w }, w, liste: [], ges: w };
  });
  const x = werteAus({ o: anfangspartie().o }, [...pos, { g, h: 4, m: null }], roh, 1);
  assert.deepEqual([x.start, x.wende], [true, -1]);
  const zufall = { ...anfangspartie().o, art: 'zufall' as const };
  assert.equal(werteAus({ o: zufall }, [...pos, { g, h: 4, m: null }], roh, 1).start, false);
});

test('Das Profil zeigt das Brett der neuesten Partie, bis jemand ein anderes wählt', () => {
  const p = (id: number, n: number) => ({ id, o: { n } }) as Archivpartie;
  const z = (groesse: 5 | 6 | 7 | null, bei: number | null) => ({ groesse, bei });
  assert.equal(gezeigteGroesse(z(null, null), []), 5);
  assert.equal(gezeigteGroesse(z(6, null), []), 6);
  assert.equal(gezeigteGroesse(z(null, null), [p(1, 7)]), 7);
  assert.equal(gezeigteGroesse(z(6, 1), [p(1, 7)]), 6);
  assert.equal(gezeigteGroesse(z(6, 1), [p(2, 5), p(1, 7)]), 5);
});
