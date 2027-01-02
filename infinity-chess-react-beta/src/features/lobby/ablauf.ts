// Einladen und Beitreten. Wo es danach weitergeht, entscheidet features/onlinepartie/.
import { L } from '../../i18n/sprache.ts';
import { baueLauf } from '../../lib/lauf.ts';
import { dienst } from '../../online/dienste.ts';
import { Onlinefehler, type Fehlerart } from '../../online/fehler.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { liesCode } from '../../online/protokoll.ts';
import type { Einladung, LobbyDienst, Wunsch } from '../../online/vertrag.ts';
import { geheZu } from '../../router.ts';
import { frage } from '../../state/dialog.ts';
import { baueLager } from '../../state/lager.ts';
import { anmeldungLager, onlineLager, type Onlinepartie } from '../../state/online.ts';
import { istTab, routeLager } from '../../state/route.ts';
import { mitKonto } from '../anmeldung/ablauf.ts';
import { oeffneOnlinepartie } from '../onlinepartie/ablauf.ts';

type Arbeit = 'erstellen' | 'beitreten' | 'zurueckziehen' | 'revanche' | 'ablehnen';

interface Lobbystand {
  readonly arbeit: Arbeit | null; // eine nach der anderen, doppelt Tippen schadet nicht
  readonly fehler: Fehlerart | null; // gehört zum offenen Bildschirm
  readonly kopiert: 'link' | 'code' | 'nein' | null; // nein: Der Browser erlaubt es nicht
  // Gerade erstellt, aber noch nicht in onlineLager
  readonly frisch: { readonly pid: string; readonly code: string; readonly w: Wunsch } | null;
  readonly zuletzt: Onlinepartie | null; // die offene Einladung, auch wenn es sie inzwischen nicht mehr gibt
  readonly jetzt: number; // beim Öffnen, für „abgelaufen“
}
export const lobbyLager = baueLager<Lobbystand>(() => ({
  arbeit: null,
  fehler: null,
  kopiert: null,
  frisch: null,
  zuletzt: null,
  jetzt: 0,
}));

interface Beitritt {
  readonly code: string; // geprüft, leer solange keiner da ist
  readonly eingabe: string; // wie getippt
  readonly ausLink: boolean;
  readonly laedt: boolean;
  readonly falsch: boolean; // kann kein Code sein
  readonly fehler: Fehlerart | null;
  readonly einladung: Einladung | null;
}
const LEER: Beitritt = {
  code: '',
  eingabe: '',
  ausLink: false,
  laedt: false,
  falsch: false,
  fehler: null,
  einladung: null,
};
// Bleibt beim Umweg über die Anmeldung stehen
export const beitrittLager = baueLager<Beitritt>(() => LEER);

const artVon = (e: unknown): Fehlerart => (e instanceof Onlinefehler ? e.art : 'unbekannt');

// hier(): Ist noch derselbe Bildschirm offen? Wer inzwischen woanders ist, wird nicht weggeholt.
async function mache(
  arbeit: Arbeit,
  f: (d: LobbyDienst, hier: () => boolean) => Promise<void>,
): Promise<void> {
  if (lobbyLager.lies().arbeit) return;
  const { nr } = routeLager.lies();
  const hier = () => routeLager.lies().nr === nr;
  lobbyLager.setze({ arbeit, fehler: null });
  try {
    await f(await dienst('lobby'), hier);
  } catch (e) {
    if (hier()) lobbyLager.setze({ fehler: artVon(e) });
  } finally {
    lobbyLager.setze({ arbeit: null });
  }
}

export const vergissFehler = (): void => lobbyLager.setze({ fehler: null });

// ---- Einladen

export function erstelleEinladung(w: Wunsch): void {
  mitKonto(
    () =>
      void mache('erstellen', async (d, hier) => {
        const { pid, code } = await d.erstelle(w);
        lobbyLager.setze({ frisch: { pid, code, w } });
        if (hier()) oeffneOnlinepartie(pid, 'einladung');
      }),
  );
}

// ?einladung=T7K4. Ein Parameter statt des Hashs, denn der trägt die Route.
export function einladungslink(code: string): string {
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  url.searchParams.set('einladung', code);
  return url.href;
}

async function kopiere(text: string, was: 'link' | 'code'): Promise<void> {
  lobbyLager.setze({ kopiert: null }); // damit Screenreader es auch beim zweiten Mal melden
  try {
    await navigator.clipboard.writeText(text);
    lobbyLager.setze({ kopiert: was });
  } catch {
    lobbyLager.setze({ kopiert: 'nein' });
  }
}
export const kopiereCode = (code: string): Promise<void> => kopiere(code, 'code');

export const kannTeilen = (): boolean => typeof navigator.share === 'function';

export async function teileLink(code: string): Promise<void> {
  const url = einladungslink(code);
  if (!kannTeilen()) return kopiere(url, 'link');
  try {
    await navigator.share({
      title: 'Infinity Chess',
      text: L(
        `Spiel Infinity Chess gegen mich! Code: ${code}`,
        `Play Infinity Chess against me! Code: ${code}`,
      ),
      url,
    });
  } catch (e) {
    // AbortError: selbst abgebrochen
    if ((e as Partial<Error> | null)?.name !== 'AbortError') await kopiere(url, 'link');
  }
}

const zieheZurueck = (pid: string) =>
  mache('zurueckziehen', async (d, hier) => {
    await d.ziehZurueck(pid);
    if (hier() && routeLager.lies().route === 'einladung') geheZu('menue');
  });

export function fragZurueckziehen(pid: string): void {
  frage({
    titel: L('Einladung zurückziehen?', 'Withdraw the invitation?'),
    text: L('Danach kann niemand mehr beitreten.', 'Nobody will be able to join anymore.'),
    ja: L('Zurückziehen', 'Withdraw'),
    danach: () => void zieheZurueck(pid),
  });
}
// Abgelaufenes ohne Rückfrage
export const entferneAbgelaufene = (pid: string): void => void zieheZurueck(pid);

// Dieselbe Einladung noch einmal, mit neuem Code
export const ladeNeuEin = ({ pid, netz: { kopf } }: Onlinepartie): void =>
  void mache('erstellen', async (d, hier) => {
    await d.ziehZurueck(pid);
    const { art, n, start, zeit, zoom } = kopf;
    const w = { art, n, start, zeit, zoom };
    const neu = await d.erstelle(w);
    lobbyLager.setze({ frisch: { ...neu, w }, zuletzt: null, kopiert: null });
    if (hier()) oeffneOnlinepartie(neu.pid, 'einladung');
  });

// Tritt jemand bei, geht es von der offenen Einladung von selbst in die Partie
let horcht: (() => void) | null = null;
function pruefeEinladung(): void {
  const { offen, laufend } = onlineLager.lies();
  const p = offen ? laufend[offen] : undefined;
  if (!p || routeLager.lies().route !== 'einladung') return;
  if (p.phase !== 'wartet') return oeffneOnlinepartie(p.pid);
  lobbyLager.setze({ zuletzt: p });
}
export function beobachteEinladung(): void {
  const { zuletzt } = lobbyLager.lies();
  lobbyLager.setze({
    fehler: null,
    kopiert: null,
    zuletzt: zuletzt?.pid === onlineLager.lies().offen ? zuletzt : null,
    jetzt: Date.now(),
  });
  horcht ??= onlineLager.abonniere(pruefeEinladung);
  queueMicrotask(pruefeEinladung); // erst, wenn der Wechsel hierher fertig ist
}
export function verlasseEinladung(): void {
  horcht?.();
  horcht = null;
}

// ---- Beitreten

// Auch der ganze Link lässt sich einfügen
const codeAus = (text: string): string | null =>
  liesCode(/[?&]einladung=([^&#\s]*)/i.exec(text)?.[1] ?? text);

// Beim Start, vor der ersten Route. Nimmt den Code aus der Adresse, damit er nach dem Neuladen nicht wieder auftaucht.
export function uebernimmEinladungslink(): boolean {
  const url = new URL(location.href);
  const text = url.searchParams.get('einladung');
  if (text === null) return false;
  url.searchParams.delete('einladung');
  history.replaceState(null, '', url);
  if (!istOnlineVerfuegbar()) {
    frage({
      titel: L('Online geht noch nicht', 'No online games yet'),
      text: L(
        'In dieser Version der App kannst du noch keine Einladung annehmen.',
        'This version of the app cannot accept invitations yet.',
      ),
      ja: 'OK',
      nein: null,
    });
    return false;
  }
  const code = liesCode(text);
  beitrittLager.setze({
    ...LEER,
    code: code ?? '',
    eingabe: code ?? text.slice(0, 12),
    falsch: !code,
    ausLink: true,
  });
  return true;
}

export function oeffneCodeeingabe(): void {
  beitrittLager.setze(LEER);
  geheZu('beitreten');
}

const suche = baueLauf();
// Ohne Code geschieht nichts
export async function sucheEinladung(): Promise<void> {
  lobbyLager.setze({ fehler: null });
  const { code } = beitrittLager.lies();
  if (!code) return;
  const gilt = suche.beginne();
  beitrittLager.setze({ laedt: true, fehler: null, falsch: false, einladung: null });
  try {
    const einladung = await (await dienst('lobby')).sieheEin(code);
    if (gilt()) beitrittLager.setze({ laedt: false, einladung });
  } catch (e) {
    if (gilt()) beitrittLager.setze({ laedt: false, fehler: artVon(e) });
  }
}

export const tippeCode = (text: string): void =>
  beitrittLager.setze({ eingabe: text.toUpperCase(), falsch: false, fehler: null });

export function pruefeCode(): void {
  const { eingabe } = beitrittLager.lies();
  const code = codeAus(eingabe);
  beitrittLager.setze(code ? { code, eingabe: code } : { falsch: true, fehler: null });
  if (code) void sucheEinladung();
}

export function andererCode(): void {
  suche.brichAb();
  lobbyLager.setze({ fehler: null });
  beitrittLager.setze(LEER);
}

// Beim Umweg über die Anmeldung bleibt der Code, im Menü ist er vergessen
export function verlasseBeitritt(): void {
  suche.brichAb();
  if (istTab(routeLager.lies().route)) beitrittLager.setze(LEER);
}

export function spieleMit(): void {
  const { einladung } = beitrittLager.lies();
  if (!einladung) return;
  const { stand } = anmeldungLager.lies();
  // Nach der Anmeldung steht die Einladung wieder da, jetzt mit der Elo des Gegners
  if (stand !== 'angemeldet' && stand !== 'laedt') return mitKonto(() => {});
  mitKonto(
    () =>
      void mache('beitreten', async (d, hier) => {
        await d.tritBei(einladung.pid);
        if (hier()) oeffneOnlinepartie(einladung.pid);
      }),
  );
}

// ---- Revanche

// Bietet sie an oder nimmt die des Gegners an, je nachdem, wer zuerst war
export const revanche = (pid: string): void =>
  void mache('revanche', async (d, hier) => {
    const neu = await d.revanche(pid);
    if (hier()) oeffneOnlinepartie(neu, 'einladung'); // steht der Gegner schon fest, geht es gleich weiter
  });

// Aus dem Startmenü, pid der neuen Partie
export const nimmRevancheAn = (pid: string): void =>
  void mache('beitreten', async (d, hier) => {
    await d.tritBei(pid);
    if (hier()) oeffneOnlinepartie(pid);
  });
export const lehneRevancheAb = (pid: string): void =>
  void mache('ablehnen', (d) => d.lehneRevancheAb(pid));

// Was hinter den Angeboten im Startmenü steckt. null: noch unterwegs
export const angebotLager = baueLager<{ readonly zu: Readonly<Record<string, Einladung | null>> }>(
  () => ({ zu: {} }),
);
const merkeAngebot = (pid: string, e: Einladung | null): void =>
  angebotLager.setze(({ zu }) => ({ zu: { ...zu, [pid]: e } }));
function vergissAngebot(pid: string): void {
  const { [pid]: _, ...zu } = angebotLager.lies().zu;
  angebotLager.setze({ zu });
}

async function ladeAngebot(pid: string): Promise<void> {
  merkeAngebot(pid, null);
  try {
    merkeAngebot(pid, await (await dienst('lobby')).sieheAn(pid));
  } catch (e) {
    const art = artVon(e);
    // Zurückgezogen oder abgelaufen: aufräumen, sonst beim nächsten Öffnen des Menüs noch einmal
    if (art !== 'code-unbekannt' && art !== 'code-abgelaufen') return vergissAngebot(pid);
    await dienst('lobby')
      .then((d) => d.lehneRevancheAb(pid))
      .catch(() => {});
  }
}
function ladeAngebote(): void {
  const { zu } = angebotLager.lies();
  for (const pid of Object.keys(onlineLager.lies().angebote))
    if (!(pid in zu)) void ladeAngebot(pid);
}

let angeboteHorchen: (() => void) | null = null;
export function beobachteAngebote(): void {
  lobbyLager.setze({ fehler: null, jetzt: Date.now() });
  angeboteHorchen ??= onlineLager.abonniere(ladeAngebote);
  ladeAngebote();
}
export function verlasseAngebote(): void {
  angeboteHorchen?.();
  angeboteHorchen = null;
}
