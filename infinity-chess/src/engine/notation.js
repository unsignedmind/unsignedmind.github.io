// Stellungen in Kurzschrift: Zeile für Zeile, Zahlen sind leere Felder, .PNBRQ die Figuren, Hell groß, Dunkel klein
const ZEICHEN = '.PNBRQ';

export function liesFiguren(text) {
  const b = [];
  for (const [x] of text.matchAll(/\d+|[A-Z]/gi)) {
    if (+x) b.push(...Array(+x).fill(0));
    else {
      const t = ZEICHEN.indexOf(x.toUpperCase());
      b.push(x === x.toUpperCase() ? t : -t);
    }
  }
  return b;
}
