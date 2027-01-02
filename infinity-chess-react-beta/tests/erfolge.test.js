import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOTIVE } from '../src/data/abzeichen.js';
import { botMax } from '../src/data/botelo.js';
import {
  auswerten,
  dauerStufe,
  erfolg,
  ERFOLGE,
  hatStufen,
  reiseziel,
} from '../src/data/erfolge.js';
import * as engine from '../src/engine/index.js';

// Spielt Züge [von, nach] aus einer Stellung {Feld: Figur}, Hell beginnt. Jeder Zug muss erlaubt sein.
function spiele(figuren, zuege, { n = 5, f = engine.feld(n), max } = {}) {
  const b = Array(n * n).fill(0);
  for (const [s, x] of Object.entries(figuren)) b[s] = x;
  const g = engine.stellung(f, b);
  if (max) g.max = max;
  const stellungen = [{ g: engine.kopie(g), letzt: null }];
  for (const [from, to] of zuege) {
    const m = engine.zuege(g).find((z) => z.from === from && z.to === to);
    assert.ok(m, `${from} nach ${to} geht nicht`);
    engine.mach(g, m);
    stellungen.push({ g: engine.kopie(g), letzt: m });
  }
  return { ...engine.merkmale(stellungen), sieg: engine.ende(g)?.sieger === 0, n };
}

const PARTIE = { art: 'klassisch', elo: 1000, gewertet: false };
const stufe = (id, p) => auswerten({ ...PARTIE, ...p }).find((t) => t.id === id)?.stufe;
const verdient = (id, p) => assert.ok(stufe(id, p) > 0, `${id} fehlt`);
const verfehlt = (id, p) => assert.equal(stufe(id, p), undefined, `${id} zu Unrecht`);

// Felder auf 5 × 5: Zeile * 5 + Spalte, Hell zieht nach oben
test('Schläge über den Rand, über zwei Ränder und mit dem Springer', () => {
  const gerade = spiele({ 10: 4, 20: 1, 12: -1, 4: -1, 2: -1 }, [[10, 12]]);
  const seite = spiele({ 10: 4, 20: 1, 14: -1, 4: -1, 2: -1 }, [[10, 14]]);
  verfehlt('grenzgaenger', gerade);
  verdient('grenzgaenger', seite);
  verfehlt('ecke', seite);
  verdient('ecke', spiele({ 0: 3, 12: 1, 24: -1, 10: -1, 2: -1 }, [[0, 24]]));
  verfehlt('hintertuer', seite);
  verdient('hintertuer', spiele({ 10: 2, 20: 1, 3: -1, 8: -1, 12: -1 }, [[10, 8]]));
  verfehlt('hintertuer', spiele({ 10: 2, 20: 1, 3: -1, 7: -1, 12: -1 }, [[10, 7]]));
  // Ein Zug ohne Schlag zählt nicht
  verfehlt('grenzgaenger', spiele({ 10: 4, 20: 1, 12: -1, 4: -1 }, [[10, 14]]));
});

test('Schlag durch ein Portal zählt nicht als Schlag über den Rand', () => {
  const f = engine.feld(5, [], [12, 24]);
  const p = spiele({ 10: 4, 20: 1, 24: -1, 3: -1, 2: -1 }, [[10, 24]], { f });
  verdient('portal', p);
  verfehlt('grenzgaenger', p);
  verfehlt('portal', spiele({ 10: 4, 20: 1, 11: -1, 3: -1, 2: -1 }, [[10, 11]], { f }));
});

test('Erfolge mit Sieg brauchen den Sieg, das passende Brett und den passenden Modus', () => {
  const p = {
    sieg: true,
    n: 5,
    zuege: 6,
    rand: 3,
    figuren: 2,
    verluste: 1,
    rueckstand: 2,
    damen: 2,
  };
  for (const id of ['grenzenlos', 'blitzsieg', 'reserve', 'comeback', 'kroenung']) {
    verdient(id, p);
    verfehlt(id, { ...p, sieg: false });
  }
  verfehlt('grenzenlos', { ...p, rand: 2 });
  verfehlt('blitzsieg', { ...p, zuege: 7 });
  verfehlt('blitzsieg', { ...p, n: 6 });
  verfehlt('reserve', { ...p, figuren: 3 });
  verfehlt('comeback', { ...p, rueckstand: 1 });
  verfehlt('kroenung', { ...p, damen: 1 });
  verfehlt('unberuehrt', p);
  verdient('unberuehrt', { ...p, verluste: 0 });
});

test('Ein Sieg ohne Verlust, gezählt werden nur eigene Züge', () => {
  const p = spiele({ 10: 4, 20: 1, 12: -1, 2: -1 }, [[10, 12]]);
  assert.equal(p.sieg, true);
  assert.equal(p.zuege, 1);
  verdient('unberuehrt', p);
  verdient('reserve', p);
  verfehlt('unberuehrt', { ...p, verluste: 1 });
});

test('Umwandlung: Der Bauer über den gegnerischen Rand wird zur Dame und zählt danach als Bauer', () => {
  const figuren = { 2: 1, 4: 1, 10: -4, 16: -1, 18: -1 };
  const zuege = [
    [2, 22], // wird zur Dame
    [10, 11],
    [4, 24], // die zweite auch
    [11, 10],
    [22, 16], // schlägt als Dame
  ];
  const p = spiele(figuren, zuege);
  assert.equal(p.damen, 2);
  assert.equal(p.bauernzuege, true);
  // Eine Dame, die schon da war, zählt nicht dazu
  const q = spiele({ 22: 5, 4: 1, 10: -4, 16: -1, 18: -1 }, [[22, 16]]);
  assert.equal(q.damen, 0);
  assert.equal(q.bauernzuege, false);
});

test('Bauernaufstand nur in Klassisch und nur mit Bauern gezogen', () => {
  const p = { sieg: true, n: 5, bauernzuege: true };
  verdient('bauernaufstand', p);
  verfehlt('bauernaufstand', { ...p, art: 'zufall' });
  verfehlt('bauernaufstand', { ...p, bauernzuege: false });
});

test('Bauernarmee: Am Anfang stehen nur Bauern, was der Gegner hat, ist egal', () => {
  const nur = spiele({ 20: 1, 21: 1, 12: -5, 2: -1 }, []),
    mit = spiele({ 20: 1, 21: 2, 12: -1, 2: -1 }, []);
  assert.equal(nur.nurBauern, true);
  assert.equal(mit.nurBauern, false);
  const p = { ...nur, sieg: true, art: 'armee' };
  verdient('bauernarmee', p);
  verfehlt('bauernarmee', { ...p, art: 'klassisch' });
  verfehlt('bauernarmee', { ...p, nurBauern: false });
});

test('Rückstand zählt erst nach der eigenen Antwort und nicht von Anfang an', () => {
  // Hell hat 2, Dunkel 4: so aufgestellt ist das kein Rückstand
  const figuren = { 20: 4, 24: 1, 0: -1, 7: -1, 2: -1, 9: -3 };
  assert.equal(spiele(figuren, [[20, 21]]).rueckstand, 0);
  // Hell hat schon eine verloren, Dunkel keine
  assert.equal(spiele(figuren, [[20, 21]], { max: [3, 4] }).rueckstand, 2);
  // Der eigene Zug holt gleich wieder eine zurück
  assert.equal(spiele(figuren, [[20, 0]], { max: [4, 4] }).rueckstand, 1);
});

test('Die Mindest-Elo hängt am Brett, zu schwache Bots nennen die Grenze', () => {
  const p = { sieg: true, nurBauern: true, art: 'armee' };
  const bei = (n, elo) => stufe('bauernarmee', { ...p, n, elo });
  assert.deepEqual(
    [600, 800, 1000, 1200, 1600].map((elo) => bei(5, elo)),
    [0, 1, 2, 3, 3],
  );
  assert.deepEqual(
    [800, 1000, 1400].map((elo) => bei(6, elo)),
    [0, 1, 3],
  );
  assert.deepEqual(
    [1000, 1200, 1600].map((elo) => bei(7, elo)),
    [0, 1, 3],
  );
  const schwach = auswerten({ ...PARTIE, sieg: true, n: 6, rueckstand: 2, elo: 800 });
  assert.deepEqual(
    schwach.find((t) => t.id === 'comeback'),
    { id: 'comeback', stufe: 0, ab: 1000 },
  );
  // Partien aus der Zeit vor der Elo
  assert.equal(stufe('comeback', { sieg: true, n: 6, rueckstand: 2, elo: undefined }), 0);
});

test('Riesentöter braucht 400 Elo Unterschied in einer gewerteten Partie', () => {
  const p = { sieg: true, n: 5, elo: 1200, gewertet: true, eigene: 800 };
  verdient('riesentoeter', p);
  verfehlt('riesentoeter', { ...p, eigene: 801 });
  verfehlt('riesentoeter', { ...p, gewertet: false });
  verfehlt('riesentoeter', { ...p, eigene: undefined });
});

test('Gipfel ist der stärkste Bot des Modus über alle Bretter', () => {
  const elo = botMax('armee', 7);
  verdient('gipfel', { sieg: true, n: 7, art: 'armee', elo });
  verfehlt('gipfel', { sieg: true, n: 5, art: 'armee', elo: botMax('armee', 5) });
});

test('Online zählt die Elo des Gegners, ein Sieg durch Aufgabe aber nicht für alles', () => {
  const p = { ...PARTIE, sieg: true, n: 5, online: true, gewertet: true, elo: 1000, eigene: 600 };
  verdient('riesentoeter', p);
  verfehlt('gipfel', { ...p, elo: 5000 });
  for (const [id, x] of [
    ['blitzsieg', { zuege: 1 }],
    ['unberuehrt', { verluste: 0 }],
    ['bauernaufstand', { bauernzuege: true }],
    ['bauernarmee', { art: 'armee', nurBauern: true }],
  ]) {
    verdient(id, { ...p, ...x });
    verfehlt(id, { ...p, ...x, vorzeitig: true });
  }
  verdient('comeback', { ...p, rueckstand: 2, vorzeitig: true });
});

test('Weltreise zählt jedes Brett ab 800 Elo, erst alle 15 reichen', () => {
  assert.equal(reiseziel({ sieg: true, art: 'blind', n: 6, elo: 800 }), 'blind-6');
  assert.equal(reiseziel({ sieg: true, art: 'blind', n: 6, elo: 600 }), null);
  assert.equal(reiseziel({ sieg: false, art: 'blind', n: 6, elo: 800 }), null);
  assert.deepEqual(
    [14, 15].map((x) => dauerStufe(erfolg('weltreise'), x)),
    [0, 1],
  );
});

test('Serien erreichen Bronze, Silber und Gold', () => {
  const stufen = (id, werte) => werte.map((x) => dauerStufe(erfolg(id), x));
  assert.deepEqual(stufen('dranbleiber', [6, 7, 29, 30, 99, 100]), [0, 1, 1, 2, 2, 3]);
  assert.deepEqual(stufen('blick', [9, 10, 19, 20, 39, 40]), [0, 1, 1, 2, 2, 3]);
});

test('Jeder Erfolg hat Texte in beiden Sprachen und ein eigenes Motiv', () => {
  assert.equal(ERFOLGE.length, 17);
  assert.deepEqual(Object.keys(MOTIVE).sort(), ERFOLGE.map((e) => e.id).sort());
  assert.equal(new Set(Object.values(MOTIVE)).size, ERFOLGE.length);
  for (const e of ERFOLGE) {
    assert.ok(!e.wenn === !!e.dauer, e.id);
    for (const t of [e.de, e.en]) assert.ok(t.length === 2 && t.every((x) => x.trim()), e.id);
    for (const t of [e.de, e.en])
      assert.equal(t[1].includes('{z}'), !!e.dauer && hatStufen(e), e.id);
  }
});
