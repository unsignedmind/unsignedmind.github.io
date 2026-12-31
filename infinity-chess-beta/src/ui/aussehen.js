// Legt die Farben eines Bretts und eines App-Designs über die aus styles/grundlage.css
export function zeigeAussehen(brett, app) {
  const { style, classList } = document.documentElement;
  for (const [name, wert] of Object.entries({ ...brett.farben, ...app.farben }))
    style.setProperty('--' + name, wert);
  classList.toggle('hell', !!app.hell);
  document.querySelector('meta[name="theme-color"]').content = app.farben.bg;
}

// Dieselben Farben als style-Attribut, für Vorschaubilder neben dem eingestellten Aussehen
export const farbStil = (w) =>
  Object.entries(w.farben)
    .map(([name, wert]) => `--${name}:${wert}`)
    .join(';');
