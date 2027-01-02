import type { Ausgang, Stellung, Zug } from '../engine/index.js';

export interface Zugklang {
  name: 'setzen' | 'ziehen' | 'schlagen';
  rand: number[] | null;
  dame: boolean;
  tief: boolean;
}
export function zugklang(g: Stellung, m: Zug | null): Zugklang | null;
export function endklang(
  e: Pick<Ausgang, 'sieger'>,
  gegenBot: boolean,
): 'remis' | 'niederlage' | 'sieg';
