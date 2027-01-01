// L(deutsch, englisch) liefert den Text der gewählten Sprache. Die Tabellen wechseln mit ihr; weil Importe lebende Bindungen
// sind, sehen alle Module sofort den neuen Stand. Deshalb nie beim Laden eines Moduls auswerten, immer erst beim Zeichnen.
import { useLager } from '../state/hooks.ts';
import { baueLager } from '../state/lager.ts';
import { liesText, SCHLUESSEL } from '../state/speicher.ts';
import type { Modus, Raetseltyp } from '../state/typen.ts';

export type Sprache = 'de' | 'en';

const erste = (): Sprache => {
  const gewaehlt = liesText(SCHLUESSEL.sprache);
  if (gewaehlt === 'de' || gewaehlt === 'en') return gewaehlt;
  return /^de/i.test(navigator.language || '') ? 'de' : 'en';
};
const lager = baueLager(() => ({ sprache: erste() }));

export const sprache = (): Sprache => lager.lies().sprache;

export const L = <T>(de: T, en: T): T => (sprache() === 'en' ? en : de);

export let NAME: readonly string[]; // Figuren
export let AKK: readonly string[]; // Figuren im Akkusativ, mit Artikel
export let MODI: Readonly<Record<Modus, readonly [name: string, beschreibung: string]>>;
export let STUFE: readonly string[]; // Stärke des Bots
export let RTYP: Readonly<Record<Raetseltyp, string>>; // Arten der Tagesrätsel
export let DU: string;
export let LOC: string; // Gebietsschema für Datum und Uhrzeit

function aktualisiereTabellen(neu = sprache()) {
  const L = <T>(de: T, en: T): T => (neu === 'en' ? en : de);
  NAME = L(
    ['', 'Bauer', 'Springer', 'Läufer', 'Turm', 'Dame'],
    ['', 'Pawn', 'Knight', 'Bishop', 'Rook', 'Queen'],
  );
  AKK = L(
    ['', 'den Bauern', 'den Springer', 'den Läufer', 'den Turm', 'die Dame'],
    ['', 'the pawn', 'the knight', 'the bishop', 'the rook', 'the queen'],
  );
  STUFE = L(['Leicht', 'Mittel', 'Schwer', 'Anfänger'], ['Easy', 'Medium', 'Hard', 'Beginner']);
  RTYP = L(
    { kurz: 'Kurz', lang: 'Lang', partie: 'Ganze Partie' },
    { kurz: 'Short', lang: 'Long', partie: 'Full game' },
  );
  DU = L('Du', 'You');
  LOC = L('de-DE', 'en-GB');
  MODI = L<typeof MODI>(
    {
      klassisch: ['Klassisch', 'Beide haben dieselben Figuren und stellen abwechselnd auf.'],
      zufall: [
        'Zufallsstart',
        'Ohne Aufstellen: Jede Partie beginnt sofort mit einer neuen, ausgeglichenen Stellung.',
      ],
      armee: [
        'Armee',
        'Kauft euch vorher Figuren mit Punkten: lieber viele Bauern oder wenige starke Figuren?',
      ],
      blind: [
        'Blind',
        'Jeder stellt verdeckt in der eigenen Hälfte auf. Erst wenn alle stehen, wird aufgedeckt.',
      ],
      sonder: [
        'Sonderfelder',
        'Löcher stoppen jeden Weg, nur Springer hüpfen darüber. Wer ein Portal betritt, kommt am anderen heraus und schlägt, was dort steht.',
      ],
    },
    {
      klassisch: ['Classic', 'Both sides have the same pieces and take turns placing them.'],
      zufall: [
        'Random start',
        'No setup: every game starts right away from a new, balanced position.',
      ],
      armee: ['Army', 'Buy your pieces with points first: many pawns or a few strong pieces?'],
      blind: [
        'Blind',
        'Each side sets up in secret in its own half. The board is revealed once everyone is ready.',
      ],
      sonder: [
        'Special squares',
        'Holes stop every path, only knights jump over them. Step into one portal and you come out of the other, capturing whatever stands there.',
      ],
    },
  );
}

aktualisiereTabellen();

// Nur umschalten, speichern muss der Aufrufer
export function setzeSprache(neu: Sprache): void {
  if (neu === sprache()) return;
  // Erst die Tabellen, dann erfahren es die Komponenten
  aktualisiereTabellen(neu);
  lager.setze({ sprache: neu });
}

// App zeichnet damit beim Wechsel alles neu. Nötig nur in Komponenten hinter memo, die selbst Text bilden.
export const useSprache = (): Sprache => useLager(lager, (z) => z.sprache);
