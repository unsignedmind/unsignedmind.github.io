// Geschaffte Lektionen und Bestwerte im Blicktraining auf diesem Gerät oder im Online-Konto
import { baueSpeicherstand, istObjekt, istZahl, SCHLUESSEL } from '../state/speicher.ts';
import type { Groesse } from '../state/typen.ts';

export interface Lernstand {
  readonly fertig: readonly string[];
  readonly best: Readonly<Record<string, number>>; // längste Serie je Trainingsart
  readonly brett: Groesse;
}

// Nummer der Figur, 0 steht für gemischt, oder das Strategie-Training
type Trainingsart = number | 'strategie';

const ersatz = (): Lernstand => ({ fertig: [], best: {}, brett: 5 });

export const lernstand = baueSpeicherstand<Lernstand>({
  schluessel: SCHLUESSEL.lernen,
  ersatz,
  pruefe: (x) =>
    istObjekt(x)
      ? {
          ...x,
          fertig: Array.isArray(x.fertig) ? x.fertig.filter((y) => typeof y === 'string') : [],
          best: istObjekt(x.best)
            ? (Object.fromEntries(
                Object.entries(x.best).filter(([, y]) => istZahl(y)),
              ) as Lernstand['best'])
            : {},
          brett: x.brett === 6 || x.brett === 7 ? x.brett : 5,
        }
      : null,
  jeKonto: true,
});

export const istFertig = (id: string, s = lernstand.lies()): boolean => s.fertig.includes(id);

export const merkeFertig = (id: string): void =>
  void lernstand.aendere((s) => (istFertig(id, s) ? s : { ...s, fertig: [...s.fertig, id] }));

export const bestwert = (art: Trainingsart, s = lernstand.lies()): number => s.best[art] || 0;

// Ohne das Strategie-Training, für den Erfolg „Scharfer Blick“ zählt nur das Blicktraining
export const besterBlick = (s = lernstand.lies()): number =>
  Math.max(0, ...Object.entries(s.best).map(([art, serie]) => (art === 'strategie' ? 0 : serie)));

export const merkeSerie = (art: Trainingsart, serie: number): void =>
  void lernstand.aendere((s) =>
    serie <= bestwert(art, s) ? s : { ...s, best: { ...s.best, [art]: serie } },
  );

export const waehleTrainingsbrett = (n: Groesse): void =>
  void lernstand.aendere((s) => ({ ...s, brett: n }));
