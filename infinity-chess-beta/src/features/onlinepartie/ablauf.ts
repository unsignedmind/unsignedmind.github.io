// Online-Partien von der Anmeldung bis zum Ergebnis: beobachten, öffnen, nachschlagen.
// Was von selbst geschieht, steht in pflege.ts, was der Spieler tut, in tippen.ts und beenden.ts.
import { baueLauf } from '../../lib/lauf.ts';
import { dienst } from '../../online/dienste.ts';
import { istVerdeckt } from '../../online/protokoll.ts';
import { geheZu } from '../../router.ts';
import { alsArchivpartie, type Archivpartie } from '../../stand/archiv.ts';
import { brettSchluessel } from '../../stand/elo.ts';
import { geraet } from '../../stand/geraet.ts';
import { wuerfleKonfetti } from '../../state/bewegung.ts';
import {
  anmeldungLager,
  onlineLager,
  type FertigeOnlinepartie,
  type Gegner,
  type Revancheangebot,
  type Verdeckt,
} from '../../state/online.ts';
import { istTab, routeLager } from '../../state/route.ts';
import { spiele } from '../../ui/ton.ts';
import { beginneEinkauf, einkaufLager } from '../einrichten/armee.ts';
import {
  dieSitzung,
  hatGewonnen,
  istOffen,
  istZuSehen,
  neueAkte,
  schliesseAkte,
  setzeSitzung,
  vergissAufbau,
  vergissZug,
  zeichneNeu,
  type Akte,
} from './akten.ts';
import { armeeText } from './aufbau.ts';
import { baue, einstellung, meineSeite } from './bau.ts';
import { pflege } from './pflege.ts';
import { onlinetischLager, zeitLager } from './tisch.ts';

const TAKT = 250; // ms
const KNAPP = 3; // s, ab hier tickt die Uhr
const GETRENNT = 3000; // ms ohne Verbindung, bevor die App es sagt
const HINTERGRUND = 60000; // ms, dann trennt sie die Verbindung
const NEUER_VERSUCH = 10000; // ms, falls Firebase nicht lädt

const lauf = baueLauf();
let abbestellen: (() => void)[] = [];
let listeDa = false;
let getrenntSeit = 0;
let getickt = 0; // Sekunde, zu der es zuletzt getickt hat
const gefuehrt = new Set<string>(); // Partien, deren Einkauf schon einmal offen war

// ---- Beobachten

function pruefe(a: Akte): void {
  zeichneNeu(a);
  pflege(a);
  const p = onlineLager.lies().laufend[a.pid];
  if (!p || !istOffen(a.pid)) return;
  // Jetzt erst geladen, es geht mit dem Einkauf weiter. Wer ihn verlässt, wird nicht wieder hineingeschickt.
  if (p.phase === 'einkauf' && p.dran && istZuSehen(a.pid) && !gefuehrt.has(a.pid)) baueAuf(a.pid);
  // Beim Einkaufen hat der Gegner abgebrochen
  const kauft = routeLager.lies().route === 'armee' && !!einkaufLager.lies().einkauf?.danach;
  if (p.phase === 'ende' && kauft) {
    einkaufLager.setze({ einkauf: null });
    geheZu('onlinepartie');
  }
}

function pruefeGeladen(): void {
  const akten = [...(dieSitzung()?.akten.values() ?? [])];
  if (listeDa && akten.every((a) => a.netz || a.weg)) onlineLager.setze({ geladen: true });
}

function uebernimmLaufende(pids: readonly string[]): void {
  const s = dieSitzung();
  if (!s) return;
  for (const pid of pids) {
    if (s.akten.has(pid)) continue;
    const a = neueAkte(pid);
    s.akten.set(pid, a);
    a.ab = s.d.beobachtePartie(pid, (netz) => {
      if (netz) a.netz = netz;
      a.weg = !netz;
      pruefe(a);
      pruefeGeladen();
    });
  }
  // Beendete bleiben stehen, bis man das Ergebnis gesehen hat
  for (const pid of [...s.akten.keys()])
    if (!pids.includes(pid) && onlineLager.lies().laufend[pid]?.phase !== 'ende')
      schliesseAkte(pid);
  // Aufgehobenes zu Partien, die es nicht mehr gibt
  const { zuege, aufbau } = geraet.lies();
  for (const [pid, z] of Object.entries(zuege))
    if (z.uid === s.uid && !pids.includes(pid)) vergissZug(pid, z);
  for (const [pid, v] of Object.entries(aufbau))
    if (v.uid === s.uid && !pids.includes(pid)) vergissAufbau(pid);
  listeDa = true;
  pruefeGeladen();
}

function ticke(): void {
  const s = dieSitzung();
  if (!s) return;
  const jetzt = s.d.serverzeit();
  const { verbunden, offen, laufend } = onlineLager.lies();
  if (verbunden) getrenntSeit = Date.now();
  zeitLager.setze({ jetzt, getrennt: Date.now() - getrenntSeit > GETRENNT });
  for (const a of [...s.akten.values()]) pflege(a);
  const p = offen ? laufend[offen] : undefined;
  if (!p?.dran || p.uhrEnde === null || !istZuSehen(p.pid)) return;
  const sek = Math.ceil((p.uhrEnde - jetzt) / 1000);
  if (sek > 0 && sek <= KNAPP && sek !== getickt) spiele('tick');
  getickt = sek;
}

// ---- Verbindung

function setzeVerbunden(verbunden: boolean): void {
  onlineLager.setze({ verbunden });
  if (!verbunden) return;
  getrenntSeit = Date.now();
  zeitLager.setze({ getrennt: false });
  for (const a of [...(dieSitzung()?.akten.values() ?? [])]) {
    a.pause.clear();
    pruefe(a);
  }
}

// Der Tarif erlaubt nur 100 Verbindungen zugleich
function folgeSichtbarkeit(): () => void {
  let wecker: ReturnType<typeof setTimeout> | undefined;
  const pruefeSicht = () => {
    clearTimeout(wecker);
    if (document.hidden)
      wecker = setTimeout(() => dieSitzung()?.d.setzeVerbindung(false), HINTERGRUND);
    else {
      getrenntSeit = Date.now();
      dieSitzung()?.d.setzeVerbindung(true);
    }
  };
  document.addEventListener('visibilitychange', pruefeSicht);
  return () => {
    clearTimeout(wecker);
    document.removeEventListener('visibilitychange', pruefeSicht);
  };
}

// Wartet nicht auf den nächsten Versuch, den Firebase immer weiter hinausschiebt
export function verbindeNeu(): void {
  const d = dieSitzung()?.d;
  d?.setzeVerbindung(false);
  d?.setzeVerbindung(true);
}

// ---- Anmeldung

// Ein anderer Tab hat gezogen oder aufgestellt
function beiGeraet(): void {
  for (const a of dieSitzung()?.akten.values() ?? []) zeichneNeu(a);
}

async function beginne(uid: string): Promise<void> {
  const gilt = lauf.beginne();
  try {
    const d = await dienst('partie');
    if (!gilt()) return;
    setzeSitzung({ uid, d, akten: new Map() });
    getrenntSeit = Date.now();
    const takt = setInterval(ticke, TAKT);
    abbestellen = [() => clearInterval(takt), folgeSichtbarkeit(), geraet.abonniere(beiGeraet)];
    d.setzeVerbindung(true);
    abbestellen.push(
      d.beobachteVerbindung(setzeVerbunden),
      d.beobachteLaufende(uid, uebernimmLaufende),
      d.beobachteAngebote(uid, (liste) =>
        onlineLager.setze({
          angebote: Object.fromEntries(liste.map((a): [string, Revancheangebot] => [a.pid, a])),
        }),
      ),
    );
  } catch {
    setTimeout(() => {
      if (gilt()) void beginne(uid);
    }, NEUER_VERSUCH);
  }
}

function hoereAuf(): void {
  lauf.brichAb();
  for (const f of abbestellen) f();
  abbestellen = [];
  for (const a of dieSitzung()?.akten.values() ?? []) a.ab();
  setzeSitzung(null);
  listeDa = false;
  gefuehrt.clear();
  onlineLager.zuruecksetzen();
  onlinetischLager.zuruecksetzen();
  if (routeLager.lies().route === 'onlinepartie') geheZu('menue');
}

// Einmal beim Start. Folgt danach anmeldungLager von selbst.
export function starteOnlinepartien(): void {
  let spielt: string | null = null;
  const folge = () => {
    const { stand, uid } = anmeldungLager.lies();
    if (stand === 'laedt' && uid === spielt) return; // nur die Anmeldung erneuert sich
    const neu = stand === 'angemeldet' ? uid : null;
    if (neu === spielt) return;
    if (spielt) hoereAuf();
    spielt = neu;
    if (neu) void beginne(neu);
  };
  anmeldungLager.abonniere(folge);
  folge();
}

// ---- Öffnen

// Ein Ergebnis, das man gesehen hat, verschwindet mit dem Weg ins Menü
export function verlasseOnlinepartie(): void {
  const { offen, laufend } = onlineLager.lies();
  if (!offen || !istTab(routeLager.lies().route)) return;
  gefuehrt.delete(offen);
  if (laufend[offen]?.phase !== 'ende' || !dieSitzung()?.akten.get(offen)?.abgelegt) return;
  onlineLager.setze({ offen: null });
  schliesseAkte(offen);
}

// Öffnet eine Partie dort, wo sie steht: Einladung, Einkauf, Spielfeld oder Ergebnis. Nach dem Erstellen ist sie noch nicht
// im Lager, dann sagt ziel, wohin.
export function oeffneOnlinepartie(pid: string, ziel?: 'einladung'): void {
  const p = onlineLager.lies().laufend[pid];
  onlineLager.setze({ offen: pid });
  onlinetischLager.setze({
    auswahl: null,
    hand: 4,
    bewegung: null,
    endeZu: false,
    konfetti: p && hatGewonnen(p) ? wuerfleKonfetti() : [],
  });
  if (p ? p.phase === 'wartet' : ziel === 'einladung') return geheZu('einladung');
  if (p?.phase === 'einkauf' && p.dran) return baueAuf(pid);
  geheZu('onlinepartie');
}

// Armee einkaufen oder verdeckt aufstellen, auch schon bevor jemand beigetreten ist
export function baueAuf(pid: string): void {
  const p = onlineLager.lies().laufend[pid];
  if (!p || p.fehler || p.netz.stand || p.netz.bereit?.[p.ich] || p.ausstehend) return;
  const { kopf } = p.netz;
  onlineLager.setze({ offen: pid });
  gefuehrt.add(pid);
  if (kopf.art === 'blind') return geheZu('onlinepartie');
  if (kopf.art !== 'armee') return;
  beginneEinkauf(einstellung(kopf, p.ich, pid, p.gegner), 0, [], (h) =>
    reicheEin(pid, armeeText(h)),
  );
}

// Hebt den Aufbau auf, bevor er auf die Reise geht
export function reicheEin(pid: string, v: Verdeckt): void {
  const s = dieSitzung();
  const a = s?.akten.get(pid);
  if (!s || !a) return geheZu('menue');
  geraet.aendere((alt) => ({ ...alt, aufbau: { ...alt.aufbau, [pid]: { uid: s.uid, v } } }));
  a.entwurf = null;
  pruefe(a);
  geheZu(onlineLager.lies().laufend[pid]?.phase === 'wartet' ? 'einladung' : 'onlinepartie');
}

// ---- Vergangene Partien

export type Vergangene = FertigeOnlinepartie & {
  readonly pid: string;
  readonly gegnerName: string | null; // null: Konto gelöscht
};

const bekannte = new Map<string, Promise<Gegner>>();
function gegnerVon(uid: string, brett: string): Promise<Gegner> {
  const schluessel = `${uid} ${brett}`;
  const schon = bekannte.get(schluessel);
  if (schon) return schon;
  const neu = dienst('partie').then((d) => d.ladeGegner(uid, brett));
  bekannte.set(schluessel, neu);
  neu.catch(() => bekannte.delete(schluessel));
  return neu;
}

// Für Liste, Elo-Kurve und Bilanz, neueste zuerst
export async function ladeVergangene(o: {
  vor?: number;
  gegner?: string;
  hoechstens: number;
}): Promise<readonly Vergangene[]> {
  const liste = await (await dienst('partie')).ladeFertige(o);
  return Promise.all(
    liste.map(async (f) => ({
      ...f,
      // Scheitert nur der Name, kommt die Partie trotzdem
      gegnerName: await gegnerVon(f.gegner, brettSchluessel(f)).then(
        (g) => g.name,
        () => null,
      ),
    })),
  );
}

// Für den Rückblick, schon gespiegelt. Die Kennung ist der Zeitpunkt des Endes. null, wenn es nichts zu sehen gibt.
export async function ladeArchivpartie(pid: string): Promise<Archivpartie | null> {
  const { uid } = anmeldungLager.lies();
  const d = await dienst('partie');
  const netz = await d.ladePartie(pid);
  const { kopf, gast, stand, ergebnis } = netz;
  if (!uid || !gast || !stand || !ergebnis) return null;
  const gegner = await gegnerVon(meineSeite(netz, uid) ? kopf.von : gast, brettSchluessel(kopf));
  const { partie } = baue({
    pid,
    uid,
    netz,
    gegner,
    aufbau: istVerdeckt(kopf.art)
      ? await Promise.all([d.liesVerdeckt(pid, 0), d.liesVerdeckt(pid, 1)])
      : [null, null],
    entwurf: null,
    eingereicht: false,
    zug: null,
    jetzt: 0,
  });
  return partie && alsArchivpartie(partie, ergebnis.am);
}
