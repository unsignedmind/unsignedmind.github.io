import { L } from '../../i18n/sprache.ts';
import { FASSUNG } from '../../lib/fassung.ts';
import type { Schritt } from './installieren.ts';

// Vereinfachte Handys für die Anleitung zum Installieren, als SVG in 354 × 290.
// Ring und Hand zeigen, wohin man tippt. Die Menüs heißen wie auf dem Gerät. Jedes Bild ist der Inhalt eines <svg>.
export const BILDMASS = '0 0 354 290';

export const ICON = {
  teilen: '<path d="M12 15V3M8 6.5L12 2.5l4 4M7.5 10H5v11h14V10h-2.5"/>',
  plus: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/>',
  handy: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7v7M9 11.5l3 3 3-3"/>',
  quer: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>',
  hoch: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/>',
  stern: '<path d="M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.8z"/>',
  kopie: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M4 15V6q0-2 2-2h9"/>',
  uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  tab: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9h16"/>',
  zurueck: '<path d="M15 5l-7 7 7 7"/>',
  zu: '<path d="M6 6l12 12M18 6L6 18"/>',
};

type Symbol = keyof typeof ICON;

const icon = (name: Symbol, x: number, y: number, s = 20): string =>
  `<g transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="#1d1d1f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</g>`;

const flaeche = (x: number, y: number, b: number, h: number, r: number, farbe: string): string =>
  `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${r}" fill="${farbe}"/>`;
const text = (x: number, y: number, inhalt: string, mehr = ''): string =>
  `<text x="${x}" y="${y}" font-size="15" fill="#1d1d1f" ${mehr}>${inhalt}</text>`;
const MITTE = 'text-anchor="middle"';
const FETT = 'font-weight="700"';
const appIcon = (x: number, y: number, s: number): string =>
  `<image href="app/icon-192.png" x="${x}" y="${y}" width="${s}" height="${s}" style="clip-path:inset(0 round ${s * 0.22}px)"/>`;

const ring = (x: number, y: number, b: number, h: number, r: number): string =>
  `<rect x="${x - 5}" y="${y - 5}" width="${b + 10}" height="${h + 10}" rx="${r + 5}" fill="none" stroke="#ffe14d" stroke-width="9"/>
   <rect x="${x - 4}" y="${y - 4}" width="${b + 8}" height="${h + 8}" rx="${r + 4}" fill="none" stroke="#b3003f" stroke-width="4"/>`;
const hand = (x: number, y: number): string =>
  // Fingerspitze
  `<path transform="translate(${x - 17} ${y - 3})" d="M12 33V8q0-5 5-5t5 5v16l14 3q7 1.5 6 9l-2 9q-1.5 8-9 8h-9q-5 0-8-4L4 38q-2-3 1-5t7 3z" fill="#ffe14d" stroke="#2a0619" stroke-width="3" stroke-linejoin="round"/>`;

// Handy mit Rahmen, der Bildschirm reicht von x 52 bis 302. inhalt wird am Bildschirm abgeschnitten, darueber nicht.
const handy = (
  y: number,
  hoehe: number,
  inhalt: string,
  darueber: string,
  grund = '#4a0d2e',
): string =>
  `<clipPath id="instschirm"><rect x="52" y="${y + 8}" width="250" height="${hoehe - 16}" rx="28"/></clipPath>
    ${flaeche(44, y, 266, hoehe, 36, '#2a0619')}
    <g clip-path="url(#instschirm)">${flaeche(52, y, 250, hoehe, 0, grund)}${inhalt}</g>${darueber}`;
const vonUnten = (inhalt: string, darueber: string, grund?: string): string =>
  handy(-40, 316, inhalt, darueber, grund);
const vonOben = (inhalt: string, darueber: string, grund?: string): string =>
  handy(14, 316, inhalt, darueber, grund);

// Die Startseite im Browser, y ist die Oberkante
function seite(y: number): string {
  let felder = '';
  for (let i = 0; i < 14; i++)
    felder += flaeche(
      52 + (i % 7) * 36,
      y + 42 + (i > 6 ? 36 : 0),
      36,
      36,
      0,
      ((i % 7) + (i > 6 ? 1 : 0)) % 2 ? '#ee7f9f' : '#ffc2d1',
    );
  return `<text x="177" y="${y + 26}" font-size="26" fill="#fff1f4" ${MITTE} style="font-family:'Lilita One',sans-serif">Infinity Chess</text>${felder}${flaeche(64, y + 130, 226, 52, 14, '#ffe14d')}`;
}
const dunkler = '<rect width="354" height="290" fill="#1d0311" opacity=".5"/>';
const zeile = (y: number, name: Symbol, inhalt: string, x: number, fett = false): string =>
  icon(name, x, y - 15) + text(x + 32, y, inhalt, fett ? FETT : '');
const rund = (x: number, y: number, name: Symbol): string =>
  flaeche(x, y, 42, 42, 21, '#fff') + icon(name, x + 10, y + 10, 22);

const safariLeiste = (): string =>
  rund(62, 212, 'zurueck') +
  flaeche(112, 212, 130, 42, 21, '#fff') +
  text(177, 237, 'github.io', MITTE) +
  rund(250, 212, 'quer');
const chromeLeiste = (): string =>
  flaeche(52, 22, 250, 56, 0, '#fff') +
  flaeche(64, 31, 182, 38, 19, '#eceaee') +
  text(80, 55, 'github.io') +
  icon('hoch', 258, 38, 24);

function startbildschirm(y: number): string {
  let apps = '';
  for (let i = 0; i < 12; i++) {
    const x = 67 + (i % 4) * 58,
      oben = y + Math.floor(i / 4) * 74;
    apps +=
      i === 5
        ? appIcon(x, oben, 46) +
          `<text x="${x + 23}" y="${oben + 64}" font-size="11" font-weight="600" fill="#fff" ${MITTE}>${FASSUNG.name}</text>`
        : `<rect x="${x}" y="${oben}" width="46" height="46" rx="12" fill="#fff" opacity=".4"/>`;
  }
  return apps;
}

export const BILDER: Readonly<Record<Schritt, () => string>> = {
  // Alle üblichen Stellen auf einmal, das Zeichen selbst groß in der Mitte
  teilen: () =>
    handy(
      8,
      274,
      flaeche(52, 16, 250, 50, 0, '#fff') +
        flaeche(104, 24, 146, 34, 17, '#eceaee') +
        text(177, 46, 'github.io', MITTE) +
        flaeche(52, 224, 250, 50, 0, '#fff') +
        icon('zurueck', 78, 238, 22) +
        icon('quer', 254, 238, 22) +
        icon('teilen', 72, 29, 22) +
        icon('teilen', 260, 29, 22) +
        icon('teilen', 166, 237, 22) +
        flaeche(130, 88, 94, 94, 26, '#fff') +
        icon('teilen', 145, 101, 64) +
        text(
          177,
          207,
          L('Suche dieses Zeichen', 'Look for this icon'),
          `${MITTE} ${FETT} style="fill:#fff1f4"`,
        ),
      ring(70, 28, 26, 26, 13) + ring(258, 28, 26, 26, 13) + ring(164, 236, 26, 26, 13),
    ),
  punkte: () => vonUnten(seite(8) + safariLeiste(), ring(250, 212, 42, 42, 21) + hand(271, 238)),
  menue: () =>
    vonUnten(
      seite(8) +
        dunkler +
        flaeche(114, 76, 180, 140, 20, '#fff') +
        zeile(107, 'teilen', L('Teilen', 'Share'), 128, true) +
        zeile(152, 'stern', L('Lesezeichen', 'Bookmarks'), 128) +
        zeile(196, 'tab', L('Neuer Tab', 'New Tab'), 128),
      ring(120, 81, 168, 42, 14) + hand(268, 110),
    ),
  home: () =>
    vonUnten(
      seite(8) +
        dunkler +
        flaeche(52, 34, 250, 260, 22, '#f4f2f6') +
        [0, 1, 2, 3].map((i) => flaeche(68 + i * 59, 50, 40, 40, 20, '#d5d2d8')).join('') +
        flaeche(62, 102, 230, 134, 14, '#fff') +
        text(76, 129, L('Kopieren', 'Copy')) +
        icon('kopie', 258, 114) +
        text(76, 171, L('Zur Leseliste', 'Add to Reading List')) +
        icon('uhr', 258, 156) +
        text(76, 214, L('Zum Home-Bildschirm', 'Add to Home Screen'), FETT) +
        icon('plus', 258, 199),
      ring(64, 187, 226, 44, 12) + hand(288, 218),
    ),
  hinzu: () =>
    vonUnten(
      seite(8) +
        dunkler +
        flaeche(52, 20, 250, 270, 22, '#f4f2f6') +
        flaeche(64, 34, 34, 34, 17, '#fff') +
        icon('zu', 72, 42, 18) +
        flaeche(186, 34, 104, 34, 17, '#0064d2') +
        `<text x="238" y="56" font-size="14" fill="#fff" ${MITTE} ${FETT}>${L('Hinzufügen', 'Add')}</text>` +
        flaeche(64, 118, 226, 62, 14, '#fff') +
        appIcon(76, 128, 42) +
        text(130, 154, FASSUNG.name, FETT) +
        flaeche(64, 192, 226, 48, 14, '#fff') +
        text(76, 221, L('Als Web-App öffnen', 'Open as Web App')) +
        flaeche(236, 203, 44, 26, 13, '#2f9e4f') +
        flaeche(257, 206, 20, 20, 10, '#fff'),
      ring(186, 34, 104, 34, 17) + hand(246, 62),
    ),
  fertigIos: () => vonUnten(startbildschirm(22), ring(125, 96, 46, 46, 12), '#7a4a8c'),
  punkteOben: () => vonOben(chromeLeiste() + seite(92), ring(253, 33, 34, 34, 17) + hand(270, 56)),
  start: () =>
    vonOben(
      chromeLeiste() +
        seite(92) +
        dunkler +
        flaeche(84, 28, 212, 232, 14, '#fff') +
        zeile(59, 'tab', L('Neuer Tab', 'New tab'), 98) +
        zeile(101, 'uhr', L('Verlauf', 'History'), 98) +
        icon('handy', 98, 134) +
        text(130, 141, L('Zum Startbildschirm', 'Add to'), FETT) +
        text(130, 159, L('hinzufügen', 'Home screen'), FETT) +
        zeile(199, 'teilen', L('Teilen', 'Share'), 98) +
        zeile(241, 'stern', L('Lesezeichen', 'Bookmarks'), 98),
      ring(90, 119, 204, 52, 10) + hand(276, 160),
    ),
  installieren: () =>
    vonOben(
      chromeLeiste() +
        seite(92) +
        dunkler +
        flaeche(66, 80, 222, 176, 24, '#fff') +
        text(
          84,
          113,
          L('App installieren', 'Install app'),
          'font-weight="600" style="font-size:18px"',
        ) +
        appIcon(84, 134, 44) +
        text(140, 161, FASSUNG.name) +
        text(134, 229, L('Abbrechen', 'Cancel'), `${MITTE} style="font-size:14px;fill:#0b57d0"`) +
        flaeche(180, 204, 102, 40, 20, '#0b57d0') +
        `<text x="231" y="229" font-size="14" fill="#fff" ${MITTE} ${FETT}>${L('Installieren', 'Install')}</text>`,
      ring(180, 204, 102, 40, 20) + hand(244, 236),
    ),
  fertigAndroid: () => vonOben(startbildschirm(48), ring(125, 122, 46, 46, 12), '#3f6b8a'),
  laeuft: () => BILDER.direkt(),
  // Die Liste aller Apps mit dem Suchfeld
  fehlt: () =>
    vonOben(
      flaeche(66, 38, 222, 40, 20, '#fff') +
        text(84, 63, FASSUNG.name) +
        `<g transform="translate(0 6)">${appIcon(154, 106, 46)}</g>` +
        `<text x="177" y="182" font-size="13" font-weight="600" fill="#fff" ${MITTE}>${FASSUNG.name}</text>`,
      ring(154, 112, 46, 46, 12),
      '#3f6b8a',
    ),
  direkt: () =>
    `${appIcon(107, 42, 140)}<text x="177" y="232" font-size="28" fill="#2a0619" ${MITTE} style="font-family:'Lilita One',sans-serif">Infinity Chess</text>`,
};
