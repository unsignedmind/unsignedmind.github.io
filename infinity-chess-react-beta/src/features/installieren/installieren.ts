// Installation als App: Knopf auf der Startseite und Anleitung, wie das Spiel aufs Handy kommt
import { erkenneSystem, teiltUeberPunkte } from '../../lib/geraet.js';
import { istOffen, oeffne, schliesse } from '../../state/dialog.ts';
import { baueLager } from '../../state/lager.ts';

// Damit kann der Browser die App selbst installieren. TypeScript kennt das Ereignis nicht, es ist kein Standard.
export interface Angebot extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

const WEGE = {
  teilen: ['teilen', 'home', 'hinzu', 'fertigIos'],
  punkte: ['punkte', 'menue', 'home', 'hinzu', 'fertigIos'],
  android: ['punkteOben', 'start', 'installieren', 'fertigAndroid'],
  direkt: ['direkt'],
  laeuft: ['laeuft'],
  fehlt: ['fehlt'],
  fertig: ['fertigAndroid'],
} as const;
export type Weg = keyof typeof WEGE;
export type Schritt = (typeof WEGE)[Weg][number];

interface Installationsstand {
  readonly angebot: Angebot | null;
  readonly fragt: boolean; // die Nachfrage des Browsers ist offen
  readonly wartet: boolean; // Android installiert gerade
  readonly installiert: boolean;
  readonly weg: Weg;
  readonly nr: number; // Schritt auf dem Weg
}
export const installLager = baueLager<Installationsstand>(() => ({
  angebot: null,
  fragt: false,
  wartet: false,
  installiert: false,
  weg: 'teilen',
  nr: 0,
}));
const { lies, setze } = installLager;

const VERSUCHE = 45;
const PAUSE = 2000;

export const system = () => erkenneSystem(navigator.userAgent, navigator.maxTouchPoints);

export const alsApp = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true; // iPhone

// Am Computer gibt es den Knopf nur, wenn der Browser selbst installieren kann
export const bietetAn = ({ installiert, angebot }: Installationsstand): boolean =>
  !installiert && !alsApp() && (system() !== 'pc' || !!angebot);

// Wo die Anleitung gerade steht
export function standort({ weg, nr }: Pick<Installationsstand, 'weg' | 'nr'>) {
  const schritte: readonly Schritt[] = WEGE[weg];
  return {
    schritt: schritte[nr],
    anzahl: schritte.length - 1, // ohne „Fertig“
    letzter: nr === schritte.length - 1,
    vorletzter: nr === schritte.length - 2,
    iphone: weg === 'teilen' || weg === 'punkte',
  };
}

export const zeigeWeg = (weg: Weg, nr = 0): void => setze({ weg, nr });
function oeffneWeg(weg: Weg): void {
  zeigeWeg(weg);
  oeffne('inst');
}
const zeigtGerade = (...wege: Weg[]) => istOffen('inst') && wege.includes(lies().weg);

const iphoneWeg = (): Weg => (teiltUeberPunkte(navigator.userAgent) ? 'punkte' : 'teilen');
export const waehleSystem = (sys: 'ios' | 'android'): void =>
  zeigeWeg(sys === 'ios' ? iphoneWeg() : lies().angebot ? 'direkt' : 'android');

// Android sagt der Seite, ob ihre App da ist, siehe related_applications im Manifest. null: nicht herauszufinden
interface MitAppliste {
  getInstalledRelatedApps?(): Promise<readonly unknown[]>;
}
const kenntApps = () => !!(navigator as MitAppliste).getInstalledRelatedApps;
async function istInstalliert(): Promise<boolean | null> {
  try {
    const apps = await (navigator as MitAppliste).getInstalledRelatedApps?.();
    return apps ? apps.length > 0 : null;
  } catch {
    return null;
  }
}

// Zustimmung und „appinstalled“ heißen auf Android nur, dass Chrome die Installation in Auftrag gegeben hat. Sie läuft
// danach im Hintergrund und kann noch scheitern. Als fertig gilt sie deshalb erst, wenn die App wirklich da ist.
async function warteAufApp(): Promise<void> {
  if (lies().wartet) return;
  setze({ wartet: true });
  for (let i = 0; i < VERSUCHE && !lies().installiert; i++) {
    const da = await istInstalliert();
    if (da === null) break;
    if (da) setze({ installiert: true });
    else await new Promise((weiter) => setTimeout(weiter, PAUSE));
  }
  setze({ wartet: false });
  if (lies().installiert) {
    if (zeigtGerade('laeuft', 'fehlt')) zeigeWeg('fertig');
  } else if (kenntApps() && zeigtGerade('laeuft')) zeigeWeg('fehlt');
}

// Lässt den Browser nachfragen. Wer zustimmt, sieht danach, wie weit es ist.
async function installiere(): Promise<void> {
  const { fragt, angebot } = lies();
  if (fragt) return;
  setze({ angebot: null, fragt: true }); // ein Angebot gilt nur für eine Nachfrage
  try {
    if (!angebot) throw new Error('Das Angebot ist inzwischen verfallen');
    await angebot.prompt();
    const { outcome } = await angebot.userChoice;
    if (outcome !== 'accepted') schliesse('inst');
    else if (system() === 'pc') {
      setze({ installiert: true });
      oeffneWeg('fertig');
    } else {
      oeffneWeg('laeuft');
      void warteAufApp();
    }
  } catch {
    // Der Browser wollte doch nicht: dann von Hand
    if (system() !== 'pc') oeffneWeg('android');
  } finally {
    setze({ fragt: false });
  }
}

// Knopf auf der Startseite
export function oeffneAnleitung(): void {
  const { fragt, wartet, angebot } = lies();
  if (fragt) return;
  if (wartet) return oeffneWeg('laeuft');
  if (angebot) return void installiere();
  oeffneWeg(system() === 'ios' ? iphoneWeg() : 'android');
}

export function weiter(): void {
  const { weg, nr } = lies();
  const { schritt, letzter } = standort({ weg, nr });
  if (schritt === 'direkt') void installiere();
  else if (letzter) schliesse('inst');
  else zeigeWeg(weg, nr + 1);
}

export const zurueck = (): void => setze(({ nr }) => ({ nr: Math.max(0, nr - 1) }));

export function starteInstallieren(): void {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // sonst zeigt der Browser von sich aus einen Hinweis
    setze({ angebot: e as Angebot });
    // Kommt das Angebot erst, während die Anleitung offen ist, geht es ab hier mit einem Tipp
    if (zeigtGerade('android') && !standort(lies()).letzter) zeigeWeg('direkt');
  });
  addEventListener('appinstalled', () => {
    setze({ angebot: null });
    if (system() === 'pc') setze({ installiert: true });
    else void warteAufApp();
  });
  // Schon installiert, aber im Browser geöffnet
  void istInstalliert().then((da) => {
    if (da) setze({ installiert: true });
  });
}
