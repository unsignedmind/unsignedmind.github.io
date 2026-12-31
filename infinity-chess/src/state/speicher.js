// Einziger Zugang zum localStorage. Die Schlüssel stehen in den Browsern der Spieler und dürfen sich nicht ändern.
export const SCHLUESSEL = {
  partie: 'infinity-schach-2',
  partien: 'infinity-partien',
  raetsel: 'infinity-raetsel',
  statistik: 'infinity-statistik',
  sprache: 'infinity-sprache',
  ersteFassung: 'rundum-schach-1',
};

// Ohne Zugriff, etwa im privaten Modus, spielt sich alles normal, es bleibt nur nichts gespeichert
export function liesText(schluessel) {
  try {
    return localStorage.getItem(schluessel);
  } catch {
    return null;
  }
}

export function schreibeText(schluessel, text) {
  try {
    localStorage.setItem(schluessel, text);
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
