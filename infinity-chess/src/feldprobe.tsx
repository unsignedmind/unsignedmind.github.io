// Spielfeld in vielen Zuständen, ohne laufende Partie. Nur in der Entwicklung unter /?feldprobe oder /?feldprobe=weit
import { useState } from 'react';
import * as engine from './engine/index.js';
import { routeLager } from './state/route.ts';
import { naechsteNr, wuerfleKonfetti } from './state/bewegung.ts';
import type { Bewegung, Stellung } from './state/typen.ts';
import type { Marken, Vorschau } from './ui/brett/zellen.ts';
import { Overlay } from './ui/feld/Overlay.tsx';
import { Spielfeld, type SpielfeldProps } from './ui/feld/Spielfeld.tsx';
import type { Aktionsliste } from './ui/feld/typen.ts';
import { Figur } from './ui/Figur.tsx';
import { Pfad } from './ui/Svg.tsx';

const aus = (n: number, text: string, l?: number[], p?: number[]): Stellung =>
  engine.stellung(engine.feld(n, l, p), engine.liesFiguren(text));

const FUENF = aus(5, '1Bn4P1r2bP1P1Rpp3N1');
const SECHS = aus(6, '1n2r3b4p2p6P2P3B1RN2', [14, 21], [8, 27]);
const SIEBEN = aus(7, '1n1q1b2p2p2p14r6P2P1P5R3B1Q1N7');

const tut = () => {};
const AKTIONEN: Aktionsliste = [
  { id: 'zoom', text: 'Übersicht', tut },
  { id: 'zurueck', text: 'Zurück', tut },
  { id: 'tipp', text: 'Tipp', haupt: true, tut },
  { id: 'aufgeben', text: 'Aufgeben', tut },
  { id: 'remis', text: 'Remis', zu: true, tut },
];

const ziele = (g: Stellung, s: number) =>
  new Set(
    engine
      .zuege(g)
      .filter((m) => m.from === s)
      .map((m) => m.to),
  );
const eigene = (g: Stellung, art: number) => g.b.indexOf(art);

// Wie in der Partie: Dame zur Ansicht auf Feld s
function vorschau(g: Stellung, s: number, t: number): Vorschau {
  const h = { ...g, b: g.b.with(s, t) };
  const schlag = new Set<number>();
  const deckt = new Set<number>();
  engine.ziele(h, s, (z) => {
    if (z !== s) (h.b[z] > 0 ? deckt : schlag).add(z);
  });
  return { g: h, feld: s, schlag, zug: new Set(), deckt };
}

interface Probe {
  g: Stellung;
  marken?: Marken;
  weit?: boolean;
  mehr?: Partial<SpielfeldProps>;
}
const PROBEN: Record<string, () => Probe> = {
  fuenf: () => ({ g: FUENF, marken: { letzt: { from: 7, to: 12 } } }),
  sechs: () => ({ g: SECHS }),
  sieben: () => ({ g: SIEBEN, marken: { droht: new Set([eigene(SIEBEN, 1)]) } }),
  wahl: () => {
    const s = eigene(FUENF, 4);
    return { g: FUENF, marken: { wahl: s, ziel: ziele(FUENF, s) } };
  },
  blick: () => ({ g: FUENF, marken: { blick: eigene(FUENF, -4) } }),
  bauernblick: () => ({ g: FUENF, marken: { blick: eigene(FUENF, -1) } }),
  rat: () => ({ g: FUENF, marken: { rat: { from: 17, to: 12 }, statt: [7, 1] } }),
  probe: () => {
    const v = vorschau(FUENF, 0, 5);
    return { g: v.g, marken: { probe: v } };
  },
  verdeckt: () => ({ g: FUENF, marken: { versteckt: 1 } }),
  weit: () => ({ g: FUENF, weit: true }),
  'weit-wahl': () => {
    const s = eigene(SECHS, 4);
    return { g: SECHS, weit: true, marken: { wahl: s, ziel: ziele(SECHS, s) } };
  },
  'weit-blick': () => ({ g: SIEBEN, weit: true, marken: { blick: eigene(SIEBEN, -5) } }),
  'weit-probe': () => {
    const v = vorschau(FUENF, 0, 5);
    return { g: v.g, weit: true, marken: { probe: v } };
  },
  blase: () => ({
    g: FUENF,
    mehr: {
      blase: {
        titel: 'Schau dir deinen Turm an',
        text: 'Er kann mit einem Zug etwas schlagen. Siehst du, wie?',
        fuss: 'Denkanstoß',
        knopf: 'tipp',
        zu: tut,
      },
    },
  }),
  overlay: () => ({
    g: FUENF,
    mehr: {
      overlay: (
        <Overlay
          klasse="sieg"
          bild={<Figur t={5} p={0} />}
          titel="Gewonnen!"
          text="Der Bot hat nur noch eine Figur."
          knoepfe={[
            { text: 'Nochmal', haupt: true, tut },
            { text: 'Rückblick', tut },
          ]}
          konfetti={wuerfleKonfetti()}
        />
      ),
    },
  }),
};

const NAMEN = Object.keys(PROBEN);
const erste = new URLSearchParams(location.search).get('feldprobe') || NAMEN[0];
routeLager.setze({ route: 'partie', nr: 1 });

export function Feldprobe() {
  const [name, setzeName] = useState(Object.hasOwn(PROBEN, erste) ? erste : NAMEN[0]);
  const [probe, setzeProbe] = useState(() => PROBEN[name]());
  const [weit, setzeWeit] = useState(!!probe.weit);
  const [bewegung, setzeBewegung] = useState<Bewegung | null>(null);
  const { g, marken = {}, mehr } = probe;
  return (
    <>
      <p>
        {NAMEN.map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={x === name}
            onClick={() => {
              const neu = PROBEN[x]();
              setzeName(x);
              setzeProbe(neu);
              setzeWeit(!!neu.weit);
              setzeBewegung(null);
            }}
          >
            {x}
          </button>
        ))}
      </p>
      <Spielfeld
        titel="Feldprobe"
        unterzeile={name}
        kopfknopf={
          <button type="button" className="rund" id="mehr" aria-label="Optionen">
            <Pfad d="M4 7h16M4 17h16" />
          </button>
        }
        brett={{
          g,
          marken,
          bewegung,
          // Ein Tipp auf eine Figur lässt sie dort ankommen
          aufTipp: (s) => {
            if (g.b[s]) setzeBewegung({ nr: naechsteNr(), to: s, d: [1, 1] });
          },
        }}
        zoom={{
          laeuft: true,
          darf: name !== 'sechs',
          an: weit,
          setze: setzeWeit,
          gesperrt: ['Rauszoomen ist hier aus', 'Nur in der Feldprobe'],
        }}
        seiten={[
          { q: 0, g, name: 'Du', dran: true, weg: [1, 1] },
          {
            q: 1,
            g,
            name: 'Bot',
            dran: false,
            weg: [1, 2, 3, 4, 1, 1, 1, 1],
            gesichtVon: {
              sp: 1,
              art: 'klassisch',
              n: 5,
              elo: 800,
              start: 0,
              zeit: 0,
              hilfe: false,
            },
          },
        ]}
        meldung={['Du bist am Zug', 'Tippe auf eine Figur']}
        blase={null}
        aktionen={AKTIONEN.map((a) =>
          a && a.id === 'zoom'
            ? { ...a, symbol: weit ? 'zoomrein' : 'zoom', tut: () => setzeWeit(!weit) }
            : a,
        )}
        {...mehr}
      />
    </>
  );
}
