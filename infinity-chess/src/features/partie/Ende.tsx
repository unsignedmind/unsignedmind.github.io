import { botVon } from '../../data/bots.js';
import { L } from '../../i18n/sprache.ts';
import { hatZuege } from '../../state/abfragen.ts';
import type { Ausgang, Konfettistueck, Partie } from '../../state/typen.ts';
import { derBot, eloText, vorzeitigText, wer } from '../../ui/beschriftung.ts';
import { Overlay } from '../../ui/feld/Overlay.tsx';
import { Figur } from '../../ui/Figur.tsx';
import { Gesicht } from '../../ui/Gesicht.tsx';
import { nochmal } from '../einrichten/einrichten.ts';
import { rueckblick } from '../rueckblick/analyse.ts';
import { blendeEndeAus, deckeAuf } from './tippen.ts';

const BEIDE = (
  <>
    <Figur t={4} p={0} />
    <Figur t={4} p={1} />
  </>
);

// Verdeckt das Brett im Blind-Modus zu zweit, bis das Gerät übergeben oder alles aufgestellt ist
export function Decke({ partie: { o, g, decke } }: { partie: Partie }) {
  const auf = decke === 'auf';
  return (
    <Overlay
      klasse="decke"
      bild={auf ? BEIDE : <Figur t={4} p={1} />}
      titel={
        auf ? L('Alle stehen bereit', 'Everyone is ready') : L('Dunkel ist dran', "Dark's turn")
      }
      text={
        auf
          ? wer(o, g.start) +
            L(' zieht nach dem Aufdecken zuerst.', ' moves first after the reveal.')
          : L('Gib das Gerät weiter. Hell schaut weg.', 'Pass the device on. Light looks away.')
      }
      knoepfe={[
        {
          text: auf ? L('Aufdecken', 'Reveal') : L('Weiter', 'Continue'),
          haupt: true,
          tut: deckeAuf,
        },
      ]}
    />
  );
}

type Art = 'remis' | 'sieg' | 'verloren';

function titel({ o }: Partie, e: Ausgang, art: Art): string {
  if (art === 'remis') return L('Remis', 'Draw');
  if (o.sp === 2) return wer(o, e.sieger ? 1 : 0) + L(' gewinnt!', ' wins!');
  const bot = botVon(o);
  if (art === 'sieg')
    return bot ? L(`${bot.name} besiegt!`, `You beat ${bot.name}!`) : L('Gewonnen!', 'You win!');
  return bot ? L(`${bot.name} gewinnt`, `${bot.name} wins`) : L('Verloren', 'You lose');
}

function grund({ o, g }: Partie, e: Ausgang, art: Art): string {
  const zuZweit = o.sp === 2;
  if (g.auf !== undefined) return vorzeitigText(o, g.auf);
  if (e.grund === 'ruhe') {
    if (art === 'remis')
      return L(
        'Lange nichts geschlagen, und beide haben gleich viel verloren.',
        'No captures for a while, and both lost the same number of pieces.',
      );
    const sieger = zuZweit
      ? [wer(o, e.sieger ? 1 : 0) + ' hat', wer(o, e.sieger ? 1 : 0)]
      : e.sieger
        ? [derBot(o) + ' hat', derBot(o)]
        : ['Du hast', 'You'];
    return L(`${sieger[0]} weniger Figuren verloren.`, `${sieger[1]} lost fewer pieces.`);
  }
  if (zuZweit)
    return wer(o, e.sieger ? 0 : 1) + L(' hat nur noch eine Figur.', ' has only one piece left.');
  return art === 'sieg'
    ? derBot(o) + L(' hat nur noch eine Figur.', ' has only one piece left.')
    : L('Du hast nur noch eine Figur.', 'You have only one piece left.');
}

// Ergebnis der beendeten Partie
export function Ende({
  partie,
  e,
  konfetti,
}: {
  partie: Partie;
  e: Ausgang;
  konfetti: readonly Konfettistueck[];
}) {
  const { o, wertung } = partie;
  const art: Art = e.sieger < 0 ? 'remis' : o.sp === 1 && e.sieger ? 'verloren' : 'sieg';
  return (
    <Overlay
      klasse={art}
      bild={
        art === 'remis' ? (
          BEIDE
        ) : art === 'sieg' ? (
          <>
            <Figur t={5} p={e.sieger ? 1 : 0} />
            <Gesicht o={o} />
          </>
        ) : botVon(o) ? (
          <Gesicht o={o} />
        ) : (
          <Figur t={1} p={0} />
        )
      }
      titel={titel(partie, e, art)}
      text={
        <>
          {grund(partie, e, art)}
          {wertung && <b>{eloText(wertung)}</b>}
        </>
      }
      knoepfe={[
        { text: L('Noch eine Runde', 'Play again'), haupt: true, tut: () => nochmal() },
        ...(hatZuege(partie) ? [{ text: L('Rückblick', 'Review'), tut: () => rueckblick() }] : []),
        { text: L('Brett ansehen', 'View board'), tut: blendeEndeAus },
      ]}
      konfetti={art === 'sieg' ? konfetti : []}
    />
  );
}
