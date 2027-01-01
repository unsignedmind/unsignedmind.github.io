import { useLayoutEffect, useRef } from 'react';
import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { geloest, loesungen, RAETSELTYPEN } from '../../stand/raetsel.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { routeLager, TABS, type Tab } from '../../state/route.ts';
import { useHeute } from '../useHeute.ts';
import { bahnLager, scrolleTabNachOben } from './bahn.ts';

const EINTRAEGE: readonly { tab: Tab; de: string; en: string; bild: React.ReactNode }[] = [
  {
    tab: 'menue',
    de: 'Spielen',
    en: 'Play',
    bild: <path d="M14 36q0-9 8-14l-7 3q-4 1-5-3l8-11 1-6 5 4q13 2 13 18 0 5-3 9zM10 43h28" />,
  },
  {
    tab: 'raetsel',
    de: 'Rätsel',
    en: 'Puzzles',
    bild: <path d="M7 16h10c-5-11 13-11 8 0h10v10c11-5 11 13 0 8v8H7z" />,
  },
  {
    tab: 'shop',
    de: 'Shop',
    en: 'Shop',
    bild: <path d="M10 17h28l3 25H7zM17 17v-3a7 7 0 0 1 14 0v3" />,
  },
  {
    tab: 'profil',
    de: 'Profil',
    en: 'Profile',
    bild: (
      <>
        <circle cx="24" cy="15" r="9" />
        <path d="M8 42q0-14 16-14t16 14z" />
      </>
    ),
  },
  {
    tab: 'einstellungen',
    de: 'Optionen',
    en: 'Options',
    bild: (
      <>
        <path d="M7 14h18M39 14h2M7 34h2M23 34h18" />
        <circle cx="32" cy="14" r="6" />
        <circle cx="16" cy="34" r="6" />
      </>
    ),
  },
];

// Untere Leiste. Die Marke hinter dem offenen Bereich folgt beim Wischen dem Finger, ohne dass React neu zeichnet.
export function Navigation() {
  const ref = useRef<HTMLElement>(null);
  const leiste = useLager(routeLager, (z) => z.leiste);
  const vorn = useLager(bahnLager, (z) => Math.round(z.p));
  const heute = useHeute();
  const offen =
    RAETSELTYPEN.length -
    geloest(
      heute,
      useStand(loesungen, (l) => l),
    );

  useLayoutEffect(() => {
    const zeige = () => ref.current?.style.setProperty('--p', String(bahnLager.lies().p));
    zeige();
    return bahnLager.abonniere(zeige);
  }, []);
  useLayoutEffect(() => {
    document.body.classList.toggle('mitnav', leiste);
  }, [leiste]);

  return (
    <nav id="nav" ref={ref} aria-label={L('Hauptmenü', 'Main menu')} hidden={!leiste}>
      <i aria-hidden="true" />
      {EINTRAEGE.map(({ tab, de, en, bild }) => (
        <button
          key={tab}
          type="button"
          data-tab={tab}
          aria-current={tab === TABS[vorn] ? 'page' : undefined}
          onClick={() => {
            if (tab === routeLager.lies().route) scrolleTabNachOben(tab);
            else geheZu(tab);
          }}
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            {bild}
          </svg>
          <span>{L(de, en)}</span>
          {tab === 'raetsel' && (
            <em id="offen" hidden={!offen}>
              {offen || ''}
            </em>
          )}
        </button>
      ))}
    </nav>
  );
}
