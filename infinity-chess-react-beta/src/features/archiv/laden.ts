// Lädt vergangene Partien seitenweise nach, solange Profil oder Partienliste offen sind, und öffnet sie im Rückblick
import { baueLauf } from '../../lib/lauf.ts';
import { ladeBotpartien } from '../../online/abgleich.ts';
import { Onlinefehler, type Fehlerart } from '../../online/fehler.ts';
import { SEITE } from '../../online/protokoll.ts';
import { geheZu } from '../../router.ts';
import { archiv, spieleNach, type Archivpartie } from '../../stand/archiv.ts';
import { baueLager } from '../../state/lager.ts';
import { anmeldungLager } from '../../state/online.ts';
import { routeLager } from '../../state/route.ts';
import { ladeArchivpartie, ladeVergangene } from '../onlinepartie/ablauf.ts';
import { rueckblick } from '../rueckblick/analyse.ts';
import { ausArchiv, ausVerlauf, type Eintrag } from './eintrag.ts';
import {
  ansicht,
  mitErsterSeite,
  naechste,
  UNGELADEN,
  VOLLSTAENDIG,
  type Ansicht,
  type Filter,
  type Quelle,
  type Quellen,
  type Quellname,
} from './liste.ts';

export const IM_PROFIL = 5; // so viele stehen direkt im Profil
const GEDULD = 10_000; // so lange darf Firebase laden

interface Listenstand {
  readonly uid: string | null; // zu wem das Geladene gehört
  readonly online: Quelle;
  readonly bots: Quelle;
  readonly filter: Filter;
  readonly zahl: number; // so viele zeigt die Partienliste
  readonly oeffnet: string | null; // key
  readonly klemmt: { readonly key: string; readonly art: Fehlerart | 'leer' } | null;
}
export const listenLager = baueLager<Listenstand>(() => ({
  uid: null,
  online: UNGELADEN,
  bots: UNGELADEN,
  filter: 'alle',
  zahl: SEITE,
  oeffnet: null,
  klemmt: null,
}));

// Wessen Partien zu sehen sind. Ohne Benutzernamen gilt noch der Gast-Stand.
export const kontoVon = ({
  uid,
  stand,
}: Pick<ReturnType<typeof anmeldungLager.lies>, 'uid' | 'stand'>): string | null =>
  stand === 'ohnename' ? null : uid;
const konto = () => kontoVon(anmeldungLager.lies());

const GAST: Quellen = { online: VOLLSTAENDIG, bots: VOLLSTAENDIG };
const FREMD: Quellen = { online: UNGELADEN, bots: UNGELADEN };

export const blicke = (
  stand: Listenstand,
  uid: string | null,
  partien: readonly Archivpartie[],
  filter: Filter,
): Ansicht =>
  ansicht(uid === null ? GAST : stand.uid === uid ? stand : FREMD, partien.map(ausArchiv), filter);

// ---- Laden
interface Ladung {
  readonly partien: readonly Eintrag[];
  readonly mehr: boolean;
}
const ohneNetz = (): boolean => globalThis.navigator?.onLine === false;

const HOLE: Readonly<Record<Quellname, (vor?: number) => Promise<Ladung>>> = {
  async online(vor) {
    if (ohneNetz()) throw new Onlinefehler('kein-netz');
    const liste = await ladeVergangene({ hoechstens: SEITE, ...(vor !== undefined && { vor }) });
    return { partien: liste.map(ausVerlauf), mehr: liste.length === SEITE };
  },
  async bots(vor) {
    const s = await ladeBotpartien({ hoechstens: SEITE, ...(vor !== undefined && { vor }) });
    // Was ohne Netz kommt, steht ohnehin im Archiv
    if (!s.vollstaendig) throw new Onlinefehler('kein-netz');
    return { partien: s.partien.map(ausArchiv), mehr: s.mehr };
  },
};

async function hole(k: Quellname, uid: string, erste: boolean): Promise<void> {
  const setze = (neu: (q: Quelle) => Partial<Quelle>) => {
    if (listenLager.lies().uid === uid)
      listenLager.setze((z) => ({ [k]: { ...z[k], laedt: false, ...neu(z[k]) } }));
  };
  const vor = erste ? undefined : listenLager.lies()[k].partien.at(-1)?.am;
  setze(() => ({ laedt: true }));
  try {
    const { partien, mehr } = await HOLE[k](vor);
    setze((q) => ({
      fehler: null,
      geladen: true,
      ...(erste ? mitErsterSeite(q, partien, mehr) : { partien: [...q.partien, ...partien], mehr }),
    }));
  } catch (e) {
    setze(() => ({ fehler: e instanceof Onlinefehler ? e.art : 'unbekannt' }));
  }
}

// Läuft für dieses Konto schon eine, wird auf sie gewartet
const unterwegs = new Map<string, Promise<void>>();
function ladeSeite(k: Quellname, uid: string, erste: boolean): Promise<void> {
  const name = `${k} ${uid}`;
  const schon = unterwegs.get(name);
  if (schon) return schon;
  const neu = hole(k, uid, erste).finally(() => unterwegs.delete(name));
  unterwegs.set(name, neu);
  return neu;
}

let istOffen = false;

// Lädt nach, bis zahl Partien zu sehen sind oder es keine mehr gibt
async function fuelle(filter: Filter, zahl: number): Promise<void> {
  for (;;) {
    const uid = konto();
    const stand = listenLager.lies();
    if (!istOffen || uid === null || stand.uid !== uid) return;
    if (anmeldungLager.lies().stand !== 'angemeldet') return;
    if (blicke(stand, uid, archiv.lies(), filter).partien.length >= zahl) return;
    const offen = naechste(stand, filter);
    if (!offen.length) return;
    await Promise.all(offen.map((k) => ladeSeite(k, uid, !stand[k].geladen)));
  }
}

const meldeFehler = (fehler: Fehlerart): void =>
  listenLager.setze(({ online, bots }) => ({
    online: { ...online, fehler },
    bots: { ...bots, fehler },
  }));

let wecker: ReturnType<typeof setTimeout> | undefined;
const lauf = baueLauf();

// Erste Seite neu, damit auch da ist, was auf einem anderen Gerät gespielt wurde
async function aktualisiere(): Promise<void> {
  clearTimeout(wecker);
  const gilt = lauf.beginne();
  const uid = konto();
  if (uid !== listenLager.lies().uid)
    listenLager.setze({ uid, online: UNGELADEN, bots: UNGELADEN, klemmt: null });
  if (uid === null) return;
  if (anmeldungLager.lies().stand !== 'angemeldet') {
    // Firebase lädt noch. Kommt es nicht an, soll die Seite nicht ewig warten lassen.
    if (ohneNetz()) return meldeFehler('kein-netz');
    wecker = setTimeout(() => {
      if (gilt()) meldeFehler('nicht-verfuegbar');
    }, GEDULD);
    return;
  }
  await Promise.all([ladeSeite('online', uid, true), ladeSeite('bots', uid, true)]);
  if (!gilt()) return;
  if (routeLager.lies().route === 'partien') {
    const { filter, zahl } = listenLager.lies();
    await fuelle(filter, zahl);
  } else await Promise.all([fuelle('online', IM_PROFIL), fuelle('bots', IM_PROFIL)]);
}

export const versucheErneut = (): void => void aktualisiere();

// ---- Solange Profil oder Liste offen sind
let ende: (() => void) | null = null;

function folge(): () => void {
  let alt = anmeldungLager.lies();
  const ab = anmeldungLager.abonniere(() => {
    const neu = anmeldungLager.lies();
    // Neue Werte heißen: Gerade ist eine Online-Partie zu Ende gegangen
    const anders = neu.uid !== alt.uid || neu.stand !== alt.stand || neu.werte !== alt.werte;
    alt = neu;
    if (anders) void aktualisiere();
  });
  addEventListener('online', versucheErneut);
  return () => {
    ab();
    removeEventListener('online', versucheErneut);
  };
}

const istHier = (): boolean => ['profil', 'partien'].includes(routeLager.lies().route);

export function betreteListe(): void {
  if (!istHier()) return; // das Profil ist beim Wischen nur Nachbar
  listenLager.setze({ oeffnet: null, klemmt: null });
  istOffen = true;
  ende ??= folge();
  void aktualisiere();
}

export function verlasseListe(): void {
  oeffnen.brichAb();
  if (istHier()) return;
  istOffen = false;
  lauf.brichAb();
  clearTimeout(wecker);
  ende?.();
  ende = null;
}

// ---- Partienliste
export function zeigePartien(filter: Filter): void {
  listenLager.setze({ filter, zahl: SEITE });
  geheZu('partien');
}

export function waehleFilter(filter: Filter): void {
  listenLager.setze({ filter, zahl: SEITE, klemmt: null });
  void fuelle(filter, SEITE);
}

export function zeigeMehr(): void {
  const { filter, zahl } = listenLager.lies();
  listenLager.setze({ zahl: zahl + SEITE });
  void fuelle(filter, zahl + SEITE);
}

// ---- Rückblick
const oeffnen = baueLauf();

export async function oeffnePartie({ key, partie, pid }: Eintrag): Promise<void> {
  const gilt = oeffnen.beginne();
  listenLager.setze({ oeffnet: null, klemmt: null });
  if (partie) return rueckblick(spieleNach(partie), partie.id);
  if (!pid) return;
  listenLager.setze({ oeffnet: key });
  const klemme = (art: Fehlerart | 'leer') =>
    listenLager.setze({ oeffnet: null, klemmt: { key, art } });
  try {
    if (ohneNetz()) throw new Onlinefehler('kein-netz');
    const p = await ladeArchivpartie(pid);
    if (!gilt()) return;
    if (!p) return klemme('leer');
    listenLager.setze({ oeffnet: null });
    await rueckblick(spieleNach(p), p.id);
  } catch (e) {
    if (gilt()) klemme(e instanceof Onlinefehler ? e.art : 'unbekannt');
  }
}
