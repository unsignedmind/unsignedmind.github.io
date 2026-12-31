import { STAERKE } from '../engine/konstanten.js';

// Gemessen mit `npm run elo`: je Modus und Brettgröße die Stärke des Bots für 400, 600, 800 … Elo
export const BOT_ELO = {
  klassisch: { 5: [0], 6: [0], 7: [0] },
  zufall: { 5: [0, 0.58, 0.93, 1.44, 2.13, 3.46, 4.56, 5], 6: [0], 7: [0] },
  armee: { 5: [0], 6: [0], 7: [0] },
  blind: { 5: [0], 6: [0], 7: [0] },
  sonder: { 5: [0], 6: [0], 7: [0] },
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
