// Wie viele Kronen eine Partie oder ein Rätsel bringt
export const ERSTER_SIEG = 15; // zusätzlich, einmal am Tag
export const JE_RAETSEL = 10;
export const RAETSEL_AM_TAG = 3; // so viele zählen höchstens
export const VOLLE_SIEGE = 5; // so viele Siege am Tag zählen ganz, danach halb
const JE_FRUEHER = 5; // Startguthaben je Sieg aus der Zeit vor den Kronen
const STARTGUTHABEN = 300;

// Der schwächste Bot (400) bringt 10, jede Stufe darüber 5 mehr
export const grundwert = (elo) => Math.round(elo / 40);

export const startguthaben = (siege) => Math.min(STARTGUTHABEN, siege * JE_FRUEHER);

// Lohn einer Partie gegen den Bot, null nach einer Niederlage. ausgang: s, r oder n; siege: heute schon gewonnen.
// halb nennt den Grund, aus dem es nur die Hälfte gibt. Mehrere Gründe halbieren trotzdem nur einmal.
export function lohn({ ausgang, elo, gewertet, coach, siege }) {
  if (ausgang === 'n') return null;
  const grund = grundwert(elo),
    wertung = gewertet ? Math.ceil(grund / 2) : 0,
    voll = grund + wertung,
    halb = ausgang === 'r' ? 'remis' : coach ? 'coach' : siege >= VOLLE_SIEGE ? 'viele' : null,
    abzug = halb ? Math.floor(voll / 2) : 0,
    erster = ausgang === 's' && !siege ? ERSTER_SIEG : 0;
  return { ausgang, elo, grund, wertung, halb, abzug, erster, summe: voll - abzug + erster };
}
