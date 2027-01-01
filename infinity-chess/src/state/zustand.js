import * as engine from '../engine/index.js';
import { SCHLUESSEL, schreibe } from './speicher.js';

// Gemeinsamer Zustand der Oberfläche. Gespeichert wird nur `partie`, alles andere gilt bis zum Neuladen.
export const state = {
  // g Stellung, o Einstellungen {sp Spieler, art, n, elo des Bots, gewertet, start, zeit, hilfe, zoom}, hist Verlauf, letzt letzter Zug,
  // wertung {vor, nach} der eigenen Elo, kronen Lohn der Partie (siehe lib/kronen.js), erfolge {neu, knapp} am Ende (siehe erfolge/stand.js), zurueck es wurde „Rückgängig“ benutzt, verloren laut Coach nicht mehr zu gewinnen, weg geschlagene Figuren je Seite, warn Bedrohtes markieren, armeen zuletzt gekaufte Armeen, remisBei Zahl der Züge beim letzten Remisangebot
  partie: {
    g: engine.neu({}),
    o: {
      sp: 1,
      art: 'klassisch',
      n: 5,
      elo: 800,
      gewertet: false,
      start: 0,
      zeit: 0,
      hilfe: false,
    },
    hist: [],
    letzt: null,
    weg: [[], []],
    warn: true,
    armeen: {},
  },
  rueckblick: null, // {q Partie, archiv, pos: [{g, m, h}], ana: [], i, wende, fertig}
  raetsel: null, // Tagesrätsel, läuft neben der Partie her
  einkauf: null, // Armee-Modus: {o, q Seite, fertig: [], h Figuren, geld}

  bildschirm: '', // Name der offenen Route
  auswahl: null, // Feld der gewählten eigenen Figur
  blick: null, // Feld der betrachteten gegnerischen Figur
  probe: null, // Coach: Feld, auf dem eine Figur zur Ansicht steht, noch nicht gesetzt
  hand: 4, // Figurenart, die beim Aufstellen als Nächstes gesetzt wird
  animation: null, // Bewegung für das nächste Zeichnen: {to, d, lang, opfer}
  kneift: false, // Zoom mit zwei Fingern läuft gerade
  endeZu: false, // Overlay zum Partieende weggetippt

  rat: null, // Coach: aktueller Vorschlag {m Zug, statt Vergleichszug, stufe 1 bis 3, zu Sprechblase weggeklickt}
  kommentar: null, // Coach: {titel, text} zum letzten eigenen Zug
  ratSucht: false,
  wendeSucht: false, // Coach sucht den entscheidenden Zug
  botDenkt: false,
  lauf: 0, // steigt bei jedem Abbruch, damit verspätete Antworten verfallen
  vorbereitung: null, // Vorbereitung vor dem ersten Zug: restliche ms, sonst null
};

export const sichern = () => schreibe(SCHLUESSEL.partie, state.partie);

export function leereAuswahl() {
  state.auswahl = null;
  state.blick = null;
  state.probe = null;
}

// ---- Abfragen
// Sprüche der Bots während der Partie
export const spruecheAn = () => state.partie.sprueche !== false;

export const koordAn = () => state.partie.koord !== false;

export const istBot = () => state.partie.o.sp === 1 && state.partie.g.turn === 1;

// Nur gegen den Bot und nur, wenn beim Einrichten gewählt
export const mitCoach = () => state.partie.o.sp === 1 && !!state.partie.o.hilfe;

// Vor der Partie festgelegt, im Coach immer dabei
export const darfZoom = () => (state.raetsel ? hilfenAn() : mitCoach() || !!state.partie.o.zoom);

// Tagesrätsel: Zugfelder, schlagbare Figuren und Felder des Gegners anzeigen, Rauszoomen erlauben?
export const hilfenAn = () => state.partie.rhilfen !== false;

// Rausgezoomt? Partie und Tagesrätsel merken sich das getrennt.
const zoomFeld = () => (state.raetsel ? 'rzoom' : 'zoom');
export const zoomAn = () => !!state.partie[zoomFeld()];
export function setzeZoom(an) {
  state.partie[zoomFeld()] = an;
  sichern();
}

// Ohne Coach, Rückgängig, Zeitlimit und „Rest zufällig“, das Ergebnis ändert die Elo
export const istGewertet = () => state.partie.o.sp === 1 && !!state.partie.o.gewertet;

// Wurde nach dem Aufstellen noch gezogen? Sonst gibt es nichts zurückzublicken.
export const hatZuege = ({ hist }) => hist.some((h) => !engine.setzen(h.g));

export const partieLaeuft = () => !!state.partie.da && !engine.ende(state.partie.g);

// Züge, die ein Mensch gerade machen darf
export const erlaubteZuege = () =>
  engine.ende(state.partie.g) || istBot() || state.partie.decke || state.vorbereitung !== null
    ? []
    : engine.zuege(state.partie.g);
