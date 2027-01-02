// Rechnet im Hintergrund-Worker, damit die Seite flüssig bleibt. Ohne Worker rechnet die Seite selbst.
// Es gibt einen Worker, er arbeitet der Reihe nach: Wer zuerst ruft, bekommt zuerst seine Antwort.
import * as engine from '../engine/index.js';

type Engine = typeof engine;
export type Rechenart =
  'bot' | 'verdeckt' | 'rate' | 'beurteile' | 'beste' | 'raetselantwort' | 'remisAntwort';

interface Auftrag {
  fn: Rechenart;
  args: unknown[];
  res(r: unknown): void;
  rej(fehler: unknown): void;
}
type Antwort = { nr: number; r: unknown } | { nr: number; fehler: string };

const PAUSE = 60; // ms, damit die Seite vorher noch zeichnet

const offen = new Map<number, Auftrag>();
let nr = 0;
let worker: Worker | null = null;
let gestartet = false;

const rechneDirekt = ({ fn, args, res, rej }: Auftrag) =>
  setTimeout(() => {
    try {
      // Auf Kopien wie im Worker: Die Suche zieht auf der Stellung, und im Lager sind sie eingefroren
      res((engine[fn] as (...a: unknown[]) => unknown)(...structuredClone(args)));
    } catch (e) {
      rej(e);
    }
  }, PAUSE);

// Der Worker ist ausgefallen: Ab jetzt rechnet die Seite, offene Aufträge holt sie nach
function gibAuf() {
  worker?.terminate();
  worker = null;
  const auftraege = [...offen.values()];
  offen.clear();
  auftraege.forEach(rechneDirekt);
}

// Einmal beim Start rufen, sonst geschieht es mit dem ersten Auftrag
export function starteRechner(): void {
  if (gestartet) return;
  gestartet = true;
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Antwort>) => {
      const auftrag = offen.get(data.nr);
      if (!auftrag) return;
      offen.delete(data.nr);
      if ('fehler' in data)
        rechneDirekt(auftrag); // ein zweiter Versuch, dann erfährt es der Aufrufer
      else auftrag.res(data.r);
    };
    worker.onerror = gibAuf;
    worker.onmessageerror = gibAuf;
  } catch {
    worker = null;
  }
}

// Ruft die Engine-Funktion fn auf. Der Auftrag ist sofort eingereiht, nicht erst beim await. Schlägt auch der zweite Versuch
// fehl, wird das Promise abgelehnt: Aufrufer müssen das abfangen, damit nichts hängen bleibt.
export function rechne<F extends Rechenart>(
  fn: F,
  ...args: Parameters<Engine[F]>
): Promise<ReturnType<Engine[F]>> {
  starteRechner();
  return new Promise((res, rej) => {
    const auftrag: Auftrag = { fn, args, res: res as (r: unknown) => void, rej };
    if (!worker) return rechneDirekt(auftrag);
    offen.set(++nr, auftrag);
    worker.postMessage({ nr, fn, args });
  });
}
