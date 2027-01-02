// Was das Profil zeigt: Online oder Bots, welches Brett, welche Kurve
import { geheZu } from '../../router.ts';
import type { Brettart } from '../../stand/elo.ts';
import { baueLager } from '../../state/lager.ts';
import type { Elowerte, Groesse } from '../../state/typen.ts';
import { nochmal, setzeFormular } from '../einrichten/einrichten.ts';

export type Art = 'online' | 'bots';

// Was im Profil angetippt ist und wann. Nach einer neueren Partie gilt wieder deren Art und Brett.
interface Elowahl {
  readonly art: Art | null;
  readonly artBei: number | null;
  readonly groesse: Groesse | null;
  readonly bei: number | null;
  readonly kurve: (Brettart & { readonly von: Art }) | null;
}

export const elowahlLager = baueLager<Elowahl>(() => ({
  art: null,
  artBei: null,
  groesse: null,
  bei: null,
  kurve: null,
}));

interface Gespielt {
  readonly id: number; // Zeitpunkt
  readonly o: { readonly n: Groesse };
}

export const gezeigteGroesse = (
  { groesse, bei }: Pick<Elowahl, 'groesse' | 'bei'>,
  [neueste]: readonly Gespielt[],
): Groesse => ((neueste?.id ?? 0) <= (bei ?? 0) ? groesse : null) ?? neueste?.o.n ?? groesse ?? 5;

// online und bots: Zeitpunkt der neuesten Partie, 0 ohne. Wer noch nichts gespielt hat, sieht Online und die Einladung.
export const gezeigteArt = (
  { art, artBei }: Pick<Elowahl, 'art' | 'artBei'>,
  online: number,
  bots: number,
): Art =>
  (Math.max(online, bots) <= (artBei ?? 0) ? art : null) ?? (online >= bots ? 'online' : 'bots');

export const waehleGroesse = (groesse: Groesse): void =>
  elowahlLager.setze({ groesse, bei: Date.now() });

export const waehleArt = (art: Art): void => elowahlLager.setze({ art, artBei: Date.now() });

export function partienIn(werte: Elowerte): { partien: number; siege: number } {
  let partien = 0;
  let siege = 0;
  for (const { s, n, r } of Object.values(werte)) {
    partien += s + n + r;
    siege += s;
  }
  return { partien, siege };
}

export function oeffneKurve(von: Art, { art, n }: Brettart): void {
  elowahlLager.setze({ kurve: { von, art, n } });
  geheZu('elokurve');
}

// Einrichten wie zuletzt, aber gegen andere
export function spieleOnline(): void {
  nochmal();
  setzeFormular({ sp: 3 });
}
