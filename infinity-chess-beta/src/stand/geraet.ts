// Was nur dieses Gerät betrifft: seine Kennung, wer hier angemeldet ist und was noch zum Server muss
import type { Verdeckt } from '../state/online.ts';
import { baueSpeicherstand, istObjekt, SCHLUESSEL } from '../state/speicher.ts';

// Ein Zug ohne Netz. n ist sein Platz in zuege, damit er beim Nachreichen nie doppelt zählt.
export interface OffenerZug {
  readonly uid: string;
  readonly n: number;
  readonly zug: string;
}

// Eingereichte Armee oder Blind-Aufstellung, die der Server noch nicht bestätigt hat
export interface OffenerAufbau {
  readonly uid: string;
  readonly v: Verdeckt;
}

interface Geraet {
  readonly id: string; // zufällig
  readonly uid: string | null; // zuletzt angemeldet, schon vor dem Laden von Firebase bekannt
  readonly name: string | null;
  readonly gast: string; // Kennung des Gast-Stands, neu nach jeder Übernahme
  readonly gastVon: string | null; // uid, der er schon versprochen ist
  readonly zuege: Readonly<Record<string, OffenerZug>>; // je pid höchstens einer
  readonly aufbau: Readonly<Record<string, OffenerAufbau>>; // je pid
  readonly rest: readonly string[]; // pids, in denen der Rest zufällig gesetzt wird
}

export const wuerfleKennung = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => (x % 36).toString(36)).join('');

const text = (x: unknown): string | null => (typeof x === 'string' && x ? x : null);

const istOffenerZug = (z: unknown): z is OffenerZug =>
  istObjekt(z) && typeof z.uid === 'string' && Number.isInteger(z.n) && typeof z.zug === 'string';

const istVerdeckt = (v: unknown): v is Verdeckt =>
  istObjekt(v) &&
  Number.isInteger(v.zahl) &&
  (typeof v.b === 'string' ||
    (istObjekt(v.h) &&
      ['t1', 't2', 't3', 't4', 't5'].every((t) =>
        Number.isInteger((v.h as Record<string, unknown>)[t]),
      )));

const istOffenerAufbau = (a: unknown): a is OffenerAufbau =>
  istObjekt(a) && typeof a.uid === 'string' && istVerdeckt(a.v);

function nurGueltige<T>(x: unknown, gilt: (y: unknown) => y is T): Record<string, T> {
  const gut: Record<string, T> = {};
  if (istObjekt(x)) for (const [pid, y] of Object.entries(x)) if (gilt(y)) gut[pid] = y;
  return gut;
}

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
    aufbau: {},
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
          zuege: nurGueltige(x.zuege, istOffenerZug),
          aufbau: nurGueltige(x.aufbau, istOffenerAufbau),
          rest: Array.isArray(x.rest) ? x.rest.filter((y) => typeof y === 'string') : [],
        }
      : null,
});
