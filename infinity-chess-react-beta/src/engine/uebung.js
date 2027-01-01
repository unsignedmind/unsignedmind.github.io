// Aufgaben zum Blick über den Rand: erzeugen und erklären. Gefragt ist immer genau eine dunkle Figur, und der Schlag
// geht nur über den Rand.
import { aktiviereFeld, at, feld, fuerJedesZiel } from './brett.js';
import { erzeugeZuege, fuehreAus, kopie } from './regeln.js';
import { wege } from './wege.js';

const WEIT = 3; // so viele Felder jenseits des Randes zeigt das Lernbrett

const wuerfel = (n) => (Math.random() * n) | 0;
const waehle = (l) => l[wuerfel(l.length)];
const laenge = (d) => Math.max(...d.map(Math.abs));

// Kann die Figur auf s das Feld z schlagen?
export function trifft(g, s, z) {
  aktiviereFeld(g.f);
  let ja = false;
  fuerJedesZiel(g.b, s, (q) => (ja ||= q === z));
  return ja;
}

// Welche Figuren bedroht die Figur nach dem ruhigen Zug m zugleich? Liefert ihre Felder, wenn es mindestens zwei sind,
// niemand die Figur schlagen kann und der Gegner mit keinem Zug alle rettet, sonst null.
export function gabel(g, m) {
  aktiviereFeld(g.f);
  const sg = g.turn ? -1 : 1,
    x = kopie(g);
  fuehreAus(x, m);
  const bedroht = (y) => y.b.flatMap((v, z) => (v * sg < 0 && trifft(y, m.to, z) ? [z] : []));
  const ziele = bedroht(x);
  if (ziele.length < 2 || x.b.some((v, s) => v * sg < 0 && trifft(x, s, m.to))) return null;
  for (const r of erzeugeZuege(x)) {
    const y = kopie(x);
    fuehreAus(y, r);
    if (!bedroht(y).length) return null;
  }
  return ziele;
}

// Alle Wege der Figur auf s, mit denen sie z schlägt, als [Zeilen, Spalten], der kürzeste zuerst
export function schlagwege(g, s, z) {
  const { n } = g.f,
    r = (s / n) | 0,
    c = s % n;
  aktiviereFeld(g.f);
  return wege(g, s)
    .filter(([a, b]) => at(a, b) === z)
    .map(([a, b]) => [a - r, b - c])
    .filter((d) => Math.abs(g.b[s]) > 1 || d[1]) // Bauern schlagen nur schräg
    .sort((a, b) => laenge(a) - laenge(b));
}

// Über welche Ränder ein Weg führt: o oben, u unten, l links, r rechts
export function raender(n, s, [dr, dc]) {
  const r = ((s / n) | 0) + dr,
    c = (s % n) + dc;
  return [r < 0 && 'o', r >= n && 'u', c < 0 && 'l', c >= n && 'r'].filter(Boolean);
}

// Steht der Figur auf s nur jemand im Weg nach z? Liefert dessen Feld, null wenn sie so gar nicht zieht.
export function versperrt(g, s, z) {
  const { n } = g.f,
    leer = { f: g.f, b: g.b.map((x, i) => (i === s || i === z ? x : 0)) },
    [w] = schlagwege(leer, s, z);
  if (!w) return null;
  const k = laenge(w);
  if (Math.abs(g.b[s]) < 3) return null;
  for (let i = 1; i < k; i++) {
    const q = at(((s / n) | 0) + (w[0] / k) * i, (s % n) + (w[1] / k) * i);
    if (g.b[q]) return q;
  }
  return null;
}

// Zufällige Aufgabe auf n × n. art ist die Figur, die schlägt, 0 für irgendeine. Bei wer schlägt Dunkel und gefragt ist der
// Angreifer, sonst schlägt Hell und gefragt ist das Opfer. ecke: über zwei Ränder zugleich, das können nur Bauer und
// Springer. Ergebnis: {g, wer, von, nach, weg, loesung}
export function uebung({ n = 5, art = 0, wer = false, ecke = false } = {}) {
  const f = feld(n),
    sg = wer ? -1 : 1;
  for (let versuch = 0; versuch < 20000; versuch++) {
    const g = { f, b: Array(n * n).fill(0) },
      { b } = g,
      von = wuerfel(n * n),
      r = (von / n) | 0,
      c = von % n,
      aussen = (d) => raender(n, von, d).length > 0,
      // Steht der Doppelgänger, von dem aus der Weg d zum Ziel z führt, noch auf dem Lernbrett?
      sichtbar = (z, d) =>
        [((z / n) | 0) - d[0], (z % n) - d[1]].every((x) => x >= -WEIT && x < n + WEIT);
    b[von] = (art || waehle([1, 2, 2, 3, 3, 4, 5])) * sg;

    // Ziel, das über den Rand zu schlagen ist
    const ziele = b.flatMap((_, z) => {
      const w = z === von ? undefined : schlagwege(g, von, z).find(aussen);
      if (!w || !sichtbar(z, w)) return [];
      return ecke && raender(n, von, w).length < 2 ? [] : [z];
    });
    if (!ziele.length) continue;
    const nach = waehle(ziele);
    b[nach] = waehle([1, 2, 3, 4]) * -sg;

    // Direkte Wege versperren
    const direkt = schlagwege(g, von, nach).filter((d) => !aussen(d));
    if (direkt.some((d) => laenge(d) < 2)) continue;
    for (const d of direkt) {
      const k = laenge(d),
        i = 1 + wuerfel(k - 1);
      b[at(r + (d[0] / k) * i, c + (d[1] / k) * i)] = waehle([1, 2, 3]) * sg;
    }

    const setze = (seite) => {
      const q = wuerfel(n * n);
      if (!b[q]) b[q] = waehle([1, 2, 3, 4]) * seite;
    };
    const mehr = n > 5 ? 1 : 0;
    for (let i = 0; i < 3 + mehr; i++) setze(-1);
    for (let i = 0; i < 1 + mehr + wuerfel(2); i++) setze(1);

    // Erst jetzt steht fest, ob die Aufgabe eindeutig ist
    const dunkle = b.flatMap((x, q) => (x < 0 ? [q] : [])),
      richtig = dunkle.filter((q) => (wer ? trifft(g, q, nach) : trifft(g, von, q))),
      wegeJetzt = schlagwege(g, von, nach);
    if (dunkle.length < 3 || dunkle.length > 5 || richtig.length !== 1) continue;
    if (!trifft(g, von, nach) || !wegeJetzt.length || !wegeJetzt.every(aussen)) continue;
    if (!sichtbar(nach, wegeJetzt[0])) continue;
    return { g, wer, von, nach, weg: wegeJetzt[0], loesung: wer ? von : nach };
  }
  throw new Error('Keine Aufgabe gefunden');
}
