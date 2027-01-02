// Je Route ihr Verhalten und ihr Bildschirm. Fehlt eine, meldet es TypeScript.
import type { ComponentType } from 'react';
import { RegelnBasis } from './features/anleitung/RegelnBasis.tsx';
import { RegelnFiguren } from './features/anleitung/RegelnFiguren.tsx';
import { RegelnHilfen } from './features/anleitung/RegelnHilfen.tsx';
import { RegelnModi } from './features/anleitung/RegelnModi.tsx';
import { kapitelHaken } from './features/anleitung/route.ts';
import { PartienSchirm } from './features/archiv/PartienSchirm.tsx';
import { partienHaken } from './features/archiv/route.ts';
import { ArmeeSchirm } from './features/einrichten/ArmeeSchirm.tsx';
import { EinrichtenSchirm } from './features/einrichten/EinrichtenSchirm.tsx';
import { armeeHaken, einrichtenHaken } from './features/einrichten/route.ts';
import { einstellungenHaken } from './features/einstellungen/route.ts';
import { ErfolgeSchirm } from './features/erfolge/ErfolgeSchirm.tsx';
import { erfolgeHaken } from './features/erfolge/route.ts';
import { LektionSchirm } from './features/lernen/LektionSchirm.tsx';
import { RegelnSchirm } from './features/lernen/RegelnSchirm.tsx';
import {
  lektionHaken,
  regelnHaken,
  strategieHaken,
  trainingHaken,
  uebungHaken,
} from './features/lernen/route.ts';
import { StrategieSchirm } from './features/lernen/StrategieSchirm.tsx';
import { TrainingSchirm } from './features/lernen/TrainingSchirm.tsx';
import { UebungSchirm } from './features/lernen/UebungSchirm.tsx';
import { menueHaken } from './features/menue/route.ts';
import { PartieSchirm } from './features/partie/PartieSchirm.tsx';
import { partieHaken } from './features/partie/route.ts';
import { KurveSchirm } from './features/profil/KurveSchirm.tsx';
import { elokurveHaken, profilHaken } from './features/profil/route.ts';
import { AufgabeSchirm } from './features/raetsel/AufgabeSchirm.tsx';
import { aufgabeHaken, raetselHaken } from './features/raetsel/route.ts';
import { rueckblickHaken } from './features/rueckblick/route.ts';
import { RueckblickSchirm } from './features/rueckblick/RueckblickSchirm.tsx';
import { KronenSchirm } from './features/shop/KronenSchirm.tsx';
import { kronenHaken, shopHaken, wareHaken } from './features/shop/route.ts';
import { WareSchirm } from './features/shop/WareSchirm.tsx';
import type { Route, Routenhaken } from './router.ts';
import type { Tab } from './state/route.ts';

export const HAKEN: Readonly<Record<Route, Routenhaken>> = {
  menue: menueHaken,
  raetsel: raetselHaken,
  shop: shopHaken,
  profil: profilHaken,
  einstellungen: einstellungenHaken,
  einrichten: einrichtenHaken,
  armee: armeeHaken,
  ware: wareHaken,
  kronen: kronenHaken,
  partie: partieHaken,
  rueckblick: rueckblickHaken,
  aufgabe: aufgabeHaken,
  partien: partienHaken,
  elokurve: elokurveHaken,
  erfolge: erfolgeHaken,
  regeln: regelnHaken,
  training: trainingHaken,
  uebung: uebungHaken,
  strategie: strategieHaken,
  lektion: lektionHaken,
  'regeln-basis': kapitelHaken,
  'regeln-figuren': kapitelHaken,
  'regeln-modi': kapitelHaken,
  'regeln-hilfen': kapitelHaken,
};

export const SCHIRME: Readonly<Record<Exclude<Route, Tab>, ComponentType>> = {
  einrichten: EinrichtenSchirm,
  armee: ArmeeSchirm,
  ware: WareSchirm,
  kronen: KronenSchirm,
  partie: PartieSchirm,
  rueckblick: RueckblickSchirm,
  aufgabe: AufgabeSchirm,
  partien: PartienSchirm,
  elokurve: KurveSchirm,
  erfolge: ErfolgeSchirm,
  regeln: RegelnSchirm,
  training: TrainingSchirm,
  uebung: UebungSchirm,
  strategie: StrategieSchirm,
  lektion: LektionSchirm,
  'regeln-basis': RegelnBasis,
  'regeln-figuren': RegelnFiguren,
  'regeln-modi': RegelnModi,
  'regeln-hilfen': RegelnHilfen,
};
