import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';
import { BILDER, teilenZeichen } from './bilder.js';
import { erkenneSystem, teiltUeberPunkte } from './geraet.js';

// Knopf auf der Startseite und Pop-up, das zeigt, wie das Spiel als App aufs Handy kommt
const system = erkenneSystem(navigator.userAgent, navigator.maxTouchPoints);

const APP = document.title; // die Beta heißt anders
const VERSUCHE = 45; // alle zwei Sekunden

const WEGE = {
  teilen: ['teilen', 'home', 'hinzu', 'fertigIos'],
  punkte: ['punkte', 'menue', 'home', 'hinzu', 'fertigIos'],
  android: ['punkteOben', 'start', 'installieren', 'fertigAndroid'],
  direkt: ['direkt'],
  laeuft: ['laeuft'],
  fehlt: ['fehlt'],
  fertig: ['fertigAndroid'],
};

let angebot = null; // Ereignis des Browsers, mit dem er die App selbst installieren kann
let fragt = false; // die Nachfrage des Browsers ist offen
let wartet = false; // Android installiert gerade
let installiert = false;
let weg = 'teilen';
let nr = 0;

const alsApp = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// Am Computer gibt es den Knopf nur, wenn der Browser selbst installieren kann
function zeigeKnopf() {
  $('instauf').hidden = installiert || alsApp() || (system === 'pc' && !angebot);
}

const fertig = () => ({
  titel: L('Geschafft!', 'All done!'),
  text:
    system === 'pc'
      ? L(`${APP} liegt jetzt bei deinen Apps.`, `${APP} is now with your apps.`)
      : L(
          `${APP} liegt jetzt bei deinen anderen Apps. Tippe dort auf das Bild, um zu spielen.`,
          `${APP} is now with your other apps. Tap its picture there to play.`,
        ),
});

// Je Schritt Titel, Text und Hilfe, falls es auf dem eigenen Handy anders aussieht. anders führt zu einem anderen Weg.
const SCHRITTE = {
  teilen: () => ({
    titel: L('Tippe auf das Teilen-Zeichen', 'Tap the share icon'),
    text: L(
      'Je nach Browser und Version liegt es woanders: oben links, oben rechts oder unten. In Chrome ist es oben, in Safari meist unten.',
      'Where it is depends on your browser and version: top left, top right or at the bottom. In Chrome it is at the top, in Safari usually at the bottom.',
    ),
    hilfe: L('Du siehst nur drei Punkte?', 'Only see three dots?'),
    anders: 'punkte',
  }),
  punkte: () => ({
    titel: L('Tippe auf die drei Punkte', 'Tap the three dots'),
    text: L(
      'Meist ganz unten rechts. Dahinter steckt der Teilen-Knopf. Je nach Browser und Version liegt er woanders.',
      'Usually at the bottom right. The share button is behind them. Where it is depends on your browser and version.',
    ),
    hilfe:
      L('Keine Punkte da? Such dieses Zeichen: ', 'No dots? Look for this icon: ') +
      teilenZeichen(),
    anders: 'teilen',
  }),
  menue: () => ({
    titel: L('Tippe auf „Teilen“', 'Tap “Share”'),
    text: L(
      'Keine Sorge, du schickst damit nichts ab. Es öffnet sich nur eine Liste.',
      'Don’t worry, this doesn’t send anything. It only opens a list.',
    ),
  }),
  home: () => ({
    titel: L('Tippe auf „Zum Home-Bildschirm“', 'Tap “Add to Home Screen”'),
    hilfe: L(
      'Nicht zu sehen? Wische die Liste nach oben. Manchmal steht es unter „Mehr“.',
      'Can’t see it? Swipe the list up. Sometimes it is under “More”.',
    ),
  }),
  hinzu: () => ({
    titel: L('Tippe oben rechts auf „Hinzufügen“', 'Tap “Add” at the top right'),
    text: L(
      'Alles andere kannst du so lassen, wie es ist.',
      'You can leave everything else as it is.',
    ),
  }),
  punkteOben: () => ({
    titel: L('Tippe auf die drei Punkte', 'Tap the three dots'),
    text: L('Ganz oben rechts am Bildschirm.', 'At the very top right of the screen.'),
    hilfe: L(
      'Keine Punkte da? Öffne diese Seite in der App „Chrome“.',
      'No dots? Open this page in the “Chrome” app.',
    ),
  }),
  start: () => ({
    titel: L('Tippe auf „Zum Startbildschirm hinzufügen“', 'Tap “Add to Home screen”'),
    hilfe: L(
      'Bei manchen Handys heißt es „App installieren“.',
      'On some phones it is called “Install app”.',
    ),
  }),
  installieren: () => ({
    titel: L('Tippe auf „Installieren“', 'Tap “Install”'),
    text: L(
      'Danach dauert es ein paar Sekunden, bis das Spiel auf deinem Handy ist.',
      'It then takes a few seconds until the game is on your phone.',
    ),
  }),
  direkt: () => ({
    titel: L('Ein Tipp genügt', 'One tap is all it takes'),
    text: L(
      'Dein Gerät fragt noch einmal kurz nach. Danach liegt das Spiel bei deinen anderen Apps.',
      'Your device will ask you to confirm. Then the game is with your other apps.',
    ),
  }),
  laeuft: () => ({
    titel: L('Wird installiert …', 'Installing …'),
    text: L(
      `Das macht dein Handy im Hintergrund, meist dauert es weniger als eine Minute. Danach findest du „${APP}“ bei deinen Apps.`,
      `Your phone does this in the background, usually in less than a minute. Then you will find “${APP}” with your apps.`,
    ),
  }),
  fehlt: () => ({
    titel: L('Das dauert länger als sonst', 'This is taking longer than usual'),
    text: L(
      `Dein Handy hat die App noch nicht fertig installiert. Schau in ein paar Minuten bei allen Apps nach „${APP}“.`,
      `Your phone has not finished installing the app. Look for “${APP}” in the list of all apps in a few minutes.`,
    ),
    hilfe: L('Immer noch nicht da? Versuch es von Hand.', 'Still not there? Try it by hand.'),
    anders: 'android',
  }),
  fertigIos: fertig,
  fertigAndroid: () => ({
    ...fertig(),
    hilfe:
      system === 'pc'
        ? ''
        : L(
            'Nicht auf dem Startbildschirm? Wische dort nach oben, dann siehst du alle Apps.',
            'Not on your Home screen? Swipe up there to see all your apps.',
          ),
  }),
};

function zeige(neuerWeg, neueNr = 0) {
  weg = neuerWeg;
  nr = neueNr;
  const namen = WEGE[weg],
    name = namen[nr],
    letzter = nr === namen.length - 1,
    { titel, text, hilfe, anders } = SCHRITTE[name]();
  const android = weg !== 'teilen' && weg !== 'punkte';
  for (const b of document.querySelectorAll('#instwahl button'))
    b.setAttribute('aria-pressed', (b.dataset.sys === 'android') === android);
  $('instwahl').hidden = system === 'pc';
  // Am Computer passt das Bild vom Handy nicht
  $('instbild').innerHTML = BILDER[system === 'pc' ? 'direkt' : name]();
  $('instnr').textContent = letzter
    ? L('Fertig', 'Done')
    : L(`Schritt ${nr + 1} von ${namen.length - 1}`, `Step ${nr + 1} of ${namen.length - 1}`);
  $('instnr').hidden = ['direkt', 'laeuft', 'fehlt'].includes(name);
  $('insttitel').textContent = titel;
  $('insttext').textContent = text ?? '';
  $('insttext').hidden = !text;
  $('insthilfe').hidden = !hilfe;
  $('insthilfe').querySelector('span').innerHTML = hilfe ?? '';
  $('instanders').hidden = !anders;
  $('instanders').dataset.weg = anders ?? '';
  $('instanders').textContent = L('Zeig mir', 'Show me');
  $('instzurueck').hidden = nr === 0 || letzter;
  $('instweiter').textContent =
    name === 'direkt'
      ? L('Jetzt installieren', 'Install now')
      : letzter
        ? L('Alles klar', 'Got it')
        : nr === namen.length - 2
          ? L('Gemacht', 'Done')
          : L('Weiter', 'Next');
  $('instselbst').hidden = name !== 'direkt' || system === 'pc';
  $('inst').scrollTop = 0;
}

const zeigeAndroid = () => zeige(angebot ? 'direkt' : 'android');
const zeigeIphone = () => zeige(teiltUeberPunkte(navigator.userAgent) ? 'punkte' : 'teilen');

function oeffne() {
  if (!$('inst').open) $('inst').showModal();
  $('inst').scrollTop = 0; // der Fokus auf „Weiter“ kann nach unten rollen
}

// Android sagt der Seite, ob ihre App da ist, siehe related_applications im Manifest. null: nicht herauszufinden
async function istInstalliert() {
  if (!navigator.getInstalledRelatedApps) return null;
  try {
    return (await navigator.getInstalledRelatedApps()).length > 0;
  } catch {
    return null;
  }
}

const zeigtGerade = (...wege) => $('inst').open && wege.includes(weg);

// Zustimmung und „appinstalled“ heißen auf Android nur, dass Chrome die Installation in Auftrag gegeben hat. Sie läuft
// danach im Hintergrund und kann noch scheitern. Als fertig gilt sie deshalb erst, wenn die App wirklich da ist.
async function warteAufApp() {
  if (wartet) return;
  wartet = true;
  for (let i = 0; i < VERSUCHE && !installiert; i++) {
    const da = await istInstalliert();
    if (da === null) break;
    if (da) installiert = true;
    else await new Promise((weiter) => setTimeout(weiter, 2000));
  }
  wartet = false;
  if (installiert) {
    if (zeigtGerade('laeuft', 'fehlt')) zeige('fertig');
  } else if (navigator.getInstalledRelatedApps && zeigtGerade('laeuft')) zeige('fehlt');
  zeigeKnopf();
}

// Lässt den Browser nachfragen. Wer zustimmt, sieht danach, wie weit es ist.
async function installiere() {
  if (fragt) return;
  const frage = angebot;
  angebot = null; // gilt nur für eine Nachfrage
  fragt = true;
  try {
    await frage.prompt();
    const { outcome } = await frage.userChoice;
    if (outcome !== 'accepted') $('inst').close();
    else if (system === 'pc') {
      installiert = true;
      zeige('fertig');
      oeffne();
    } else {
      zeige('laeuft');
      oeffne();
      warteAufApp();
    }
  } catch {
    // Der Browser wollte doch nicht: dann von Hand
    if (system !== 'pc') {
      zeige('android');
      oeffne();
    }
  } finally {
    fragt = false;
    zeigeKnopf();
  }
}

function weiter() {
  if (WEGE[weg][nr] === 'direkt') return installiere();
  if (nr === WEGE[weg].length - 1) return $('inst').close();
  zeige(weg, nr + 1);
}

export function initInstallieren() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // sonst zeigt der Browser von sich aus einen Hinweis
    angebot = e;
    zeigeKnopf();
    // Kommt das Angebot erst, während die Anleitung offen ist, geht es ab hier mit einem Tipp
    if ($('inst').open && weg === 'android' && nr < WEGE.android.length - 1) zeige('direkt');
  });
  addEventListener('appinstalled', () => {
    angebot = null;
    if (system === 'pc') installiert = true;
    else warteAufApp();
    zeigeKnopf();
  });
  $('instauf').onclick = () => {
    if (fragt) return;
    if (wartet) {
      zeige('laeuft');
      return oeffne();
    }
    if (angebot) return installiere();
    if (system === 'ios') zeigeIphone();
    else zeige('android');
    oeffne();
  };
  $('instwahl').onclick = (e) => {
    const sys = e.target.closest('button')?.dataset.sys;
    if (sys === 'android') zeigeAndroid();
    else if (sys) zeigeIphone();
  };
  $('instx').onclick = () => $('inst').close();
  $('instzurueck').onclick = () => zeige(weg, nr - 1);
  $('instweiter').onclick = weiter;
  $('instanders').onclick = (e) => zeige(e.currentTarget.dataset.weg);
  $('instselbst').onclick = () => zeige('android');
  zeigeKnopf();
  // Schon installiert, aber im Browser geöffnet
  istInstalliert().then((da) => {
    if (!da) return;
    installiert = true;
    zeigeKnopf();
  });
}
