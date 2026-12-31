import { liesText, SCHLUESSEL } from '../state/speicher.js';

// L(deutsch, englisch) liefert den Text der gewählten Sprache. Die Tabellen darunter wechseln mit ihr;
// weil Importe lebende Bindungen sind, sehen alle Module sofort den neuen Stand.
export let sprache = liesText(SCHLUESSEL.sprache);
if (sprache !== 'de' && sprache !== 'en')
  sprache = /^de/i.test(navigator.language || '') ? 'de' : 'en';

export const L = (de, en) => (sprache === 'en' ? en : de);

export let NAME; // Figuren
export let AKK; // Figuren im Akkusativ, mit Artikel
export let MODI; // je Modus [Name, Beschreibung]
export let STUFE; // Stärke des Bots
export let RTYP; // Arten der Tagesrätsel
export let DU;
export let LOC; // Gebietsschema für Datum und Uhrzeit

function aktualisiereTabellen() {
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
  MODI = L(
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

export function waehleSprache(neu) {
  sprache = neu;
  aktualisiereTabellen();
}
