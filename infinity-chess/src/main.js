// Nicht Teil der App, die beginnt in main.tsx. Bis Januar 2027 startete hier die Fassung ohne Framework. Liefert ein
// Zwischenspeicher noch deren index.html, fehlen die übrigen Dateien dazu, und diese hier holt die aktuelle Seite.
const ZAEHLER = 'ic-umstieg';
const VERSUCHE = 5;

document.body.hidden = true;
try {
  const nr = Number(sessionStorage.getItem(ZAEHLER));
  if (nr < VERSUCHE) {
    sessionStorage.setItem(ZAEHLER, nr + 1);
    // Der erste Versuch sofort, danach mit Abstand, bis auch das CDN die neue Seite hat
    setTimeout(async () => {
      await fetch(location.href, { cache: 'reload' }).catch(() => {});
      location.reload();
    }, nr * 3000);
  }
} catch {
  // Ohne sessionStorage ließe sich nicht zählen, und die Seite lüde vielleicht endlos neu
}
