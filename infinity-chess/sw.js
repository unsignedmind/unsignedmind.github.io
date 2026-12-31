// Offline und Updates: Die App läuft immer aus dem Speicher. Eine neue Version wird im Hintergrund geladen
// und wartet, bis jemand „Aktualisieren“ drückt. Version und Dateiliste schreibt `npm run release`.

// release:start
const VERSION = '31.12.2026, 15:21';
const DATEIEN = {
  './': 'sha256-OrcKoJFZx6cCtE2gQThtWI5CUv0Hcbfp9Ayd5XV5VZk=',
  'manifest.webmanifest': 'sha256-wCc7VxrmOCP7gEOoEQipoWEOpXxAHpONnFdlZy7Eec0=',
  'apple-touch-icon.png': 'sha256-IzimiA93Df7ikwvbPosrEcMvIPOdPuG/z4TrnPQT1MM=',
  'icon-192.png': 'sha256-LSMleHdgPVI+nGzjzfG9T3PaWpRvV8jvmcRypDDjV9w=',
  'icon-512.png': 'sha256-SniX7vg8jHqrQcoBE2fNQnZx+WFNtqB46/o+uTMXFAs=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-500.woff2': 'sha256-il/X848qsohbOj/+d3GXrxHRUljPBDBQDAO5WspEpZk=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-800.woff2': 'sha256-M5PUuhi5iMZDlUnLQRacZODk9UXd8ZJbV2QPlShLQMI=',
  'styles/anleitung.css': 'sha256-vboHIbi28e01FIPOIdKVNW/1VB0zHlRSt8v32qb4A6A=',
  'styles/archiv.css': 'sha256-92ApZ+up8rxPhBavWRKQwhN/3VNQE8ZMAhdAMBWamgQ=',
  'styles/armee.css': 'sha256-LGQ/vmVJ59Q5Q39zxrlQknAFiD8DVOwVObYOeK3iVsI=',
  'styles/bausteine.css': 'sha256-Q+NMDmPeHVnnSONtGzzFkM5gsWn+H35+/2ruKfXVg4c=',
  'styles/brett.css': 'sha256-squJ3hG0amlMphUlzqAzjrdwOyKO1UiBqwQJG+dJFug=',
  'styles/dialog.css': 'sha256-79zISJbS3eQEkkNdD8O9UoR5fPp+BonrthhoKKElBGM=',
  'styles/einrichten.css': 'sha256-P9CxlLsmE7m4x84zWiSgdvWW+rxGOKljDGT6NOH7Kms=',
  'styles/einstellungen.css': 'sha256-nHSWUdPljhnjm+l2LGOaUX5I9nr4Gx0mYJdGJcL+U8I=',
  'styles/grundlage.css': 'sha256-XDty3qRH1N43OYKsOo79R7dM9x8zr9eczC1gPIxsuqg=',
  'styles/installieren.css': 'sha256-ZA1b0gHlB47vVvYqRF2B4XW9hFJUdDksQ4/8XnYCsR0=',
  'styles/menue.css': 'sha256-gA6ki67TVbeeJxS3O7RpgvohgZ558eThBRKici2VSzc=',
  'styles/overlay.css': 'sha256-pUWs+LgXYGkjgcb+vkqqHe+9ZUYz5Q5wdA5+izcRDmw=',
  'styles/profil.css': 'sha256-lkPyRNh2Bl2GBlJ3YjeVx0xIO6exSzjq0Y1xW7kvnYY=',
  'styles/raetsel.css': 'sha256-mcZBvUtjnRpc6D0+3Pw70rDqJUAtKjbQ/OEiVK771Ik=',
  'styles/rueckblick.css': 'sha256-OO28aPz2YrjKYDNUsArKd9cBZjNalo+B/Lyp2h+Je90=',
  'styles/schriften.css': 'sha256-ovNQuOyYpqXGw75dUOAm5Gu0rf+Z5Lwp2ih/lKO7RW8=',
  'styles/spielfeld.css': 'sha256-q9kQ4PMK5j1NBgYrNdUW0H5/cTvxwV6WaP/Wzb7J7Ww=',
  'styles/tabs.css': 'sha256-dOhmvgu7qqMnd9IqWb8BFfaR88uTpj1gQPZUSRekw4I=',
  'styles/update.css': 'sha256-qjShhASg6gSNJtZA+y7dtKJ7YcNijmRJ9+0Sa0DtP5k=',
  'src/data/botelo.js': 'sha256-jZ4BNQt3fCkoKNGLTCrq4unmrzDNBJL/zIVvMWHyX+4=',
  'src/data/neuigkeiten.js': 'sha256-8nNSWriRdYcg3W80ZN5eV8hcUXLTXbdSg0K/SYNj//8=',
  'src/data/startstellungen.js': 'sha256-kWZW8tU9TZV7C70O34I8WYPJP1jHiDmrEb+3BNdH5qU=',
  'src/data/tagesraetsel.js': 'sha256-GbQ8ukEqVBuIa8DeRcJiW4YwkjCT0ECzMOgfFvoQBxg=',
  'src/engine/analyse.js': 'sha256-79MhfQRuCn/SwamPzUebOB0FlWxH0LwCXaNWGAwP5s8=',
  'src/engine/armee.js': 'sha256-TofXQPo8aSOeEjfTnpjilFMqV5y7YykA9e/1C9kS8X0=',
  'src/engine/bewertung.js': 'sha256-W5BruIKGVL0TS2VD+dVLVivO+ba3oTjnJ+NpryGjO88=',
  'src/engine/bot.js': 'sha256-8KJDcB70PYGXARoktTZzFyn6QwUsKOySrT+62j+garM=',
  'src/engine/brett.js': 'sha256-hYqZb2aIEmL6HT/X8hNtk3OhA598duLPPejpxovpvoA=',
  'src/engine/coach.js': 'sha256-C1ixr7W6FW7NYnu+/VGKZtPzFnHBrupJp/WyZSWWvzI=',
  'src/engine/folgen.js': 'sha256-hkrrTx47ro7rth6goLUrQdA7wJ0MgKB0BV+E4R9jXQw=',
  'src/engine/index.js': 'sha256-nHQJqwqQvO2SISjkARyza4DQZHX3+WsxNeSaGwVR8NM=',
  'src/engine/konstanten.js': 'sha256-gGIP+CDhoxRipbUnoW5NjKt9Qj2j/MIMF2iErDEJfHs=',
  'src/engine/notation.js': 'sha256-EGzWiV+sjFmkbZ3XGCb5rVyJE2o5OLRed9qV9ujcDLk=',
  'src/engine/raetsel.js': 'sha256-hXRCS9QIJJYsWaTPfzwokI12JE/GS+hvJp5Me4pesTY=',
  'src/engine/rechner.js': 'sha256-30Sow6o41oD2tNJgrbWXspHQmmesROZ3Mth3Jt0MCMI=',
  'src/engine/regeln.js': 'sha256-EYR0Va69Wq8dp15W0wN8sUAb46Fe5Ve8lTdwWCanTD4=',
  'src/engine/suche.js': 'sha256-wwEh8sDQj/F5+nGFUt2+Rl3IbMwjZAzomHwvH8a6Ew0=',
  'src/engine/tiefensuche.js': 'sha256-d3h4JLoALye+dcnooN37tiOlNg1NXwXh0DVZhdD6n/4=',
  'src/engine/wege.js': 'sha256-U8Bzz9tuSzRt3pUf5WC434LFXdjVwZB3uWjIC6Ejmy0=',
  'src/engine/worker.js': 'sha256-SIToF5Yc0pP3SiyRkZvGsCZ9aNPGVGiYpmcs3B3MLL0=',
  'src/features/anleitung/anleitung.js': 'sha256-IPCrOFBIuTmvZ//RsGR7m+U7sdGHKXDRorlKWvzHeMA=',
  'src/features/archiv/archiv.js': 'sha256-2y9SLPBZtxB2SxnVmzfsz1XUBUcDBpxe1/n+s7Hwcqs=',
  'src/features/archiv/daten.js': 'sha256-fZuN2xKue3u8XT5G73rCcPSPnZOqiVmqmn0LFEgBcTo=',
  'src/features/coach/text.js': 'sha256-n5T3DyX5x2m/pCTqSQ1kEE8rTSCjEU9O4Awje2Buv4M=',
  'src/features/coach/tipp.js': 'sha256-G703e/sVf2ZjeBged+6hEGI4mhRHyulRqnr2s5EZyPQ=',
  'src/features/coach/wende.js': 'sha256-kZfny4rA/u646+4dgcmW9WlYYfUfCM3vQII9pzcmFUw=',
  'src/features/einrichten/armee.js': 'sha256-9FMUWiK6vWJ891h3n9RSwWztr8m0R8LIDgVSc6G0jjg=',
  'src/features/einrichten/einrichten.js': 'sha256-yp7lONgKaRwvoYtx34uANV39r6Fsvhn1cjwznnVcmiI=',
  'src/features/installieren/bilder.js': 'sha256-78kEJ3SeBIfQYZ2KChkBQGeVg0t12bN9hrcT/i43sPQ=',
  'src/features/installieren/geraet.js': 'sha256-EfcJWgMp/PRX0N4OvJYx2EKeLusM9kdvUymQzCAFVfI=',
  'src/features/installieren/popup.js': 'sha256-9kT4yLiy2J6HjBHMFFyYnNpzOp8xAM341vDX8MJ2GkQ=',
  'src/features/menue/menue.js': 'sha256-LAdxp9cGAwvqntx9Nf8UaQsYi1VmOo3X4OdzLR8BWrI=',
  'src/features/partie/ablauf.js': 'sha256-gUo8a7SQ+X90ZgZyDwaqHcqp3DfA1YfVNUL7SEPs0NM=',
  'src/features/partie/ansicht.js': 'sha256-UVfwGAhJVLagAanyiC/tgKNHPOZAGCYDsIOw8p+ow0M=',
  'src/features/partie/coach.js': 'sha256-eA4JQ8pG4WISmCHcWum3VOhHC8iYEaSqe/+roDi5x+g=',
  'src/features/partie/ende.js': 'sha256-zrcq22r7dXsddySYtO7DlpHlbHyYwSWIygOcpKQQxBU=',
  'src/features/partie/kneifen.js': 'sha256-gdnp/UxQfA2mpakJV+vxhR0VqPVsmOAP+HdyLehG2R4=',
  'src/features/partie/neu.js': 'sha256-sZuGbMVBiEr/oERzQfhrqeJ94wWitjmpjyvu868+L0A=',
  'src/features/partie/optionen.js': 'sha256-xaoWB9gHjvsjnPRqzxjjPBFIuUigPIGEvrwpfFFFLS8=',
  'src/features/partie/rueckfrage.js': 'sha256-tnMilB67S9MM6QvhOrJh4jZl30HX+8nFH8kBXaCHUPk=',
  'src/features/partie/steuerung.js': 'sha256-IIoFncfY/Jzk9UVoIxsW87gXZ3dFN1VCGrOPis55V0g=',
  'src/features/partie/uhr.js': 'sha256-hhp33vzlyMXqADWtxo88vmJ4aU7aTbfitOovSlyX3sk=',
  'src/features/partie/zufallsstart.js': 'sha256-wMsI/k7jjAzHoOwUhCVFfc9ekFtnXatF90bSMA+U1IQ=',
  'src/features/profil/elo.js': 'sha256-QoC5yKW/N/YCHDAhHMxd/ltm+Rd43CtLynoo+GDNIC0=',
  'src/features/profil/profil.js': 'sha256-kZJBZqsp9fAF+eH2fHuY8RensQQOJMbew1uJFw3gKnM=',
  'src/features/raetsel/ansicht.js': 'sha256-XSr94w0YgW46UxtqjwovqKM8ybDYzkfhGIN+9wt07lk=',
  'src/features/raetsel/kalender.js': 'sha256-gi2rEYjhISf0ne/WEg5Fcv7W8nCb6NYLvyzemo/qQ9k=',
  'src/features/raetsel/raetsel.js': 'sha256-vwbqYol6/jVBP6XPhJzOeK9B45dVTVRRPDYcBqcJ+T0=',
  'src/features/raetsel/steuerung.js': 'sha256-7iYSffsquh8wMWRTxqcaNJtxz8WVPNvGzLtH89QhrME=',
  'src/features/rueckblick/analyse.js': 'sha256-1wICCfOjJo2HXlgxZPifoiVtQIhBFeDBySJ43KQRnLs=',
  'src/features/rueckblick/ansicht.js': 'sha256-v/nNKLOUkcMmXTizzcLSE5sZKI6s+5570zcXgK+Szhg=',
  'src/features/rueckblick/blaettern.js': 'sha256-Cu8ZLTb0mW/LOL6aKXSS5/5Pk32ZioTY3NGYIM1o8FM=',
  'src/features/rueckblick/chance.js': 'sha256-RTEnOOnGSLbOVtrSGRJhTutl8Xrd0xKNTee3oAguNts=',
  'src/features/rueckblick/steuerung.js': 'sha256-yt5O7Tzz6GLAV93jAPpcdF1OkAXwcvCEkNG9IYqPriM=',
  'src/features/sprachwahl/sprachwahl.js': 'sha256-e+ezCMDxMgQRc8g2rMksdrQUBU5zR2o6sHOKvdBWd3Q=',
  'src/features/statistik/daten.js': 'sha256-0mO6xK4dLmrfcWPv6kntl+asyz4YBaDjX3sLGn3rEE0=',
  'src/features/statistik/elo.js': 'sha256-wbBX5723nybfy89qjp5GQsgKyL/3WRChd7u2Vc1smkY=',
  'src/features/update/neuigkeiten.js': 'sha256-QN4PMasu3B9aQeGbAhQEJU6xUxOwQC89YsAQ3B3DOXI=',
  'src/features/update/update.js': 'sha256-sVqr7Wszvq/b2Gg5ylfgtJjpQ5Ld8JMxWK04AOLXXzw=',
  'src/i18n/englisch.js': 'sha256-ya97iQHbRq558gB9SziHk0SBMZIZDbBUGzWQ7azZyBY=',
  'src/i18n/format.js': 'sha256-Tc03f0KpbnwEo0pPR7L4a6O3SNHUXKPMfK0PVuqd+Bo=',
  'src/i18n/seitentexte.js': 'sha256-Y1MLhGGQUU5goVeQOnHJVUWjqJwUOMl2E2cKJCdaxvI=',
  'src/i18n/sprache.js': 'sha256-qQsQZE8Tdo8WWAHmeKTBbkEj0RpOJ8GwaMNjwkDo1ro=',
  'src/lib/dom.js': 'sha256-yDc8OLtLx1fmQpgNvQ7kSEGs3U7h0gHYe7ZO83F5Efc=',
  'src/lib/elo.js': 'sha256-ogSZQ336hV+1fx2UZ8aStl8MQJnf5MWJlxwusg6f5Hw=',
  'src/lib/embla-carousel.js': 'sha256-WCsrFIrVcMscAkgF7VCSN9if5M1Q8nZomIiGZRU+CWw=',
  'src/lib/zeit.js': 'sha256-kwg1kCnVHIKjEZteHzZgrpUDXYOwahxGtWM1fC0/s/4=',
  'src/lib/zufall.js': 'sha256-JQwmFL4uB6OtPZbPXE0aYyuul0m/skmgvadRmWpDK28=',
  'src/main.js': 'sha256-UYds1Tf1tLjwiZhBf+EMYe/LVJQuLJIesvELbOjqvBE=',
  'src/router.js': 'sha256-2y7/d4nKrGfPLOqvar9F0QfB0EBIlgns90I1/QdXBYw=',
  'src/state/altbestand.js': 'sha256-2g3msVowFahQCbKEKNFanF6TJgZzL+IjquaeL+vS+hA=',
  'src/state/speicher.js': 'sha256-PLxJLOh2fjGVW4Tc5DIOIh6tJZwwuHwPxTT4OXCUeyk=',
  'src/state/zustand.js': 'sha256-8BfFWLZ2vWQpQYJ1PxEcyXyr4XOzGra0QZRR2X+gxz8=',
  'src/ui/aktionsleiste.js': 'sha256-cdcFYdMzR5N2UM8wozu2Nu6dmvI63MJ7l3pqJXVmhvk=',
  'src/ui/ansicht.js': 'sha256-IQEyhY/Rb3o/JU+U1a5+60OITcApLU6pXcOClzvYnYg=',
  'src/ui/auswahl.js': 'sha256-ndybWesr3w4sJfm04CJr8k8xC4dBi6jS1CUi64A+0H8=',
  'src/ui/beschriftung.js': 'sha256-wnOwESga0rNOFazoqCCUdD4eBsHRXg5s00io8St4wuw=',
  'src/ui/blase.js': 'sha256-ak0/psX1pmY7GFOU8vc+dJ34TlsYNyCl3mK+Mh+wrMM=',
  'src/ui/brett.js': 'sha256-SrNI6YSROnM1TD+5YMqUM+pwCOSLH0t0/eTUaT2/ucI=',
  'src/ui/dialog.js': 'sha256-H6kmlEvnzv6lwocTkp4TTPyXKnVGVWUHa1R8L4lR4qQ=',
  'src/ui/feldnamen.js': 'sha256-V8pPc2bYw1GE7f/Q2YKUFHb7Z3YHA8HNMan3+4R+rA8=',
  'src/ui/figuren.js': 'sha256-lLvICHvIQD9RasBYeZ/i35xqTz1ZEtXIQeie55QWKlY=',
  'src/ui/kennzahlen.js': 'sha256-0VO1Cz19o6p/SLpDaQVn+FUT6o6aspZ2HWJjB93F380=',
  'src/ui/overlay.js': 'sha256-74dSSdsGOQEkohz6Ar+K8e9GoVsWXRKJHLLMepdldxU=',
  'src/ui/seiten.js': 'sha256-uc58Ez7vzdRBy1n5RmV6KVrGee0cshU4uoFfelBJj3M=',
  'src/ui/tabs.js': 'sha256-G8dndMuQ5zfFuNXNzDpk5i9kDHhV3mpDj9hteJgn7X4=',
};
// release:end

// Beta und veröffentlichte App teilen sich eine Domain. Jede räumt nur ihre eigenen Speicher auf.
const BETA = location.pathname.includes('-beta/');
const VORSATZ = BETA ? 'beta-ic-' : 'ic-';
const SPEICHER = VORSATZ + VERSION;
const alteFassung = (name) => !BETA && name.startsWith('infinity-chess-'); // Speicher der ersten Fassung
const eigener = (name) => name.startsWith(VORSATZ) || alteFassung(name);

// Lädt eine Datei am Zwischenspeicher vorbei. Liefert der Server noch den alten Stand, passt die Prüfsumme nicht und
// die Installation scheitert als Ganzes. So mischen sich nie zwei Versionen; der Browser versucht es später wieder.
async function lade(speicher, pfad, integrity) {
  const antwort = await fetch(`${pfad}?v=${encodeURIComponent(VERSION)}`, {
    cache: 'reload',
    integrity,
  });
  if (!antwort.ok) throw new Error(`Nicht geladen: ${pfad}`);
  await speicher.put(pfad, antwort);
}

async function installiere() {
  const speicher = await caches.open(SPEICHER);
  await Promise.all(Object.entries(DATEIEN).map(([pfad, summe]) => lade(speicher, pfad, summe)));
  // Umstieg von der ersten Fassung ohne Knopf
  if ((await caches.keys()).some(alteFassung)) self.skipWaiting();
}

async function raeumeAuf() {
  const alte = (await caches.keys()).filter((name) => eigener(name) && name !== SPEICHER);
  // Für die Liste der Neuigkeiten: Hier wurde eine ältere Version ersetzt, siehe features/update/neuigkeiten.js
  if (alte.length) await (await caches.open(SPEICHER)).put('aktualisiert', new Response('ja'));
  await Promise.all(alte.map((name) => caches.delete(name)));
  await self.clients.claim();
}

const IMMER_NEU = /\/v\/\d+\//;

async function antworte(anfrage) {
  const speicher = await caches.open(SPEICHER);
  // v/<beliebig>/ ist nur eine immer neue Adresse für dieselbe Datei, siehe engine/rechner.js
  const immerNeu = IMMER_NEU.test(anfrage.url);
  const ziel =
    anfrage.mode === 'navigate' ? './' : immerNeu ? anfrage.url.replace(IMMER_NEU, '/') : anfrage;
  const antwort =
    (await speicher.match(ziel, { ignoreSearch: true })) ||
    (await fetch(immerNeu ? ziel : anfrage));
  // Importe gehen von der Adresse der Antwort aus. Neu verpackt gilt die angefragte statt der gespeicherten.
  return immerNeu ? new Response(antwort.body, antwort) : antwort;
}

self.addEventListener('install', (e) => e.waitUntil(installiere()));
self.addEventListener('activate', (e) => e.waitUntil(raeumeAuf()));
self.addEventListener('message', (e) => {
  if (e.data === 'aktivieren') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(antworte(e.request));
});
