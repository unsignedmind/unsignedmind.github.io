// Misst, welche Stärke des Bots welcher Elo entspricht, und schreibt src/data/botelo.js. Dauert einige Stunden.
//   npm run elo                    alle Modi und Brettgrößen
//   npm run elo -- armee-6 ...     nur diese
//   npm run elo -- --pruefe ...    lässt die Bots benachbarter Elo-Schritte gegeneinander spielen, ändert nichts
// Der schwächste Bot ist überall mit 400 festgelegt, der Rest folgt aus den Ergebnissen der Bots untereinander.
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { format, resolveConfig } from 'prettier';
import * as engine from '../src/engine/index.js';
import { BOT_ELO, BOT_MIN, BOT_SCHRITT } from '../src/data/botelo.js';
import { zufallsstart } from '../src/features/partie/zufallsstart.js';

const ZIEL = path.resolve(import.meta.dirname, '../src/data/botelo.js');
const PUNKTE = [0, 0.25, 0.5, 0.75, 0.9, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5];
const SPIELE = 300; // je Paarung, wenn die Zeit reicht
const MINUTEN = { schnell: 0.7, voll: 8 }; // Obergrenze je Paarung, bei voller Bedenkzeit mehr

// ---- Partien
function beginne(art, n, start, staerken) {
  if (art === 'zufall') return zufallsstart(n, start);
  const hand =
    art === 'armee' &&
    staerken.map((s, q) =>
      engine.armee(n, engine.BUDGET[n] + (q === start ? 0 : engine.KOMP.armee[n]), s),
    );
  return engine.neu({ n, modus: art, start, hand: hand || undefined });
}

// Punkte des Bots mit staerken[0]
function spiele(art, n, start, staerken) {
  const g = beginne(art, n, start, staerken);
  for (let e; ; engine.mach(g, engine.bot(g, staerken[g.turn])))
    if ((e = engine.ende(g))) return e.sieger < 0 ? 0.5 : 1 - e.sieger;
}

// Eine Paarung, beide Seiten und beide Anziehenden gleich oft
function paarung({ art, n, a, b, spiele: anzahl, minuten }) {
  const bis = Date.now() + minuten * 6e4;
  let punkte = 0,
    partien = 0;
  do {
    for (const start of [0, 1])
      punkte += spiele(art, n, start, [a, b]) + 1 - spiele(art, n, start, [b, a]);
    partien += 4;
  } while (partien < anzahl && Date.now() < bis);
  return { punkte, partien };
}

// ---- Verteilung auf alle Kerne
const frei = []; // Worker ohne Auftrag
const wartend = [];
function verteile() {
  while (frei.length && wartend.length) {
    const w = frei.pop(),
      { daten, fertig } = wartend.shift();
    w.once('message', (r) => {
      frei.push(w);
      fertig(r);
      verteile();
    });
    w.postMessage(daten);
  }
}
const alle = (liste) =>
  Promise.all(
    liste.map(
      (daten) =>
        new Promise((fertig) => {
          wartend.push({ daten, fertig });
          verteile();
        }),
    ),
  );

// ---- Auswertung
const erwartung = (d) => 1 / (1 + 10 ** (-d / 400));

// Elo je Punkt, die am besten zu allen Ergebnissen passt. Zwei gedachte Remis je Paarung verhindern unendliche Werte.
function schaetze(paare) {
  const elo = PUNKTE.map(() => 0);
  for (let runde = 0; runde < 4000; runde++)
    for (let i = 0; i < elo.length; i++) {
      let g = 0,
        h = 0;
      for (const { i: a, j: b, punkte, partien } of paare) {
        if (a !== i && b !== i) continue;
        const m = partien + 2,
          s = (a === i ? punkte : partien - punkte) + 1,
          e = erwartung(elo[i] - elo[a === i ? b : a]);
        g += s - m * e;
        h += m * e * (1 - e);
      }
      elo[i] += Math.max(-100, Math.min(100, ((g / h) * 400) / Math.LN10));
    }
  return elo.map((x) => x - elo[0] + BOT_MIN);
}

// Stärke für jeden Schritt ab BOT_MIN. Der letzte ist immer die volle Stärke, auf den nächsten Schritt gerundet.
function schritte(elo) {
  for (let i = 1; i < elo.length; i++) elo[i] = Math.max(elo[i], elo[i - 1] + 1);
  const anzahl = Math.round((elo.at(-1) - BOT_MIN) / BOT_SCHRITT);
  return Array.from({ length: anzahl + 1 }, (_, k) => {
    if (k === anzahl) return PUNKTE.at(-1);
    const ziel = BOT_MIN + k * BOT_SCHRITT,
      i = Math.max(
        1,
        elo.findIndex((x) => x >= ziel),
      ),
      teil = (ziel - elo[i - 1]) / (elo[i] - elo[i - 1]);
    return +(PUNKTE[i - 1] + teil * (PUNKTE[i] - PUNKTE[i - 1])).toFixed(2);
  });
}

const auftrag = (art, n, a, b) => ({
  art,
  n,
  a,
  b,
  spiele: SPIELE,
  minuten: MINUTEN[Math.max(a, b) > 4 ? 'voll' : 'schnell'],
});

async function miss(art, n) {
  const paare = [];
  for (let i = 0; i < PUNKTE.length; i++)
    for (const j of [i + 1, i + 2]) if (j < PUNKTE.length) paare.push({ i, j });
  const r = await alle(paare.map(({ i, j }) => auftrag(art, n, PUNKTE[i], PUNKTE[j])));
  const elo = schaetze(paare.map((p, k) => ({ ...p, ...r[k] })));
  console.log(`${art}-${n}`, PUNKTE.map((p, i) => `${p}:${Math.round(elo[i])}`).join(' '));
  return schritte(elo);
}

async function pruefe(art, n) {
  const l = BOT_ELO[art][n];
  const r = await alle(l.slice(1).map((s, i) => auftrag(art, n, s, l[i])));
  console.log(
    `${art}-${n}`,
    r
      .map(({ punkte, partien }, i) => {
        const p = (punkte + 1) / (partien + 2);
        return `${BOT_MIN + (i + 1) * BOT_SCHRITT}:+${Math.round(400 * Math.log10(p / (1 - p)))}(${partien})`;
      })
      .join(' '),
  );
}

async function schreibe(tabelle) {
  const alt = readFileSync(ZIEL, 'utf8');
  const neu = alt.replace(
    /export const BOT_ELO = [^;]*;/,
    () => `export const BOT_ELO = ${JSON.stringify(tabelle)};`,
  );
  writeFileSync(ZIEL, await format(neu, { ...(await resolveConfig(ZIEL)), filepath: ZIEL }));
}

if (isMainThread) {
  const args = process.argv.slice(2);
  const nurPruefen = args[0] === '--pruefe';
  if (nurPruefen) args.shift();
  const ziele = args.length
    ? args
    : Object.entries(BOT_ELO).flatMap(([art, l]) => Object.keys(l).map((n) => `${art}-${n}`));
  for (let i = availableParallelism(); i > 0; i--) frei.push(new Worker(new URL(import.meta.url)));
  // Alle zugleich einreihen, damit kein Kern auf das Ende eines Bretts wartet
  await Promise.all(
    ziele.map(async (ziel) => {
      const [art, n] = ziel.split('-');
      if (nurPruefen) return pruefe(art, +n);
      BOT_ELO[art][n] = await miss(art, +n);
    }),
  );
  if (!nurPruefen) await schreibe(BOT_ELO);
  for (const w of frei) w.terminate();
} else parentPort.on('message', (daten) => parentPort.postMessage(paarung(daten)));
