// Texte zu den Erfolgen und der Fortschritt dorthin. Komponenten abonnieren dafür erfolgsstand, loesungen und lernstand.
import { erfolg, hatStufen, hoechste, REISE_AB, type Erfolg } from '../data/erfolge.js';
import { L } from '../i18n/sprache.ts';
import type { Stufe } from '../state/typen.ts';
import { erfolgsstand, stufeVon } from './erfolge.ts';
import { besterBlick } from './lernen.ts';
import { serie } from './raetsel.ts';

export const stufenText = (stufe: number): string =>
  ['', L('Bronze', 'Bronze'), L('Silber', 'Silver'), L('Gold', 'Gold')][stufe];

export const erfolgName = (e: Erfolg): string => L(e.de, e.en)[0];

// Nächstes Ziel bei Erfolgen, die mit der Zeit wachsen, am Ende das letzte
const ziel = (e: Erfolg): number =>
  e.dauer ? e.dauer[Math.min(stufeVon(e.id), e.dauer.length - 1)] : 0;

export const bedingung = (e: Erfolg): string =>
  L(e.de, e.en)[1].replace('{z}', () => String(ziel(e)));

const WERTE: Readonly<Record<string, () => number>> = {
  weltreise: () => erfolgsstand.lies().reise.length,
  dranbleiber: () => serie(),
  blick: () => besterBlick(),
};

// [Stand, Ziel], null ohne Fortschritt oder wenn alles geschafft ist
export const fortschritt = (e: Erfolg): [ist: number, soll: number] | null =>
  e.dauer && stufeVon(e.id) < hoechste(e) ? [WERTE[e.id](), ziel(e)] : null;

export const vonText = ([ist, soll]: readonly [number, number]): string =>
  `${ist} ${L('von', 'of')} ${soll}`;

export const abElo = (elo: number): string => L(`Ab ${elo} Elo`, `From ${elo} Elo`);

// Welche Bots zählen, leer wenn jeder
export function grenzeText(e: Erfolg): string {
  if (e.id === 'weltreise') return abElo(REISE_AB);
  if (e.ab) return abElo(e.ab);
  const naechste = stufeVon(e.id) + 1;
  if (!e.stufen || naechste > 3) return '';
  const name = stufenText(naechste);
  const elo = e.stufen[5][naechste - 1];
  return L(
    `${name} ab ${elo} Elo auf 5\u00a0×\u00a05`,
    `${name} from ${elo} Elo on 5\u00a0×\u00a05`,
  );
}

// „Bauernarmee, Silber“
export const mitStufe = ({ id, stufe }: Stufe): string => {
  const e = erfolg(id);
  return erfolgName(e) + (hatStufen(e) ? ', ' + stufenText(stufe) : '');
};
