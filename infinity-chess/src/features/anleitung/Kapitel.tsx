import { L } from '../../i18n/sprache.ts';
import { geheZu, type Route } from '../../router.ts';
import { Figur } from '../../ui/Figur.tsx';

const kapitel = (): readonly [route: Route, titel: string, unterzeile: string, figur: number][] => [
  [
    'regeln-basis',
    L('Grundregeln', 'Basics'),
    L('Aufstellen, ziehen, gewinnen', 'Setting up, moving, winning'),
    5,
  ],
  [
    'regeln-figuren',
    L('Figuren', 'Pieces'),
    L('Wie sie ziehen und schlagen', 'How they move and capture'),
    2,
  ],
  ['regeln-modi', L('Modi', 'Modes'), L('Fünf Spielarten im Überblick', 'Five ways to play'), 4],
  [
    'regeln-hilfen',
    L('Coach und Zeit', 'Coach and clock'),
    L('Tipps, Zeitlimit, Rückblick, Rätsel', 'Hints, time limit, review, puzzles'),
    3,
  ],
];

export const Kapitel = () => (
  <div id="kapitel">
    {kapitel().map(([route, titel, unterzeile, figur]) => (
      <button
        key={route}
        type="button"
        className="karte2"
        data-kap={route}
        onClick={() => geheZu(route)}
      >
        <span>
          <b>{titel}</b>
          <small>{unterzeile}</small>
        </span>
        <Figur t={figur} p={0} />
      </button>
    ))}
  </div>
);
