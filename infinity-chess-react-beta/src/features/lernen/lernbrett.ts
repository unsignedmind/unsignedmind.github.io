// Geometrie und Markierungen des Lernbretts. Anders als das Spielbrett zeigt es die Umgebung immer mit und bewegt nur den
// Ausschnitt. So lässt sich nach einer Antwort genau so weit herauszoomen, wie der Weg über den Rand es braucht.
import type { Schritt } from '../../engine/index.js';
import type { Stellung } from '../../state/typen.ts';

export const WEIT = 3; // so viele Felder jenseits des Randes gibt es zu sehen

export type Lernstellung = Pick<Stellung, 'f' | 'b'>;
type Ort = readonly [zeile: number, spalte: number];

// art: '' eigener Zug, 'rot' schlechter Zug, 'gegner' Antwort darauf
export interface Lernpfeil {
  readonly von: number;
  readonly nach: number;
  readonly weg: Schritt;
  readonly springer: boolean;
  readonly art: '' | 'rot' | 'gegner';
}

export interface Lernmarken {
  readonly wahl?: number | null; // Feld der Figur, um die es geht
  readonly zeig?: number | null; // Feld, auf das getippt werden soll
  readonly falsch?: number | null; // falsch getipptes Feld
  readonly sperre?: number | null; // Figur, die dort im Weg steht
  readonly weit?: boolean; // ganze Umgebung zeigen
  readonly felder?: readonly number[] | null; // zwischen diesen ist zu wählen
  readonly rand?: number; // so viele Felder der Umgebung sind auch in der Nähe zu sehen, sonst ein halbes
  readonly bedroht?: readonly number[] | null; // eingekreist statt der Pfeilziele
  readonly pfeile?: readonly Lernpfeil[]; // mit Doppelgänger der Figur vor dem Brett
}

// Feld oder Randfeld an einem Ort, s ist das Feld auf dem Brett dahinter
export interface Zelle {
  readonly zeile: number;
  readonly spalte: number;
  readonly s: number;
  readonly rand: boolean;
}

export function zellen(n: number): Zelle[] {
  const m = n + 2 * WEIT;
  return Array.from({ length: m * m }, (_, i) => {
    const zeile = Math.trunc(i / m) - WEIT;
    const spalte = (i % m) - WEIT;
    const y = (zeile + n) % n;
    const x = (spalte + n) % n;
    return { zeile, spalte, s: y * n + x, rand: zeile !== y || spalte !== x };
  });
}

// Wo der Weg des Pfeils beginnt, wenn er am Ziel auf dem Brett endet
const anfang = (n: number, { nach, weg }: Lernpfeil): Ort => [
  Math.trunc(nach / n) - weg[0],
  (nach % n) - weg[1],
];

export function klasse(z: Zelle, n: number, o: Lernmarken): string {
  const { s, rand } = z;
  const pfeile = o.pfeile ?? [];
  const dunkel = (Math.trunc(s / n) + (s % n)) % 2;
  let k = 'f' + (dunkel ? ' d' : '') + (rand ? ' g ganz' : '');
  if (rand) {
    const doppel = pfeile.find((p) => {
      const [zeile, spalte] = anfang(n, p);
      return zeile === z.zeile && spalte === z.spalte;
    });
    if (doppel) k += doppel.art === 'gegner' ? ' doppel' : ' wahl doppel';
    return k;
  }
  if (o.wahl === s || pfeile.some((p) => p.von === s && p.art !== 'gegner')) k += ' wahl';
  if (o.zeig === s || o.felder?.includes(s)) k += ' rat nach';
  if (o.falsch === s) k += ' statt';
  if (o.sperre === s) k += ' sperre';
  if ((o.bedroht ?? pfeile.filter((p) => !p.art).map((p) => p.nach)).includes(s)) k += ' trifft';
  return k;
}

// Ausschnitt als [links, oben, Seitenlänge] in Feldern: nah wie in der Partie, weit alles, sonst Brett und die Punkte
function ausschnitt(n: number, o: Lernmarken): [links: number, oben: number, seite: number] {
  const punkte = (o.pfeile ?? []).map((p) => anfang(n, p));
  const nah = o.rand ?? 0.5;
  const saum = Math.max(0.4, o.rand ?? 0);
  if (!punkte.length) return o.weit ? [-WEIT, -WEIT, n + 2 * WEIT] : [-nah, -nah, n + 2 * nah];
  const spanne = [0, 1].map((i) => {
    const l = punkte.map((p) => p[i]);
    return [
      Math.max(-WEIT, Math.min(-saum, Math.min(...l) - 0.4)),
      Math.min(n + WEIT, Math.max(n + saum, Math.max(...l) + 1.4)),
    ];
  });
  const seite = Math.max(...spanne.map(([von, bis]) => bis - von));
  const [oben, links] = spanne.map(([von, bis]) =>
    Math.min(n + WEIT - seite, Math.max(-WEIT, (von + bis - seite) / 2)),
  );
  return [links, oben, seite];
}

export function verschiebung(n: number, o: Lernmarken): string {
  const [links, oben, seite] = ausschnitt(n, o);
  const m = n + 2 * WEIT;
  const um = (x: number) => ((m / 2 - (x + WEIT + seite / 2)) / m) * 100;
  return `scale(${m / seite}) translate(${um(links)}%, ${um(oben)}%)`;
}

// Linie und Spitze von einem Feld zum anderen, beim Springer erst zwei geradeaus, dann eins zur Seite
export function pfeilwege(n: number, p: Lernpfeil): { linie: string; spitze: string } {
  const von = anfang(n, p);
  const [dr, dc] = p.weg;
  const [r, c] = von;
  const ziel: Ort = [r + dr, c + dc];
  const knick: Ort[] = p.springer ? [Math.abs(dr) === 2 ? [ziel[0], c] : [r, ziel[1]]] : [];
  const punkte = [von, ...knick, ziel].map(([y, x]) => [x + WEIT + 0.5, y + WEIT + 0.5]);
  const [a, b] = punkte.slice(-2);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  // Punkt auf der letzten Strecke, k Felder vor dem Ziel und q daneben
  const bei = (k: number, q = 0) => `${b[0] - e[0] * k - e[1] * q} ${b[1] - e[1] * k + e[0] * q}`;
  const strecke = punkte.slice(0, -1).map((q) => q.join(' '));
  return {
    linie: `M${strecke.join('L')}L${bei(0.58)}`,
    spitze: `M${bei(0.18)}L${bei(0.6, 0.25)}L${bei(0.6, -0.25)}z`,
  };
}
