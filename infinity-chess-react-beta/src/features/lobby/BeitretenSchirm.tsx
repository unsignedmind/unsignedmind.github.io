import { DU, L, MODI } from '../../i18n/sprache.ts';
import type { Fehlerart } from '../../online/fehler.ts';
import type { Einladung } from '../../online/vertrag.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager, onlineLager } from '../../state/online.ts';
import { Figur, ModusBild } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { alsApp, system } from '../installieren/installieren.ts';
import { oeffneOnlinepartie } from '../onlinepartie/ablauf.ts';
import {
  andererCode,
  beitrittLager,
  lobbyLager,
  pruefeCode,
  spieleMit,
  sucheEinladung,
  tippeCode,
} from './ablauf.ts';
import { Meldung } from './Meldung.tsx';
import { brettText, codeFalsch, modusUndBrett, nameVon, zeitProZug } from './texte.ts';

// Nach diesen hilft nur ein anderer Code
const ENDGUELTIG: readonly (Fehlerart | null)[] = [
  'code-unbekannt',
  'code-abgelaufen',
  'schon-besetzt',
  'version',
];

// Ein Link öffnet sich auf dem iPhone immer im Browser, auch wenn die App installiert ist
const AppHinweis = ({ code }: { code: string }) => (
  <p className="leise mittig">
    {L(
      `Hast du die App auf dem Home-Bildschirm? Öffne sie und gib dort unter „Code eingeben“ ${code} ein.`,
      `Do you have the app on your home screen? Open it and enter ${code} under “Enter code”.`,
    )}
  </p>
);

function Eingabe() {
  const { eingabe, falsch } = useLager(beitrittLager, (z) => z);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        pruefeCode();
      }}
    >
      <label className="lobbytext" htmlFor="code">
        {L('Gib den Code deines Gegners ein.', "Enter your opponent's code.")}
      </label>
      <input
        id="code"
        value={eingabe}
        placeholder="T7K4"
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        aria-invalid={falsch}
        aria-describedby="codefehler"
        onChange={(e) => tippeCode(e.target.value)}
      />
      <p className="lobbyfehler" role="alert" id="codefehler">
        {falsch && codeFalsch()}
      </p>
      <div className="unten">
        <button type="submit" className="knopf haupt gross" disabled={!eingabe.trim()}>
          {L('Weiter', 'Continue')}
        </button>
      </div>
    </form>
  );
}

function Vorschau({ einladung: { pid, kopf, von } }: { einladung: Einladung }) {
  const { arbeit, fehler } = useLager(lobbyLager, (z) => z);
  const { stand, uid } = useLager(anmeldungLager, (z) => z);
  const laeuft = useLager(onlineLager, (z) => !!z.laufend[pid]);
  const eigene = von.uid === uid;
  const name = nameVon(von);
  const angemeldet = stand === 'angemeldet' || stand === 'laedt';
  return (
    <>
      <div className="herausforderung">
        <Figur t={2} p={1} />
        <h2>
          {eigene
            ? L('Deine eigene Einladung', 'Your own invitation')
            : L(`${name} fordert dich heraus`, `${name} challenges you`)}
        </h2>
        {!eigene && von.elo !== null && <p>{`Elo ${von.elo} in ${modusUndBrett(kopf)}`}</p>}
      </div>
      <div className="block">
        <div id="einmodus">
          <ModusBild art={kopf.art} />
          <span>
            <b>{MODI[kopf.art][0]}</b>
            {MODI[kopf.art][1]}
          </span>
        </div>
      </div>
      <dl className="zahlen">
        <div>
          <dt>{L('Brett', 'Board')}</dt>
          <dd>{brettText(kopf.n)}</dd>
        </div>
        <div>
          <dt>{L('Zuerst zieht', 'Moves first')}</dt>
          <dd className="name">{(kopf.start === 0) === eigene ? DU : name}</dd>
        </div>
        <div>
          <dt>{L('Zeit pro Zug', 'Time per move')}</dt>
          <dd>{zeitProZug(kopf.zeit)}</dd>
        </div>
      </dl>
      {kopf.zoom && (
        <p className="leise mittig">
          {L('Rauszoomen ist für euch beide erlaubt.', 'Zooming out is allowed for both of you.')}
        </p>
      )}
      <Meldung fehler={fehler} />
      <div className="unten stapel">
        {eigene || laeuft ? (
          <button
            type="button"
            className="knopf haupt gross"
            onClick={() => oeffneOnlinepartie(pid, eigene ? 'einladung' : undefined)}
          >
            {eigene ? L('Zur Einladung', 'To the invitation') : L('Zur Partie', 'To the game')}
          </button>
        ) : ENDGUELTIG.includes(fehler) ? (
          <button type="button" className="knopf haupt gross" onClick={andererCode}>
            {L('Anderen Code eingeben', 'Enter another code')}
          </button>
        ) : (
          <>
            {!angemeldet && (
              <p className="leise mittig">
                {L(
                  'Zum Mitspielen brauchst du ein Konto. Danach geht es hier weiter.',
                  'You need an account to play. You will come back here afterwards.',
                )}
              </p>
            )}
            <button
              type="button"
              className="knopf haupt gross"
              id="mitspielen"
              disabled={!!arbeit}
              onClick={spieleMit}
            >
              {arbeit
                ? L('Einen Moment …', 'One moment …')
                : angemeldet
                  ? L('Mitspielen', 'Join')
                  : L('Anmelden und mitspielen', 'Sign in and join')}
            </button>
          </>
        )}
      </div>
    </>
  );
}

// Nichts gefunden oder kein Netz
function Gescheitert({ fehler }: { fehler: Fehlerart }) {
  const code = useLager(beitrittLager, (z) => z.code);
  // Nach dem Beitritt gilt ein Code nicht mehr. Wer den Link noch einmal öffnet, soll in seine Partie kommen.
  const meine = useLager(onlineLager, (z) =>
    Object.values(z.laufend).find((p) => p.netz.kopf.code === code),
  );
  return (
    <>
      <div className="herausforderung">
        <Figur t={meine ? 2 : 1} p={meine ? 1 : 0} />
        {meine && <h2>{L('Du spielst schon mit', 'You are already playing')}</h2>}
      </div>
      <Meldung fehler={meine ? null : fehler} />
      <div className="unten stapel">
        {meine ? (
          <button
            type="button"
            className="knopf haupt gross"
            onClick={() => oeffneOnlinepartie(meine.pid)}
          >
            {L('Zur Partie', 'To the game')}
          </button>
        ) : (
          !ENDGUELTIG.includes(fehler) && (
            <button
              type="button"
              className="knopf haupt gross"
              onClick={() => void sucheEinladung()}
            >
              {L('Noch einmal versuchen', 'Try again')}
            </button>
          )
        )}
        <button type="button" className="knopf" onClick={andererCode}>
          {L('Anderen Code eingeben', 'Enter another code')}
        </button>
      </div>
    </>
  );
}

export function BeitretenSchirm() {
  const { code, ausLink, fehler, einladung } = useLager(beitrittLager, (z) => z);
  return (
    <Bildschirm route="beitreten">
      <Kopf
        titel={code ? L('Einladung', 'Invitation') : L('Code eingeben', 'Enter code')}
        unterzeile={code ? 'Code ' + code : undefined}
      />
      {code && ausLink && system() === 'ios' && !alsApp() && <AppHinweis code={code} />}
      {!code ? (
        <Eingabe />
      ) : einladung ? (
        <Vorschau einladung={einladung} />
      ) : fehler ? (
        <Gescheitert fehler={fehler} />
      ) : (
        <p className="lobbytext" role="status">
          {L('Einladung wird geladen …', 'Loading the invitation …')}
        </p>
      )}
    </Bildschirm>
  );
}
