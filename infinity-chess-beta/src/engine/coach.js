import { beste } from './analyse.js';
import { aktiviereFeld } from './brett.js';
import { WERT } from './konstanten.js';
import { loesungen, raetselantwort } from './raetsel.js';
import { ende, erzeugeZuege, fuehreAus, kopie } from './regeln.js';

const gleich = (a, b) => a.from === b.from && a.to === b.to;

// Schlagzüge, der verlockendste zuerst: wertvolles Opfer, geschlagen von einer billigen Figur
function schlagzuege(g) {
  aktiviereFeld(g.f);
  const wert = (m) => WERT[Math.abs(g.b[m.to])] * 10 - WERT[m.t];
  return erzeugeZuege(kopie(g), true).sort((a, b) => wert(b) - wert(a));
}

function nach(g, m) {
  const h = kopie(g);
  aktiviereFeld(g.f);
  fuehreAus(h, m);
  return h;
}

// Stärkste Antwort auf den Zug m, null wenn die Partie damit endet
function antwortAuf(g, m, ms) {
  const h = nach(g, m);
  return ende(h) ? null : beste(h, 1, null, ms).liste[0];
}

// Rätsel mit noch n eigenen Zügen: Lösung und der verlockendste falsche Zug samt Widerlegung
function raetselrat(g, n) {
  const alle = loesungen(g, n);
  if (!alle.length) return null;
  let statt = null;
  const m = n > 1 && schlagzuege(g).find((x) => !alle.some((l) => gleich(l, x)));
  if (m) {
    const h = nach(g, m);
    if (!ende(h)) statt = { m, antwort: raetselantwort(h, n - 1).m };
  }
  return { m: alle[0], statt };
}

// Bester Zug und zum Vergleich der verlockendste andere Schlagzug, beide in derselben Suche bewertet.
// w und ges sind die Werte des besten und des anderen Zuges für die Seite am Zug.
export function rate(g, n, ms = 1000) {
  if (n) return raetselrat(g, n);
  const [erster, zweiter] = schlagzuege(g);
  let r = beste(g, 1, erster ?? null, ms);
  const m = r.liste[0];
  let anderer = erster;
  if (erster && gleich(erster, m)) {
    anderer = zweiter;
    if (zweiter) r = beste(g, 1, zweiter, ms / 2);
  }
  if (!anderer || r.ges === null || gleich(anderer, r.liste[0])) return { m, statt: null };
  return {
    m,
    statt: { m: anderer, w: r.liste[0].w, ges: r.ges, antwort: antwortAuf(g, anderer, ms / 4) },
  };
}

// Wie gut war der gespielte Zug m?
export function beurteile(g, m, ms = 500) {
  const r = beste(g, 1, m, ms),
    best = r.liste[0];
  return {
    best,
    bester: gleich(best, m),
    w: best.w,
    ges: r.ges,
    antwort: gleich(best, m) ? null : antwortAuf(g, m, ms / 2),
  };
}
