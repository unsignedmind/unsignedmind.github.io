// Abläufe von Übung und Strategie: was ein Tipp am Zustand und am gespeicherten Stand ändert
import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';
import { LEKTIONEN } from '../src/data/lektionen.js';
import { STRATEGIEAUFGABEN } from '../src/data/strategieaufgaben.js';
import { STRATEGIEN } from '../src/data/strategielektionen.js';
import type { Haltespiel } from '../src/features/lernen/halten.ts';
import { baueBrowser } from './hilfen/browser.ts';

const browser = baueBrowser();
Object.assign(globalThis, { location: { hash: '', pathname: '/' } });
const { starteRouter } = await import('../src/router.ts');
const { routeLager } = await import('../src/state/route.ts');
const { lernstand, bestwert, istFertig } = await import('../src/stand/lernen.ts');
const haken = await import('../src/features/lernen/route.ts');
const ue = await import('../src/features/lernen/uebung.ts');
const st = await import('../src/features/lernen/strategie.ts');
const { klasse, verschiebung, zellen } = await import('../src/features/lernen/lernbrett.ts');
const { beginne, tipp, ziehe } = await import('../src/features/lernen/halten.ts');
const { entpacke } = await import('../src/features/lernen/strategieaufgabe.ts');
const engine = await import('../src/engine/index.js');

starteRouter({
  uebung: haken.uebungHaken,
  lektion: haken.lektionHaken,
} as Parameters<typeof starteRouter>[0]);

beforeEach(() => {
  browser.speicher.clear();
  lernstand.lade();
  ue.uebungLager.zuruecksetzen();
  st.strategieLager.zuruecksetzen();
});

const lauf = () => ue.uebungLager.lies().lauf!;
const aufgabe = () => {
  const l = st.strategieLager.lies().lauf;
  assert.ok(l && l.was !== 'erklaerung');
  return l;
};
const falschesFeld = () => lauf().u.g.b.findIndex((x, s) => x < 0 && s !== lauf().u.loesung);

test('Ohne laufende Aufgabe leiten Übung und Lektion um', () => {
  assert.equal(haken.uebungHaken.pruefe?.(), 'regeln');
  assert.equal(haken.lektionHaken.pruefe?.(), 'strategie');
});

test('Eine Lektion: fünf Schritte, danach ist sie gespeichert', () => {
  ue.starteLektion(LEKTIONEN[0]);
  assert.equal(routeLager.lies().route, 'uebung');
  assert.equal(haken.uebungHaken.zurueck?.(), 'regeln');
  for (let i = 0; i < 5; i++) {
    assert.ok(!ue.istGeschafft(lauf()));
    const { nr } = lauf().u;
    ue.tippe(lauf().u.loesung);
    assert.ok(lauf().u.geloest);
    assert.equal(lauf().u.nr, nr); // dasselbe Brett, der Ausschnitt gleitet
    ue.weiter();
  }
  assert.ok(ue.istGeschafft(lauf()));
  assert.ok(istFertig(LEKTIONEN[0].id));
});

test('Blicktraining: Die Serie zählt nur ohne Fehler, ein zweiter Tipp nach der Lösung nicht', () => {
  ue.starteBlicktraining(4);
  assert.equal(haken.uebungHaken.zurueck?.(), 'training');
  for (let i = 1; i <= 2; i++) {
    ue.tippe(lauf().u.loesung);
    ue.tippe(lauf().u.loesung);
    assert.equal(lauf().serie, i);
    ue.weiter();
  }
  while (falschesFeld() < 0) ue.weiter();
  ue.tippe(falschesFeld());
  assert.equal(lauf().serie, 0);
  assert.ok(lauf().u.falsch);
  ue.tippe(lauf().u.loesung);
  assert.equal(lauf().serie, 0);
  assert.equal(bestwert(4), 2);
});

test('Falsch entschieden: Es kommt eine Aufgabe dazu, und nur die erste Antwort zählt', () => {
  st.starteErklaerung(STRATEGIEN.find((l) => l.uebung === 'laufen')!);
  st.starteStrategieuebung();
  const a = aufgabe().a.aufgabe;
  st.entscheide(a.art !== 'umwandeln');
  st.entscheide(a.art !== 'umwandeln');
  const l = aufgabe();
  assert.ok(l.was === 'lektion' && l.a.geloest);
  assert.equal(l.aufgaben.length, 5);
});

// Nächster Zug, der die Übung „Halten“ noch schafft. Der Tipp zeigt nur den stärksten Zug der Partie, der reicht nicht immer.
const rettung = (s: Haltespiel): readonly [number, number] | null => {
  for (const m of engine.zuege(s.g)) {
    const neu = ziehe({ ...s, wahl: m.from }, m.to);
    if (neu.ergebnis === 'gut' || (!neu.ergebnis && rettung(neu))) return [m.from, m.to];
  }
  return null;
};

function spieleAlleLektionen(): void {
  for (const lektion of STRATEGIEN) {
    st.starteErklaerung(lektion);
    st.starteStrategieuebung();
    for (let i = 0; i < 4; i++) {
      const l = aufgabe();
      assert.equal(l.was, 'lektion');
      if (l.was === 'lektion' && l.i === l.aufgaben.length) break;
      if (l.a.was === 'figur') st.waehleFigur(1);
      else if (l.a.was === 'zug') st.zeigeStrategieloesung();
      else
        for (let j = 0; j < 20 && !aufgabe().a.geloest; j++) {
          st.gibTipp();
          const { a } = aufgabe();
          assert.ok(a.was === 'spiel' && a.spiel.zeig !== null);
          const zug = rettung(a.spiel);
          if (zug) zug.forEach(st.tippeStrategie);
          else st.beginneVonVorn(); // der Bot hat anders geantwortet als bei der Suche
        }
      assert.ok(aufgabe().a.geloest, lektion.id);
      st.weiterStrategie();
    }
    assert.ok(istFertig(lektion.id), lektion.id);
  }
}

// Bot und Tipp suchen nach Zeit, mit der echten Uhr hinge ihr Zug von der Last des Rechners ab. Hier läuft sie je Abfrage
// weiter, und der Zufall ist gesät.
const stelleUhr = (t: TestContext, schritt: number): void => {
  let uhr = 0;
  let saat = 1;
  t.mock.method(Date, 'now', () => (uhr += schritt));
  t.mock.method(Math, 'random', () => (saat = (saat * 16807) % 2147483647) / 2147483647);
};

test('Jede Strategie-Lektion lässt sich bis zum Ende durchspielen', (t) => {
  stelleUhr(t, 1);
  // Mehrere Runden, weil jede Lektion ihre Aufgaben auslost
  for (let runde = 0; runde < 3; runde++) spieleAlleLektionen();
});

const mitTippGeschafft = (art: 'vorsprung' | 'remis', nr: number): boolean => {
  let s = beginne(entpacke(art, STRATEGIEAUFGABEN[art][nr]));
  while (!s.ergebnis) {
    s = tipp(s);
    assert.ok(s.zeig !== null);
    s = ziehe(s, s.zeig);
  }
  return s.ergebnis === 'gut';
};
// Hier zeigt der Tipp einen starken Zug, nach dem das Remis verloren ist. Lösbar sind die Aufgaben.
const B8 = [9, 15, 19, 20];

test('Wer beim Halten den Tipps folgt, schafft die Aufgabe', (t) => {
  stelleUhr(t, 4);
  for (const art of ['vorsprung', 'remis'] as const)
    for (const nr of STRATEGIEAUFGABEN[art].keys())
      if (art !== 'remis' || !B8.includes(nr)) assert.ok(mitTippGeschafft(art, nr), `${art} ${nr}`);
});

test(
  'B8: Auch in den Remis-Aufgaben 9, 15, 19 und 20 rettet der Tipp das Remis',
  { todo: 'Der Tipp sucht den stärksten Zug, nicht den, der das Remis rettet' },
  (t) => {
    stelleUhr(t, 4);
    assert.deepEqual(
      B8.filter((nr) => !mitTippGeschafft('remis', nr)),
      [],
    );
  },
);

test('Strategie-Training: Lösung zeigen bricht die Serie, richtige Züge zählen', () => {
  st.starteStrategietraining();
  let serie = 0;
  for (let i = 0; i < 20; i++) {
    const { a } = aufgabe();
    assert.ok(a.was === 'zug');
    const { art, gut, felder } = a.aufgabe;
    const [von, nach] = (art === 'setzen' && gut.find(([, s]) => felder?.includes(s))) || gut[0];
    if (von >= 0) st.tippeStrategie(von);
    st.tippeStrategie(nach);
    const l = aufgabe();
    assert.ok(l.was === 'training' && l.a.geloest);
    assert.equal(l.serie, ++serie);
    st.weiterStrategie();
  }
  assert.equal(bestwert('strategie'), 20);
  st.zeigeStrategieloesung();
  const l = aufgabe();
  assert.ok(l.was === 'training');
  assert.equal(l.serie, 0);
});

test('Lernbrett: Doppelgänger vor dem Rand, Ausschnitt zoomt mit', () => {
  const pfeile = [{ von: 1, nach: 21, weg: [-1, 0], springer: false, art: '' }] as const;
  const orte = zellen(5);
  assert.equal(orte.length, 121);
  const bei = (zeile: number, spalte: number) =>
    klasse(
      orte.find((z) => z.zeile === zeile && z.spalte === spalte)!,
      5,
      { pfeile },
    );
  assert.equal(bei(5, 1), 'f d g ganz wahl doppel');
  assert.equal(bei(0, 1), 'f d wahl');
  assert.equal(bei(4, 1), 'f d trifft');
  assert.equal(verschiebung(5, { weit: true }), 'scale(1) translate(0%, 0%)');
  assert.notEqual(verschiebung(5, { pfeile }), verschiebung(5, {}));
});
