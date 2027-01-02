import { setzeSprache, sprache, type Sprache } from '../../i18n/sprache.ts';
import { setzePartie } from '../../state/partie.ts';
import { SCHLUESSEL, schreibeText } from '../../state/speicher.ts';
import { verwirfRat } from '../partie/coach.ts';

// Übersetzt wird beim Zeichnen. Was schon als fertiger Text gespeichert ist, muss weg.
export function waehleSprache(neu: Sprache): void {
  if (neu === sprache()) return;
  schreibeText(SCHLUESSEL.sprache, neu);
  setzeSprache(neu);
  document.documentElement.lang = neu;
  setzePartie({ aus: '' });
  verwirfRat();
}
