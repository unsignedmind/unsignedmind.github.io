// Wessen Stände auf dem Gerät gelten, und der Umzug vom Gast zum Konto. Den Raum bestimmt geraet.uid.
import { setzeRaum, setzeRaumpruefung, type Raum } from '../state/speicher.ts';
import { archiv, HOECHSTENS, vereinigeArchiv } from './archiv.ts';
import { buch, mitBuchungen, partieSchluessel } from './buchungen.ts';
import { eloWerte } from './elo.ts';
import { erfolgsstand } from './erfolge.ts';
import { fortschrittIn, nimmAuf } from './fortschritt.ts';
import { packeGast } from './gast.ts';
import { geraet, wuerfleKennung } from './geraet.ts';
import { konto } from './konto.ts';
import { lernstand } from './lernen.ts';
import { loesungen } from './raetsel.ts';
import { statistik } from './statistik.ts';

const GEBUCHT = [konto, statistik, eloWerte, archiv];
const FORTSCHRITT = [loesungen, erfolgsstand, lernstand];

interface Ort {
  liegtIn(r: Raum): 'dauerhaft' | 'fluechtig' | null;
}
const hatGast = (staende: readonly Ort[]) => staende.some((s) => s.liegtIn(null));
const istDauerhaft = (staende: readonly Ort[]) =>
  staende.some((s) => s.liegtIn(null) === 'dauerhaft');

// Kronen, Waren, Statistik, Elo und Partien. Ein einziger Schreibvorgang entscheidet, ob sie umgezogen sind.
// false: kein Platz, der Gast behält alles.
function bucheGast(ziel: string, geraetId: string, kennung: string): boolean {
  const partien = archiv.liesIn(null);
  const gast = {
    konto: konto.liesIn(null),
    statistik: statistik.liesIn(null),
    elo: eloWerte.liesIn(null),
    loesungen: loesungen.liesIn(null),
  };
  const lag = buch.liegtIn(ziel);
  const alt = buch.liesIn(ziel);
  const neu = {
    ...mitBuchungen(alt, packeGast(gast, kennung, Date.now())),
    partien: {
      ...Object.fromEntries(partien.map((p) => [partieSchluessel(geraetId, p), p])),
      ...alt.partien,
    },
  };
  if (!buch.schreibeIn(ziel, neu) && istDauerhaft(GEBUCHT)) {
    if (lag) buch.schreibeIn(ziel, alt);
    else buch.leere(ziel);
    return false;
  }
  archiv.schreibeIn(ziel, vereinigeArchiv(partien, archiv.liesIn(ziel)).slice(0, HOECHSTENS));
  for (const s of GEBUCHT) s.leere(null);
  return true;
}

// Erfolge, Rätsel und Lernen. false: kein Platz.
function verschiebeFortschritt(ziel: string): boolean {
  const { brett } = lernstand.liesIn(null);
  const neuHier = !lernstand.liegtIn(ziel);
  if (!nimmAuf(ziel, fortschrittIn(null)) && istDauerhaft(FORTSCHRITT)) return false;
  // Das Brett beim Lernen ist eine Vorliebe und soll beim Anmelden nicht springen
  const lernen = lernstand.liesIn(ziel);
  if (neuHier && brett !== lernen.brett) lernstand.schreibeIn(ziel, { ...lernen, brett });
  for (const s of FORTSCHRITT) s.leere(null);
  return true;
}

// Zieht den Gast-Stand in den Raum des Kontos um. Jeder Schritt darf abbrechen und noch einmal laufen: Was gebucht ist,
// erkennt man an der Kennung, und eine neue bekommt der Gast erst, wenn der alte Stand weggeräumt ist.
function uebernimmGast(uid: string): void {
  const { id, gast, gastVon } = geraet.lies(); // vor dem Stand lesen, ein anderer Tab kann dasselbe tun
  if (gastVon === null && !hatGast(GEBUCHT) && !hatGast(FORTSCHRITT)) return;
  const ziel = gastVon ?? uid;
  // Bis zum Ende gehört er diesem Konto, auch wenn sich nach einem Abbruch jemand anderes anmeldet
  if (gastVon === null) geraet.aendere((g) => ({ ...g, gastVon: ziel }));
  if (hatGast(GEBUCHT) && !bucheGast(ziel, id, gast))
    return void geraet.aendere((g) => ({ ...g, gastVon }));
  const fertig = verschiebeFortschritt(ziel);
  geraet.aendere((g) => ({ ...g, gast: wuerfleKennung(), gastVon: fertig ? null : ziel }));
}

let laeuft = false;
// Nach jeder Änderung an geraet, auch aus einem anderen Tab
export function folgeGeraet(): void {
  if (laeuft) return;
  laeuft = true;
  try {
    const { uid } = geraet.lies();
    setzeRaum(uid);
    if (uid !== null) uebernimmGast(uid);
  } finally {
    laeuft = false;
  }
}
geraet.abonniere(folgeGeraet);
setzeRaumpruefung(() => geraet.aktualisiere());

// Entfernt alles, was für das Konto auf dem Gerät liegt
export function raeumeRaum(uid: string): void {
  for (const s of [buch, ...GEBUCHT, ...FORTSCHRITT]) s.leere(uid);
}
