// Shop: gewählte Abteilung und die Ware in der Vorschau
import { ARTEN, type Ware, type Warenart } from '../../data/shop.js';
import { geheZu } from '../../router.ts';
import { gehoert, gewaehlt, kaufe, stelleEin } from '../../stand/konto.ts';
import { partieLaeuft } from '../../state/abfragen.ts';
import { baueLager } from '../../state/lager.ts';
import { partieLager } from '../../state/partie.ts';
import { wendeAussehenAn } from '../../ui/aussehen.ts';

export interface Shopstand {
  readonly regal: Warenart; // offene Abteilung
  readonly ware: Ware | null; // in der Vorschau
  readonly frisch: boolean; // gerade gekauft
}
export const shopLager = baueLager<Shopstand>(() => ({
  regal: ARTEN[0],
  ware: null,
  frisch: false,
}));

// Alles wie eingestellt, die Ware in der Vorschau an Stelle ihrer Art
export const zeigeAussehen = (): void => wendeAussehenAn(shopLager.lies().ware);

export const waehleRegal = (regal: Warenart): void => shopLager.setze({ regal });

export function oeffneWare(ware: Ware): void {
  shopLager.setze({ ware });
  geheZu('ware');
}

// Kaufen, einstellen oder damit spielen, je nachdem, was als Nächstes ansteht
export function drueckeWarenknopf(): void {
  const { ware } = shopLager.lies();
  if (!ware) return;
  if (!gehoert(ware)) shopLager.setze({ frisch: kaufe(ware) });
  else if (gewaehlt(ware.art) === ware)
    return geheZu(partieLaeuft(partieLager.lies().partie) ? 'partie' : 'einrichten');
  else stelleEin(ware);
  zeigeAussehen();
}

export function verlasseWare(): void {
  if (!shopLager.lies().ware) return;
  shopLager.setze({ ware: null, frisch: false });
  zeigeAussehen();
}
