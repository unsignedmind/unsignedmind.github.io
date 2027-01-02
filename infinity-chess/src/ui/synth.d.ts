// Spielfläche eines Klangs: t Beginn, r Tonhöhe als Faktor
export interface Klangflaeche {
  ctx: AudioContext;
  ziel: AudioNode;
  t: number;
  r: number;
}
export function ton(k: Klangflaeche, nach: number, o: object): void;
export function rausch(k: Klangflaeche, nach: number, o: object): void;
