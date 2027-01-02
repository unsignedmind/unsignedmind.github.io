// Name, Kronen, gespeicherte Partien, Fortschritt und Löschen
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { BOTPARTIE_ZEICHEN } from '../../src/online/protokoll.ts';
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
  liest,
  liestNicht,
  namenWahl,
  PID,
  TAG,
  wert,
  type Aenderung,
} from './regeln-hilfe.ts';

const K = `konto/${ANNA}`;
const GERAET = 'abcde12345';
beforeEach(legeSpielerAn);

const LEER = { nr: 0, stand: 0, tag: 0, siege: 0, raetsel: 0 };
// Bucht auf den Stand in der Datenbank
async function buchung(id: string, kronen: number, mehr = {}, uid = ANNA): Promise<Aenderung> {
  const alt = ((await wert(`konto/${uid}`)) as typeof LEER | null) ?? LEER;
  const nr = alt.nr + 1;
  return {
    [`buchungen/${uid}/${id}`]: { kronen, am: Date.now(), nr },
    [`konto/${uid}`]: { ...alt, nr, letzte: id, stand: alt.stand + kronen, ...mehr },
  };
}
const partie = (nr: number) => `p-${GERAET}-${nr}`;

test('Namen: eindeutig, in Form, mit Umlauten und nur einer je Konto', async () => {
  const D = 'dora-uid';
  const profil = (mehr = {}) => ({ [`profil/${D}`]: { name: 'Dora', seit: JETZT, ...mehr } });
  await darfNicht(D, namenWahl(D, 'ANNA'), 'vergeben');
  await darfNicht(D, { 'namen/anna': D }, 'weggenommen');
  await darfNurGanz(D, namenWahl(D, 'Dora'));
  await darfNicht(D, { ...namenWahl(D, 'Dora'), 'namen/dora2': D }, 'zwei auf einmal');
  await darfNicht(D, { 'namen/Dora': D, ...profil() }, 'groß geschrieben');
  for (const name of ['ab', 'a'.repeat(17), 'a b c', 'абв', '<b>abc'])
    await darfNicht(D, namenWahl(D, name), name);
  await darfNicht(D, { 'namen/dora': D, ...profil({ seit: 5 }) });
  await darfNicht(D, { 'namen/dora': D, ...profil({ email: 'x' }) });
  await darfNicht(null, namenWahl(D, 'Dora'));
  await darf(D, namenWahl(D, 'ÄÖÜ_äöüß-9'));
  assert.equal(await liest(null, 'namen/äöü_äöüß-9'), D);
  await darfNicht('emil-uid', namenWahl('emil-uid', 'äöÜ_ÄÖÜß-9'), 'andere Schreibweise');
  await darfNicht(D, namenWahl(D, 'Dora'), 'umbenennen');
  await darfNicht(D, { [`profil/${D}/name`]: 'Anna' });
  await darfNicht(BERT, { [`profil/${ANNA}`]: null, 'namen/anna': null }, 'fremdes Profil');
});

test('Kronen nur über Buchungen, jede einmal', async () => {
  const erste = await buchung(partie(1), 25);
  await darfNicht(BERT, erste, 'fremdes Konto');
  await darfNurGanz(ANNA, erste);
  await darfNicht(ANNA, await buchung(partie(1), 25, { stand: 26 }), 'mehr als gebucht');
  await darfNicht(ANNA, await buchung(partie(1), 25, { nr: 2 }));
  await darfNicht(ANNA, await buchung(partie(1), 5000), 'zu viel');
  await darfNicht(ANNA, await buchung('geschenk', 25));
  await darf(ANNA, erste);
  await darfNicht(ANNA, erste, 'Wiederholung');
  await darfNicht(ANNA, await buchung(partie(1), 25), 'dieselbe Kennung');
  await darfNicht(ANNA, { [`buchungen/${ANNA}/${partie(1)}`]: null }, 'Buchung löschen');
  await darfNicht(ANNA, { [`buchungen/${ANNA}`]: null });
  await darfNicht(ANNA, { [K]: null });
  await darfNicht(ANNA, { [`${K}/stand`]: 999 });
  const veraltet = await buchung(partie(3), 0);
  await darf(ANNA, await buchung(partie(2), 0));
  await darfNicht(ANNA, veraltet, 'aus altem Stand gerechnet');
  await liestNicht(BERT, K);
  await liestNicht(BERT, `buchungen/${ANNA}`);
  await liest(ANNA, K);
});

test('Kaufen: nie unter null, jede Ware einmal', async () => {
  const waren = { waren: { 'brett-ozean': true } };
  const kauf = (kronen = -150, mehr: object = waren) => buchung('w-brett-ozean', kronen, mehr);
  await darfNicht(ANNA, await kauf(), 'ohne Kronen');
  await darf(ANNA, await buchung(`g-${GERAET}`, 300));
  await darfNicht(ANNA, await buchung(partie(1), 10, waren), 'Ware ohne Kauf');
  await darfNicht(ANNA, await kauf(-150, {}), 'Kauf ohne Ware');
  await darfNicht(ANNA, await kauf(0), 'umsonst');
  await darfNicht(ANNA, await kauf(-150, { waren: { 'brett-holz': true } }), 'andere Ware');
  await darf(ANNA, await kauf());
  assert.equal(await wert(`${K}/stand`), 150);
  await darfNicht(ANNA, await kauf(), 'zweimal');
  await darf(ANNA, { [`${K}/auswahl/brett`]: 'ozean' });
  await darfNicht(ANNA, { [`${K}/auswahl/brett`]: 'x'.repeat(5000) });
  await darfNicht(ANNA, { [`${K}/auswahl/x`]: 'y' });
  await darfNicht(BERT, { [`konto/${BERT}/auswahl/brett`]: 'ozean' }, 'ohne Konto');
});

test('Online-Partien: Kronen nur als Spieler und mit Wertung', async () => {
  await beginne({}, {});
  await darfNicht(ANNA, await buchung(`o-${PID}`, 30), 'läuft noch');
  await darf(ANNA, await beenden(1, 'aufgabe'));
  await darfNicht(CARL, await buchung(`o-${PID}`, 30, {}, CARL), 'nicht dabei');
  await darf(BERT, await buchung(`o-${PID}`, 30, {}, BERT));
  await darfNicht(BERT, await buchung(`o-${PID}`, 30, {}, BERT), 'zweimal');
});

test('Rätsel bringen einmal zehn Kronen', async () => {
  await darf(ANNA, await buchung('r-20832-lang', 10));
  await darfNicht(ANNA, await buchung('r-20832-lang', 10));
  await darfNicht(ANNA, await buchung('r-20832', 50));
});

test('Gespeicherte Partien: eigene, begrenzt groß, ersetzbar', async () => {
  const ort = (nr: number) => `botpartien/${ANNA}/${GERAET}-${nr}`;
  const ablage = (nr: number, d = '{}') => ({ [ort(nr)]: { am: nr, d } });
  await darfNicht(BERT, ablage(1), 'bei jemand anderem');
  await darfNicht('ohne-profil', { [`botpartien/ohne-profil/${GERAET}-1`]: { am: 1, d: '' } });
  await darfNicht(ANNA, ablage(1, 'x'.repeat(BOTPARTIE_ZEICHEN + 1)), 'zu groß');
  await darfNicht(ANNA, { [ort(1)]: { am: 1, d: '{}', mehr: 1 } });
  await darfNicht(ANNA, { [`botpartien/${ANNA}/irgendwas`]: { am: 1, d: '{}' } });
  await darf(ANNA, ablage(1, 'x'.repeat(BOTPARTIE_ZEICHEN)));
  await darf(ANNA, ablage(2));
  await darf(ANNA, ablage(1, 'neu'), 'ersetzen');
  await darfNicht(ANNA, { [ort(1)]: null }, 'einzeln löschen');
  await darfNicht(ANNA, { [`botpartien/${ANNA}`]: null }, 'alle löschen');
  await liestNicht(BERT, `botpartien/${ANNA}`);
  const letzte = await liest(ANNA, `botpartien/${ANNA}`, '&orderBy="am"&limitToLast=1');
  assert.deepEqual(Object.keys(letzte as object), [`${GERAET}-2`]);
});

test('Statistik und Bot-Elo haben eine feste Form', async () => {
  const z = { s: 1, n: 2, r: 0, c: 0 };
  const elo = { elo: 820, best: 820, s: 1, n: 0, r: 0, verlauf: [800, 820] };
  const mitVerlauf = (x: number) => ({ 'armee-5': { ...elo, verlauf: Array(x).fill(800) } });
  for (const falsch of [
    { statistik: { text: 'x'.repeat(9999) } },
    { statistik: { elo: { ...z, s: -1 } } },
    { elo: { 'armee-8': elo } },
    { elo: mitVerlauf(51) },
    { elo: { 'armee-5': { ...elo, elo: 1e9 } } },
    { mehr: 1 },
  ])
    await darfNicht(ANNA, await buchung(partie(1), 5, falsch));
  const statistik = { elo: z, 0: z, serie: 1, best: 3 };
  await darf(ANNA, await buchung(partie(1), 5, { statistik, elo: { 'armee-5': elo } }));
  await darf(ANNA, await buchung(partie(2), 5, { elo: mitVerlauf(50) }));
});

test('Fortschritt wächst nur', async () => {
  const F = `fortschritt/${ANNA}`;
  const am = Date.now() - TAG;
  const raetsel = { am: 20832, hilfe: 1, versuch: 2 };
  await darfNicht(BERT, { [`${F}/lektionen/x`]: true });
  await darf(ANNA, {
    [`${F}/erfolge/ecke`]: { stufe: 2, am, art: 'armee', n: 5, elo: 800 },
    [`${F}/reise/armee-5`]: true,
    [`${F}/raetsel/20832-lang`]: raetsel,
    [`${F}/lektionen/springer`]: true,
    [`${F}/best/strategie`]: 7,
    [`${F}/best/0`]: 3,
  });
  for (const a of [
    { [`${F}/erfolge/ecke`]: { stufe: 1, am } },
    { [`${F}/erfolge/ecke`]: { stufe: 2, am: am + 1 } },
    { [`${F}/erfolge/ecke`]: { stufe: 4, am } },
    { [`${F}/erfolge/ecke`]: null },
    { [`${F}/reise/armee-5`]: null },
    { [`${F}/reise/mond`]: true },
    { [`${F}/raetsel/20832-lang`]: { ...raetsel, am: 20833, hilfe: 0 } },
    { [`${F}/raetsel/20832-lang`]: { ...raetsel, hilfe: 2, versuch: 1 } },
    { [`${F}/lektionen/y`]: 'x'.repeat(999) },
    { [`${F}/best/strategie`]: 6 },
    { [`${F}/mehr`]: 1 },
    { [F]: null },
  ])
    await darfNicht(ANNA, a);
  await darf(ANNA, {
    [`${F}/erfolge/ecke`]: { stufe: 3, am: am + 1, online: true },
    [`${F}/raetsel/20832-lang`]: { ...raetsel, versuch: 1 },
    [`${F}/best/strategie`]: 8,
  });
  await liestNicht(BERT, F);
});

test('Konto löschen: alles auf einmal, auch wiederholt', async () => {
  await beginne({}, {});
  await darf(ANNA, await beenden(1, 'aufgabe'));
  await darf(ANNA, await buchung(partie(1), 25));
  await darf(ANNA, {
    [`fortschritt/${ANNA}/lektionen/x`]: true,
    [`botpartien/${ANNA}/${GERAET}-1`]: { am: 1, d: '{}' },
  });
  const orte = ['profil', 'wertung', 'spieler', 'konto', 'buchungen', 'botpartien', 'fortschritt'];
  const ohneName: Aenderung = Object.fromEntries(orte.map((o) => [`${o}/${ANNA}`, null]));
  const alles = { ...ohneName, 'namen/anna': null };
  await darfNicht(BERT, alles);
  await darfNurGanz(ANNA, alles);
  await darf(ANNA, alles);
  await darf(ANNA, ohneName, 'zweiter Anlauf');
  assert.ok(await liest(BERT, `partien/${PID}`), 'bleibt beim Gegner');
  await darfNicht(ANNA, await buchung(partie(2), 25), 'zweites Gerät nach dem Löschen');
  await darf(CARL, { 'namen/carl': null, [`profil/${CARL}`]: null });
  await darf(CARL, namenWahl(CARL, 'Anna'), 'Name wieder frei');
});

test('Unbekannte Orte sind gesperrt', async () => {
  await darfNicht(ANNA, { 'neu/x': 1 });
  await darfNicht(ANNA, { [`spieler/${ANNA}/neu`]: 1 });
});
