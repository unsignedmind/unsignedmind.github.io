// Sätze und Urteile des Rückblicks
import { chance } from '../../coach/chance.ts';
import { feldname, wegname } from '../../i18n/feldnamen.ts';
import { AKK, DU, L } from '../../i18n/sprache.ts';
import type { Analysepunkt, Rueckblick, Seite, Stellung, Zug } from '../../state/typen.ts';
import { derBot, vorzeitigText, wer } from '../../ui/beschriftung.ts';

// „ e2 nach e4“, wenn Koordinaten eingeschaltet sind
export const felderText = (g: Stellung, m: Pick<Zug, 'from' | 'to'>, koord: boolean): string =>
  koord ? ` ${feldname(g.f.n, m.from)}${L(' nach ', ' to ')}${feldname(g.f.n, m.to)}` : '';

// Urteil über den gespielten Zug als [Text, Klasse]
export function zugnote({ liste, gleich, minus = 0 }: Analysepunkt): [string, string] {
  if (liste.length < 2) return [L('Einziger Zug', 'Only move'), ''];
  if (gleich) return [L('Bester Zug', 'Best move'), ''];
  if (minus < 0.04) return [L('Guter Zug', 'Good move'), ''];
  if (minus < 0.12) return [L('Ungenau', 'Inaccurate'), 'f1'];
  if (minus < 0.3) return [L('Fehler', 'Mistake'), 'f2'];
  return [L('Grober Fehler', 'Blunder'), 'f2'];
}

// Abstand einer Alternative zum stärksten Zug als [Text, Klasse]
export function abstandText(a: Analysepunkt, k: number): [string, string] {
  const d = chance(a.w) - chance(a.liste[k].w);
  if (!k) return [L('am stärksten', 'strongest'), ''];
  if (d < 0.04) return [L('gleich gut', 'just as good'), ''];
  if (d < 0.12) return [L('etwas schwächer', 'slightly weaker'), 'w1'];
  return [L('deutlich schwächer', 'much weaker'), 'w2'];
}

// Name am Satzanfang
const werSatz = ({ q }: Rueckblick, p: Seite) => (q.o.sp === 1 ? derBot(q.o) : wer(q.o, p));

export function schlussTitel(rb: Rueckblick): string {
  const { q, sieger } = rb;
  if (sieger < 0) return L('Remis', 'Draw');
  const p = sieger as Seite;
  return wer(q.o, p) === DU
    ? L('Du hast gewonnen', 'You won')
    : werSatz(rb, p) + L(' hat gewonnen', ' won');
}

export function schlussText({ q, start, wende }: Rueckblick): string {
  const vorzeitig = q.g.auf === undefined ? '' : vorzeitigText(q.o, q.g.auf) + ' ';
  return (
    vorzeitig +
    (start
      ? L(
          'Die Partie war schon mit dem Aufstellen fast entschieden. Achte beim nächsten Mal darauf, welche Figuren am Anfang angegriffen werden können.',
          'The game was almost decided by the setup. Next time, watch which pieces can be attacked right at the start.',
        )
      : wende < 0
        ? L(
            'Es gab keinen einzelnen großen Fehler, die Partie hat sich langsam entschieden.',
            'There was no single big mistake, the game was decided gradually.',
          )
        : L('Schlussstellung.', 'Final position.'))
  );
}

export function zugTitel({ q }: Rueckblick, p: Seite): string {
  const w = wer(q.o, p);
  return w === DU
    ? L('Dein Zug', 'Your move')
    : w === 'Bot'
      ? L('Zug des Bots', "Bot's move")
      : L('Zug von ' + w, w + "'s move");
}

// a: Analyse des gezeigten Zugs
export function zugText(rb: Rueckblick, a: Analysepunkt, koord: boolean): string {
  const { g, m } = rb.pos[rb.i];
  const ziehender =
    wer(rb.q.o, g.turn) === DU
      ? L('Du ziehst', 'You move')
      : werSatz(rb, g.turn) + L(' zieht', ' moves');
  let text = m
    ? `${ziehender} ${AKK[m.t]}${felderText(g, m, koord)}${wegname(g, m)} (${L('gelb', 'yellow')}).`
    : L('Kein Zug möglich, ausgesetzt.', 'No move possible, passed.');
  if (a.liste.length > 1 && (a.minus ?? 0) >= 0.04)
    text +=
      a.liste.filter((x) => chance(a.w) - chance(x.w) < 0.04).length > 1
        ? L(' Es gab mehrere bessere Züge.', ' There were several better moves.')
        : L(' Es gab einen besseren Zug.', ' There was a better move.');
  if (rb.i === 0 && rb.start)
    text += L(
      ' Schon nach dem Aufstellen war die Partie fast entschieden.',
      ' The game was almost decided right after the setup.',
    );
  return text;
}
