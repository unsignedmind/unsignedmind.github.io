// Spricht mit der Datenbank im Emulator wie ein beliebiges Programm, nicht wie die App: Jeder Schreibvorgang geht einzeln und
// ungeprüft raus. Gerechnet wird mit denselben Funktionen wie in der App.
import assert from 'node:assert/strict';
import { EMULATOR, EMULATOR_PROJEKT } from '../../src/online/konfig.ts';
import {
  anfangsstand,
  ANFANGSWERTUNG,
  eloAenderung,
  GUELTIG,
  serieNach,
  standNach,
  wertungNach,
} from '../../src/online/protokoll.ts';
import type { Endegrund, Kopf, Netzwertung, Siegesserie, Stand } from '../../src/state/online.ts';

export const JETZT = { '.sv': 'timestamp' } as unknown as number;
export const TAG = 24 * 60 * 60 * 1000;
export type Aenderung = Record<string, unknown>;

const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url');
// Der Emulator nimmt Ausweise ohne Unterschrift an
function ausweis(uid: string): string {
  const iat = Math.floor(Date.now() / 1000);
  const inhalt = {
    iss: `https://securetoken.google.com/${EMULATOR_PROJEKT}`,
    aud: EMULATOR_PROJEKT,
    sub: uid,
    user_id: uid,
    auth_time: iat,
    iat,
    exp: iat + 3600,
    firebase: { sign_in_provider: 'password', identities: {} },
  };
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64(inhalt)}.`;
}

// uid null: nicht angemeldet, 'owner': an den Regeln vorbei
async function rufe(uid: string | null, pfad: string, method: string, body?: unknown, mehr = '') {
  assert.ok(EMULATOR, 'über npm run test:emulator starten');
  const url = new URL(`http://${EMULATOR.datenbank}/${encodeURI(pfad)}.json`);
  url.search = `ns=${EMULATOR_PROJEKT}-default-rtdb${mehr}`;
  // Im Kopf Authorization gälte jeder Ausweis als Verwaltung, die an den Regeln vorbei darf
  if (uid && uid !== 'owner') url.searchParams.set('auth', ausweis(uid));
  const antwort = await fetch(url, {
    method,
    headers: uid === 'owner' ? { Authorization: 'Bearer owner' } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await antwort.text();
  // Alles andere wäre ein Fehler im Test, kein Verbot
  assert.ok(
    antwort.ok || (antwort.status === 401 && /permission/i.test(text)),
    `${antwort.status} ${text}`,
  );
  return { ok: antwort.ok, wert: antwort.ok ? JSON.parse(text) : null };
}

export const leere = () => rufe('owner', '', 'PUT', null);
// Legt etwas an den Regeln vorbei an, etwa um Zeit vergehen zu lassen
export const setze = (a: Aenderung) => rufe('owner', '', 'PATCH', a);
export const wert = async (pfad: string) => (await rufe('owner', pfad, 'GET')).wert;

const kurz = (was: string, a: Aenderung) => `${was} ${JSON.stringify(a).slice(0, 500)}`;
export async function darf(uid: string | null, a: Aenderung, was = ''): Promise<void> {
  assert.ok((await rufe(uid, '', 'PATCH', a)).ok, `abgelehnt: ${kurz(was, a)}`);
}
export async function darfNicht(uid: string | null, a: Aenderung, was = ''): Promise<void> {
  assert.ok(!(await rufe(uid, '', 'PATCH', a)).ok, `erlaubt: ${kurz(was, a)}`);
}
export async function liest(uid: string | null, pfad: string, mehr = ''): Promise<unknown> {
  const a = await rufe(uid, pfad, 'GET', undefined, mehr);
  assert.ok(a.ok, `nicht lesbar: ${pfad}`);
  return a.wert;
}
export async function liestNicht(uid: string | null, pfad: string): Promise<void> {
  assert.ok(!(await rufe(uid, pfad, 'GET')).ok, `lesbar: ${pfad}`);
}

// Jede Zeile wird gebraucht: Fehlt eine, scheitert der ganze Vorgang
export async function darfNurGanz(uid: string, a: Aenderung): Promise<void> {
  for (const weg of Object.keys(a)) {
    const { [weg]: _, ...rest } = a;
    await darfNicht(uid, rest, `ohne ${weg}`);
  }
}

// ---- Spieler
export const [ANNA, BERT, CARL] = ['anna-uid', 'bert-uid', 'carl-uid'];
export const namenWahl = (uid: string, name: string): Aenderung => ({
  [`namen/${name.toLowerCase()}`]: uid,
  [`profil/${uid}`]: { name, seit: JETZT },
});
export async function legeSpielerAn(): Promise<void> {
  await leere();
  await darf(ANNA, namenWahl(ANNA, 'Anna'));
  await darf(BERT, namenWahl(BERT, 'Bert'));
  await darf(CARL, namenWahl(CARL, 'Carl'));
}

// ---- Partie. Anna erstellt, Bert tritt bei.
export const PID = '-Partie_000000000000';
export const CODE = 'AB2C';

export const kopf = (mehr: Partial<Kopf> = {}): Kopf => ({
  v: 1,
  von: ANNA,
  art: 'klassisch',
  n: 5,
  start: 0,
  zeit: 0,
  zoom: false,
  erstellt: JETZT,
  bis: Date.now() + GUELTIG,
  ...(mehr.fuer ? {} : { code: CODE }),
  ...mehr,
});

export function erstellen(k: Kopf = kopf(), pid = PID): Aenderung {
  return {
    [`partien/${pid}/kopf`]: k,
    [`spieler/${k.von}/laufend/${pid}`]: { seite: 0, am: JETZT },
    ...(k.code ? { [`einladungen/${k.code}`]: { pid, von: k.von, bis: k.bis } } : {}),
    ...(k.fuer
      ? {
          [`partien/${k.vorige}/revanche`]: { pid, von: k.von },
          [`spieler/${k.fuer}/angebote/${pid}`]: { von: k.von, am: JETZT },
        }
      : {}),
  };
}
const ohneStand = ({ art }: Kopf) => art === 'armee' || art === 'blind';
export const beitreten = (k: Kopf = kopf(), uid = BERT, pid = PID): Aenderung => ({
  [`partien/${pid}/gast`]: uid,
  [`spieler/${uid}/laufend/${pid}`]: { seite: 1, am: JETZT },
  ...(ohneStand(k) ? {} : { [`partien/${pid}/stand`]: anfangsstand(k, JETZT) }),
  ...(k.code ? { [`einladungen/${k.code}`]: null } : {}),
  ...(k.fuer ? { [`spieler/${uid}/angebote/${pid}`]: null } : {}),
});

// Beigetretene Partie. Mit stand liegt sie schon weiter, Zeiten dürfen dann in der Vergangenheit liegen.
export async function beginne(mehr: Partial<Kopf> = {}, stand?: Partial<Stand>): Promise<Kopf> {
  const k = kopf(mehr);
  await darf(ANNA, erstellen(k));
  await darf(BERT, beitreten(k));
  if (stand)
    await setze({
      [`partien/${PID}/stand`]: {
        ...{ n: 20, dran: 0, h0: 0, h1: 0, z0: 10, z1: 10, seit: Date.now() },
        ...stand,
      },
    });
  return k;
}
export const ziehen = (s: Stand, zug: string, start: 0 | 1 = 0): Aenderung => ({
  [`partien/${PID}/zuege/${s.n}`]: zug,
  [`partien/${PID}/stand`]: standNach(s, start, JETZT),
});

// Feld für Feld, so verlangen es die Regeln
function wertungAls(uid: string, brett: string, alt: Netzwertung | null, neu: Netzwertung) {
  const { verlauf, ...felder } = neu;
  const ort = `wertung/${uid}/${brett}`;
  const a: Aenderung = Object.fromEntries(
    Object.entries(felder).map(([f, x]) => [`${ort}/${f}`, x]),
  );
  for (const p of new Set([...Object.keys(alt?.verlauf ?? {}), ...Object.keys(verlauf)]))
    if (alt?.verlauf[p] !== verlauf[p]) a[`${ort}/verlauf/${p}`] = verlauf[p] ?? null;
  return a;
}

// Ergebnis mit der Wertung beider, aus dem Stand in der Datenbank
export async function beenden(
  sieger: -1 | 0 | 1,
  grund: Endegrund,
  brett = 'klassisch-5',
  pid = PID,
): Promise<Aenderung> {
  const lies = (was: string) =>
    Promise.all([ANNA, BERT].map((uid) => wert(`wertung/${uid}/${was}`)));
  const alt: (Netzwertung | null)[] = await lies(brett);
  const serien: (Siegesserie | null)[] = await lies('serie');
  const [w0, w1] = alt.map((w) => w ?? ANFANGSWERTUNG);
  const d = eloAenderung(w0.elo, w1.elo, sieger);
  const a0 = sieger < 0 ? 'r' : sieger ? 'n' : 's';
  const a1 = sieger < 0 ? 'r' : sieger ? 's' : 'n';
  return {
    [`partien/${pid}/ergebnis`]: {
      sieger,
      grund,
      am: JETZT,
      wertung: { v0: w0.elo, v1: w1.elo, d },
    },
    ...wertungAls(ANNA, brett, alt[0], wertungNach(w0, d, a0, pid)),
    ...wertungAls(BERT, brett, alt[1], wertungNach(w1, -d, a1, pid)),
    [`wertung/${ANNA}/serie`]: serieNach(serien[0], a0, pid),
    [`wertung/${BERT}/serie`]: serieNach(serien[1], a1, pid),
  };
}
