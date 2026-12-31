// Kacheln aus [Bezeichnung, Wert] für eine <dl class="zahlen">
export const zahlen = (l) => l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
