// Wege zwischen den Bildschirmen. Der Hash der Adresse trägt den Namen der Route, damit „Zurück“ funktioniert.
// Was davon zu sehen ist, steht in state/route.ts.
import { raetselLager, KEINE_WAHL } from './state/raetsel.ts';
import {
  ELTERN,
  istArchivquelle,
  istTab,
  OHNE_LEISTE,
  routeLager,
  tiefe,
  wurzel,
  type Route,
} from './state/route.ts';
import { rueckblickLager } from './state/rueckblick.ts';
import { leereAuswahl } from './state/tisch.ts';

export { istTab, type Route } from './state/route.ts';

// Verhalten je Route, Reihenfolge in geheZu. Alle dürfen mehrfach laufen.
export interface Routenhaken {
  pruefe?(): Route | false | null; // vor dem Wechsel; ein Routenname leitet um, false bricht ab
  betrete?(vorher: Route | ''): void; // bereitet den Zustand vor, bevor der Bildschirm erscheint
  danach?(): void;
  verlasse?(): void; // bei jedem Wechsel zu einer anderen Route, auch wenn diese hier nicht offen war
  zurueck?(): Route; // Ziel für „Zurück“, wenn es nicht die übergeordnete ist
}

let HAKEN: Partial<Record<Route, Routenhaken>> = {};
const eintraege = () => Object.entries(HAKEN) as [Route, Routenhaken][];

export function geheZu(ziel: string, sofort = false): void {
  const route = Object.hasOwn(ELTERN, ziel) ? (ziel as Route) : 'menue';
  const umleitung = HAKEN[route]?.pruefe?.();
  if (umleitung === false) return;
  if (umleitung) return geheZu(umleitung, sofort);

  const { route: vorher, tab, nr, archivVon } = routeLager.lies();
  const neu = route !== vorher;
  const zwischenTabs = istTab(route) && istTab(vorher);
  const rueck = tiefe(route) < tiefe(vorher) || (route === 'partien' && vorher === 'rueckblick');
  routeLager.setze({
    route,
    leiste: !OHNE_LEISTE.includes(route),
    tab: istTab(route) ? route : tab,
    archivVon: route === 'rueckblick' && istArchivquelle(vorher) ? vorher : archivVon,
    ...(neu && {
      vorher,
      nr: nr + 1,
      richtung: sofort || zwischenTabs ? null : rueck ? 'rueck' : 'vor',
      fokus: !sofort,
    }),
  });
  for (const [name, haken] of eintraege()) if (name !== route) haken.verlasse?.();
  if (neu) {
    leereAuswahl();
    raetselLager.setze({ wahl: KEINE_WAHL, bewegung: null });
  }
  HAKEN[route]?.betrete?.(vorher);
  // Beim Wischen sind auch die Nachbarn zu sehen
  if (istTab(route) && !istTab(vorher))
    for (const [name, haken] of eintraege())
      if (istTab(name) && name !== route) haken.betrete?.(vorher);
  HAKEN[route]?.danach?.();

  if (location.hash.slice(1) === route) return;
  if (zwischenTabs) history.replaceState(null, '', '#' + route);
  else location.hash = route;
}

// Knöpfe mit festem Ziel. Wer so geht, kommt nicht mehr in die Partie zurück, aus der die Anleitung geöffnet wurde.
export function geheUeberLink(ziel: Route): void {
  routeLager.setze({ herkunft: null });
  geheZu(ziel);
}

// Öffnet die Anleitung aus einer Partie heraus, „Zurück“ führt wieder dorthin
export function oeffneAnleitung(): void {
  const herkunft = routeLager.lies().route === 'onlinepartie' ? 'onlinepartie' : 'partie';
  geheZu('regeln');
  routeLager.setze({ herkunft, leiste: false }); // die Partie läuft noch
}

export function geheZurueck(): void {
  const { route, herkunft, archivVon } = routeLager.lies();
  if (!route) return geheZu('menue');
  if (route === 'regeln' && herkunft) {
    routeLager.setze({ herkunft: null });
    return geheZu(herkunft);
  }
  geheZu(
    route === 'rueckblick' && rueckblickLager.lies().r?.archiv
      ? archivVon
      : (HAKEN[route]?.zurueck?.() ?? ELTERN[route] ?? wurzel(route)),
  );
}

// Danach mit geheZu die erste Route öffnen
export function starteRouter(haken: Readonly<Record<Route, Routenhaken>>): void {
  HAKEN = haken;
  addEventListener('hashchange', () => {
    const route = location.hash.slice(1) || 'menue';
    if (route !== routeLager.lies().route) geheZu(route);
  });
}
