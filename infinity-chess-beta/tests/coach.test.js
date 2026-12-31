import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAETSEL } from '../src/data/tagesraetsel.js';
import * as engine from '../src/engine/index.js';

// Die Texte brauchen nur diese beiden Teile des Browsers
globalThis.location ??= new URL('http://localhost/');
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { waehleSprache } = await import('../src/i18n/sprache.js');
const { kommentar, tadelImRaetsel, tippText } = await import('../src/features/coach/text.js');
const { findeWende, istVerloren } = await import('../src/features/coach/wende.js');

const raetsel = (text) => engine.stellung(engine.feld(5), engine.liesFiguren(text));
const heil = (t) => {
  assert.ok(t.titel && t.text, JSON.stringify(t));
  assert.doesNotMatch(
    t.titel + t.text,
    /undefined|null|NaN|deinen? Bauer\b|Sicherheit.*zurückgeschlagen|\.\.| {2}/,
  );
};

test('Jedes Rätsel in 2 und 3 Zügen bekommt alle drei Stufen und eine echte Widerlegung', () => {
  for (const n of [2, 3])
    for (const text of RAETSEL[n]) {
      const g = raetsel(text);
      const r = engine.rate(g, n);
      assert.ok(r.statt, text);
      const richtig = engine.loesungen(g, n);
      assert.ok(!richtig.some((m) => m.from === r.statt.m.from && m.to === r.statt.m.to), text);
      const h = engine.kopie(g);
      engine.mach(h, r.statt.m);
      assert.equal(engine.raetselantwort(h, n - 1).ok, false, text);
      for (const sprache of ['de', 'en']) {
        waehleSprache(sprache);
        for (const stufe of [1, 2, 3]) heil(tippText(g, { ...r, stufe }, n));
      }
    }
});

test('Das Beispiel aus dem ersten Rätsel erklärt Zug und Gegenzug', () => {
  waehleSprache('de');
  const g = raetsel(RAETSEL[2][0]);
  const r = engine.rate(g, 2);
  assert.equal(
    tippText(g, { ...r, stufe: 2 }, 2).titel,
    'Dame c4 schlägt Springer e4, über den Rand',
  );
  assert.match(
    tippText(g, { ...r, stufe: 2 }, 2).text,
    /greift den (Läufer und den Springer|Springer und den Läufer) an/i,
  );
  assert.match(
    tippText(g, { ...r, stufe: 3 }, 2).text,
    /schlägt der Springer e1 deine Dame d4, über den Rand/,
  );
  assert.match(tadelImRaetsel(g, r.statt.m, r.statt.antwort, 2), /deine Dame/);
});

test('In der ganzen Partie passen Tipp und Kommentar zur Bewertung', () => {
  waehleSprache('de');
  for (const text of RAETSEL.partie.slice(0, 12)) {
    const g = raetsel(text);
    const vorher = structuredClone(g);
    const r = engine.rate(g, 0, 80);
    for (const stufe of r.statt ? [1, 2, 3] : [1, 2]) heil(tippText(g, { ...r, stufe }, 0));
    for (const m of engine.zuege(g).slice(0, 4)) {
      const u = engine.beurteile(g, m, 20);
      const k = kommentar(g, m, u, true);
      if (k) heil(k);
      if (u.bester) assert.equal(k?.titel ?? 'Stärkster Zug!', 'Stärkster Zug!');
    }
    assert.deepEqual(g, vorher);
  }
});

test('Die Suche des Coaches findet jeden erzwungenen Sieg in 3 Zügen und lässt die Stellung unverändert', () => {
  for (const text of RAETSEL[3].slice(0, 20)) {
    const g = raetsel(text);
    const vorher = structuredClone(g);
    const [m] = engine.beste(g, 1, null, 2000).liste;
    assert.ok(m.w > engine.WIN - 200, text);
    assert.deepEqual(g, vorher);
  }
});

test('In verlorener Stellung sagt der Coach es, statt einen Denkanstoß zu geben', () => {
  waehleSprache('de');
  // Aus einem Rätsel in 2 Zügen den richtigen Zug machen: Danach ist Dunkel am Zug und verloren
  const g = raetsel(RAETSEL[2][0]);
  engine.mach(g, engine.loesungen(g, 2)[0]);
  const r = engine.rate(g, 0, 300);
  assert.ok(istVerloren(r.m.w));
  assert.equal(tippText(g, { ...r, stufe: 1 }, 0).titel, 'Kaum noch zu gewinnen');
});

test('Die Wende ist der letzte Zug aus einer noch offenen Stellung', async () => {
  const offen = raetsel(RAETSEL[2][0]);
  const verloren = engine.kopie(offen);
  engine.mach(verloren, engine.loesungen(offen, 2)[0]);
  const zuege = [{ g: offen }, { g: offen }, { g: verloren }];
  assert.equal(await findeWende(zuege, () => true), 1);
  assert.equal(await findeWende([{ g: verloren }], () => true), -1);
  assert.equal(await findeWende(zuege, () => false), null);
});
