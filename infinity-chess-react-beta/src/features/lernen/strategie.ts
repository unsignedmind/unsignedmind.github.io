// Strategie-Lektionen: zwei Seiten Erklärung, dann Aufgaben, dazu das gemischte Training ohne Ende
import { STRATEGIEN, type Strategie } from '../../data/strategielektionen.js';
import { geheZu } from '../../router.ts';
import { merkeFertig, merkeSerie } from '../../stand/lernen.ts';
import { naechsteNr } from '../../state/bewegung.ts';
import { baueLager } from '../../state/lager.ts';
import { spiele } from '../../ui/ton.ts';
import { beginne, tipp, ziehe, type Haltespiel } from './halten.ts';
import {
  AUSWAHL,
  beurteile,
  ersatz,
  gemischt,
  schlagAuf,
  type Aufgabe,
  type Halteaufgabe,
  type Note,
  type Reihenfolge,
  type Zugaufgabe,
  type Zugpaar,
} from './strategieaufgabe.ts';

export const TRAINING = 'strategie'; // Schlüssel des Bestwerts

// Woran gerade gearbeitet wird, je Art der Aufgabe. nr und pfeilNr starten Brett und Pfeile neu.
interface Gemeinsam {
  readonly nr: number;
  readonly pfeilNr: number;
  readonly weit: boolean;
  readonly geloest: boolean;
}
// Ein Zug, oder ein Feld, das die Figur von dort nicht erreicht (von null: keine Figur erreicht es)
export type Antwort =
  | { readonly note: Note; readonly zug: Zugpaar }
  | { readonly note: 'nie'; readonly von: number | null; readonly nach: number };
export interface Zugstand extends Gemeinsam {
  readonly was: 'zug';
  readonly aufgabe: Zugaufgabe;
  readonly wahl: number | null;
  readonly antwort: Antwort | null;
  readonly fehler: number;
  readonly gezeigt: boolean;
}
export interface Figurstand extends Gemeinsam {
  readonly was: 'figur';
  readonly aufgabe: Reihenfolge;
  readonly figur: number | null;
}
export interface Spielstand extends Gemeinsam {
  readonly was: 'spiel';
  readonly aufgabe: Halteaufgabe;
  readonly spiel: Haltespiel;
}
export type Aufgabenstand = Zugstand | Figurstand | Spielstand;

export interface Erklaerung {
  readonly was: 'erklaerung';
  readonly lektion: Strategie;
  readonly seite: number;
}
export interface Lektionslauf {
  readonly was: 'lektion';
  readonly lektion: Strategie;
  readonly aufgaben: readonly Aufgabe[];
  readonly i: number; // nach der letzten Aufgabe ist sie geschafft
  readonly a: Aufgabenstand;
}
export interface Trainingslauf {
  readonly was: 'training';
  readonly serie: number;
  readonly a: Aufgabenstand;
}
export type Strategielauf = Erklaerung | Lektionslauf | Trainingslauf;

// Überlebt den Wechsel zu anderen Bildschirmen, aber nicht das Neuladen
export const strategieLager = baueLager<{ lauf: Strategielauf | null }>(() => ({ lauf: null }));

const setzeLauf = (lauf: Strategielauf) => strategieLager.setze({ lauf });
const uebung = (): Lektionslauf | Trainingslauf | null => {
  const { lauf } = strategieLager.lies();
  return lauf && lauf.was !== 'erklaerung' ? lauf : null;
};
const setzeAufgabe = (a: Aufgabenstand) => {
  const lauf = uebung();
  if (lauf) setzeLauf({ ...lauf, a });
};
const setzeSerie = (serie: number) => {
  const lauf = uebung();
  if (lauf?.was === 'training') setzeLauf({ ...lauf, serie });
};

export const naechsteStrategie = (l: Strategie): Strategie | undefined =>
  STRATEGIEN[STRATEGIEN.indexOf(l) + 1];

// Um welchen Zug es beim Laufen geht
const bauer = (a: Zugaufgabe) => a.bauer ?? a.gut[0];

// Laufen oder nicht: Hier entscheiden die Knöpfe, außer im gemischten Training
export const nurJaNein = (a: Zugaufgabe): boolean =>
  (a.art === 'laufen' || a.art === 'umwandeln') && !a.gemischt;

function beginneAufgabe(aufgabe: Aufgabe): Aufgabenstand {
  const gemeinsam = { nr: naechsteNr(), pfeilNr: 0, weit: false, geloest: false };
  if (aufgabe.art === 'reihenfolge') return { ...gemeinsam, was: 'figur', aufgabe, figur: null };
  if ('max' in aufgabe) return { ...gemeinsam, was: 'spiel', aufgabe, spiel: beginne(aufgabe) };
  const wahl = nurJaNein(aufgabe)
    ? bauer(aufgabe)[0]
    : aufgabe.art === 'stellen' && aufgabe.hinweis
      ? aufgabe.gut[0][0]
      : null;
  return { ...gemeinsam, was: 'zug', aufgabe, wahl, antwort: null, fehler: 0, gezeigt: false };
}

export function starteErklaerung(lektion: Strategie): void {
  setzeLauf({ was: 'erklaerung', lektion, seite: 0 });
  geheZu('lektion');
}

export function zeigeSeite(seite: number): void {
  const { lauf } = strategieLager.lies();
  if (lauf?.was === 'erklaerung') setzeLauf({ ...lauf, seite });
}

export function starteStrategieuebung(): void {
  const { lauf } = strategieLager.lies();
  if (lauf?.was !== 'erklaerung') return;
  const aufgaben = AUSWAHL[lauf.lektion.uebung]();
  setzeLauf({
    was: 'lektion',
    lektion: lauf.lektion,
    aufgaben,
    i: 0,
    a: beginneAufgabe(aufgaben[0]),
  });
}

export function starteStrategietraining(): void {
  const a = beginneAufgabe(gemischt(uebung()?.a.aufgabe.art));
  setzeLauf({ was: 'training', serie: 0, a });
  geheZu('lektion');
}

// Erlaubte Züge, zu denen es nur etwas Besseres gibt, sind kein Fehler
function antworte(a: Zugstand, antwort: Antwort): void {
  const { note } = antwort;
  const neu = { ...a, antwort, pfeilNr: naechsteNr() };
  if (note === 'gut') {
    spiele('richtig');
    setzeAufgabe({ ...neu, geloest: true });
    const lauf = uebung();
    if (lauf?.was === 'training' && !a.fehler) {
      merkeSerie(TRAINING, lauf.serie + 1);
      setzeSerie(lauf.serie + 1);
    }
  } else if (note === 'schlecht') {
    spiele('falsch');
    setzeAufgabe({ ...neu, fehler: a.fehler + 1 });
    setzeSerie(0);
  } else setzeAufgabe(neu);
}

function tippeZug(a: Zugstand, s: number): void {
  const { aufgabe, wahl } = a;
  const { art, g } = aufgabe;
  const versuche = (von: number, nach: number) => {
    const note = beurteile(aufgabe, von, nach);
    antworte(a, note ? { note, zug: [von, nach] } : { note: 'nie', von, nach });
  };
  if (a.geloest) return;
  if (art === 'setzen') {
    if (aufgabe.felder?.includes(s)) versuche(-1, s);
    return;
  }
  if (nurJaNein(aufgabe)) return;
  if (aufgabe.gemischt || art === 'hinten' || art === 'stellen') {
    if (g.b[s] > 0) setzeAufgabe({ ...a, wahl: s, antwort: null });
    else if (wahl !== null) versuche(wahl, s);
  } else if (g.b[s] < 0) {
    const zug = schlagAuf(aufgabe, s);
    if (zug) versuche(...zug);
    else antworte(a, { note: 'nie', von: null, nach: s });
  }
}

export function tippeStrategie(s: number): void {
  const a = uebung()?.a;
  if (a?.was === 'zug') tippeZug(a, s);
  if (a?.was !== 'spiel') return;
  const spiel = ziehe(a.spiel, s);
  if (spiel === a.spiel) return;
  const pfeilNr = spiel.g === a.spiel.g ? a.pfeilNr : naechsteNr();
  setzeAufgabe({ ...a, spiel, pfeilNr, geloest: spiel.ergebnis === 'gut' });
}

// Soll der Bauer laufen? Bei zwei Möglichkeiten zählt nur die erste Antwort, sonst kommt noch eine Aufgabe dazu.
export function entscheide(laufen: boolean): void {
  const lauf = uebung();
  if (lauf?.was !== 'lektion' || lauf.a.was !== 'zug' || lauf.a.geloest) return;
  const { a, aufgaben } = lauf;
  const { art } = a.aufgabe;
  const richtig = laufen === (art === 'umwandeln');
  spiele(richtig ? 'richtig' : 'falsch');
  setzeLauf({
    ...lauf,
    aufgaben: richtig ? aufgaben : [...aufgaben, ...ersatz(art, aufgaben)],
    a: {
      ...a,
      geloest: true,
      pfeilNr: naechsteNr(),
      antwort: { note: richtig ? 'gut' : 'schlecht', zug: bauer(a.aufgabe) },
    },
  });
}

export function waehleFigur(figur: number): void {
  const a = uebung()?.a;
  if (a?.was !== 'figur' || a.geloest) return;
  const richtig = figur === 1;
  spiele(richtig ? 'richtig' : 'falsch');
  setzeAufgabe({ ...a, figur, geloest: richtig });
}

export function zoomeStrategie(): void {
  const a = uebung()?.a;
  if (a) setzeAufgabe({ ...a, weit: !a.weit });
}

export function zeigeStrategieloesung(): void {
  const a = uebung()?.a;
  if (a?.was !== 'zug') return;
  const { art, gut, felder } = a.aufgabe;
  const zug = (art === 'setzen' && gut.find(([, s]) => felder?.includes(s))) || gut[0];
  setzeAufgabe({
    ...a,
    geloest: true,
    gezeigt: true,
    antwort: { note: 'gut', zug },
    pfeilNr: naechsteNr(),
  });
  setzeSerie(0);
}

export function wiederholeStrategie(): void {
  const a = uebung()?.a;
  if (a) setzeAufgabe({ ...a, pfeilNr: naechsteNr() });
}

export function gibTipp(): void {
  const a = uebung()?.a;
  if (a?.was === 'spiel') setzeAufgabe({ ...a, spiel: tipp(a.spiel) });
}

// Neue nr: Das Brett springt zurück, statt zu gleiten
export function beginneVonVorn(): void {
  const a = uebung()?.a;
  if (a?.was === 'spiel')
    setzeAufgabe({ ...a, nr: naechsteNr(), spiel: beginne(a.aufgabe), geloest: false });
}

export function weiterStrategie(): void {
  const lauf = uebung();
  if (!lauf) return;
  if (lauf.was === 'training')
    return setzeLauf({ ...lauf, a: beginneAufgabe(gemischt(lauf.a.aufgabe.art)) });
  const i = lauf.i + 1;
  if (i < lauf.aufgaben.length)
    return setzeLauf({ ...lauf, i, a: beginneAufgabe(lauf.aufgaben[i]) });
  merkeFertig(lauf.lektion.id);
  setzeLauf({ ...lauf, i });
}
