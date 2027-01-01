// Zoom mit zwei Fingern: Das Brett folgt den Fingern und rastet beim Loslassen in Nah- oder Übersicht ein.
// Während der Geste ist immer die Übersicht aufgebaut. Passend vergrößert sieht sie genauso aus wie die Nahansicht.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { nahFaktor } from '../brett/zellen.ts';

const SCHWELLE = 0.25; // Anteil des Wegs, ab dem die Ansicht wechselt
const DAUER = 160; // Einrasten in ms

interface Geste {
  ids: number[] | null; // der beiden Finger, null beim Einrasten
  ziele: Set<EventTarget>; // berührte Elemente
  abstand: number;
  start: number;
  nah: number;
  faktor: number;
}

export interface Kneifoptionen {
  n: number; // Brettgröße
  laeuft: boolean; // Partie oder Rätsel läuft, dann soll nie die ganze Seite zoomen
  darf: boolean;
  an: boolean; // gerade Übersicht?
  setze(an: boolean): void;
  aufGesperrt(): void;
}

// Ist die ganze Seite vergrößert, gehören zwei Finger dem Browser, sonst käme man schlecht wieder heraus
const seiteVergroessert = () => (window.visualViewport?.scale ?? 1) > 1.01;
const beiSeitenzoom = (f: () => void) => {
  window.visualViewport?.addEventListener('resize', f);
  return () => window.visualViewport?.removeEventListener('resize', f);
};

const abstand = ([a, b]: readonly Touch[]) =>
  Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

// Jenseits der beiden Endstufen gibt das Brett nur noch wenig nach
function gedaempft(faktor: number, nah: number): number {
  const grenze = Math.min(nah, Math.max(1, faktor));
  return grenze * (faktor / grenze) ** 0.2;
}

const anteilNah = (faktor: number, nah: number) =>
  Math.min(1, Math.max(0, (faktor - 1) / (nah - 1)));

// kneifbar und kneift sind Klassen des Spielfelds. Der Browser liest schon vor der Berührung, ob er selbst zoomen darf.
export function useKneifen(
  spiel: RefObject<HTMLElement | null>,
  brett: RefObject<HTMLElement | null>,
  optionen: Kneifoptionen,
): { kneifbar: boolean; kneift: boolean } {
  const [kneift, setzeKneift] = useState(false);
  const vergroessert = useSyncExternalStore(beiSeitenzoom, seiteVergroessert);
  const aktuell = useRef(optionen);
  useLayoutEffect(() => {
    aktuell.current = optionen;
  });

  useEffect(() => {
    const feld = spiel.current;
    if (!feld) return;
    let geste: Geste | null = null;
    let einrasten: ReturnType<typeof setTimeout> | undefined;

    const moeglich = () => aktuell.current.darf && aktuell.current.laeuft;
    const gehoertUns = () => aktuell.current.laeuft && !seiteVergroessert();
    const finger = (e: TouchEvent, ids: number[]) =>
      ids.map((id) => [...e.touches].find((t) => t.identifier === id)).filter((t) => !!t);

    function zeige(g: Geste, faktor: number) {
      g.faktor = faktor;
      brett.current?.style.setProperty('transform', `scale(${faktor})`);
      brett.current?.style.setProperty('--nah', String(anteilNah(faktor, g.nah)));
    }

    function beginne(e: TouchEvent) {
      if (geste) return e.preventDefault();
      if (e.touches.length !== 2 || !gehoertUns()) return;
      const beide = [...e.touches];
      if (!beide.every((t) => feld?.contains(t.target as Node))) return;
      e.preventDefault(); // weder Seitenzoom noch Tipp auf ein Feld
      const { n, an, aufGesperrt } = aktuell.current;
      if (!moeglich()) return aufGesperrt();
      const nah = nahFaktor(n);
      geste = {
        ids: beide.map((t) => t.identifier),
        ziele: new Set(beide.map((t) => t.target)),
        abstand: Math.max(1, abstand(beide)),
        start: an ? 1 : nah,
        nah,
        faktor: 1,
      };
      // Der Umbau entfernt die berührten Felder. Ihre Ereignisse kommen dann nur noch bei ihnen selbst an.
      for (const ziel of geste.ziele) {
        ziel.addEventListener('touchmove', bewege, { passive: false });
        ziel.addEventListener('touchend', beende, { passive: false });
        ziel.addEventListener('touchcancel', beende);
      }
      zeige(geste, geste.start);
      setzeKneift(true);
    }

    function bewege(ev: Event) {
      const e = ev as TouchEvent;
      if (!geste?.ids) return;
      if (e.cancelable) e.preventDefault();
      if (!moeglich()) return raeumeAuf(); // Partie währenddessen beendet
      const beide = finger(e, geste.ids);
      if (beide.length === 2)
        zeige(geste, gedaempft((geste.start * abstand(beide)) / geste.abstand, geste.nah));
    }

    function beende(ev: Event) {
      const e = ev as TouchEvent;
      if (e.cancelable) e.preventDefault();
      if (!geste?.ids || finger(e, geste.ids).length === 2) return;
      if (!moeglich()) return raeumeAuf();
      const { start, nah, faktor } = geste;
      const warWeit = start === 1;
      const anteil = anteilNah(faktor, nah);
      const wechselt = e.type === 'touchend' && (warWeit ? anteil : 1 - anteil) > SCHWELLE;
      const weit = warWeit !== wechselt;
      loeseFinger();
      zeige(geste, weit ? 1 : nah);
      const dauer = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DAUER;
      brett.current?.animate(
        [
          { transform: `scale(${faktor})`, '--nah': anteil },
          { transform: `scale(${geste.faktor})`, '--nah': weit ? 0 : 1 },
        ],
        { duration: dauer, easing: 'ease-out' },
      );
      einrasten = setTimeout(() => {
        if (moeglich() && wechselt) aktuell.current.setze(weit);
        raeumeAuf();
      }, dauer);
    }

    function loeseFinger() {
      for (const ziel of geste?.ziele ?? []) {
        ziel.removeEventListener('touchmove', bewege);
        ziel.removeEventListener('touchend', beende);
        ziel.removeEventListener('touchcancel', beende);
      }
      if (geste) geste.ids = null;
    }

    function raeumeAuf() {
      loeseFinger();
      geste = null;
      brett.current?.style.removeProperty('transform');
      brett.current?.style.removeProperty('--nah');
      setzeKneift(false);
    }

    // Safari meldet den Seitenzoom zusätzlich über eigene Ereignisse
    const verhindere = (e: Event) => {
      if (geste || (feld.contains(e.target as Node) && gehoertUns())) e.preventDefault();
    };
    const SAFARI = ['gesturestart', 'gesturechange'];
    feld.addEventListener('touchstart', beginne, { passive: false });
    for (const art of SAFARI) document.addEventListener(art, verhindere, { passive: false });
    return () => {
      feld.removeEventListener('touchstart', beginne);
      for (const art of SAFARI) document.removeEventListener(art, verhindere);
      clearTimeout(einrasten);
      if (geste) raeumeAuf();
    };
  }, [spiel, brett]);

  return { kneifbar: optionen.laeuft && !vergroessert, kneift };
}
