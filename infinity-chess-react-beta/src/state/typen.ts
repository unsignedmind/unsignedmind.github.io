import type { Seite, Stellung, Zug } from '../engine/index.js';
import type { Lohn } from '../lib/kronen.js';

export type { Ausgang, Feld, Hand, Seite, Stellung, Urteil, Zug } from '../engine/index.js';
export type { Lohn } from '../lib/kronen.js';

export type Modus = 'klassisch' | 'zufall' | 'armee' | 'blind' | 'sonder';
export type Groesse = 5 | 6 | 7;

// Nur bei sp 3. Die eigene Seite ist in der App immer 0, siehe online/spiegel.ts.
export interface Onlineangabe {
  readonly pid: string;
  readonly gegner: string; // Benutzername
  readonly elo?: number; // des Gegners vor der Partie
  readonly zeit?: boolean; // endete, weil jemand zu lange weg war
}

// sp 1 Bot, 2 zu zweit an einem Gerät, 3 online, elo des Bots, level statt Elo in alten Partien, zeit in Sekunden je Zug (0 ohne), hilfe Coach,
// wahl die Wahl beim Einrichten (hilfe ist gewertet immer aus), zoom Rauszoomen erlaubt
export interface Einstellung {
  readonly sp: 1 | 2 | 3;
  readonly art: Modus;
  readonly n: Groesse;
  readonly elo?: number;
  readonly level?: number;
  readonly gewertet?: boolean;
  readonly start: Seite;
  readonly zeit: number;
  readonly hilfe: boolean;
  readonly wahl?: boolean;
  readonly zoom?: boolean;
  readonly online?: Onlineangabe;
}

export interface LetzterZug {
  readonly from: number;
  readonly to: number;
  readonly t: number;
}
// Geschlagene Figuren je Seite
export type Weg = readonly [readonly number[], readonly number[]];
// Stellung vor einem Zug und wie es zu ihr kam
export interface Verlaufseintrag {
  readonly g: Stellung;
  readonly letzt: LetzterZug | null;
  readonly weg: Weg;
}

// Elo auf einem Brett, gegen Bots und online in derselben Form. s Siege, n Niederlagen, r Remis, verlauf: letzte Werte samt
// Anfang
export interface Eloeintrag {
  readonly elo: number;
  readonly best: number;
  readonly s: number;
  readonly n: number;
  readonly r: number;
  readonly verlauf: readonly number[];
}
// Je Modus und Brettgröße einer, etwa unter klassisch-5. Fehlende beginnen bei 800.
export type Elowerte = Readonly<Record<string, Eloeintrag>>;

export interface Stufe {
  readonly id: string;
  readonly stufe: number;
}
export interface Erfolgsbuchung {
  readonly neu: readonly Stufe[];
  readonly knapp: { readonly id: string; readonly elo: number; readonly ab: number } | null;
}
export interface Wertung {
  readonly vor: number;
  readonly nach: number;
}

// Unveränderlich, jede Änderung ergibt ein neues Objekt. Unbekannte Felder aus dem Speicher bleiben erhalten.
export interface Partie {
  readonly g: Stellung;
  readonly o: Einstellung;
  readonly hist: readonly Verlaufseintrag[];
  readonly letzt: LetzterZug | null;
  readonly weg: Weg;
  readonly da?: boolean; // es gibt eine Partie, nicht nur die Voreinstellung
  readonly decke?: 'gib' | 'auf' | null; // Blind zu zweit: Gerät weitergeben oder aufdecken
  readonly aus?: string; // Meldung über ausgesetzte Züge
  readonly bereit?: boolean; // der Vorlauf ist vorbei
  readonly gezaehlt?: boolean;
  readonly pid?: number | null; // Kennung im Archiv
  readonly variante?: boolean; // aus dem Rückblick weitergespielt
  readonly zurueck?: boolean; // „Rückgängig“ wurde benutzt
  readonly verloren?: boolean; // laut Coach nicht mehr zu gewinnen
  readonly remisBei?: number | null; // Zahl der Züge beim letzten Remisangebot
  readonly wertung?: Wertung | null;
  readonly kronen?: Lohn | null;
  readonly erfolge?: Erfolgsbuchung | null;
}

// Liegt im Speicher neben der Partie, gilt aber darüber hinaus. Fehlend heißt an bei koord, sprueche und rhilfen.
export interface Vorlieben {
  readonly coach?: boolean; // besten Zug immer zeigen
  readonly warn?: boolean; // Bedrohtes markieren
  readonly koord?: boolean;
  readonly sprueche?: boolean;
  readonly zoom?: boolean;
  readonly rzoom?: boolean; // Zoom im Tagesrätsel
  readonly rhilfen?: boolean;
  readonly armeen?: Readonly<Record<string, readonly number[]>>; // letzter Einkauf je Brettgröße und Seite
  readonly sek?: number; // letzte Eingaben beim Einrichten
  readonly mitzeit?: boolean;
  readonly gewertet?: boolean;
}

// Einmalige Animation. Dieselbe nr läuft nur einmal, ein neuer Zug bekommt eine neue, auch auf demselben Feld.
export interface Bewegung {
  readonly nr: number;
  readonly to: number;
  readonly d: readonly number[] | null; // Weg in Schritten [Zeilen, Spalten], null: die Figur erscheint
  readonly lang?: boolean; // langsam, im Rückblick
  readonly opfer?: number; // geschlagene Figur, verblasst
}

export interface Rat {
  readonly m: Zug;
  readonly statt: {
    readonly m: Zug;
    readonly w?: number;
    readonly ges?: number;
    readonly antwort: Zug | null;
  } | null;
  readonly stufe: number;
  readonly zu?: boolean; // Sprechblase weggeklickt
}
export interface Blasentext {
  readonly titel: string;
  readonly text?: string;
}
export interface Auswahl {
  readonly auswahl: number | null; // Feld der gewählten eigenen Figur
  readonly blick: number | null; // Feld der betrachteten gegnerischen Figur
  readonly probe: number | null; // Coach: Feld der Vorschau beim Aufstellen
}

export interface Konfettistueck {
  readonly left: number;
  readonly farbe: string;
  readonly w: number;
  readonly d: number;
  readonly delay: number;
}

export type Raetseltyp = 'kurz' | 'lang' | 'partie';
export interface Raetselzug {
  readonly g: Stellung;
  readonly weg: Weg;
  readonly letzt: Zug | null;
  readonly rest: number;
  readonly zug: LetzterZug;
}
export interface Raetsel {
  readonly tag: number;
  readonly typ: Raetseltyp;
  readonly n: number; // Züge bis zum Sieg, 0 bei der ganzen Partie
  readonly rest: number;
  readonly g: Stellung;
  readonly weg: Weg;
  readonly letzt: Zug | null;
  readonly zustand: 'spiel' | 'geloest' | 'falsch';
  readonly verloren: boolean;
  readonly hilfe: number;
  readonly versuch: number;
  readonly hist: readonly Raetselzug[];
  readonly rat: Rat | null;
  readonly kommentar: Blasentext | null;
  readonly sucht: boolean;
  readonly wendeSucht: boolean;
  readonly warum: string | null;
  readonly zu: boolean; // Overlay weggetippt
  readonly kronen: number;
  readonly erfolg: Stufe | null;
  readonly konfetti: readonly Konfettistueck[];
}

export type Spielverlauf = Pick<
  Partie,
  'g' | 'o' | 'hist' | 'letzt' | 'weg' | 'variante' | 'zurueck' | 'wertung'
>;
export interface Analysepunkt {
  readonly best: Zug & { readonly w: number };
  readonly w: number;
  readonly liste: readonly (Zug & { readonly w: number })[];
  readonly ges: number | null;
  readonly gleich?: boolean; // gespielt wurde der beste Zug
  readonly minus?: number; // verlorene Gewinnchance
}
export interface Rueckblick {
  readonly q: Spielverlauf;
  readonly archiv: number; // Kennung im Archiv, 0 für die laufende Partie
  readonly pos: readonly {
    readonly g: Stellung;
    readonly h: number;
    readonly m: LetzterZug | null;
  }[];
  readonly ana: readonly Analysepunkt[];
  readonly i: number;
  readonly alt: number | null;
  readonly vorher: boolean;
  readonly wende: number;
  readonly fertig: boolean;
  readonly start: boolean;
  readonly sieger: -1 | 0 | 1;
  readonly hell: readonly number[];
}
