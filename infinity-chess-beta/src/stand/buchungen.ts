// Buchungen für das Online-Konto: Kronen, Käufe und Bot-Partien zählen auf allen Geräten, jede genau einmal.
// Hier entstehen sie und liegen auf dem Gerät, bis online/abgleich.ts sie losgeworden ist. Nur im Raum eines Kontos.
import { JE_RAETSEL, lohn, RAETSEL_AM_TAG, type Ergebnis, type Lohn } from '../lib/kronen.js';
import { heute } from '../lib/zeit.ts';
import { baueSpeicherstand, istObjekt, istZahl, raumJetzt, SCHLUESSEL } from '../state/speicher.ts';
import type { Wertung } from '../state/typen.ts';
import { istArchivpartie, type Archivpartie } from './archivpartie.ts';
import { geraet } from './geraet.ts';
import {
  alsObjekt,
  liesKontostand,
  mitOffenen,
  type Auswahl,
  type Buchung,
  type Kontostand,
} from './kontostand.ts';
import { eloEintrag, type Brettart } from './rechnung.ts';

// Serverstand und Offenes stehen zusammen in einem Eintrag, damit eine bestätigte Buchung nie doppelt oder gar nicht zählt
export interface Buch {
  readonly konto: Kontostand | null; // zuletzt vom Server bestätigt
  readonly offen: readonly Buchung[];
  readonly auswahl: Auswahl; // im Shop eingestellt, noch nicht auf dem Server
  readonly partien: Readonly<Record<string, Archivpartie>>; // <gerät>-<Kennung>, noch nicht auf dem Server
  readonly lohn: Readonly<Record<string, Lohn>>; // je pid, was eine Online-Partie brachte
  readonly verfallen: readonly string[]; // Waren, zu denen der Hinweis noch fehlt
}

const ARTEN = ['bot', 'online', 'raetsel', 'ware', 'gast'];
const istBuchung = (b: unknown): b is Buchung =>
  istObjekt(b) &&
  typeof b.id === 'string' &&
  istZahl(b.kronen) &&
  ARTEN.includes(b.art as string);

const nur = (x: unknown, f: (y: unknown) => boolean) =>
  Object.fromEntries(Object.entries(alsObjekt(x)).filter(([, y]) => f(y)));
const istText = (x: unknown) => typeof x === 'string';

const LEERES_BUCH: Buch = {
  konto: null,
  offen: [],
  auswahl: {},
  partien: {},
  lohn: {},
  verfallen: [],
};

export const buch = baueSpeicherstand<Buch>({
  schluessel: SCHLUESSEL.buchungen,
  ersatz: () => LEERES_BUCH,
  pruefe: (x) =>
    istObjekt(x)
      ? {
          konto: liesKontostand(x.konto),
          offen: Array.isArray(x.offen) ? x.offen.filter(istBuchung) : [],
          auswahl: nur(x.auswahl, istText) as Auswahl,
          partien: nur(x.partien, istArchivpartie) as Buch['partien'],
          lohn: nur(x.lohn, istObjekt) as unknown as Buch['lohn'],
          verfallen: Array.isArray(x.verfallen) ? x.verfallen.filter(istText) : [],
        }
      : null,
  jeKonto: true,
});

const rechne = (b: Buch): Kontostand => {
  const k = mitOffenen(b.konto, b.offen);
  return { ...k, auswahl: { ...k.auswahl, ...b.auswahl } };
};
let gerechnet: { b: Buch; k: Kontostand } | null = null;
// Was angezeigt wird: der letzte Serverstand mit allem, was noch aussteht
export function kontostand(b = buch.lies()): Kontostand {
  if (gerechnet?.b !== b) gerechnet = { b, k: rechne(b) };
  return gerechnet.k;
}

// Dieselbe Kennung ist dieselbe Buchung
export const mitBuchungen = (b: Buch, neue: readonly Buchung[]): Buch => {
  const da = new Set(b.offen.map((x) => x.id));
  const fehlen = neue.filter((x) => !da.has(x.id));
  return fehlen.length ? { ...b, offen: [...b.offen, ...fehlen] } : b;
};

const siegeHeute = (k: Kontostand): number => (k.tag === heute() ? k.siege : 0);

// Eine Partie gegen den Bot, gegner ist seine Elo. Den Lohn bestimmt lohnElo, denn alte Partien haben keine Elo.
export function bucheBotpartie(p: {
  readonly ausgang: Ergebnis;
  readonly brett: Brettart;
  readonly gegner: number;
  readonly lohnElo: number;
  readonly gewertet: boolean;
  readonly coach: boolean;
}): { wertung: Wertung | null; kronen: Lohn | null } {
  const { ausgang, brett, gegner, coach } = p;
  const gewertet = p.gewertet && gegner > 0;
  const elo = (b: Buch) => eloEintrag(brett, kontostand(b).elo ?? {}).elo;
  let wertung: Wertung | null = null;
  let kronen: Lohn | null = null;
  buch.aendere((alt) => {
    const siege = siegeHeute(kontostand(alt));
    const l = lohn({ ausgang, elo: p.lohnElo, gewertet: p.gewertet, coach, siege });
    kronen = l;
    let am = Date.now();
    const kennung = () => `p-${geraet.lies().id}-${am}`;
    while (alt.offen.some((b) => b.id === kennung())) am++;
    const neu = mitBuchungen(alt, [
      {
        art: 'bot',
        id: kennung(),
        kronen: l?.summe ?? 0,
        am,
        tag: heute(),
        ausgang,
        brett,
        gegner,
        gewertet,
        coach,
      },
    ]);
    if (gewertet) wertung = { vor: elo(alt), nach: elo(neu) };
    return neu;
  });
  return { wertung, kronen };
}

export const partieSchluessel = (geraetId: string, partie: Archivpartie): string =>
  `${geraetId}-${partie.id}`;

// Jede beendete Partie vom Gerät. Dieselbe noch einmal, nach „Rückgängig“, ersetzt den alten Ausgang.
export const merkePartie = (partie: Archivpartie): void =>
  void buch.aendere((alt) => ({
    ...alt,
    partien: { ...alt.partien, [partieSchluessel(geraet.lies().id, partie)]: partie },
  }));

// Liefert die Kronen, 0 wenn heute schon genug Rätsel zählten
export function bucheRaetsel(raetsel: string): number {
  let kronen = 0;
  buch.aendere((alt) => {
    const k = kontostand(alt);
    if (k.tag === heute() && k.raetsel >= RAETSEL_AM_TAG) return alt;
    const neu = mitBuchungen(alt, [
      { art: 'raetsel', id: 'r-' + raetsel, kronen: JE_RAETSEL, am: Date.now(), tag: heute() },
    ]);
    if (neu !== alt) kronen = JE_RAETSEL;
    return neu;
  });
  return kronen;
}

// Kauft und stellt gleich ein
export function bucheKauf(ware: string, preis: number, auswahl: Auswahl): boolean {
  let gekauft = false;
  buch.aendere((alt) => {
    const k = kontostand(alt);
    if (k.waren?.[ware] || k.stand < preis) return alt;
    gekauft = true;
    return {
      ...mitBuchungen(alt, [{ art: 'ware', id: 'w-' + ware, kronen: -preis, am: Date.now() }]),
      auswahl: { ...alt.auswahl, ...auswahl },
    };
  });
  return gekauft;
}

export const merkeAuswahl = (auswahl: Auswahl): void =>
  void buch.aendere((alt) => ({ ...alt, auswahl: { ...alt.auswahl, ...auswahl } }));

const LOHN_HOECHSTENS = 30;

// PARTIE ruft das nach jedem bestätigten Ergebnis mit Wertung auf, auch wiederholt: Je pid zählt es einmal, und auf diesem
// Gerät kommt dieselbe Aufstellung zurück. null nach einer Niederlage und ohne Anmeldung.
export function bucheOnlinepartie(p: {
  readonly pid: string;
  readonly ausgang: Ergebnis;
  readonly gegnerElo: number;
}): Lohn | null {
  if (raumJetzt() === null || p.ausgang === 'n') return null;
  let kronen: Lohn | null = null;
  buch.aendere((alt) => {
    if (Object.hasOwn(alt.lohn, p.pid)) {
      kronen = alt.lohn[p.pid];
      return alt;
    }
    const siege = siegeHeute(kontostand(alt));
    const l = lohn({ ausgang: p.ausgang, elo: p.gegnerElo, gewertet: true, coach: false, siege });
    if (!l) return alt;
    kronen = l;
    return {
      ...mitBuchungen(alt, [
        {
          art: 'online',
          id: 'o-' + p.pid,
          kronen: l.summe,
          am: Date.now(),
          tag: heute(),
          sieg: p.ausgang === 's',
        },
      ]),
      lohn: Object.fromEntries([...Object.entries(alt.lohn), [p.pid, l]].slice(-LOHN_HOECHSTENS)),
    };
  });
  return kronen;
}
