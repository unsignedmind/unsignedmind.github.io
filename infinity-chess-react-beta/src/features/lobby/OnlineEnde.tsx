import { useEffect, useState, type ReactNode } from 'react';
import { L } from '../../i18n/sprache.ts';
import { hatZuege } from '../../state/abfragen.ts';
import { useLager } from '../../state/hooks.ts';
import type { Onlinepartie } from '../../state/online.ts';
import { eloText } from '../../ui/beschriftung.ts';
import { Overlay } from '../../ui/feld/Overlay.tsx';
import { Figur } from '../../ui/Figur.tsx';
import { blendeEndeAus, onlinetischLager } from '../onlinepartie/tisch.ts';
import { rueckblick } from '../rueckblick/analyse.ts';
import { lobbyLager, revanche } from './ablauf.ts';
import { ausgangVon, ladeBilanz, type Ausgang, type Bilanz } from './bilanz.ts';
import { fehlerText, nameVon } from './texte.ts';

function titel(p: Onlinepartie, ausgang: Ausgang | null): string {
  const name = p.gegner?.name;
  if (!ausgang)
    return p.netz.ergebnis?.grund === 'strittig'
      ? L('Ohne Wertung beendet', 'Ended without rating')
      : L('Abgebrochen', 'Called off');
  if (ausgang === 'r') return L('Remis', 'Draw');
  if (ausgang === 's')
    return name ? L(`${name} besiegt!`, `You beat ${name}!`) : L('Gewonnen!', 'You win!');
  return name ? L(`${name} gewinnt`, `${name} wins`) : L('Verloren', 'You lose');
}

function grund(p: Onlinepartie, ausgang: Ausgang | null): string {
  const name = nameVon(p.gegner);
  const sieg = ausgang === 's';
  switch (p.netz.ergebnis?.grund) {
    case 'abbruch':
      return L(
        'Die Partie hat nicht richtig begonnen und zählt nicht.',
        'The game never really started and does not count.',
      );
    case 'strittig':
      return L(
        'Die beiden Apps waren sich nicht einig. Die Partie zählt nicht.',
        'The two apps disagreed. The game does not count.',
      );
    case 'einigung':
      return L('Ihr habt euch auf Remis geeinigt.', 'You agreed to a draw.');
    case 'aufgabe':
      return sieg
        ? L(`${name} hat aufgegeben.`, `${name} resigned.`)
        : L('Du hast aufgegeben.', 'You resigned.');
    case 'zeit':
      return sieg
        ? L(`${name} hat zu lange nicht gezogen.`, `${name} took too long to move.`)
        : L('Du hast zu lange nicht gezogen.', 'You took too long to move.');
    case 'figuren':
      return sieg
        ? L(`${name} hat nur noch eine Figur.`, `${name} has only one piece left.`)
        : L('Du hast nur noch eine Figur.', 'You have only one piece left.');
    default:
      return ausgang === 'r'
        ? L(
            'Lange nichts geschlagen, und beide haben gleich viel verloren.',
            'No captures for a while, and both lost the same number of pieces.',
          )
        : sieg
          ? L('Du hast weniger Figuren verloren.', 'You lost fewer pieces.')
          : L(`${name} hat weniger Figuren verloren.`, `${name} lost fewer pieces.`);
  }
}

function bilanzText({ s, r, n }: Bilanz, name: string): string {
  const remis = r ? L(`, ${r} Remis`, `, ${r} ${r === 1 ? 'draw' : 'draws'}`) : '';
  return L(`Gegen ${name} steht es ${s} zu ${n}`, `Against ${name} it is ${s} to ${n}`) + remis;
}

// Ohne Netz fehlt die Bilanz einfach
function useBilanz(p: Onlinepartie): Bilanz | null {
  const [bilanz, setzeBilanz] = useState<Bilanz | null>(null);
  const ausgang = ausgangVon(p);
  const gegner = p.gegner?.uid;
  const { pid } = p;
  useEffect(() => {
    if (!gegner || !ausgang) return;
    let da = true;
    ladeBilanz(gegner, { pid, ausgang }).then(
      (b) => da && setzeBilanz(b),
      () => {},
    );
    return () => {
      da = false;
    };
  }, [pid, gegner, ausgang]);
  return bilanz;
}

// Über dem Brett nach dem Ende: Ergebnis, Elo, Bilanz und Revanche
export function OnlineEnde({ p }: { p: Onlinepartie }) {
  const konfetti = useLager(onlinetischLager, (z) => z.konfetti);
  const { arbeit, fehler } = useLager(lobbyLager, (z) => z);
  const bilanz = useBilanz(p);
  const { partie, gegner, netz } = p;
  const ausgang = ausgangVon(p);
  const name = nameVon(gegner);
  // Nur wer noch ein Konto hat, kann noch einmal spielen
  const nochmal = !!gegner?.name && p.fehler !== 'version';
  const gewollt = nochmal && !!netz.revanche && netz.revanche.von === gegner.uid;
  const bild: Record<Ausgang, ReactNode> = {
    s: <Figur t={5} p={0} />,
    n: <Figur t={1} p={0} />,
    r: (
      <>
        <Figur t={4} p={0} />
        <Figur t={4} p={1} />
      </>
    ),
  };
  return (
    <Overlay
      klasse={ausgang === 's' ? 'sieg' : ausgang === 'n' ? 'verloren' : 'remis'}
      bild={bild[ausgang ?? 'r']}
      titel={titel(p, ausgang)}
      text={
        <>
          {grund(p, ausgang)}
          {partie?.wertung && <b>{eloText(partie.wertung)}</b>}
          {bilanz && <span className="bilanz">{bilanzText(bilanz, name)}</span>}
          <span role="status">
            {gewollt && <b>{L(`${name} möchte eine Revanche.`, `${name} wants a rematch.`)}</b>}
            {fehler && <span className="lobbyfehler">{fehlerText(fehler)}</span>}
          </span>
        </>
      }
      knoepfe={[
        ...(nochmal
          ? [
              {
                text: arbeit
                  ? L('Einen Moment …', 'One moment …')
                  : gewollt
                    ? L('Revanche annehmen', 'Accept rematch')
                    : L('Revanche', 'Rematch'),
                haupt: true,
                tut: () => revanche(p.pid),
              },
            ]
          : []),
        ...(ausgang && partie && hatZuege(partie)
          ? [
              {
                text: L('Rückblick', 'Review'),
                tut: () => void rueckblick(partie, netz.ergebnis?.am),
              },
            ]
          : []),
        { text: L('Brett ansehen', 'View board'), tut: blendeEndeAus },
      ]}
      konfetti={ausgang === 's' ? konfetti : []}
    />
  );
}
