// Kleiner Zustandsspeicher. Jeder Bereich hat seinen eigenen, React hört über state/hooks.ts zu.
// Ändern dürfen nur Aktionen, nie Render oder Effekte.
export interface Lager<T> {
  lies(): T;
  setze(aenderung: Partial<T> | ((z: T) => Partial<T>)): void;
  abonniere(f: () => void): () => void;
  zuruecksetzen(): void;
}

// Im fertigen Build entfällt das Einfrieren
const FRIERT_EIN = typeof __FRIERT_EIN__ === 'undefined' || __FRIERT_EIN__;
declare const __FRIERT_EIN__: boolean | undefined;

const gefroren = new WeakSet<object>();

// Friert Listen und einfache Objekte samt Inhalt ein: Wer eine Stellung verändert, statt eine neue zu bauen, merkt es sofort
export function friereEin<T>(x: T): T {
  if (typeof x !== 'object' || x === null || gefroren.has(x)) return x;
  const art = Object.getPrototypeOf(x);
  if (!Array.isArray(x) && art !== Object.prototype && art !== null) return x; // Set, Element, …
  gefroren.add(x);
  Object.freeze(x);
  for (const wert of Object.values(x)) friereEin(wert);
  return x;
}

export function baueLager<T extends object>(anfang: () => T): Lager<T> {
  const frisch = () => {
    const z = anfang();
    return FRIERT_EIN ? friereEin(z) : z;
  };
  let zustand = frisch();
  const hoerer = new Set<() => void>();
  const melde = () => {
    for (const f of [...hoerer]) f();
  };
  return {
    lies: () => zustand,
    setze(aenderung) {
      const neu = typeof aenderung === 'function' ? aenderung(zustand) : aenderung;
      const felder = Object.keys(neu) as (keyof T)[];
      if (felder.every((k) => k in zustand && Object.is(neu[k], zustand[k]))) return;
      zustand = { ...zustand, ...neu };
      if (FRIERT_EIN) friereEin(zustand);
      melde();
    },
    abonniere(f) {
      hoerer.add(f);
      return () => {
        hoerer.delete(f);
      };
    },
    zuruecksetzen() {
      zustand = frisch();
      melde();
    },
  };
}
