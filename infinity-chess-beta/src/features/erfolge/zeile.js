// Neue Erfolge nach einer Partie, unter dem Brett über den Kronen
import { $ } from '../../lib/dom.js';
import { erfolg, hatStufen } from '../../data/erfolge.js';
import { L } from '../../i18n/sprache.js';
import { state } from '../../state/zustand.js';
import { abzeichen, stufenText } from '../../ui/abzeichen.js';
import { geheZu } from '../../router.js';
import { oeffneErfolg } from './detail.js';
import { erfolgName } from './text.js';

const PFEIL =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

const einer = ({ id, stufe }) => {
  const e = erfolg(id);
  return [
    abzeichen(id, stufe),
    hatStufen(e)
      ? L(`Neue Stufe: ${stufenText(stufe)}`, `New tier: ${stufenText(stufe)}`)
      : L('Neuer Erfolg', 'New achievement'),
    erfolgName(e),
  ];
};

const mehrere = (neu) => [
  `<span class="stapelbild">${neu
    .slice(0, 3)
    .map(({ id, stufe }) => abzeichen(id, stufe))
    .join('')}</span>`,
  L(`${neu.length} neue Erfolge`, `${neu.length} new achievements`),
  '',
  neu.map(({ id }) => erfolgName(erfolg(id))).join(', '),
];

const knapp = ({ id, elo, ab }) => [
  abzeichen(id, 0),
  L('Knapp daneben', 'So close'),
  erfolgName(erfolg(id)),
  L(`Geschafft gegen ${elo}, zählt ab\u00a0${ab}`, `Done against ${elo}, counts from\u00a0${ab}`),
];

// Liefert, ob es etwas zu sehen gibt
export function zeigeErfolgszeile(sichtbar) {
  const x = state.partie.erfolge,
    an = sichtbar && !!x && (x.neu.length > 0 || !!x.knapp);
  $('erfolgzeile').hidden = !an;
  if (!an) return false;
  const [bild, oben, name, text] =
    x.neu.length > 1 ? mehrere(x.neu) : x.neu.length ? einer(x.neu[0]) : knapp(x.knapp);
  $('erfolgzeile').className = x.neu.length ? 'neu' : '';
  $('erfolgzeile').innerHTML =
    `${bild}<span><small>${oben}</small>${name ? `<b>${name}</b>` : ''}${text ? `<span>${text}</span>` : ''}</span>${PFEIL}`;
  return true;
}

export function initZeile() {
  $('erfolgzeile').onclick = () => {
    const { neu, knapp: k } = state.partie.erfolge;
    if (neu.length > 1) geheZu('erfolge');
    else oeffneErfolg((neu[0] ?? k).id);
  };
}
