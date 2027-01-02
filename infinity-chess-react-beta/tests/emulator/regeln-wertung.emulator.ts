// Ergebnis, Fristen und Wertung
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  ANFANGSWERTUNG,
  anspruchAb,
  eloAenderung,
  gueltigAb,
  standNach,
} from '../../src/online/protokoll.ts';
import type { Behauptung, Stand } from '../../src/state/online.ts';
import {
  ANNA,
  beenden,
  beginne,
  BERT,
  CARL,
  darf,
  darfNicht,
  darfNurGanz,
  JETZT,
  legeSpielerAn,
  PID,
  setze,
  wert,
  type Aenderung,
} from './regeln-hilfe.ts';

const P = `partien/${PID}`;
const E = `${P}/ergebnis`;
const B = 'klassisch-5';
// Kurz vor und nach einer Frist. Der Test selbst braucht auch Zeit, deshalb vorher etwas mehr.
const VOR = 5000;
const NACH = 200;
const ohne = (sieger: number, grund: string) => ({ [E]: { sieger, grund, am: JETZT } });
beforeEach(legeSpielerAn);

test('Aufgeben: nur selbst, nur einmal, für beide gewertet', async () => {
  await beginne({}, {});
  await darfNicht(ANNA, await beenden(0, 'aufgabe'), 'zum eigenen Sieg');
  await darfNicht(CARL, await beenden(0, 'aufgabe'), 'fremd');
  const a = await beenden(1, 'aufgabe');
  await darfNicht(ANNA, ohne(1, 'aufgabe'), 'ohne Wertung');
  await darfNurGanz(ANNA, a);
  await darf(ANNA, a);
  assert.equal(await wert(`wertung/${BERT}/${B}/elo`), 812);
  assert.equal(await wert(`wertung/${ANNA}/${B}/elo`), 788);
  await darfNicht(ANNA, a, 'noch einmal');
  await darfNicht(ANNA, await beenden(1, 'aufgabe'), 'doppelt gewertet');
  await darfNicht(ANNA, { [E]: null }, 'löschen');
  await darfNicht(ANNA, { [`${E}/sieger`]: 0 });
  await darfNicht(ANNA, { [`${P}/zuege/20`]: '1-2' }, 'nach dem Ende');
  await darfNicht(ANNA, { [`${P}/remis`]: { von: 0, bei: 20 } });
});

test('Gefälschte Wertung', async () => {
  await beginne({}, {});
  const gut = await beenden(1, 'aufgabe');
  const mit = (a: Aenderung) => darfNicht(ANNA, { ...gut, ...a }, JSON.stringify(a));
  const e = gut[E] as { wertung: Record<string, number> };
  const A = `wertung/${ANNA}`;
  await mit({ [E]: { ...e, wertung: { v0: 800, v1: 800, d: 12 } } });
  await mit({ [E]: { ...e, wertung: { v0: 900, v1: 800, d: -12 } } });
  await mit({ [`${A}/${B}/elo`]: 800 });
  await mit({ [`wertung/${BERT}/${B}/elo`]: 830 });
  await mit({ [`${A}/${B}/best`]: 3000 });
  await mit({ [`${A}/${B}/n`]: 0 });
  await mit({ [`${A}/${B}/s`]: 1 });
  await mit({ [`${A}/${B}/verlauf/p1`]: 900 });
  await mit({ [`${A}/${B}/verlauf/p7`]: 900 });
  await mit({ [`${A}/${B}/x`]: 1 });
  await mit({ [`${A}/serie`]: { jetzt: 1, beste: 1, letzte: PID } });
  await mit({ [`wertung/${CARL}/${B}/elo`]: 100 });
  await mit({ [`${A}/klassisch-6/elo`]: 900, [`${A}/klassisch-6/letzte`]: PID });
  await darfNicht(ANNA, await beenden(1, 'aufgabe', 'klassisch-6'), 'falsche Größe');
  await darfNicht(ANNA, await beenden(1, 'aufgabe', 'armee-5'), 'falscher Modus');
  await darf(ANNA, gut);
});

test('Wertung ohne Ergebnis geht nie', async () => {
  const A = `wertung/${ANNA}`;
  await darfNicht(ANNA, { [`${A}/${B}`]: ANFANGSWERTUNG });
  await darfNicht(ANNA, { [`${A}/${B}/elo`]: 2000 });
  await darfNicht(ANNA, { [`${A}/serie`]: { jetzt: 9, beste: 9, letzte: PID } });
  await beginne({}, {});
  await darf(ANNA, await beenden(1, 'aufgabe'));
  for (const uid of [ANNA, BERT]) {
    await darfNicht(uid, { [A]: null }, 'Wertung loswerden');
    await darfNicht(uid, { [`${A}/${B}`]: null });
    await darfNicht(uid, { [`${A}/${B}/verlauf/p0`]: null });
    await darfNicht(uid, { [`${A}/${B}/elo`]: 900 });
    await darfNicht(uid, { [`${A}/serie/beste`]: null });
  }
});

test('Der Verlauf behält 50 Werte, und der Gegner kann ihn nicht kürzen', async () => {
  const verlauf = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`p${i + 11}`, 900]));
  const alt = { elo: 900, best: 950, s: 30, n: 20, r: 10, letzte: 'x', verlauf };
  const V = `wertung/${BERT}/${B}/verlauf`;
  await beginne({}, {});
  await setze({ [`wertung/${BERT}/${B}`]: alt });
  const a = await beenden(1, 'aufgabe');
  const { [`${V}/p11`]: aeltester, ...voll } = a;
  assert.equal(aeltester, null);
  await darfNicht(ANNA, voll, '51 Werte');
  await darfNicht(ANNA, { ...a, [`${V}/p30`]: null }, 'Lücke');
  await darfNicht(ANNA, { ...a, [`${V}/p30`]: 100 }, 'geändert');
  await darf(ANNA, a);
  const neu = (await wert(`wertung/${BERT}/${B}`)) as typeof alt;
  assert.equal(Object.keys(neu.verlauf).length, 50);
  assert.equal(neu.best, 950);
});

// Die Regeln kennen keine Potenzen, sondern eine Tabelle. Sie muss überall dasselbe ergeben wie die App.
test('Die Tabelle der Regeln stimmt mit der Formel überein', async () => {
  const paare: [number, number][] = [
    [100, 100],
    [100, 110],
    [105, 130],
    [124, 101],
    [110, 100],
    [3000, 100],
    [100, 3000],
  ];
  // Dazwischen ändert sich nichts, es genügen die Sprünge und ihre Nachbarn
  const w = (x: number) => eloAenderung(2000 + x, 2000, 0);
  for (let x = -1500; x <= 900; x++)
    if (w(x) !== w(x + 1) || w(x) !== w(x - 1)) paare.push([2000 + x, 2000]);
  assert.equal(paare.length, 7 + 2 * 24);
  await beginne({}, {});
  await setze({ [`${P}/remis`]: { von: 1, bei: 20 } });
  const eintrag = (elo: number) => ({ ...ANFANGSWERTUNG, elo, best: elo });
  for (const [v0, v1] of paare)
    for (const [uid, sieger, grund] of [
      [ANNA, -1, 'einigung'],
      [ANNA, 1, 'aufgabe'],
      [BERT, 0, 'aufgabe'],
    ] as const) {
      await setze({
        [E]: null,
        [`wertung/${ANNA}`]: { [B]: eintrag(v0) },
        [`wertung/${BERT}`]: { [B]: eintrag(v1) },
      });
      const a = await beenden(sieger, grund);
      const e = a[E] as { wertung: { d: number } };
      for (const um of [-1, 1]) {
        const d = e.wertung.d + um;
        const falsch: Aenderung = { ...a, [E]: { ...e, wertung: { v0, v1, d } } };
        for (const [wer, vor, nach] of [
          [ANNA, v0, v0 + d],
          [BERT, v1, v1 - d],
        ] as const) {
          falsch[`wertung/${wer}/${B}/elo`] = nach;
          falsch[`wertung/${wer}/${B}/best`] = Math.max(vor, nach);
          falsch[`wertung/${wer}/${B}/verlauf/p1`] = nach;
        }
        await darfNicht(uid, falsch, `${v0} gegen ${v1}, ${d}`);
      }
      await darf(uid, a, `${v0} gegen ${v1}`);
    }
});

test('Zeit: erst nach der Frist und nur, wer wartet', async () => {
  for (const zeit of [30, 0]) {
    await legeSpielerAn();
    await beginne({ zeit }, { dran: 1 });
    const frist = anspruchAb({ zeit }, { seit: 0 } as Stand);
    const S = `${P}/stand/seit`;
    await setze({ [S]: Date.now() - frist + VOR });
    await darfNicht(ANNA, await beenden(0, 'zeit'), 'zu früh');
    await setze({ [S]: Date.now() - frist - NACH });
    await darfNicht(BERT, await beenden(1, 'zeit'), 'wer selbst dran ist');
    await darfNicht(BERT, await beenden(0, 'zeit'));
    await darf(ANNA, await beenden(0, 'zeit'));
  }
});

test('Abbruch nur am Anfang, danach nie', async () => {
  await beginne();
  await darfNicht(ANNA, await beenden(1, 'aufgabe'), 'zählt noch nicht');
  await darfNicht(ANNA, await beenden(-1, 'abbruch'), 'mit Wertung');
  await darfNicht(ANNA, ohne(0, 'abbruch'), 'mit Sieger');
  await darfNicht(CARL, ohne(-1, 'abbruch'));
  await darf(ANNA, ohne(-1, 'abbruch'));
  await legeSpielerAn();
  await beginne({ art: 'blind' });
  await darf(BERT, ohne(-1, 'abbruch'), 'ohne Stand');
  await legeSpielerAn();
  await beginne({}, {});
  await darfNicht(ANNA, ohne(-1, 'abbruch'));
  await darfNicht(ANNA, ohne(0, 'gewonnen'));
});

test('Einigung nur auf ein frisches Angebot des anderen', async () => {
  await beginne({}, {});
  await darfNicht(ANNA, await beenden(-1, 'einigung'), 'ohne Angebot');
  await darf(ANNA, { [`${P}/remis`]: { von: 0, bei: 20 } });
  await darfNicht(ANNA, await beenden(-1, 'einigung'), 'eigenes');
  await darfNicht(BERT, await beenden(1, 'einigung'), 'als Sieg');
  await setze({ [`${P}/stand/n`]: 22 });
  await darfNicht(BERT, await beenden(-1, 'einigung'), 'veraltet');
  await setze({ [`${P}/stand/n`]: 21 });
  await darf(BERT, await beenden(-1, 'einigung'));
});

const stand: Stand = { n: 20, dran: 0, h0: 0, h1: 0, z0: 10, z1: 10, seit: 0 };
const schluss = (sieger: -1 | 0 | 1, mehr = {}): Aenderung => ({
  [`${P}/zuege/20`]: '1-2',
  [`${P}/stand`]: standNach(stand, 0, JETZT),
  [`${P}/behauptung`]: { von: 0, n: 21, sieger, grund: 'figuren', am: JETZT, ...mehr },
});

test('Behauptung: mit dem letzten Zug, der andere bestätigt', async () => {
  await beginne({}, {});
  const { [`${P}/behauptung`]: allein } = schluss(0);
  await darfNicht(ANNA, { [`${P}/behauptung`]: allein }, 'ohne Zug');
  await darfNicht(BERT, schluss(1), 'nicht dran');
  await darfNicht(ANNA, schluss(0, { von: 1 }));
  await darfNicht(ANNA, schluss(0, { n: 20 }));
  await darfNicht(ANNA, schluss(0, { am: 5 }));
  await darfNicht(ANNA, { ...schluss(0), ...(await beenden(0, 'figuren')) }, 'gleich gewonnen');
  await darf(ANNA, schluss(0));
  await darfNicht(ANNA, { [`${P}/behauptung`]: null });
  await darfNicht(ANNA, await beenden(0, 'figuren'), 'selbst bestätigt');
  await darfNicht(ANNA, ohne(-1, 'strittig'), 'die eigene bestritten');
  await darfNicht(BERT, await beenden(1, 'figuren'), 'umgedreht');
  await darfNicht(BERT, await beenden(0, 'ruhe'), 'anderer Grund');
  await darfNicht(BERT, { [`${P}/zuege/21`]: '1-2' }, 'angehalten');
  await darf(BERT, await beenden(0, 'figuren'));
});

test('Behauptung: nach der Frist, als Verlierer sofort, bestritten ohne Wertung', async () => {
  for (const zeit of [30, 0]) {
    await legeSpielerAn();
    await beginne({ zeit }, {});
    await darf(ANNA, schluss(0));
    const frist = gueltigAb({ zeit }, { am: 0 } as Behauptung);
    await setze({ [`${P}/behauptung/am`]: Date.now() - frist + VOR });
    await darfNicht(ANNA, await beenden(0, 'figuren'), 'zu früh');
    await setze({ [`${P}/behauptung/am`]: Date.now() - frist - NACH });
    await darf(ANNA, await beenden(0, 'figuren'));
  }
  await legeSpielerAn();
  await beginne({}, {});
  await darf(ANNA, { ...schluss(1), ...(await beenden(1, 'figuren')) }, 'selbst verloren');
  await legeSpielerAn();
  await beginne({}, {});
  await darf(ANNA, schluss(0));
  await darfNicht(BERT, await beenden(-1, 'strittig'), 'mit Wertung');
  await darf(BERT, ohne(-1, 'strittig'));
});

test('Strittig nur nach einem Zug des anderen', async () => {
  await beginne({}, {});
  await setze({ [`${P}/zuege/19`]: '1-2' });
  await darfNicht(BERT, ohne(-1, 'strittig'));
  await darf(ANNA, ohne(-1, 'strittig'));
  assert.equal(await wert('wertung'), null);
});

test('Ohne das Profil eines Spielers gibt es keine Wertung', async () => {
  await beginne({}, {});
  await darf(BERT, { 'namen/bert': null, [`profil/${BERT}`]: null, [`spieler/${BERT}`]: null });
  await darfNicht(ANNA, await beenden(1, 'aufgabe'));
  await darf(ANNA, ohne(1, 'aufgabe'));
});

test('Abgelegte Partien stimmen mit dem Ergebnis überein', async () => {
  await beginne({}, {});
  const ablage = async (mehr = {}) => ({
    [`spieler/${ANNA}/laufend/${PID}`]: null,
    [`spieler/${ANNA}/fertig/${PID}`]: {
      ...{ am: await wert(`${E}/am`), gegner: BERT, ausgang: 'n', art: 'klassisch', n: 5 },
      ...{ zuege: 20, vor: 800, nach: 788 },
      ...mehr,
    },
  });
  await darfNicht(ANNA, await ablage({ am: 1 }), 'läuft noch');
  await darf(ANNA, await beenden(1, 'aufgabe'));
  await darfNicht(ANNA, await ablage({ ausgang: 's' }));
  await darfNicht(ANNA, await ablage({ gegner: CARL }));
  await darfNicht(ANNA, await ablage({ nach: 900 }));
  await darfNicht(ANNA, await ablage({ gegnerElo: 900 }));
  await darfNicht(ANNA, await ablage({ b: '.'.repeat(26) }));
  await darfNicht(BERT, await ablage(), 'beim anderen');
  await darf(ANNA, await ablage());
  await darf(ANNA, await ablage({ gegnerElo: 800, b: '.'.repeat(25) }), 'Wiederholung');
});
