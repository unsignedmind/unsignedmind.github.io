import { aktiviereFeld } from './brett.js';
import { ende, erzeugeZuege, fuehreAus, kopie, nimmZurueck, zahl } from './regeln.js';
import { sortiere } from './suche.js';

// Rätsel: erzwungener Sieg in höchstens n eigenen Zügen
function erzwingtSieg(g, n) {
  const p = g.turn,
    nötig = zahl(g, 1 - p) - 1;
  if (nötig > n) return false;
  for (const m of erzeugeZuege(g, nötig === n)) {
    const u = fuehreAus(g, m),
      e = ende(g),
      ok = e ? e.sieger === p : n > 1 && verliertImmer(g, n - 1);
    nimmZurueck(g, m, u);
    if (ok) return true;
  }
  return false;
}

function verliertImmer(g, n) {
  const v = g.turn;
  for (const m of sortiere(g, erzeugeZuege(g))) {
    const u = fuehreAus(g, m),
      e = ende(g),
      ok = e ? e.sieger === 1 - v : erzwingtSieg(g, n);
    nimmZurueck(g, m, u);
    if (!ok) return false;
  }
  return true;
}

export const loesungen = (g0, n) => {
  aktiviereFeld(g0.f);
  const g = kopie(g0),
    p = g.turn;
  return erzeugeZuege(g).filter((m) => {
    const u = fuehreAus(g, m),
      e = ende(g),
      ok = e ? e.sieger === p : n > 1 && verliertImmer(g, n - 1);
    nimmZurueck(g, m, u);
    return ok;
  });
};

// Antwort des Gegners im Rätsel, wenn noch n eigene Züge übrig sind: Widerlegung oder längster Widerstand
export function raetselantwort(g0, n) {
  aktiviereFeld(g0.f);
  const g = kopie(g0),
    v = g.turn,
    zs = sortiere(g, erzeugeZuege(g));
  let best = zs[0],
    bl = -1;
  for (const m of zs) {
    const u = fuehreAus(g, m),
      e = ende(g);
    let l = 1;
    if (e ? e.sieger !== 1 - v : !erzwingtSieg(g, n)) {
      nimmZurueck(g, m, u);
      return { m, ok: false };
    }
    if (!e) while (l < n && !erzwingtSieg(g, l)) l++;
    nimmZurueck(g, m, u);
    if (l > bl) {
      bl = l;
      best = m;
    }
  }
  return { m: best, ok: true };
}
