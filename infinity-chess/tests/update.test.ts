import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { baueBrowser } from './hilfen/browser.ts';

class Arbeiter extends EventTarget {
  state = 'installing';
  nachrichten: string[] = [];
  postMessage(x: string) {
    this.nachrichten.push(x);
  }
  wird(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}
class Anmeldung extends EventTarget {
  waiting: Arbeiter | null = null;
  installing: Arbeiter | null = null;
  suchen = 0;
  offline = false;
  async update() {
    this.suchen++;
    if (this.offline) throw new Error('offline');
  }
  findet() {
    const neu = new Arbeiter();
    this.installing = neu;
    this.dispatchEvent(new Event('updatefound'));
    return neu;
  }
  istBereit(neu: Arbeiter) {
    this.installing = null;
    this.waiting = neu;
    neu.wird('installed');
  }
}

let reg: Anmeldung;
let sw: EventTarget & { controller: object | null; register(): Promise<Anmeldung> };
let seite: EventTarget & { hidden: boolean };
let geladen: number;
let nr = 0;
const ruhe = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

// Jeder Test bekommt ein frisches Modul
async function starte({ controller = true, adresse = '?sw', scheitert = false } = {}) {
  baueBrowser();
  reg = new Anmeldung();
  geladen = 0;
  sw = Object.assign(new EventTarget(), {
    controller: controller ? {} : null,
    register: async () => {
      if (scheitert) throw new Error('verboten');
      return reg;
    },
  });
  seite = Object.assign(new EventTarget(), { hidden: false });
  Object.defineProperty(globalThis, 'navigator', {
    value: { serviceWorker: sw, language: 'de' },
    configurable: true,
  });
  Object.assign(globalThis, {
    document: seite,
    location: { hostname: 'localhost', search: adresse, reload: () => void geladen++ },
  });
  const m = (await import(
    `../src/features/update/update.ts?${nr++}`
  )) as typeof import('../src/features/update/update.ts');
  await m.starteUpdate();
  await ruhe();
  return m;
}

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1e12 }));
afterEach(() => mock.timers.reset());

test('Lokal läuft kein Service Worker, der Suchknopf verschwindet', async () => {
  const m = await starte({ adresse: '' });
  assert.equal(m.updateLager.lies().moeglich, false);
  assert.equal(reg.suchen, 0);
});

test('Die erste Installation ist kein Update und lädt nicht neu', async () => {
  const m = await starte({ controller: false });
  reg.istBereit(reg.findet());
  assert.equal(m.updateLager.lies().hinweis, false);
  sw.controller = {};
  sw.dispatchEvent(new Event('controllerchange'));
  assert.equal(geladen, 0);
});

test('Eine neue Version meldet sich erst fertig geladen und wird erst auf Knopfdruck aktiv', async () => {
  const m = await starte();
  const neu = reg.findet();
  assert.equal(m.updateLager.lies().hinweis, false);
  reg.istBereit(neu);
  assert.equal(m.updateLager.lies().hinweis, true);
  assert.deepEqual(neu.nachrichten, []);
  m.aktualisiere();
  assert.deepEqual(neu.nachrichten, ['aktivieren']);
  assert.equal(geladen, 0);
  sw.dispatchEvent(new Event('controllerchange'));
  assert.equal(geladen, 1);
});

test('Bleibt der Wechsel aus, lädt die Seite nach vier Sekunden trotzdem neu', async () => {
  const m = await starte();
  reg.istBereit(reg.findet());
  m.aktualisiere();
  mock.timers.tick(3999);
  assert.equal(geladen, 0);
  mock.timers.tick(1);
  assert.equal(geladen, 1);
});

test('„Später“ gilt für diese Version, bis jemand selbst sucht', async () => {
  const m = await starte();
  const neu = reg.findet();
  reg.istBereit(neu);
  m.verschiebeUpdate();
  neu.wird('installed');
  assert.equal(m.updateLager.lies().hinweis, false);
  await m.sucheUpdate();
  assert.equal(m.updateLager.lies().hinweis, true);
  assert.equal(m.updateLager.lies().meldung, 'gefunden');
  m.verschiebeUpdate();
  reg.istBereit(reg.findet()); // noch neuere
  assert.equal(m.updateLager.lies().hinweis, true);
});

test('Aktualisiert ein anderer Tab, verschwindet hier nur der Hinweis', async () => {
  const m = await starte();
  reg.istBereit(reg.findet());
  sw.dispatchEvent(new Event('controllerchange'));
  assert.equal(m.updateLager.lies().hinweis, false);
  assert.equal(geladen, 0);
});

test('Die Suche meldet ihr Ergebnis für vier Sekunden', async () => {
  const m = await starte();
  const meldung = () => m.updateLager.lies().meldung;
  const suche = m.sucheUpdate();
  assert.equal(meldung(), 'sucht');
  await suche;
  assert.equal(meldung(), 'aktuell');
  mock.timers.tick(4000);
  assert.equal(meldung(), null);
  reg.offline = true;
  await m.sucheUpdate();
  assert.equal(meldung(), 'offline');
  reg.offline = false;
  reg.findet();
  await m.sucheUpdate();
  assert.equal(meldung(), 'laedt');
});

test('Ohne Registrierung läuft alles weiter, nur die Suche geht nicht', async () => {
  const m = await starte({ scheitert: true });
  await m.sucheUpdate();
  assert.equal(m.updateLager.lies().meldung, 'gesperrt');
});

test('Still gesucht wird beim Zurückkommen, höchstens einmal je Minute', async () => {
  await starte();
  assert.equal(reg.suchen, 1);
  const zeigeDich = () => seite.dispatchEvent(new Event('visibilitychange'));
  zeigeDich();
  assert.equal(reg.suchen, 1);
  mock.timers.tick(60_001);
  seite.hidden = true;
  zeigeDich();
  assert.equal(reg.suchen, 1);
  seite.hidden = false;
  zeigeDich();
  assert.equal(reg.suchen, 2);
  mock.timers.tick(900_000);
  assert.equal(reg.suchen, 3);
});
