// Schalter „Ton“ in den Optionen der App und im Dialog während der Partie, beide zeigen denselben Stand
import { erkenneSystem } from '../installieren/geraet.js';
import { initTon, schalteTon, spiele, tonAn } from '../../ui/ton.js';

export function initTonschalter() {
  initTon();
  const schalter = document.querySelectorAll('[data-ton]');
  const zeige = () => schalter.forEach((s) => (s.checked = tonAn()));
  for (const s of schalter)
    s.onchange = () => {
      schalteTon(s.checked);
      zeige();
      spiele('setzen'); // gleich hören, was an ist
    };
  zeige();
  // Nur iPhone und iPad schalten auch das Spiel stumm
  if (erkenneSystem(navigator.userAgent, navigator.maxTouchPoints) === 'ios')
    for (const h of document.querySelectorAll('[data-lautlos]')) h.hidden = false;
}
