// Was das Tagesrätsel sagt und anbietet, abgeleitet aus seinem Zustand
import { tippText } from '../../coach/text.ts';
import { tippFertig, tippKnopf } from '../../coach/tipp.ts';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import type { Raetsel } from '../../state/typen.ts';
import { blickText } from '../../ui/beschriftung.ts';
import type { Aktionsliste, BlasenInhalt, Meldung } from '../../ui/feld/typen.ts';
import {
  hinweis,
  nimmRaetselzugZurueck,
  raetselNeu,
  schalteHilfen,
  schliesseRaetselblase,
  zurRaetselwende,
} from './steuerung.ts';

// Was noch zu tun ist
const aufgabenstand = (r: Raetsel): string =>
  r.n
    ? L(
        `Noch ${r.rest} ${r.rest === 1 ? 'Zug' : 'Züge'}`,
        `${r.rest} ${r.rest === 1 ? 'move' : 'moves'} left`,
      )
    : L(
        `Dunkel hat noch ${engine.zahl(r.g, 1)} Figuren`,
        `Dark still has ${engine.zahl(r.g, 1)} pieces`,
      );

const falschTitel = (r: Raetsel): string =>
  r.n ? L('Das war es noch nicht', 'Not quite') : L('Nicht geschafft', 'Not this time');

export const inZuegen = (r: Raetsel): string => r.n + L(' Zügen', ' moves');

// Hell ist am Zug und darf ziehen
export const istFrei = (r: Raetsel): boolean => r.zustand === 'spiel' && !r.g.turn;

// Sprechblase des Coaches, null wenn er gerade nichts sagt
export function raetselBlase(r: Raetsel, blick: number | null): BlasenInhalt | null {
  const zu = schliesseRaetselblase;
  if (blick !== null || r.zustand === 'geloest') return null;
  if (r.wendeSucht)
    return {
      titel: L('Ich suche den entscheidenden Zug …', 'Looking for the decisive move …'),
      knopf: 'rwende',
    };
  if (r.zustand === 'falsch') return r.warum ? { titel: falschTitel(r), text: r.warum, zu } : null;
  const fuss = aufgabenstand(r);
  if (r.rat) return r.rat.zu ? null : { ...tippText(r.g, r.rat, r.rest), fuss, knopf: 'rhilf', zu };
  return r.kommentar && { ...r.kommentar, fuss, zu };
}

export function raetselMeldung(r: Raetsel, blick: number | null): Meldung {
  if (blick !== null) return blickText(r.g, blick);
  if (r.zustand === 'geloest')
    return [
      L('Gelöst!', 'Solved!'),
      r.hilfe
        ? L('Mit Hinweis geschafft', 'Solved with a hint')
        : r.versuch === 1
          ? L('Im ersten Versuch, stark!', 'First try, impressive!')
          : L(r.versuch + '. Versuch', 'Attempt ' + r.versuch),
    ];
  if (r.zustand === 'falsch')
    return [falschTitel(r), L('Versuch es noch einmal', 'Give it another try')];
  return [
    r.g.turn ? L('Dunkel antwortet …', 'Dark is replying …') : L('Du bist am Zug', 'Your move'),
    aufgabenstand(r),
  ];
}

export function raetselAktionen(r: Raetsel, hilfen: boolean): Aktionsliste {
  const offen = r.zustand !== 'geloest';
  const falsch = r.zustand === 'falsch';
  const frei = istFrei(r);
  return [
    offen &&
      r.verloren && {
        id: 'rwende',
        text: L('Zum Fehler', 'To mistake'),
        zu: (!falsch && !frei) || r.wendeSucht || !r.hist.length,
        haupt: falsch,
        tut: () => void zurRaetselwende(),
      },
    offen &&
      !r.verloren && {
        id: 'rzur',
        text: L('Zug zurück', 'Undo move'),
        zu: !r.hist.length,
        haupt: falsch,
        tut: nimmRaetselzugZurueck,
      },
    {
      id: 'rneu',
      text: L('Von vorn', 'Restart'),
      zu: r.zustand === 'spiel' && !r.letzt,
      tut: raetselNeu,
    },
    r.zustand === 'spiel' && {
      id: 'rhilf',
      text: r.sucht ? L('Moment …', 'One moment …') : tippKnopf(r.rat, L('Hinweis', 'Hint')),
      zu: !frei || r.sucht || r.wendeSucht || tippFertig(r.rat),
      tut: () => void hinweis(),
    },
    {
      id: 'rauge',
      text: hilfen ? L('Hilfen aus', 'Markers off') : L('Hilfen an', 'Markers on'),
      tut: schalteHilfen,
    },
  ];
}
