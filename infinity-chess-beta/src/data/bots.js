// Die Bots als Figuren, eine je Elo-Schritt aus data/botelo.js. Sie sind nur das Gesicht zur gemessenen Stärke und ändern nichts
// am Spiel. bild: SVG-Inhalt auf 48 × 48 mit eigenen Farben, gedacht für die helle Kachel (.gesicht), lesbar bis 44 px.
export const BOTS = [
  {
    elo: 400,
    name: 'Piep',
    satz: ['Zieht, was gerade lustig aussieht.', 'Moves whatever looks fun right now.'],
    bild: '<path d="M19 41v4M29 41v4M16 45h5M27 45h5" fill="none"/><path d="M24 11q-1-6-5-7M24 11q1-5 5-6" fill="none"/><path d="M24 10c10 0 17 8 17 18S34 42 24 42 7 38 7 28s7-18 17-18z" fill="#ffd23f"/><path d="M7 27q-5 4-3 9 5 0 7-4zM41 27q5 4 3 9-5 0-7-4z" fill="#ffb92e"/><circle cx="17" cy="23" r="2.4" fill="#2a0619" stroke="none"/><circle cx="31" cy="23" r="2.4" fill="#2a0619" stroke="none"/><path d="M19 28q5-4 10 0l-5 6z" fill="#ff7a3c"/>',
  },
  {
    elo: 600,
    name: 'Quentin',
    satz: ['Hüpft gern und übersieht viel.', 'Loves to hop and misses a lot.'],
    bild: '<circle cx="14" cy="14" r="7.5" fill="#7bc96f"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="14" cy="14" r="7.5" fill="#7bc96f"/></g><path d="M24 13c13 0 20 7 20 15S36 42 24 42 4 36 4 28s7-15 20-15z" fill="#7bc96f"/><circle cx="14" cy="14" r="5" fill="#fffaf2" stroke="none"/><circle cx="14.5" cy="14.5" r="2.6" fill="#2a0619" stroke="none"/><circle cx="10" cy="30" r="2.6" fill="#f49ab0" stroke="none"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="14" cy="14" r="5" fill="#fffaf2" stroke="none"/><circle cx="14.5" cy="14.5" r="2.6" fill="#2a0619" stroke="none"/><circle cx="10" cy="30" r="2.6" fill="#f49ab0" stroke="none"/></g><path d="M13 29q11 9 22 0" fill="none"/><circle cx="21.7" cy="23.5" r="1" fill="#2a0619" stroke="none"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="21.7" cy="23.5" r="1" fill="#2a0619" stroke="none"/></g>',
  },
  {
    elo: 800,
    name: 'Hoppel',
    satz: ['Schnell dabei, manchmal zu schnell.', 'Quick off the mark, sometimes too quick.'],
    bild: '<path d="M20 21C12 16 9 4 14 3s9 9 8 17z" fill="#e9d3bd"/><path d="M18.5 16q-4-5-3.5-9 4 3 5 8z" fill="#f49ab0" stroke="none"/><g transform="matrix(-1 0 0 1 48 0)"><path d="M20 21C12 16 9 4 14 3s9 9 8 17z" fill="#e9d3bd"/><path d="M18.5 16q-4-5-3.5-9 4 3 5 8z" fill="#f49ab0" stroke="none"/></g><path d="M24 17c9 0 15 6 15 14s-6 13-15 13S9 39 9 31s6-14 15-14z" fill="#e9d3bd"/><circle cx="17.5" cy="28" r="2.4" fill="#2a0619" stroke="none"/><circle cx="13.5" cy="34" r="2.4" fill="#f49ab0" stroke="none"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="17.5" cy="28" r="2.4" fill="#2a0619" stroke="none"/><circle cx="13.5" cy="34" r="2.4" fill="#f49ab0" stroke="none"/></g><path d="M20.8 37.3h6.4v5h-6.4z" fill="#fffaf2"/><path d="M21.8 32h4.4L24 34.5z" fill="#f27a98"/><path d="M19.5 36q3 2.5 4.5 0 1.5 2.5 4.5 0" fill="none"/>',
  },
  {
    elo: 1000,
    name: 'Minka',
    satz: ['Wartet, bis du etwas stehen lässt.', 'Waits until you leave something hanging.'],
    bild: '<path d="M8 6l9 7h14l9-7 1 19q0 16-17 16T7 25z" fill="#f0a24a"/><path d="M11 11l5 3.8-5 5z" fill="#f9c9c9" stroke="none"/><path d="M13.5 24q3.5-4 7 0-3.5 4-7 0z" fill="#d8f26e"/><path d="M17 22.5v3" fill="none"/><path d="M3 29l7 1M4 36l6.5-2" fill="none"/><g transform="matrix(-1 0 0 1 48 0)"><path d="M11 11l5 3.8-5 5z" fill="#f9c9c9" stroke="none"/><path d="M13.5 24q3.5-4 7 0-3.5 4-7 0z" fill="#d8f26e"/><path d="M17 22.5v3" fill="none"/><path d="M3 29l7 1M4 36l6.5-2" fill="none"/></g><path d="M24 13v5M19.5 13.5v3M28.5 13.5v3" fill="none"/><path d="M22 30h4l-2 2.5z" fill="#f27a98"/><path d="M19 34.5q3.5 2.5 5-1 1.5 3.5 5 1" fill="none"/>',
  },
  {
    elo: 1200,
    name: 'Ferdi',
    satz: ['Vergisst selten eine gedeckte Figur.', 'Rarely forgets a protected piece.'],
    bild: '<path d="M7 4l11 9h12L41 4l3 22-20 18L4 26z" fill="#f07a35"/><path d="M10.5 10l5.5 4.5-4.5 4z" fill="#5b2430" stroke="none"/><path d="M4.5 26q9-1 13 5l6.5 6v7z" fill="#fffaf2"/><g transform="matrix(-1 0 0 1 48 0)"><path d="M10.5 10l5.5 4.5-4.5 4z" fill="#5b2430" stroke="none"/><path d="M4.5 26q9-1 13 5l6.5 6v7z" fill="#fffaf2"/></g><circle cx="16.5" cy="23.5" r="2.3" fill="#2a0619" stroke="none"/><path d="M12.5 19l5-1" fill="none"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="16.5" cy="23.5" r="2.3" fill="#2a0619" stroke="none"/><path d="M12.5 19l5-1" fill="none"/></g><path d="M21 38h6l-3 5z" fill="#2a0619"/>',
  },
  {
    elo: 1400,
    name: 'Olga',
    satz: ['Schaut einen Zug weiter als du denkst.', 'Looks one move further than you think.'],
    bild: '<path d="M8 5q8 5 16 5t16-5q-1 7 1 15 1 22-17 23Q6 42 7 20 9 12 8 5z" fill="#a9744f"/><path d="M24 29q9 0 9 8-3 6-9 6t-9-6q0-8 9-8z" fill="#e8c79c"/><circle cx="16" cy="21" r="7.6" fill="#fffaf2"/><circle cx="17" cy="21" r="3.6" fill="#2a0619" stroke="none"/><circle cx="18" cy="19.8" r="1.1" fill="#fffaf2" stroke="none"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="16" cy="21" r="7.6" fill="#fffaf2"/><circle cx="17" cy="21" r="3.6" fill="#2a0619" stroke="none"/><circle cx="18" cy="19.8" r="1.1" fill="#fffaf2" stroke="none"/></g><path d="M21.5 26h5L24 31.5z" fill="#ffb92e"/><path d="M20 36l2 1.5 2-1.5 2 1.5 2-1.5" fill="none"/>',
  },
  {
    elo: 1600,
    name: 'Grimm',
    satz: ['Verzeiht keine Fehler.', 'Forgives no mistakes.'],
    bild: '<path d="M8 4l11 9h10l11-9 1 17 4 7-6 2-3 7-7 2-5 4-5-4-7-2-3-7-6-2 4-7z" fill="#8b93b8"/><path d="M11.5 9.5l5.5 4.6-4.6 4zM36.5 9.5L31 14.1l4.6 4z" fill="#d98fb0" stroke="none"/><path d="M24 26c-6 0-9 4-9 8.5l4 2.5 5 4 5-4 4-2.5c0-4.5-3-8.5-9-8.5z" fill="#fffaf2"/><circle cx="16.6" cy="24.6" r="2.2" fill="#ffe14d" stroke="none"/><circle cx="31.4" cy="24.6" r="2.2" fill="#ffe14d" stroke="none"/><path d="M12 19.5l8.5 3.5M36 19.5l-8.5 3.5" fill="none"/><path d="M20.5 28.5h7L24 32.5z" fill="#2a0619"/><path d="M24 32v3.5M20 36.5l4-1 4 1" fill="none"/>',
  },
  {
    elo: 1800,
    name: 'Okto',
    satz: ['Hat jeden Rand im Griff.', 'Has a grip on every edge.'],
    bild: '<path d="M11 29q-1 7-7 6 0 7 7 6 6-1 7-8" fill="#c86bd6"/><path d="M18 33q0 7-4 9 5 4 9-1l1-7" fill="#c86bd6"/><g transform="matrix(-1 0 0 1 48 0)"><path d="M11 29q-1 7-7 6 0 7 7 6 6-1 7-8" fill="#c86bd6"/><path d="M18 33q0 7-4 9 5 4 9-1l1-7" fill="#c86bd6"/></g><path d="M24 4c11 0 17 8 17 17 0 8-4 14-17 14S7 29 7 21C7 12 13 4 24 4z" fill="#c86bd6"/><circle cx="17" cy="21" r="4.4" fill="#fffaf2"/><circle cx="17.8" cy="21.5" r="2" fill="#2a0619" stroke="none"/><path d="M12.5 14.5l6 1.5" fill="none"/><g transform="matrix(-1 0 0 1 48 0)"><circle cx="17" cy="21" r="4.4" fill="#fffaf2"/><circle cx="17.8" cy="21.5" r="2" fill="#2a0619" stroke="none"/><path d="M12.5 14.5l6 1.5" fill="none"/></g><circle cx="14" cy="10.5" r="1.5" fill="#efb3f5" stroke="none"/><circle cx="19" cy="8.5" r="1.1" fill="#efb3f5" stroke="none"/><path d="M20 29.5q4 2.5 8-1" fill="none"/>',
  },
  {
    elo: 2000,
    name: 'Smilla',
    satz: ['Rechnet, während du noch schaust.', 'Calculates while you are still looking.'],
    bild: '<path d="M16 14Q8 12 8 3q8 2 12 9z" fill="#ffe0a3"/><path d="M10 22L2 19l3 7-3 5 9 1z" fill="#2f9c9a"/><g transform="matrix(-1 0 0 1 48 0)"><path d="M16 14Q8 12 8 3q8 2 12 9z" fill="#ffe0a3"/><path d="M10 22L2 19l3 7-3 5 9 1z" fill="#2f9c9a"/></g><path d="M24 10c9 0 15 6 15 14 0 5-3 8-4 11-1 6-5 9-11 9s-10-3-11-9c-1-3-4-6-4-11 0-8 6-14 15-14z" fill="#4fc4bd"/><path d="M24 5l3.5 6-3.5 5-3.5-5z" fill="#2f9c9a"/><path d="M13.5 22q5-3 8 2-6 3-8-2z" fill="#ffe14d"/><path d="M18.5 22v2.5" fill="none"/><circle cx="20.5" cy="34.5" r="1.3" fill="#2a0619" stroke="none"/><g transform="matrix(-1 0 0 1 48 0)"><path d="M13.5 22q5-3 8 2-6 3-8-2z" fill="#ffe14d"/><path d="M18.5 22v2.5" fill="none"/><circle cx="20.5" cy="34.5" r="1.3" fill="#2a0619" stroke="none"/></g><path d="M17 39q7 4 14-1" fill="none"/>',
  },
  {
    elo: 2200,
    name: 'Infinity',
    satz: ['Kennt kein Ende.', 'Knows no end.'],
    bild: '<path d="M24 3l5.5 13.5L44 18 33 27.5 36.5 42 24 34.5 11.5 42 15 27.5 4 18l14.5-1.5z" fill="#5b48c9"/><path d="M24 24c-3-5-9-4-9 0s6 5 9 0 9-4 9 0-6 5-9 0z" fill="none"/><path d="M24 24c-3-5-9-4-9 0s6 5 9 0 9-4 9 0-6 5-9 0z" fill="none" stroke="#ffe14d" stroke-width="2.4"/><circle cx="24" cy="10" r="1.5" fill="#fffaf2" stroke="none"/><circle cx="9.5" cy="20" r="1.3" fill="#fffaf2" stroke="none"/><circle cx="38.5" cy="20" r="1.3" fill="#fffaf2" stroke="none"/><circle cx="15" cy="37" r="1.3" fill="#fffaf2" stroke="none"/><circle cx="33" cy="37" r="1.3" fill="#fffaf2" stroke="none"/>',
  },
];

// Bot zu den Einstellungen einer Partie. Ohne gibt es ihn zu zweit und in Partien aus der Zeit vor der Elo.
export const botVon = ({ sp, elo }) => (sp === 1 ? BOTS.find((b) => b.elo === elo) : undefined);
