// Siege, Remis und Niederlagen gegen einen Gegner, über alle Online-Bretter
import type { Onlinepartie } from '../../state/online.ts';
import { ladeVergangene } from '../onlinepartie/ablauf.ts';

export type Ausgang = 's' | 'r' | 'n';
export type Bilanz = Readonly<Record<Ausgang, number>>;

const HOECHSTENS = 500;

// Eigener Ausgang der beendeten Partie, null ohne Wertung (abgebrochen oder strittig)
export function ausgangVon({ netz: { ergebnis }, ich }: Onlinepartie): Ausgang | null {
  if (!ergebnis || ergebnis.grund === 'abbruch' || ergebnis.grund === 'strittig') return null;
  return ergebnis.sieger < 0 ? 'r' : ergebnis.sieger === ich ? 's' : 'n';
}

// gegner: uid. gerade: soeben beendet, steht vielleicht noch nicht in der Liste und zählt trotzdem genau einmal
export async function ladeBilanz(
  gegner: string,
  gerade?: { readonly pid: string; readonly ausgang: Ausgang },
): Promise<Bilanz> {
  const alle = await ladeVergangene({ gegner, hoechstens: HOECHSTENS });
  const z = { s: 0, r: 0, n: 0 };
  if (gerade) z[gerade.ausgang]++;
  for (const { pid, ausgang } of alle) if (pid !== gerade?.pid) z[ausgang]++;
  return z;
}
