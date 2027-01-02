// Tipp für „Vorsprung halten“ und „Remis retten“. Der stärkste Zug der Partie hilft dort nicht immer: Er kann auf lange Sicht
// mehr bringen und trotzdem die Figur kosten, an der die Übung hängt.
import * as engine from '../../engine/index.js';
import { nachZug } from '../../state/stellung.ts';
import type { Seite, Stellung, Zug } from '../../state/typen.ts';

const BEDENKZEIT = 50; // ms je Suche, damit die Seite nicht stockt

export const verloren = (g: Stellung, p: Seite): number => g.max[p] - engine.zahl(g, p);
export const vorsprung = (g: Stellung): number => verloren(g, 1) - verloren(g, 0);

// Steht die Übung fest, wenn noch so viele eigene Züge fehlen? soll: 1 beim Halten, 0 beim Remis
export function ausgang(g: Stellung, rest: number, soll: number): 'gut' | 'weg' | null {
  const e = engine.ende(g);
  if (e) return e.sieger === 0 || (e.sieger < 0 && !soll) ? 'gut' : 'weg';
  if (g.turn === 0 && rest === 0) return vorsprung(g) >= soll ? 'gut' : 'weg';
  return null;
}

// Der stärkste Zug, mit dem Hell die Übung schafft, egal was Dunkel antwortet. Gibt es keinen, der mit dem kleinsten Anteil
// an Antworten, die ihn widerlegen.
export function rettenderZug(g0: Stellung, rest0: number, soll: number): Pick<Zug, 'from' | 'to'> {
  const bekannt = new Map<string, boolean>();

  const haelt = (g: Stellung, rest: number): boolean => {
    const a = ausgang(g, rest, soll);
    if (a) return a === 'gut';
    const schluessel = `${rest}|${g.quiet}|${g.b}`;
    let ja = bekannt.get(schluessel);
    if (ja === undefined) {
      ja = engine.zuege(g).some((m) => {
        const r = antworten(g, m, rest);
        return typeof r === 'boolean' ? r : r.every((h) => haelt(h, rest - 1));
      });
      bekannt.set(schluessel, ja);
    }
    return ja;
  };

  // Stellungen nach jeder Antwort auf m, oder ob es mit m schon geschafft ist
  const antworten = (g: Stellung, m: Zug, rest: number): boolean | Stellung[] => {
    const h = nachZug(g, m);
    const a = ausgang(h, rest - 1, soll);
    if (a) return a === 'gut';
    return vorsprung(h) >= soll && engine.zuege(h).map((r) => nachZug(h, r));
  };

  const widerlegt = (m: Zug): number => {
    const r = antworten(g0, m, rest0);
    if (typeof r === 'boolean') return r ? 0 : 1;
    return r.filter((h) => !haelt(h, rest0 - 1)).length / r.length;
  };

  // Meist hält schon der stärkste. Alle zu bewerten dauert länger.
  let [bester] = engine.beste(g0, 1, null, BEDENKZEIT).liste;
  let wenigste = widerlegt(bester);
  if (!wenigste) return bester;
  for (const m of engine.beste(g0, Infinity, null, BEDENKZEIT).liste) {
    const anteil = widerlegt(m);
    if (anteil < wenigste) [bester, wenigste] = [m, anteil];
    if (!anteil) break;
  }
  return bester;
}
