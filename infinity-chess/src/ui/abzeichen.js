import { MOTIVE } from '../data/abzeichen.js';
import { erfolg, hatStufen } from '../data/erfolge.js';
import { L } from '../i18n/sprache.js';

// Abzeichen eines Erfolgs, stufe 0 zeigt nur den Umriss. Ein Rahmen in Bronze, Silber oder Gold, wo es Stufen gibt.
export function abzeichen(id, stufe) {
  const e = erfolg(id),
    klassen = [`gr${e.gruppe}`, !stufe && 'offen', stufe && hatStufen(e) && `st${stufe}`];
  return `<span class="abzeichen ${klassen.filter(Boolean).join(' ')}" aria-hidden="true"><svg viewBox="0 0 64 64">${MOTIVE[id]}</svg></span>`;
}

export const stufenText = (stufe) =>
  ['', L('Bronze', 'Bronze'), L('Silber', 'Silver'), L('Gold', 'Gold')][stufe];

export const plakette = (stufe) => `<em class="plakette st${stufe}">${stufenText(stufe)}</em>`;

export const balken = (ist, ziel) =>
  `<span class="balken"><i style="width:${Math.min(100, (ist / ziel) * 100)}%"></i></span>`;
