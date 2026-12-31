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

// Ausschnitt als [links, oben, Seitenlänge] in Feldern: nah wie in der Partie, weit alles, sonst Brett und Punkt p
function ausschnitt(n, weit, p) {
  if (!p) return weit ? [-WEIT, -WEIT, n + 2 * WEIT] : [-0.5, -0.5, n + 1];
  const von = (x) => Math.max(-WEIT, Math.min(-0.4, x - 0.4)),
    bis = (x) => Math.min(n + WEIT, Math.max(n + 0.4, x + 1.4)),
    seite = Math.max(...p.map((x) => bis(x) - von(x))),
    [oben, links] = p.map((x) =>
      Math.min(n + WEIT - seite, Math.max(-WEIT, (von(x) + bis(x) - seite) / 2)),
    );
  return [links, oben, seite];
}

function verschiebe(n, [links, oben, seite]) {
  const m = n + 2 * WEIT,
    um = (x) => ((m / 2 - (x + WEIT + seite / 2)) / m) * 100;
  return `scale(${m / seite}) translate(${um(links)}%, ${um(oben)}%)`;
}

// Pfeil von einem Feld zum anderen, beim Springer erst zwei geradeaus, dann eins zur Seite
function pfeil(von, [dr, dc], springer) {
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
    `<path class="saum" pathLength="1" d="${weg}"/><path class="linie" pathLength="1" d="${weg}"/>` +
    `<path class="spitze" d="M${bei(0.18)}L${bei(0.6, 0.25)}L${bei(0.6, -0.25)}z"/>`
  );
}

// Zeichnet die Stellung g. Was o enthalten kann:
//   wahl     Feld der Figur, um die es geht
//   zeig     Feld, auf das getippt werden soll
//   falsch   falsch getipptes Feld, sperre die Figur, die dort im Weg steht
//   weit     ganze Umgebung zeigen
//   loesung  {von, nach, weg}: Doppelgänger vor dem Brett und Pfeil zum Ziel
export function zeigeLernbrett(el, g, o, tippe) {
  const { n } = g.f,
    { loesung } = o;
  if (gebaut !== g) baue(el, g, tippe);
  const doppel = loesung && ort(n, loesung.nach).map((x, i) => x - loesung.weg[i]);
  for (const z of zellen) {
    let k = z.grund;
    if (!z.rand && (o.wahl === z.s || loesung?.von === z.s)) k += ' wahl';
    if (doppel && z.ort === doppel.join()) k += ' wahl doppel';
    if (!z.rand && o.zeig === z.s) k += ' rat nach';
    if (!z.rand && o.falsch === z.s) k += ' statt';
    if (!z.rand && o.sperre === z.s) k += ' sperre';
    if (!z.rand && loesung?.nach === z.s) k += ' trifft';
    z.el.className = k;
  }
  const welt = el.firstChild;
  welt.style.transform = verschiebe(n, ausschnitt(n, o.weit, doppel));
  welt.classList.toggle('nah', !o.weit && !loesung);
  welt.lastChild.innerHTML = doppel
    ? pfeil(doppel, loesung.weg, Math.abs(g.b[loesung.von]) === 2)
    : '';
}

// Lässt den Pfeil noch einmal laufen
export function wiederholePfeil(el) {
  const svg = el.querySelector('.lernpfeil');
  svg.replaceChildren(...svg.cloneNode(true).childNodes);
}
