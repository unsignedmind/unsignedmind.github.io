import type { Routenhaken } from '../../router.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { geraet } from '../../stand/geraet.ts';
import { schliesse } from '../../state/dialog.ts';
import { anmeldungLager } from '../../state/online.ts';
import { routeLager, type Route } from '../../state/route.ts';
import { ladeKonto, pruefeBestaetigung, woher } from './ablauf.ts';
import { leereFormular } from './aktionen.ts';

// Ohne Firebase-Projekt gibt es nichts anzumelden
const nurOnline = (f: () => Route | null) => (): Route | null =>
  istOnlineVerfuegbar() ? f() : 'profil';

// Wer schon weiter ist, etwa über „Zurück“ im Browser, soll nicht noch einmal anfangen
const nurAbgemeldet = nurOnline(() => {
  const { stand } = anmeldungLager.lies();
  if (stand === 'angemeldet') return routeLager.lies().tab;
  return stand === 'ohnename' ? 'benutzername' : null;
});

// Firebase schon beim Öffnen laden: Das Google-Fenster muss direkt auf den Klick folgen
function bereiteVor(): void {
  leereFormular();
  void ladeKonto().catch(() => undefined); // gemeldet wird es erst beim Absenden
}

export const anmeldenHaken: Routenhaken = {
  pruefe: nurAbgemeldet,
  betrete: bereiteVor,
  zurueck: woher,
};
export const registrierenHaken: Routenhaken = { pruefe: nurAbgemeldet, betrete: bereiteVor };
export const passwortHaken: Routenhaken = { pruefe: nurAbgemeldet, betrete: bereiteVor };

export const benutzernameHaken: Routenhaken = {
  pruefe: nurOnline(() => {
    const { stand } = anmeldungLager.lies();
    if (stand === 'angemeldet') return routeLager.lies().tab;
    return stand === 'ohnename' ? null : 'anmelden';
  }),
  betrete: leereFormular,
  zurueck: woher,
};

export const kontoHaken: Routenhaken = {
  pruefe: nurOnline(() => (anmeldungLager.lies().uid || geraet.lies().uid ? null : 'anmelden')),
  betrete() {
    leereFormular();
    void pruefeBestaetigung();
  },
  verlasse() {
    schliesse('passwortneu');
    schliesse('kontoloeschen');
  },
  zurueck: () => routeLager.lies().tab,
};
