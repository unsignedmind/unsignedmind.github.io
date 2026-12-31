// Rechnet im Hintergrund-Worker, damit die Seite flüssig bleibt. Ohne Worker rechnet die Seite selbst.
import * as engine from './index.js';

const offen = new Map();
let nr = 0;
let worker = null;

const rechneDirekt = ({ fn, args, res }) => setTimeout(() => res(engine[fn](...args)), 60);

try {
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    offen.get(data.nr)?.res(data.r);
    offen.delete(data.nr);
  };
  worker.onerror = () => {
    worker = null;
    for (const auftrag of offen.values()) rechneDirekt(auftrag);
    offen.clear();
  };
} catch {
  worker = null;
}

// Ruft die Engine-Funktion fn auf und liefert ihr Ergebnis als Promise
export const rechne = (fn, ...args) =>
  new Promise((res) => {
    const auftrag = { res, fn, args };
    if (!worker) return rechneDirekt(auftrag);
    offen.set(++nr, auftrag);
    worker.postMessage({ nr, fn, args });
  });
