// Spielt die Klänge ab. Aufrufen, wo etwas geschieht, nie beim Zeichnen oder in Effekten.
import type { Ausgang, Stellung, Zug } from '../engine/index.js';
import { useLager } from '../state/hooks.ts';
import { baueLager } from '../state/lager.ts';
import { liesText, SCHLUESSEL, schreibeText } from '../state/speicher.ts';
import { KLAENGE, type Klang, type Klangname, type Klangzusatz } from './klaenge.js';
import { endklang, zugklang } from './zugklang.js';

const LAUTSTAERKE = 0.8;
const LANDET = 0.2; // Animation in styles/brett.css, kurz vor deren Ende
const LANDET_LANG = 0.45; // dieselbe im Rückblick
const GEDULD = 400; // ms, so spät darf ein Klang nach dem Aufwecken noch kommen

// Safari hatte Web Audio lange nur mit Vorsatz, die Art der Wiedergabe kennt bisher nur Safari
declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
  interface Navigator {
    audioSession?: { type: string };
  }
}

const lager = baueLager(() => ({ an: liesText(SCHLUESSEL.ton) !== 'aus' }));
let ctx: AudioContext | null = null;
let ausgang: GainNode | null = null; // alle laufenden Klänge, lässt sich im Ganzen abklemmen

export const tonAn = (): boolean => lager.lies().an;
export const useTon = (): boolean => useLager(lager, (z) => z.an);

export function schalteTon(an: boolean): void {
  lager.setze({ an });
  schreibeText(SCHLUESSEL.ton, an ? 'an' : 'aus');
  if (an) wecke();
  else stille();
}

function stille(): void {
  ausgang?.disconnect();
  ausgang = null;
}

// Browser geben Ton erst nach einer Berührung frei, und iOS hält ihn an, wenn die App im Hintergrund war
function wecke(): void {
  const Klasse = window.AudioContext || window.webkitAudioContext;
  if (!tonAn() || !Klasse) return;
  if (!ctx) {
    // Musik aus anderen Apps läuft weiter, der Stummschalter des iPhones gilt
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    ctx = new Klasse();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

// Einmal beim Start
export function starteTon(): void {
  for (const was of ['pointerup', 'click', 'keydown']) addEventListener(was, wecke, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stille();
      ctx.suspend().catch(() => {});
    } else wecke();
  });
}

interface Klangoptionen extends Klangzusatz {
  nach?: number; // s, so viel später
  r?: number; // Tonhöhe als Faktor
}

function spieleJetzt(
  ctx: AudioContext,
  [d, klang]: Klang,
  { nach = 0, r = 1, ...zusatz }: Klangoptionen,
): void {
  if (!ausgang) {
    ausgang = ctx.createGain();
    ausgang.gain.value = LAUTSTAERKE;
    ausgang.connect(ctx.destination);
  }
  const ziel = ctx.createGain();
  ziel.connect(ausgang);
  klang({ ctx, ziel, t: ctx.currentTime + 0.01 + nach, r }, zusatz);
  setTimeout(() => ziel.disconnect(), (nach + d) * 1000 + 1500);
}

function starte(klang: Klang, o: Klangoptionen = {}): void {
  if (!tonAn() || !ctx || document.hidden) return;
  const k = ctx;
  if (k.state === 'running') return spieleJetzt(k, klang, o);
  // Wird gerade erst wach. Was zu lange warten musste, entfällt, sonst käme alles auf einmal.
  const seit = Date.now();
  k.resume()
    .then(() => {
      if (tonAn() && !document.hidden && Date.now() - seit < GEDULD) spieleJetzt(k, klang, o);
    })
    .catch(() => {});
}

const streue = () => 0.97 + Math.random() * 0.06; // damit viele Züge nicht gleich klingen

export const spiele = (name: Klangname, o?: Klangoptionen): void => starte(KLAENGE[name], o);

// Zug m in der Stellung g, aufrufen bevor er ausgeführt ist. lang: mit der langsamen Animation des Rückblicks
export function spieleZug(g: Stellung, m: Zug | null, lang = false): void {
  const z = tonAn() && zugklang(g, m);
  if (!z || !m) return;
  const landet = lang ? LANDET_LANG : LANDET;
  spiele(z.name, { landet, art: m.t, r: streue() * (z.tief ? 0.84 : 1) });
  if (z.rand) spiele('rand', { seite: z.rand, nach: lang ? 0.12 : 0 });
  if (z.dame) spiele('dame', { nach: landet + 0.08 });
}

// Ende e der Partie, mitZug: erst landet noch die letzte Figur
export const spieleEnde = (e: Pick<Ausgang, 'sieger'>, gegenBot: boolean, mitZug = false): void =>
  spiele(endklang(e, gegenBot), { nach: mitZug ? 0.5 : 0 });
