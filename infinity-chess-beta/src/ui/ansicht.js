import { $ } from '../lib/dom.js';
import { state } from '../state/zustand.js';

// Das Spielfeld zeigt Partie, Rückblick oder Tagesrätsel. Jeder Bereich trägt hier seine Ansicht ein:
// {zeichne(), titel(): [Titel, Unterzeile], klasse(), tippe(feld)}. Wer etwas ändert, ruft nur zeichne() auf.
const ANSICHTEN = {};

export const registriereAnsicht = (name, ansicht) => {
  ANSICHTEN[name] = ansicht;
};

const aktive = () => (state.raetsel ? 'raetsel' : state.rueckblick ? 'rueckblick' : 'partie');

export const tippeFeld = (s) => ANSICHTEN[aktive()].tippe?.(s);

export function zeichne() {
  const name = aktive();
  const ansicht = ANSICHTEN[name];
  const partie = name === 'partie';
  $('tafel').hidden = partie;
  $('status').hidden = name === 'rueckblick';
  if (!partie) for (const id of ['rat', 'uhr', 'vorb', 'aus', 'lohn']) $(id).hidden = true;
  $('spiel').className = `spiel ${ansicht.klasse?.() ?? ''}`.trim();
  $('mehr').hidden = !partie;
  $('rzoom').hidden = true;
  const [titel, unterzeile] = ansicht.titel();
  $('feldtitel').innerHTML = `${titel}<small>${unterzeile}</small>`;
  ansicht.zeichne();
}
