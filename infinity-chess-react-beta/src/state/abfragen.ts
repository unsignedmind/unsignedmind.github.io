// Abfragen an Partie und Vorlieben, reine Funktionen
import * as engine from '../engine/index.js';
import type { Partie, Seite, Vorlieben, Zug } from './typen.ts';

// Fehlend heißt an: Diese Schalter kamen erst später dazu
export const spruecheAn = (v: Vorlieben): boolean => v.sprueche !== false;
export const koordAn = (v: Vorlieben): boolean => v.koord !== false;
// Tagesrätsel: Zugfelder, schlagbare Figuren und Felder des Gegners anzeigen, Rauszoomen erlauben?
export const hilfenAn = (v: Vorlieben): boolean => v.rhilfen !== false;

export const istBot = ({ o, g }: Pick<Partie, 'o' | 'g'>): boolean => o.sp === 1 && g.turn === 1;

// Nur gegen den Bot und nur, wenn beim Einrichten gewählt
export const mitCoach = ({ o }: Pick<Partie, 'o'>): boolean => o.sp === 1 && !!o.hilfe;

// Vor der Partie festgelegt, im Coach immer dabei. Im Tagesrätsel entscheidet hilfenAn.
export const darfZoom = (partie: Pick<Partie, 'o'>): boolean => mitCoach(partie) || !!partie.o.zoom;

// Ohne Coach, Rückgängig, Zeitlimit und „Rest zufällig“, das Ergebnis ändert die Elo
export const istGewertet = ({ o }: Pick<Partie, 'o'>): boolean => o.sp === 1 && !!o.gewertet;

// Wurde nach dem Aufstellen noch gezogen? Sonst gibt es nichts zurückzublicken.
export const hatZuege = ({ hist }: Pick<Partie, 'hist'>): boolean =>
  hist.some((h) => !engine.setzen(h.g));

// Hat die Seite p schon gesetzt oder gezogen?
export const hatGezogen = ({ hist }: Pick<Partie, 'hist'>, p: Seite): boolean =>
  hist.some((h) => h.g.turn === p);

export const partieLaeuft = (partie: Partie): boolean => !!partie.da && !engine.ende(partie.g);

// Züge, die ein Mensch gerade machen darf. vorMs: Rest des Vorlaufs aus uhrLager, sonst null
export const erlaubteZuege = (partie: Partie, vorMs: number | null): Zug[] =>
  engine.ende(partie.g) || istBot(partie) || partie.decke || vorMs !== null
    ? []
    : engine.zuege(partie.g);
