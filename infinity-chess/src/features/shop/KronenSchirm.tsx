import { BOT_ELO, BOT_MIN, BOT_SCHRITT } from '../../data/botelo.js';
import { L } from '../../i18n/sprache.ts';
import {
  ERSTER_SIEG,
  grundwert,
  JE_RAETSEL,
  RAETSEL_AM_TAG,
  VOLLE_SIEGE,
} from '../../lib/kronen.js';
import { Kontoknopf, Muenze } from '../../ui/Muenze.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

// Alle Bots, die es in irgendeinem Modus auf irgendeinem Brett gibt
const BOTZAHL = Math.max(
  ...Object.values(BOT_ELO).flatMap((bretter) => Object.values(bretter).map((b) => b.length)),
);
const BOTS = Array.from({ length: BOTZAHL }, (_, i) => BOT_MIN + i * BOT_SCHRITT);

const Mehr = ({ titel, text, lohn }: { titel: string; text: string; lohn: string }) => (
  <li>
    <span>
      {titel}
      <small>{text}</small>
    </span>
    <b>{lohn}</b>
  </li>
);

// So bekommst du Kronen
export const KronenSchirm = () => (
  <Bildschirm route="kronen">
    <Kopf breit titel={L('Kronen', 'Crowns')} rechts={<Kontoknopf />} />
    <h2>{L('So viel bringt ein Sieg', 'What a win earns')}</h2>
    <div className="block">
      <p>
        {L(
          'Je höher die Elo des Bots, desto mehr Kronen.',
          "The higher the bot's Elo, the more crowns.",
        )}
      </p>
      <ul id="lohnbots">
        {BOTS.map((elo) => (
          <li key={elo}>
            <small>
              <span className="nurvor">Bot </span>
              {elo}
            </small>
            <b>
              <Muenze />
              {grundwert(elo)}
              <span className="nurvor">{L(' Kronen', ' crowns')}</span>
            </b>
          </li>
        ))}
      </ul>
      <p className="leise">
        {L(
          'Die stärksten Bots gibt es nicht in jedem Modus.',
          'The strongest bots are not available in every mode.',
        )}
      </p>
    </div>
    <h2>{L('Das gibt mehr', 'This earns more')}</h2>
    <ul className="block" id="lohnmehr">
      <Mehr
        titel={L('Gewertete Partie', 'Rated game')}
        text={L('Zählt auch für deine Elo', 'Also counts towards your Elo')}
        lohn={L('+50 %', '+50%')}
      />
      <Mehr
        titel={L('Erster Sieg am Tag', 'First win of the day')}
        text={L('Jeden Tag neu', 'New every day')}
        lohn={'+' + ERSTER_SIEG}
      />
      <Mehr
        titel={L('Tagesrätsel', 'Daily puzzle')}
        text={L(
          `Je gelöste Aufgabe, bis zu ${RAETSEL_AM_TAG} am Tag`,
          `Per solved challenge, up to ${RAETSEL_AM_TAG} a day`,
        )}
        lohn={'+' + JE_RAETSEL}
      />
    </ul>
    <h2>{L('Das gibt die Hälfte', 'This earns half')}</h2>
    <ul className="block" id="lohnhalb">
      <li>{L('Remis', 'Draw')}</li>
      <li>{L('Sieg mit Coach', 'Win with the coach')}</li>
      <li>
        {L(
          `Ab dem ${VOLLE_SIEGE + 1}. Sieg am selben Tag`,
          `From win ${VOLLE_SIEGE + 1} on the same day`,
        )}
      </li>
    </ul>
    <p className="leise">
      {L(
        'Niederlagen kosten nichts und Kronen verfallen nicht. Für Partien zu zweit gibt es keine. Kronen und Gekauftes liegen nur auf diesem Gerät.',
        'Losing costs nothing and crowns never expire. Two-player games earn none. Crowns and purchases are stored on this device only.',
      )}
    </p>
  </Bildschirm>
);
