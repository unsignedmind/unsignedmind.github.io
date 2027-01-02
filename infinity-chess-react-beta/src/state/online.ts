// Anmeldung und Online-Partien: was in der Datenbank steht und was die App davon weiß. Pfade und Abläufe in ONLINE.md.
import { baueLager } from './lager.ts';
import type { Ausgang, Eloeintrag, Elowerte, Groesse, Modus, Partie, Seite } from './typen.ts';

// ---- Datenbank. Seite 0 ist, wer die Partie erstellt hat, Seite 1 der Gast. Zeiten sind Serverzeit in ms.

// partien/$pid/kopf, steht mit dem Erstellen fest
export interface Kopf {
  readonly v: number; // Protokollversion
  readonly von: string; // uid des Erstellers
  readonly art: Modus;
  readonly n: Groesse;
  readonly start: Seite; // zieht zuerst
  readonly zeit: number; // Sekunden je Zug, 0 ohne
  readonly zoom: boolean;
  readonly erstellt: number;
  readonly bis: number; // so lange kann man beitreten
  readonly code?: string; // entweder Code …
  readonly fuer?: string; // … oder uid des Gegners bei einer Revanche
  readonly vorige?: string; // pid, zu der es die Revanche ist
  readonly b?: string; // zufall: Startstellung, siehe figurenText
  readonly felder?: string; // sonder: 'p1,p2,l1,l2…'
}

// partien/$pid/stand, ändert sich mit jedem Zug
export interface Stand {
  readonly n: number; // gespielte Züge, zugleich der Platz des nächsten
  readonly dran: Seite;
  readonly h0: number; // noch nicht gesetzte Figuren je Seite
  readonly h1: number;
  readonly z0: number; // Züge je Seite, Setzzüge zählen mit
  readonly z1: number;
  readonly seit: number; // so lange ist dran schon am Zug
}

// verdeckt/$pid/$seite, der Gegner liest es erst, wenn beide fertig sind
export type Verdeckt =
  | {
      readonly zahl: number;
      readonly h: Readonly<Record<'t1' | 't2' | 't3' | 't4' | 't5', number>>;
    } // armee
  | { readonly zahl: number; readonly b: string }; // blind

export interface Remisangebot {
  readonly von: Seite;
  readonly bei: number; // stand.n beim Anbieten
  readonly nein?: true;
}
export type Endegrund = Ausgang['grund'] | 'zeit' | 'abbruch' | 'strittig';
export interface Behauptung {
  readonly von: Seite;
  readonly n: number;
  readonly sieger: -1 | Seite;
  readonly grund: 'figuren' | 'ruhe';
  readonly am: number;
}
// Endgültig. wertung fehlt nach abbruch und strittig und wenn es ein Konto nicht mehr gibt.
export interface Ergebnis {
  readonly sieger: -1 | Seite;
  readonly grund: Endegrund;
  readonly am: number;
  readonly wertung?: { readonly v0: number; readonly v1: number; readonly d: number }; // v0 + d und v1 - d
}

// partien/$pid
export interface Netzpartie {
  readonly kopf: Kopf;
  readonly gast?: string;
  readonly bereit?: { readonly 0?: number; readonly 1?: number }; // verdeckt eingereicht am
  readonly stand?: Stand;
  readonly zuege: readonly string[]; // siehe zugText
  readonly remis?: Remisangebot;
  readonly behauptung?: Behauptung;
  readonly ergebnis?: Ergebnis;
  readonly revanche?: { readonly pid: string; readonly von: string };
}

// wertung/$uid/$brett, etwa klassisch-5. Schreibt auch der Gegner, zusammen mit dem Ergebnis. Fehlt bis zur ersten Partie.
export interface Netzwertung extends Omit<Eloeintrag, 'verlauf'> {
  readonly letzte: string; // pid
  readonly verlauf: Readonly<Record<string, number>>; // 'p7': Elo nach der siebten Partie auf diesem Brett
}
// wertung/$uid/serie, über alle Bretter
export interface Siegesserie {
  readonly jetzt: number;
  readonly beste: number;
  readonly letzte: string; // pid
}

// spieler/$uid/fertig/$pid. Daraus entstehen Partienliste und Bilanz gegen einen Gegner.
export interface FertigeOnlinepartie {
  readonly am: number;
  readonly gegner: string; // uid
  readonly ausgang: 's' | 'r' | 'n';
  readonly art: Modus;
  readonly n: Groesse;
  readonly zuege: number;
  readonly vor?: number; // eigene Elo davor und danach
  readonly nach?: number;
  readonly gegnerElo?: number; // davor, auf dem Brett der Partie
  readonly b?: string; // figurenText der Stellung nach dem Aufstellen, schon gespiegelt: eigene Seite hell
}

// ---- App

export type Anmeldestand =
  | 'aus' // keine Konfiguration, Online gibt es nicht
  | 'abgemeldet'
  | 'laedt' // angemeldet, Firebase ist noch nicht so weit
  | 'ohnename' // angemeldet, hat aber noch keinen Benutzernamen gewählt
  | 'angemeldet';

interface Anmeldung {
  readonly stand: Anmeldestand;
  readonly uid: string | null;
  readonly name: string | null; // auch offline da, aus stand/geraet.ts
  readonly email: string | null;
  readonly bestaetigt: boolean;
  readonly anbieter: 'passwort' | 'google' | null;
  readonly werte: Elowerte; // Online-Elo je Brett, dieselbe Form wie eloWerte in stand/elo.ts
  readonly serie: Siegesserie | null;
  readonly werteDa: boolean; // false: noch nicht geladen, leere werte heißen dann nichts
}

// Schreibt nur features/anmeldung/
export const anmeldungLager = baueLager<Anmeldung>(() => ({
  stand: 'aus',
  uid: null,
  name: null,
  email: null,
  bestaetigt: false,
  anbieter: null,
  werte: {},
  serie: null,
  werteDa: false,
}));

export type Phase =
  | 'wartet' // noch kein Gegner
  | 'einkauf' // armee: eigene Armee fehlt
  | 'verdeckt' // blind: eigene Aufstellung fehlt
  | 'gegnerbaut' // eigenes ist eingereicht, das des Gegners fehlt
  | 'setzen'
  | 'spiel'
  | 'behauptet' // zu Ende gespielt, eine Seite muss noch bestätigen
  | 'ende';

export interface Gegner {
  readonly uid: string;
  readonly name: string | null; // null: Konto gelöscht
  readonly elo: number | null; // online auf dem Brett der Partie
}

// Eine Partie aus Sicht des Spielers. partie ist gespiegelt: Die eigene Seite ist immer 0, der Gegner 1.
export interface Onlinepartie {
  readonly pid: string;
  readonly ich: Seite; // Seite in der Datenbank
  readonly netz: Netzpartie;
  readonly gegner: Gegner | null;
  readonly phase: Phase;
  readonly partie: Partie | null; // null, solange es noch keine Stellung gibt
  readonly dran: boolean; // wartet auf mich, auch beim Einkaufen und Aufstellen
  readonly uhrEnde: number | null; // Serverzeit, dann zieht der Zufall
  readonly anspruchAb: number | null; // Serverzeit, ab dann kann ich den Sieg beanspruchen
  readonly ausstehend: boolean; // eigener Zug ist noch nicht beim Server
  readonly fehler: 'version' | 'regelwidrig' | null; // version: diese App ist zu alt oder zu neu
}

export interface Revancheangebot {
  readonly pid: string;
  readonly von: string; // uid
  readonly am: number;
}

interface Onlinestand {
  readonly verbunden: boolean;
  readonly geladen: boolean; // laufende Partien sind da
  readonly laufend: Readonly<Record<string, Onlinepartie>>;
  readonly angebote: Readonly<Record<string, Revancheangebot>>;
  readonly offen: string | null; // pid auf dem Spielfeld oder in der Einladung, bleibt nach dem Ende stehen
}

// Schreibt nur features/onlinepartie/
export const onlineLager = baueLager<Onlinestand>(() => ({
  verbunden: false,
  geladen: false,
  laufend: {},
  angebote: {},
  offen: null,
}));
