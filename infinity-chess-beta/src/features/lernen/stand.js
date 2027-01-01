// Geschaffte Lektionen und Bestwerte im Blicktraining auf diesem Gerät
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';

const stand = { fertig: [], best: {}, brett: 5, ...lies(SCHLUESSEL.lernen, {}) };
const sichere = () => schreibe(SCHLUESSEL.lernen, stand);

export const istFertig = (id) => stand.fertig.includes(id);

export function merkeFertig(id) {
  if (istFertig(id)) return;
  stand.fertig.push(id);
  sichere();
}

// Längste Serie mit einer Figur, 0 steht für gemischt
export const bestwert = (art) => stand.best[art] || 0;

export const besterBlick = () => Math.max(0, ...Object.values(stand.best));

export function merkeSerie(art, serie) {
  if (serie <= bestwert(art)) return;
  stand.best[art] = serie;
  sichere();
}

export const trainingsbrett = () => stand.brett;

export function waehleTrainingsbrett(n) {
  stand.brett = n;
  sichere();
}
