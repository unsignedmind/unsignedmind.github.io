// Partie vorzeitig beenden: Aufgeben und Remis anbieten, die Knöpfe unter dem Brett
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import type { Ergebnis } from '../../lib/kronen.js';
import { rechne } from '../../rechner/rechner.ts';
import { eloNach, eloStand } from '../../stand/elo.ts';
import { hatGezogen, istBot, istGewertet, partieLaeuft } from '../../state/abfragen.ts';
import { frage } from '../../state/dialog.ts';
import { partieLager, setzePartie, sichern } from '../../state/partie.ts';
import { routeLager } from '../../state/route.ts';
import { aufgegeben, remisVereinbart } from '../../state/stellung.ts';
import type { Einstellung, Partie, Seite, Stellung } from '../../state/typen.ts';
import { uhrLager } from '../../state/uhr.ts';
import { derBot, eloText, wer } from '../../ui/beschriftung.ts';
import { spieleEnde } from '../../ui/ton.ts';
import { brichAb, merkeLauf, schliesseAb } from './ablauf.ts';
import { sprich } from './spruch.ts';

const lies = (): Partie => partieLager.lies().partie;
const gegner = (p: Seite): Seite => (p ? 0 : 1);

// Gegen den Bot gibt immer der Spieler auf, zu zweit wer am Zug ist
const werGibtAuf = ({ o, g }: Partie): Seite => (o.sp === 1 ? 0 : g.turn);

// Vor der ersten eigenen Figur gibt es nichts aufzugeben, bei der Übergabe des Geräts ist niemand dran
export const kannAufgeben = (partie: Partie): boolean =>
  partieLaeuft(partie) && !partie.decke && hatGezogen(partie, werGibtAuf(partie));

// Remis nur zwischen den Zügen, wenn man selbst dran ist, und je Stellung einmal
export const kannRemis = (partie: Partie, vorlauf: boolean): boolean =>
  kannAufgeben(partie) &&
  !engine.setzen(partie.g) &&
  !istBot(partie) &&
  !vorlauf &&
  partie.remisBei !== partie.hist.length;

const kannJetztRemis = () => kannRemis(lies(), uhrLager.lies().vorMs !== null);

// Was eine gewertete Partie mit diesem Ausgang an Elo bringt oder kostet
export const eloBei = (o: Einstellung, ausgang: Ergebnis): string =>
  istGewertet({ o }) && o.elo
    ? eloText({ vor: eloStand(o).elo, nach: eloNach(o, o.elo, ausgang) })
    : '';
const mitElo = (text: string, o: Einstellung, ausgang: Ergebnis) =>
  [text, eloBei(o, ausgang)].filter(Boolean).join(' ');

// beendet trägt das Ende in die Stellung ein
function beende(beendet: (g: Stellung) => Stellung): void {
  if (!partieLaeuft(lies())) return; // der Bot hat während der Rückfrage gewonnen oder verloren
  brichAb();
  const { g, o } = schliesseAb({ ...lies(), g: beendet(lies().g), aus: '' });
  const e = engine.ende(g);
  if (e) spieleEnde(e, o.sp === 1);
  sprich();
}

export function frageAufgeben(): void {
  const partie = lies();
  if (!kannAufgeben(partie)) return;
  const { o, gezaehlt } = partie;
  const p = werGibtAuf(partie);
  const text =
    o.sp === 2
      ? L(`${wer(o, gegner(p))} gewinnt dann.`, `${wer(o, gegner(p))} will win.`)
      : gezaehlt
        ? derBot(o) + L(' gewinnt dann.', ' will win.')
        : L('Das zählt als Niederlage.', 'This counts as a loss.');
  frage({
    titel:
      o.sp === 2
        ? L(`Gibt ${wer(o, p)} auf?`, `Does ${wer(o, p)} resign?`)
        : L('Partie aufgeben?', 'Resign the game?'),
    text: mitElo(text, o, 'n'),
    ja: L('Aufgeben', 'Resign'),
    danach: () => beende((g) => aufgegeben(g, p)),
  });
}

export function frageRemis(): void {
  if (!kannJetztRemis()) return;
  const { o, g } = lies();
  const p = g.turn;
  if (o.sp === 1)
    return frage({
      titel: L('Remis anbieten?', 'Offer a draw?'),
      text: mitElo(
        L(
          `Nimmt ${derBot(o, true)} an, endet die Partie sofort.`,
          `If ${derBot(o, true)} accepts, the game ends now.`,
        ),
        o,
        'r',
      ),
      ja: L('Anbieten', 'Offer'),
      danach: () => void bieteBotRemis(),
    });
  merkeAngebot();
  frage({
    titel: L(`${wer(o, p)} bietet Remis an`, `${wer(o, p)} offers a draw`),
    text: L(`Nimmt ${wer(o, gegner(p))} an?`, `Does ${wer(o, gegner(p))} accept?`),
    ja: L('Annehmen', 'Accept'),
    nein: L('Ablehnen', 'Decline'),
    danach: () => beende(remisVereinbart),
  });
}

function merkeAngebot(): void {
  setzePartie({ remisBei: lies().hist.length });
  sichern();
}

async function bieteBotRemis(): Promise<void> {
  if (!kannJetztRemis()) return;
  merkeAngebot();
  const gilt = merkeLauf();
  const { g, o, hist } = lies();
  const antwort = await rechne('remisAntwort', g, 300).catch(() => null);
  // Inzwischen weitergespielt, zurückgenommen oder neu begonnen: Das Angebot ist hinfällig
  if (!gilt() || lies().hist.length !== hist.length) return;
  // Rechner ausgefallen: Das Angebot gilt als nicht gemacht
  if (!antwort) {
    setzePartie({ remisBei: null });
    return sichern();
  }
  if (routeLager.lies().route !== 'partie' || !partieLaeuft(lies())) return;
  if (antwort === 'ja') return beende(remisVereinbart);
  const n = engine.RUHE_FUER_REMIS / 2;
  frage({
    titel: derBot(o) + L(' lehnt ab', ' declines'),
    text:
      antwort === 'frueh'
        ? L(
            `${derBot(o)} denkt erst darüber nach, wenn ${n} Züge pro Seite nichts geschlagen wurde.`,
            `${derBot(o)} will only consider a draw after ${n} moves each without a capture.`,
          )
        : derBot(o) + L(' glaubt, besser zu stehen.', ' expects to win.'),
    ja: L('Weiterspielen', 'Keep playing'),
    nein: null,
  });
}
