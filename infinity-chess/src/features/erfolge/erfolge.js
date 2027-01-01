// Bildschirm „Erfolge“ und die Vitrine im Profil
import { $ } from '../../lib/dom.js';
import { ERFOLGE, GRUPPEN, hatStufen } from '../../data/erfolge.js';
import { L } from '../../i18n/sprache.js';
import { abzeichen, balken, plakette, stufenText } from '../../ui/abzeichen.js';
import { registriereRoute } from '../../router.js';
import { partien, spieleNach } from '../archiv/daten.js';
import { besterBlick } from '../lernen/stand.js';
import { besteSerie } from '../raetsel/raetsel.js';
import { initDetail, oeffneErfolg } from './detail.js';
import { ersterStart, holeNach, stufeVon, verdienst } from './stand.js';
import { bedingung, erfolgName, fortschritt, grenzeText, vonText } from './text.js';
import { initZeile } from './zeile.js';

const IN_VITRINE = 5;

const geschafft = (liste) => liste.filter((e) => stufeVon(e.id)).length;

function zeile(e) {
  const stufe = stufeVon(e.id),
    f = fortschritt(e),
    grenze = grenzeText(e);
  const rechts = !stufe
    ? ''
    : hatStufen(e)
      ? plakette(stufe)
      : `<svg class="ic" viewBox="0 0 24 24" role="img" aria-label="${L('geschafft', 'earned')}"><path d="M5 13l5 5L19.5 7"/></svg>`;
  return `<button type="button" data-erfolg="${e.id}">${abzeichen(e.id, stufe)}<span><b>${erfolgName(e)}</b><small>${bedingung(e)}</small>${grenze ? `<strong>${grenze}</strong>` : ''}${f ? `<span class="fortschritt">${balken(...f)}<strong>${vonText(f)}</strong></span>` : ''}</span>${rechts}</button>`;
}

function zeigeErfolge() {
  const n = geschafft(ERFOLGE);
  $('erfolgstand').innerHTML =
    `<b>${n}</b><div><span>${L(`von ${ERFOLGE.length} geschafft`, `of ${ERFOLGE.length} earned`)}</span>${balken(n, ERFOLGE.length)}</div>`;
  $('erfolgliste').innerHTML = GRUPPEN.map(([de, en], i) => {
    const liste = ERFOLGE.filter((e) => e.gruppe === i);
    return `<div class="reihe"><h2>${L(de, en)}</h2><span class="leise">${vonText([geschafft(liste), liste.length])}</span></div><div class="erfolge">${liste.map(zeile).join('')}</div>`;
  }).join('');
}

// Was am nächsten liegt: der größte angefangene Fortschritt, sonst der erste offene Erfolg
function naechster() {
  const offen = ERFOLGE.map((e) => ({ e, f: fortschritt(e) })).filter(({ f }) => f?.[0]);
  offen.sort((a, b) => b.f[0] / b.f[1] - a.f[0] / a.f[1]);
  return offen[0] ?? { e: ERFOLGE.find((e) => !stufeVon(e.id)) };
}

// Karte im Profil: die zuletzt verdienten Abzeichen, dahinter offene, und das nächste Ziel
export function zeigeVitrine() {
  const am = (e) => verdienst(e.id)?.am ?? 0,
    gezeigt = [...ERFOLGE].sort((a, b) => am(b) - am(a)).slice(0, IN_VITRINE),
    { e, f } = naechster();
  $('erfolgzahl').textContent = vonText([geschafft(ERFOLGE), ERFOLGE.length]);
  $('vitrine').innerHTML =
    `<span class="regal">${gezeigt.map((x) => abzeichen(x.id, stufeVon(x.id))).join('')}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span>` +
    (e
      ? `<span class="ziel"><span><small>${L('Als Nächstes', 'Up next')}</small> ${erfolgName(e)}${hatStufen(e) ? ', ' + stufenText(stufeVon(e.id) + 1) : ''}</span>${f ? `<b>${vonText(f)}</b>${balken(...f)}` : `<small>${bedingung(e)}</small>`}</span>`
      : '');
}

export function initErfolge() {
  // Ältere Partien verraten nicht, ob „Rückgängig“ im Spiel war. Gewertet gibt es das nicht.
  if (ersterStart)
    holeNach(
      partien
        .filter((p) => p.o.gewertet || p.zurueck === false)
        .reverse()
        .map((p) => ({ id: p.id, q: spieleNach(p) })),
      { dranbleiber: besteSerie(), blick: besterBlick() },
    );
  let von = 'profil';
  registriereRoute('erfolge', {
    betrete(vorher) {
      von = vorher === 'partie' ? 'partie' : 'profil';
      zeigeErfolge();
    },
    zurueck: () => von,
  });
  $('erfolgliste').addEventListener('click', (ev) => {
    const id = ev.target.closest('[data-erfolg]')?.dataset.erfolg;
    if (id) oeffneErfolg(id);
  });
  initDetail();
  initZeile();
}
