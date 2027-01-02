// Schnittstellen zu Firebase. Sie kennen weder Lager noch Bildschirme, und außerhalb von firebase/ kennt niemand Firebase.
// Geladen werden sie über dienste.ts. Alle Funktionen scheitern mit einem Onlinefehler.
import type { Buchung } from '../stand/buchungen.ts';
import type {
  Behauptung,
  Endegrund,
  FertigeOnlinepartie,
  Gegner,
  Kopf,
  Netzpartie,
  Netzwertung,
  Revancheangebot,
  Siegesserie,
  Verdeckt,
} from '../state/online.ts';
import type { Groesse, Modus, Seite } from '../state/typen.ts';

export type Abbestellen = () => void; // beendet ein Abonnement

export interface Nutzer {
  readonly uid: string;
  readonly email: string | null;
  readonly bestaetigt: boolean;
  readonly anbieter: 'passwort' | 'google';
}

// ---- firebase/konto.ts
export interface KontoDienst {
  beobachteNutzer(f: (nutzer: Nutzer | null) => void): Abbestellen;
  registriere(email: string, passwort: string): Promise<void>; // schickt auch die Bestätigungs-Mail
  meldeAn(email: string, passwort: string): Promise<void>;
  meldeMitGoogleAn(): Promise<void>; // direkt aus dem Klick rufen, sonst blockiert der Browser das Fenster
  schickePasswortMail(email: string): Promise<void>; // verrät nicht, ob es das Konto gibt
  schickeBestaetigung(): Promise<void>;
  ladeNutzerNeu(): Promise<Nutzer | null>; // nach dem Klick in der Mail
  meldeAb(): Promise<void>;
  meldeErneutAn(passwort: string | null): Promise<void>; // null: über Google
  aenderePasswort(altes: string, neues: string): Promise<void>; // meldet mit dem alten erneut an
  istNameFrei(name: string): Promise<boolean>;
  waehleName(name: string): Promise<void>; // legt Name und Profil auf einmal an
  beobachteName(uid: string, f: (name: string | null) => void): Abbestellen;
  beobachteWertung(
    uid: string,
    f: (werte: Readonly<Record<string, Netzwertung>>, serie: Siegesserie | null) => void,
  ): Abbestellen;
  // Erst die Daten, dann das Konto. Laufende Partien vorher mit PartieDienst.verlasseAlle beenden.
  loescheKonto(): Promise<void>;
}

// ---- firebase/lobby.ts
export interface Wunsch {
  readonly art: Modus;
  readonly n: Groesse;
  readonly start: Seite; // 0: wer erstellt, Zufall ist hier schon entschieden
  readonly zeit: number;
  readonly zoom: boolean;
}
export interface Einladung {
  readonly pid: string;
  readonly kopf: Kopf;
  readonly von: Gegner; // elo nur, wenn man angemeldet ist
}
export interface LobbyDienst {
  erstelle(w: Wunsch): Promise<{ pid: string; code: string }>;
  ziehZurueck(pid: string): Promise<void>; // nur, solange niemand beigetreten ist
  sieheEin(code: string): Promise<Einladung>; // geht auch ohne Anmeldung
  sieheAn(pid: string): Promise<Einladung>; // wie sieheEin, für das Angebot einer Revanche
  tritBei(pid: string): Promise<void>; // auch für eine Revanche
  // Gibt es schon ein Angebot des Gegners, tritt man dem bei. Wer vorher nicht anfing, fängt an.
  revanche(pid: string): Promise<string>;
  lehneRevancheAb(pid: string): Promise<void>;
}

// ---- firebase/partie.ts
// Ergebnis ohne Zeitpunkt und Wertung, die ergänzt der Dienst
export interface Abschluss {
  readonly sieger: -1 | Seite;
  readonly grund: Endegrund;
}
export interface PartieDienst {
  beobachteVerbindung(f: (verbunden: boolean) => void): Abbestellen;
  setzeVerbindung(an: boolean): void; // trennt im Hintergrund, der Tarif erlaubt nur 100 zugleich
  serverzeit(): number;
  beobachteLaufende(uid: string, f: (pids: readonly string[]) => void): Abbestellen;
  beobachteAngebote(uid: string, f: (a: readonly Revancheangebot[]) => void): Abbestellen;
  beobachtePartie(pid: string, f: (p: Netzpartie | null) => void): Abbestellen;
  ladeGegner(uid: string, brett: string): Promise<Gegner>; // brett: brettSchluessel der Partie
  reicheEin(pid: string, seite: Seite, v: Verdeckt): Promise<void>;
  liesVerdeckt(pid: string, seite: Seite): Promise<Verdeckt>; // fremdes erst, wenn beide bereit sind
  deckeAuf(pid: string): Promise<void>; // legt stand an, wer zuerst kommt
  // Schreibt Zug und Stand zugleich. Steht an der Stelle schon derselbe Zug, ist das ein Erfolg.
  ziehe(
    pid: string,
    n: number,
    zug: string,
    ende?: Pick<Behauptung, 'sieger' | 'grund'>,
  ): Promise<void>;
  bieteRemis(pid: string): Promise<void>;
  lehneRemisAb(pid: string): Promise<void>;
  // Endgültig, zusammen mit der Wertung beider. Gab es schon ein Ergebnis, geschieht nichts.
  beende(pid: string, a: Abschluss): Promise<void>;
  // Nach dem Ergebnis: von laufend nach fertig, darf mehrfach laufen. null: nur entfernen, nach Abbruch oder Streit
  legeAb(pid: string, f: FertigeOnlinepartie | null): Promise<void>;
  // Neueste zuerst. vor: am der letzten schon geladenen
  ladeFertige(o: {
    vor?: number;
    gegner?: string;
    hoechstens: number;
  }): Promise<readonly (FertigeOnlinepartie & { readonly pid: string })[]>;
  ladePartie(pid: string): Promise<Netzpartie>;
  verlasseAlle(): Promise<void>; // vor dem Löschen des Kontos: zurückziehen, abbrechen oder aufgeben
}

// ---- firebase/abgleich.ts
// konto/$uid, der Stand des Online-Kontos. statistik und elo haben die Form aus stand/ und werden dort geprüft.
export interface Kontostand {
  readonly stand: number; // Kronen, nie unter 0
  readonly letzte: string; // id der letzten Buchung
  readonly nr: number; // so viele Buchungen gab es, +1 je Buchung
  readonly tag: number; // siege und raetsel gelten für diesen Tag
  readonly siege: number;
  readonly raetsel: number;
  readonly partien: number; // je abgelegt, bestimmt den Platz der nächsten
  readonly waren?: Readonly<Record<string, true>>;
  readonly auswahl?: Readonly<Partial<Record<'brett' | 'app' | 'figuren', string>>>;
  readonly statistik?: unknown;
  readonly elo?: unknown;
}
// fortschritt/$uid, lässt sich in beliebiger Reihenfolge und beliebig oft zusammenführen
export interface Fortschritt {
  readonly erfolge?: Readonly<Record<string, unknown>>;
  readonly reise?: Readonly<Record<string, true>>;
  readonly raetsel?: Readonly<Record<string, unknown>>;
  readonly lektionen?: Readonly<Record<string, true>>;
  readonly best?: Readonly<Record<string, number>>;
}
// botpartien/$uid/$platz
export interface Botpartie {
  readonly id: string; // <gerät>-<Kennung im Archiv>
  readonly am: number;
  readonly d: string; // Archivpartie als JSON
}
export interface Buchungsergebnis {
  readonly ergebnis: 'gebucht' | 'schon' | 'verfallen'; // schon: gab es bereits
  readonly konto: Kontostand | null; // bestätigter Stand danach
}
export interface AbgleichDienst {
  // Meldet nur Bestätigtes, nie eigene Schreibvorgänge, die noch unterwegs sind
  beobachteKonto(uid: string, f: (k: Kontostand | null) => void): Abbestellen;
  beobachteFortschritt(uid: string, f: (x: Fortschritt) => void): Abbestellen;
  // neu rechnet den Stand aus dem frischen alten und läuft bei jedem Versuch erneut. null: Die Buchung verfällt.
  buche(
    uid: string,
    b: Buchung,
    neu: (alt: Kontostand | null) => Kontostand | null,
  ): Promise<Buchungsergebnis>;
  setzeAuswahl(uid: string, auswahl: NonNullable<Kontostand['auswahl']>): Promise<void>;
  // Nur, was über den Stand auf dem Server hinausgeht
  ergaenzeFortschritt(uid: string, x: Fortschritt): Promise<void>;
  // Gleiche id, neuer Ausgang nach „Rückgängig“. Ist sie nicht mehr da, geschieht nichts.
  ersetzeBotpartie(uid: string, p: Botpartie): Promise<void>;
  ladeBotpartien(uid: string, plaetze: readonly number[]): Promise<readonly Botpartie[]>;
}
