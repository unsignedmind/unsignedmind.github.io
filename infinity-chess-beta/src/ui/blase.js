import { $ } from '../lib/dom.js';

// Sprechblase des Coaches unter dem Brett: {titel, text, fuss, knopf}, null blendet sie aus.
// knopf ist die id des Knopfs, auf den sie zeigt. Deshalb erst nach zeigeAktionen aufrufen.
export function zeigeBlase(b) {
  const el = $('rat');
  el.hidden = !b;
  if (!b) {
    el.innerHTML = '';
    return;
  }
  const html = `<b>${b.titel}</b>${b.text ?? ''}${b.fuss ? `<small>${b.fuss}</small>` : ''}`;
  // Nur bei neuem Inhalt, sonst liest ein Screenreader ihn bei jedem Zeichnen vor
  if (el.dataset.html !== html || !el.innerHTML) el.innerHTML = el.dataset.html = html;
  const ziel = b.knopf && $(b.knopf);
  el.classList.toggle('zeigt', !!ziel);
  if (ziel) {
    const k = ziel.getBoundingClientRect();
    el.style.setProperty('--zeig', k.left + k.width / 2 - el.getBoundingClientRect().left + 'px');
  }
}
