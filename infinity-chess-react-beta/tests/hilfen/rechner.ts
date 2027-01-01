// Attrappen für Tests von Abläufen: eine Seite ohne Inhalt und ein Rechner, dessen Antworten der Test auslöst.
// Vor dem Import von rechner/, router und ui/ton aufrufen, baueBrowser davor.
import * as engine from '../../src/engine/index.js';
import type { Rechenart } from '../../src/rechner/rechner.ts';

interface Auftrag {
  nr: number;
  fn: Rechenart;
  args: unknown[];
}

// Lässt alles laufen, was schon fertig ist. Geht auch mit angehaltenen Zeitgebern.
export const ruhe = (): Promise<void> => new Promise((r) => setImmediate(r));

export function baueSeite(): void {
  const adresse = { hash: '' };
  Object.assign(globalThis, {
    window: globalThis,
    document: { hidden: false, addEventListener() {}, removeEventListener() {} },
    location: adresse,
    history: { replaceState: (_x: unknown, _t: string, hash: string) => (adresse.hash = hash) },
  });
}

export function baueRechner() {
  let worker: Attrappe | undefined;
  let post: Auftrag[] = [];
  const spaeter: Auftrag[] = [];
  const merke = (w: Attrappe) => (worker = w);
  class Attrappe {
    onmessage?: (e: { data: unknown }) => void;
    constructor() {
      merke(this);
    }
    postMessage(x: Auftrag) {
      post.push(structuredClone(x));
    }
    terminate() {}
  }
  Object.assign(globalThis, { Worker: Attrappe });
  // Die Engine misst die Zeit mit Date.now, kurze Fristen halten die Tests schnell
  const rechne = ({ fn, args }: Auftrag) =>
    (engine[fn] as (...a: unknown[]) => unknown)(
      ...(fn === 'rate' || fn === 'beurteile' || fn === 'bot' ? [...args, 30] : args),
    );
  return {
    namen: () => post.map((x) => x.fn),
    offen: () => post.length,
    leere() {
      post = [];
      spaeter.length = 0;
    },
    // Beantwortet den ältesten Auftrag, ohne r mit dem echten Ergebnis
    antworte(r?: unknown) {
      const x = post.shift();
      if (x) worker?.onmessage?.({ data: { nr: x.nr, r: r === undefined ? rechne(x) : r } });
    },
    // Lässt den ältesten hängen, um ihn später zu beantworten
    ueberspringe() {
      const x = post.shift();
      if (x) spaeter.push(x);
    },
    antworteUebersprungen(r: unknown) {
      const x = spaeter.shift();
      if (x) worker?.onmessage?.({ data: { nr: x.nr, r } });
    },
    // Der älteste Auftrag scheitert im Worker und beim zweiten Versuch auf der Seite
    falleAus() {
      const x = post.shift();
      if (x) worker?.onmessage?.({ data: { nr: x.nr, fehler: 'kaputt' } });
    },
  };
}
