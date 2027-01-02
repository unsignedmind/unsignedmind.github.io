// Zeitlimit und Vorlauf. Beide laufen nur, wenn die Partie offen ist und nichts davor liegt.
// Was nach Ablauf geschieht, geben die Aufrufer als Funktion mit.
import * as engine from '../../engine/index.js';
import { istBot } from '../../state/abfragen.ts';
import { istOffen } from '../../state/dialog.ts';
import { partieLager } from '../../state/partie.ts';
import { routeLager } from '../../state/route.ts';
import type { Partie } from '../../state/typen.ts';
import { uhrLager } from '../../state/uhr.ts';
import { spiele } from '../../ui/ton.ts';

export const KNAPP = 3000; // ab hier ist die Uhr rot und tickt
// Vorbereitung: 5 Sekunden aufs fertige Brett schauen, gilt für beide Seiten, gezogen wird erst danach
export const VORMS = 5000;

type Takt = ReturnType<typeof setInterval>;

// Beim Aufstellen läuft die Zeit erst, wenn die erste eigene Figur steht (zu zweit offen: die erste überhaupt)
export function wartet(partie: Partie): boolean {
  const { g, o } = partie;
  if (!o.zeit || !engine.setzen(g) || istBot(partie)) return false;
  return o.sp === 1 || g.blind ? !engine.zahl(g, g.turn) : !engine.zahl(g, 0) && !engine.zahl(g, 1);
}

export const pausiert = (): boolean =>
  routeLager.lies().route !== 'partie' ||
  document.hidden ||
  istOffen('opt') ||
  istOffen('frage') ||
  istOffen('neues') ||
  !!partieLager.lies().partie.decke;

// Ruft f mit der vergangenen Zeit auf. Auch in der Pause rückt die Marke weiter, damit danach nichts nachgeholt wird.
function baueTakt(ms: number, f: (vergangen: number) => void) {
  let takt: Takt | undefined;
  let marke = 0;
  return {
    starte() {
      marke = Date.now();
      takt ??= setInterval(() => {
        const jetzt = Date.now();
        const vergangen = jetzt - marke;
        marke = jetzt;
        if (!pausiert()) f(vergangen);
      }, ms);
    },
    halte() {
      clearInterval(takt);
      takt = undefined;
    },
  };
}

let nachVorlauf = () => {};
const vorlauf = baueTakt(100, (vergangen) => {
  const vorMs = (uhrLager.lies().vorMs ?? 0) - vergangen;
  if (vorMs > 0) return uhrLager.setze({ vorMs });
  vorAus();
  nachVorlauf();
});

export function vorbereiten(danach: () => void): void {
  nachVorlauf = danach;
  uhrLager.setze({ vorMs: VORMS });
  vorlauf.starte();
}

export function vorAus(): void {
  vorlauf.halte();
  uhrLager.setze({ vorMs: null });
}

let beiAblauf = () => {};
let getickt = 0; // Sekunde, zu der es zuletzt getickt hat
const uhr = baueTakt(200, (vergangen) => {
  const restMs = uhrLager.lies().restMs - vergangen;
  uhrLager.setze({ restMs });
  if (restMs <= 0) {
    uhrAus();
    return beiAblauf();
  }
  const sek = Math.ceil(restMs / 1000);
  if (restMs <= KNAPP && sek !== getickt) {
    getickt = sek;
    spiele('tick');
  }
});

// Jeder Aufruf gibt die volle Zeit für einen Zug
export function uhrAn(danach: () => void): void {
  const { partie } = partieLager.lies();
  if (!partie.o.zeit) return;
  if (wartet(partie)) return uhrAus();
  beiAblauf = danach;
  getickt = 0;
  uhrLager.setze({ laeuft: true, restMs: partie.o.zeit * 1000 });
  uhr.starte();
}

export function uhrAus(): void {
  uhr.halte();
  uhrLager.setze({ laeuft: false });
}
