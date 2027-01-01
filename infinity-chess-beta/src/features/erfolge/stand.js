// Verdiente Erfolge auf diesem Gerät
import * as engine from '../../engine/index.js';
import { naechsterBot } from '../../data/botelo.js';
import { auswerten, dauerStufe, erfolg, reiseziel } from '../../data/erfolge.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';
import { sichern, state } from '../../state/zustand.js';

// hat: je Erfolg {stufe, am, elo, art, n}, reise: gewonnene Bretter wie armee-5
const gespeichert = lies(SCHLUESSEL.erfolge);
const stand = { hat: {}, reise: [], ...gespeichert };
const sichere = () => schreibe(SCHLUESSEL.erfolge, stand);

export const ersterStart = !gespeichert;

export const stufeVon = (id) => stand.hat[id]?.stufe ?? 0;
export const verdienst = (id) => stand.hat[id];
export const reise = () => stand.reise;

// Liefert {id, stufe}, wenn das mehr ist als bisher, sonst null
function verleihe(id, stufe, am, partie = {}) {
  if (stufe <= stufeVon(id)) return null;
  stand.hat[id] = { stufe, am, ...partie };
  return { id, stufe };
}

// q im Format von state.partie. null, wenn die Partie nicht zählt: nur gegen den Bot, ohne Coach und ohne Rückgängig
function beschreibePartie(q) {
  const { o, g, hist, letzt } = q,
    e = engine.ende(g);
  if (!e || o.sp !== 1 || o.hilfe || q.zurueck || q.variante) return null;
  return {
    ...engine.merkmale([...hist, { g, letzt }]),
    sieg: e.sieger === 0,
    art: o.art,
    n: g.f.n,
    elo: o.elo && naechsterBot(o.art, g.f.n, o.elo),
    gewertet: !!o.gewertet,
    eigene: q.wertung?.vor,
  };
}

// Schreibt eine Partie gut und liefert {neu: [{id, stufe}], knapp: {id, elo, ab} oder null}
function buche(q, am) {
  const p = beschreibePartie(q);
  if (!p) return null;
  const { art, n, elo } = p,
    treffer = auswerten(p),
    neu = treffer.map(({ id, stufe }) => verleihe(id, stufe, am, { art, n, elo })),
    ziel = reiseziel(p);
  if (ziel && !stand.reise.includes(ziel)) {
    stand.reise.push(ziel);
    neu.push(verleihe('weltreise', dauerStufe(erfolg('weltreise'), stand.reise.length), am));
  }
  // Die Liste beginnt mit den leichten, gezeigt wird der schwerste
  const schwach = elo && treffer.filter((t) => !t.stufe && !stufeVon(t.id)).at(-1);
  return {
    neu: neu.filter(Boolean),
    knapp: schwach ? { id: schwach.id, elo, ab: schwach.ab } : null,
  };
}

// Die laufende Partie, sobald sie zu Ende ist. Nach „Rückgängig“ zählt sie nicht noch einmal.
export function pruefePartie() {
  const { partie } = state;
  if (partie.erfolge || !engine.ende(partie.g)) return;
  const x = buche(partie, Date.now());
  if (!x) return;
  partie.erfolge = x;
  sichere();
  sichern();
}

// Serie an Tagesrätseln oder im Blicktraining. Liefert {id, stufe} bei einer neuen Stufe, sonst null.
export function pruefeDauer(id, wert) {
  const neu = verleihe(id, dauerStufe(erfolg(id), wert), Date.now());
  if (neu) sichere();
  return neu;
}

// Beim ersten Start mit Erfolgen: früher Geschafftes gutschreiben. partien sind nachgespielt, mit id als Zeitpunkt.
// Gespeichert wird nur, wenn es etwas gab: Ein Vermerk ließe neue Spieler aussehen, als hätten sie früher gespielt.
export function holeNach(partien, serien) {
  for (const { id, q } of partien) buche(q, id);
  for (const [id, wert] of Object.entries(serien)) pruefeDauer(id, wert);
  if (partien.length) sichere();
}
