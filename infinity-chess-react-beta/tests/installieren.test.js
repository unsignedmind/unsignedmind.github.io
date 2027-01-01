import assert from 'node:assert/strict';
import { test } from 'node:test';
import { erkenneSystem, teiltUeberPunkte } from '../src/lib/geraet.js';
import { dialogLager, istOffen } from '../src/state/dialog.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15';
const SAFARI_26 = `${IPHONE} (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1`;
const SAFARI_18 = `${IPHONE} (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1`;
const CHROME_IOS = `${IPHONE} (KHTML, like Gecko) CriOS/141.0.0.0 Mobile/15E148 Safari/604.1`;
const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

test('Das Gerät wird erkannt, auch ein iPad, das sich als Mac ausgibt', () => {
  assert.equal(erkenneSystem(SAFARI_26, 5), 'ios');
  assert.equal(erkenneSystem(CHROME_IOS, 5), 'ios');
  assert.equal(erkenneSystem(ANDROID, 5), 'android');
  assert.equal(erkenneSystem(MAC, 5), 'ios');
  assert.equal(erkenneSystem(MAC, 0), 'pc');
});

test('Nur neues Safari beginnt mit den drei Punkten', () => {
  assert.ok(teiltUeberPunkte(SAFARI_26));
  assert.ok(!teiltUeberPunkte(SAFARI_18));
  assert.ok(!teiltUeberPunkte(CHROME_IOS));
});

// ---- Ablauf mit nachgestelltem Browser
let nr = 0;
async function starte({
  kennung = ANDROID,
  finger = 5,
  installiert = () => false,
  appliste = true,
} = {}) {
  const fenster = new EventTarget();
  Object.assign(globalThis, {
    addEventListener: fenster.addEventListener.bind(fenster),
    matchMedia: () => ({ matches: false }),
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: {
      userAgent: kennung,
      maxTouchPoints: finger,
      language: 'de',
      ...(appliste && { getInstalledRelatedApps: async () => (installiert() ? [{}] : []) }),
    },
    configurable: true,
  });
  dialogLager.zuruecksetzen();
  const m = await import(`../src/features/installieren/installieren.ts?${nr++}`);
  m.starteInstallieren();
  await ruhe();
  const biete = (outcome) => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.gefragt = 0;
    e.prompt = async () => {
      e.gefragt++;
      if (outcome === 'fehler') throw new Error('nein');
    };
    e.userChoice = Promise.resolve({ outcome });
    fenster.dispatchEvent(e);
    return e;
  };
  return {
    m,
    biete,
    fenster,
    weg: () => m.installLager.lies().weg,
    bietetAn: () => m.bietetAn(m.installLager.lies()),
  };
}
const ruhe = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

test('Von Hand führt jeder Weg Schritt für Schritt bis „Fertig“ und schließt dann', async () => {
  for (const [kennung, weg, schritte] of [
    [SAFARI_18, 'teilen', 4],
    [SAFARI_26, 'punkte', 5],
    [ANDROID, 'android', 4],
  ]) {
    const { m, weg: jetzt } = await starte({ kennung });
    m.oeffneAnleitung();
    assert.equal(jetzt(), weg);
    for (let i = 1; i < schritte; i++) m.weiter();
    assert.ok(m.standort(m.installLager.lies()).letzter);
    assert.ok(istOffen('inst'));
    m.weiter();
    assert.ok(!istOffen('inst'));
  }
});

test('Verfällt das Angebot, während „Jetzt installieren“ dasteht, geht es von Hand weiter', async () => {
  const { m, biete, fenster, weg } = await starte({ kennung: ANDROID });
  m.oeffneAnleitung();
  const angebot = biete('accepted');
  assert.equal(weg(), 'direkt');
  fenster.dispatchEvent(new Event('appinstalled'));
  m.weiter();
  await ruhe();
  assert.equal(angebot.gefragt, 0);
  assert.equal(weg(), 'android');
});

test('Am Computer gibt es den Knopf nur mit einem Angebot, nach der Installation keinen mehr', async () => {
  const { m, biete, bietetAn, weg } = await starte({ kennung: MAC, finger: 0 });
  assert.ok(!bietetAn());
  assert.ok(biete('accepted').defaultPrevented);
  assert.ok(bietetAn());
  m.oeffneAnleitung();
  await ruhe();
  assert.equal(weg(), 'fertig');
  assert.ok(istOffen('inst'));
  assert.ok(!bietetAn());
});

test('Android gilt erst als fertig, wenn die App wirklich da ist', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let da = false;
  const { m, biete, weg, bietetAn } = await starte({ installiert: () => da });
  biete('accepted');
  m.oeffneAnleitung();
  await ruhe();
  assert.equal(weg(), 'laeuft');
  da = true;
  t.mock.timers.tick(2000);
  await ruhe();
  assert.equal(weg(), 'fertig');
  assert.ok(!bietetAn());
});

test('Kommt die App nicht an, sagt es das nach 90 Sekunden und bietet den Weg von Hand an', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { m, biete, weg, bietetAn } = await starte();
  biete('accepted');
  m.oeffneAnleitung();
  await ruhe();
  for (let i = 0; i < 45; i++) {
    assert.equal(weg(), 'laeuft');
    t.mock.timers.tick(2000);
    await ruhe();
  }
  assert.equal(weg(), 'fehlt');
  assert.ok(bietetAn());
});

test('Ein Doppeltipp fragt nur einmal, Ablehnen schließt, ein Fehler führt zum Weg von Hand', async () => {
  const { m, biete } = await starte();
  const angebot = biete('dismissed');
  m.oeffneAnleitung();
  m.oeffneAnleitung();
  await ruhe();
  assert.equal(angebot.gefragt, 1);
  assert.ok(!istOffen('inst'));
  const zweites = await starte();
  zweites.biete('fehler');
  zweites.m.oeffneAnleitung();
  await ruhe();
  assert.equal(zweites.weg(), 'android');
  assert.ok(istOffen('inst'));
});

test('Ein spätes Angebot kürzt die offene Anleitung ab, aber nicht beim letzten Schritt', async () => {
  const { m, biete, weg } = await starte();
  m.oeffneAnleitung();
  biete('accepted');
  assert.equal(weg(), 'direkt');
  m.zeigeWeg('android', 3);
  biete('accepted');
  assert.equal(weg(), 'android');
});

test('Zu jedem Schritt gibt es Text und Bild', async () => {
  const { SCHRITTE } = await import('../src/features/installieren/schritte.ts');
  const { BILDER } = await import('../src/features/installieren/bilder.ts');
  assert.deepEqual(Object.keys(SCHRITTE).sort(), Object.keys(BILDER).sort());
  for (const [name, text] of Object.entries(SCHRITTE)) {
    assert.ok(text().titel);
    assert.doesNotMatch(BILDER[name](), /undefined|NaN|<svg/);
  }
});
