// Coach in der Partie: Tipps in Stufen und Kommentare zu den eigenen Zügen
import { aussichtslos, kommentar, wendeText } from '../../coach/text.ts';
import { letzteStufe } from '../../coach/tipp.ts';
import { findeWende, istVerloren } from '../../coach/wende.ts';
import * as engine from '../../engine/index.js';
import type { Ratschlag } from '../../engine/index.js';
import { baueLauf } from '../../lib/lauf.ts';
import { rechne } from '../../rechner/rechner.ts';
import { mitCoach } from '../../state/abfragen.ts';
import { partieLager, setzePartie } from '../../state/partie.ts';
import { routeLager } from '../../state/route.ts';
import { tischLager } from '../../state/tisch.ts';
import type { Blasentext, Stellung, Zug } from '../../state/typen.ts';
import { liesLage } from './auswahl.ts';

const ratLauf = baueLauf();

export function verwirfRat(): void {
  ratLauf.brichAb();
  tischLager.setze({ rat: null, ratSucht: false, wendeSucht: false, kommentar: null });
}

// Beim Aufstellen gibt es nur Zug und Grund
const frageRat = async (g: Stellung): Promise<Ratschlag | null> =>
  engine.setzen(g)
    ? { m: await rechne('bot', g, engine.STAERKE.voll), statt: null }
    : rechne('rate', g, 0);

// Sucht den besten Zug und zeigt ihn ab der gewünschten Stufe
export async function holeRat(stufe = 2): Promise<void> {
  const { partie, zs, tisch } = liesLage();
  if (!mitCoach(partie) || tisch.rat || tisch.ratSucht || routeLager.lies().route !== 'partie')
    return;
  if (!zs.length || zs[0].from === -2) return;
  const gilt = ratLauf.beginne();
  tischLager.setze({ ratSucht: true, wendeSucht: false });
  const r = await frageRat(partie.g).catch(() => null);
  if (!gilt()) return;
  // Rechner ausgefallen: Der Knopf ist wieder frei
  if (!r) return tischLager.setze({ ratSucht: false });
  const setz = engine.setzen(partie.g);
  if (!setz) setzePartie({ verloren: istVerloren(r.m.w ?? 0) });
  tischLager.setze(({ blick }) => ({
    ratSucht: false,
    kommentar: null,
    rat: { ...r, stufe: setz ? 2 : stufe },
    ...(setz ? { hand: r.m.t } : blick === null && { auswahl: r.m.from }),
  }));
}

// Knopf „Tipp“: erst ein Denkanstoß, dann Zug und Grund, dann der Vergleich
export function naechsterTipp(): void {
  const { rat } = tischLager.lies();
  if (!rat) return void holeRat(1);
  if (rat.zu) return tischLager.setze({ rat: { ...rat, zu: false }, blick: null });
  if (rat.stufe >= letzteStufe(rat)) return;
  tischLager.setze({
    rat: { ...rat, stufe: rat.stufe + 1 },
    blick: null,
    ...(rat.m.from >= 0 && { auswahl: rat.m.from }),
  });
}

// Kreuz in der Sprechblase
export const schliesseBlase = (): void =>
  tischLager.setze(({ rat }) => ({ rat: rat && { ...rat, zu: true }, kommentar: null }));

// Lohnt sich ein Kommentar zu diesem Zug? Vorgesagte Züge lobt der Coach nicht.
export function willKommentieren(m: Zug): boolean {
  const { partie } = partieLager.lies();
  const { rat } = tischLager.lies();
  const vorgesagt = !!rat && rat.stufe > 1 && rat.m.from === m.from && rat.m.to === m.to;
  return (
    mitCoach(partie) &&
    !partie.g.turn &&
    m.from >= 0 &&
    !vorgesagt &&
    engine.zuege(partie.g).length > 1
  );
}

// Beurteilt den gerade gespielten Zug m aus der Stellung g. Verfällt, sobald ein Rat da ist.
export async function kommentiere(g: Stellung, m: Zug): Promise<void> {
  const gilt = ratLauf.merke();
  const u = await rechne('beurteile', g, m).catch(() => null);
  if (!u || !gilt() || tischLager.lies().rat) return;
  const wusste = partieLager.lies().partie.verloren;
  setzePartie({ verloren: istVerloren(u.ges ?? u.w) });
  // Schon vor diesem Zug verloren: einmal sagen, danach genügt der Knopf
  tischLager.setze({
    kommentar: istVerloren(u.w) && !wusste ? aussichtslos() : kommentar(g, m, u, true),
  });
}

// Sucht den entscheidenden Zug: i Platz in hist. null nach einem Abbruch oder wenn es keinen gibt
export async function wendeGesucht(): Promise<{ i: number; text: Blasentext } | null> {
  if (tischLager.lies().wendeSucht) return null;
  const { hist, letzt } = partieLager.lies().partie;
  const zuege = hist.flatMap(({ g }, i) => {
    const m = (hist[i + 1] ?? { letzt }).letzt;
    return m && !g.turn && !engine.setzen(g) ? [{ g, i, m }] : [];
  });
  if (!zuege.length) return null;
  const gilt = ratLauf.beginne();
  tischLager.setze({ ratSucht: false, wendeSucht: true });
  const k = await findeWende(zuege, gilt).catch(() => null);
  if (!gilt()) return null;
  tischLager.setze({ wendeSucht: false });
  if (k === null) return null;
  const { g, i, m } = zuege[Math.max(0, k)];
  return { i, text: wendeText(g, k < 0 ? null : m) };
}
