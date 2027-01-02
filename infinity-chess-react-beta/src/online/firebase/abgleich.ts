// Stand des Kontos, Buchungen, Bot-Partien und Fortschritt in der Datenbank. Gerechnet wird in stand/.
import {
  endBefore,
  get,
  limitToLast,
  onValue,
  orderByChild,
  query,
  ref,
  update,
} from 'firebase/database';
import { fehlendes, liesFortschritt } from '../../stand/fortschritt.ts';
import { liesKontostand, type Fortschritt, type Kontostand } from '../../stand/kontostand.ts';
import { istObjekt, istZahl } from '../../state/speicher.ts';
import { warte } from '../../lib/zeit.ts';
import { Onlinefehler } from '../fehler.ts';
import { BOTPARTIE_ZEICHEN } from '../protokoll.ts';
import type { Abbestellen, AbgleichDienst, Botpartie } from '../vertrag.ts';
import { db, mitFrist, pfad, uebersetze } from './app.ts';

const VERSUCHE = 6;

// Eigenes Schreiben meldet Firebase sofort an die Beobachter zurück, auch wenn der Server es danach ablehnt. Wer eine
// Buchung daraufhin für erledigt hält, verliert sie. Deshalb schweigt beobachteKonto, bis der Server geantwortet hat.
let unterwegs: Promise<void> | null = null;
const wartende = new Set<() => void>();

async function schreibe(werte: Record<string, unknown>): Promise<void> {
  // Nach Ablauf der Frist kann die vorige Schreibung noch kommen, erst ihr Ausgang macht den Stand wieder lesbar
  while (unterwegs) await mitFrist(unterwegs);
  const vorgang = update(ref(db), werte);
  const ende = vorgang.then(
    () => {},
    () => {},
  );
  unterwegs = ende;
  void ende.then(() => {
    unterwegs = null;
    // Erst bekommt der Aufrufer sein Ergebnis
    setTimeout(() => {
      if (!unterwegs) for (const melde of [...wartende]) melde();
    });
  });
  await mitFrist(vorgang);
}

async function lies(...teile: readonly string[]): Promise<unknown> {
  while (unterwegs) await mitFrist(unterwegs);
  return (await mitFrist(get(pfad(...teile)))).val();
}

const istAbgelehnt = (e: unknown) => e instanceof Onlinefehler && e.art === 'abgelehnt';
// undefined mag Firebase nicht
const blank = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

// Nur, was sich ändert: Die Auswahl im Shop schreibt ein anderes Gerät auch ohne Buchung
function aenderungen(uid: string, alt: Kontostand | null, neu: Kontostand) {
  const felder = Object.entries(blank(neu)).filter(
    ([k, wert]) =>
      wert !== undefined &&
      JSON.stringify(wert) !== JSON.stringify(blank(alt?.[k as keyof Kontostand] ?? null)),
  );
  return Object.fromEntries(felder.map(([k, wert]) => [`konto/${uid}/${k}`, wert]));
}

function beobachte(pfadteile: readonly string[], melde: (x: unknown) => void): Abbestellen {
  let wert: unknown;
  let neu = false;
  const weiter = () => {
    if (!neu || unterwegs) return;
    neu = false;
    melde(wert);
  };
  wartende.add(weiter);
  const ab = onValue(
    pfad(...pfadteile),
    (s) => {
      wert = s.val();
      neu = true;
      weiter();
    },
    () => {}, // nach dem Abmelden
  );
  return () => {
    wartende.delete(weiter);
    ab();
  };
}

// Eintrag für Eintrag, damit ein abgelehnter die anderen nicht aufhält
const alsWerte = (uid: string, x: Fortschritt): [string, unknown][] =>
  Object.entries(x).flatMap(([teil, eintraege]) =>
    Object.entries(eintraege as Record<string, unknown>).map(([k, wert]): [string, unknown] => [
      `fortschritt/${uid}/${teil}/${k}`,
      blank(wert),
    ]),
  );

export const abgleichDienst: AbgleichDienst = {
  beobachteKonto: (uid, f) => beobachte(['konto', uid], (x) => f(liesKontostand(x))),
  beobachteFortschritt: (uid, f) =>
    beobachte(['fortschritt', uid], (x) => f(liesFortschritt(x))),

  async buche(uid, b, neu) {
    for (let versuch = 1; ; versuch++) {
      const [da, roh] = await Promise.all([lies('buchungen', uid, b.id), lies('konto', uid)]);
      const alt = liesKontostand(roh);
      if (da !== null) return { ergebnis: 'schon', konto: alt };
      const k = neu(alt);
      if (!k) return { ergebnis: 'verfallen', konto: alt };
      try {
        await schreibe({
          [`buchungen/${uid}/${b.id}`]: { kronen: b.kronen, am: b.am, nr: k.nr },
          ...aenderungen(uid, alt, k),
        });
        return { ergebnis: 'gebucht', konto: k };
      } catch (e) {
        // Abgelehnt heißt meist: Ein anderes Gerät war schneller. Dann aus dem neuen Stand noch einmal.
        if (!istAbgelehnt(e) || versuch === VERSUCHE) throw e;
        await warte(50 * versuch * Math.random());
      }
    }
  },

  async setzeAuswahl(uid, auswahl) {
    await schreibe(
      Object.fromEntries(
        Object.entries(auswahl).map(([art, id]) => [`konto/${uid}/auswahl/${art}`, id]),
      ),
    );
  },

  async ergaenzeFortschritt(uid, x) {
    const fehlt = async () => {
      const neues = fehlendes(liesFortschritt(await lies('fortschritt', uid)), x);
      return neues ? alsWerte(uid, neues) : [];
    };
    const werte = await fehlt();
    if (!werte.length) return;
    try {
      return await schreibe(Object.fromEntries(werte));
    } catch (e) {
      if (!istAbgelehnt(e)) throw e;
    }
    let fehler: unknown = null;
    for (const [k, wert] of await fehlt())
      try {
        await schreibe({ [k]: wert });
      } catch (e) {
        if (!istAbgelehnt(e)) throw e;
        fehler = e;
      }
    if (fehler) throw fehler;
  },

  async legeBotpartie(uid, { id, am, d }) {
    if (d.length > BOTPARTIE_ZEICHEN) throw new Onlinefehler('abgelehnt');
    await schreibe({ [`botpartien/${uid}/${id}`]: { am, d } });
  },

  async ladeBotpartien(uid, { vor, hoechstens }) {
    const neueste = [
      orderByChild('am'),
      ...(vor === undefined ? [] : [endBefore(vor)]),
      limitToLast(hoechstens),
    ];
    try {
      const partien: Botpartie[] = [];
      const s = await mitFrist(get(query(pfad('botpartien', uid), ...neueste)));
      s.forEach((kind) => {
        const x: unknown = kind.val();
        if (istObjekt(x) && istZahl(x.am) && typeof x.d === 'string')
          partien.push({ id: kind.key, am: x.am, d: x.d });
      });
      return partien.reverse();
    } catch (e) {
      throw uebersetze(e);
    }
  },
};
