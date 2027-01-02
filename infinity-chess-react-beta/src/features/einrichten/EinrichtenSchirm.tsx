import type { ReactNode } from 'react';
import { BOT_MIN, BOT_SCHRITT, botMax } from '../../data/botelo.js';
import { botVon } from '../../data/bots.js';
import { DU, L, MODI } from '../../i18n/sprache.ts';
import type { Ergebnis } from '../../lib/kronen.js';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { eloNach, eloStand, eloWerte } from '../../stand/elo.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import type { Groesse, Seite } from '../../state/typen.ts';
import { farbe, mitVorzeichen, stufenName } from '../../ui/beschriftung.ts';
import { ModusBild } from '../../ui/Figur.tsx';
import { Gesicht } from '../../ui/Gesicht.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Schalter } from '../../ui/Schalter.tsx';
import { lobbyLager } from '../lobby/ablauf.ts';
import { Meldung } from '../lobby/Meldung.tsx';
import {
  aendereSekunden,
  formularLager,
  istGewertet,
  mitZeitlimit,
  schickeFormularAb,
  setzeFormular,
  waehleGroesse,
  type Formular,
} from './einrichten.ts';

// Nebeneinander liegende Radioknöpfe
function Auswahl<T extends number>({
  name,
  titel,
  wert,
  werte,
  setze,
}: {
  name: string;
  titel: string;
  wert: T;
  werte: readonly { wert: T; id: string; text: ReactNode; textId?: string }[];
  setze(wert: T): void;
}) {
  return (
    <fieldset>
      <legend>{titel}</legend>
      <div className="seg">
        {werte.map((w) => (
          <label key={w.id}>
            <input
              type="radio"
              name={name}
              id={w.id}
              value={w.wert}
              checked={w.wert === wert}
              onChange={() => setze(w.wert)}
            />
            <span id={w.textId}>{w.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Regler für den Bot, der Bereich hängt vom Brett ab
function Gegnerwahl({ f }: { f: Formular }) {
  const { art, n, elo } = f;
  const bot = botVon({ sp: 1, elo });
  const stufe = stufenName({ art, n, elo });
  const max = botMax(art, n);
  return (
    <fieldset id="staerke" hidden={f.sp !== 1}>
      <legend>{L('Wer spielt gegen dich?', 'Who are you playing?')}</legend>
      <div className="block regler">
        <div className="gegenueber">
          <div id="botbild">
            <Gesicht o={{ sp: 1, elo }} />
          </div>
          <div>
            <b id="botname">{bot?.name}</b>{' '}
            <output id="eloname" htmlFor="elo">
              {`${elo} · ${stufe}`}
            </output>
            <p id="botsatz">{bot && L(...bot.satz)}</p>
          </div>
        </div>
        <input
          type="range"
          id="elo"
          min={BOT_MIN}
          max={max}
          step={BOT_SCHRITT}
          value={elo}
          aria-label={L('Elo des Bots', 'Bot Elo')}
          aria-valuetext={`${bot?.name}, ${elo}, ${stufe}`}
          onChange={(e) => setzeFormular({ elo: +e.target.value })}
        />
        <div className="enden" aria-hidden="true">
          <span id="elomin">{BOT_MIN}</span>
          <span id="elomax">{max}</span>
        </div>
      </div>
    </fieldset>
  );
}

// Die eigene Elo auf diesem Brett und was auf dem Spiel steht
function Wertung({ f }: { f: Formular }) {
  const { art, n, elo } = f;
  const werte = useStand(eloWerte, (w) => w);
  const eigene = eloStand({ art, n }, werte).elo;
  const um = (ausgang: Ergebnis) =>
    mitVorzeichen(eloNach({ art, n }, elo, ausgang, werte) - eigene);
  return (
    <div className="block" id="wertzeile" hidden={f.sp !== 1}>
      <Schalter
        id="gewertet"
        text={L('Gewertet', 'Rated')}
        klein={L(
          'Das Ergebnis ändert deine Elo. Ohne Coach, Rückgängig und Zeitlimit',
          'The result changes your Elo. No coach, undo or time limit',
        )}
        an={f.gewertet}
        setze={(gewertet) => setzeFormular({ gewertet })}
      />
      <p className="leise" id="eloeigen">
        {L(
          `Deine Elo in ${MODI[art][0]}, ${n} × ${n}: ${eigene}`,
          `Your Elo in ${MODI[art][0]}, ${n} × ${n}: ${eigene}`,
        )}
      </p>
      <p className="leise" id="einsatz" hidden={!f.gewertet}>
        {L(
          `Sieg ${um('s')}, Remis ${um('r')}, Niederlage ${um('n')}`,
          `Win ${um('s')}, draw ${um('r')}, loss ${um('n')}`,
        )}
      </p>
    </div>
  );
}

// Online zählt jede Partie, mit eigener Elo je Modus und Brett
function Onlinehinweis({ f: { art, n } }: { f: Formular }) {
  const { stand, werte } = useLager(anmeldungLager, (z) => z);
  return (
    <div className="block" id="onlinezeile">
      {!istOnlineVerfuegbar() ? (
        <p className="leise" role="status">
          {L(
            'Online-Partien gibt es in dieser Version noch nicht.',
            'This version does not have online games yet.',
          )}
        </p>
      ) : stand === 'angemeldet' ? (
        <p className="leise">
          {L(
            `Deine Online-Elo in ${MODI[art][0]}, ${n} × ${n}: ${eloStand({ art, n }, werte).elo}. Jede Online-Partie ist gewertet.`,
            `Your online Elo in ${MODI[art][0]}, ${n} × ${n}: ${eloStand({ art, n }, werte).elo}. Every online game is rated.`,
          )}
        </p>
      ) : (
        <p className="leise">
          {L(
            'Du lädst jemanden per Link oder Code ein. Dafür braucht ihr beide ein Konto.',
            'You invite someone with a link or a code. Both of you need an account.',
          )}
        </p>
      )}
    </div>
  );
}

const Zeitlimit = ({ f, zu }: { f: Formular; zu: boolean }) => (
  <div className="block" id="zeitzeile" hidden={zu}>
    <Schalter
      id="mitzeit"
      text={L('Zeitlimit', 'Time limit')}
      klein={
        f.sp === 3 && !f.mitzeit
          ? L(
              'Ohne Limit hat jeder einen Tag pro Zug, die Partie kann mehrere Tage dauern',
              'Without a limit each of you has one day per move, so a game can take several days',
            )
          : L(
              'Sekunden pro Zug, danach zieht der Zufall',
              'Seconds per move, then a random move is played',
            )
      }
      an={f.mitzeit}
      setze={(mitzeit) => setzeFormular({ mitzeit })}
    />
    <div id="sekunden" hidden={!f.mitzeit}>
      <button
        type="button"
        id="zm"
        aria-label={L('Weniger Zeit', 'Less time')}
        onClick={() => aendereSekunden(-1)}
      >
        −
      </button>
      <input
        id="sek"
        type="number"
        inputMode="numeric"
        min="3"
        max="300"
        value={f.sek}
        // Ein verstecktes Feld mit unzulässiger Zahl hielte sonst das Absenden auf, ohne dass der Browser sagt, warum
        disabled={!mitZeitlimit(f)}
        aria-label={L('Sekunden pro Zug', 'Seconds per move')}
        onChange={(e) => setzeFormular({ sek: e.target.value })}
      />
      <button
        type="button"
        id="zp"
        aria-label={L('Mehr Zeit', 'More time')}
        onClick={() => aendereSekunden(1)}
      >
        +
      </button>{' '}
      {L('Sekunden', 'seconds')}
    </div>
  </div>
);

export function EinrichtenSchirm() {
  const f = useLager(formularLager, (z) => z.f);
  const { arbeit, fehler } = useLager(lobbyLager, (z) => z);
  if (!f) return null;
  const zuZweit = f.sp === 2;
  const online = f.sp === 3;
  const gewertet = istGewertet(f);
  return (
    <Bildschirm route="einrichten">
      <Kopf titelId="eintitel" titel={MODI[f.art][0]} />
      <div id="einmodus">
        <ModusBild art={f.art} />
        <span>{MODI[f.art][1]}</span>
      </div>
      <form
        id="form"
        onSubmit={(e) => {
          e.preventDefault();
          schickeFormularAb();
        }}
      >
        <Auswahl
          name="sp"
          titel={L('Gegner', 'Opponent')}
          wert={f.sp}
          setze={(sp) => setzeFormular({ sp })}
          werte={[
            { wert: 1, id: 'm1', text: 'Bot' },
            { wert: 2, id: 'm2', text: L('Zu zweit', 'Two players') },
            { wert: 3, id: 'm3', text: 'Online' },
          ]}
        />
        <Auswahl<Groesse>
          name="n"
          titel={L('Brett', 'Board')}
          wert={f.n}
          setze={waehleGroesse}
          werte={[
            { wert: 5, id: 'g5', text: '5 × 5' },
            { wert: 6, id: 'g6', text: '6 × 6' },
            { wert: 7, id: 'g7', text: '7 × 7' },
          ]}
        />
        <Gegnerwahl f={f} />
        <Wertung f={f} />
        {online && <Onlinehinweis f={f} />}
        <Auswahl<Seite | 2>
          name="start"
          titel={L('Wer zieht zuerst?', 'Who moves first?')}
          wert={online && f.ausgelost ? 2 : f.start}
          setze={(wahl) =>
            setzeFormular(
              wahl === 2
                ? { ausgelost: true }
                : { start: wahl, ...(online && { ausgelost: false }) },
            )
          }
          werte={[
            { wert: 0, id: 'b0', textId: 'n0', text: zuZweit ? farbe(0) : DU },
            {
              wert: 1,
              id: 'b1',
              textId: 'n1',
              text: online
                ? L('Gegner', 'Opponent')
                : zuZweit
                  ? farbe(1)
                  : botVon({ sp: 1, elo: f.elo })?.name,
            },
            ...(online ? [{ wert: 2 as const, id: 'b2', text: L('Zufall', 'Random') }] : []),
          ]}
        />
        <Zeitlimit f={f} zu={gewertet} />
        {/* Im Coach ist das Rauszoomen schon enthalten */}
        <div className="block" id="weitzeile" hidden={f.sp === 1 && !gewertet && f.hilfe}>
          <Schalter
            id="mitzoom"
            text={L('Rauszoomen erlauben', 'Allow zooming out')}
            klein={
              online
                ? L('Gilt für euch beide', 'Applies to both of you')
                : L(
                    'Zeigt drei Felder über jeden Rand hinaus',
                    'Shows three squares beyond every edge',
                  )
            }
            an={f.zoom}
            setze={(zoom) => setzeFormular({ zoom })}
          />
        </div>
        <div className="block" id="hilfezeile" hidden={f.sp !== 1 || gewertet}>
          <Schalter
            id="hilfe"
            text="Coach"
            klein={L(
              'Tipps, Gefahren, Zugfelder des Gegners und Rauszoomen',
              "Hints, dangers, the opponent's squares and zooming out",
            )}
            an={f.hilfe}
            setze={(hilfe) => setzeFormular({ hilfe })}
          />
        </div>
        <div className="unten">
          {online && <Meldung fehler={fehler} />}
          <button
            type="submit"
            className="knopf haupt gross"
            id="los"
            disabled={online && (!istOnlineVerfuegbar() || !!arbeit)}
          >
            {online
              ? arbeit
                ? L('Einen Moment …', 'One moment …')
                : L('Einladung erstellen', 'Create invitation')
              : f.art === 'armee'
                ? L('Weiter zur Armee', 'Choose your army')
                : L('Los geht’s', 'Start')}
          </button>
        </div>
      </form>
    </Bildschirm>
  );
}
