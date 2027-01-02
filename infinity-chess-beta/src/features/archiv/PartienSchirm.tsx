import { L } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Umschalter } from '../profil/Umschalter.tsx';
import { kontoVon, listenLager, waehleFilter, zeigeMehr } from './laden.ts';
import type { Filter } from './liste.ts';
import { Ladefehler, Partienliste } from './PartieKarte.tsx';
import { useListe } from './useListe.ts';

const leerText = (filter: Filter): string =>
  filter === 'online'
    ? L(
        'Noch keine beendete Online-Partie. Sobald du eine zu Ende spielst, findest du sie hier.',
        'No finished online games yet. Once you finish one, you will find it here.',
      )
    : filter === 'bots'
      ? L(
          'Noch keine beendete Partie gegen Bots. Sobald du eine zu Ende spielst, findest du sie hier.',
          'No finished games against bots yet. Once you finish one, you will find it here.',
        )
      : L(
          'Noch keine beendete Partie. Sobald du eine zu Ende spielst, findest du sie hier.',
          'No finished games yet. Once you finish one, you will find it here.',
        );

// Bildschirm „Vergangene Partien“
export function PartienSchirm() {
  const mitKonto = useLager(anmeldungLager, (z) => kontoVon(z) !== null);
  const gewaehlt = useLager(listenLager, (z) => z.filter);
  const zahl = useLager(listenLager, (z) => z.zahl);
  const filter = mitKonto ? gewaehlt : 'alle';
  const { partien, mehr, laedt, fehler } = useListe(filter);
  const gibtMehr = mehr || partien.length > zahl;
  // Bevor die erste Anfrage raus ist, lädt noch nichts
  const wartet = laedt || (mehr && !partien.length);
  return (
    <Bildschirm route="partien">
      <Kopf titel={L('Vergangene Partien', 'Past games')} />
      {mitKonto && (
        <Umschalter
          id="pfilter"
          text="Filter"
          werte={[
            ['alle', L('Alle', 'All')],
            ['online', 'Online'],
            ['bots', 'Bots'],
          ]}
          wert={filter}
          waehle={waehleFilter}
        />
      )}
      {partien.length > 0 && (
        <p className="leise">
          {L(
            'Tippe eine Partie an, um sie zu analysieren. Rechts steht, was sie an deiner Elo in diesem Modus und auf diesem Brett geändert hat.',
            'Tap a game to review it. The number on the right shows how it changed your Elo in that mode and on that board.',
          )}
        </p>
      )}
      {fehler && <Ladefehler art={fehler} />}
      <div id="pliste">
        <Partienliste partien={partien.slice(0, zahl)} mitHerkunft={mitKonto} />
      </div>
      {wartet ? (
        <p className="leise mittig" role="status">
          {L('Lädt …', 'Loading …')}
        </p>
      ) : gibtMehr ? (
        <button type="button" className="knopf gross" id="pmehr" onClick={zeigeMehr}>
          {L('Mehr laden', 'Load more')}
        </button>
      ) : fehler ? null : partien.length ? (
        <p className="leise">
          {mitKonto
            ? L('Deine Partien liegen in deinem Konto.', 'Your games are stored in your account.')
            : L(
                'Gespeichert werden die letzten 60 Partien auf diesem Gerät.',
                'The last 60 games are stored on this device.',
              )}
        </p>
      ) : (
        <p className="leer">{leerText(filter)}</p>
      )}
    </Bildschirm>
  );
}
