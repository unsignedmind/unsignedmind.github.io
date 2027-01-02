import {
  Fragment,
  memo,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { koordAn } from '../../state/abfragen.ts';
import { useLager } from '../../state/hooks.ts';
import { vorliebenLager } from '../../state/partie.ts';
import type { Bewegung, Stellung } from '../../state/typen.ts';
import { Figur, figurProps } from '../Figur.tsx';
import { randreihen, zellen, type Marken } from './zellen.ts';

export interface BrettProps {
  g: Stellung;
  marken: Marken;
  bewegung: Bewegung | null;
  aufTipp?(s: number): void;
}

interface ZelleProps {
  s: number;
  rand: boolean;
  klasse: string;
  figur: number;
  name: string;
  ort: string;
  nr: number; // der laufenden Bewegung, 0 ohne
  x?: string;
  y?: string;
  opfer: number;
  tippe(s: number): void;
}

const Zelle = memo(function Zelle({
  s,
  rand,
  klasse,
  figur,
  name,
  ort,
  nr,
  x,
  y,
  opfer,
  tippe,
}: ZelleProps) {
  const inhalt = (
    <div className="in">
      {/* Der key startet die Animation auch dann neu, wenn wieder auf dasselbe Feld gezogen wird */}
      {figur !== 0 && <Figur key={nr} {...figurProps(figur)} />}
      {opfer !== 0 && <Figur key={'opfer' + nr} {...figurProps(opfer)} klasse="opfer" />}
    </div>
  );
  const style = { gridArea: ort, '--x': x, '--y': y } as CSSProperties;
  const gemeinsam = { className: klasse, style, onClick: () => tippe(s) };
  return rand ? (
    <div {...gemeinsam} aria-hidden="true">
      {inhalt}
    </div>
  ) : (
    <button type="button" {...gemeinsam} aria-label={name}>
      {inhalt}
    </button>
  );
});

// Brett: Felder plus blasser Rahmen mit der jeweils gegenüberliegenden Seite. weit zeigt drei Felder über jeden Rand hinaus.
export function Brett({
  g,
  marken,
  bewegung,
  aufTipp,
  weit = false,
  kneift = false, // Zoom mit zwei Fingern, der animiert selbst
  ref,
}: BrettProps & { weit?: boolean; kneift?: boolean; ref?: Ref<HTMLDivElement> }) {
  const koord = useLager(vorliebenLager, (z) => koordAn(z.v));
  const feld = g.f.k;
  const nr = bewegung?.nr ?? 0;

  // Was zuletzt aufgebaut war. Daraus folgt, ob der Zoom animiert und welche Bewegung schon gelaufen ist: Ein neu
  // aufgebautes Brett spielt sie nicht noch einmal ab.
  const [stand, setzeStand] = useState({ feld, weit, koord, kneift, nr, gelaufen: nr, zoom: '' });
  const neuGebaut = stand.feld !== feld || stand.weit !== weit || stand.koord !== koord;
  if (neuGebaut || stand.kneift !== kneift || stand.nr !== nr) {
    const animiert = !kneift && !stand.kneift && stand.feld === feld && stand.weit !== weit;
    setzeStand({
      feld,
      weit,
      koord,
      kneift,
      nr,
      gelaufen: neuGebaut ? stand.nr : stand.gelaufen,
      zoom: animiert
        ? weit
          ? ' raus'
          : ' rein'
        : neuGebaut || stand.kneift !== kneift
          ? ''
          : stand.zoom,
    });
  }

  const aktuell = useRef(aufTipp);
  useLayoutEffect(() => {
    aktuell.current = aufTipp;
  });
  const [tippe] = useState(() => (s: number) => aktuell.current?.(s));

  const n = g.f.n;
  const u = randreihen(weit);
  const spur = weit
    ? `repeat(${n + 2 * u},minmax(0,1fr))`
    : `0.5fr repeat(${n},minmax(0,1fr)) 0.5fr`;
  const laeuft = bewegung && nr !== stand.gelaufen ? bewegung : null;

  return (
    <div
      id="brett"
      ref={ref}
      className={'n' + n + (weit ? ' weit' : '') + stand.zoom}
      style={{ gridTemplateRows: spur, gridTemplateColumns: spur }}
    >
      <Fragment key={`${feld} ${weit} ${koord}`}>
        {zellen(g, marken, weit).map(({ r, c, klasse, ...z }) => {
          const b = laeuft && !z.rand && laeuft.to === z.s ? laeuft : null;
          return (
            <Zelle
              key={`${r},${c}`}
              {...z}
              klasse={klasse + (b ? (b.d ? ' zieht' : ' neu') + (b.lang ? ' lang' : '') : '')}
              ort={`${r + u + 1}/${c + u + 1}`}
              nr={b ? b.nr : 0}
              x={b?.d ? -b.d[1] * 116 + '%' : undefined}
              y={b?.d ? -b.d[0] * 116 + '%' : undefined}
              opfer={b?.opfer ?? 0}
              tippe={tippe}
            />
          );
        })}
        {koord &&
          Array.from({ length: n }, (_, i) => (
            <Fragment key={i}>
              <span
                className="ko zeile"
                style={{ gridArea: `${i + u + 1}/${u}` }}
                aria-hidden="true"
              >
                {n - i}
              </span>
              <span
                className="ko spalte"
                style={{ gridArea: `${n + u + 1}/${i + u + 1}` }}
                aria-hidden="true"
              >
                {'abcdefg'[i]}
              </span>
            </Fragment>
          ))}
        {weit && (
          <i className="innen" style={{ gridArea: `${u + 1}/${u + 1}/span ${n}/span ${n}` }} />
        )}
      </Fragment>
    </div>
  );
}
