// EL REENCANTAMIENTO — ambiente generativo "Living Cosmos · Organic Ritual Ambient · LATAM"
// Traducción a Web Audio de «01_GeneralAmbient_ mejorada.rb» (Sonic Pi). El navegador no ejecuta Sonic Pi,
// así que cada live_loop es aquí un bucle que agenda notas por adelantado; las mismas notas, tiempos y capas.
// Desde la iteración 4 el fondo es el archivo 01_Ambient_Codex.wav en loop; lo generativo queda solo como respaldo.

const BPM = 72, B = 60 / BPM;                       // use_bpm 72: un pulso = 0.833 s
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => { if (typeof n === 'number') return n; const m = /^([a-gA-G])(b|s|#)?(-?\d)$/.exec(n); let v = NOTE[m[1].toUpperCase()] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0); return v + (+m[3] + 1) * 12; };
const hz = (m) => 440 * Math.pow(2, (midi(m) - 69) / 12);
const cut = (c) => 440 * Math.pow(2, (c - 69) / 12);  // cutoff de Sonic Pi (en notas MIDI) a Hz
const rr = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

let ctx = null, master = null, verb = null, started = false, tone = null;
const loops = [];

function impulse(sec, decay) {   // reverb: ruido con caída exponencial
  const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
let noiseBuf = null;
function noise() { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }

// salida de una voz: ganancia con envolvente → pan → seco + envío a reverb
function out(t, { attack = 0, sustain = 0, release = 1, amp = 0.3, pan = 0, send = 0.35, dest = null }) {
  const g = ctx.createGain(), p = ctx.createStereoPanner(), end = t + attack + sustain + release;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + Math.max(0.005, attack));
  g.gain.setValueAtTime(amp, t + attack + sustain); g.gain.exponentialRampToValueAtTime(0.0001, end);
  p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p);
  p.connect(dest || master); if (send > 0) { const s = ctx.createGain(); s.gain.value = send; p.connect(s); s.connect(verb); }
  return { g, end };
}
function osc(type, f, t, end, detune = 0) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune; o.start(t); o.stop(end + 0.05); return o; }
function lp(f, q = 0.7) { const x = ctx.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = f; x.Q.value = q; return x; }
function bp(f, q = 4) { const x = ctx.createBiquadFilter(); x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q; return x; }
function hp(f) { const x = ctx.createBiquadFilter(); x.type = 'highpass'; x.frequency.value = f; return x; }

// --- sintetizadores aproximados ---
const S = {
  hollow(t, note, o) {   // aire filtrado + una sinusoide tenue
    const { g, end } = out(t, { ...o, amp: o.amp * 0.9 }), f = hz(note), n = noise(), b1 = bp(f, 9), b2 = bp(f * 2, 12), l = lp(cut(o.cutoff ?? 90));
    n.connect(b1); n.connect(b2); b1.connect(l); b2.connect(l); l.connect(g); n.start(t); n.stop(end + 0.05);
    const s = osc('sine', f, t, end), sg = ctx.createGain(); sg.gain.value = 0.25; s.connect(sg); sg.connect(l);
  },
  winwood(t, note, o) {   // winwood_lead: sierra + cuadrada, filtro y vibrato lento
    const { g, end } = out(t, o), f = hz(note), l = lp(1100, 1.2), a = osc('sawtooth', f, t, end), b = osc('square', f, t, end, 7);
    const v = osc('sine', 5, t, end), vg = ctx.createGain(); vg.gain.value = 6; v.connect(vg); vg.connect(a.detune); vg.connect(b.detune);
    const m = ctx.createGain(); m.gain.value = 0.35; a.connect(m); b.connect(m); m.connect(l); l.connect(g);
  },
  dark(t, note, o) {   // dark_ambience: sierras desafinadas, oscuras
    const { g, end } = out(t, o), f = hz(note), l = lp(cut(o.cutoff ?? 85), 2), m = ctx.createGain(); m.gain.value = 0.3;
    for (const d of [-9, 0, 11]) osc('sawtooth', f, t, end, d).connect(m); osc('sine', f / 2, t, end).connect(m); m.connect(l); l.connect(g);
  },
  bell(t, note, o) {   // pretty_bell: parciales inarmónicos que se apagan
    const f = hz(note);
    [[1, 1], [2, .5], [3, .3], [4.2, .18], [5.4, .1]].forEach(([r, a]) => { const { g, end } = out(t, { ...o, amp: o.amp * a, sustain: 0, release: (o.release || 6) / r }); osc('sine', f * r, t, end).connect(g); });
  },
  sine(t, note, o) { const { g, end } = out(t, o); osc('sine', hz(note), t, end).connect(g); },
  prophet(t, notes, o) {   // una sola voz que se desliza de nota en nota, con el filtro abriéndose
    const total = notes.reduce((s, [, d]) => s + d, 0) * B, { g, end } = out(t, { ...o, sustain: total - 0.8 * B, attack: 0.4 * B, release: 2 * B });
    const l = lp(cut(75), 1.5); l.frequency.setValueAtTime(cut(75), t); l.frequency.linearRampToValueAtTime(cut(98), t + total * 0.6);
    const a = osc('sawtooth', hz(notes[0][0]), t, end), b = osc('sawtooth', hz(notes[0][0]) / 2, t, end, 4), m = ctx.createGain(); m.gain.value = 0.3;
    let tt = t; for (const [n, d] of notes) { a.frequency.setTargetAtTime(hz(n), tt, 0.25 * B / 3); b.frequency.setTargetAtTime(hz(n) / 2, tt, 0.25 * B / 3); tt += d * B; }
    a.connect(m); b.connect(m); m.connect(l); l.connect(g);
    // eco: phase 0.75, decay 5
    const dl = ctx.createDelay(2), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = 0.75 * B; fb.gain.value = 0.55; wet.gain.value = 0.25;
    g.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master); const ws = ctx.createGain(); ws.gain.value = 0.4; wet.connect(ws); ws.connect(verb);
    setTimeout(() => { try { dl.disconnect(); fb.disconnect(); } catch (e) { /* nada */ } }, (end - ctx.currentTime + 6) * 1000);
  },
  dsaw(t, note, o) {   // cuerno: dos sierras desafinadas que suben un semitono hasta su nota
    const { g, end } = out(t, o), l = lp(cut(72), 1), m = ctx.createGain(); m.gain.value = 0.3;
    for (const d of [-8, 8]) { const x = osc('sawtooth', hz(midi(note) - 1), t, end, d); x.frequency.setTargetAtTime(hz(note), t + 0.05, (o.slide || 0.8) * B / 3); x.connect(m); }
    m.connect(l); l.connect(g);
  },
  kick(t, amp) {   // drum_bass_soft a media velocidad: cuero grave
    const { g, end } = out(t, { attack: 0.003, release: 0.7, amp: amp * 1.4, send: 0.35, dest: drumBus }), o = osc('sine', 95, t, end); o.frequency.exponentialRampToValueAtTime(42, t + 0.35); o.connect(g);
  },
  tom(t, amp, rate) {   // drum_tom_lo_soft: madera
    const { g, end } = out(t, { attack: 0.002, release: 0.4, amp: amp * 1.3, send: 0.35, dest: drumBus }), o = osc('sine', 150 * rate, t, end); o.frequency.exponentialRampToValueAtTime(85 * rate, t + 0.3); o.connect(g);
  },
  sonajas(t, a) {   // semillas y cascabeles metálicos
    const h = hp(cut(100)); h.connect(drumBus);
    for (let i = 0; i < 4; i++) { const { g, end } = out(t, { release: rr(0.04, 0.12), amp: a * rr(0.3, 1), pan: rr(-0.5, 0.5), send: 0.2, dest: h }); osc('sine', hz(rr(100, 110)), t, end).connect(g); }
    const { g, end } = out(t, { release: 0.12, amp: a * 0.4, send: 0.2, dest: h }), n = noise(); n.connect(g); n.start(t); n.stop(end);
  },
  tick(t, rate, amp, pan) {   // elec_tick: un grano de lluvia
    const { g, end } = out(t, { release: 0.03, amp, pan, send: 0.5 }), n = noise(), b = bp(2400 * rate, 6); n.connect(b); b.connect(g); n.start(t); n.stop(end + 0.01);
  },
};
let drumBus = null;

// --- los live_loops: cada uno devuelve cuántos pulsos esperar ---
function defineLoops() {
  let liquid = 0, tambor = { i: 0, phase: 0 };
  const L = (fn, first = 0) => loops.push({ fn, next: ctx.currentTime + 0.2 + first * B });
  L((t) => { S.hollow(t, 'C2', { attack: 5 * B, sustain: 8 * B, release: 8 * B, amp: 0.42, cutoff: 65 }); return 12; });            // 01 foundation
  L((t) => { S.winwood(t, 'C2', { attack: 2 * B, sustain: B, release: 3 * B, amp: 0.3 }); S.winwood(t + 5 * B, 'G2', { attack: 2 * B, sustain: B, release: 4 * B, amp: 0.2 }); return 9; });   // 02 organic pulse
  L((t) => { const n = ['C4', 'Eb4', 'G4', 'Bb3', 'G4', 'Eb4'][liquid++ % 6]; S.dark(t, n, { attack: 1.5 * B, sustain: 2 * B, release: 5 * B, amp: 0.16, cutoff: 85 }); return 2; });   // 03 liquid
  L((t) => { S.hollow(t, pick(['C4', 'G4', 'Eb5', 'Bb4']), { attack: 4 * B, sustain: 4 * B, release: 7 * B, amp: 0.13, cutoff: 90, pan: rr(-0.8, 0.8) }); return rr(5, 9); });   // 04 dream
  L((t) => { S.bell(t, pick(['C5', 'Eb5', 'G5', 'Bb5']), { attack: 0.8 * B, release: 7 * B, amp: 0.08, pan: rr(-0.8, 0.8) }); return rr(5, 10); });   // 05 crystalline
  L((t) => { S.sine(t, pick(['G3', 'C4', 'Eb4', 'Bb3']), { attack: 3 * B, sustain: 2 * B, release: 6 * B, amp: 0.1, pan: rr(-1, 1) }); return rr(4, 8); });   // 06 water
  L((t) => {   // 07 tambor ritual: 12 compases ternarios con sonajas, y 9 pulsos de silencio
    if (tambor.i >= 12) { tambor.i = 0; return 9; }
    const i = tambor.i++, fuerte = 0.32 + (i % 4 === 0 ? 0.08 : 0);
    S.kick(t, fuerte); const { g, end } = out(t, { release: 0.5 * B, amp: 0.15, send: 0.35, dest: drumBus }); osc('sine', hz('C2'), t, end).connect(g); S.sonajas(t, 0.05);
    S.tom(t + B, 0.12, 0.55); if (Math.random() < .5) S.tom(t + 2 * B, 0.08, 0.6); if (Math.random() < 1 / 3) S.sonajas(t + 2 * B, 0.025);
    return 3;
  });
  L((t) => { const n = 28, lado = pick([-1, 1]); let tt = t; for (let i = 0; i < n; i++) { const u = i / n, dens = Math.sin(u * Math.PI); S.tick(tt, rr(1.5, 3.5), 0.06 * dens + 0.005, lado * (-0.8 + 1.6 * u)); tt += rr(0.03, 0.08) * B; } return (tt - t) / B + rr(16, 28); }, rr(16, 28));   // 08 palo de lluvia
  L((t) => { const f = pick([[['G4', 1.5], ['Bb4', 0.75], ['C5', 3]], [['Eb5', 1], ['C5', 1], ['Bb4', 0.75], ['G4', 3]], [['C5', 2], ['Bb4', 0.5], ['G4', 0.5], ['F4', 3]], [['G4', 0.75], ['C5', 0.75], ['Eb5', 2.5], ['C5', 3]]]);
    S.prophet(t, f, { amp: 0.18, send: 0.55 }); return f.reduce((s, [, d]) => s + d, 0) + rr(14, 24); }, rr(14, 24));   // 09 voz / flauta
  L((t) => { S.dsaw(t, 'G2', { attack: 0.8 * B, sustain: 3 * B, release: 2.5 * B, amp: 0.16, pan: 0.5, send: 0.6, slide: 0.8 }); S.dsaw(t + 4.5 * B, 'C3', { attack: 0.6 * B, sustain: 2 * B, release: 3 * B, amp: 0.14, pan: 0.5, send: 0.6, slide: 0.6 }); return rr(40, 60); }, rr(40, 60));   // 10 cuerno
  L((t) => { S.bell(t, pick(['G5', 'Eb5', 'C6']), { attack: 2 * B, release: 10 * B, amp: 0.045, pan: rr(-1, 1) }); return rr(12, 18); });   // 11 distant echoes
}

function tick(ahead = 1.5) {   // agenda con ~1.5 s de anticipación
  if (!ctx) return;
  const horizon = ctx.currentTime + ahead;
  for (const l of loops) while (l.next < horizon) { const beats = l.fn(Math.max(l.next, ctx.currentTime + 0.02)); l.next += Math.max(0.25, beats) * B; }
}

/* ---------- fondo principal: archivo en loop con fundido suave ---------- */
// 01_Ambient_Codex.wav (11 min). Se descarga una sola vez al cargar la página y se guarda como blob;
// dos reproductores se turnan: unos segundos antes del final entra el otro desde el comienzo y se cruzan con
// un fundido de igual potencia, así el final nunca corta y el inicio (que trae su propia entrada) no deja un hueco.
// El archivo se reproduce por streaming (no se decodifica entero a memoria: serían ~250 MB a 48 kHz).
export const AMBIENT_URL = 'https://raw.githubusercontent.com/expanded-interface/files-codex/main/01_Ambient_Codex.wav';
const XF = 8, START_AT = 1.2, FILE_GAIN = 3.2;   // fundido (s), dónde retoma el inicio (s), el archivo viene muy bajo (pico −18 dBFS)
let fileUrl = null, fileReq = null, fileOn = false;
function precargarAmbiente(url = AMBIENT_URL) {   // arranca la descarga apenas carga la página, sin esperar el clic
  if (!fileReq) fileReq = fetch(url, { mode: 'cors' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
    .then((b) => (fileUrl = URL.createObjectURL(b))).catch((e) => { console.warn('ambiente: no se pudo descargar el audio, uso el sintetizado', e); return null; });
  return fileReq;
}
if (typeof window !== 'undefined') precargarAmbiente();
function loopArchivo(url) {
  const voces = [0, 1].map(() => { const el = new Audio(); el.src = url; el.preload = 'auto'; el.loop = false;
    const g = ctx.createGain(); g.gain.value = 0; ctx.createMediaElementSource(el).connect(g); g.connect(master); return { el, g }; });
  const fileBus = ctx.createGain(); fileBus.gain.value = FILE_GAIN; master.disconnect(); master.connect(fileBus); fileBus.connect(master._out);
  const curva = (up) => Float32Array.from({ length: 64 }, (_, i) => { const u = i / 63; return up ? Math.sin(u * Math.PI / 2) : Math.cos(u * Math.PI / 2); });
  let cur = 0, cruzando = false;
  const entrar = (v, t0, dur) => { v.g.gain.cancelScheduledValues(t0); v.g.gain.setValueCurveAtTime(curva(true), t0 + 0.01, dur); };
  const a = voces[0]; a.el.currentTime = 0; a.el.play().catch(() => {}); entrar(a, ctx.currentTime, 0.6);
  setInterval(() => {
    const v = voces[cur], d = v.el.duration; if (!isFinite(d) || cruzando) return;
    if (d - v.el.currentTime <= XF || v.el.ended) {   // cruce: el que termina baja, el siguiente entra desde el comienzo
      cruzando = true; const w = voces[1 - cur], t0 = ctx.currentTime, dur = Math.max(1, Math.min(XF, d - v.el.currentTime));
      w.el.currentTime = START_AT; w.el.play().catch(() => {}); entrar(w, t0, dur);
      const g0 = Math.max(0.0001, v.g.gain.value); v.g.gain.cancelScheduledValues(t0); v.g.gain.setValueCurveAtTime(curva(false).map((x) => x * g0), t0 + 0.01, dur);
      setTimeout(() => { v.el.pause(); cur = 1 - cur; cruzando = false; }, (dur + 0.3) * 1000);
    }
  }, 250);
}

export function iniciarAmbiente(volume = 0.8) {   // llamar dentro de un gesto del usuario (clic en «entrar»)
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC({ latencyHint: 'playback' });   // búfer grande: el fondo no necesita latencia baja y así no se corta cuando la escena exige
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(ctx.destination);
      tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 20000; tone.Q.value = 0.5; tone.connect(comp);   // para oscurecer el fondo hacia el cierre
      master = ctx.createGain(); master.gain.value = volume * 0.7; master.connect(tone); master._out = tone;
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (started) return; started = true;
    const conArchivo = (url) => { if (url) { fileOn = true; loopArchivo(url); } else sintetizado(); };
    if (fileUrl) conArchivo(fileUrl); else precargarAmbiente().then(conArchivo);
  } catch (e) { console.warn('ambiente: sin sonido', e); }
}
function sintetizado() {   // respaldo si el archivo no llega: el ambiente generativo, más liviano
  verb = ctx.createConvolver(); verb.buffer = impulse(2, 2.6); const vg = ctx.createGain(); vg.gain.value = 0.8; verb.connect(vg); vg.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  drumBus = lp(cut(82)); const dv = ctx.createGain(); dv.gain.value = 1; drumBus.connect(dv); dv.connect(master);
  defineLoops(); setInterval(tick, 200); tick();
}
export function filtroAmbiente(hz = 20000, sec = 20) {   // el cierre adelgaza el fondo hacia lo grave, sin cortarlo
  if (tone) { tone.frequency.cancelScheduledValues(ctx.currentTime); tone.frequency.setValueAtTime(tone.frequency.value, ctx.currentTime); tone.frequency.exponentialRampToValueAtTime(hz, ctx.currentTime + sec); }
}
export function volumenAmbiente(v) { if (master) master.gain.setTargetAtTime(v * 0.7, ctx.currentTime, 0.5); }

// solo para escuchar fuera del visor: renderiza unos segundos a un buffer (no lo usa la experiencia)
export async function renderizarMuestra(sec = 60, volume = 0.8) {
  ctx = new OfflineAudioContext(2, Math.floor(44100 * sec), 44100);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = volume * 0.7; master.connect(comp);
  verb = ctx.createConvolver(); verb.buffer = impulse(4, 2.6); const vg = ctx.createGain(); vg.gain.value = 0.8; verb.connect(vg); vg.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  drumBus = lp(cut(82)); drumBus.connect(master);
  defineLoops(); for (const l of loops) l.next = 0.2; loops[7].next = 6; loops[8].next = 10; loops[9].next = 22;
  tick(sec); return ctx.startRendering();
}
