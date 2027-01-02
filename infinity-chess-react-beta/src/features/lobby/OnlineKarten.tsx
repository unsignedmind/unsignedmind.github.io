import { useState } from 'react';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { useLager } from '../../state/hooks.ts';
import { onlineLager, type Onlinepartie } from '../../state/online.ts';
import { MiniBrett, ModusBild } from '../../ui/Figur.tsx';
import { oeffneOnlinepartie } from '../onlinepartie/ablauf.ts';
import {
  angebotLager,
  lehneRevancheAb,
  lobbyLager,
  nimmRevancheAn,
  oeffneCodeeingabe,
} from './ablauf.ts';
import { Meldung } from './Meldung.tsx';
import { kartentitel, modusUndBrett, nameVon } from './texte.ts';

const HOECHSTENS = 3; // Karten, bei denen man nur wartet

// Solange verdeckt aufgestellt wird, verrät auch das kleine Bild nichts
function Bild({ p: { partie, netz } }: { p: Onlinepartie }) {
  if (!partie) return <ModusBild art={netz.kopf.art} />;
  const { g } = partie;
  return <MiniBrett n={g.f.n} b={g.blind && engine.setzen(g) ? [] : g.b} />;
}

function Karte({ p, gelb }: { p: Onlinepartie; gelb: boolean }) {
  const jetzt = useLager(lobbyLager, (z) => z.jetzt);
  const { kopf } = p.netz;
  const offen = p.phase === 'wartet' && !kopf.fuer;
  return (
    <button
      type="button"
      className={'karte2' + (gelb ? ' gelb' : '') + (p.dran || p.phase === 'ende' ? '' : ' klein')}
      data-online={p.pid}
      onClick={() => oeffneOnlinepartie(p.pid)}
    >
      <span>
        <b>{kartentitel(p, kopf.bis <= jetzt)}</b>
        <small>
          {offen
            ? 'Code ' + kopf.code
            : p.gegner
              ? L('Online gegen ', 'Online against ') + nameVon(p.gegner)
              : 'Online'}
          <br />
          {modusUndBrett(kopf)}
        </small>
      </span>
      <Bild p={p} />
    </button>
  );
}

function Angebote() {
  const angebote = useLager(onlineLager, (z) => z.angebote);
  const laufend = useLager(onlineLager, (z) => z.laufend);
  const bekannt = useLager(angebotLager, (z) => z.zu);
  const arbeit = useLager(lobbyLager, (z) => z.arbeit);
  return Object.keys(angebote).map((pid) => {
    const e = bekannt[pid];
    if (!e || laufend[pid]) return null;
    return (
      <div key={pid} className="karte2 angebot" data-angebot={pid}>
        <span>
          <b>{L(`${nameVon(e.von)} möchte eine Revanche`, `${nameVon(e.von)} wants a rematch`)}</b>
          <small>{modusUndBrett(e.kopf)}</small>
        </span>
        <div>
          <button
            type="button"
            className="knopf haupt"
            disabled={!!arbeit}
            onClick={() => nimmRevancheAn(pid)}
          >
            {L('Annehmen', 'Accept')}
          </button>
          <button
            type="button"
            className="knopf"
            disabled={!!arbeit}
            onClick={() => lehneRevancheAb(pid)}
          >
            {L('Ablehnen', 'Decline')}
          </button>
        </div>
      </div>
    );
  });
}

// Beendete zuerst, sonst sähe man das Ergebnis nicht, dann eigene Züge, dann die längste Wartezeit unten
const rang = (p: Onlinepartie): number => (p.dran ? 0 : p.phase === 'ende' ? 1 : 2);

export const istDran = (laufend: Readonly<Record<string, Onlinepartie>>): boolean =>
  Object.values(laufend).some((p) => p.dran);

// Im Startmenü: laufende Online-Partien und Angebote zur Revanche
export function OnlineKarten() {
  const laufend = useLager(onlineLager, (z) => z.laufend);
  const fehler = useLager(lobbyLager, (z) => z.fehler);
  const [alle, setzeAlle] = useState(false);
  if (!istOnlineVerfuegbar()) return null;
  const liste = Object.values(laufend).sort(
    (a, b) =>
      rang(a) - rang(b) ||
      (b.netz.stand?.seit ?? b.netz.kopf.erstellt) - (a.netz.stand?.seit ?? a.netz.kopf.erstellt),
  );
  const wichtig = liste.filter((p) => rang(p) < 2).length;
  const sichtbar = alle ? liste : liste.slice(0, wichtig + HOECHSTENS);
  return (
    <>
      <Angebote />
      <Meldung fehler={fehler} />
      {sichtbar.map((p, i) => (
        <Karte key={p.pid} p={p} gelb={!i && p.dran} />
      ))}
      {sichtbar.length < liste.length && (
        <button type="button" className="knopf" onClick={() => setzeAlle(true)}>
          {L(`Alle ${liste.length} Online-Partien zeigen`, `Show all ${liste.length} online games`)}
        </button>
      )}
    </>
  );
}

// Neben „Modus wählen“
export const CodeKnopf = () =>
  istOnlineVerfuegbar() && (
    <button type="button" className="mehrlink" id="codeeingeben" onClick={oeffneCodeeingabe}>
      {L('Code eingeben', 'Enter code')}
    </button>
  );
