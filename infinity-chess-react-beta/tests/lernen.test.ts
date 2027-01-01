// Abläufe von Übung und Strategie: was ein Tipp am Zustand und am gespeicherten Stand ändert
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { LEKTIONEN } from '../src/data/lektionen.js';
import { STRATEGIEN } from '../src/data/strategielektionen.js';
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

test('Jede Strategie-Lektion lässt sich bis zum Ende durchspielen', () => {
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
          st.tippeStrategie(a.spiel.zeig);
          const neu = aufgabe().a;
          if (neu.was === 'spiel' && neu.spiel.ergebnis === 'weg') st.beginneVonVorn();
        }
      assert.ok(aufgabe().a.geloest, lektion.id);
      st.weiterStrategie();
    }
    assert.ok(istFertig(lektion.id), lektion.id);
  }
});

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
