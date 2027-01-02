// Kronen, Gekauftes und das gewählte Aussehen auf diesem Gerät.
// Alle Abfragen nehmen auf Wunsch den Wert aus useStand(konto, (k) => k).
import { DABEI, findeWare, schluessel, type Ware, type Warenart } from '../data/shop.js';
import {
  JE_RAETSEL,
  lohn,
  RAETSEL_AM_TAG,
  startguthaben,
  type Ergebnis,
  type Lohn,
} from '../lib/kronen.js';
import { heute } from '../lib/zeit.ts';
import { baueSpeicherstand, istObjekt, istZahl, lies, SCHLUESSEL } from '../state/speicher.ts';

// siege und raetsel zählen nur für den laufenden Tag
export interface Konto extends Readonly<Record<Warenart, string>> {
  readonly stand: number;
  readonly gekauft: readonly string[];
  readonly tag: number;
  readonly siege: number;
  readonly raetsel: number;
}

// Ohne Konto zählen die Siege aus der Zeit davor. Gespeichert wird erst mit der ersten Änderung: Ein Vermerk schon beim
// Start ließe neue Spieler aussehen, als hätten sie früher gespielt, und zeigte ihnen alle Neuigkeiten.
function eroeffne(): Konto {
  const alt = lies(SCHLUESSEL.statistik);
  const siege = (istObjekt(alt) ? Object.values(alt) : [])
    .map((x) => (istObjekt(x) && istZahl(x.s) ? x.s : 0))
    .reduce((a, x) => a + x, 0);
  return { stand: startguthaben(siege), gekauft: [], ...DABEI, tag: 0, siege: 0, raetsel: 0 };
}

export const konto = baueSpeicherstand<Konto>({
  schluessel: SCHLUESSEL.kronen,
  ersatz: eroeffne,
  pruefe(x) {
    if (!istObjekt(x)) return null;
    // Jedes unbrauchbare Feld bekommt seinen Anfangswert
    const neu = { ...eroeffne(), ...x } as Record<string, unknown>;
    for (const [k, wert] of Object.entries(eroeffne()))
      if (typeof neu[k] !== typeof wert || (typeof wert === 'number' && !istZahl(neu[k])))
        neu[k] = wert;
    neu.gekauft = Array.isArray(neu.gekauft)
      ? neu.gekauft.filter((y) => typeof y === 'string')
      : [];
    return neu as unknown as Konto;
  },
});

const amHeutigenTag = (k: Konto): Konto =>
  k.tag === heute() ? k : { ...k, tag: heute(), siege: 0, raetsel: 0 };

// Schreibt eine Partie gegen den Bot gut und liefert die Aufstellung, null ohne Kronen
export function belohnePartie(partie: {
  ausgang: Ergebnis;
  elo: number;
  gewertet?: boolean;
  coach?: boolean;
}): Lohn | null {
  let l: Lohn | null = null;
  konto.aendere((alt) => {
    const k = amHeutigenTag(alt);
    l = lohn({ ...partie, siege: k.siege });
    return {
      ...k,
      siege: k.siege + (partie.ausgang === 's' ? 1 : 0),
      stand: k.stand + ((l as Lohn | null)?.summe ?? 0),
    };
  });
  return l;
}

// Liefert die Kronen für ein neu gelöstes Rätsel
export function belohneRaetsel(): number {
  let kronen = 0;
  konto.aendere((alt) => {
    const k = amHeutigenTag(alt);
    if (k.raetsel >= RAETSEL_AM_TAG) return alt;
    kronen = JE_RAETSEL;
    return { ...k, raetsel: k.raetsel + 1, stand: k.stand + JE_RAETSEL };
  });
  return kronen;
}

// ---- Shop
export const gehoert = (w: Ware, k: Konto = konto.lies()): boolean =>
  !w.preis || k.gekauft.includes(schluessel(w));

// Das eingestellte Brett, App-Design oder Figurenset. Fehlt es in dieser Version, gilt das von Anfang an.
export const gewaehlt = (art: Warenart, k: Konto = konto.lies()): Ware =>
  findeWare(art, k[art]) ?? (findeWare(art, DABEI[art]) as Ware);

export function stelleEin(w: Ware): void {
  konto.aendere((k) => (gehoert(w, k) ? { ...k, [w.art]: w.id } : k));
}

// Kauft und stellt gleich ein
export function kaufe(w: Ware): boolean {
  let gekauft = false;
  konto.aendere((k) => {
    if (gehoert(w, k) || k.stand < w.preis) return k;
    gekauft = true;
    return {
      ...k,
      stand: k.stand - w.preis,
      gekauft: [...k.gekauft, schluessel(w)],
      [w.art]: w.id,
    };
  });
  return gekauft;
}
