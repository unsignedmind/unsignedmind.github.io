// Bildschirm „Lernen“ mit den Lektionen und die Auswahl für das Blicktraining. Die Kapitel zum Nachlesen füllt anleitung.js.
import { $ } from '../../lib/dom.js';
import { LEKTIONEN } from '../../data/lektionen.js';
import { L, NAME } from '../../i18n/sprache.js';
import { figurSvg } from '../../ui/figuren.js';
import { geheZu, registriereRoute } from '../../router.js';
import { bestwert, istFertig, trainingsbrett, waehleTrainingsbrett } from './stand.js';
import { starteLektion, starteTraining } from './uebung.js';

const kachel = (daten, bild, titel, unterzeile, fertig) =>
  `<button type="button" class="kachel${fertig ? ' ok' : ''}" ${daten}>${bild}<b>${titel}</b><small>${unterzeile}</small>${fertig ? `<em>${L('geschafft', 'done')}</em>` : ''}</button>`;

function zeigeLektionen() {
  $('lektionen').innerHTML = LEKTIONEN.map((l) => {
    const [titel, unterzeile] = L(l.de, l.en);
    // „Gefahr“ hat keine eigene Figur und bekommt eine des Gegners
    const bild = l.art ? figurSvg(l.art, 0) : figurSvg(4, 1);
    return kachel(`data-lektion="${l.id}"`, bild, titel, unterzeile, istFertig(l.id));
  }).join('');
  $('trainingsbild').innerHTML = figurSvg(2, 0);
  $('strategiebild').innerHTML = figurSvg(1, 0) + figurSvg(5, 0);
}

function zeigeTraining() {
  $('trainingsbrett').innerHTML = [5, 6, 7]
    .map(
      (n) =>
        `<button type="button" data-n="${n}" aria-pressed="${n === trainingsbrett()}">${n} × ${n}</button>`,
    )
    .join('');
  $('trainings').innerHTML = [2, 3, 4, 5, 1, 0]
    .map((t) => {
      const best = bestwert(t);
      return kachel(
        `data-art="${t}"`,
        t ? figurSvg(t, 0) : `<span class="paar">${figurSvg(2, 0)}${figurSvg(3, 1)}</span>`,
        t ? NAME[t] : L('Gemischt', 'Mixed'),
        best ? L(`Bestwert ${best}`, `Best ${best}`) : L('noch nicht geübt', 'not tried yet'),
      );
    })
    .join('');
}

export function initLernen() {
  registriereRoute('regeln', { betrete: zeigeLektionen });
  registriereRoute('training', { betrete: zeigeTraining });
  $('lektionen').addEventListener('click', (e) => {
    const id = e.target.closest('[data-lektion]')?.dataset.lektion;
    if (id) starteLektion(LEKTIONEN.find((l) => l.id === id));
  });
  $('zumtraining').onclick = () => geheZu('training');
  $('trainings').addEventListener('click', (e) => {
    const b = e.target.closest('[data-art]');
    if (b) starteTraining(+b.dataset.art);
  });
  $('trainingsbrett').addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    waehleTrainingsbrett(+b.dataset.n);
    zeigeTraining();
    $('trainingsbrett').querySelector('[aria-pressed=true]').focus();
  });
}
