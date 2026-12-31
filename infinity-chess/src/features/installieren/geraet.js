// Erkennt am Browser, welche Anleitung zuerst passt. Alles andere ist im Pop-up einen Tipp entfernt.
export function erkenneSystem(kennung, finger = 0) {
  if (/android/i.test(kennung)) return 'android';
  // Das iPad gibt sich als Mac aus, hat aber einen Touchscreen
  if (/iphone|ipad|ipod/i.test(kennung) || (/macintosh/i.test(kennung) && finger > 1)) return 'ios';
  return 'pc';
}

// Safari versteckt „Teilen“ seit Version 26 hinter drei Punkten. Andere Browser auf dem iPhone nennen sich zwar auch
// Safari, aber ohne „Version/“.
export const teiltUeberPunkte = (kennung) => Number(/Version\/(\d+)/.exec(kennung)?.[1]) >= 26;
