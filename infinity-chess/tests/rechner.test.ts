import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as engine from '../src/engine/index.js';
import { friereEin } from '../src/state/lager.ts';

interface Nachricht {
  nr: number;
  fn: string;
  args: unknown[];
}
let letzter: Attrappe;
const merke = (w: Attrappe) => (letzter = w);
class Attrappe {
  post: Nachricht[] = [];
  onmessage?: (e: { data: unknown }) => void;
  onerror?: () => void;
  beendet = false;
  constructor() {
    merke(this);
  }
  postMessage(x: Nachricht) {
    this.post.push(x);
  }
  terminate() {
    this.beendet = true;
  }
  antworte(data: unknown) {
    this.onmessage?.({ data });
  }
}
Object.assign(globalThis, { Worker: Attrappe });

const frisch = async () => {
  const m: typeof import('../src/rechner/rechner.ts') = await import(
    `../src/rechner/rechner.ts?${Math.random()}`
  );
  m.starteRechner();
  return m.rechne;
};
const g = friereEin(engine.stellung(engine.feld(5), engine.liesFiguren('2p2p6R6P5')));

test('Aufträge sind sofort und der Reihe nach eingereiht, Antworten gehören zu ihrer Nummer', async () => {
  const rechne = await frisch();
  const a = rechne('bot', g, 1);
  const b = rechne('beste', g, 1, null, 50);
  assert.deepEqual(
    letzter.post.map((x) => x.fn),
    ['bot', 'beste'],
  );
  letzter.antworte({ nr: letzter.post[1].nr, r: 'zwei' });
  letzter.antworte({ nr: letzter.post[0].nr, r: 'eins' });
  letzter.antworte({ nr: 999, r: 'fremd' });
  assert.deepEqual(await Promise.all([a, b]), ['eins', 'zwei']);
});

test('Meldet der Worker einen Fehler, rechnet die Seite einmal selbst', async () => {
  const rechne = await frisch();
  const gut = rechne('bot', g, 0);
  letzter.antworte({ nr: letzter.post[0].nr, fehler: 'x' });
  assert.ok(engine.zuege(g).some((m) => m.from >= 0));
  assert.equal(typeof (await gut).to, 'number');
  const schlecht = rechne('bot', null as never, 0);
  letzter.antworte({ nr: letzter.post[1].nr, fehler: 'x' });
  await assert.rejects(schlecht);
});

test('Fällt der Worker aus, holt die Seite offene Aufträge nach', async () => {
  const rechne = await frisch();
  const offen = rechne('bot', g, 0);
  letzter.onerror?.();
  assert.ok(letzter.beendet);
  assert.equal(typeof (await offen).to, 'number');
  assert.equal(typeof (await rechne('bot', g, 0)).to, 'number');
  assert.equal(letzter.post.length, 1);
});
