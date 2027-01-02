// Form einer gespeicherten Partie, auf dem Gerät wie im Online-Konto
import { istObjekt, istZahl } from '../state/speicher.ts';
import type { Einstellung, Seite, Stellung, Wertung } from '../state/typen.ts';
import { istEinstellung, istGrundstellung } from './pruefen.ts';

// Jede beendete Partie, gespeichert als Stellung nach dem Aufstellen plus Züge
export interface Archivpartie {
  readonly id: number; // Zeitpunkt
  readonly o: Einstellung;
  readonly g: Pick<Stellung, 'f' | 'b' | 'turn' | 'start' | 'max'>;
  readonly z: readonly (readonly [von: number, nach: number] | 0)[]; // 0 ausgesetzt
  readonly s: -1 | 0 | 1; // Sieger
  readonly auf?: Seite | -1; // fehlt, wenn die Partie zu Ende gespielt ist
  readonly v?: boolean; // aus dem Rückblick weitergespielt
  readonly wertung?: Wertung; // Bot-Elo vor und nach der Partie, fehlt ungewertet und bei älteren
  readonly zurueck?: boolean; // mit „Rückgängig“ gespielt, fehlt bei älteren Partien
}

export function istArchivpartie(x: unknown): x is Archivpartie {
  if (!istObjekt(x) || !istZahl(x.id) || !istEinstellung(x.o) || !istGrundstellung(x.g))
    return false;
  const felder = x.g.b.length;
  const istFeld = (s: unknown) =>
    Number.isInteger(s) && (s as number) >= 0 && (s as number) < felder;
  return (
    [-1, 0, 1].includes(x.s as number) &&
    Array.isArray(x.z) &&
    x.z.every((m) => m === 0 || (Array.isArray(m) && m.length === 2 && m.every(istFeld)))
  );
}
