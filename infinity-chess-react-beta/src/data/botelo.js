import { STAERKE } from '../engine/konstanten.js';

// Gemessen mit `npm run elo`: je Modus und Brettgröße die Stärke des Bots für 400, 600, 800 … Elo
export const BOT_ELO = {
  klassisch: {
    5: [0, 0.47, 0.86, 1.3, 1.91, 2.91, 4.37, 5],
    6: [0, 0.41, 0.73, 1, 1.36, 1.92, 2.88, 3.96, 5],
    7: [0, 0.38, 0.7, 0.9, 1.19, 1.67, 2.23, 4.03, 5],
  },
  zufall: {
    5: [0, 0.58, 0.93, 1.44, 2.13, 3.46, 4.56, 5],
    6: [0, 0.35, 0.72, 0.98, 1.54, 2.21, 3.38, 5],
    7: [0, 0.34, 0.63, 0.88, 1.13, 1.52, 1.82, 2.46, 3.35, 5],
  },
  armee: {
    5: [0, 0.57, 0.94, 1.47, 2.28, 3.55, 5],
    6: [0, 0.42, 0.79, 1.07, 1.5, 2.42, 3.54, 5],
    7: [0, 0.38, 0.69, 0.93, 1.26, 1.67, 2.33, 3.43, 5],
  },
  blind: {
    5: [0, 0.56, 0.91, 1.39, 2, 5],
    6: [0, 0.43, 0.79, 1.05, 1.45, 2.27, 5],
    7: [0, 0.36, 0.68, 0.87, 1.1, 1.6, 2.15, 3.1, 5],
  },
  sonder: {
    5: [0, 0.53, 0.92, 1.4, 1.97, 2.98, 4.36, 5],
    6: [0, 0.43, 0.79, 1.07, 1.54, 1.99, 3.38, 5],
    7: [0, 0.36, 0.67, 0.93, 1.24, 1.63, 2.06, 3.09, 5],
  },
};

// Der schwächste Bot ist überall mit 400 festgelegt
export const BOT_MIN = 400;
export const BOT_SCHRITT = 200;

// Stärkster Bot eines Modus auf einem Brett
export const botMax = (art, n) => BOT_MIN + (BOT_ELO[art][n].length - 1) * BOT_SCHRITT;

// Nächstgelegener Bot, den es dort gibt
export const naechsterBot = (art, n, elo) =>
  Math.min(
    botMax(art, n),
    Math.max(BOT_MIN, Math.round((elo - BOT_MIN) / BOT_SCHRITT) * BOT_SCHRITT + BOT_MIN),
  );

// Stärke des Bots für die Einstellungen einer Partie. Partien aus der Zeit vor der Elo haben stattdessen ein level.
const ALTE_STUFEN = [STAERKE.leicht, STAERKE.mittel, STAERKE.voll, STAERKE.anfaenger];
export const botStaerke = ({ art, n, elo, level }) =>
  elo
    ? BOT_ELO[art][n][(naechsterBot(art, n, elo) - BOT_MIN) / BOT_SCHRITT]
    : ALTE_STUFEN[level ?? 1];
