// Texte der Anleitung zum Installieren
import { L } from '../../i18n/sprache.ts';
import { FASSUNG } from '../../lib/fassung.ts';
import { system, type Schritt, type Weg } from './installieren.ts';

export interface Anleitung {
  readonly titel: string;
  readonly text?: string;
  readonly hilfe?: string; // falls es auf dem eigenen Handy anders aussieht
  readonly zeichen?: boolean; // hinter der Hilfe steht das Teilen-Zeichen
  readonly anders?: Weg; // dorthin führt „Zeig mir“
}

const fertig = (): Anleitung => ({
  titel: L('Geschafft!', 'All done!'),
  text:
    system() === 'pc'
      ? L(`${FASSUNG.name} liegt jetzt bei deinen Apps.`, `${FASSUNG.name} is now with your apps.`)
      : L(
          `${FASSUNG.name} liegt jetzt bei deinen anderen Apps. Tippe dort auf das Bild, um zu spielen.`,
          `${FASSUNG.name} is now with your other apps. Tap its picture there to play.`,
        ),
});

export const SCHRITTE: Readonly<Record<Schritt, () => Anleitung>> = {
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
    hilfe: L('Keine Punkte da? Such dieses Zeichen: ', 'No dots? Look for this icon: '),
    zeichen: true,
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
      `Das macht dein Handy im Hintergrund, meist dauert es weniger als eine Minute. Danach findest du „${FASSUNG.name}“ bei deinen Apps.`,
      `Your phone does this in the background, usually in less than a minute. Then you will find “${FASSUNG.name}” with your apps.`,
    ),
  }),
  fehlt: () => ({
    titel: L('Das dauert länger als sonst', 'This is taking longer than usual'),
    text: L(
      `Dein Handy hat die App noch nicht fertig installiert. Schau in ein paar Minuten bei allen Apps nach „${FASSUNG.name}“.`,
      `Your phone has not finished installing the app. Look for “${FASSUNG.name}” in the list of all apps in a few minutes.`,
    ),
    hilfe: L('Immer noch nicht da? Versuch es von Hand.', 'Still not there? Try it by hand.'),
    anders: 'android',
  }),
  fertigIos: fertig,
  fertigAndroid: () => ({
    ...fertig(),
    hilfe:
      system() === 'pc'
        ? undefined
        : L(
            'Nicht auf dem Startbildschirm? Wische dort nach oben, dann siehst du alle Apps.',
            'Not on your Home screen? Swipe up there to see all your apps.',
          ),
  }),
};
