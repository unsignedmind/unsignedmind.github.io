// Wer angemeldet ist: von der Auskunft durch Firebase bis zu anmeldungLager. Was die Formulare auslösen, steht in aktionen.ts.
import { vergissKonto } from '../../online/abgleich.ts';
import { dienst } from '../../online/dienste.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { alsEloeintrag } from '../../online/protokoll.ts';
import type { Abbestellen, KontoDienst, Nutzer } from '../../online/vertrag.ts';
import { geheZu } from '../../router.ts';
import { geraet } from '../../stand/geraet.ts';
import { anmeldungLager } from '../../state/online.ts';
import { routeLager, type Route } from '../../state/route.ts';

const ANMELDEROUTEN: readonly (Route | '')[] = [
  'anmelden',
  'registrieren',
  'passwort',
  'benutzername',
];
const istAnmelderoute = (r: Route | ''): boolean => ANMELDEROUTEN.includes(r);

// ---- Umweg über die Anmeldung
let herkunft: Route = 'profil'; // dorthin geht es danach, auch über „Zurück“
let danach: (() => void) | null = null;

export const woher = (): Route => herkunft;

function merkeWeg(): void {
  const { route, vorher } = routeLager.lies();
  if (!istAnmelderoute(route)) danach = null;
  else if (vorher && !istAnmelderoute(vorher)) herkunft = vorher;
}

// Führt f aus, sobald jemand mit Benutzernamen angemeldet ist, und öffnet vorher die Anmeldung, wenn es sein muss. f läuft
// dann auf der Route, von der es hierher ging. Wer die Anmeldung abbricht, bei dem geschieht nichts.
export function mitKonto(f: () => void): void {
  if (anmeldungLager.lies().stand === 'angemeldet') return f();
  geheZu('anmelden'); // führt weiter zum Benutzernamen, wenn nur der fehlt
  if (istAnmelderoute(routeLager.lies().route)) danach = f;
}

function geheWeiter(): void {
  if (!istAnmelderoute(routeLager.lies().route)) return;
  const { stand } = anmeldungLager.lies();
  if (stand === 'ohnename') geheZu('benutzername');
  else if (stand === 'angemeldet') {
    const f = danach;
    geheZu(herkunft);
    f?.();
  }
}

// ---- Firebase
let laden: Promise<KontoDienst> | null = null;
let geladen: KontoDienst | null = null;
let endeNutzer: Abbestellen | null = null;

export const geladenerDienst = (): KontoDienst | null => geladen;

// Scheitert es, versucht es der nächste Aufruf neu
export const ladeKonto = (): Promise<KontoDienst> =>
  (laden ??= dienst('konto').then(
    (k) => {
      geladen = k;
      endeNutzer = k.beobachteNutzer((n) => uebernimm(k, n));
      return k;
    },
    (e: unknown) => {
      laden = null;
      throw e;
    },
  ));

const ladeImHintergrund = () => void ladeKonto().catch(() => undefined);

// ---- Sitzung
let abos: Abbestellen[] = [];
let haelt = false; // beim Löschen zählt nicht, was Firebase zwischendurch meldet

function loese(): void {
  for (const ende of abos) ende();
  abos = [];
}

const LEER = {
  uid: null,
  name: null,
  email: null,
  bestaetigt: false,
  anbieter: null,
  werte: {},
  werteDa: false,
  serie: null,
};

// Ein anderer Tab kann schon jemand anderen angemeldet haben, deshalb auch im frischen Stand nachsehen
function vergissAmGeraet(uid: string | null): void {
  if (uid && geraet.lies().uid === uid)
    geraet.aendere((g) => (g.uid === uid ? { ...g, uid: null, name: null } : g));
}

// Erst der Stand, damit alle aufhören, das Konto zu beobachten, dann das Gerät: Damit gilt wieder der Gast-Stand
export function beendeSitzung(): void {
  const { uid } = anmeldungLager.lies();
  loese();
  anmeldungLager.setze({ ...LEER, stand: 'abgemeldet' });
  vergissAmGeraet(uid);
  const { route, tab } = routeLager.lies();
  if (uid && (route === 'konto' || route === 'benutzername')) geheZu(tab);
}

export const nutzerDaten = ({ email, bestaetigt, anbieter }: Nutzer) => ({
  email,
  bestaetigt,
  anbieter,
});

function uebernimm(k: KontoDienst, nutzer: Nutzer | null, nameVomGeraet = true): void {
  if (haelt) return;
  const { uid } = anmeldungLager.lies();
  if (!nutzer || (uid && uid !== nutzer.uid)) beendeSitzung();
  if (!nutzer) return;
  loese();
  // Der Name vom letzten Mal genügt, sonst ginge es ohne Netz nicht weiter
  const g = geraet.lies();
  const name = nameVomGeraet && g.uid === nutzer.uid ? g.name : null;
  anmeldungLager.setze({
    ...nutzerDaten(nutzer),
    uid: nutzer.uid,
    name,
    stand: name ? 'angemeldet' : 'laedt',
  });
  abos = [
    k.beobachteName(nutzer.uid, (x) => uebernimmNamen(nutzer.uid, x)),
    k.beobachteWertung(nutzer.uid, (werte, serie) => {
      if (anmeldungLager.lies().uid !== nutzer.uid) return;
      anmeldungLager.setze({
        werte: Object.fromEntries(Object.entries(werte).map(([b, w]) => [b, alsEloeintrag(w)])),
        werteDa: true,
        serie,
      });
    }),
  ];
  geheWeiter();
}

function uebernimmNamen(uid: string, name: string | null): void {
  if (haelt || anmeldungLager.lies().uid !== uid) return;
  if (name) {
    const g = geraet.lies();
    if (g.uid !== uid || g.name !== name) geraet.aendere((g) => ({ ...g, uid, name }));
    anmeldungLager.setze({ name, stand: 'angemeldet' });
  } else {
    // Noch nie gewählt, oder ein anderes Gerät hat das Konto gerade gelöscht
    anmeldungLager.setze({ name: null, stand: 'ohnename' });
    vergissAmGeraet(uid);
  }
  geheWeiter();
}

// Nach erneuter Anmeldung. Der Stand 'laedt' hält den Abgleich an, sonst legte er gerade Gelöschtes wieder an.
export async function loescheSitzung(k: KontoDienst): Promise<void> {
  const { uid } = anmeldungLager.lies();
  haelt = true;
  loese();
  anmeldungLager.setze({ stand: 'laedt' });
  try {
    await (await dienst('partie')).verlasseAlle();
    await k.loescheKonto();
  } catch (e) {
    // Vielleicht ist das Profil schon weg. Was noch da ist, sagt jetzt der Server und nicht das Gerät.
    haelt = false;
    endeNutzer?.();
    let erste = true;
    endeNutzer = k.beobachteNutzer((n) => {
      uebernimm(k, n, !erste);
      erste = false;
    });
    throw e;
  }
  haelt = false;
  beendeSitzung();
  if (uid) vergissKonto(uid);
}

// Hat jemand inzwischen auf den Link in der Mail geklickt?
export async function pruefeBestaetigung(): Promise<void> {
  const { uid, bestaetigt, anbieter } = anmeldungLager.lies();
  if (!geladen || !uid || bestaetigt || anbieter !== 'passwort') return;
  const n = await geladen.ladeNutzerNeu().catch(() => null);
  if (n && n.uid === anmeldungLager.lies().uid) anmeldungLager.setze(nutzerDaten(n));
}

// Ein anderer Tab hat an- oder abgemeldet, während Firebase hier nicht geladen ist
function folgeAnderemTab(): () => void {
  let zuletzt = geraet.lies().uid;
  return () => {
    const { uid, name } = geraet.lies();
    if (uid === zuletzt) return;
    zuletzt = uid;
    if (geladen) return; // dann meldet es Firebase
    if (anmeldungLager.lies().uid) beendeSitzung();
    if (!uid) return;
    anmeldungLager.setze({ stand: 'laedt', uid, name });
    ladeImHintergrund();
  };
}

// Einmal beim Start. Lädt Firebase nur, wenn auf diesem Gerät jemand angemeldet war.
export function starteAnmeldung(): void {
  if (!istOnlineVerfuegbar()) return;
  merkeWeg();
  routeLager.abonniere(merkeWeg);
  const { uid, name } = geraet.lies();
  if (uid) {
    anmeldungLager.setze({ stand: 'laedt', uid, name });
    ladeImHintergrund();
  } else anmeldungLager.setze({ stand: 'abgemeldet' });
  geraet.abonniere(folgeAnderemTab());

  const erneut = () => {
    if (geraet.lies().uid) ladeImHintergrund();
  };
  addEventListener('online', erneut);
  addEventListener('focus', () => {
    erneut();
    if (routeLager.lies().route === 'konto') void pruefeBestaetigung();
  });
}
