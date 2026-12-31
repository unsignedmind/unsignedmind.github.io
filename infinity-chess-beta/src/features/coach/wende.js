import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { chance } from '../rueckblick/chance.js';

// Steht fest, dass die Seite am Zug bei gutem Spiel des Gegners verliert?
export const istVerloren = (w) => w < -engine.WIN + 200;

// Ab dieser Gewinnchance gilt eine Stellung als noch offen
const OFFEN = 0.25;

// Sucht rückwärts den eigenen Zug, vor dem die Partie zuletzt offen war. zuege: [{g Stellung davor, m Zug}].
// Liefert seinen Platz in der Liste, -1 wenn die Partie schon davor schlecht stand, null nach einem Abbruch.
export async function findeWende(zuege, gilt) {
  for (let i = zuege.length - 1; i >= 0; i--) {
    const x = await rechne('beste', zuege[i].g, 1, null, 600);
    if (!gilt()) return null;
    if (chance(x.liste[0].w) >= OFFEN) return i;
  }
  return -1;
}
