// Einladen, Beitreten und Revanche gegen die echten Regeln. Jeder Spieler hat einen eigenen Worker.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { CODE, GUELTIG, LAUFEND_HOECHSTENS } from '../../src/online/protokoll.ts';
import { EMULATOR, EMULATOR_PROJEKT } from '../../src/online/konfig.ts';
import type { LobbyDienst, Wunsch } from '../../src/online/vertrag.ts';
import type { Gegner, Netzpartie } from '../../src/state/online.ts';

class Spieler {
  readonly #worker: Worker;
  readonly #offen = new Map<number, [(x: unknown) => void, (e: Error) => void]>();
  #nr = 0;
  uid = '';
  readonly lobby: LobbyDienst;
  constructor(name: string) {
    this.#worker = new Worker(new URL('./lobbyspieler.ts', import.meta.url), { workerData: name });
    this.#worker.on('message', ({ nr, wert, fehler }) => {
      const [ok, nein] = this.#offen.get(nr)!;
      this.#offen.delete(nr);
      if (fehler) nein(new Error(fehler));
      else ok(wert);
    });
    this.lobby = new Proxy({} as LobbyDienst, {
      get:
        (_, was: string) =>
        (...args: unknown[]) =>
          this.rufe(was, ...args),
    });
  }
  rufe<T>(was: string, ...args: unknown[]): Promise<T> {
    const nr = ++this.#nr;
    return new Promise((ok, nein) => {
      this.#offen.set(nr, [ok as (x: unknown) => void, nein]);
      this.#worker.postMessage({ nr, was, args });
    });
  }
  schliesse = () => this.#worker.terminate();
  async start() {
    this.uid = await this.rufe<string>('start');
  }
}

// An den Regeln vorbei, für Zustände, die sonst Tage dauern
async function admin<T>(p: string, wert?: unknown): Promise<T> {
  const r = await fetch(
    `http://${EMULATOR!.datenbank}/${p}.json?ns=${EMULATOR_PROJEKT}-default-rtdb`,
    {
      method: wert === undefined ? 'GET' : 'PUT',
      headers: { Authorization: 'Bearer owner' },
      ...(wert === undefined ? {} : { body: JSON.stringify(wert) }),
    },
  );
  assert.equal(r.status, 200);
  return (await r.json()) as T;
}

const W: Wunsch = { art: 'klassisch', n: 5, start: 0, zeit: 0, zoom: false };
const anna = new Spieler('Anna');
const mika = new Spieler('Mika');
const lea = new Spieler('Lea');
const alle = [anna, mika, lea];
const scheitert = (p: Promise<unknown>, art: string) => assert.rejects(p, { message: art });
const partie = (pid: string) => admin<Netzpartie>(`partien/${pid}`);
const laufend = (s: Spieler) =>
  admin<Record<string, { seite: number }> | null>(`spieler/${s.uid}/laufend`);

before(async () => {
  await Promise.all(alle.map((s) => s.start()));
});
after(() => Promise.all(alle.map((s) => s.schliesse())));

async function neuePartie(w: Partial<Wunsch> = {}) {
  const e = await anna.lobby.erstelle({ ...W, ...w });
  await mika.lobby.tritBei(e.pid);
  return e.pid;
}
// Beendet, ohne zu spielen: nur das Ergebnis zählt für die Revanche
const beendet = async (w: Partial<Wunsch> = {}) => {
  const pid = await neuePartie(w);
  await admin(`partien/${pid}/ergebnis`, { sieger: 0, grund: 'aufgabe', am: Date.now() });
  return pid;
};

test('Erstellen legt Partie, Code und Eintrag an, in jedem Modus und auf jedem Brett', async () => {
  for (const art of ['klassisch', 'zufall', 'armee', 'blind', 'sonder'] as const)
    for (const n of [5, 6, 7] as const) {
      const w = { ...W, art, n, start: n === 6 ? 1 : 0, zeit: n === 7 ? 30 : 0 } as const;
      const { pid, code } = await anna.lobby.erstelle(w);
      assert.match(code, CODE);
      const { kopf } = await partie(pid);
      assert.partialDeepStrictEqual(kopf, { ...w, von: anna.uid, code });
      assert.equal(!!kopf.b, art === 'zufall');
      assert.equal(!!kopf.felder, art === 'sonder');
      assert.ok(Math.abs(kopf.bis - kopf.erstellt - GUELTIG) < 60_000);
      assert.equal((await admin<{ pid: string }>(`einladungen/${code}`)).pid, pid);
      await mika.lobby.tritBei(pid);
      assert.equal(!!(await partie(pid)).stand, art !== 'armee' && art !== 'blind');
      for (const s of [anna, mika]) await admin(`spieler/${s.uid}/laufend/${pid}`, null);
    }
});

test('Ansehen zeigt Name und Elo dieses Bretts, ohne Anmeldung nur den Namen', async () => {
  const { code, pid } = await anna.lobby.erstelle(W);
  await admin(`wertung/${anna.uid}/klassisch-5`, { elo: 912, best: 912, s: 1, n: 0, r: 0 });
  await admin(`wertung/${anna.uid}/klassisch-6`, { elo: 650, best: 800, s: 0, n: 1, r: 0 });
  const e = await mika.lobby.sieheEin(code);
  assert.equal(e.pid, pid);
  assert.deepEqual(e.von, { uid: anna.uid, name: 'Anna', elo: 912 } satisfies Gegner);
  // Auf einem Brett ohne Partie gilt der Anfangswert
  assert.equal((await mika.rufe<Gegner>('ladeGegner', anna.uid, 'blind-7')).elo, 800);
  await mika.rufe('meldeAb');
  assert.deepEqual((await mika.lobby.sieheEin(code)).von, {
    uid: anna.uid,
    name: 'Anna',
    elo: null,
  });
  await scheitert(mika.lobby.tritBei(pid), 'abgelehnt');
  await mika.rufe('meldeAn');
  assert.equal((await mika.rufe<Gegner>('ladeGegner', 'weg', 'blind-7')).name, null);
  await admin(`wertung/${anna.uid}`, null);
  await anna.lobby.ziehZurueck(pid);
});

test('Beitreten trägt den Gast ein und löscht den Code, noch einmal beitreten schadet nicht', async () => {
  const { pid, code } = await anna.lobby.erstelle(W);
  await mika.lobby.tritBei(pid);
  const p = await partie(pid);
  assert.equal(p.gast, mika.uid);
  assert.equal(p.stand?.dran, 1); // die andere Seite stellt zuerst auf
  assert.equal(await admin(`einladungen/${code}`), null);
  assert.equal((await laufend(mika))?.[pid].seite, 1);
  await mika.lobby.tritBei(pid);
  await scheitert(lea.lobby.sieheEin(code), 'code-unbekannt');
  await scheitert(lea.lobby.tritBei(pid), 'schon-besetzt');
  await scheitert(anna.lobby.ziehZurueck(pid), 'schon-besetzt');
});

test('Eigene, unbekannte, abgelaufene und fremde Versionen', async () => {
  const { pid, code } = await anna.lobby.erstelle(W);
  await scheitert(anna.lobby.tritBei(pid), 'eigene-partie');
  await scheitert(mika.lobby.sieheEin('ZZZZ'), 'code-unbekannt');
  await scheitert(mika.lobby.tritBei('gibtesnicht'), 'code-unbekannt');
  await admin(`partien/${pid}/kopf/v`, 99);
  await scheitert(mika.lobby.sieheEin(code), 'version');
  await admin(`partien/${pid}/kopf/v`, 1);
  const vorbei = Date.now() - 1000;
  await admin(`partien/${pid}/kopf/bis`, vorbei);
  await admin(`einladungen/${code}/bis`, vorbei);
  await scheitert(mika.lobby.sieheEin(code), 'code-abgelaufen');
  await scheitert(mika.lobby.tritBei(pid), 'code-abgelaufen');
  await anna.lobby.ziehZurueck(pid); // geht auch dann noch
  assert.equal(await partie(pid), null);
});

test('Treten zwei gleichzeitig bei, spielt genau einer mit', async () => {
  for (let i = 0; i < 8; i++) {
    const { pid } = await anna.lobby.erstelle(W);
    const r = await Promise.allSettled([mika.lobby.tritBei(pid), lea.lobby.tritBei(pid)]);
    const gewonnen = r.findIndex((x) => x.status === 'fulfilled');
    const verloren = r.find((x) => x.status === 'rejected');
    assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
    assert.equal(verloren?.reason.message, 'schon-besetzt');
    assert.equal((await partie(pid)).gast, [mika, lea][gewonnen].uid);
    assert.equal((await laufend([lea, mika][gewonnen]))?.[pid], undefined);
    for (const s of alle) await admin(`spieler/${s.uid}/laufend/${pid}`, null);
  }
});

test('Zurückziehen räumt alles weg, auch eine schon eingereichte Armee', async () => {
  const { pid, code } = await anna.lobby.erstelle({ ...W, art: 'armee' });
  await admin(`verdeckt/${pid}/0`, { zahl: 3, h: { t1: 3, t2: 0, t3: 0, t4: 0, t5: 0 } });
  await admin(`partien/${pid}/bereit/0`, Date.now());
  await scheitert(mika.lobby.ziehZurueck(pid), 'abgelehnt');
  await anna.lobby.ziehZurueck(pid);
  for (const p of [`partien/${pid}`, `einladungen/${code}`, `verdeckt/${pid}`])
    assert.equal(await admin(p), null, p);
  assert.equal((await laufend(anna))?.[pid], undefined);
  await anna.lobby.ziehZurueck(pid); // noch einmal
});

test('Ein neu vergebener Code bleibt beim Aufräumen der alten Einladung stehen', async () => {
  const { pid, code } = await anna.lobby.erstelle(W);
  const fremd = { pid: 'andere', von: lea.uid, bis: Date.now() + 1e6 };
  await admin(`einladungen/${code}`, fremd);
  await anna.lobby.ziehZurueck(pid);
  assert.deepEqual(await admin(`einladungen/${code}`), fremd);
});

test('Mehr als 20 laufende Partien gehen nicht', async () => {
  const { pid } = await anna.lobby.erstelle(W);
  const alt = await laufend(lea);
  await admin(
    `spieler/${lea.uid}/laufend`,
    Object.fromEntries(
      Array.from({ length: LAUFEND_HOECHSTENS }, (_, i) => ['p' + i, { seite: 0, am: 1 }]),
    ),
  );
  await scheitert(lea.lobby.erstelle(W), 'zu-viele-partien');
  await scheitert(lea.lobby.tritBei(pid), 'zu-viele-partien');
  await admin(`spieler/${lea.uid}/laufend`, alt);
  await anna.lobby.ziehZurueck(pid);
});

test('Revanche: Angebot, Annahme, und zuerst zieht, wer vorher nicht zuerst zog', async () => {
  for (const start of [0, 1] as const) {
    const alt = await beendet({ start, zeit: 20, zoom: true });
    const neu = await mika.lobby.revanche(alt); // vorher Gast, jetzt Seite 0
    const { kopf } = await partie(neu);
    assert.partialDeepStrictEqual(kopf, {
      von: mika.uid,
      fuer: anna.uid,
      vorige: alt,
      zeit: 20,
      zoom: true,
      start: start ? 1 : 0,
    });
    assert.equal(await mika.lobby.revanche(alt), neu); // noch einmal legt nichts Neues an
    assert.equal((await anna.lobby.sieheAn(neu)).von.name, 'Mika');
    await assert.rejects(lea.lobby.tritBei(neu));
    assert.equal(await anna.lobby.revanche(alt), neu); // nimmt das Angebot an
    assert.equal((await partie(neu)).gast, anna.uid);
    assert.equal(await admin(`spieler/${anna.uid}/angebote`), null);
  }
});

test('Wollen beide gleichzeitig Revanche, landen sie in derselben Partie', async () => {
  for (let i = 0; i < 8; i++) {
    const alt = await beendet();
    const [a, b] = await Promise.all([anna.lobby.revanche(alt), mika.lobby.revanche(alt)]);
    assert.equal(a, b);
    const p = await partie(a);
    assert.deepEqual([p.kopf.von, p.gast].sort(), [anna.uid, mika.uid].sort());
    for (const s of [anna, mika]) {
      assert.equal(await admin(`spieler/${s.uid}/angebote`), null);
      const offen = Object.keys((await laufend(s)) ?? {});
      assert.ok(offen.includes(a));
      for (const pid of offen) await admin(`spieler/${s.uid}/laufend/${pid}`, null);
    }
  }
});

test('Abgelehnt oder zurückgezogen ist die Partie weg, und eine neue Revanche geht trotzdem', async () => {
  const alt = await beendet({ art: 'armee' });
  const eins = await anna.lobby.revanche(alt);
  await mika.lobby.lehneRevancheAb(eins);
  assert.equal(await partie(eins), null);
  assert.equal(await admin(`spieler/${mika.uid}/angebote`), null);
  await anna.lobby.ziehZurueck(eins); // räumt nur noch den eigenen Eintrag weg
  const zwei = await mika.lobby.revanche(alt);
  assert.notEqual(zwei, eins);
  await mika.lobby.ziehZurueck(zwei);
  assert.equal(await admin(`spieler/${anna.uid}/angebote`), null);
  const drei = await anna.lobby.revanche(alt);
  await admin(`partien/${drei}/kopf/bis`, Date.now() - 1000);
  const vier = await mika.lobby.revanche(alt); // abgelaufen zählt nicht mehr
  assert.notEqual(vier, drei);
});

test('Ohne Netz scheitert alles nach einer Frist, und später entsteht nichts von selbst', async () => {
  const { pid, code } = await anna.lobby.erstelle(W);
  const vorher = Object.keys((await laufend(mika)) ?? {}).length;
  await mika.rufe('trenne');
  await Promise.all([
    scheitert(mika.lobby.sieheEin(code), 'kein-netz'),
    scheitert(mika.lobby.tritBei(pid), 'kein-netz'),
    scheitert(mika.lobby.erstelle(W), 'kein-netz'),
  ]);
  await mika.rufe('verbinde');
  await mika.lobby.sieheEin(code);
  assert.equal((await partie(pid)).gast, undefined);
  assert.equal(Object.keys((await laufend(mika)) ?? {}).length, vorher);
  await mika.lobby.tritBei(pid);
});
