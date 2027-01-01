// Einziger Zugang zum localStorage. Die Schlüssel stehen in den Browsern der Spieler und dürfen sich nicht ändern.
// Die Beta liegt auf derselben Domain wie die veröffentlichte App und bekommt deshalb eigene Schlüssel.
const VORSATZ = location.pathname.includes('-beta/') ? 'beta-' : '';

export const SCHLUESSEL = {
  partie: 'infinity-schach-2',
  partien: 'infinity-partien',
  raetsel: 'infinity-raetsel',
  statistik: 'infinity-statistik',
  elo: 'infinity-elo',
  kronen: 'infinity-kronen',
  lernen: 'infinity-lernen',
  erfolge: 'infinity-erfolge',
  sprache: 'infinity-sprache',
  ton: 'infinity-ton',
  neuigkeiten: 'infinity-neuigkeiten',
  ersteFassung: 'rundum-schach-1',
};

// Ohne Zugriff, etwa im privaten Modus, spielt sich alles normal, es bleibt nur nichts gespeichert
export function liesText(schluessel) {
  try {
    return localStorage.getItem(VORSATZ + schluessel);
  } catch {
    return null;
  }
}

export function schreibeText(schluessel, text) {
  try {
    localStorage.setItem(VORSATZ + schluessel, text);
  } catch {
    // Speicher voll oder gesperrt
  }
}

export function lies(schluessel, ersatz = null) {
  try {
    return JSON.parse(liesText(schluessel)) || ersatz;
  } catch {
    return ersatz;
  }
}

export const schreibe = (schluessel, wert) => schreibeText(schluessel, JSON.stringify(wert));
