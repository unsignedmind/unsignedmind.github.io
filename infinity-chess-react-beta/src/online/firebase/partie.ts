// Laufende und beendete Online-Partien in der Datenbank. Kennt die Spielregeln nicht, die prüft features/onlinepartie/.
// Alles in Sicht der Datenbank: Seite 0 hat die Partie erstellt.
import {
  endBefore,
  equalTo,
  get,
  goOffline,
  goOnline,
  limitToLast,
  onValue,
  orderByChild,
  query,
  ref,
  serverTimestamp,
  update,
  type Query,
} from 'firebase/database';
import type {
  Ergebnis,
  FertigeOnlinepartie,
  Kopf,
  Netzpartie,
  Netzwertung,
  Revancheangebot,
  Siegesserie,
  Stand,
  Verdeckt,
} from '../../state/online.ts';
import type { Seite } from '../../state/typen.ts';
import { Onlinefehler } from '../fehler.ts';
import {
  anfangsstand,
  ANFANGSWERTUNG,
  eloAenderung,
  serieNach,
  standNach,
  wertungNach,
  zaehlt,
} from '../protokoll.ts';
import type { Abbestellen, Abschluss, PartieDienst } from '../vertrag.ts';
import { db, meineUid, mitFrist, pfad, serverzeit, uebersetze } from './app.ts';
import { ladeGegner, lobbyDienst } from './lobby.ts';

const VERSUCHE = 5;
const warte = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ---- Lesen

// Stand auf dem Server. Wird der Pfad gerade beobachtet, kommt er ohne eigene, noch unbestätigte Änderungen aus dem Speicher.
async function hole<T>(q: Query): Promise<T | null> {
  try {
    return (await mitFrist(get(q))).val() as T | null;
  } catch (e) {
    throw uebersetze(e);
  }
}

// zuege kommt als Liste oder als Objekt an
function liesPartie(x: unknown): Netzpartie | null {
  const p = x as (Omit<Netzpartie, 'zuege'> & { zuege?: Record<string, string> }) | null;
  if (!p?.kopf) return null;
  const zuege: string[] = [];
  while (typeof p.zuege?.[zuege.length] === 'string') zuege.push(p.zuege[zuege.length]);
  return { ...p, zuege };
}

const holePartie = async (pid: string): Promise<Netzpartie> => {
  const p = liesPartie(await hole(pfad('partien', pid)));
  if (!p) throw new Onlinefehler('abgelehnt');
  return p;
};

function beobachte(q: Query, f: (wert: unknown) => void): Abbestellen {
  return onValue(
    q,
    (s) => f(s.val()),
    () => {}, // abgemeldet, dann hört auch die App auf zuzuhören
  );
}

// ---- Schreiben

// Firebase zeigt eigene Änderungen sofort, auch wenn der Server sie später ablehnt. Wer eine Partie beobachtet, soll nur
// Bestätigtes sehen: Solange etwas an ihr unterwegs ist, warten die Meldungen.
const unterwegs = new Map<string, number>();
const danach = new Map<string, Set<() => void>>();

// Ohne Netz wartet das hier, bis die Verbindung wieder steht
async function schreibe(pid: string, werte: Record<string, unknown>): Promise<void> {
  unterwegs.set(pid, (unterwegs.get(pid) ?? 0) + 1);
  try {
    await update(ref(db), werte);
  } catch (e) {
    throw uebersetze(e);
  } finally {
    const rest = (unterwegs.get(pid) ?? 1) - 1;
    if (rest) unterwegs.set(pid, rest);
    else {
      unterwegs.delete(pid);
      for (const f of [...(danach.get(pid) ?? [])]) f();
    }
  }
}

type Plan = Record<string, unknown> | null;

// Schreibt, was plane aus dem frischen Stand macht, null für „nichts mehr zu tun“. Lehnen die Regeln ab, war der Stand
// veraltet oder der Vorgang schon angekommen: neu lesen und noch einmal entscheiden.
async function versuche(pid: string, plane: (p: Netzpartie) => Promise<Plan> | Plan) {
  for (let i = 1; ; i++) {
    const werte = await plane(await holePartie(pid));
    if (!werte) return;
    try {
      return await schreibe(pid, werte);
    } catch (e) {
      if (!(e instanceof Onlinefehler) || e.art !== 'abgelehnt' || i >= VERSUCHE) throw e;
      await warte(100 * 2 ** i);
    }
  }
}

const meineSeite = ({ kopf }: Netzpartie): Seite => (kopf.von === meineUid() ? 0 : 1);
const jetzt = () => serverTimestamp() as unknown as number;
const brettVon = ({ art, n }: Kopf) => `${art}-${n}`;

// ---- Ende

const ausgangVon = (sieger: Ergebnis['sieger'], seite: Seite) =>
  sieger < 0 ? 'r' : sieger === seite ? 's' : 'n';

// Feld für Feld, so verlangen es die Regeln. Was im Verlauf nicht mehr vorkommt, wird gelöscht.
function felder(wo: string, alt: Netzwertung | null, neu: Netzwertung): Record<string, unknown> {
  const { verlauf, ...rest } = neu;
  const vorher = alt?.verlauf ?? {};
  return Object.fromEntries([
    ...Object.entries(rest).map(([k, x]) => [`${wo}/${k}`, x]),
    ...Object.entries(verlauf)
      .filter(([k]) => !(k in vorher))
      .map(([k, x]) => [`${wo}/verlauf/${k}`, x]),
    ...Object.keys(vorher)
      .filter((k) => !(k in verlauf))
      .map((k) => [`${wo}/verlauf/${k}`, null]),
  ]);
}

// Wertung beider Spieler, null wenn es eines der Konten nicht mehr gibt
async function werte(pid: string, p: Netzpartie, sieger: Ergebnis['sieger']) {
  if (!p.gast) return null;
  const uids = [p.kopf.von, p.gast] as const;
  const brett = brettVon(p.kopf);
  const [namen, wertungen, serien] = await Promise.all([
    Promise.all(uids.map((u) => hole<string>(pfad('profil', u, 'name')))),
    Promise.all(uids.map((u) => hole<Netzwertung>(pfad('wertung', u, brett)))),
    Promise.all(uids.map((u) => hole<Siegesserie>(pfad('wertung', u, 'serie')))),
  ]);
  if (namen.some((name) => !name)) return null;
  const [w0, w1] = wertungen.map((w) => w ?? ANFANGSWERTUNG);
  const d = eloAenderung(w0.elo, w1.elo, sieger);
  const neu: Record<string, unknown> = {};
  for (const seite of [0, 1] as const) {
    const ausgang = ausgangVon(sieger, seite);
    const wer = `wertung/${uids[seite]}`;
    const nach = wertungNach(seite ? w1 : w0, seite ? -d : d, ausgang, pid);
    Object.assign(neu, felder(`${wer}/${brett}`, wertungen[seite], nach));
    neu[`${wer}/serie`] = serieNach(serien[seite], ausgang, pid);
  }
  return { wertung: { v0: w0.elo, v1: w1.elo, d }, neu };
}

const beende = (pid: string, { sieger, grund }: Abschluss): Promise<void> =>
  versuche(pid, async (p) => {
    if (p.ergebnis) return null;
    const ohne = grund === 'abbruch' || grund === 'strittig';
    const gewertet = ohne ? null : await werte(pid, p, sieger);
    return {
      [`partien/${pid}/ergebnis`]: {
        sieger,
        grund,
        am: jetzt(),
        ...(gewertet && { wertung: gewertet.wertung }),
      },
      ...gewertet?.neu,
    };
  });

async function legeAb(pid: string, f: FertigeOnlinepartie | null): Promise<void> {
  const uid = meineUid();
  const weg = { [`spieler/${uid}/laufend/${pid}`]: null };
  // Ein anderes Gerät kann es schon eingetragen haben
  const schon = f && (await hole(pfad('spieler', uid, 'fertig', pid)));
  await schreibe(pid, f && !schon ? { ...weg, [`spieler/${uid}/fertig/${pid}`]: f } : weg);
}

// Vor dem Löschen des Kontos. Sobald beide gezogen haben, verliert, wer hier geht.
async function verlasse(pid: string): Promise<void> {
  const p = liesPartie(await hole(pfad('partien', pid)).catch(() => null));
  if (!p || p.ergebnis) return legeAb(pid, null);
  if (!p.gast) return lobbyDienst.ziehZurueck(pid);
  const gegner: Seite = meineSeite(p) ? 0 : 1;
  const b = p.behauptung;
  if (b?.von === gegner) await beende(pid, { sieger: b.sieger, grund: b.grund });
  // Hat man selbst das Ende behauptet, bestätigt es der Gegner
  else if (!b)
    await beende(
      pid,
      zaehlt(p.stand) ? { sieger: gegner, grund: 'aufgabe' } : { sieger: -1, grund: 'abbruch' },
    );
  await legeAb(pid, null);
}

const WIEDERHOLT = [500, 1500, 4000]; // ms, so oft fragt beobachtePartie nach einer Absage noch einmal

export const partieDienst: PartieDienst = {
  beobachteVerbindung: (f) => beobachte(pfad('.info/connected'), (x) => f(x === true)),
  setzeVerbindung: (an) => (an ? goOnline(db) : goOffline(db)),
  serverzeit,

  beobachteLaufende: (uid, f) =>
    beobachte(pfad('spieler', uid, 'laufend'), (x) => f(Object.keys(x ?? {}))),

  beobachteAngebote: (uid, f) =>
    beobachte(pfad('spieler', uid, 'angebote'), (x) => {
      const alle = (x ?? {}) as Record<string, Omit<Revancheangebot, 'pid'>>;
      f(Object.entries(alle).map(([pid, { von, am }]) => ({ pid, von, am })));
    }),

  // Meldet nur, was der Server bestätigt hat, und null, wenn es die Partie nicht (mehr) gibt. Die Regeln lehnen dann das
  // Lesen ab. Das tun sie auch in den ersten Augenblicken nach dem Beitritt, deshalb fragt es einige Male nach.
  beobachtePartie(pid, f) {
    let ab: Abbestellen = () => {};
    let wecker: ReturnType<typeof setTimeout> | undefined;
    let absagen = 0;
    let neu: { wert: unknown } | null = null;
    const melde = () => {
      if (!neu || unterwegs.has(pid)) return;
      const { wert } = neu;
      neu = null;
      f(liesPartie(wert));
    };
    const hoere = () => {
      ab = onValue(
        pfad('partien', pid),
        (s) => {
          absagen = 0;
          neu = { wert: s.val() };
          melde();
        },
        () => {
          const pause = WIEDERHOLT[absagen++];
          if (pause) wecker = setTimeout(hoere, pause);
          else f(null);
        },
      );
    };
    const meine = danach.get(pid) ?? new Set();
    danach.set(pid, meine.add(melde));
    hoere();
    return () => {
      clearTimeout(wecker);
      meine.delete(melde);
      if (!meine.size && danach.get(pid) === meine) danach.delete(pid);
      ab();
    };
  },

  ladeGegner,

  reicheEin: (pid, seite, v) =>
    versuche(pid, (p) =>
      p.bereit?.[seite] // schon angekommen oder von einem anderen Gerät
        ? null
        : { [`verdeckt/${pid}/${seite}`]: v, [`partien/${pid}/bereit/${seite}`]: jetzt() },
    ),

  async liesVerdeckt(pid, seite) {
    const v = await hole<Verdeckt>(pfad('verdeckt', pid, seite));
    if (!v) throw new Onlinefehler('abgelehnt');
    return v;
  },

  deckeAuf: (pid) =>
    versuche(pid, async (p) => {
      if (p.stand || p.ergebnis) return null;
      const [a, b] = await Promise.all(
        [0, 1].map((seite) => hole<Verdeckt>(pfad('verdeckt', pid, seite))),
      );
      if (!a || !b) throw new Onlinefehler('abgelehnt');
      return { [`partien/${pid}/stand`]: anfangsstand(p.kopf, jetzt(), [a.zahl, b.zahl]) };
    }),

  ziehe: (pid, n, zug, ende) =>
    versuche(pid, (p) => {
      if (p.zuege[n] === zug) return null; // war schon angekommen
      const ich = meineSeite(p);
      const s: Stand | undefined = p.stand;
      if (!s || s.n !== n || s.dran !== ich || p.zuege[n] || p.behauptung || p.ergebnis)
        throw new Onlinefehler('abgelehnt');
      return {
        [`partien/${pid}/zuege/${n}`]: zug,
        [`partien/${pid}/stand`]: standNach(s, p.kopf.start, jetzt()),
        ...(ende && {
          [`partien/${pid}/behauptung`]: { ...ende, von: ich, n: n + 1, am: jetzt() },
        }),
      };
    }),

  bieteRemis: (pid) =>
    versuche(pid, (p) => {
      const von = meineSeite(p);
      if (!p.stand || p.ergebnis) throw new Onlinefehler('abgelehnt');
      if (p.remis?.von === von && p.remis.bei === p.stand.n) return null;
      return { [`partien/${pid}/remis`]: { von, bei: p.stand.n } };
    }),

  lehneRemisAb: (pid) =>
    versuche(pid, (p) =>
      p.remis && !p.remis.nein && p.remis.von !== meineSeite(p)
        ? { [`partien/${pid}/remis/nein`]: true }
        : null,
    ),

  beende,
  legeAb,

  async ladeFertige({ vor, gegner, hoechstens }) {
    const ort = pfad('spieler', meineUid(), 'fertig');
    const q = gegner
      ? query(ort, orderByChild('gegner'), equalTo(gegner))
      : query(
          ort,
          orderByChild('am'),
          ...(vor === undefined ? [] : [endBefore(vor)]),
          limitToLast(hoechstens),
        );
    const alle = (await hole<Record<string, FertigeOnlinepartie>>(q)) ?? {};
    return Object.entries(alle)
      .map(([pid, f]) => ({ ...f, pid }))
      .filter((f) => vor === undefined || f.am < vor)
      .sort((a, b) => b.am - a.am)
      .slice(0, hoechstens);
  },

  ladePartie: holePartie,

  async verlasseAlle() {
    const alle = await hole<Record<string, unknown>>(pfad('spieler', meineUid(), 'laufend'));
    for (const pid of Object.keys(alle ?? {})) await verlasse(pid);
  },
};
