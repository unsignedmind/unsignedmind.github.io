// Partien: wer erstellt, beitritt, zieht und was niemand darf
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { anfangsstand, GUELTIG, standNach } from '../../src/online/protokoll.ts';
import type { Kopf } from '../../src/state/online.ts';
import {
  ANNA,
  beenden,
  beginne,
  beitreten,
  BERT,
  CARL,
  CODE,
  darf,
  darfNicht,
  darfNurGanz,
  erstellen,
  JETZT,
  kopf,
  legeSpielerAn,
  liest,
  liestNicht,
  PID,
  setze,
  TAG,
  wert,
  ziehen,
} from './regeln-hilfe.ts';

const P = `partien/${PID}`;
const ZWEITE = '-Zweite_000000000000';
const DRITTE = '-Dritte_000000000000';
beforeEach(legeSpielerAn);

test('Erstellen, ansehen, beitreten', async () => {
  const k = kopf();
  await darfNicht(null, erstellen(k), 'ohne Anmeldung');
  await darfNicht(BERT, erstellen(k), 'im Namen eines anderen');
  await darf(ANNA, erstellen(k));
  assert.equal(((await liest(null, `einladungen/${CODE}`)) as { pid: string }).pid, PID);
  assert.equal(((await liest(null, `${P}/kopf`)) as Kopf).von, ANNA);
  assert.equal(await liest(null, `profil/${ANNA}/name`), 'Anna');
  await darfNicht(ANNA, beitreten(k, ANNA), 'eigene Partie');
  await liestNicht(BERT, P);
  await darf(BERT, beitreten(k));
  await liest(ANNA, P);
  await liest(BERT, P);
  assert.equal(await wert(`einladungen/${CODE}`), null);
  await darfNicht(CARL, beitreten(k, CARL), 'schon voll');
  await darfNicht(CARL, { [`${P}/gast`]: CARL });
});

test('Niemand listet etwas auf oder liest Fremdes', async () => {
  await beginne();
  const listen = [
    '',
    'einladungen',
    'partien',
    'profil',
    'namen',
    'wertung',
    'spieler',
    'verdeckt',
  ];
  for (const uid of [null, CARL]) for (const pfad of [...listen, P]) await liestNicht(uid, pfad);
  await liestNicht(BERT, 'einladungen');
  await liestNicht(CARL, `${P}/stand`);
  await liestNicht(BERT, `spieler/${ANNA}`);
  await liestNicht(null, `wertung/${ANNA}`);
  await liest(CARL, `wertung/${ANNA}`);
});

test('Erstellen nur ganz und in Form', async () => {
  const falsch: [string, Record<string, unknown>][] = [
    ['Modus', { art: 'blitz' }],
    ['Brett', { n: 8 }],
    ['halbes Brett', { n: 5.5 }],
    ['Anfang', { start: 2 }],
    ['Zeit', { zeit: -1 }],
    ['alt', { erstellt: 5 }],
    ['gilt zu lange', { bis: Date.now() + GUELTIG + 10 * 60_000 }],
    ['schon vorbei', { bis: Date.now() - 1000 }],
    ['Code', { code: 'ab2c' }],
    ['Stellung ohne Zufall', { b: '.'.repeat(25) }],
    ['Zufall ohne Stellung', { art: 'zufall' }],
    ['Stellung zu lang', { art: 'zufall', b: '.'.repeat(26) }],
    ['Sonder ohne Felder', { art: 'sonder' }],
    ['Felder zu viele', { art: 'sonder', felder: '1,2,3,4,5' }],
    ['Unbekanntes', { bild: 'x' }],
    ['riesig', { zeit: 'x'.repeat(5000) }],
  ];
  for (const [was, k] of falsch) await darfNicht(ANNA, erstellen({ ...kopf(), ...k }), was);
  await darfNurGanz(ANNA, erstellen());
  await darfNicht(ANNA, erstellen(kopf(), 'kurz'), 'pid');
  await darfNicht('ohne-profil', erstellen(kopf({ von: 'ohne-profil' })), 'ohne Profil');
  await darf(ANNA, erstellen(kopf({ art: 'zufall', b: 'PNBRQ...............pnbrq' })));
  const sonder = kopf({ art: 'sonder', n: 6, felder: '1,2,30,4,5', code: 'ZZZZ' });
  await darf(ANNA, erstellen(sonder, ZWEITE));
  await darfNicht(ANNA, { [`${P}/kopf/start`]: 1 }, 'Kopf ändern');
  await darfNicht(ANNA, { [`${P}/kopf/b`]: null }, 'Kopf kürzen');
});

test('Codes: vergeben, abgelaufen, fremd', async () => {
  await darf(ANNA, erstellen());
  const von = kopf({ von: BERT });
  await darfNicht(BERT, erstellen(von, ZWEITE), 'noch vergeben');
  await darfNicht(BERT, { [`einladungen/${CODE}`]: null }, 'fremde Einladung löschen');
  await darfNicht(BERT, { 'einladungen/QQQQ': { pid: PID, von: BERT, bis: Date.now() + TAG } });
  const alt = Date.now() - 1000;
  await setze({ [`einladungen/${CODE}/bis`]: alt, [`${P}/kopf/bis`]: alt });
  await darfNicht(BERT, beitreten(), 'abgelaufen');
  await darf(BERT, erstellen(von, ZWEITE));
  await darfNicht(ANNA, { [`einladungen/${CODE}`]: null }, 'gehört jetzt Bert');
});

test('Beitreten nur ganz', async () => {
  const k = kopf();
  await darf(ANNA, erstellen(k));
  const a = beitreten(k);
  await darfNurGanz(BERT, a);
  await darfNicht(BERT, { ...a, [`${P}/stand`]: { ...anfangsstand(k, JETZT), h1: 1 } }, 'Stand');
  await darfNicht(BERT, { ...a, [`${P}/gast`]: CARL }, 'für einen anderen');
  await darfNicht('ohne-profil', beitreten(k, 'ohne-profil'));
});

test('Zurückziehen, solange niemand da ist', async () => {
  const ohneVerdeckt = {
    [P]: null,
    [`spieler/${ANNA}/laufend/${PID}`]: null,
    [`einladungen/${CODE}`]: null,
  };
  const weg = { ...ohneVerdeckt, [`verdeckt/${PID}/0`]: null };
  await darf(ANNA, erstellen(kopf({ art: 'armee' })));
  await darf(ANNA, {
    [`verdeckt/${PID}/0`]: { zahl: 3, h: { t1: 3, t2: 0, t3: 0, t4: 0, t5: 0 } },
    [`${P}/bereit/0`]: JETZT,
  });
  await darfNicht(BERT, weg);
  await darfNicht(ANNA, ohneVerdeckt, 'Armee bliebe übrig');
  await darfNicht(ANNA, { [`verdeckt/${PID}/0`]: null }, 'Armee zurücknehmen');
  await darf(ANNA, weg);
  assert.equal(await wert('partien'), null);
  assert.equal(await wert('verdeckt'), null);
  await darf(ANNA, erstellen());
  await darf(BERT, beitreten());
  await darfNicht(ANNA, { [P]: null, [`spieler/${ANNA}/laufend/${PID}`]: null }, 'zu spät');
});

test('Eine ganze Aufstellung und die ersten Züge, beide Anfänge', async () => {
  for (const start of [0, 1] as const) {
    await legeSpielerAn();
    let s = anfangsstand(await beginne({ start }), 0);
    for (let i = 0; i < 15; i++) {
      const [dran, wartet] = s.dran ? [BERT, ANNA] : [ANNA, BERT];
      const setzt = s.h0 + s.h1 > 0;
      const zug = setzt ? `1@${i}` : `${i}-${i + 1}`;
      await darfNicht(wartet, ziehen(s, zug, start), 'außer der Reihe');
      await darfNicht(CARL, ziehen(s, zug, start), 'fremd');
      await darfNicht(dran, ziehen(s, setzt ? '3-4' : '1@3', start), 'falsche Art Zug');
      await darf(dran, ziehen(s, zug, start));
      s = standNach(s, start, 0);
    }
    assert.ok(s.h0 + s.h1 === 0 && s.n === 15);
  }
});

test('Züge und Stand lassen sich nicht fälschen', async () => {
  let s = anfangsstand(await beginne(), 0);
  await darf(BERT, ziehen(s, '1@3'));
  s = standNach(s, 0, 0);
  await darfNicht(BERT, { [`${P}/zuege/0`]: '1@4' }, 'geändert');
  await darfNicht(BERT, { [`${P}/zuege/0`]: null }, 'gelöscht');
  await darfNicht(ANNA, { [`${P}/zuege`]: null }, 'alle gelöscht');
  await darfNurGanz(ANNA, ziehen(s, '1@4'));
  await darfNicht(ANNA, { [`${P}/stand`]: null });
  await darfNicht(ANNA, { [`${P}/stand/seit`]: JETZT }, 'Uhr neu starten');
  await darfNicht(ANNA, { ...ziehen(s, '1@4'), [`${P}/zuege/2`]: '1@5' }, 'zwei auf einmal');
  for (const falsch of ['6@1', '1@123', 'x', '', 5, 'x'.repeat(9999)])
    await darfNicht(ANNA, { ...ziehen(s, '1@4'), [`${P}/zuege/1`]: falsch });
  const neu = standNach(s, 0, JETZT);
  const faelschungen: Record<string, unknown>[] = [
    { dran: 0 },
    { h0: 5 },
    { h1: 0 },
    { z0: 7 },
    { n: 3 },
    { seit: 5 },
    { h0: null },
    { x: 1 },
  ];
  for (const mehr of faelschungen)
    await darfNicht(ANNA, { ...ziehen(s, '1@4'), [`${P}/stand`]: { ...neu, ...mehr } });
  const einzeln = Object.fromEntries(Object.entries(neu).map(([f, x]) => [`${P}/stand/${f}`, x]));
  await darfNicht(ANNA, { [`${P}/zuege/1`]: '1@4', ...einzeln, [`${P}/stand/h1`]: null });
  await darf(ANNA, ziehen(s, '1@4'));
});

const leer = '.'.repeat(15);
const VERDECKTES = {
  armee: {
    zahlen: [5, 7],
    meins: { zahl: 5, h: { t1: 2, t2: 1, t3: 1, t4: 1, t5: 0 } },
    seins: { zahl: 7, h: { t1: 6, t2: 1, t3: 0, t4: 0, t5: 0 } },
    falsch: [
      { zahl: 7, h: { t1: 0, t2: 0, t3: 0, t4: 0, t5: 7 } }, // zu teuer
      { zahl: 3, h: { t1: 6, t2: 1, t3: 0, t4: 0, t5: 0 } },
      { zahl: 8, h: { t1: 8, t2: 0, t3: 0, t4: 0, t5: 0 } },
      { zahl: 4, h: { t1: 5, t2: -1, t3: 0, t4: 0, t5: 0 } },
      { zahl: 2, h: { t1: 2, t2: 0, t3: 0, t4: 0, t5: 0 } },
      { zahl: 7 },
    ],
  },
  blind: {
    zahlen: [0, 0],
    meins: { zahl: 5, b: `${leer}PPNBR.....` },
    seins: { zahl: 6, b: `pppnbr....${leer}` },
    falsch: [
      { zahl: 6, b: `PPPNBR....${leer}` }, // fremde Farbe
      { zahl: 6, b: `pppnb.....r${leer.slice(1)}` }, // fremde Hälfte
      { zahl: 7, b: `pppnbrq...${leer}` },
      { zahl: 5, b: `pppnbr....${leer}` },
      { zahl: 6, b: 'pppnbr' },
      { zahl: 6 },
    ],
  },
} as const;
for (const art of ['armee', 'blind'] as const)
  test(`Verdecktes bleibt verdeckt: ${art}`, async () => {
    const k = await beginne({ art });
    const V = `verdeckt/${PID}`;
    const { zahlen, meins, seins, falsch } = VERDECKTES[art];
    const reicheEin = (s: 0 | 1, v: unknown) => ({ [`${V}/${s}`]: v, [`${P}/bereit/${s}`]: JETZT });
    const auf = anfangsstand(k, JETZT, zahlen);
    await darfNurGanz(ANNA, reicheEin(0, meins));
    await darfNicht(BERT, reicheEin(0, meins), 'für den anderen');
    await darf(ANNA, reicheEin(0, meins));
    await liest(ANNA, `${V}/0`);
    await liestNicht(BERT, `${V}/0`);
    await liestNicht(BERT, V);
    await darfNicht(BERT, { [`${P}/stand`]: auf }, 'zu früh aufgedeckt');
    await darfNicht(BERT, { [`${P}/bereit/1`]: JETZT }, 'bereit nur zum Spicken');
    await darfNicht(ANNA, reicheEin(0, meins), 'noch einmal');
    await darfNicht(ANNA, { [`${V}/0/zahl`]: 4 });
    for (const v of falsch) await darfNicht(BERT, reicheEin(1, v));
    await darf(BERT, reicheEin(1, seins));
    assert.deepEqual(await liest(BERT, `${V}/0`), meins);
    await liest(ANNA, `${V}/1`);
    await liestNicht(CARL, `${V}/0`);
    await darfNicht(CARL, { [`${P}/stand`]: auf });
    await darfNicht(BERT, { [`${P}/stand`]: { ...auf, h0: auf.h0 + 1 } });
    await darf(BERT, { [`${P}/stand`]: auf });
    await darfNicht(ANNA, { [`${P}/stand`]: auf }, 'zweites Aufdecken');
  });

test('Remis bieten und ablehnen', async () => {
  await beginne({}, {});
  const R = `${P}/remis`;
  await darfNicht(BERT, { [R]: { von: 0, bei: 20 } }, 'im Namen des anderen');
  await darfNicht(ANNA, { [R]: { von: 0, bei: 25 } }, 'für später');
  await darfNicht(ANNA, { [R]: { von: 0, bei: 20, nein: true } });
  await darf(ANNA, { [R]: { von: 0, bei: 20 } });
  await darfNicht(ANNA, { [R]: { von: 0, bei: 20 } }, 'zweimal');
  await darfNicht(ANNA, { [`${R}/nein`]: true }, 'selbst abgelehnt');
  await darf(BERT, { [`${R}/nein`]: true });
  await darfNicht(BERT, { [`${R}/nein`]: null });
  await darfNicht(ANNA, { [R]: { von: 0, bei: 20 } }, 'nach dem Nein');
  await darfNicht(BERT, await beenden(-1, 'einigung'), 'nach dem Nein annehmen');
  await darf(BERT, { [R]: { von: 1, bei: 20 } });
});

test('Revanche und Angebote', async () => {
  await beginne({}, {});
  const k = kopf({ von: BERT, fuer: ANNA, vorige: PID });
  const umgekehrt = { ...k, von: ANNA, fuer: BERT };
  await darfNicht(BERT, erstellen(k, ZWEITE), 'vor dem Ende');
  await darf(ANNA, await beenden(1, 'aufgabe'));
  await darfNicht(CARL, erstellen({ ...k, von: CARL }, ZWEITE), 'fremd');
  await darfNicht(BERT, erstellen({ ...k, fuer: CARL }, ZWEITE), 'an Unbeteiligte');
  await darfNurGanz(BERT, erstellen(k, ZWEITE));
  await darf(BERT, erstellen(k, ZWEITE));
  await darfNicht(ANNA, erstellen(umgekehrt, DRITTE), 'gibt es schon');
  await darfNicht(CARL, beitreten(k, CARL, ZWEITE), 'nicht eingeladen');
  const weg = { [`partien/${ZWEITE}`]: null, [`spieler/${ANNA}/angebote/${ZWEITE}`]: null };
  await darfNicht(CARL, weg);
  await darfNicht(BERT, { [`partien/${ZWEITE}`]: null }, 'Angebot bliebe übrig');
  await darf(ANNA, weg, 'ablehnen');
  await darf(ANNA, erstellen(umgekehrt, DRITTE), 'neu nach der Ablehnung');
  await darf(BERT, beitreten(umgekehrt, BERT, DRITTE));
  await darfNicht(BERT, erstellen(k, ZWEITE), 'läuft schon');
  await darfNicht(CARL, { [`spieler/${ANNA}/angebote/${PID}`]: { von: CARL, am: JETZT } });
});
