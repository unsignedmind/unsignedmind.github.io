// Suche für Coach und Rückblick. Sie bewertet wie die des Bots, merkt sich aber Stellungen und sieht dadurch in
// derselben Zeit einige Halbzüge weiter. Der Bot behält seine eigene, denn auf ihr beruhen seine Elo-Werte.
import { bewerte } from './bewertung.js';
import { QUIET, WERT, WIN } from './konstanten.js';
import { ende, erzeugeZuege, fuehreAus, nimmZurueck } from './regeln.js';
import { pruefeZeit } from './suche.js';

// Ab diesem Betrag steht der Ausgang fest, der Rest ist die Zahl der Halbzüge bis dahin
const SICHER = WIN - 200;

// ---- Schlüssel einer Stellung: zwei Zahlen zu 32 Bit, je Figur auf einem Feld ein fester Zufallswert
let saat = 1;
const zufall32 = () => {
  saat = (saat + 0x6d2b79f5) | 0;
  let t = Math.imul(saat ^ (saat >>> 15), 1 | saat);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) | 0;
};
const tafel = (n) => Int32Array.from({ length: n }, zufall32);
const FIGUR = [tafel(49 * 11), tafel(49 * 11)];
const RUHE = [tafel(QUIET + 1), tafel(QUIET + 1)];
const AM_ZUG = [zufall32(), zufall32()];
let k0 = 0;
let k1 = 0;

function wechsle(s, x) {
  const i = s * 11 + x + 5;
  k0 ^= FIGUR[0][i];
  k1 ^= FIGUR[1][i];
}

// ---- Gedächtnis: Bewertung, bester Zug, Tiefe und ob der Wert genau ist oder nur eine Schranke
const PLAETZE = 1 << 19;
const [GENAU, MINDESTENS, HOECHSTENS] = [0, 1, 2];
let gemerkt = null; // erst beim ersten Gebrauch angelegt
let gilt = ''; // Brett und Figurenzahl am Anfang, für die das Gedächtnis gilt
let killer; // je Halbzug zwei ruhige Züge, die zuletzt abgeschnitten haben
let erfolg; // je Seite und Zug, wie oft er abgeschnitten hat

const nummer = (m) => m.from * 49 + m.to;

// Vor jeder Suche aufrufen, das Brett von g muss aktiv sein
export function bereiteVor(g) {
  const fuer = g.f.k + '|' + g.max;
  if (!gemerkt || gilt !== fuer)
    gemerkt = {
      a: new Int32Array(PLAETZE),
      b: new Int32Array(PLAETZE),
      wert: new Int32Array(PLAETZE),
      zug: new Int16Array(PLAETZE),
      tiefe: new Int8Array(PLAETZE),
      art: new Int8Array(PLAETZE),
    };
  gilt = fuer;
  killer = new Int32Array(200).fill(-1);
  erfolg = new Float64Array(2 * 49 * 49);
  k0 = k1 = 0;
  g.b.forEach((x, s) => x && wechsle(s, x));
  if (g.turn) {
    k0 ^= AM_ZUG[0];
    k1 ^= AM_ZUG[1];
  }
}

// Zug ausführen und zurücknehmen samt Schlüssel. Läuft die Zeit ab, bleibt g mitten in der Suche stehen: Sie rechnet
// deshalb auf einer Kopie, und ein try/finally in jedem Knoten kostet spürbar Tempo.
function mach(g, m) {
  const a = k0,
    b = k1,
    zieht = m.from >= 0;
  if (zieht) {
    wechsle(m.from, g.b[m.from]);
    if (g.b[m.to]) wechsle(m.to, g.b[m.to]);
  }
  const u = fuehreAus(g, m);
  if (zieht) wechsle(m.to, g.b[m.to]);
  k0 ^= AM_ZUG[0];
  k1 ^= AM_ZUG[1];
  u.k0 = a;
  u.k1 = b;
  return u;
}

function nimm(g, m, u) {
  nimmZurueck(g, m, u);
  k0 = u.k0;
  k1 = u.k1;
}

function endwert(g, ply) {
  const e = ende(g);
  if (!e) return null;
  return e.sieger < 0 ? 0 : (e.sieger === g.turn ? 1 : -1) * (WIN - ply);
}

// Gemerkter Zug zuerst, dann Schlagzüge, dann ruhige Züge, die sich schon bewährt haben
function ordne(g, zs, merk, ply) {
  for (const m of zs) {
    const opfer = m.from >= 0 ? Math.abs(g.b[m.to]) : 0,
      n = nummer(m);
    m.o =
      n === merk
        ? 1e9
        : opfer
          ? 1e6 + WERT[opfer] * 10 - WERT[m.t]
          : ply && (n === killer[ply * 2] || n === killer[ply * 2 + 1])
            ? 9e5
            : m.from < 0
              ? 0
              : Math.min(8e5, erfolg[g.turn * 2401 + n]);
  }
  return zs.sort((a, b) => b.o - a.o);
}

function ruhesuche(g, al, be, ply, d) {
  pruefeZeit();
  const e = endwert(g, ply);
  if (e !== null) return e;
  const w = bewerte(g);
  if (w >= be || d <= 0) return w;
  if (w > al) al = w;
  for (const m of ordne(g, erzeugeZuege(g, true), -1, 0)) {
    const u = mach(g, m),
      v = -ruhesuche(g, -be, -al, ply + 1, d - 1);
    nimm(g, m, u);
    if (v >= be) return v;
    if (v > al) al = v;
  }
  return al;
}

function suche(g, d, al, be, ply) {
  if (d <= 0) return ruhesuche(g, al, be, ply, 6);
  pruefeZeit();
  const e = endwert(g, ply);
  if (e !== null) return e;
  // Die Züge ohne Schlagen gehören nur zur Stellung, wenn das Zählen am Ende in Reichweite ist
  const ruhe = g.quiet >= 10 || g.quiet + d + 2 >= QUIET ? g.quiet : 0,
    a = k0 ^ RUHE[0][ruhe],
    b = k1 ^ RUHE[1][ruhe],
    i = a & (PLAETZE - 1),
    t = gemerkt;
  let merk = -1;
  if (t.a[i] === a && t.b[i] === b) {
    merk = t.zug[i];
    if (t.tiefe[i] >= d) {
      let v = t.wert[i];
      if (v > SICHER) v -= ply;
      else if (v < -SICHER) v += ply;
      const art = t.art[i];
      if (art === GENAU || (art === MINDESTENS ? v >= be : v <= al)) return v;
    }
  }
  const anfang = al;
  let best = -Infinity,
    zug = -1,
    k = 0;
  for (const m of ordne(g, erzeugeZuege(g), merk, ply)) {
    const ruhig = m.from < 0 || !g.b[m.to],
      nr = k++,
      u = mach(g, m);
    let v;
    if (!nr) v = -suche(g, d - 1, -be, -al, ply + 1);
    else {
      // Späte ruhige Züge erst flacher prüfen, alle zunächst nur darauf, ob sie besser sind als der beste
      const kuerzer = ruhig && d >= 3 && nr >= 4 ? (nr >= 12 && d >= 5 ? 2 : 1) : 0;
      v = -suche(g, d - 1 - kuerzer, -al - 1, -al, ply + 1);
      if (v > al && kuerzer) v = -suche(g, d - 1, -al - 1, -al, ply + 1);
      if (v > al && v < be) v = -suche(g, d - 1, -be, -al, ply + 1);
    }
    nimm(g, m, u);
    if (v > best) {
      best = v;
      zug = nummer(m);
    }
    if (v > al) al = v;
    if (al >= be) {
      if (ruhig && m.from >= 0) {
        if (killer[ply * 2] !== zug) {
          killer[ply * 2 + 1] = killer[ply * 2];
          killer[ply * 2] = zug;
        }
        erfolg[g.turn * 2401 + zug] += d * d;
      }
      break;
    }
  }
  t.a[i] = a;
  t.b[i] = b;
  t.zug[i] = zug;
  t.tiefe[i] = d;
  t.art[i] = best >= be ? MINDESTENS : best <= anfang ? HOECHSTENS : GENAU;
  t.wert[i] = best > SICHER ? best + ply : best < -SICHER ? best - ply : best;
  return best;
}

// Wert des Zuges m für die Seite, die ihn macht, d Halbzüge danach. Ist er nicht größer als al, nur eine Schranke.
export function bewerteTief(g, m, d, al) {
  const u = mach(g, m);
  let v = al > -Infinity ? -suche(g, d, -al - 1, -al, 1) : Infinity;
  if (v > al) v = -suche(g, d, -Infinity, -al, 1);
  nimm(g, m, u);
  return v;
}
