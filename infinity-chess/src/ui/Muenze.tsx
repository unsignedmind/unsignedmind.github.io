import { L } from '../i18n/sprache.ts';
import { geheZu } from '../router.ts';
import { konto } from '../stand/konto.ts';
import { useStand } from '../state/hooks.ts';

// Zeichen der Kronen, in jedem Design golden
export const Muenze = () => (
  <svg className="muenze" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" />
    <path d="M6.8 16.5L5.8 8.7l3.6 2.8L12 7l2.6 4.5 3.6-2.8-1 7.8z" />
  </svg>
);

// Kontostand, führt zur Erklärung der Kronen
export function Kontoknopf() {
  const n = useStand(konto, (k) => k.stand);
  return (
    <button
      type="button"
      className="konto"
      aria-label={L(`${n} Kronen. So bekommst du mehr`, `${n} crowns. How to get more`)}
      onClick={() => geheZu('kronen')}
    >
      <Muenze />
      <span>{n}</span>
    </button>
  );
}
