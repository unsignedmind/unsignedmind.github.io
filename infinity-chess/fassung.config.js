// Die einzige Stelle, an der steht, wie sich die Fassungen unterscheiden. Der Ordnername wählt aus.
// Alle Apps liegen auf derselben Domain und teilen sich localStorage und Cache Storage. Deshalb braucht jede eigene
// Vorsätze, und der eines Caches darf nicht mit dem einer anderen beginnen, sonst räumt die eine bei der anderen auf.
// Vergeben sind auch `react-beta-` und `react-beta-ic-`: Die React-Beta vom Januar 2027 ist auf manchen Geräten installiert.
//   name         Titel und Name der installierten App
//   standText    steht in den Optionen vor der Version
//   speicher     Vorsatz im localStorage
//   cache        Vorsatz der Caches
//   alteCaches   Vorsätze von Caches früherer Fassungen, die der Service Worker mit aufräumt
import path from 'node:path';

export const FASSUNGEN = {
  'infinity-chess': {
    name: 'Infinity Chess',
    standText: 'Version',
    speicher: '',
    cache: 'ic-',
    alteCaches: ['infinity-chess-'],
  },
  // Erzeugt von npm run beta
  'infinity-chess-beta': {
    name: 'Infinity Chess Beta',
    standText: 'Beta',
    speicher: 'beta-',
    cache: 'beta-ic-',
    alteCaches: [],
  },
};

export const WURZEL = import.meta.dirname;
export const ORDNER = path.basename(WURZEL);

export function fassungVon(ordner) {
  if (!Object.hasOwn(FASSUNGEN, ordner))
    throw new Error(`Unbekannter Ordner ${ordner}: bitte in fassung.config.js eintragen.`);
  return FASSUNGEN[ordner];
}
