// Solange Firebase nicht eingerichtet ist, bleibt alles wie ohne Online
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baueBrowser } from './hilfen/browser.ts';

delete process.env.VITE_EMULATOR_DATENBANK;
baueBrowser();
const adresse = new URL('https://unsignedmind.github.io/infinity-chess-react-beta/?einladung=T7K4');
Object.assign(globalThis, {
  location: adresse,
  history: {
    replaceState: (_x: unknown, _t: string, url: URL | string) =>
      void (adresse.href = new URL(url, adresse).href),
  },
  document: { hidden: false, addEventListener() {} },
});
const { istOnlineVerfuegbar } = await import('../src/online/konfig.ts');
const { dialogLager } = await import('../src/state/dialog.ts');
const { uebernimmEinladungslink } = await import('../src/features/lobby/ablauf.ts');
const { beitretenHaken, einladungHaken } = await import('../src/features/lobby/route.ts');

test('Ohne Firebase erklärt ein Link, warum nichts geschieht, und das Menü bleibt', () => {
  const an = istOnlineVerfuegbar(); // ab dem Eintragen der Konfiguration gilt das Gegenteil
  assert.equal(uebernimmEinladungslink(), an);
  assert.equal(adresse.search, '');
  assert.equal(!!dialogLager.lies().offen.frage, !an);
  assert.equal(beitretenHaken.pruefe?.(), an ? null : 'menue');
  assert.equal(einladungHaken.pruefe?.(), 'menue'); // ohne offene Einladung immer
});
