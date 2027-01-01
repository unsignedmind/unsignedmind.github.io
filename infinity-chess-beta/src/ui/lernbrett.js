// Brett der Lektionen und des Blicktrainings. Anders als ui/brett.js zeichnet es die Umgebung immer mit und bewegt nur
// den Ausschnitt. So lässt sich nach einer Antwort genau so weit herauszoomen, wie der Weg über den Rand es braucht.
import { L, NAME } from '../i18n/sprache.js';
import { feldname } from './feldnamen.js';
import { figurSvg } from './figuren.js';

const WEIT = 3; // so viele Felder jenseits des Randes gibt es zu sehen

let gebaut = null; // Stellung, die gerade aufgebaut ist
let zellen = []; // {el, ort: 'Zeile,Spalte', s, rand, grund}

const ort = (n, s) => [(s / n) | 0, s % n];

function baue(el, g, tippe) {
  const { n } = g.f,
    m = n + 2 * WEIT;
  gebaut = g;
  zellen = [];
  el.innerHTML = `<div class="welt weit" style="--m:${m}"></div>`;
  const welt = el.firstChild;
  for (let r = -WEIT; r < n + WEIT; r++)
    for (let c = -WEIT; c < n + WEIT; c++) {
      const y = (r + n) % n,
        x = (c + n) % n,
        s = y * n + x,
        rand = r !== y || c !== x,
        t = g.b[s],
        zelle = document.createElement(rand ? 'div' : 'button');
      if (rand) zelle.setAttribute('aria-hidden', 'true');
      else {
        zelle.type = 'button';
        zelle.setAttribute(
          'aria-label',
          `${feldname(n, s)}, ${
            t
              ? `${NAME[Math.abs(t)]} ${t < 0 ? L('dunkel', 'dark') : L('hell', 'light')}`
              : L('leer', 'empty')
          }`,
        );
      }
      zelle.innerHTML = `<div class="in">${t ? figurSvg(Math.abs(t), t < 0 ? 1 : 0) : ''}</div>`;
      zelle.onclick = () => tippe(s);
      welt.append(zelle);
      zellen.push({
        el: zelle,
        ort: r + ',' + c,
        s,
        rand,
        grund: 'f' + ((x + y) % 2 ? ' d' : '') + (rand ? ' g ganz' : ''),
      });
    }
  welt.insertAdjacentHTML(
    'beforeend',
    `<i class="innen" style="grid-area:${WEIT + 1}/${WEIT + 1}/span ${n}/span ${n}"></i><svg class="lernpfeil" viewBox="0 0 ${m} ${m}" aria-hidden="true"></svg>`,
  );
}

// Ausschnitt als [links, oben, Seitenlänge] in Feldern: nah wie in der Partie, weit alles, sonst Brett und die Punkte
function ausschnitt(n, weit, punkte, rand) {
  const nah = rand ?? 0.5,
    saum = Math.max(0.4, rand ?? 0);
  if (!punkte.length) return weit ? [-WEIT, -WEIT, n + 2 * WEIT] : [-nah, -nah, n + 2 * nah];
  const spanne = [0, 1].map((i) => {
      const l = punkte.map((p) => p[i]);
      return [
        Math.max(-WEIT, Math.min(-saum, Math.min(...l) - 0.4)),
        Math.min(n + WEIT, Math.max(n + saum, Math.max(...l) + 1.4)),
      ];
    }),
    seite = Math.max(...spanne.map(([von, bis]) => bis - von)),
    [oben, links] = spanne.map(([von, bis]) =>
      Math.min(n + WEIT - seite, Math.max(-WEIT, (von + bis - seite) / 2)),
    );
  return [links, oben, seite];
}

function verschiebe(n, [links, oben, seite]) {
  const m = n + 2 * WEIT,
    um = (x) => ((m / 2 - (x + WEIT + seite / 2)) / m) * 100;
  return `scale(${m / seite}) translate(${um(links)}%, ${um(oben)}%)`;
}

// Pfeil von einem Feld zum anderen, beim Springer erst zwei geradeaus, dann eins zur Seite
function pfeil(von, [dr, dc], springer, art = '') {
  const [r, c] = von,
    ziel = [r + dr, c + dc],
    knick = !springer ? [] : [Math.abs(dr) === 2 ? [ziel[0], c] : [r, ziel[1]]],
    punkte = [von, ...knick, ziel].map(([y, x]) => [x + WEIT + 0.5, y + WEIT + 0.5]),
    [a, b] = punkte.slice(-2),
    d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d],
    // Punkt auf der letzten Strecke, k Felder vor dem Ziel und q daneben
    bei = (k, q = 0) => `${b[0] - e[0] * k - e[1] * q} ${b[1] - e[1] * k + e[0] * q}`,
    weg = `M${punkte
      .slice(0, -1)
      .map((p) => p.join(' '))
      .join('L')}L${bei(0.58)}`;
  return (
    `<g class="${art}"><path class="saum" pathLength="1" d="${weg}"/><path class="linie" pathLength="1" d="${weg}"/>` +
    `<path class="spitze" d="M${bei(0.18)}L${bei(0.6, 0.25)}L${bei(0.6, -0.25)}z"/></g>`
  );
}

// Zeichnet die Stellung g. Was o enthalten kann:
//   wahl     Feld der Figur, um die es geht
//   zeig     Feld, auf das getippt werden soll
//   falsch   falsch getipptes Feld, sperre die Figur, die dort im Weg steht
//   weit     ganze Umgebung zeigen
//   felder   Felder, zwischen denen zu wählen ist
//   rand     so viele Felder der Umgebung sind auch in der Nähe zu sehen, sonst ein halbes
//   loesung  {von, nach, weg}: Doppelgänger vor dem Brett und Pfeil zum Ziel
//   bedroht  Felder, die statt der Pfeilziele eingekreist sind
//   pfeile   mehrere davon, dazu springer und art: '' eigener Zug, 'rot' schlechter Zug, 'gegner' Antwort darauf
export function zeigeLernbrett(el, g, o, tippe) {
  const { n } = g.f,
    { loesung } = o,
    pfeile = o.pfeile ?? (loesung ? [loesung] : []),
    start = pfeile.map(({ nach, weg }) => ort(n, nach).map((x, i) => x - weg[i]));
  if (gebaut !== g || !el.firstChild) baue(el, g, tippe);
  for (const z of zellen) {
    let k = z.grund;
    const i = start.findIndex((p) => p.join() === z.ort);
    if (!z.rand && (o.wahl === z.s || pfeile.some((p) => p.von === z.s && p.art !== 'gegner')))
      k += ' wahl';
    if (i >= 0 && z.rand) k += pfeile[i].art === 'gegner' ? ' doppel' : ' wahl doppel';
    if (!z.rand && (o.zeig === z.s || o.felder?.includes(z.s))) k += ' rat nach';
    if (!z.rand && o.falsch === z.s) k += ' statt';
    if (!z.rand && o.sperre === z.s) k += ' sperre';
    if (!z.rand && (o.bedroht ?? pfeile.filter((p) => !p.art).map((p) => p.nach)).includes(z.s))
      k += ' trifft';
    z.el.className = k;
  }
  const welt = el.firstChild;
  welt.style.transform = verschiebe(n, ausschnitt(n, o.weit, start, o.rand));
  welt.classList.toggle('nah', !o.weit && !o.rand && !pfeile.length);
  welt.lastChild.innerHTML = pfeile
    .map((p, i) => pfeil(start[i], p.weg, p.springer ?? Math.abs(g.b[p.von]) === 2, p.art))
    .join('');
}

// Lässt den Pfeil noch einmal laufen
export function wiederholePfeil(el) {
  const svg = el.querySelector('.lernpfeil');
  svg.replaceChildren(...svg.cloneNode(true).childNodes);
}
