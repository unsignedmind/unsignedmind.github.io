// Gemeinsame Hülle für Übungen und Strategie-Lektionen: Kopf, Punkte, Brett, Text und Knöpfe
import { useRef, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import type { Textpaar } from './text.ts';

export interface Knopf {
  tu: string; // Name des Knopfs, mit demselben behält er den Fokus
  text: ReactNode;
  klasse?: 'haupt' | 'figurwahl';
  zurUeberschrift?: boolean; // danach geht es mit der nächsten Aufgabe weiter
  tut(): void;
}

export const Sprechblase = ({ text: [titel, satz] }: { text: Textpaar }) => (
  <div className="blase">
    <b>{titel}</b>
    {satz}
  </div>
);

export const Frage = ({ text: [titel, satz] }: { text: Textpaar }) => (
  <>
    <h2>{titel}</h2>
    <p>{satz}</p>
  </>
);

export interface Rahmeninhalt {
  klasse?: string;
  titel: string;
  unterzeile?: string;
  punkte?: { zahl: number; i: number };
  mitte?: ReactNode;
  text?: ReactNode;
  unten?: ReactNode;
  knoepfe: readonly Knopf[];
}

// art ist der Vorsatz der ids
export function Lektionsrahmen({
  art,
  klasse,
  titel,
  unterzeile,
  punkte,
  mitte,
  text,
  unten,
  knoepfe,
}: Rahmeninhalt & { art: 'ue' | 'st' }) {
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  const druecke = (k: Knopf) => {
    if (!k.zurUeberschrift) return k.tut();
    // Erst zeichnen, damit Screenreader die neue Überschrift vorlesen
    flushSync(k.tut);
    ueberschrift.current?.focus({ preventScroll: true });
  };
  return (
    <Bildschirm route={art === 'ue' ? 'uebung' : 'lektion'} klasse={klasse}>
      <Kopf titel={titel} unterzeile={unterzeile} titelId={art + 'titel'} ref={ueberschrift} />
      {punkte && (
        <div id={art + 'punkte'} aria-hidden="true">
          {Array.from({ length: punkte.zahl }, (_, k) => (
            <i key={k} className={k < punkte.i ? 'an' : k === punkte.i ? 'jetzt' : ''} />
          ))}
        </div>
      )}
      {mitte}
      <div id={art + 'text'} role="status" hidden={!text}>
        {text}
      </div>
      {unten}
      <div id={art + 'knoepfe'}>
        {knoepfe.map((k) => (
          <button
            key={k.tu}
            type="button"
            className={'knopf' + (k.klasse ? ' ' + k.klasse : '')}
            data-tu={k.tu}
            onClick={() => druecke(k)}
          >
            {k.text}
          </button>
        ))}
      </div>
    </Bildschirm>
  );
}
