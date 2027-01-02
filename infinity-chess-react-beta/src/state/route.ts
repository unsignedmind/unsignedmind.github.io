// Welcher Bildschirm offen ist. Ändern nur über router.ts.
import { baueLager } from './lager.ts';

export type Tab = 'menue' | 'raetsel' | 'shop' | 'profil' | 'einstellungen';
export type Route =
  | Tab
  | 'anmelden'
  | 'registrieren'
  | 'passwort'
  | 'benutzername'
  | 'konto'
  | 'einladung'
  | 'beitreten'
  | 'onlinepartie'
  | 'einrichten'
  | 'armee'
  | 'ware'
  | 'kronen'
  | 'partie'
  | 'rueckblick'
  | 'aufgabe'
  | 'partien'
  | 'elokurve'
  | 'erfolge'
  | 'regeln'
  | 'training'
  | 'uebung'
  | 'strategie'
  | 'lektion'
  | 'regeln-basis'
  | 'regeln-figuren'
  | 'regeln-modi'
  | 'regeln-hilfen';

export const TABS: readonly Tab[] = ['menue', 'raetsel', 'shop', 'profil', 'einstellungen'];
export const istTab = (route: string): route is Tab => (TABS as readonly string[]).includes(route);

// Je Route die übergeordnete
export const ELTERN: Readonly<Record<Route, Route | null>> = {
  menue: null,
  einrichten: 'menue',
  shop: null,
  ware: 'shop',
  kronen: 'shop',
  armee: 'einrichten',
  partie: 'menue',
  rueckblick: 'partie',
  raetsel: null,
  aufgabe: 'raetsel',
  profil: null,
  einstellungen: null,
  partien: 'profil',
  elokurve: 'profil',
  erfolge: 'profil',
  regeln: 'menue',
  training: 'regeln',
  uebung: 'training',
  strategie: 'regeln',
  lektion: 'strategie',
  'regeln-basis': 'regeln',
  'regeln-figuren': 'regeln',
  'regeln-modi': 'regeln',
  'regeln-hilfen': 'regeln',
  anmelden: 'profil',
  registrieren: 'anmelden',
  passwort: 'anmelden',
  benutzername: 'profil',
  konto: 'profil',
  einladung: 'menue',
  beitreten: 'menue',
  onlinepartie: 'menue',
};

export function tiefe(route: Route | ''): number {
  let n = 0;
  for (let r = route && ELTERN[route]; r; r = ELTERN[r]) n++;
  return n;
}

// Bereich der unteren Leiste, zu dem eine Route gehört
export function wurzel(route: Route): Tab {
  let r = route;
  for (let eltern = ELTERN[r]; eltern; eltern = ELTERN[r]) r = eltern;
  return r as Tab;
}

// Diese Routen zeigen das Spielfeld
export const FELD: readonly Route[] = ['partie', 'onlinepartie', 'rueckblick', 'aufgabe'];
// Von der Einrichtung an verschwindet die untere Leiste
export const OHNE_LEISTE: readonly Route[] = [
  ...FELD,
  'einrichten',
  'armee',
  'uebung',
  'lektion',
  'einladung',
  'beitreten',
];

// Von hier aus lassen sich vergangene Partien im Rückblick öffnen
const ARCHIVQUELLEN = ['profil', 'partien', 'onlinepartie'] as const;
type Archivquelle = (typeof ARCHIVQUELLEN)[number];
export const istArchivquelle = (route: string): route is Archivquelle =>
  (ARCHIVQUELLEN as readonly string[]).includes(route);

interface Routenstand {
  readonly route: Route | ''; // leer nur vor dem Start
  readonly vorher: Route | '';
  readonly tab: Tab; // zuletzt offener Bereich der unteren Leiste
  readonly nr: number; // steigt mit jedem Wechsel
  readonly richtung: 'vor' | 'rueck' | null; // Animation des Wechsels
  readonly fokus: boolean; // Überschrift fokussieren, beim Start nicht
  readonly leiste: boolean;
  readonly herkunft: 'partie' | 'onlinepartie' | null; // von wo die Anleitung geöffnet wurde
  readonly archivVon: Archivquelle; // von wo eine vergangene Partie geöffnet wurde
}

export const routeLager = baueLager<Routenstand>(() => ({
  route: '',
  vorher: '',
  tab: 'menue',
  nr: 0,
  richtung: null,
  fokus: false,
  leiste: false,
  herkunft: null,
  archivVon: 'partien',
}));
