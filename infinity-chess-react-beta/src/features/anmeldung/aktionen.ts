// Was die Formulare der Anmeldung und der Kontoseite auslösen
import { L } from '../../i18n/sprache.ts';
import { reicheNach } from '../../online/abgleich.ts';
import { Onlinefehler, type Fehlerart } from '../../online/fehler.ts';
import { NAME_MUSTER } from '../../online/protokoll.ts';
import type { KontoDienst } from '../../online/vertrag.ts';
import { frage, oeffne, schliesse } from '../../state/dialog.ts';
import { baueLager } from '../../state/lager.ts';
import { anmeldungLager } from '../../state/online.ts';
import {
  beendeSitzung,
  geladenerDienst,
  ladeKonto,
  loescheSitzung,
  nutzerDaten,
} from './ablauf.ts';

export type Aktion =
  | 'anmelden'
  | 'google'
  | 'registrieren'
  | 'vergessen'
  | 'name'
  | 'bestaetigung'
  | 'passwort'
  | 'abmelden'
  | 'loeschen';

export const PASSWORT_MINDESTENS = 8;

interface Formular {
  readonly laeuft: Aktion | null;
  readonly fehler: { readonly bei: Aktion; readonly art: Fehlerart } | null;
  readonly fertig: Aktion | null; // für Meldungen wie „Mail ist unterwegs“
  readonly email: string; // wandert von einem Formular ins nächste
}
export const formularLager = baueLager<Formular>(() => ({
  laeuft: null,
  fehler: null,
  fertig: null,
  email: '',
}));

let nr = 0; // ein älterer Lauf darf nichts mehr melden

export function leereFormular(): void {
  nr++;
  formularLager.setze({ laeuft: null, fehler: null, fertig: null });
}

const zeige = (bei: Aktion, art: Fehlerart) =>
  formularLager.setze({ fehler: { bei, art }, fertig: null, laeuft: null });

// Liefert, ob es geklappt hat. Das Google-Fenster blockiert nichts: Dass es zu ist, erfährt die App erst nach Sekunden.
async function fuehreAus(bei: Aktion, f: (k: KontoDienst) => Promise<void>): Promise<boolean> {
  const { laeuft } = formularLager.lies();
  if (laeuft && laeuft !== 'google') return false;
  const meine = ++nr;
  formularLager.setze({ laeuft: bei, fehler: null, fertig: null });
  try {
    // Ohne Umweg über await, damit der Browser das Google-Fenster noch dem Klick zurechnet
    const k = geladenerDienst();
    await (k ? f(k) : ladeKonto().then(f));
    if (meine === nr) formularLager.setze({ laeuft: null, fertig: bei });
    return true;
  } catch (e) {
    if (meine === nr) zeige(bei, e instanceof Onlinefehler ? e.art : 'unbekannt');
    return false;
  }
}

// ---- Anmelden. Wie es danach weitergeht, entscheidet ablauf.ts, sobald Firebase die Anmeldung meldet.
export function uebernimmEmail(text: string): string {
  const email = text.trim();
  formularLager.setze({ email });
  return email;
}

export function meldeAn(email: string, passwort: string): Promise<boolean> {
  const e = uebernimmEmail(email);
  return fuehreAus('anmelden', (k) => k.meldeAn(e, passwort));
}
export const meldeMitGoogleAn = () => fuehreAus('google', (k) => k.meldeMitGoogleAn());

export async function registriere(email: string, passwort: string): Promise<void> {
  const e = uebernimmEmail(email);
  if (passwort.length < PASSWORT_MINDESTENS) return zeige('registrieren', 'passwort-schwach');
  await fuehreAus('registrieren', (k) => k.registriere(e, passwort));
}

export function schickePasswortMail(email: string): Promise<boolean> {
  const e = uebernimmEmail(email);
  return fuehreAus('vergessen', (k) => k.schickePasswortMail(e));
}

export async function waehleName(text: string): Promise<void> {
  const name = text.trim().normalize('NFC'); // ä aus zwei Zeichen wird eines
  if (!NAME_MUSTER.test(name)) return zeige('name', 'name-ungueltig');
  await fuehreAus('name', (k) => k.waehleName(name));
}

// ---- Kontoseite
export const schickeBestaetigung = () =>
  fuehreAus('bestaetigung', async (k) => {
    const n = await k.ladeNutzerNeu(); // vielleicht ist es schon erledigt
    if (n) anmeldungLager.setze(nutzerDaten(n));
    if (n && !n.bestaetigt) await k.schickeBestaetigung();
  });

export function oeffneKontodialog(name: 'passwortneu' | 'kontoloeschen'): void {
  leereFormular();
  oeffne(name);
}

export async function aenderePasswort(altes: string, neues: string): Promise<void> {
  if (neues.length < PASSWORT_MINDESTENS) return zeige('passwort', 'passwort-schwach');
  if (await fuehreAus('passwort', (k) => k.aenderePasswort(altes, neues))) schliesse('passwortneu');
}

const meldeEndgueltigAb = () =>
  fuehreAus('abmelden', async (k) => {
    beendeSitzung();
    await k.meldeAb();
  });

export async function meldeAb(): Promise<void> {
  let gesichert = false;
  const gelaufen = await fuehreAus('abmelden', async () => {
    gesichert = await reicheNach();
  });
  if (!gelaufen) return;
  if (gesichert) return void (await meldeEndgueltigAb());
  frage({
    titel: L('Trotzdem abmelden?', 'Sign out anyway?'),
    text: L(
      'Noch nicht alles ist in deinem Konto angekommen. Der Rest bleibt auf diesem Gerät und wird nachgereicht, sobald du dich hier wieder mit diesem Konto anmeldest.',
      'Not everything has reached your account yet. The rest stays on this device and is sent once you sign in here with this account again.',
    ),
    ja: L('Abmelden', 'Sign out'),
    danach: () => void meldeEndgueltigAb(),
  });
}

// passwort null: über Google
export async function loescheKonto(passwort: string | null): Promise<void> {
  const weg = await fuehreAus('loeschen', async (k) => {
    await k.meldeErneutAn(passwort);
    await loescheSitzung(k);
  });
  if (!weg) return;
  schliesse('kontoloeschen');
  frage({
    titel: L('Konto gelöscht', 'Account deleted'),
    text: L(
      'Dein Konto und alles darin ist weg. Auf diesem Gerät kannst du ohne Konto weiterspielen.',
      'Your account and everything in it is gone. You can keep playing on this device without one.',
    ),
    ja: 'OK',
    nein: null,
  });
}
