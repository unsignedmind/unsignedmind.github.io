import { useEffect, useRef } from 'react';
import { L } from '../../i18n/sprache.ts';
import { dialogLager, schliesse } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { mitAutofokus } from '../../ui/mitAutofokus.ts';
import { Pfad, SvgText } from '../../ui/Svg.tsx';
import { BILDER, BILDMASS, ICON } from './bilder.ts';
import {
  installLager,
  standort,
  system,
  waehleSystem,
  weiter,
  zeigeWeg,
  zurueck,
} from './installieren.ts';
import { SCHRITTE } from './schritte.ts';

export function InstallDialog() {
  const weg = useLager(installLager, (z) => z.weg);
  const nr = useLager(installLager, (z) => z.nr);
  const offen = useLager(dialogLager, (z) => !!z.offen.inst);
  const kopf = useRef<HTMLElement>(null);
  // Jeder Schritt beginnt oben. Nach dem Öffnen, denn der Fokus auf „Weiter“ kann nach unten rollen.
  useEffect(() => {
    const dialog = kopf.current?.parentElement;
    if (offen && dialog) dialog.scrollTop = 0;
  }, [offen, weg, nr]);

  const { schritt, anzahl, letzter, vorletzter, iphone } = standort({ weg, nr });
  const { titel, text, hilfe, zeichen, anders } = SCHRITTE[schritt]();
  const pc = system() === 'pc';
  return (
    <Dialog name="inst" titelId="instt">
      <header ref={kopf}>
        <h2 id="instt">{L('Als App installieren', 'Install as an app')}</h2>
        <button
          type="button"
          className="rund"
          id="instx"
          aria-label={L('Schließen', 'Close')}
          onClick={() => schliesse('inst')}
        >
          <Pfad d="M6 6l12 12M18 6L6 18" />
        </button>
      </header>
      <div id="instwahl" role="group" aria-label={L('Dein Handy', 'Your phone')} hidden={pc}>
        <button
          type="button"
          data-sys="ios"
          aria-pressed={iphone}
          onClick={() => waehleSystem('ios')}
        >
          iPhone
        </button>
        <button
          type="button"
          data-sys="android"
          aria-pressed={!iphone}
          onClick={() => waehleSystem('android')}
        >
          Android
        </button>
      </div>
      <div id="instbild">
        {/* Am Computer passt das Bild vom Handy nicht */}
        <SvgText viewBox={BILDMASS} inhalt={BILDER[pc ? 'direkt' : schritt]()} />
      </div>
      <div id="instschritt" aria-live="polite">
        <div id="instnr" hidden={['direkt', 'laeuft', 'fehlt'].includes(schritt)}>
          {letzter
            ? L('Fertig', 'Done')
            : L(`Schritt ${nr + 1} von ${anzahl}`, `Step ${nr + 1} of ${anzahl}`)}
        </div>
        <h3 id="insttitel">{titel}</h3>
        <p id="insttext" hidden={!text}>
          {text}
        </p>
        <div id="insthilfe" hidden={!hilfe}>
          <span>
            {hilfe}
            {zeichen && (
              <SvgText
                klasse="ic"
                viewBox="0 0 24 24"
                inhalt={ICON.teilen}
                beschriftung={L('Teilen-Zeichen', 'share icon')}
              />
            )}
          </span>
          <button
            type="button"
            className="knopf"
            id="instanders"
            hidden={!anders}
            onClick={() => anders && zeigeWeg(anders)}
          >
            {L('Zeig mir', 'Show me')}
          </button>
        </div>
      </div>
      <button
        type="button"
        className="knopf"
        id="instselbst"
        hidden={schritt !== 'direkt' || pc}
        onClick={() => zeigeWeg('android')}
      >
        {L('Klappt nicht? Zeig mir, wie es geht', 'Not working? Show me how')}
      </button>
      <div id="instknoepfe">
        <button
          type="button"
          className="knopf"
          id="instzurueck"
          hidden={nr === 0 || letzter}
          onClick={zurueck}
        >
          {L('Zurück', 'Back')}
        </button>
        <button
          type="button"
          className="knopf haupt"
          id="instweiter"
          ref={mitAutofokus}
          onClick={weiter}
        >
          {schritt === 'direkt'
            ? L('Jetzt installieren', 'Install now')
            : letzter
              ? L('Alles klar', 'Got it')
              : vorletzter
                ? L('Gemacht', 'Done')
                : L('Weiter', 'Next')}
        </button>
      </div>
    </Dialog>
  );
}
