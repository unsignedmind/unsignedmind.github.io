// Einladungen: erstellen, ansehen, beitreten, zurückziehen, Revanche. Was die Regeln verlangen, steht in ONLINE.md.
import { get, push, serverTimestamp } from 'firebase/database';
import { zufallsstart } from '../../data/zufallsstart.js';
import * as engine from '../../engine/index.js';
import { ANFANGS_ELO } from '../../lib/elo.js';
import { brettSchluessel } from '../../stand/elo.ts';
import type { Gegner, Kopf, Netzpartie } from '../../state/online.ts';
import { Onlinefehler } from '../fehler.ts';
import {
  anfangsstand,
  felderText,
  figurenText,
  GUELTIG,
  istVerdeckt,
  kannProtokoll,
  LAUFEND_HOECHSTENS,
  PROTOKOLL,
  wuerfleCode,
} from '../protokoll.ts';
import { andere } from '../spiegel.ts';
import type { Einladung, LobbyDienst, Wunsch } from '../vertrag.ts';
import { auth, meineUid, mitFrist, pfad, schreibe, serverzeit } from './app.ts';

interface Codeeintrag {
  readonly pid: string;
  readonly von: string;
  readonly bis: number;
}

const VERSUCHE = 5;
// Zahl erst auf dem Server
const JETZT = serverTimestamp() as unknown as number;

async function lies<T>(...teile: readonly (string | number)[]): Promise<T | null> {
  return (await mitFrist(get(pfad(...teile)))).val() as T | null;
}

const istArt = (e: unknown, art: Onlinefehler['art']): boolean =>
  e instanceof Onlinefehler && e.art === art;

// Nach dem Öffnen eines Links weiß Firebase oft noch nicht, wer angemeldet ist
async function ich(): Promise<string> {
  await auth.authStateReady();
  return meineUid();
}

const liesKopf = (pid: string) => lies<Kopf>('partien', pid, 'kopf');

// gast dürfen nur die Spieler lesen
async function binGast(pid: string, uid: string): Promise<boolean> {
  try {
    return (await lies<string>('partien', pid, 'gast')) === uid;
  } catch (e) {
    if (istArt(e, 'abgelehnt')) return false;
    throw e;
  }
}

export async function ladeGegner(uid: string, brett: string): Promise<Gegner> {
  await auth.authStateReady();
  const [name, elo] = await Promise.all([
    lies<string>('profil', uid, 'name'),
    auth.currentUser ? lies<number>('wertung', uid, brett, 'elo') : null,
  ]);
  return { uid, name, elo: auth.currentUser && name !== null ? (elo ?? ANFANGS_ELO) : null };
}

async function pruefeAnzahl(uid: string): Promise<void> {
  const laufend = await lies<Record<string, unknown>>('spieler', uid, 'laufend');
  if (Object.keys(laufend ?? {}).length >= LAUFEND_HOECHSTENS)
    throw new Onlinefehler('zu-viele-partien');
}

// Was Zufall ist, entscheidet sich beim Erstellen
function baueKopf(
  { art, n, start, zeit, zoom }: Wunsch,
  von: string,
  ziel: Pick<Kopf, 'code'> | Pick<Kopf, 'fuer' | 'vorige'>,
): Kopf {
  return {
    v: PROTOKOLL,
    von,
    art,
    n,
    start,
    zeit,
    zoom,
    erstellt: JETZT,
    bis: serverzeit() + GUELTIG,
    ...ziel,
    ...(art === 'zufall' ? { b: figurenText(zufallsstart(n, start).b) } : {}),
    ...(art === 'sonder' ? { felder: felderText(engine.neu({ n, modus: art }).f) } : {}),
  };
}

const eintragen = (pid: string, kopf: Kopf) => ({
  [`partien/${pid}/kopf`]: kopf,
  [`spieler/${kopf.von}/laufend/${pid}`]: { seite: 0, am: JETZT },
});

const neuePid = (): string => push(pfad('partien')).key!;

async function istVergeben(code: string): Promise<boolean> {
  const e = await lies<Codeeintrag>('einladungen', code);
  return !!e && e.bis > serverzeit();
}

async function erstelle(w: Wunsch): Promise<{ pid: string; code: string }> {
  const uid = await ich();
  await pruefeAnzahl(uid);
  const pid = neuePid();
  for (let i = 0; i < VERSUCHE; i++) {
    const code = wuerfleCode();
    if (await istVergeben(code)) continue;
    const kopf = baueKopf(w, uid, { code });
    try {
      await schreibe({
        ...eintragen(pid, kopf),
        [`einladungen/${code}`]: { pid, von: uid, bis: kopf.bis } satisfies Codeeintrag,
      });
      return { pid, code };
    } catch (e) {
      // Gerade eben kann ihn jemand anderes bekommen haben
      if (!istArt(e, 'abgelehnt') || !(await istVergeben(code))) throw e;
    }
  }
  throw new Onlinefehler('unbekannt');
}

async function ziehZurueck(pid: string): Promise<void> {
  const uid = await ich();
  const kopf = await liesKopf(pid);
  const weg: Record<string, null> = { [`spieler/${uid}/laufend/${pid}`]: null };
  if (!kopf) return schreibe(weg); // gibt es schon nicht mehr
  if (kopf.von !== uid) throw new Onlinefehler('abgelehnt');
  weg[`partien/${pid}`] = null;
  if (istVerdeckt(kopf.art)) weg[`verdeckt/${pid}/0`] = null;
  if (kopf.fuer) weg[`spieler/${kopf.fuer}/angebote/${pid}`] = null;
  // Ein abgelaufener Code kann inzwischen zu einer anderen Einladung gehören
  if (kopf.code && (await lies<Codeeintrag>('einladungen', kopf.code))?.pid === pid)
    weg[`einladungen/${kopf.code}`] = null;
  try {
    await schreibe(weg);
  } catch (e) {
    if (istArt(e, 'abgelehnt') && (await lies('partien', pid, 'gast')))
      throw new Onlinefehler('schon-besetzt', e);
    throw e;
  }
}

async function sieheAn(pid: string): Promise<Einladung> {
  const kopf = await liesKopf(pid);
  if (!kopf) throw new Onlinefehler('code-unbekannt');
  if (!kannProtokoll(kopf.v)) throw new Onlinefehler('version');
  if (kopf.bis <= serverzeit()) throw new Onlinefehler('code-abgelaufen');
  return { pid, kopf, von: await ladeGegner(kopf.von, brettSchluessel(kopf)) };
}

async function sieheEin(code: string): Promise<Einladung> {
  const e = await lies<Codeeintrag>('einladungen', code);
  if (!e) throw new Onlinefehler('code-unbekannt');
  if (e.bis <= serverzeit()) throw new Onlinefehler('code-abgelaufen');
  return sieheAn(e.pid);
}

async function tritBei(pid: string): Promise<void> {
  const uid = await ich();
  const kopf = await liesKopf(pid);
  if (!kopf) throw new Onlinefehler('code-unbekannt');
  if (kopf.von === uid) throw new Onlinefehler('eigene-partie');
  if (await binGast(pid, uid)) return; // auf einem zweiten Gerät oder beim Wiederholen
  if (!kannProtokoll(kopf.v)) throw new Onlinefehler('version');
  if (kopf.bis <= serverzeit()) throw new Onlinefehler('code-abgelaufen');
  if (kopf.fuer && kopf.fuer !== uid) throw new Onlinefehler('abgelehnt');
  await pruefeAnzahl(uid);
  try {
    await schreibe({
      [`partien/${pid}/gast`]: uid,
      ...(istVerdeckt(kopf.art) ? {} : { [`partien/${pid}/stand`]: anfangsstand(kopf, JETZT) }),
      [`spieler/${uid}/laufend/${pid}`]: { seite: 1, am: JETZT },
      ...(kopf.code ? { [`einladungen/${kopf.code}`]: null } : {}),
      ...(kopf.fuer ? { [`spieler/${uid}/angebote/${pid}`]: null } : {}),
    });
  } catch (e) {
    if (!istArt(e, 'abgelehnt')) throw e;
    if (await binGast(pid, uid)) return;
    throw new Onlinefehler((await liesKopf(pid)) ? 'schon-besetzt' : 'code-unbekannt', e);
  }
}

// Lässt sich die Partie, auf die revanche zeigt, noch spielen? Abgelehnte sind gelöscht, abgelaufene zählen nicht.
async function nimmAngebot(r: NonNullable<Netzpartie['revanche']>, uid: string): Promise<boolean> {
  if (r.von !== uid) {
    try {
      await tritBei(r.pid);
      return true;
    } catch (e) {
      if (istArt(e, 'code-unbekannt') || istArt(e, 'code-abgelaufen')) return false;
      throw e;
    }
  }
  const kopf = await liesKopf(r.pid);
  return !!kopf && (kopf.bis > serverzeit() || !!(await lies('partien', r.pid, 'gast')));
}

async function revanche(vorige: string): Promise<string> {
  const uid = await ich();
  for (let i = 0; i < VERSUCHE; i++) {
    const alt = await lies<Netzpartie>('partien', vorige);
    if (!alt?.gast) throw new Onlinefehler('code-unbekannt');
    if (alt.revanche && (await nimmAngebot(alt.revanche, uid))) return alt.revanche.pid;
    await pruefeAnzahl(uid);
    const { kopf, gast } = alt;
    const seite = kopf.von === uid ? 0 : 1;
    const fuer = seite ? kopf.von : gast;
    // Seite 0 ist jetzt, wer die Revanche anbietet. Zuerst zieht, wer vorher nicht zuerst zog.
    const start = kopf.start === seite ? andere(0) : 0;
    const pid = neuePid();
    try {
      await schreibe({
        ...eintragen(pid, baueKopf({ ...kopf, start }, uid, { fuer, vorige })),
        [`partien/${vorige}/revanche`]: { pid, von: uid },
        [`spieler/${fuer}/angebote/${pid}`]: { von: uid, am: JETZT },
      });
      return pid;
    } catch (e) {
      // War der Gegner im selben Moment schneller, steht seine jetzt da
      if (!istArt(e, 'abgelehnt')) throw e;
      const jetzt = await lies<string>('partien', vorige, 'revanche', 'pid');
      if (jetzt === (alt.revanche?.pid ?? null)) throw e;
    }
  }
  throw new Onlinefehler('unbekannt');
}

// Löscht die Partie, damit auch der andere es erfährt. Gibt es sie nicht mehr, bleibt nur das eigene Angebot.
async function lehneRevancheAb(pid: string): Promise<void> {
  const uid = await ich();
  const angebot = { [`spieler/${uid}/angebote/${pid}`]: null };
  const kopf = await liesKopf(pid);
  if (kopf?.fuer !== uid || (await binGast(pid, uid))) return schreibe(angebot);
  await schreibe({
    ...angebot,
    [`partien/${pid}`]: null,
    ...(istVerdeckt(kopf.art) ? { [`verdeckt/${pid}/0`]: null } : {}),
  });
}

export const lobbyDienst: LobbyDienst = {
  erstelle,
  ziehZurueck,
  sieheEin,
  sieheAn,
  tritBei,
  revanche,
  lehneRevancheAb,
};
