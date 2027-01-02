import { L, NAME } from '../../i18n/sprache.ts';
import { bestwert, lernstand, waehleTrainingsbrett } from '../../stand/lernen.ts';
import { useStand } from '../../state/hooks.ts';
import type { Groesse } from '../../state/typen.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Kachel } from './Kachel.tsx';
import { starteBlicktraining } from './uebung.ts';

const GROESSEN: readonly Groesse[] = [5, 6, 7];
const ARTEN = [2, 3, 4, 5, 1, 0]; // 0 steht für gemischt

export function TrainingSchirm() {
  const stand = useStand(lernstand, (w) => w);
  return (
    <Bildschirm route="training">
      <Kopf titel={L('Blicktraining', 'Edge training')} />
      <p className="leise mittig">
        {L(
          'Finde den Schlag über den Rand, deinen oder den des Gegners. Ein Fehler beendet die Serie.',
          "Find the capture across the edge, yours or your opponent's. One mistake ends your streak.",
        )}
      </p>
      <div
        className="seg"
        id="trainingsbrett"
        role="group"
        aria-label={L('Brettgröße', 'Board size')}
      >
        {GROESSEN.map((n) => (
          <button
            key={n}
            type="button"
            data-n={n}
            aria-pressed={n === stand.brett}
            onClick={() => waehleTrainingsbrett(n)}
          >
            {`${n} × ${n}`}
          </button>
        ))}
      </div>
      <div className="kacheln" id="trainings">
        {ARTEN.map((t) => {
          const best = bestwert(t, stand);
          return (
            <Kachel
              key={t}
              data-art={t}
              bild={
                t ? (
                  <Figur t={t} p={0} />
                ) : (
                  <span className="paar">
                    <Figur t={2} p={0} />
                    <Figur t={3} p={1} />
                  </span>
                )
              }
              titel={t ? NAME[t] : L('Gemischt', 'Mixed')}
              unterzeile={
                best
                  ? L(`Bestwert ${best}`, `Best ${best}`)
                  : L('noch nicht geübt', 'not tried yet')
              }
              aufTipp={() => starteBlicktraining(t)}
            />
          );
        })}
      </div>
    </Bildschirm>
  );
}
