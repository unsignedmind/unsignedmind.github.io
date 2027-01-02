import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Routenhaken } from '../src/router.ts';
import type { Route } from '../src/state/route.ts';
import { baueBrowser } from './hilfen/browser.ts';

baueBrowser();
const fenster = new EventTarget();
const ersetzt: string[] = [];
const adresse = { hash: '' };
Object.assign(globalThis, {
  addEventListener: fenster.addEventListener.bind(fenster),
  location: adresse,
  history: {
    replaceState(_x: unknown, _t: string, hash: string) {
      ersetzt.push(hash);
      adresse.hash = hash;
    },
  },
});
const zurueckImBrowser = (hash: string) => {
  adresse.hash = hash;
  fenster.dispatchEvent(new Event('hashchange'));
};

const { ELTERN, routeLager } = await import('../src/state/route.ts');
const { raetselLager } = await import('../src/state/raetsel.ts');
const { tischLager } = await import('../src/state/tisch.ts');
const { geheUeberLink, geheZu, geheZurueck, oeffneAnleitung, starteRouter } =
  await import('../src/router.ts');

let ablauf: string[] = [];
const eigene: Partial<Record<Route, Routenhaken>> = {};
const haken = Object.fromEntries(
  Object.keys(ELTERN).map((r) => [
    r,
    {
      pruefe: () => eigene[r as Route]?.pruefe?.() ?? null,
      betrete: (vorher: string) => void ablauf.push(`+${r}<${vorher}`),
      danach: () => void ablauf.push(`!${r}`),
      verlasse: () => void (ablauf.includes('-' + r) || ablauf.push('-' + r)),
      ...(r === 'erfolge' && { zurueck: () => 'partie' }),
    } as Routenhaken,
  ]),
) as Record<Route, Routenhaken>;
starteRouter(haken);

const lies = () => routeLager.lies();
beforeEach(() => {
  routeLager.zuruecksetzen();
  adresse.hash = '';
  for (const r of Object.keys(eigene)) delete eigene[r as Route];
  geheZu('menue', true);
  ablauf = [];
  ersetzt.length = 0;
});

test('Beim Start: kein Fokus, keine Animation', () => {
  const { route, nr, fokus, richtung, leiste } = lies();
  assert.deepEqual([route, nr, fokus, richtung, leiste], ['menue', 1, false, null, true]);
});

test('Jede Route ist erreichbar, Unbekanntes führt ins Menü', () => {
  for (const r of Object.keys(ELTERN)) {
    geheZu(r);
    assert.equal(lies().route, r);
    assert.equal(adresse.hash.replace('#', ''), r);
  }
  for (const r of ['constructor', 'toString', '', 'gibtsnicht']) {
    geheZu(r);
    assert.equal(lies().route, 'menue');
  }
});

test('Haken laufen in fester Reihenfolge, Nachbarn werden mit gefüllt', () => {
  geheZu('einrichten');
  assert.deepEqual(ablauf.slice(-2), ['+einrichten<menue', '!einrichten']);
  assert.ok(ablauf.includes('-partie') && !ablauf.includes('-einrichten'));
  ablauf = [];
  geheZu('menue');
  assert.deepEqual(
    ablauf.filter((x) => x[0] === '+'),
    ['menue', 'shop', 'raetsel', 'profil', 'einstellungen'].map((r) => `+${r}<einrichten`),
  );
  ablauf = [];
  geheZu('shop');
  assert.deepEqual(
    ablauf.filter((x) => x[0] === '+'),
    ['+shop<menue'],
  );
});

test('pruefe leitet um oder bricht ab', () => {
  eigene.ware = { pruefe: () => 'shop' };
  geheZu('ware');
  assert.equal(lies().route, 'shop');
  eigene.partie = { pruefe: () => false };
  geheZu('partie');
  assert.equal(lies().route, 'shop');
});

test('Richtung, Leiste und Adresse', () => {
  geheZu('einrichten');
  assert.deepEqual([lies().richtung, lies().leiste, lies().fokus], ['vor', false, true]);
  geheZurueck();
  assert.deepEqual([lies().route, lies().richtung, lies().leiste], ['menue', 'rueck', true]);
  geheZu('profil');
  assert.deepEqual([lies().richtung, lies().tab, ersetzt], [null, 'profil', ['#profil']]);
  geheZu('partien');
  assert.deepEqual([lies().leiste, lies().tab], [true, 'profil']);
  const { nr } = lies();
  geheZu('partien');
  assert.equal(lies().nr, nr);
  zurueckImBrowser('#profil');
  assert.equal(lies().route, 'profil');
});

test('Zurück aus Anleitung, Archiv und Erfolgen', async () => {
  geheZu('partie');
  oeffneAnleitung();
  assert.deepEqual([lies().route, lies().leiste], ['regeln', false]);
  geheZurueck();
  assert.equal(lies().route, 'partie');
  oeffneAnleitung();
  geheUeberLink('regeln');
  geheZurueck();
  assert.equal(lies().route, 'menue');

  const { rueckblickLager } = await import('../src/state/rueckblick.ts');
  geheZu('partien');
  rueckblickLager.setze({ r: { archiv: 5 } as never });
  geheZu('rueckblick');
  geheZurueck();
  assert.deepEqual([lies().route, lies().richtung], ['partien', 'rueck']);
  rueckblickLager.zuruecksetzen();
  geheZu('rueckblick');
  geheZurueck();
  assert.equal(lies().route, 'partie');
  geheZu('erfolge');
  geheZurueck();
  assert.equal(lies().route, 'partie');
});

test('Ein Wechsel leert die Auswahl in Partie und Rätsel', () => {
  tischLager.setze({ auswahl: 3, bewegung: { nr: 1, to: 2, d: null } });
  raetselLager.setze({ wahl: { auswahl: 4, blick: null } });
  geheZu('partie');
  assert.equal(tischLager.lies().auswahl, null);
  assert.equal(tischLager.lies().bewegung, null);
  assert.equal(raetselLager.lies().wahl.auswahl, null);
});
