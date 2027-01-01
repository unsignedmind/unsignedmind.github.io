// Die einzige Stelle, an der steht, wie sich die Fassungen unterscheiden. Der Ordnername wählt aus.
// Alle Apps liegen auf derselben Domain und teilen sich localStorage und Cache Storage. Deshalb braucht jede eigene
// Vorsätze, und keiner darf mit dem einer anderen beginnen: infinity-chess/ löscht alle Caches, die mit `ic-` oder
// `infinity-chess-` beginnen, infinity-chess-beta/ die mit `beta-ic-`.
//   name         Titel und Name der installierten App
//   standText    steht in den Optionen vor der Version
//   speicher     Vorsatz im localStorage
//   cache        Vorsatz der Caches
//   alteCaches   Vorsätze von Caches früherer Fassungen, die der Service Worker mit aufräumt
import path from 'node:path';

export const FASSUNGEN = {
  'infinity-chess-react-beta': {
    name: 'Infinity Chess React Beta',
    standText: 'React Beta',
    speicher: 'react-beta-',
    cache: 'react-beta-ic-',
    alteCaches: [],
  },
  // Für den Tag, an dem diese App die heutige ersetzt: dieselben Vorsätze, damit alle Spielstände bleiben
  'infinity-chess': {
    name: 'Infinity Chess',
    standText: 'Version',
    speicher: '',
    cache: 'ic-',
    alteCaches: ['infinity-chess-'],
  },
};

export const WURZEL = import.meta.dirname;
export const ORDNER = path.basename(WURZEL);

export function fassungVon(ordner) {
  if (!Object.hasOwn(FASSUNGEN, ordner))
    throw new Error(`Unbekannter Ordner ${ordner}: bitte in fassung.config.js eintragen.`);
  return FASSUNGEN[ordner];
}
