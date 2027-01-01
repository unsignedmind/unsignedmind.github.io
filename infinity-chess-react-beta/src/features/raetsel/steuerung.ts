// Ablauf eines Tagesrätsels: eigener Zug, Antwort von Dunkel, Hinweise und Rückwege
import {
  aussichtslos,
  kommentar,
  lobImRaetsel,
  tadelImRaetsel,
  wendeText,
} from '../../coach/text.ts';
import { letzteStufe } from '../../coach/tipp.ts';
import { findeWende, istVerloren } from '../../coach/wende.ts';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import { baueLauf, type Gilt } from '../../lib/lauf.ts';
import { warte } from '../../lib/zeit.ts';
import { rechne } from '../../rechner/rechner.ts';
import { geheZu } from '../../router.ts';
import { pruefeDauer } from '../../stand/erfolge.ts';
import { merkeLoesung, raetselVom, serie } from '../../stand/raetsel.ts';
import { hilfenAn } from '../../state/abfragen.ts';
import { betrachteGegner, waehleFigur } from '../../state/auswahl.ts';
import { naechsteNr, wuerfleKonfetti } from '../../state/bewegung.ts';
import { setzeVorlieben, sichern, vorliebenLager } from '../../state/partie.ts';
import { KEINE_WAHL, raetselLager, setzeRaetsel } from '../../state/raetsel.ts';
import { nachZug } from '../../state/stellung.ts';
import type {
  Bewegung,
  Raetsel,
  Raetseltyp,
  Raetselzug,
  Stellung,
  Weg,
  Zug,
} from '../../state/typen.ts';
import { spiele, spieleZug } from '../../ui/ton.ts';
import { verwirfRat } from '../partie/coach.ts';

// Ein neuer Lauf beginnt mit jedem eigenen Zug und jedem Sprung. Antworten auf die alte Stellung verfallen damit.
const lauf = baueLauf();

const raetsel = () => raetselLager.lies().r;
const hilfen = () => hilfenAn(vorliebenLager.lies().v);

// Setzt das ganze Rätsel auf eine andere Stellung, was gewählt war, gilt dort nicht mehr
const stelle = (r: Raetsel, bewegung: Bewegung | null = null) =>
  raetselLager.setze({ r, wahl: KEINE_WAHL, bewegung });

export const nurAussetzen = (g: Stellung): boolean => engine.zuege(g)[0]?.from === -2;

export function raetselStart(tag: number, typ?: Raetseltyp): void {
  lauf.brichAb();
  verwirfRat();
  stelle(raetselVom(tag, typ));
  geheZu('aufgabe');
}

// Verlassen heißt verwerfen
export function verlasseRaetsel(): void {
  if (!raetsel()) return;
  lauf.brichAb();
  raetselLager.setze({ r: null });
}

export function tippeRaetsel(s: number): void {
  const { r, wahl: alt } = raetselLager.lies();
  if (!r) return;
  const zs = r.zustand === 'spiel' && !r.g.turn ? engine.zuege(r.g) : [];
  const { wahl, fertig } = hilfen()
    ? betrachteGegner(alt, r.g, s, zs)
    : { wahl: alt, fertig: false };
  if (fertig || !zs.length) return raetselLager.setze({ wahl });
  const { auswahl, zug } = waehleFigur(wahl.auswahl, r.g, s, zs);
  if (zug) void raetselZug(zug);
  else raetselLager.setze({ wahl: { ...wahl, auswahl } });
}

function bewege(g: Stellung, m: Zug): Bewegung | null {
  if (m.from < 0) return null;
  const d = engine.weglauf(g, m);
  return { nr: naechsteNr(), to: m.to, d: d && [d[0], d[1]] };
}

// Spielt den Zug samt Ton. Rat, Kommentar und eine laufende Suche galten der alten Stellung.
function fuehreAus(r: Raetsel, m: Zug): Raetsel {
  const opfer = m.to >= 0 ? r.g.b[m.to] : 0;
  const [hell, dunkel] = r.weg;
  const weg: Weg =
    opfer < 0 ? [hell, [...dunkel, -opfer]] : opfer ? [[...hell, opfer], dunkel] : r.weg;
  spieleZug(r.g, m);
  return { ...r, g: nachZug(r.g, m), weg, letzt: m, rat: null, kommentar: null, sucht: false };
}

const alsFalsch = (r: Raetsel, warum: string): Raetsel => ({
  ...r,
  zustand: 'falsch',
  verloren: !r.n,
  wendeSucht: false,
  warum,
});

function alsGeloest(r: Raetsel): Raetsel {
  const kronen = merkeLoesung(r);
  spiele('geloest', { nach: 0.5 });
  const erfolg = pruefeDauer('dranbleiber', serie());
  return { ...r, zustand: 'geloest', kronen, erfolg, konfetti: wuerfleKonfetti() };
}

const ruheText = () =>
  L('10 Züge ohne Schlagen, das reicht nicht.', '10 moves without a capture, that is not enough.');

function restText(g: Stellung): string {
  const k = engine.zahl(g, 1);
  return L(
    `Dunkel hat noch ${k} ${k === 1 ? 'Figur' : 'Figuren'}.`,
    `Dark still has ${k} ${k === 1 ? 'piece' : 'pieces'}.`,
  );
}

const antwortAuf = async (r: Raetsel): Promise<{ m: Zug; ok: boolean }> =>
  r.n
    ? rechne('raetselantwort', r.g, r.rest)
    : { m: await rechne('bot', r.g, engine.STAERKE.mittel), ok: true };

// Eigener Zug, dann die Antwort von Dunkel
export async function raetselZug(m: Zug): Promise<void> {
  const davor = raetsel();
  if (!davor) return;
  const gilt = lauf.beginne();
  const { g, weg, letzt, rest, rat } = davor;
  const vorgesagt = !!rat && rat.stufe > 1 && rat.m.from === m.from && rat.m.to === m.to;
  const loben = hilfen() && !vorgesagt && m.from >= 0 && engine.zuege(g).length > 1;
  const zug: Raetselzug = { g, weg, letzt, rest, zug: { from: m.from, to: m.to, t: m.t } };
  const r: Raetsel = {
    ...fuehreAus(davor, m),
    hist: [...davor.hist, zug],
    rest: davor.n ? rest - 1 : rest, // die ganze Partie hat kein Zuglimit
    wendeSucht: false,
  };
  const bewegung = bewege(g, m);
  const e = engine.ende(r.g);
  if (e) return stelle(e.sieger === 0 ? alsGeloest(r) : alsFalsch(r, ruheText()), bewegung);
  if (r.n && !r.rest) return stelle(alsFalsch(r, restText(r.g)), bewegung);
  stelle(r, bewegung);

  if (!r.n && loben) void kommentiere(g, m, gilt); // vor der Antwort, die danach gerechnet wird
  let a: { m: Zug; ok: boolean };
  try {
    [a] = await Promise.all([antwortAuf(r), warte(700)]);
  } catch {
    // Ohne Antwort ginge es nicht weiter: zurück vor den eigenen Zug
    if (!gilt()) return;
    lauf.brichAb();
    return stelle({ ...davor, sucht: false, wendeSucht: false });
  }
  const jetzt = raetsel();
  if (!gilt() || !jetzt) return;
  const danach = fuehreAus(jetzt, a.m);
  const antwort = bewege(jetzt.g, a.m);
  const f = engine.ende(danach.g);
  if (f || !a.ok)
    return stelle(
      alsFalsch(
        danach,
        f
          ? f.sieger !== 1
            ? ruheText()
            : r.n
              ? L('Dunkel gewinnt sogar.', 'Dark even wins.')
              : L('Dunkel hat gewonnen.', 'Dark has won.')
          : m.from < 0
            ? L(
                'Nach dieser Antwort reicht es nicht mehr.',
                'After this reply it is no longer enough.',
              )
            : tadelImRaetsel(g, m, a.m, rest),
      ),
      antwort,
    );
  // In der ganzen Partie bleibt stehen, was der Coach inzwischen gesagt hat
  const gesagt = r.n ? (loben ? lobImRaetsel(g, m, rest) : null) : jetzt.kommentar;
  stelle({ ...danach, kommentar: gesagt }, antwort);
  await setzeAus(gilt);
}

// Kein Zug möglich: nach einer Pause von selbst aussetzen
async function setzeAus(gilt: Gilt): Promise<void> {
  const r = raetsel();
  if (!r || !nurAussetzen(r.g)) return;
  await warte(700);
  if (gilt()) await raetselZug(engine.zuege(r.g)[0]);
}

// Ganze Partie: beurteilt den eigenen Zug. Der bessere bleibt geheim, dafür gibt es den Hinweis.
async function kommentiere(g: Stellung, m: Zug, gilt: Gilt): Promise<void> {
  const [u] = await Promise.all([
    rechne('beurteile', g, m).catch(() => null), // dann schweigt der Coach
    warte(300), // erst die Zuganimation
  ]);
  const r = raetsel();
  if (!u || !gilt() || !r || r.zustand !== 'spiel' || r.rat) return;
  setzeRaetsel({
    verloren: istVerloren(u.ges ?? u.w),
    kommentar: istVerloren(u.w) && !r.verloren ? aussichtslos() : kommentar(g, m, u, false),
  });
}

// Öffnet die nächste Stufe des Hinweises. Jede zählt, das Wiederöffnen einer weggeklickten nicht.
export async function hinweis(): Promise<void> {
  const r = raetsel();
  if (!r || r.sucht || nurAussetzen(r.g)) return;
  let { rat, verloren } = r;
  if (!rat) {
    const gilt = lauf.merke();
    setzeRaetsel({ sucht: true });
    const x = await rechne('rate', r.g, r.rest).catch(() => null);
    if (!gilt()) return;
    if (!x) return setzeRaetsel({ sucht: false });
    rat = { ...x, stufe: 0 };
    if (!r.n) verloren = istVerloren(x.m.w ?? 0);
  }
  if (rat.zu) {
    setzeRaetsel({ rat: { ...rat, zu: false } });
    return raetselLager.setze(({ wahl }) => ({ wahl: { ...wahl, blick: null } }));
  }
  if (rat.stufe >= letzteStufe(rat)) return;
  setzeRaetsel({
    rat: { ...rat, stufe: rat.stufe + 1 },
    verloren,
    sucht: false,
    hilfe: r.hilfe + 1,
    kommentar: null,
  });
  raetselLager.setze({ wahl: { auswahl: rat.m.from, blick: null } });
}

// Das Kreuz der Sprechblase
export function schliesseRaetselblase(): void {
  const r = raetsel();
  if (!r) return;
  if (r.zustand === 'falsch') setzeRaetsel({ warum: null, kommentar: null });
  else setzeRaetsel({ rat: r.rat && { ...r.rat, zu: true }, kommentar: null });
}

export function schalteHilfen(): void {
  setzeVorlieben({ rhilfen: !hilfen() });
  raetselLager.setze(({ wahl }) => ({ wahl: { ...wahl, blick: null } }));
  sichern();
}

// Das Rätsel vor dem i-ten eigenen Zug
function vorZug(r: Raetsel, i: number): Raetsel {
  const { g, weg, letzt, rest } = r.hist[i];
  return {
    ...r,
    g,
    weg,
    letzt,
    rest,
    hist: r.hist.slice(0, i),
    zustand: 'spiel',
    rat: null,
    kommentar: null,
    sucht: false,
    wendeSucht: false,
    verloren: false,
    versuch: r.versuch + 1,
  };
}

// Zurück zum eigenen Zug, vor dem die ganze Partie noch offen war
export async function zurRaetselwende(): Promise<void> {
  const r = raetsel();
  if (!r?.hist.length) return;
  const gilt = lauf.beginne();
  setzeRaetsel({ wendeSucht: true, sucht: false });
  const zuege = r.hist.map((h, i) => ({ g: h.g, m: h.zug, i })).filter(({ m }) => m.from >= 0);
  let k: number | null;
  try {
    k = await findeWende(zuege, gilt);
  } catch {
    if (!gilt()) return;
    setzeRaetsel({ wendeSucht: false });
    return r.zustand === 'spiel' ? setzeAus(gilt) : undefined; // die Suche hat es unterbrochen
  }
  const jetzt = raetsel();
  if (k === null || !jetzt) return;
  const ziel = zuege[Math.max(0, k)];
  const vorher = vorZug(jetzt, ziel?.i ?? 0);
  stelle({ ...vorher, kommentar: wendeText(vorher.g, k < 0 ? null : ziel.m) });
}

// Nimmt den letzten eigenen Zug samt Antwort zurück, auch während Dunkel noch antwortet
export function nimmRaetselzugZurueck(): void {
  const r = raetsel();
  if (!r?.hist.length) return;
  let i = r.hist.length - 1;
  // Ausgesetzt wird von selbst, dort gibt es nichts zu entscheiden
  while (i && nurAussetzen(r.hist[i].g)) i--;
  lauf.brichAb();
  stelle(vorZug(r, i));
}

export function raetselNeu(): void {
  const r = raetsel();
  if (!r) return;
  lauf.brichAb();
  stelle({ ...raetselVom(r.tag, r.typ), hilfe: r.hilfe, versuch: r.versuch + 1 });
}

// Räumt das Ergebnis vom Brett
export const zeigeBrett = (): void => setzeRaetsel({ zu: true });
