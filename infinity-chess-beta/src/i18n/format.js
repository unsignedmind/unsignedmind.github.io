import { LOC } from './sprache.js';

// Zeitpunkt in ms als Datum mit Uhrzeit
export const wann = (t) =>
  new Date(t).toLocaleString(LOC, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

// Tag als Zahl der Tage seit 1970
export const datum = (t, o) =>
  new Date(t * 864e5).toLocaleDateString(LOC, {
    timeZone: 'UTC',
    ...(o || { weekday: 'long', day: 'numeric', month: 'long' }),
  });

// 1 Zug, 2 Züge
export const anzahl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
