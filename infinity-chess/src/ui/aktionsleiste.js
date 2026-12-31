// Aktionsleiste unter dem Brett
import { $ } from '../lib/dom.js';
import { zoomAn } from '../state/zustand.js';

export const ICONS = {
  zoom: 'M15.5 15.5L21 21M17 10a7 7 0 11-14 0 7 7 0 0114 0zM7 10h6',
  zoomrein: 'M15.5 15.5L21 21M17 10a7 7 0 11-14 0 7 7 0 0114 0zM7 10h6M10 7v6',
  probeweg: 'M6 6l12 12M18 6L6 18',
  probeja: 'M4 13l5 5L20 7',
  zurueck: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2',
  aufgeben: 'M6 21V4h13l-4 4 4 4H6',
  remis: 'M5 9h14M5 15h14',
  rest: 'M4 4h16v16H4zM9 9h.01M15 15h.01M15 9h.01M9 15h.01',
  tipp: 'M9 18h6M10 21h4M8 14a6 6 0 118 0q-1 1-1 2H9q0-1-1-2',
  rueckblick: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  nochmal: 'M12 5v14M5 12h14',
  rbz: 'M15 5l-7 7 7 7',
  rbv: 'M9 5l7 7-7 7',
  rbw: 'M12 4v10M12 19h.01',
  abhier: 'M7 4l12 8-12 8z',
  rhilf: 'M9 18h6M10 21h4M8 14a6 6 0 118 0q-1 1-1 2H9q0-1-1-2',
  rauge: 'M2 12q10-14 20 0q-10 14-20 0zM12 9a3 3 0 100 6 3 3 0 000-6',
  wende: 'M6 5v14M20 5l-10 7 10 7z',
  rwende: 'M6 5v14M20 5l-10 7 10 7z',
  rzur: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2',
  rneu: 'M4 4v6h6M4.5 10a8 8 0 111 7',
};

// Je Knopf-id die Funktion dahinter. Die Funktionsbereiche tragen ihre beim Start ein.
export const AKTIONEN = {};

// Einträge: [id, Beschriftung, gesperrt, hervorgehoben], falsche Werte werden übergangen

export function zeigeAktionen(l) {
  const a = $('aktion'),
    f = a.contains(document.activeElement) && document.activeElement.id;
  l = l.filter(Boolean);
  a.hidden = !l.length;
  a.className = l.length > 3 ? 'voll' : ''; // Aufgeben und Remis bekommen eine eigene Zeile
  a.innerHTML = l
    .map(
      ([id, t, zu, h]) =>
        `<button type="button" id="${id}"${h ? ' class="haupt"' : ''}${zu ? ' disabled' : ''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[id === 'zoom' && zoomAn() ? 'zoomrein' : id]}"/></svg>${t}</button>`,
    )
    .join('');
  if (f) $(f)?.focus({ preventScroll: true });
}

export function initAktionsleiste() {
  $('aktion').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) AKTIONEN[b.id]();
  });
}
