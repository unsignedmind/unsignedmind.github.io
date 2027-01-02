// Was beide Apps gleich rechnen müssen, geprüft an zufälligen Partien gegen die Engine
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Groesse, Modus, Seite, Stellung } from '../src/state/typen.ts';
import { baueBrowser } from './hilfen/browser.ts';

baueBrowser();
const engine = await import('../src/engine/index.js');
const { zufallsstart } = await import('../src/data/zufallsstart.js');
const { nachZug, aufgegeben } = await import('../src/state/stellung.ts');
const { istOnlineVerfuegbar } = await import('../src/online/konfig.ts');
const { dienst, setzeDienste } = await import('../src/online/dienste.ts');
const { istEinstellung } = await import('../src/stand/pruefen.ts');
const p = await import('../src/online/protokoll.ts');
const { spiegleStellung, spiegleZug } = await import('../src/online/spiegel.ts');

const zufaellig = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
const faelle = (['klassisch', 'zufall', 'armee', 'blind', 'sonder'] as const).flatMap((art) =>
  ([5, 6, 7] as const).flatMap((n) => ([0, 1] as const).map((start) => ({ art, n, start }))),
);

function beginne({ art, n, start }: { art: Modus; n: Groesse; start: Seite }): Stellung {
  if (art === 'zufall') return zufallsstart(n, start);
  const hand =
    art === 'armee'
      ? [0, 1].map((q) => engine.armee(n, engine.BUDGET[n] + (q === start ? 0 : 2), 0))
      : undefined;
  return engine.neu({ n, modus: art, start, hand });
}

test('Stand und Engine sind sich in jeder Partie einig, wer dran ist', () => {
  for (const fall of faelle)
    for (let runde = 0; runde < 5; runde++) {
      let g = beginne(fall);
      // Blind wird vorab aufgestellt, in der Datenbank beginnt die Partie mit dem Aufdecken
      while (g.blind && engine.setzen(g)) g = nachZug(g, zufaellig(engine.zuege(g)));
      let s = p.anfangsstand(fall, 0, [engine.rest(g.hand[0]), engine.rest(g.hand[1])]);
      for (let i = 0; !engine.ende(g); i++) {
        const ort = `${JSON.stringify(fall)} Zug ${i}`;
        assert.deepEqual(
          [s.n, s.dran, s.h0, s.h1],
          [i, g.turn, engine.rest(g.hand[0]), engine.rest(g.hand[1])],
          ort,
        );
        const erlaubt = engine.zuege(g);
        const m = zufaellig(erlaubt);
        const text = p.zugText(m);
        assert.match(text, p.ZUG_MUSTER);
        assert.equal(text.includes('@'), s.h0 + s.h1 > 0, ort);
        assert.deepEqual(p.liesZug(text, erlaubt), m);
        g = nachZug(g, m);
        s = p.standNach(s, fall.start, 0);
      }
      assert.equal(s.z0 + s.z1, s.n);
    }
});

test('Gespiegelt gelten dieselben Züge, und zweimal gespiegelt ist es das Original', () => {
  const texte = (g: Stellung) => engine.zuege(g).map(p.zugText).sort();
  for (const fall of faelle) {
    let g = beginne(fall);
    for (let i = 0; i < 400 && !engine.ende(g); i++) {
      const h = spiegleStellung(g);
      assert.deepEqual(spiegleStellung(h), g);
      const { n } = g.f;
      assert.deepEqual(
        engine
          .zuege(h)
          .map((m) => p.zugText(spiegleZug(n, m)))
          .sort(),
        texte(g),
      );
      const m = zufaellig(engine.zuege(g));
      // Blind stellt Seite 0 zuerst auf, gespiegelt also Seite 1: auch das muss zusammenpassen
      assert.deepEqual(spiegleStellung(nachZug(g, m)), nachZug(h, spiegleZug(n, m)));
      g = nachZug(g, m);
    }
    const ende = engine.ende(g);
    const um = engine.ende(spiegleStellung(g));
    if (ende && um)
      assert.equal(um.sieger, ende.sieger < 0 ? -1 : 1 - ende.sieger, JSON.stringify(fall));
    assert.equal(spiegleStellung(aufgegeben(g, 0)).auf, 1);
  }
});

test('Figuren und Sonderfelder überstehen den Text', () => {
  for (const n of [5, 6, 7]) {
    const g = zufallsstart(n, 1);
    const text = p.figurenText(g.b);
    assert.match(text, /^[.PNBRQpnbrq]+$/);
    assert.deepEqual(p.liesFiguren(n, text), g.b);
    for (const falsch of [text + '.', text.slice(1), '9' + text.slice(1)])
      assert.equal(p.liesFiguren(n, falsch), null);
    const { f } = engine.neu({ n, modus: 'sonder' });
    assert.deepEqual(p.liesFelder(n, p.felderText(f)), f);
  }
});

test('Codes: vier Zeichen, beim Tippen großzügig', () => {
  for (let i = 0; i < 200; i++) assert.match(p.wuerfleCode(), p.CODE);
  assert.equal(p.liesCode(' t7-k4 '), 'T7K4');
  for (const x of ['', 'T7K', 'T7K44', 'T0K4', 'TIK4', 'T.K4']) assert.equal(p.liesCode(x), null);
});

test('Fristen: Uhr erst nach dem ersten eigenen Zug, ohne Limit ein Tag', () => {
  const s = { ...p.anfangsstand({ art: 'klassisch', n: 5, start: 0 }, 1000), z0: 1 };
  assert.equal(s.dran, 1);
  assert.equal(p.uhrEnde({ zeit: 10 }, s, false), null);
  assert.ok(!p.zaehlt(s));
  const t = { ...s, z1: 1 };
  assert.ok(p.zaehlt(t));
  assert.equal(p.uhrEnde({ zeit: 10 }, t, false), 11_000);
  assert.equal(p.uhrEnde({ zeit: 10 }, t, true), 16_000);
  assert.equal(p.uhrEnde({ zeit: 0 }, t, false), null);
  assert.equal(p.anspruchAb({ zeit: 10 }, t), 71_000);
  assert.equal(p.anspruchAb({ zeit: 0 }, t), 1000 + 86_400_000);
  const b = { von: 0, n: 9, sieger: 0, grund: 'figuren', am: 1000 } as const;
  assert.equal(p.gueltigAb({ zeit: 10 }, b), 1000 + 300_000);
  assert.equal(p.gueltigAb({ zeit: 0 }, b), 1000 + 43_200_000);
});

test('Elo: gegengleich, begrenzt und nie unter 100', () => {
  assert.equal(p.eloAenderung(800, 800, 0), 12);
  assert.equal(p.eloAenderung(800, 800, 1), -12);
  assert.equal(p.eloAenderung(800, 800, -1), 0);
  for (let v0 = 100; v0 < 2500; v0 += 130)
    for (let v1 = 100; v1 < 2500; v1 += 170)
      for (const sieger of [-1, 0, 1] as const) {
        const d = p.eloAenderung(v0, v1, sieger);
        assert.ok(Math.abs(d) <= 24 && v0 + d >= 100 && v1 - d >= 100, `${v0} ${v1} ${sieger}`);
        const um = p.eloAenderung(v1, v0, sieger < 0 ? -1 : sieger ? 0 : 1);
        assert.ok(Math.abs(um + d) <= 1); // gerundet wird nur einmal, in der Sicht von Seite 0
      }
  const w = p.wertungNach(p.wertungNach(p.ANFANGSWERTUNG, 12, 's', 'a'), -5, 'n', 'b');
  const { verlauf, ...rest } = w;
  assert.deepEqual(rest, { elo: 807, best: 812, s: 1, n: 1, r: 0, letzte: 'b' });
  assert.deepEqual(verlauf, { p0: 800, p1: 812, p2: 807 });
  assert.deepEqual(p.alsEloeintrag(w).verlauf, [800, 812, 807]);
  let viele = w;
  for (let i = 0; i < 70; i++) viele = p.wertungNach(viele, i % 2 ? 1 : -1, 'r', 'c');
  const werte = p.alsEloeintrag(viele).verlauf;
  assert.deepEqual([werte.length, werte.at(-1)], [50, viele.elo]);
  const serie = p.serieNach(p.serieNach(p.serieNach(null, 's', 'a'), 's', 'b'), 'r', 'c');
  assert.deepEqual(serie, { jetzt: 0, beste: 2, letzte: 'c' });
});

test('Ohne Konfiguration ist Online aus', async () => {
  assert.equal(istOnlineVerfuegbar(), false);
  await assert.rejects(dienst('konto'), { art: 'nicht-verfuegbar' });
  const attrappe = { erstelle: async () => ({ pid: 'x', code: 'T7K4' }) } as never;
  setzeDienste({ lobby: attrappe });
  assert.equal(await dienst('lobby'), attrappe);
  setzeDienste({});
});

test('Gespeicherte Einstellungen: alte gelten weiter, online nur mit Gegner', () => {
  const o = { sp: 1, art: 'klassisch', n: 5 };
  assert.ok(istEinstellung(o));
  assert.ok(istEinstellung({ ...o, sp: 2 }));
  assert.ok(istEinstellung({ ...o, sp: 3, online: { pid: 'x', gegner: 'Mika' } }));
  assert.ok(!istEinstellung({ ...o, sp: 3 }));
  assert.ok(!istEinstellung({ ...o, sp: 4 }));
});
