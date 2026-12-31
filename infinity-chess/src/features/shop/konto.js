// Kronen, Gekauftes und das gewählte Aussehen auf diesem Gerät
import { JE_RAETSEL, lohn, RAETSEL_AM_TAG, startguthaben } from '../../lib/kronen.js';
import { heute } from '../../lib/zeit.js';
import { DABEI, findeWare, schluessel } from '../../data/shop.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';

// Ohne Konto zählen die Siege aus der Zeit davor. Gespeichert wird erst mit der ersten Änderung: Ein Vermerk schon beim
// Start ließe neue Spieler aussehen, als hätten sie früher gespielt, und zeigte ihnen alle Neuigkeiten.
function eroeffne() {
  const siege = Object.values(lies(SCHLUESSEL.statistik, {})).reduce((a, x) => a + (x?.s || 0), 0);
  return { stand: startguthaben(siege), gekauft: [], ...DABEI, tag: 0, siege: 0, raetsel: 0 };
}

const konto = { ...eroeffne(), ...lies(SCHLUESSEL.kronen, {}) };
const sichere = () => schreibe(SCHLUESSEL.kronen, konto);

export const kontostand = () => konto.stand;

// siege und raetsel zählen nur für den laufenden Tag
function beginneTag() {
  if (konto.tag !== heute()) Object.assign(konto, { tag: heute(), siege: 0, raetsel: 0 });
}

// Schreibt eine Partie gegen den Bot gut und liefert die Aufstellung aus lib/kronen.js, null ohne Kronen
export function belohnePartie(partie) {
  beginneTag();
  const l = lohn({ ...partie, siege: konto.siege });
  if (partie.ausgang === 's') konto.siege++;
  if (l) konto.stand += l.summe;
  sichere();
  return l;
}

// Liefert die Kronen für ein neu gelöstes Rätsel
export function belohneRaetsel() {
  beginneTag();
  if (konto.raetsel >= RAETSEL_AM_TAG) return 0;
  konto.raetsel++;
  konto.stand += JE_RAETSEL;
  sichere();
  return JE_RAETSEL;
}

// ---- Shop
export const gehoert = (w) => !w.preis || konto.gekauft.includes(schluessel(w));

// Das eingestellte Brett, App-Design oder Figurenset. Fehlt es in dieser Version, gilt das von Anfang an.
export const gewaehlt = (art) => findeWare(art, konto[art]) || findeWare(art, DABEI[art]);

export function stelleEin(w) {
  if (!gehoert(w)) return;
  konto[w.art] = w.id;
  sichere();
}

// Kauft und stellt gleich ein
export function kaufe(w) {
  if (gehoert(w) || konto.stand < w.preis) return false;
  konto.stand -= w.preis;
  konto.gekauft.push(schluessel(w));
  stelleEin(w);
  return true;
}
