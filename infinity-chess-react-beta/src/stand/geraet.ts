// Was nur dieses Gerät betrifft: seine Kennung, wer hier angemeldet ist und was noch zum Server muss
import { baueSpeicherstand, istObjekt, SCHLUESSEL } from '../state/speicher.ts';

// Ein Zug ohne Netz. n ist sein Platz in zuege, damit er beim Nachreichen nie doppelt zählt.
export interface OffenerZug {
  readonly uid: string;
  readonly n: number;
  readonly zug: string;
}

interface Geraet {
  readonly id: string; // zufällig
  readonly uid: string | null; // zuletzt angemeldet, schon vor dem Laden von Firebase bekannt
  readonly name: string | null;
  readonly gast: string; // Kennung des Gast-Stands, neu nach jeder Übernahme
  readonly gastVon: string | null; // uid, der er schon versprochen ist
  readonly zuege: Readonly<Record<string, OffenerZug>>; // je pid höchstens einer
  readonly rest: readonly string[]; // pids, in denen der Rest zufällig gesetzt wird
}

export const wuerfleKennung = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => (x % 36).toString(36)).join('');

const text = (x: unknown): string | null => (typeof x === 'string' && x ? x : null);

const istOffenerZug = (z: unknown): z is OffenerZug =>
  istObjekt(z) && typeof z.uid === 'string' && Number.isInteger(z.n) && typeof z.zug === 'string';

// Gespeichert wird erst mit der ersten Änderung, wer nie online geht, bekommt keinen Eintrag
export const geraet = baueSpeicherstand<Geraet>({
  schluessel: SCHLUESSEL.online,
  ersatz: () => ({
    id: wuerfleKennung(),
    uid: null,
    name: null,
    gast: wuerfleKennung(),
    gastVon: null,
    zuege: {},
    rest: [],
  }),
  pruefe: (x) =>
    istObjekt(x) && text(x.id) && text(x.gast)
      ? {
          ...x,
          id: x.id as string,
          uid: text(x.uid),
          name: text(x.name),
          gast: x.gast as string,
          gastVon: text(x.gastVon),
          zuege: istObjekt(x.zuege)
            ? (Object.fromEntries(
                Object.entries(x.zuege).filter(([, z]) => istOffenerZug(z)),
              ) as Geraet['zuege'])
            : {},
          rest: Array.isArray(x.rest) ? x.rest.filter((y) => typeof y === 'string') : [],
        }
      : null,
});
