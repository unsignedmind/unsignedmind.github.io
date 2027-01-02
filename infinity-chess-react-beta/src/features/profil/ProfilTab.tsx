import { L } from '../../i18n/sprache.ts';
import { ANFANGS_ELO } from '../../lib/elo.js';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { geheZu } from '../../router.ts';
import { eloWerte } from '../../stand/elo.ts';
import { statistik, type Zaehler } from '../../stand/statistik.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Kontoknopf } from '../../ui/Muenze.tsx';
import { Tab } from '../../ui/rahmen/Tab.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { Zahlen } from '../../ui/Zahlen.tsx';
import { kontoVon, zeigePartien } from '../archiv/laden.ts';
import type { Ansicht } from '../archiv/liste.ts';
import { Ladefehler } from '../archiv/PartieKarte.tsx';
import { useListe } from '../archiv/useListe.ts';
import { Vitrine } from '../erfolge/Vitrine.tsx';
import {
  elowahlLager,
  gezeigteArt,
  gezeigteGroesse,
  partienIn,
  spieleOnline,
  waehleArt,
} from './elo.ts';
import { EloBrett } from './EloBrett.tsx';
import { Umschalter } from './Umschalter.tsx';
import { Verlauf } from './Verlauf.tsx';

const STUFEN = ['elo', '0', '1', '2', '3'] as const;

// Der Name führt zum Konto. Ohne Konto steht hier nur, wo man ist.
const Kopfzeile = ({ mitKonto, name }: { mitKonto: boolean; name: string | null }) => (
  <div className="shopkopf">
    {mitKonto ? (
      <div className="ich">
        <h1 tabIndex={-1}>
          <button type="button" aria-describedby="ichtext" onClick={() => geheZu('konto')}>
            <span>{name ?? L('Profil', 'Profile')}</span>
            <Pfad d="M9 5l7 7-7 7" />
          </button>
        </h1>
        <small id="ichtext">{L('Konto und Anmeldung', 'Account and sign-in')}</small>
      </div>
    ) : (
      <h1 tabIndex={-1}>{L('Profil', 'Profile')}</h1>
    )}
    <Kontoknopf />
  </div>
);

const Aufruf = ({
  titel,
  text,
  knopf,
  tu,
}: {
  titel: string;
  text: string;
  knopf: string;
  tu: () => void;
}) => (
  <div className="aufruf">
    <span>
      <b>{titel}</b>
      <small>{text}</small>
    </span>
    <button type="button" className="knopf haupt" onClick={tu}>
      {knopf}
    </button>
  </div>
);

const Anmeldekarte = ({ ohneName }: { ohneName: boolean }) =>
  ohneName ? (
    <Aufruf
      titel={L('Fast fertig', 'Almost done')}
      text={L(
        'Wähle noch deinen Benutzernamen, dann kannst du online spielen.',
        'Choose your username, then you can play online.',
      )}
      knopf={L('Benutzernamen wählen', 'Choose a username')}
      tu={() => geheZu('benutzername')}
    />
  ) : (
    <Aufruf
      titel={L('Online spielen', 'Play online')}
      text={L(
        'Mit einem Konto spielst du per Link gegen andere. Kronen, Partien, Elo, Erfolge, Rätsel und Lernfortschritt gelten dann auf allen Geräten.',
        'With an account you can play others by sharing a link. Crowns, games, Elo, achievements, puzzles and lessons then carry over to all your devices.',
      )}
      knopf={L('Anmelden', 'Sign in')}
      tu={() => geheZu('anmelden')}
    />
  );

// Kennzahlen, null: lädt noch
const Kennzahlen = ({ werte }: { werte: readonly [number, number, number] | null }) => (
  <dl className="zahlen" id="szahl">
    <Zahlen
      werte={[
        [L('Partien', 'Games'), werte?.[0] ?? '–'],
        [L('Siege', 'Wins'), werte?.[1] ?? '–'],
        [L('Beste Serie', 'Best streak'), werte?.[2] ?? '–'],
      ]}
    />
  </dl>
);

const useGroesse = ({ partien: [neueste] }: Ansicht) =>
  gezeigteGroesse(
    useLager(elowahlLager, (z) => z),
    neueste ? [{ id: neueste.am, o: neueste }] : [],
  );

function OnlineTeil({ liste }: { liste: Ansicht }) {
  const { werte, werteDa, serie } = useLager(anmeldungLager, (z) => z);
  const groesse = useGroesse(liste);
  const { partien, siege } = partienIn(werte);
  // Ohne Netz weiß nur der Server, wie Elo und Zahlen stehen
  const fehlt = werteDa ? null : liste.fehler;
  const leer = !liste.partien.length;
  const nochNie = werteDa && !partien && leer && !liste.mehr;
  return (
    <>
      {fehlt ? (
        <Ladefehler
          art={fehlt}
          text={L(
            'Deine Online-Elo ist gerade nicht erreichbar.',
            'Your online Elo cannot be reached right now.',
          )}
        />
      ) : nochNie ? (
        <Aufruf
          titel={L('Noch keine Online-Partie', 'No online games yet')}
          text={L(
            `Lade jemanden per Link oder Code ein. In jedem Modus und auf jedem Brett startest du online mit ${ANFANGS_ELO} Elo.`,
            `Invite someone with a link or code. In every mode and on every board you start online at ${ANFANGS_ELO} Elo.`,
          )}
          knopf={L('Online spielen', 'Play online')}
          tu={spieleOnline}
        />
      ) : (
        <Kennzahlen werte={werteDa ? [partien, siege, serie?.beste ?? 0] : null} />
      )}
      {!fehlt && (
        <EloBrett
          titel={L('Online-Elo', 'Online Elo')}
          von="online"
          werte={werteDa ? werte : null}
          groesse={groesse}
        />
      )}
      {!nochNie && !(fehlt && leer) && (
        <Verlauf
          titel={L('Online-Verlauf', 'Online history')}
          liste={liste}
          zahl={partien}
          mitFehler={!fehlt}
          alle={() => zeigePartien('online')}
        />
      )}
    </>
  );
}

function BotTeil({ liste, mitKonto }: { liste: Ansicht; mitKonto: boolean }) {
  const zahlen = useStand(statistik, (w) => w);
  const werte = useStand(eloWerte, (w) => w);
  const groesse = useGroesse(liste);
  const summe = (k: keyof Zaehler) => STUFEN.reduce((a, i) => a + (zahlen[i]?.[k] ?? 0), 0);
  return (
    <>
      <Kennzahlen werte={[summe('s') + summe('n') + summe('r'), summe('s'), zahlen.best ?? 0]} />
      <EloBrett
        titel={mitKonto ? L('Bot-Elo', 'Bot Elo') : 'Elo'}
        von="bots"
        werte={werte}
        groesse={groesse}
      />
      <Verlauf
        titel={mitKonto ? L('Bot-Verlauf', 'Bot history') : L('Verlauf', 'History')}
        liste={liste}
        alle={() => zeigePartien(mitKonto ? 'bots' : 'alle')}
      />
    </>
  );
}

// Bereich „Profil“: Konto, Kronen und Erfolge, darunter Zahlen, Elo und Verlauf, mit Konto getrennt nach Online und Bots
export function ProfilTab() {
  const mitKonto = useLager(anmeldungLager, (z) => kontoVon(z) !== null);
  const name = useLager(anmeldungLager, (z) => z.name);
  const ohneName = useLager(anmeldungLager, (z) => z.stand === 'ohnename');
  const wahl = useLager(elowahlLager, (z) => z);
  const online = useListe('online');
  const bots = useListe(mitKonto ? 'bots' : 'alle');
  const art = mitKonto
    ? gezeigteArt(wahl, online.partien[0]?.am ?? 0, bots.partien[0]?.am ?? 0)
    : 'bots';
  return (
    <Tab route="profil">
      <Kopfzeile mitKonto={mitKonto} name={name} />
      {!mitKonto && istOnlineVerfuegbar() && <Anmeldekarte ohneName={ohneName} />}
      <Vitrine />
      {mitKonto && (
        <Umschalter
          id="profilart"
          text={L('Online oder Bots', 'Online or bots')}
          werte={[
            ['online', 'Online'],
            ['bots', 'Bots'],
          ]}
          wert={art}
          waehle={waehleArt}
        />
      )}
      {art === 'online' ? (
        <OnlineTeil liste={online} />
      ) : (
        <BotTeil liste={bots} mitKonto={mitKonto} />
      )}
      <p className="leise">
        {mitKonto
          ? L(
              'Bei der Elo zählen nur gewertete Partien. Alles liegt in deinem Konto und gilt auf allen Geräten.',
              'Only rated games count for Elo. Everything is stored in your account and available on all your devices.',
            )
          : L(
              'Oben zählen alle Partien gegen den Bot, bei der Elo nur gewertete. Alles liegt nur auf diesem Gerät.',
              'The totals count all games against the bot, Elo only rated ones. Everything is stored on this device only.',
            )}
      </p>
    </Tab>
  );
}
