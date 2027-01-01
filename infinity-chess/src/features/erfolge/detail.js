// Fenster zu einem Erfolg: Bedingung, Stufen und was davon geschafft ist
import { $ } from '../../lib/dom.js';
import { botName } from '../../ui/beschriftung.js';
import { erfolg, hatStufen, MODUS_IDS } from '../../data/erfolge.js';
import { datum } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { abzeichen, balken, plakette, stufenText } from '../../ui/abzeichen.js';
import { reise, stufeVon, verdienst } from './stand.js';
import { bedingung, erfolgName, fortschritt, grenzeText, vonText } from './text.js';

const BRETTER = [5, 6, 7];
const HAKEN =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19.5 7"/></svg>';
const feld = (da, text = '') =>
  `<td class="${da ? 'da' : ''}"><span>${da ? HAKEN : ''}${text || `<i class="nurhoeren">${da ? L('geschafft', 'done') : L('offen', 'open')}</i>`}</span></td>`;
const kopf = (ecke) =>
  `<thead><tr><th>${ecke}</th>${BRETTER.map((n) => `<th scope="col">${n} × ${n}</th>`).join('')}</tr></thead>`;

// Mindest-Elo je Stufe und Brett. Abgehakt ist, was der beste Sieg auf seinem Brett wert war.
function stufenTafel(e) {
  const v = verdienst(e.id);
  return `<table>${kopf(L('Zählt ab Elo', 'Counts from Elo'))}<tbody>${[1, 2, 3]
    .map(
      (s) =>
        `<tr><th scope="row">${plakette(s)}</th>${BRETTER.map((n) => feld(v?.n === n && v.stufe >= s, e.stufen[n][s - 1])).join('')}</tr>`,
    )
    .join('')}</tbody></table>`;
}

const reiseTafel = () =>
  `<table class="reise">${kopf('')}<tbody>${MODUS_IDS.map((art) => `<tr><th scope="row">${MODI[art][0]}</th>${BRETTER.map((n) => feld(reise().includes(`${art}-${n}`))).join('')}</tr>`).join('')}</tbody></table>`;

const dauerTafel = (e) =>
  `<table class="dauer"><tbody><tr>${[1, 2, 3].map((s) => `<th scope="col">${plakette(s)}</th>`).join('')}</tr><tr>${e.dauer.map((ziel, i) => feld(stufeVon(e.id) > i, ziel)).join('')}</tr></tbody></table>`;

function verdienstText(e) {
  const v = verdienst(e.id);
  if (!v) return L('Noch offen.', 'Not earned yet.');
  const d = new Date(v.am),
    am = datum(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    was = hatStufen(e) ? stufenText(v.stufe) : L('Geschafft', 'Earned'),
    gegen = v.elo ? `${botName({ sp: 1, elo: v.elo })} (${v.elo})` : '';
  return (
    L(`${was} am ${am}`, `${was} on ${am}`) +
    (gegen ? L(` gegen ${gegen}`, ` against ${gegen}`) : '') +
    '.' +
    (e.stufen ? L(' Es zählt deine beste Stufe.', ' Your best tier counts.') : '')
  );
}

export function oeffneErfolg(id) {
  const e = erfolg(id),
    f = fortschritt(e),
    grenze = e.stufen ? '' : grenzeText(e);
  $('erfolgdetail').innerHTML =
    `<header>${abzeichen(id, stufeVon(id))}<div><h2 id="erfolgname">${erfolgName(e)}</h2><p>${bedingung(e)}</p>${grenze ? `<b>${grenze}</b>` : ''}</div></header>` +
    (f ? `<div class="fortschritt">${balken(...f)}<b>${vonText(f)}</b></div>` : '') +
    (e.stufen ? stufenTafel(e) : id === 'weltreise' ? reiseTafel() : e.dauer ? dauerTafel(e) : '') +
    `<p>${verdienstText(e)}</p>`;
  $('erfolg').showModal();
}

export function initDetail() {
  $('erfolgzu').onclick = () => $('erfolg').close();
}
