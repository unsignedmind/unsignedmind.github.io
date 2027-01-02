// Bildschirm mit dem Brett, gemeinsam für Partie, Rückblick und Tagesrätsel. Was er zeigt, kommt fertig von dort.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLager } from '../../state/hooks.ts';
import { routeLager, type Route } from '../../state/route.ts';
import { Brett, type BrettProps } from '../brett/Brett.tsx';
import { Bildschirm } from '../rahmen/Bildschirm.tsx';
import { Kopf } from '../rahmen/Kopf.tsx';
import { Aktionsleiste } from './Aktionsleiste.tsx';
import { Blase } from './Blase.tsx';
import { FeldStehtSchon } from './kontext.ts';
import { Seite } from './Seite.tsx';
import type { Aktion, Aktionsliste, BlasenInhalt, Meldung, SeiteProps } from './typen.ts';
import { useKneifen } from './useKneifen.ts';

export interface SpielfeldProps {
  titel: string;
  unterzeile: string;
  kopfknopf?: ReactNode; // rechts oben
  klasse?: string; // 'vorlauf', 'zweizeilig', 'ra', 'rb'
  brett: BrettProps;
  // Übersicht über den Rand hinaus, null wo es sie nicht gibt. gesperrt erscheint, wenn jemand es trotzdem versucht.
  zoom: {
    laeuft: boolean;
    darf: boolean;
    an: boolean;
    setze(an: boolean): void;
    gesperrt: Meldung;
  } | null;
  seiten: readonly [hell: SeiteProps, dunkel: SeiteProps];
  spruch?: string | null;
  overlay?: ReactNode;
  vor?: ReactNode; // #vorb und #uhr
  meldung: Meldung | null; // null blendet die Zeile aus
  lohn?: ReactNode; // #erfolgzeile und #lohn, direkt benachbart
  blase: BlasenInhalt | null;
  tafel?: ReactNode;
  aktionen: Aktionsliste;
}

const nichts = () => {};

export function Spielfeld({
  titel,
  unterzeile,
  kopfknopf,
  klasse = '',
  brett,
  zoom,
  seiten,
  spruch = null,
  overlay,
  vor,
  meldung,
  lohn,
  blase,
  tafel,
  aktionen,
}: SpielfeldProps) {
  const route = useLager(routeLager, (z) => z.route) as Route;
  const spielRef = useRef<HTMLDivElement>(null);
  const brettRef = useRef<HTMLDivElement>(null);
  const blaseRef = useRef<HTMLDivElement>(null);
  const leisteRef = useRef<HTMLDivElement>(null);
  const titelRef = useRef<HTMLHeadingElement>(null);
  const stehtSchon = useRef(false);
  useEffect(() => {
    stehtSchon.current = true;
    return () => {
      stehtSchon.current = false;
    };
  }, []);

  // Die Meldung „Rauszoomen ist hier aus“ steht, bis sich etwas anderes ändert
  const { g, marken } = brett;
  const lage = [g, meldung?.join('|'), marken.wahl, marken.blick, marken.probe?.feld];
  const [gesperrtBei, setzeGesperrtBei] = useState<readonly unknown[] | null>(null);
  const gesperrt = !!gesperrtBei && gesperrtBei.every((x, i) => x === lage[i]);
  const zeile = (gesperrt && zoom?.gesperrt) || meldung;

  const { kneifbar, kneift } = useKneifen(spielRef, brettRef, {
    n: g.f.n,
    laeuft: !!zoom?.laeuft,
    darf: !!zoom?.darf,
    an: !!zoom?.an,
    setze: zoom?.setze ?? nichts,
    aufGesperrt: () => setzeGesperrtBei(lage),
  });
  const weit = !!zoom && zoom.darf && zoom.laeuft && (zoom.an || kneift);

  const knoepfe = aktionen.filter((a): a is Aktion => !!a);
  const zeigtAuf = knoepfe.find((a) => a.id === blase?.knopf)?.id;
  const knopfDerBlase = () =>
    zeigtAuf ? leisteRef.current?.querySelector<HTMLElement>(`#${zeigtAuf}`) : null;
  // Die Spitze der Sprechblase. Bei jedem Zeichnen, denn Breite und Zahl der Knöpfe ändern sich.
  useLayoutEffect(() => {
    const ziel = knopfDerBlase()?.getBoundingClientRect();
    if (!ziel || !blaseRef.current) return;
    const mitte = ziel.left + ziel.width / 2 - blaseRef.current.getBoundingClientRect().left;
    blaseRef.current.style.setProperty('--zeig', mitte + 'px');
  });

  return (
    <FeldStehtSchon value={stehtSchon}>
      <Bildschirm route={route}>
        <Kopf
          titel={titel}
          unterzeile={unterzeile}
          titelId="feldtitel"
          rechts={kopfknopf}
          ref={titelRef}
        />
        <div
          id="spiel"
          ref={spielRef}
          className={['spiel', klasse, kneifbar && 'kneifbar', kneift && 'kneift']
            .filter(Boolean)
            .join(' ')}
        >
          <div className="gegner">
            <Seite {...seiten[1]} />
            <div id="spruch" role="status" hidden={!spruch}>
              <span>{spruch}</span>
            </div>
          </div>
          <div className="feld">
            <Brett {...brett} weit={weit} kneift={kneift} ref={brettRef} />
            {overlay}
          </div>
          <Seite {...seiten[0]} />
          {vor}
          <div id="status" role="status" hidden={!meldung}>
            {zeile && (
              <>
                <span>{zeile[0]}</span>
                {zeile[1] && <small>{zeile[1]}</small>}
              </>
            )}
          </div>
          {lohn}
          <Blase
            ref={blaseRef}
            blase={blase}
            zeigt={!!zeigtAuf}
            // Das Kreuz ist jetzt weg, die Tastatur macht beim Knopf der Blase weiter
            aufZu={() => (knopfDerBlase() ?? titelRef.current)?.focus({ preventScroll: true })}
          />
          {tafel && (
            <div className="tafel" id="tafel">
              {tafel}
            </div>
          )}
          <Aktionsleiste aktionen={knoepfe} ref={leisteRef} />
        </div>
      </Bildschirm>
    </FeldStehtSchon>
  );
}
