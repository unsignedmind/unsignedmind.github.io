import { ENGLISCH } from './englisch.js';
import { L, sprache } from './sprache.js';

// Übersetzt die festen Texte in index.html. Gesammelt wird beim Laden, bevor die Bildschirme eigene Inhalte einfügen.
const FEST = []; // [setzen(text), deutsch, englisch]

const knoten = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (knoten.nextNode()) {
  const k = knoten.currentNode;
  const de = k.nodeValue.replace(/\s+/g, ' '); // Umbrüche im Quelltext zählen nicht
  const en = ENGLISCH[de.trim()];
  if (en) FEST.push([(text) => (k.nodeValue = text), de, de.replace(de.trim(), () => en)]);
}

for (const el of document.querySelectorAll('[aria-label]')) {
  const de = el.getAttribute('aria-label');
  if (de in ENGLISCH) FEST.push([(text) => el.setAttribute('aria-label', text), de, ENGLISCH[de]]);
}

export function uebersetzeSeite() {
  document.documentElement.lang = sprache;
  for (const [setze, de, en] of FEST) setze(L(de, en));
}
