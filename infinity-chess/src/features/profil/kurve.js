// Seite einer einzelnen Elo: Kurve und Bilanz für einen Modus auf einem Brett
import { $ } from '../../lib/dom.js';
import { achse } from '../../lib/kurve.js';
import { anzahl } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { zahlen } from '../../ui/kennzahlen.js';
import { geheZu, registriereRoute } from '../../router.js';
import { eloStand } from '../statistik/elo.js';

let wahl = null; // gezeigtes Brett {art, n}

// Maße der Zeichnung, links ist Platz für die Zahlen der Achse
const B = 320,
  H = 200,
  LINKS = 40,
  RAND = 10;

function kurveSvg(werte, text) {
  const linien = achse(werte),
    unten = linien[0],
    oben = linien.at(-1);
  const x = (i) => LINKS + RAND + (i / (werte.length - 1)) * (B - LINKS - 2 * RAND),
    y = (elo) => H - RAND - ((elo - unten) / (oben - unten)) * (H - 2 * RAND);
  const punkte = werte.map((elo, i) => `${x(i).toFixed(1)},${y(elo).toFixed(1)}`);
  return `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="${text}">${linien
    .map(
      (elo) =>
        `<path class="linie" d="M${LINKS} ${y(elo)}H${B}"/><text x="${LINKS - 8}" y="${y(elo)}" dy=".35em">${elo}</text>`,
    )
    .join(
      '',
    )}<polyline points="${punkte.join(' ')}"/><circle cx="${x(werte.length - 1)}" cy="${y(werte.at(-1))}" r="5"/></svg>`;
}

function zeigeKurve() {
  const { elo, best, s, n, r, verlauf } = eloStand(wahl),
    gezeigt = verlauf.length - 1, // der erste Wert ist der Stand davor
    spanne = anzahl(gezeigt, L('Partie', 'game'), L('Partien', 'games'));
  $('kurvenname').innerHTML =
    `${MODI[wahl.art][0]}<small>${L('Elo auf', 'Elo on')} ${wahl.n} × ${wahl.n}</small>`;
  $('kurvenstand').innerHTML = zahlen([
    ['Elo', elo],
    [L('Bestwert', 'Best'), best],
    [L('Partien', 'Games'), s + n + r],
  ]);
  $('kurvenbild').innerHTML =
    kurveSvg(
      verlauf,
      L(
        `Elo über ${spanne}: am Anfang ${verlauf[0]}, jetzt ${elo}, Bestwert ${best}.`,
        `Elo over ${spanne}: ${verlauf[0]} at the start, ${elo} now, best ${best}.`,
      ),
    ) +
    `<p class="leise" aria-hidden="true"><span>${L(`Vor ${gezeigt} ${gezeigt === 1 ? 'Partie' : 'Partien'}`, `${spanne} ago`)}</span><span>${L('Jetzt', 'Now')}</span></p>`;
  $('kurvenbilanz').innerHTML = zahlen([
    [L('Siege', 'Wins'), s],
    [L('Remis', 'Draws'), r],
    [L('Niederlagen', 'Losses'), n],
  ]);
}

export function oeffneKurve(brett) {
  wahl = brett;
  geheZu('elokurve');
}

export function initKurve() {
  registriereRoute('elokurve', {
    pruefe: () => (wahl ? null : 'profil'), // nach dem Neuladen ist die Auswahl weg
    betrete: zeigeKurve,
  });
}
