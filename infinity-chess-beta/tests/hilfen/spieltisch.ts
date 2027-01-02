// Eine Partie ohne Seite: Attrappen für Browser, Worker und Uhr. Vor dem Import von features/ laden.
import { mock } from 'node:test';
import { baueBrowser } from './browser.ts';

interface Auftrag {
  nr: number;
  fn: string;
  args: unknown[];
}

export const browser = baueBrowser();
export const seite = { hidden: false };
export const auftraege: Auftrag[] = []; // noch unbeantwortet
let worker: RechnerAttrappe;
const merke = (w: RechnerAttrappe) => (worker = w);

class RechnerAttrappe {
  onmessage?: (e: { data: unknown }) => void;
  onerror?: () => void;
  constructor() {
    merke(this);
  }
  postMessage(x: Auftrag) {
    auftraege.push(x);
  }
  terminate() {}
}
Object.assign(globalThis, {
  Worker: RechnerAttrappe,
  document: seite,
  location: { hash: '' },
  history: { replaceState() {}, pushState() {} },
  scrollTo() {},
});
mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.UTC(2027, 0, 13, 9) });

// Lässt alles laufen, was auf Promises wartet
export const ruhe = async (): Promise<void> => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
export const vor = async (ms: number): Promise<void> => {
  for (let rest = ms; rest > 0; rest -= 50) {
    mock.timers.tick(Math.min(50, rest));
    await ruhe();
  }
};

const nimm = (fn: string): Auftrag => {
  const i = auftraege.findIndex((a) => a.fn === fn);
  if (i < 0) throw new Error(`Kein Auftrag ${fn}, offen: ${auftraege.map((a) => a.fn).join()}`);
  return auftraege.splice(i, 1)[0];
};
export const antworte = async (fn: string, r: unknown): Promise<void> => {
  worker.onmessage?.({ data: { nr: nimm(fn).nr, r } });
  await ruhe();
};
export const scheitere = async (fn: string): Promise<void> => {
  worker.onmessage?.({ data: { nr: nimm(fn).nr, fehler: 'kaputt' } });
  await ruhe();
};
