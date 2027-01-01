// Was es im Shop gibt. Die Namen der Farben sind die CSS-Variablen aus styles/grundlage.css.
// Die ids stehen in den Browsern der Spieler: Vergebene deshalb nie ändern oder neu benutzen.

// Helle und dunkle Felder sehen in den kleinen Bildern aus wie auf dem Brett
const felder = (a, b, figur, marke, mehr) => ({
  a,
  b,
  ma: a,
  mb: b,
  muster: 'none',
  figur,
  marke,
  ring: '#b3003f',
  reich: '#a27bf0',
  blick: '#5b2bb8',
  ...mehr,
});

const HOLZ =
  'repeating-linear-gradient(93deg, #5a2c0800 0 5px, #5a2c0826 6px 7px, #5a2c0800 8px 13px, #5a2c0818 14px 16px)';
const MARMOR =
  'linear-gradient(118deg, #59607000 30%, #59607040 33%, #59607000 37%, #59607000 60%, #59607030 62%, #59607000 68%)';
const STERNE =
  'radial-gradient(circle at 22% 26%, #ffffffb0 0 1px, #fff0 1.5px), radial-gradient(circle at 78% 70%, #ffffff90 0 1px, #fff0 1.5px)';

export const WAREN = [
  {
    art: 'brett',
    id: 'original',
    preis: 0,
    de: 'Original',
    en: 'Original',
    farben: felder('#ffc2d1', '#ee7f9f', '#2a0619', '#7a1145', { ma: '#fff1f4', mb: '#f7a6bb' }),
  },
  {
    art: 'brett',
    id: 'wiese',
    preis: 150,
    de: 'Wiese',
    en: 'Meadow',
    farben: felder('#eef3c4', '#8db660', '#1d2a12', '#35591f'),
  },
  {
    art: 'brett',
    id: 'ozean',
    preis: 150,
    de: 'Ozean',
    en: 'Ocean',
    farben: felder('#d3e8f8', '#6aa5d8', '#0a2433', '#0b3f74'),
  },
  {
    art: 'brett',
    id: 'holz',
    preis: 250,
    de: 'Holz',
    en: 'Wood',
    farben: felder('#efd3a0', '#b97f4b', '#2b1709', '#5c2a0d', { muster: HOLZ }),
  },
  {
    art: 'brett',
    id: 'marmor',
    preis: 300,
    de: 'Marmor',
    en: 'Marble',
    farben: felder('#f4f3f0', '#a9adb5', '#1c1e24', '#3d4f7d', { muster: MARMOR }),
  },
  {
    art: 'brett',
    id: 'sterne',
    preis: 300,
    de: 'Sternenhimmel',
    en: 'Starry sky',
    farben: felder('#879ec2', '#3d5583', '#11152b', '#fff3b8', {
      muster: STERNE,
      ring: '#ff4f75',
      reich: '#cda4ff',
      blick: '#8a3fe0',
    }),
  },
  // Die Formen stehen in figuren.js, die Farben kommen vom Brett
  { art: 'figuren', id: 'original', preis: 0, de: 'Original', en: 'Original' },
  { art: 'figuren', id: 'kanten', preis: 400, de: 'Kanten', en: 'Angular' },
  { art: 'figuren', id: 'pixel', preis: 500, de: 'Pixel', en: 'Pixel' },
  { art: 'figuren', id: 'turnier', preis: 600, de: 'Turnier', en: 'Tournament' },
  { art: 'figuren', id: 'katzen', preis: 800, de: 'Katzen', en: 'Cats' },
  {
    art: 'app',
    id: 'beere',
    preis: 0,
    de: 'Beere',
    en: 'Berry',
    farben: {
      bg: '#4a0d2e',
      deep: '#350720',
      karte: '#74204b',
      dialog: '#5d163b',
      schleier: '#350720e6',
      ink: '#fff1f4',
      soft: '#f3bccd',
      akz: '#ffe14d',
      auf: '#2a0619',
      aufleise: '#6a3b1e',
      hinweis: '#7fe9e4',
      warnung: '#ff9db0',
    },
  },
  {
    art: 'app',
    id: 'mitternacht',
    preis: 150,
    de: 'Mitternacht',
    en: 'Midnight',
    farben: {
      bg: '#1c2047',
      deep: '#12142f',
      karte: '#343a78',
      dialog: '#272c5e',
      schleier: '#12142fe6',
      ink: '#f1f3ff',
      soft: '#c5cbf5',
      akz: '#8fe0ff',
      auf: '#0c1b33',
      aufleise: '#1f4460',
      hinweis: '#7fe9e4',
      warnung: '#ffa9b9',
    },
  },
  {
    art: 'app',
    id: 'wald',
    preis: 150,
    de: 'Wald',
    en: 'Forest',
    farben: {
      bg: '#14382c',
      deep: '#0b261d',
      karte: '#24594a',
      dialog: '#1c483a',
      schleier: '#0b261de6',
      ink: '#f0fbf4',
      soft: '#b4dcc9',
      akz: '#ffb45c',
      auf: '#2b1705',
      aufleise: '#5e3508',
      hinweis: '#7fe9e4',
      warnung: '#ffb0bd',
    },
  },
  {
    art: 'app',
    id: 'lagune',
    preis: 200,
    de: 'Lagune',
    en: 'Lagoon',
    farben: {
      bg: '#06464f',
      deep: '#04323a',
      karte: '#0a545e',
      dialog: '#084d57',
      schleier: '#04323ae6',
      ink: '#effcfb',
      soft: '#b5e6e6',
      akz: '#ffa78f',
      auf: '#3a0f08',
      aufleise: '#5e2114',
      hinweis: '#8ff2ec',
      warnung: '#ffbdc8',
    },
  },
  {
    art: 'app',
    id: 'papier',
    preis: 200,
    hell: true, // dunkle Schrift auf hellem Grund
    de: 'Papier',
    en: 'Paper',
    farben: {
      bg: '#f3efe8',
      deep: '#e0d8cb',
      karte: '#ffffff',
      dialog: '#fbf8f3',
      schleier: '#efe8dcf0',
      ink: '#2b2430',
      soft: '#5d5463',
      akz: '#b3164f',
      auf: '#ffffff',
      aufleise: '#ffdbe6',
      hinweis: '#0a6a70',
      warnung: '#b3003f',
    },
  },
];

export const ARTEN = ['brett', 'figuren', 'app'];
export const schluessel = (w) => `${w.art}-${w.id}`;
export const findeWare = (art, id) => WAREN.find((w) => w.art === art && w.id === id);

// Womit jeder beginnt
export const DABEI = Object.fromEntries(
  ARTEN.map((art) => [art, WAREN.find((w) => w.art === art && !w.preis).id]),
);
