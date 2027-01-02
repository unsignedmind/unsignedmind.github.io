// Was ohne Zutun des Spielers geschehen muss: Aufgehobenes nachreichen, Verdecktes aufdecken, das Ende bestätigen und
// verbuchen, bei abgelaufener Zeit ziehen. Läuft nach jeder Änderung und in jedem Takt, auch für Partien, die nicht offen
// sind. Alles darf mehrfach geschehen, auch auf zwei Geräten zugleich.
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import { warte } from '../../lib/zeit.ts';
import { Onlinefehler } from '../../online/fehler.ts';
import { figurenText, gueltigAb, istVerdeckt, zugText } from '../../online/protokoll.ts';
import { andere, spiegleZug } from '../../online/spiegel.ts';
import { archiviere } from '../../stand/archiv.ts';
import { bucheOnlinepartie } from '../../stand/buchungen.ts';
import { pruefePartie } from '../../stand/erfolge.ts';
import { geraet } from '../../stand/geraet.ts';
import {
  onlineLager,
  type Behauptung,
  type FertigeOnlinepartie,
  type Onlinepartie,
} from '../../state/online.ts';
import type { Seite, Zug } from '../../state/typen.ts';
import {
  dieSitzung,
  istOffen,
  merkeRest,
  offenerAufbau,
  offenerZug,
  schliesseAkte,
  setztRest,
  vergissAufbau,
  vergissZug,
  zeichneNeu,
  type Akte,
} from './akten.ts';
import { passtZug, sichtSeite } from './bau.ts';
import { onlinetischLager } from './tisch.ts';

const PAUSE = 2000; // ms nach einem Fehler, verdoppelt sich
const LAENGSTENS = 60000;
const AUSSETZEN = 700; // ms, damit man die Stellung noch sieht

export const zufaellig = (zs: readonly Zug[]): Zug => zs[(Math.random() * zs.length) | 0];

const istAbgelehnt = (e: unknown): boolean => e instanceof Onlinefehler && e.art === 'abgelehnt';

// Startet f, wenn dasselbe nicht schon läuft oder gerade gescheitert ist
function starte(a: Akte, was: string, f: () => Promise<unknown>): void {
  const { mal, bis } = a.pause.get(was) ?? { mal: 0, bis: 0 };
  if (a.laeuft.has(was) || bis > Date.now()) return;
  a.laeuft.add(was);
  f()
    .then(() => a.pause.delete(was))
    .catch(() => {
      const ms = Math.min(LAENGSTENS, PAUSE * 2 ** mal);
      a.pause.set(was, { mal: mal + 1, bis: Date.now() + ms });
    })
    .finally(() => {
      a.laeuft.delete(was);
      if (dieSitzung()?.akten.get(a.pid) !== a) return;
      zeichneNeu(a);
      pflege(a);
    });
}

// Hebt den Zug auf, bevor er auf die Reise geht. m in Sicht des Bildschirms.
export function ziehe(pid: string, m: Zug, hinweis?: string): void {
  const s = dieSitzung();
  const a = s?.akten.get(pid);
  const p = onlineLager.lies().laufend[pid];
  if (!s || !a || !p?.dran || !p.partie) return;
  const zug = zugText(p.ich ? spiegleZug(p.netz.kopf.n, m) : m);
  const n = p.netz.zuege.length;
  geraet.aendere((alt) => ({
    ...alt,
    zuege: { ...alt.zuege, [pid]: { uid: s.uid, n, zug } },
  }));
  if (hinweis && istOffen(pid)) onlinetischLager.setze({ hinweis: { pid, n, text: hinweis } });
  zeichneNeu(a);
  pflege(a);
}

// ---- Ende

// Kronen, Erfolge und Archiv. Alles zählt je Partie einmal, gleich wie oft und auf wie vielen Geräten es läuft.
function verbuche(a: Akte, p: Onlinepartie): void {
  const { ergebnis } = p.netz;
  if (!ergebnis || a.lohn) return;
  const { wertung: w, sieger } = ergebnis;
  const kronen = w
    ? bucheOnlinepartie({
        pid: p.pid,
        ausgang: sieger < 0 ? 'r' : sieger === p.ich ? 's' : 'n',
        gegnerElo: p.ich ? w.v0 : w.v1,
      })
    : null;
  a.lohn = { kronen, pid: ergebnis.am };
  // Abgebrochen oder strittig: Die Stellung ist nicht zu Ende und kommt nirgends hin
  if (p.partie && engine.ende(p.partie.g)) {
    const { erfolge } = archiviere(pruefePartie({ ...p.partie, ...a.lohn }, ergebnis.am));
    a.lohn = { ...a.lohn, erfolge };
  }
  zeichneNeu(a);
}

function alsFertige({ netz, ich, partie }: Onlinepartie): FertigeOnlinepartie | null {
  const { kopf, gast, zuege, ergebnis: e } = netz;
  if (!e || !gast || e.grund === 'abbruch' || e.grund === 'strittig') return null;
  const vor = e.wertung && (ich ? e.wertung.v1 : e.wertung.v0);
  const verlauf = partie ? [...partie.hist, partie] : [];
  const steht = verlauf.find(({ g }) => !engine.setzen(g))?.g; // gleich nach dem Aufstellen
  return {
    am: e.am,
    gegner: ich ? kopf.von : gast,
    ausgang: e.sieger < 0 ? 'r' : e.sieger === ich ? 's' : 'n',
    art: kopf.art,
    n: kopf.n,
    zuege: zuege.length,
    ...(e.wertung && vor !== undefined && { vor, nach: vor + (ich ? -e.wertung.d : e.wertung.d) }),
  };
}

function schliesseAb(a: Akte, p: Onlinepartie): void {
  const s = dieSitzung();
  if (!s || a.abgelegt) return;
  // Das Archiv braucht Name und Stellung
  if (!a.gegner || (p.netz.stand && !p.partie && !p.fehler)) return;
  verbuche(a, p);
  merkeRest(p.pid, false);
  starte(a, 'ablegen', async () => {
    await s.d.legeAb(p.pid, alsFertige(p));
    a.abgelegt = true;
  });
}

// ---- Laden

function ladeFehlendes(a: Akte, p: Onlinepartie): void {
  const s = dieSitzung();
  if (!s) return;
  const { d } = s;
  const { kopf, gast, bereit } = p.netz;
  const er = andere(p.ich);
  const gegner = p.ich ? kopf.von : (gast ?? kopf.fuer);
  if (gegner && a.gegner?.uid !== gegner)
    starte(a, 'gegner', async () => {
      a.gegner = await d.ladeGegner(gegner, `${kopf.art}-${kopf.n}`);
    });
  if (!istVerdeckt(kopf.art)) return;
  // Gültig ist, was auf dem Server liegt: Auch ein anderes Gerät kann aufgestellt haben
  for (const seite of [p.ich, er])
    if (!a.aufbau[seite] && bereit?.[seite] && (seite === p.ich || bereit[p.ich]))
      starte(a, 'verdeckt' + seite, async () => {
        const v = await d.liesVerdeckt(p.pid, seite);
        a.aufbau = seite ? [a.aufbau[0], v] : [v, a.aufbau[1]];
      });
}

// ---- Nachreichen

function reicheAufbauNach(a: Akte, p: Onlinepartie): void {
  const v = offenerAufbau(a.pid)?.v;
  const s = dieSitzung();
  if (!v || !s) return;
  if (p.netz.bereit?.[p.ich] || p.netz.stand || p.netz.ergebnis) return vergissAufbau(a.pid);
  starte(a, 'aufbau', async () => {
    try {
      await s.d.reicheEin(a.pid, p.ich, v);
    } catch (e) {
      // Was die Regeln auch nach mehreren Versuchen nicht annehmen, lässt sich neu zusammenstellen
      if (istAbgelehnt(e)) vergissAufbau(a.pid);
      throw e;
    }
  });
}

// Liefert, ob ein eigener Zug unterwegs ist. Nur ohne p.fehler.
function reicheZugNach(a: Akte, p: Onlinepartie): boolean {
  const z = offenerZug(a.pid);
  const s = dieSitzung();
  if (!z || !s) return false;
  // Angekommen, von einem anderen Gerät überholt, zu spät oder unmöglich
  if (!passtZug(p.netz, p.ich, z) || (p.partie && !p.ausstehend)) {
    vergissZug(a.pid, z);
    return false;
  }
  if (!p.partie) return true; // ohne Stellung ist nicht zu sagen, ob der Zug die Partie beendet
  const e = engine.ende(p.partie.g);
  const ende = e
    ? {
        sieger: e.sieger < 0 ? (-1 as const) : sichtSeite(e.sieger as Seite, p.ich),
        grund: e.grund as Behauptung['grund'],
      }
    : undefined;
  starte(a, 'zug', () => s.d.ziehe(a.pid, z.n, z.zug, ende));
  return true;
}

// ---- Ablauf

function bestaetigeEnde(a: Akte, p: Onlinepartie): void {
  const s = dieSitzung();
  const { behauptung: b, kopf } = p.netz;
  if (!s || !b || !p.partie) return;
  const { sieger, grund } = b;
  // Die Behauptung des Gegners hat bau.ts schon mit der Engine verglichen. Die eigene gilt, wenn man damit verliert oder
  // der Gegner sich nicht meldet.
  if (b.von !== p.ich || sieger === andere(p.ich) || s.d.serverzeit() >= gueltigAb(kopf, b))
    starte(a, 'ende', () => s.d.beende(a.pid, { sieger, grund }));
}

function zieheSelbst(a: Akte, p: Onlinepartie): void {
  const s = dieSitzung();
  if (!s || !p.partie || (p.phase !== 'setzen' && p.phase !== 'spiel')) return;
  const zs = engine.zuege(p.partie.g);
  if (!zs.length) return;
  const setzt = p.phase === 'setzen';
  if (setzt && setztRest(a.pid)) return ziehe(a.pid, zufaellig(zs));
  if (zs[0].from === -2)
    return starte(a, 'aussetzen', async () => {
      await warte(AUSSETZEN);
      const jetzt = onlineLager.lies().laufend[a.pid];
      if (jetzt?.netz.zuege.length === p.netz.zuege.length) ziehe(a.pid, zs[0]);
    });
  if (p.uhrEnde !== null && s.d.serverzeit() >= p.uhrEnde)
    ziehe(
      a.pid,
      zufaellig(zs),
      L(
        `Zeit abgelaufen, der Zufall hat für dich ${setzt ? 'gesetzt' : 'gezogen'}`,
        `Time's up, ${setzt ? 'a random piece was placed' : 'a random move was played'}`,
      ),
    );
}

export function pflege(a: Akte): void {
  const s = dieSitzung();
  if (!s || s.akten.get(a.pid) !== a || !onlineLager.lies().verbunden) return;
  if (a.weg) {
    if (a.abgelegt) return schliesseAkte(a.pid);
    return starte(a, 'ablegen', async () => {
      await s.d.legeAb(a.pid, null);
      a.abgelegt = true;
    });
  }
  const p = onlineLager.lies().laufend[a.pid];
  if (!p) return;
  ladeFehlendes(a, p);
  if (p.phase === 'ende') {
    const z = offenerZug(a.pid);
    if (z) vergissZug(a.pid, z);
    vergissAufbau(a.pid);
    return schliesseAb(a, p);
  }
  if (p.fehler) return;
  reicheAufbauNach(a, p);
  if (reicheZugNach(a, p)) return;
  const { bereit, stand, gast } = p.netz;
  // Erst wenn das Verdeckte des Gegners geprüft ist
  if (gast && !stand && bereit?.[0] && bereit[1] && a.aufbau[andere(p.ich)])
    return starte(a, 'aufdecken', () => s.d.deckeAuf(a.pid));
  if (p.phase === 'behauptet') return bestaetigeEnde(a, p);
  if (p.phase === 'spiel' && setztRest(a.pid)) merkeRest(a.pid, false);
  if (p.dran) zieheSelbst(a, p);
}
