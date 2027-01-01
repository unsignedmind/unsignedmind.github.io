import { $ } from '../../lib/dom.js';
import { beiNeuemTag, heute } from '../../lib/zeit.js';
import { datum } from '../../i18n/format.js';
import { L, RTYP } from '../../i18n/sprache.js';
import { miniBrett } from '../../ui/figuren.js';
import { zahlen } from '../../ui/kennzahlen.js';
import { registriereRoute } from '../../router.js';
import { geloest, geloesteRaetsel, raetselSchluessel, raetselVom, serie } from './raetsel.js';
import { raetselStart } from './steuerung.js';

// Bildschirm „Tagesrätsel“: Aufgaben des gewählten Tages, Serie und Kalender
let monat = null; // erster Tag des gezeigten Monats
let gewaehlterTag = null; // sonst heute

function zeigeKalender() {
  const t = heute(),
    h = gewaehlterTag ?? t,
    d = new Date((monat ?? h) * 864e5),
    j = d.getUTCFullYear(),
    m = d.getUTCMonth();
  monat = Date.UTC(j, m, 1) / 864e5;
  $('heute').innerHTML =
    `<h2>${(h === t ? L('Heute, ', 'Today, ') : '') + datum(h, { day: 'numeric', month: 'long' })}</h2>` +
    Object.keys(RTYP)
      .map((y) => {
        const r = raetselVom(h, y),
          x = geloesteRaetsel[raetselSchluessel(h, y)];
        return `<button class="aufg${x ? ' ok' : ''}" data-typ="${y}">${miniBrett(5, Object.fromEntries(r.g.b.map((v, i) => [i, v]).filter(([, v]) => v)))}<span><b>${RTYP[y]}</b><small>${r.n ? L(`Gewinne in ${r.n} Zügen`, `Win in ${r.n} moves`) : L('Volles Brett gegen den Bot auf Mittel', 'Full board against the medium bot')}</small></span><i>${x ? L('Gelöst', 'Solved') : L('Spielen', 'Play')}</i></button>`;
      })
      .join('');
  $('rzahl').innerHTML = zahlen([
    [L('Serie', 'Streak'), serie()],
    [L('Gelöst', 'Solved'), Object.keys(geloesteRaetsel).length],
    [L('Ohne Hinweis', 'No hints'), Object.values(geloesteRaetsel).filter((x) => !x.hilfe).length],
  ]);
  $('mname').textContent = datum(monat, { month: 'long', year: 'numeric' });
  const tage = new Date(Date.UTC(j, m + 1, 0)).getUTCDate(),
    leer = (((monat + 3) % 7) + 7) % 7;
  $('kal').innerHTML =
    L(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'])
      .map((x) => `<span>${x}</span>`)
      .join('') +
    '<i></i>'.repeat(leer) +
    Array.from({ length: tage }, (_, i) => {
      const x = monat + i;
      return `<button data-tag="${x}" class="${geloest(x) ? 'ok' : ''}${x === h ? ' jetzt' : ''}" ${x === h ? 'aria-current="date"' : ''} ${x > t ? 'disabled' : ''} aria-label="${datum(x)}${geloest(x) ? `, ${geloest(x)} ${L('von 3 gelöst', 'of 3 solved')}` : ''}">${i + 1}<em>${'•'.repeat(geloest(x))}</em></button>`;
    }).join('');
  $('mv').disabled = monat + tage > t;
  $('mv').style.opacity = $('mv').disabled ? 0.35 : 1;
}

export function initKalender() {
  registriereRoute('raetsel', {
    betrete(vorher) {
      if (vorher !== 'aufgabe') monat = gewaehlterTag = null;
      zeigeKalender();
    },
  });
  beiNeuemTag(() => {
    if (gewaehlterTag === null) monat = null; // ein selbst gewählter Tag bleibt stehen
    zeigeKalender();
  });
  $('mz').onclick = () => {
    monat -= 1;
    zeigeKalender();
  };
  $('mv').onclick = () => {
    monat += 31;
    zeigeKalender();
  };
  $('s-raetsel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tag]'),
      a = e.target.closest('[data-typ]');
    if (a) raetselStart(gewaehlterTag ?? heute(), a.dataset.typ);
    if (b) {
      gewaehlterTag = +b.dataset.tag;
      zeigeKalender();
      $('s-raetsel').scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}
