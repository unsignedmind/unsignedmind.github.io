import { L } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import { Pfad } from '../../ui/Svg.tsx';
import { bietetAn, installLager, oeffneAnleitung } from './installieren.ts';

// Auf der Startseite
export function InstallKnopf() {
  const da = useLager(installLager, bietetAn);
  return (
    <button type="button" id="instauf" hidden={!da} onClick={oeffneAnleitung}>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="2.5" width="12" height="19" rx="3" />
        <path d="M12 7v7M9 11.5l3 3 3-3" />
      </svg>
      <span>
        <b>{L('Als App installieren', 'Install as an app')}</b>
        <small>{L('Kostenlos, ohne App Store', 'Free, no app store needed')}</small>
      </span>
      <Pfad d="M9 5l7 7-7 7" />
    </button>
  );
}
