// Moduswahl und Einstellungen einer neuen Partie
import { naechsterBot } from '../../data/botelo.js';
import type { Wunsch } from '../../online/vertrag.ts';
import { geheZu } from '../../router.ts';
import { eloStand } from '../../stand/elo.ts';
import { baueLager } from '../../state/lager.ts';
import { partieLager, setzeVorlieben, vorliebenLager } from '../../state/partie.ts';
import type { Einstellung, Groesse, Modus, Seite } from '../../state/typen.ts';
import { erstelleEinladung } from '../lobby/ablauf.ts';
import { beginneEinkauf, beginnePartie } from './armee.ts';

// Bleibt beim Verlassen stehen: Wer zurückkommt, findet seine Eingaben wieder
export interface Formular {
  readonly art: Modus;
  readonly sp: Einstellung['sp'];
  readonly n: Groesse;
  readonly elo: number;
  readonly start: Seite;
  readonly ausgelost: boolean; // online entscheidet der Zufall, wer zuerst zieht
  readonly gewertet: boolean;
  readonly hilfe: boolean;
  readonly zoom: boolean;
  readonly mitzeit: boolean;
  readonly sek: string; // wie getippt, geprüft wird es erst beim Lesen
}
// null: noch nicht ausgefüllt
export const formularLager = baueLager(() => ({ f: null as Formular | null }));

const KUERZESTE = 3;
const LAENGSTE = 300;
const SCHRITT = 5;

// Zeitlimit in Sekunden
export const liesSekunden = (text: string): number =>
  Math.min(LAENGSTE, Math.max(KUERZESTE, Math.round(+text) || 10));

const passenderBot = (art: Modus, n: Groesse): number =>
  naechsterBot(art, n, eloStand({ art, n }).elo);

// Zeigt die zuletzt gewählten Einstellungen. Ohne elo passt der Bot zur eigenen.
function fuelleFormular(art: Modus, elo?: number): void {
  const { o } = partieLager.lies().partie;
  const { v } = vorliebenLager.lies();
  formularLager.setze({
    f: {
      art,
      sp: o.sp,
      n: o.n,
      elo: elo ? naechsterBot(art, o.n, elo) : passenderBot(art, o.n),
      start: o.start,
      ausgelost: true,
      gewertet: !!v.gewertet,
      hilfe: o.wahl ?? !!o.hilfe,
      zoom: !!o.zoom,
      mitzeit: o.gewertet ? !!v.mitzeit : !!o.zeit,
      sek: String(o.zeit || v.sek || 10),
    },
  });
}

const fuelleWieZuletzt = (): void => {
  const { o } = partieLager.lies().partie;
  fuelleFormular(o.art, o.elo);
};

export function fuelleFallsLeer(): void {
  if (!formularLager.lies().f) fuelleWieZuletzt();
}

export function setzeFormular(aenderung: Partial<Formular>): void {
  formularLager.setze(({ f }) => ({ f: f && { ...f, ...aenderung } }));
}

// Auf einem anderen Brett gilt eine andere Elo, also passt auch ein anderer Bot
export function waehleGroesse(n: Groesse): void {
  const { f } = formularLager.lies();
  if (f) setzeFormular({ n, elo: passenderBot(f.art, n) });
}

export function aendereSekunden(richtung: 1 | -1): void {
  const { f } = formularLager.lies();
  if (!f) return;
  const jetzt = liesSekunden(f.sek);
  const neu =
    richtung < 0
      ? Math.max(KUERZESTE, jetzt - SCHRITT)
      : jetzt < SCHRITT
        ? SCHRITT
        : Math.min(LAENGSTE, jetzt + SCHRITT);
  setzeFormular({ sek: String(neu) });
}

// Gewertet geht es nur gegen den Bot, dann ohne Zeitlimit und Coach
export const istGewertet = (f: Formular): boolean => f.sp === 1 && f.gewertet;
export const mitZeitlimit = (f: Formular): boolean => f.mitzeit && !istGewertet(f);

export const einstellungAus = (f: Formular): Einstellung => {
  const gewertet = istGewertet(f);
  return {
    sp: f.sp,
    art: f.art,
    n: f.n,
    elo: f.elo,
    gewertet,
    start: f.start,
    zeit: mitZeitlimit(f) ? liesSekunden(f.sek) : 0,
    hilfe: !gewertet && f.hilfe,
    wahl: f.hilfe,
    zoom: f.zoom,
  };
};

export const wunschAus = (f: Formular): Wunsch => ({
  art: f.art,
  n: f.n,
  start: f.ausgelost ? (Math.random() < 0.5 ? 0 : 1) : f.start,
  zeit: mitZeitlimit(f) ? liesSekunden(f.sek) : 0,
  zoom: f.zoom,
});

function starte(o: Einstellung): void {
  if (o.art === 'armee') beginneEinkauf(o);
  else beginnePartie(o);
}

export function schickeFormularAb(): void {
  const { f } = formularLager.lies();
  if (!f) return;
  // Merkt sich, was eine gewertete Partie nicht nutzt, für die nächste freie
  setzeVorlieben({ sek: liesSekunden(f.sek), mitzeit: f.mitzeit, gewertet: f.gewertet });
  if (f.sp === 3) erstelleEinladung(wunschAus(f));
  else starte(einstellungAus(f));
}

// Letzte Einstellungen ohne Umweg über das Formular
export function sofortSpielen(): void {
  const { o } = partieLager.lies().partie;
  // Nach dem Rückblick ist der Coach sonst noch an, gewertet gibt es ihn nie
  starte({ ...o, hilfe: !o.gewertet && (o.wahl ?? !!o.hilfe) });
}

export function waehleModus(art: Modus): void {
  fuelleFormular(art);
  geheZu('einrichten');
}

// Einrichten mit den Einstellungen der letzten Partie öffnen
export function nochmal(): void {
  fuelleWieZuletzt();
  geheZu('einrichten');
}
