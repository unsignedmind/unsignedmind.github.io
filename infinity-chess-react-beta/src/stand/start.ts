// Was beim Start geladen und nachgetragen wird, in der Reihenfolge von main.tsx
import * as engine from '../engine/index.js';
import { wandleAltenStand } from '../state/altbestand.ts';
import { wuerfleKonfetti } from '../state/bewegung.ts';
import {
  anfangspartie,
  anfangsvorlieben,
  partieLager,
  sichern,
  vorliebenLager,
} from '../state/partie.ts';
import { istObjekt, lies, raumJetzt, SCHLUESSEL } from '../state/speicher.ts';
import { tischLager } from '../state/tisch.ts';
import type { Partie, Vorlieben } from '../state/typen.ts';
import { archiv, archiviere, spieleNach } from './archiv.ts';
import { buch } from './buchungen.ts';
import { eloWerte } from './elo.ts';
import { erfolgsstand, holeNach } from './erfolge.ts';
import { geraet } from './geraet.ts';
import { konto } from './konto.ts';
import { besterBlick, lernstand } from './lernen.ts';
import { istEinstellung, istLetzterZug, istStellung, istVerlauf, istWeg } from './pruefen.ts';
import { besteSerie, loesungen } from './raetsel.ts';
import { folgeGeraet } from './raum.ts';
import { statistik } from './statistik.ts';

export function ladeStaende(): void {
  geraet.lade(); // zuerst: bestimmt, wessen Stände gelten
  for (const s of [buch, statistik, konto, eloWerte, archiv, loesungen, lernstand, erfolgsstand])
    s.lade();
  folgeGeraet();
}

// Beim ersten Start mit Erfolgen, nur für Gäste. Ältere Partien verraten nicht, ob „Rückgängig“ im Spiel war, gewertet gibt es das nicht.
export function holeErfolgeNach(): void {
  if (raumJetzt() !== null || erfolgsstand.warDa()) return;
  holeNach(
    archiv
      .lies()
      .filter((p) => p.o.gewertet || p.zurueck === false)
      .toReversed()
      .map((p) => ({ id: p.id, q: spieleNach(p) })),
    { dranbleiber: besteSerie(), blick: besterBlick() },
  );
}

const VORLIEBEN: readonly (keyof Vorlieben)[] = [
  'coach',
  'warn',
  'koord',
  'sprueche',
  'zoom',
  'rzoom',
  'rhilfen',
  'armeen',
  'sek',
  'mitzeit',
  'gewertet',
];

// Trennt Partie und Vorlieben. null, wenn die Partie unbrauchbar ist.
function liesSpielstand(x: unknown): { partie: Partie; v: Vorlieben } | null {
  if (!istObjekt(x) || !istStellung(x.g) || !istEinstellung(x.o)) return null;
  const partie: Record<string, unknown> = {};
  const v: Record<string, unknown> = {};
  for (const [k, wert] of Object.entries(x))
    ((VORLIEBEN as readonly string[]).includes(k) ? v : partie)[k] = wert;
  if (!istObjekt(v.armeen)) v.armeen = {};
  if (!istVerlauf(partie.hist)) partie.hist = [];
  if (!istWeg(partie.weg)) partie.weg = [[], []];
  if (!istLetzterZug(partie.letzt)) partie.letzt = null;
  if (typeof partie.aus !== 'string') delete partie.aus;
  const { erfolge } = partie; // null, wenn es nichts zu buchen gab
  if (erfolge && !(istObjekt(erfolge) && Array.isArray(erfolge.neu))) delete partie.erfolge;
  return { partie: partie as unknown as Partie, v };
}

// Übernimmt den letzten Spielstand, auch aus älteren Fassungen
export function ladeSpielstand(): void {
  let x = lies(SCHLUESSEL.partie);
  if (!istObjekt(x) || !x.o) x = wandleAltenStand(istObjekt(x) && x.g ? x : null) ?? x;
  const stand = liesSpielstand(x) ?? { partie: anfangspartie(), v: anfangsvorlieben() };
  let { partie } = stand;
  const e = engine.ende(partie.g);
  if (partie.da === undefined) partie = { ...partie, da: partie.hist.length > 0, gezaehlt: !!e };
  // Zuletzt beendete Partie aus der Zeit vor dem Archiv
  const ohneArchiv = !partie.pid && !!e;
  if (ohneArchiv) partie = archiviere(partie);
  partieLager.setze({ partie });
  vorliebenLager.setze({ v: stand.v });
  if (ohneArchiv) sichern();
  // Eine gewonnene Partie feiert beim Öffnen noch einmal
  if (e && (e.sieger === 0 || (e.sieger === 1 && partie.o.sp === 2)))
    tischLager.setze({ konfetti: wuerfleKonfetti() });
}
