import { MOTIVE } from '../data/abzeichen.js';
import { erfolg, hatStufen } from '../data/erfolge.js';
import { L } from '../i18n/sprache.ts';
import { mitStufe, stufenText } from '../stand/erfolgtext.ts';
import type { Stufe } from '../state/typen.ts';
import { SvgText } from './Svg.tsx';

// Abzeichen eines Erfolgs, stufe 0 zeigt nur den Umriss. Ein Rahmen in Bronze, Silber oder Gold, wo es Stufen gibt.
export function Abzeichen({ id, stufe }: Stufe) {
  const e = erfolg(id);
  const klassen = [
    `abzeichen gr${e.gruppe}`,
    !stufe && 'offen',
    stufe > 0 && hatStufen(e) && `st${stufe}`,
  ];
  return (
    <span className={klassen.filter(Boolean).join(' ')} aria-hidden="true">
      <SvgText viewBox="0 0 64 64" inhalt={MOTIVE[id]} />
    </span>
  );
}

export const Plakette = ({ stufe }: { stufe: number }) => (
  <em className={`plakette st${stufe}`}>{stufenText(stufe)}</em>
);

export const Balken = ({ ist, ziel }: { ist: number; ziel: number }) => (
  <span className="balken">
    <i style={{ width: `${Math.min(100, (ist / ziel) * 100)}%` }} />
  </span>
);

// Zeile unter einem gelösten Rätsel oder einer Antwort im Blicktraining
export const ErfolgHinweis = ({ neu }: { neu: Stufe }) => (
  <span className="erfolghinweis">
    <Abzeichen {...neu} />
    <span>
      <small>{L('Neuer Erfolg', 'New achievement')}</small>
      {mitStufe(neu)}
    </span>
  </span>
);
