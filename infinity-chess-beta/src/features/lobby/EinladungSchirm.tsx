import { L } from '../../i18n/sprache.ts';
import { istVerdeckt } from '../../online/protokoll.ts';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { onlineLager, type Onlinepartie } from '../../state/online.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { baueAuf } from '../onlinepartie/ablauf.ts';
import {
  einladungslink,
  entferneAbgelaufene,
  fragZurueckziehen,
  kannTeilen,
  kopiereCode,
  ladeNeuEin,
  lobbyLager,
  teileLink,
} from './ablauf.ts';
import { Meldung } from './Meldung.tsx';
import { modusUndBrett, nameVon } from './texte.ts';

// Der Code als kleines Brett
const Code = ({ code }: { code: string }) => (
  <div className="code" role="img" aria-label={'Code ' + [...code].join(' ')}>
    {[...code].map((zeichen, i) => (
      <i key={i} className={i % 2 ? 'd' : undefined}>
        {zeichen}
      </i>
    ))}
  </div>
);

function Teilen({ code }: { code: string }) {
  const kopiert = useLager(lobbyLager, (z) => z.kopiert);
  return (
    <>
      <p className="lobbytext">
        {L('Schick deinem Gegner Link oder Code.', 'Send your opponent the link or the code.')}
      </p>
      <Code code={code} />
      <div className="stapel">
        <button
          type="button"
          className="knopf haupt gross"
          id="linkteilen"
          onClick={() => void teileLink(code)}
        >
          {kannTeilen() ? L('Link teilen', 'Share link') : L('Link kopieren', 'Copy link')}
        </button>
        <button
          type="button"
          className="knopf"
          id="codekopieren"
          onClick={() => void kopiereCode(code)}
        >
          {L('Code kopieren', 'Copy code')}
        </button>
      </div>
      <p className="leise mittig" role="status" id="kopiert">
        {kopiert === 'link' && L('Link kopiert', 'Link copied')}
        {kopiert === 'code' && L('Code kopiert', 'Code copied')}
        {kopiert === 'nein' &&
          L('Kopieren ging nicht. Der Link: ', 'Copying failed. The link: ') + einladungslink(code)}
      </p>
    </>
  );
}

// Armee und Blind-Aufstellung verdeckt vorbereiten, während noch niemand da ist
const Vorbereiten = ({ p }: { p: Onlinepartie }) =>
  istVerdeckt(p.netz.kopf.art) &&
  !p.netz.bereit?.[0] && (
    <button type="button" className="knopf" id="vorbereiten" onClick={() => baueAuf(p.pid)}>
      {p.netz.kopf.art === 'armee'
        ? L('Schon mal Armee wählen', 'Choose your army now')
        : L('Schon mal aufstellen', 'Set up your pieces now')}
    </button>
  );

const Hinweis = ({ t, text, klein }: { t: number; text: string; klein?: string }) => (
  <div className="warte" role="status">
    <Figur t={t} p={t === 2 ? 1 : 0} />
    <span>{text}</span>
    {klein && <small>{klein}</small>}
  </div>
);

export function EinladungSchirm() {
  const offen = useLager(onlineLager, (z) => z.offen);
  const da = useLager(onlineLager, (z) => (z.offen ? z.laufend[z.offen] : undefined));
  const { arbeit, fehler, frisch, zuletzt, jetzt } = useLager(lobbyLager, (z) => z);
  const neu = frisch?.pid === offen ? frisch : null;
  const p = da ?? (zuletzt?.pid === offen ? zuletzt : null);
  const kopf = p?.netz.kopf;
  const spiel = kopf ?? neu?.w;
  const code = kopf ? kopf.code : neu?.code;
  const abgelaufen = !!kopf && kopf.bis <= jetzt;
  const weg = !da && !!p && !arbeit;
  const name = nameVon(p?.gegner ?? null);
  return (
    <Bildschirm route="einladung">
      <Kopf
        titel={kopf?.fuer ? L('Revanche', 'Rematch') : L('Einladung', 'Invitation')}
        unterzeile={spiel && modusUndBrett(spiel)}
      />
      {weg ? (
        <Hinweis
          t={1}
          text={
            kopf?.fuer
              ? L(`${name} möchte gerade keine Revanche.`, `${name} does not want a rematch now.`)
              : L('Diese Einladung gibt es nicht mehr.', 'This invitation no longer exists.')
          }
        />
      ) : abgelaufen ? (
        <Hinweis
          t={1}
          text={
            kopf.fuer
              ? L('Das Angebot ist abgelaufen.', 'The offer has expired.')
              : L('Die Einladung ist abgelaufen.', 'The invitation has expired.')
          }
          klein={L('Sieben Tage lang ist niemand beigetreten.', 'Nobody joined for seven days.')}
        />
      ) : (
        <>
          {code && <Teilen code={code} />}
          <Hinweis
            t={2}
            text={
              !spiel
                ? L('Einen Moment …', 'One moment …')
                : kopf?.fuer
                  ? L(`Warte auf ${name} …`, `Waiting for ${name} …`)
                  : L('Warte auf deinen Gegner …', 'Waiting for your opponent …')
            }
            klein={L(
              'Du kannst die App schließen. Die Partie steht danach im Startmenü, schau ab und zu nach.',
              'You can close the app. You will find the game on the start page, so check back now and then.',
            )}
          />
        </>
      )}
      <Meldung fehler={fehler} />
      <div className="unten stapel">
        {weg && (
          <button type="button" className="knopf haupt gross" onClick={() => geheZu('menue')}>
            {L('Zum Startmenü', 'To the start page')}
          </button>
        )}
        {!weg && p && !abgelaufen && <Vorbereiten p={p} />}
        {!weg && p && abgelaufen && !kopf?.fuer && (
          <button
            type="button"
            className="knopf haupt gross"
            disabled={!!arbeit}
            onClick={() => ladeNeuEin(p)}
          >
            {L('Neu einladen', 'Invite again')}
          </button>
        )}
        {!weg && offen && spiel && (
          <button
            type="button"
            className="knopf"
            id="zurueckziehen"
            disabled={!!arbeit}
            onClick={() => (abgelaufen ? entferneAbgelaufene(offen) : fragZurueckziehen(offen))}
          >
            {abgelaufen
              ? L('Entfernen', 'Remove')
              : kopf?.fuer
                ? L('Revanche zurückziehen', 'Withdraw rematch')
                : L('Einladung zurückziehen', 'Withdraw invitation')}
          </button>
        )}
      </div>
    </Bildschirm>
  );
}
