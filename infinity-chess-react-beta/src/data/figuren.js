// Formen der Figuren als SVG auf 48 × 48, je Satz Bauer, Springer, Läufer, Turm, Dame.
// Klassen: au Augen, um Umriss als Fläche. Alles andere hat die Farbe der Seite und einen Strich darum.
const auge = (...p) =>
  p.map(([x, y, r = 2.1]) => `<circle class="au" cx="${x}" cy="${y}" r="${r}"/>`).join('');
const kreis = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const form = (d) => `<path d="${d}"/>`;
const linie = (d) => `<path d="${d}" fill="none"/>`;

const FUSS = form('M10 43h28v-3q0-4-4-4H14q-4 0-4 4z');
const KLOTZ = form('M11 43h26v-6H11z');
const SOCKEL = form('M10 43h28v-3l-4-3H14l-4 3z');

const ORIGINAL = [
  form('M16 36q6-6 4-12h8q-2 6 4 12z') + kreis(24, 17, 9) + auge([21, 17], [27, 17]),
  form('M14 36q0-9 8-14l-7 3q-4 1-5-3l8-11 1-6 5 4q13 2 13 18 0 5-3 9z') +
    linie('M27 14q5 4 5 13') +
    auge([20, 15.5]),
  form('M16 36q4-4 3-7-6-4-6-10 0-8 11-15 11 7 11 15 0 6-6 10-1 3 3 7z') +
    linie('M29 9l-5 7') +
    auge([20, 22], [27, 22]),
  form('M14 36l2-17h-3V8h5v4h4V8h4v4h4V8h5v11h-3l2 17z') +
    linie('M16 19h16') +
    auge([21, 25], [27, 25]),
  form('M13 36L9 14l8 8 7-12 7 12 8-8-4 22z') +
    kreis(9, 12, 3) +
    kreis(24, 8, 3) +
    kreis(39, 12, 3) +
    auge([21, 29], [27, 29]),
].map((f) => f + FUSS);

const KANTEN = [
  form('M16 37l5-14h6l5 14z') + form('M24 7l9 9-9 9-9-9z'),
  form('M15 37l6-13-8 2-4-5 9-11 2-6 6 5 8 8 2 20z') + linie('M27 16l3 13'),
  form('M17 37l3-9-7-8L24 5l11 15-7 8 3 9z') + linie('M24 12v11M19.5 17.5h9'),
  form('M14 37V9h6v5h8V9h6v28z') + linie('M14 21h20'),
  form('M13 37L8 12l9 9 7-15 7 15 9-9-5 25z') + linie('M15 30h18'),
].map((f) => f + KLOTZ);

const TURNIER = [
  form('M15 37q6-4 6-14h-4v-3h3a7.5 7.5 0 1 1 8 0h3v3h-4q0 10 6 14z'),
  form('M15 37q0-8 8-13-5 0-8 3l-4-3q0-8 8-13l1-6 5 4q13 4 13 18 0 6-3 10z') +
    linie('M27 13q6 5 6 17') +
    auge([20, 16, 1.4]),
  form('M15 37q5-4 5-11h-3v-3h3q-5-4-4-9 2-4 8-7 6 3 8 7 1 5-4 9h3v3h-3q0 7 5 11z') +
    kreis(24, 5, 2.4) +
    linie('M24 11v8M20.5 14.5h7'),
  form('M14 37l3-4V20l-3-4V8h5v3h3V8h4v3h3V8h5v8l-3 4v13l3 4z') + linie('M17 20h14M17 33h14'),
  form('M14 37q5-5 4-11L9 12l8 4 2-8 5 7 5-7 2 8 8-4-9 14q-1 6 4 11z') +
    kreis(24, 7, 2.6) +
    linie('M18 26h12'),
].map((f) => f + SOCKEL);

// Turm, Dame und Läufer sind derselbe Katzenkopf, darüber sitzt, woran man die Figur erkennt
const kopf = (hut) =>
  form('M17 32l-3 4h20l-3-4z') +
  form(hut) +
  form('M13 24l1-9 6 4h8l6-4 1 9q1 10-11 10T13 24z') +
  linie('M22.5 29q1.5 1.5 3 0M5 24l6 1M5 29l6-1M43 24l-6 1M43 29l-6-1') +
  auge([20, 24], [28, 24]);
const KATZEN = [
  form('M17 30l-3 6h20l-3-6z') +
    form('M14 21l1-9 6 4h6l6-4 1 9q1 11-10 11t-10-11z') +
    linie('M22.5 26.5q1.5 1.5 3 0M6 21l6 1M6 27l6-1M42 21l-6 1M42 27l-6-1') +
    auge([20, 21], [28, 21]),
  form('M14 36q0-8 7-12l-8 1q-5-1-3-6l5-7-1-9 7 5 6-1 5-4 1 8q6 6 5 15 0 5-3 10z') +
    linie('M28 14q5 5 4 14M4 18l6 1M4 24l6-1') +
    auge([18, 16]),
  kopf('M18 17q-1-8 6-14 7 6 6 14z') + linie('M24 7v8M21 11h6'),
  kopf('M17 19V5h4v3h1.5V5h3v3H27V5h4v14z'),
  kopf('M17 19L13 5l6 5 5-7 5 7 6-5-4 14z'),
].map((f) => f + FUSS);

// Zeichnung aus Kästchen: x Figur, e Auge. Der Umriss sind die freien Kästchen direkt daneben.
function pixel(bild) {
  const zeilen = bild.split('/'),
    voll = (z, s) => 'xe'.includes(zeilen[z]?.[s] || '.'),
    ort = (z, s) => `M${3 + s * 3.5} ${5 + z * 3.5}`,
    teile = { um: '', x: '', au: '' };
  for (let z = 0; z <= zeilen.length; z++)
    for (let s = 0; s < 12; s++) {
      // Etwas breiter als ein Kästchen, sonst schimmert zwischen ihnen das Brett durch
      const d = ort(z, s) + 'h3.6v3.6h-3.6z';
      if (voll(z, s)) {
        teile.x += d;
        if (zeilen[z][s] === 'e') teile.au += d;
      } else if (voll(z - 1, s) || voll(z + 1, s) || voll(z, s - 1) || voll(z, s + 1))
        teile.um += d;
    }
  return `<path stroke="none" d="${teile.x}"/><path class="um" d="${teile.um}"/><path class="au" d="${teile.au}"/>`;
}
const PIXEL = [
  '///.....xx/....xxxx/....exxe/....xxxx/.....xx/....xxxx/...xxxxxx/...xxxxxx',
  '/.....x/....xxxx/...xxxxxx/..xexxxxxx/..xxxxxxxx/...x.xxxxx/....xxxxx/...xxxxxx/..xxxxxxxx/..xxxxxxxx',
  '/.....xx/....xx.x/...xxx.xx/...xx.xxx/...xexxex/...xxxxxx/....xxxx/....xxxx/...xxxxxx/..xxxxxxxx',
  '/..xx.xx.xx/..xx.xx.xx/..xxxxxxxx/...xxxxxx/...xexxex/...xxxxxx/...xxxxxx/...xxxxxx/..xxxxxxxx/..xxxxxxxx',
  '/.x...xx...x/.xx..xx..xx/.xx.xxxx.xx/.xxxxxxxxxx/.xxxxxxxxxx/..xxexxexx/..xxxxxxxx/...xxxxxx/..xxxxxxxx/..xxxxxxxx',
].map(pixel);

// Die Namen sind die ids aus data/shop.js
export const FIGUREN = {
  original: ORIGINAL,
  kanten: KANTEN,
  pixel: PIXEL,
  turnier: TURNIER,
  katzen: KATZEN,
};
