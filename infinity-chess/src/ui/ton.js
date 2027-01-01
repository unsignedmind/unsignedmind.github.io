// Spielt die Klänge ab. Aufrufen, wo etwas geschieht, nie in zeichne(): Das läuft auch ohne neuen Zug.
import { liesText, SCHLUESSEL, schreibeText } from '../state/speicher.js';
import { KLAENGE } from './klaenge.js';
import { STIMMEN } from './stimmen.js';
import { endklang, STIMMUNG, zugklang } from './zugklang.js';

const LAUTSTAERKE = 0.8;
const STIMME = 0.5; // die Bots sind leiser als die Züge
const LANDET = 0.2; // Animation in styles/brett.css, kurz vor deren Ende
const LANDET_LANG = 0.45; // dieselbe im Rückblick
const GEDULD = 400; // ms, so spät darf ein Klang nach dem Aufwecken noch kommen

let an = liesText(SCHLUESSEL.ton) !== 'aus';
let ctx = null;
let ausgang = null; // alle laufenden Klänge, lässt sich im Ganzen abklemmen

export const tonAn = () => an;

export function schalteTon(neu) {
  an = neu;
  schreibeText(SCHLUESSEL.ton, an ? 'an' : 'aus');
  if (an) wecke();
  else stille();
}

function stille() {
  ausgang?.disconnect();
  ausgang = null;
}

// Browser geben Ton erst nach einer Berührung frei, und iOS hält ihn an, wenn die App im Hintergrund war
function wecke() {
  const Klasse = window.AudioContext || window.webkitAudioContext;
  if (!an || !Klasse) return;
  if (!ctx) {
    // Musik aus anderen Apps läuft weiter, der Stummschalter des iPhones gilt
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    ctx = new Klasse();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

export function initTon() {
  for (const was of ['pointerup', 'click', 'keydown']) addEventListener(was, wecke, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stille();
      ctx.suspend().catch(() => {});
    } else wecke();
  });
}

function spieleJetzt([d, klang, pegel = 1], { nach = 0, r = 1, laut = 1, biege = 0, ...zusatz }) {
  if (!ausgang) {
    ausgang = ctx.createGain();
    ausgang.gain.value = LAUTSTAERKE;
    ausgang.connect(ctx.destination);
  }
  const ziel = ctx.createGain();
  ziel.gain.value = laut * pegel;
  ziel.connect(ausgang);
  klang({ ctx, ziel, t: ctx.currentTime + 0.01 + nach, r, biege, d }, zusatz);
  setTimeout(() => ziel.disconnect(), (nach + d) * 1000 + 1500);
}

function starte(klang, o = {}) {
  if (!an || !ctx || document.hidden) return;
  if (ctx.state === 'running') return spieleJetzt(klang, o);
  // Wird gerade erst wach. Was zu lange warten musste, entfällt, sonst käme alles auf einmal.
  const seit = Date.now();
  ctx
    .resume()
    .then(() => {
      if (an && !document.hidden && Date.now() - seit < GEDULD) spieleJetzt(klang, o);
    })
    .catch(() => {});
}

const streue = () => 0.97 + Math.random() * 0.06; // damit viele Züge nicht gleich klingen

export const spiele = (name, o) => starte(KLAENGE[name], o);

// Zug m in der Stellung g, aufrufen bevor er ausgeführt ist. lang: mit der langsamen Animation des Rückblicks
export function spieleZug(g, m, lang) {
  const z = an && zugklang(g, m);
  if (!z) return;
  const landet = lang ? LANDET_LANG : LANDET;
  spiele(z.name, { landet, art: m.t, r: streue() * (z.tief ? 0.84 : 1) });
  if (z.rand) spiele('rand', { seite: z.rand, nach: lang ? 0.12 : 0 });
  if (z.dame) spiele('dame', { nach: landet + 0.08 });
}

// Ende e der Partie, mitZug: erst landet noch die letzte Figur
export const spieleEnde = (e, gegenBot, mitZug) =>
  spiele(endklang(e, gegenBot), { nach: mitZug ? 0.5 : 0 });

// Laut eines Bots. Er wartet, bis der Zug oder der Klang zum Ende vorbei ist.
const WARTE = { beginn: 0.15, dame: 0.85, sieg: 1.4, niederlage: 1.8, remis: 1.2 };
export function spieleStimme(name, was) {
  const s = STIMMUNG[was];
  if (s === undefined) return;
  starte(STIMMEN[name], {
    laut: STIMME,
    nach: WARTE[was] ?? 0.45,
    r: streue() * [0.88, 1, 1.08][s + 1],
    biege: s * 250,
  });
}
