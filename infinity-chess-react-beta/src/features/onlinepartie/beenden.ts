// Aufgeben, Abbrechen, Remis und Sieg beanspruchen. Alles braucht Netz und gilt erst, wenn der Server es bestätigt hat.
import { L } from '../../i18n/sprache.ts';
import { Onlinefehler } from '../../online/fehler.ts';
import { eloAenderung, zaehlt } from '../../online/protokoll.ts';
import { andere } from '../../online/spiegel.ts';
import type { PartieDienst } from '../../online/vertrag.ts';
import { eloStand } from '../../stand/elo.ts';
import { frage } from '../../state/dialog.ts';
import { anmeldungLager, onlineLager, type Onlinepartie } from '../../state/online.ts';
import { eloText } from '../../ui/beschriftung.ts';
import { dieSitzung } from './akten.ts';
import { gegnername } from './bau.ts';
import { dieOffene } from './tippen.ts';

// ---- Was gerade geht

const spielt = (p: Onlinepartie): boolean =>
  !p.fehler && (p.phase === 'setzen' || p.phase === 'spiel');

export const kannAufgeben = (p: Onlinepartie): boolean => spielt(p) && zaehlt(p.netz.stand);

// Solange nicht beide gezogen haben, ohne Wertung
export const kannAbbrechen = (p: Onlinepartie): boolean =>
  !p.fehler &&
  ['einkauf', 'verdeckt', 'gegnerbaut', 'setzen', 'spiel'].includes(p.phase) &&
  !zaehlt(p.netz.stand);

// Der Gegner hat etwas Unmögliches getan
export const kannBestreiten = (p: Onlinepartie): boolean =>
  p.fehler === 'regelwidrig' && p.phase !== 'wartet' && p.phase !== 'ende';

// Angebot des Gegners, das noch gilt
export function hatRemisangebot(p: Onlinepartie): boolean {
  const { remis, stand } = p.netz;
  if (!spielt(p) || !remis || !stand) return false;
  return remis.von !== p.ich && !remis.nein && stand.n - remis.bei <= 1;
}

export function kannRemisBieten(p: Onlinepartie): boolean {
  const { remis, stand } = p.netz;
  if (p.fehler || p.phase !== 'spiel' || p.ausstehend || hatRemisangebot(p)) return false;
  return zaehlt(stand) && !(remis?.von === p.ich && remis.bei === stand?.n);
}

export const kannBeanspruchen = (p: Onlinepartie, jetzt: number): boolean =>
  p.anspruchAb !== null && jetzt >= p.anspruchAb;

// ---- Tun

// Elo nach diesem Ausgang
function elo(p: Onlinepartie, ausgang: 's' | 'n' | 'r'): string {
  const vor = eloStand(p.netz.kopf, anmeldungLager.lies().werte).elo;
  if (!p.gegner || p.gegner.elo === null) return '';
  const d = eloAenderung(vor, p.gegner.elo, ausgang === 'r' ? -1 : ausgang === 's' ? 0 : 1);
  return ' ' + eloText({ vor, nach: vor + d });
}

const melde = (titel: string, text: string): void =>
  frage({ titel, text, ja: L('Weiter', 'Continue'), nein: null });

const ohneNetz = (): void =>
  melde(
    L('Kein Netz', 'No connection'),
    L('Dafür musst du online sein.', 'You need to be online for this.'),
  );

async function sende(pid: string, f: (d: PartieDienst) => Promise<void>): Promise<void> {
  const d = dieSitzung()?.d;
  if (!d || !onlineLager.lies().verbunden) return ohneNetz();
  try {
    await f(d);
  } catch (e) {
    // Inzwischen vorbei: Das Ergebnis steht schon auf dem Bildschirm
    if (!dieSitzung() || onlineLager.lies().laufend[pid]?.phase === 'ende') return;
    if (e instanceof Onlinefehler && e.art === 'kein-netz') return ohneNetz();
    melde(
      L('Das hat nicht geklappt', "That didn't work"),
      L(
        'In der Partie ist inzwischen etwas passiert. Versuch es noch einmal.',
        'Something changed in the game. Please try again.',
      ),
    );
  }
}

// Prüft nach der Rückfrage noch einmal: Währenddessen läuft die Partie weiter
function frageUnd(
  p: Onlinepartie,
  geht: (p: Onlinepartie) => boolean,
  f: { titel: string; text: string; ja: string },
  tut: (d: PartieDienst) => Promise<void>,
): void {
  frage({
    ...f,
    danach() {
      const jetzt = onlineLager.lies().laufend[p.pid];
      if (jetzt && geht(jetzt)) void sende(p.pid, tut);
    },
  });
}

export function frageAufgeben(): void {
  const p = dieOffene();
  if (!p || !kannAufgeben(p)) return;
  frageUnd(
    p,
    kannAufgeben,
    {
      titel: L('Partie aufgeben?', 'Resign the game?'),
      text: gegnername(p.gegner) + L(' gewinnt dann.', ' will win.') + elo(p, 'n'),
      ja: L('Aufgeben', 'Resign'),
    },
    (d) => d.beende(p.pid, { sieger: andere(p.ich), grund: 'aufgabe' }),
  );
}

export function frageAbbrechen(): void {
  const p = dieOffene();
  if (!p || !kannAbbrechen(p)) return;
  frageUnd(
    p,
    kannAbbrechen,
    {
      titel: L('Partie abbrechen?', 'Cancel the game?'),
      text: L(
        'Es haben noch nicht beide gezogen, deshalb zählt sie nicht.',
        "You haven't both moved yet, so it won't count.",
      ),
      ja: L('Partie abbrechen', 'Cancel game'),
    },
    (d) => d.beende(p.pid, { sieger: -1, grund: 'abbruch' }),
  );
}

export function beendeOhneWertung(): void {
  const p = dieOffene();
  if (!p || !kannBestreiten(p)) return;
  const grund = zaehlt(p.netz.stand) ? 'strittig' : 'abbruch';
  void sende(p.pid, (d) => d.beende(p.pid, { sieger: -1, grund }));
}

export function frageRemis(): void {
  const p = dieOffene();
  if (!p || !kannRemisBieten(p)) return;
  const name = gegnername(p.gegner);
  frageUnd(
    p,
    kannRemisBieten,
    {
      titel: L('Remis anbieten?', 'Offer a draw?'),
      text:
        L(`Nimmt ${name} an, endet die Partie sofort.`, `If ${name} accepts, the game ends now.`) +
        elo(p, 'r'),
      ja: L('Anbieten', 'Offer'),
    },
    (d) => d.bieteRemis(p.pid),
  );
}

export function nimmRemisAn(): void {
  const p = dieOffene();
  if (p && hatRemisangebot(p))
    void sende(p.pid, (d) => d.beende(p.pid, { sieger: -1, grund: 'einigung' }));
}

export function lehneRemisAb(): void {
  const p = dieOffene();
  if (p && hatRemisangebot(p)) void sende(p.pid, (d) => d.lehneRemisAb(p.pid));
}

export function frageAnspruch(): void {
  const p = dieOffene();
  const geht = (q: Onlinepartie) => kannBeanspruchen(q, dieSitzung()?.d.serverzeit() ?? 0);
  if (!p || !geht(p)) return;
  const name = gegnername(p.gegner);
  frageUnd(
    p,
    geht,
    {
      titel: L('Sieg beanspruchen?', 'Claim the win?'),
      text:
        L(
          `${name} hat zu lange nicht gezogen. Die Partie endet dann.`,
          `${name} took too long to move. The game will end.`,
        ) + elo(p, 's'),
      ja: L('Sieg beanspruchen', 'Claim win'),
    },
    (d) => d.beende(p.pid, { sieger: p.ich, grund: 'zeit' }),
  );
}
