// Welches Brett das Profil und die Kurve zeigen
import { geheZu } from '../../router.ts';
import { archiv, type Archivpartie } from '../../stand/archiv.ts';
import type { Brettart } from '../../stand/elo.ts';
import { baueLager } from '../../state/lager.ts';
import type { Groesse } from '../../state/typen.ts';

interface Elowahl {
  readonly groesse: Groesse | null; // im Profil angetippt
  readonly bei: number | null; // neueste Partie dabei, danach gilt wieder die Größe der neuesten
  readonly kurve: Brettart | null;
}

export const elowahlLager = baueLager<Elowahl>(() => ({ groesse: null, bei: null, kurve: null }));

export function gezeigteGroesse(
  { groesse, bei }: Pick<Elowahl, 'groesse' | 'bei'>,
  [neueste]: readonly Archivpartie[],
): Groesse {
  return (bei === (neueste?.id ?? null) ? groesse : null) ?? neueste?.o.n ?? groesse ?? 5;
}

export const waehleGroesse = (groesse: Groesse): void =>
  elowahlLager.setze({ groesse, bei: archiv.lies()[0]?.id ?? null });

export function oeffneKurve(kurve: Brettart): void {
  elowahlLager.setze({ kurve });
  geheZu('elokurve');
}
