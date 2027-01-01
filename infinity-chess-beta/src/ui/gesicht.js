import { botVon } from '../data/bots.js';

// Gesicht des Bots zu den Einstellungen einer Partie auf seiner hellen Kachel, leer ohne Bot mit Namen
export const gesicht = (o) => {
  const bot = botVon(o);
  return bot
    ? `<span class="gesicht" aria-hidden="true"><svg viewBox="0 0 48 48">${bot.bild}</svg></span>`
    : '';
};
