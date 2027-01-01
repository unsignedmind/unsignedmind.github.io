// Texte zu den Erfolgen und der Fortschritt dorthin
import { erfolg, hatStufen, hoechste, REISE_AB } from '../../data/erfolge.js';
import { L } from '../../i18n/sprache.js';
import { abzeichen, stufenText } from '../../ui/abzeichen.js';
import { besterBlick } from '../lernen/stand.js';
import { serie } from '../raetsel/raetsel.js';
import { reise, stufeVon } from './stand.js';

export const erfolgName = (e) => L(e.de, e.en)[0];

// Nächstes Ziel bei Erfolgen, die mit der Zeit wachsen, am Ende das letzte
const ziel = (e) => e.dauer[Math.min(stufeVon(e.id), e.dauer.length - 1)];

export const bedingung = (e) => L(e.de, e.en)[1].replace('{z}', () => ziel(e));

const WERTE = { weltreise: () => reise().length, dranbleiber: serie, blick: besterBlick };

// [Stand, Ziel], null ohne Fortschritt oder wenn alles geschafft ist
export const fortschritt = (e) =>
  e.dauer && stufeVon(e.id) < hoechste(e) ? [WERTE[e.id](), ziel(e)] : null;

export const vonText = ([ist, soll]) => `${ist} ${L('von', 'of')} ${soll}`;

export const abElo = (elo) => L(`Ab ${elo} Elo`, `From ${elo} Elo`);

// Welche Bots zählen, leer wenn jeder
export function grenzeText(e) {
  if (e.id === 'weltreise') return abElo(REISE_AB);
  if (e.ab) return abElo(e.ab);
  const naechste = stufeVon(e.id) + 1;
  if (!e.stufen || naechste > 3) return '';
  const name = stufenText(naechste),
    elo = e.stufen[5][naechste - 1];
  return L(
    `${name} ab ${elo} Elo auf 5\u00a0×\u00a05`,
    `${name} from ${elo} Elo on 5\u00a0×\u00a05`,
  );
}

// „Bauernarmee, Silber“
export const mitStufe = ({ id, stufe }) => {
  const e = erfolg(id);
  return erfolgName(e) + (hatStufen(e) ? ', ' + stufenText(stufe) : '');
};

// Zeile unter einem gelösten Rätsel oder einer Antwort im Blicktraining
export const erfolgHinweis = (neu) =>
  `<span class="erfolghinweis">${abzeichen(neu.id, neu.stufe)}<span><small>${L('Neuer Erfolg', 'New achievement')}</small>${mitStufe(neu)}</span></span>`;
