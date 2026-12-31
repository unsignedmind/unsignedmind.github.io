// Vom Home-Bildschirm gestartet zeigt iOS die Seite über den ganzen Bildschirm, meldet sie aber manchmal um die
// Statusleiste zu niedrig. Was unten kleben soll, hinge dann zu hoch. --fehlt gleicht das aus.
const STATUSLEISTE = 100; // mehr kann nicht fehlen, dann hat es einen anderen Grund

function miss() {
  const lang = Math.max(screen.width, screen.height),
    kurz = Math.min(screen.width, screen.height),
    [breit, hoch] = matchMedia('(orientation: portrait)').matches ? [kurz, lang] : [lang, kurz],
    fehlt = hoch - innerHeight;
  // Schmaler als der Bildschirm: geteilte Ansicht auf dem iPad
  const gilt = innerWidth === breit && fehlt > 0 && fehlt <= STATUSLEISTE;
  document.documentElement.style.setProperty('--fehlt', (gilt ? fehlt : 0) + 'px');
}

export function initBildschirmhoehe() {
  if (!navigator.standalone) return; // gibt es nur auf iPhone und iPad
  miss();
  for (const ereignis of ['resize', 'orientationchange', 'pageshow'])
    addEventListener(ereignis, miss);
  document.addEventListener('visibilitychange', miss);
}
