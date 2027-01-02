import { botVon } from '../data/bots.js';
import type { Einstellung } from '../state/typen.ts';
import { SvgText } from './Svg.tsx';

// Gesicht des Bots zu den Einstellungen einer Partie auf seiner hellen Kachel, leer ohne Bot mit Namen
export function Gesicht({ o }: { o: Partial<Pick<Einstellung, 'sp' | 'elo'>> }) {
  const bot = botVon(o);
  return (
    bot && (
      <span className="gesicht" aria-hidden="true">
        <SvgText viewBox="0 0 48 48" inhalt={bot.bild} />
      </span>
    )
  );
}
