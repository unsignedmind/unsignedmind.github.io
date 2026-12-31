import { $ } from '../../lib/dom.js';
import { partieLaeuft, state } from '../../state/zustand.js';

let danach = null;

// Führt fn aus, fragt aber vorher nach, wenn dadurch eine laufende Partie verloren geht
export function nachRueckfrage(fn) {
  if (partieLaeuft() && state.partie.hist.length > 1) {
    danach = fn;
    $('frage').showModal();
  } else fn();
}

export function initRueckfrage() {
  $('fja').onclick = () => {
    $('frage').close();
    danach?.();
  };
  $('fnein').onclick = () => $('frage').close();
}
