// Bausteine der Klänge. k ist eine Spielfläche {ctx, ziel, t Beginn, r Tonhöhe als Faktor, biege Cent bis zum Ende, d Dauer dafür}.

// Lautstärke: schnell auf g, dann ausklingend. ab: so lange bleibt sie vorher stehen.
function huelle(k, t, { d, g, an = 0.003, ab = 0 }) {
  const h = k.ctx.createGain();
  h.gain.setValueAtTime(0.0001, t);
  h.gain.linearRampToValueAtTime(g, t + an);
  if (ab) h.gain.setValueAtTime(g, t + an + ab);
  h.gain.exponentialRampToValueAtTime(0.0001, t + d);
  h.connect(k.ziel);
  return h;
}

// Werte über die Zeit: eine Zahl oder eine Liste, gleichmäßig über die Dauer d verteilt
function verlauf(param, werte, t, d, faktor = 1) {
  const l = [werte].flat();
  param.setValueAtTime(l[0] * faktor, t);
  l.slice(1).forEach((w, i) =>
    param.linearRampToValueAtTime(w * faktor, t + (d * (i + 1)) / (l.length - 1)),
  );
}

function schwinger(k, t, { f, d, typ = 'sine' }) {
  const o = k.ctx.createOscillator();
  o.type = typ;
  verlauf(o.frequency, f, t, d, k.r);
  if (k.biege) {
    o.detune.setValueAtTime((k.biege * (t - k.t)) / k.d, t);
    o.detune.linearRampToValueAtTime((k.biege * (t + d - k.t)) / k.d, t + d);
  }
  o.start(t);
  o.stop(t + d + 0.02);
  return o;
}

// Einzelner Ton: f Frequenz oder Verlauf, d Dauer, g Lautstärke, ab Sekunden nach Beginn
export function ton(k, nach, o) {
  const t = k.t + nach;
  schwinger(k, t, o).connect(huelle(k, t, o));
}

let vorrat = null; // eine Sekunde Rauschen, für jeden AudioContext einmal
function rauschen(ctx) {
  if (vorrat?.ctx !== ctx) {
    const puffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
      werte = puffer.getChannelData(0);
    for (let i = 0; i < werte.length; i++) werte[i] = Math.random() * 2 - 1;
    vorrat = { ctx, puffer };
  }
  const q = ctx.createBufferSource();
  q.buffer = vorrat.puffer;
  q.loop = true;
  return q;
}

// Gefiltertes Rauschen: f Mitte des Filters oder Verlauf, q Schärfe, seite Verlauf von -1 links bis 1 rechts
export function rausch(k, nach, o) {
  const { ctx } = k,
    t = k.t + nach,
    quelle = rauschen(ctx),
    filter = ctx.createBiquadFilter();
  filter.type = o.filter || 'bandpass';
  filter.Q.value = o.q ?? 1;
  verlauf(filter.frequency, o.f, t, o.d, k.r);
  const h = huelle(k, t, o);
  quelle.connect(filter);
  if (o.seite && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    verlauf(p.pan, o.seite, t, o.d);
    filter.connect(p).connect(h);
  } else filter.connect(h);
  quelle.start(t, Math.random() * 0.5);
  quelle.stop(t + o.d + 0.02);
}

// Laut aus einer Kehle: ein obertonreicher Ton durch bewegliche Resonanzen wie im Mund.
// mund: Liste [Verlauf der Frequenz, Lautstärke, Schärfe], rau: [Schläge pro Sekunde, Tiefe 0 bis 1]
export function kehle(k, nach, o) {
  const { ctx } = k,
    t = k.t + nach,
    h = huelle(k, t, o);
  const s = schwinger(k, t, { ...o, typ: o.typ || 'sawtooth' });
  let quelle = s;
  if (o.rau) {
    const [takt, tiefe] = o.rau,
      wackel = ctx.createOscillator(),
      staerke = ctx.createGain();
    quelle = ctx.createGain();
    quelle.gain.value = 1 - tiefe / 2;
    staerke.gain.value = tiefe / 2;
    wackel.frequency.value = takt;
    wackel.connect(staerke).connect(quelle.gain);
    wackel.start(t);
    wackel.stop(t + o.d + 0.02);
    s.connect(quelle);
  }
  for (const [f, laut, q = 6] of o.mund) {
    const filter = ctx.createBiquadFilter(),
      g = ctx.createGain();
    filter.type = 'bandpass';
    filter.Q.value = q;
    verlauf(filter.frequency, f, t, o.d);
    g.gain.value = laut;
    quelle.connect(filter).connect(g).connect(h);
  }
}
