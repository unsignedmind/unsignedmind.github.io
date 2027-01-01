import type { Klangflaeche } from './synth.js';

export type Klangname =
  | 'setzen'
  | 'ziehen'
  | 'schlagen'
  | 'rand'
  | 'dame'
  | 'sieg'
  | 'geloest'
  | 'niederlage'
  | 'remis'
  | 'tick'
  | 'richtig'
  | 'falsch';
export interface Klangzusatz {
  art?: number;
  landet?: number;
  seite?: readonly number[];
}
export type Klang = readonly [
  dauer: number,
  spiele: (k: Klangflaeche, zusatz: Klangzusatz) => void,
];
export const KLAENGE: Readonly<Record<Klangname, Klang>>;
