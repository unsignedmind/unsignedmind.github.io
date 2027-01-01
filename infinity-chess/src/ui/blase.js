import { $ } from '../lib/dom.js';

// Sprechblase des Coaches unter dem Brett: {titel, text, fuss, knopf, zu}, null blendet sie aus.
// knopf ist die id des Knopfs, auf den sie zeigt. Deshalb erst nach zeigeAktionen aufrufen.
// zu schließt sie über das Kreuz, ohne zu gibt es keines.
export function zeigeBlase(b) {
  const el = $('rat'),
    inhalt = el.firstElementChild;
  el.hidden = !b;
  if (!b) {
    inhalt.innerHTML = '';
    return;
  }
  const html = `<b>${b.titel}</b>${b.text ?? ''}${b.fuss ? `<small>${b.fuss}</small>` : ''}`;
  // Nur bei neuem Inhalt, sonst liest ein Screenreader ihn bei jedem Zeichnen vor
  if (el.dataset.html !== html || !inhalt.innerHTML) inhalt.innerHTML = el.dataset.html = html;
  $('ratzu').hidden = !b.zu;
  $('ratzu').onclick = () => {
    b.zu();
    // Das Kreuz ist jetzt weg, die Tastatur macht beim Knopf der Blase weiter
    ((b.knopf && $(b.knopf)) || $('feldtitel')).focus({ preventScroll: true });
  };
  const ziel = b.knopf && $(b.knopf);
  el.classList.toggle('zeigt', !!ziel);
  if (ziel) {
    const k = ziel.getBoundingClientRect();
    el.style.setProperty('--zeig', k.left + k.width / 2 - el.getBoundingClientRect().left + 'px');
  }
}
