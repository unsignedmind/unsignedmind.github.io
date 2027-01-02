import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import * as engine from '../src/engine/index.js';
import type { Zug } from '../src/state/typen.ts';
import { baueBrowser } from './hilfen/browser.ts';
import { baueRechner, baueSeite, ruhe } from './hilfen/rechner.ts';

const browser = baueBrowser();
baueSeite();
const rechner = baueRechner();

const TAG = 20832;
const { raetselLager } = await import('../src/state/raetsel.ts');
const { partieLager, setzeVorlieben, vorliebenLager } = await import('../src/state/partie.ts');
const { tischLager } = await import('../src/state/tisch.ts');
const { loesungen } = await import('../src/stand/raetsel.ts');
const { geheZu, starteRouter } = await import('../src/router.ts');
const { ELTERN, routeLager } = await import('../src/state/route.ts');
const { aufgabeHaken, raetselHaken } = await import('../src/features/raetsel/route.ts');
const { setzeSprache } = await import('../src/i18n/sprache.ts');
setzeSprache('de');
const st = await import('../src/features/raetsel/steuerung.ts');
const { raetselAktionen, raetselBlase, raetselMeldung } =
  await import('../src/features/raetsel/ansicht.ts');
const kal = await import('../src/features/raetsel/kalender.ts');

starteRouter({
  ...(Object.fromEntries(Object.keys(ELTERN).map((k) => [k, {}])) as Parameters<
    typeof starteRouter
  >[0]),
  raetsel: raetselHaken,
  aufgabe: aufgabeHaken,
});

const r = () => {
  const x = raetselLager.lies().r;
  assert.ok(x);
  return x;
};
const tippe = (m: Zug) => {
  st.tippeRaetsel(m.from);
  st.tippeRaetsel(m.to);
};
const loesung = (): Zug => engine.loesungen(engine.kopie(r().g), r().rest)[0];
const fehlzug = (): Zug => {
  const gut = new Set(
    engine.loesungen(engine.kopie(r().g), r().rest).map((m) => m.from + '-' + m.to),
  );
  const m = engine.zuege(r().g).find((x) => !gut.has(x.from + '-' + x.to));
  assert.ok(m);
  return m;
};
const antworte = async (x?: unknown) => {
  rechner.antworte(x);
  await ruhe();
};
const vor = async (ms: number) => {
  mock.timers.tick(ms);
  await ruhe();
};
const aktion = (id: string) =>
  raetselAktionen(r(), true).find((a) => a && a.id === id) || undefined;

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  rechner.leere();
  browser.speicher.clear();
  loesungen.lade();
  vorliebenLager.zuruecksetzen();
  geheZu('menue', true);
  st.raetselStart(TAG, 'kurz');
});
afterEach(() => mock.timers.reset());

test('Lösen: eigene Züge und Antworten bis zum Ergebnis, gezählt wird einmal', async () => {
  assert.equal(routeLager.lies().route, 'aufgabe');
  const { n } = r();
  for (let i = n; i > 0; i--) {
    assert.equal(r().rest, i);
    const davor = r().g;
    tippe(loesung());
    assert.notEqual(r().g, davor);
    if (i === 1) break;
    assert.equal(r().g.turn, 1);
    assert.equal(raetselMeldung(r(), null)[0], 'Dunkel antwortet …');
    await antworte();
    assert.equal(r().g.turn, 1); // erst nach 700 ms
    await vor(700);
    assert.equal(r().g.turn, 0);
    assert.equal(r().kommentar?.titel, 'Genau richtig!');
  }
  assert.equal(r().zustand, 'geloest');
  assert.ok(r().kronen > 0);
  assert.equal(r().konfetti.length, 28);
  assert.deepEqual(Object.keys(loesungen.lies()), [String(TAG)]);
  assert.equal(raetselBlase(r(), null), null);
  // Noch einmal gelöst gibt es nichts
  st.raetselNeu();
  assert.equal(r().versuch, 2);
  assert.equal(r().zustand, 'spiel');
});

test('Falscher Zug: Widerlegung, Begründung, Zug zurück', async () => {
  const anfang = r().g;
  tippe(fehlzug());
  await antworte();
  await vor(700);
  assert.equal(r().zustand, 'falsch');
  assert.ok(r().warum);
  assert.equal(r().verloren, false);
  st.schliesseRaetselblase();
  assert.equal(raetselBlase(r(), null), null);
  st.nimmRaetselzugZurueck();
  assert.deepEqual([r().zustand, r().versuch, r().rest, r().hist.length], ['spiel', 2, r().n, 0]);
  assert.equal(r().g, anfang);
});

test('Zug zurück, Neustart oder Verlassen während der Antwort: Sie verfällt', async () => {
  const wege = {
    zurueck: st.nimmRaetselzugZurueck,
    neu: st.raetselNeu,
    nochmal: () => st.raetselStart(TAG, 'kurz'),
    weg: () => geheZu('raetsel'),
  };
  for (const [name, tu] of Object.entries(wege)) {
    st.raetselStart(TAG, 'kurz');
    tippe(loesung());
    tu();
    const danach = raetselLager.lies();
    await antworte();
    await vor(5000);
    assert.equal(raetselLager.lies(), danach, name);
  }
});

test('Fällt der Rechner aus, steht das Rätsel wieder vor dem eigenen Zug', async () => {
  // Auch der zweite Versuch auf der Seite scheitert: Die Stellung lässt sich nicht übertragen
  const clone = globalThis.structuredClone;
  const davor = r();
  tippe(loesung());
  globalThis.structuredClone = () => {
    throw new Error('kaputt');
  };
  try {
    rechner.falleAus();
    await vor(60);
    await vor(700);
  } finally {
    globalThis.structuredClone = clone;
  }
  assert.deepEqual(r(), davor);
  assert.equal(aktion('rhilf')?.zu, false);
});

test('Hinweis: Stufen zählen, Wiederöffnen nicht', async () => {
  void st.hinweis();
  assert.equal(r().sucht, true);
  void st.hinweis(); // Doppeltipp
  assert.equal(rechner.offen(), 1);
  await antworte();
  assert.deepEqual([r().rat?.stufe, r().hilfe, r().sucht], [1, 1, false]);
  assert.equal(raetselLager.lies().wahl.auswahl, r().rat?.m.from);
  st.schliesseRaetselblase();
  assert.equal(raetselBlase(r(), null), null);
  await st.hinweis();
  assert.deepEqual([r().rat?.stufe, r().rat?.zu, r().hilfe], [1, false, 1]);
  await st.hinweis();
  assert.deepEqual([r().rat?.stufe, r().hilfe], [2, 2]);
  for (let i = 0; i < 3; i++) await st.hinweis();
  assert.equal(r().hilfe, r().rat?.statt ? 3 : 2);
  assert.equal(aktion('rhilf')?.zu, true);
});

test('Ein Hinweis zur alten Stellung verfällt beim eigenen Zug', async () => {
  void st.hinweis();
  tippe(loesung());
  assert.equal(r().sucht, false);
  await antworte(); // rate
  assert.deepEqual([r().rat, r().hilfe], [null, 0]);
  await antworte(); // raetselantwort
  await vor(700);
  assert.equal(r().g.turn, 0);
  assert.equal(r().rat, null);
});

const urteil = (m: Zug, w: number, ges: number) => ({
  best: { ...m, w },
  bester: false,
  w,
  ges,
  antwort: null,
});

test('Ganze Partie: Der Kommentar überlebt die Antwort und kommt auch danach noch an', async () => {
  for (const reihenfolge of ['davor', 'danach']) {
    st.raetselStart(TAG, 'partie');
    rechner.leere();
    const m = engine.zuege(r().g)[0];
    tippe(m);
    assert.deepEqual(rechner.namen(), ['beurteile', 'bot']); // der Kommentar ist zuerst dran
    const u = urteil(m, 0, -engine.WIN + 10);
    if (reihenfolge === 'davor') {
      await antworte(u);
      await vor(300);
      assert.ok(r().kommentar);
      await antworte();
      await vor(400);
    } else {
      const zug = engine.zuege(r().g)[0];
      await antworte(u);
      await antworte(zug);
      await vor(700); // beide zugleich
    }
    assert.equal(r().g.turn, 0);
    assert.ok(r().kommentar, reihenfolge);
    assert.equal(r().verloren, true);
    assert.ok(aktion('rwende'));
  }
});

test('Ganze Partie: Ein Kommentar zum vorletzten Zug verfällt', async () => {
  st.raetselStart(TAG, 'partie');
  rechner.leere();
  const m = engine.zuege(r().g)[0];
  tippe(m);
  rechner.ueberspringe(); // beurteile hängt
  await antworte();
  await vor(700);
  assert.equal(r().g.turn, 0);
  tippe(engine.zuege(r().g)[0]);
  rechner.antworteUebersprungen(urteil(m, 0, -engine.WIN + 10));
  await ruhe();
  await vor(300);
  assert.deepEqual([r().kommentar, r().verloren], [null, false]);
});

test('Zum Fehler: springt vor den Zug, der die Partie kippte', async () => {
  st.raetselStart(TAG, 'partie');
  const anfang = r().g;
  for (let i = 0; i < 2; i++) {
    rechner.leere();
    tippe(engine.zuege(r().g)[0]);
    rechner.ueberspringe();
    await antworte();
    await vor(700);
  }
  rechner.leere();
  void st.zurRaetselwende();
  assert.equal(r().wendeSucht, true);
  assert.equal(raetselBlase(r(), null)?.knopf, 'rwende');
  await antworte({ liste: [{ w: -3000 }] });
  await antworte({ liste: [{ w: 0 }] });
  assert.deepEqual([r().g, r().hist.length, r().wendeSucht, r().versuch], [anfang, 0, false, 2]);
  assert.equal(r().kommentar?.titel, 'Hier war es noch offen');
});

test('B1: Was am Tisch der Partie geschieht, lässt Auswahl und Brett des Rätsels in Ruhe', () => {
  const { from } = loesung();
  st.tippeRaetsel(from);
  const davor = raetselLager.lies();
  tischLager.setze({ auswahl: null, blick: null, bewegung: { nr: 999, to: 3, d: null } });
  partieLager.setze(({ partie }) => ({ partie: { ...partie, aus: 'x' } }));
  assert.equal(raetselLager.lies(), davor);
  assert.equal(davor.wahl.auswahl, from);
});

test('B2: Mit dem Rätsel verschwindet auch sein Ergebnis', () => {
  st.raetselStart(TAG, 'kurz');
  geheZu('partie');
  assert.equal(raetselLager.lies().r, null);
});

test('Blick auf Gegner nur mit Hilfen, ohne sie gibt es auch keine Zielfelder', () => {
  const gegner = r().g.b.findIndex((x) => x < 0);
  st.tippeRaetsel(gegner);
  assert.equal(raetselLager.lies().wahl.blick, gegner);
  st.schalteHilfen();
  assert.equal(raetselLager.lies().wahl.blick, null);
  st.tippeRaetsel(gegner);
  assert.equal(raetselLager.lies().wahl.blick, null);
  setzeVorlieben({ rhilfen: true });
});

test('Nur Aussetzen möglich: geht nach 700 ms von selbst', async () => {
  // Zwei Bauern, der hintere steht schon vor einem dunklen. Der Turm stellt sich gleich vor den anderen.
  const b = Array<number>(25).fill(0);
  Object.assign(b, { 12: 1, 21: 1, 16: -1, 0: -4 });
  st.raetselStart(TAG, 'partie');
  raetselLager.setze({ r: { ...r(), g: engine.stellung(engine.feld(5), b) } });
  rechner.leere();
  tippe({ from: 12, to: 7, t: 1 });
  // Zu einem erzwungenen Zug sagt der Coach nichts
  assert.deepEqual(rechner.namen(), ['bot']);
  await antworte({ from: 0, to: 2, t: 4 });
  await vor(700);
  assert.equal(st.nurAussetzen(r().g), true);
  await st.hinweis(); // gibt es hier nicht
  assert.equal(r().sucht, false);
  await vor(699);
  assert.equal(r().g.turn, 0);
  await vor(1);
  assert.equal(r().g.turn, 1);
  assert.equal(r().hist.length, 2);
  // Zurück führt vor den letzten Zug, den es zu entscheiden gab
  st.nimmRaetselzugZurueck();
  assert.equal(r().hist.length, 0);
  assert.equal(r().g.b[12], 1);
});

test('Kalender: blättern, wählen, neuer Tag', () => {
  const t = Date.UTC(2027, 0, 13) / 864e5;
  const z = (x: object) => ({ tag: null, monat: null, am: null, ...x });
  const jan = Date.UTC(2027, 0, 1) / 864e5;
  const dez = Date.UTC(2026, 11, 1) / 864e5;
  assert.deepEqual(kal.gezeigt(z({}), t), { tag: t, erster: jan, tage: 31, leer: 4 });
  assert.equal(kal.gezeigt(z({ monat: dez, am: t }), t).erster, dez);
  // Über Nacht: geblättert zählt nicht mehr, ein gewählter Tag schon
  assert.equal(kal.gezeigt(z({ monat: dez, am: t }), t + 1).erster, jan);
  assert.equal(kal.gezeigt(z({ tag: dez + 3, monat: dez, am: t }), t + 1).tag, dez + 3);
  kal.waehleTag(dez + 3);
  kal.blaettereMonat(1);
  assert.equal(kal.gezeigt(kal.kalenderLager.lies(), t).erster, jan);
  kal.blaettereMonat(-1);
  kal.blaettereMonat(-1);
  assert.equal(kal.gezeigt(kal.kalenderLager.lies(), t).erster, Date.UTC(2026, 10, 1) / 864e5);
  raetselHaken.betrete?.('aufgabe');
  assert.equal(kal.kalenderLager.lies().tag, dez + 3);
  raetselHaken.betrete?.('menue');
  assert.equal(kal.kalenderLager.lies().tag, null);
});
