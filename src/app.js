// EL REENCANTAMIENTO — experiencia WebXR con XR Blocks (evolución de TEJIDO)
// Portal (ofrenda y colores, dentro de VR) · Acto 0 umbral · Acto I invocación · Acto II telar · Acto III lanzamiento · reinicio sin salir de VR
import * as THREE from 'three';
import * as xb from 'xrblocks';
import { instalarServidores } from './servidores.js';
import { instalarRaiz } from './raiz.js';   // cierre «Arraigo»: plantar el telar
import { iniciarAmbiente } from './ambiente.js';   // fondo sonoro generativo (traducción de «01_GeneralAmbient_ mejorada.rb»)

/* ------------------------------------------------------------------ */
/* Sonido: pega aquí las URLs de tus archivos (mismo servidor).         */
/* Los "fondo_*" se reproducen en loop; el resto son eventos cortos.     */
/* ------------------------------------------------------------------ */
const SONIDOS = {
  fondo_umbral: null, fondo_invocacion: null, fondo_telar: null, fondo_mar: null,
  trazo: null, tecla: null, elemento_capturado: null, disolucion: null, pasada: null, nudo: null, agarre: null, lanzamiento: null, aterrizaje: null,
};
// El enredo de la primera versión queda disponible, pero el fondo ahora es la lluvia binaria.
// nativeKeyboard: el teclado del sistema del Quest lo ubica el visor (WebXR no puede moverlo y a veces queda a los pies);
// por defecto se usa el teclado propio, que sigue la cabeza.
const CONFIG = { enredo: false, nativeKeyboard: false };

/* ---------------- estado de la interfaz (centralizado) ----------------
   Cada estado dice qué capas se ven. updateUi() deriva el estado de act/phase y funde cada capa;
   una capa en 0 queda invisible y deja de recibir rayos. */
const UI = {
  offering: { hud: 0, text: 0 },
  elements: { hud: 0, text: 0 },   // sin visor permanente: guían las instrucciones de abajo
  weaving: { hud: 0, text: 0 },    // solo el panorama de 360°
  complete: { hud: 0, text: 0 },   // telar terminado: asas lima, sin texto
  grabbed: { hud: 0, text: 0 },
  servers: { hud: 0, text: 0 },
  umbral: { hud: 0, text: 1 },     // una línea breve antes de la caída
  world: { hud: 0, text: 0 },
  end: { hud: 0, text: 1 },
};

const BG = 0x0d0a08;   // negro cálido de tela
const FONT = '"Red Hat Mono", ui-monospace, monospace';
const ELEMENTOS = ['agua', 'tierra', 'viento', 'fuego'];   // nombres internos; en pantalla: TX.elements
const COLORES_DEF = ['#6fb3a7', '#d29a55', '#929de0', '#dc8598'];
const HUESO = '#e6dfd2', LIMA = '#cfe08a';     // texto y visor · único acento interactivo
// ---------------- textos de la interfaz (inglés; ver documento de textos) ----------------
const TX = {
  title: 'Re-enchantment Codex',
  offeringsHint: 'leave three offerings',
  offeringN: (i) => `OFFERING ${ROMAN[i]}`,
  cont: 'Continue', invokeBtn: 'Invoke the elements', backOfferings: 'back to your offerings',
  travelling: 'travelling to the servers of this experience', backBegin: 'Back to the beginning',
  rite: 'A language of symbols for re-enchanting the internet with the wisdom of the cosmos.',
  riteLines: ['A language of symbols for re-enchanting', 'the internet with the wisdom of the cosmos.'],
  question: 'Could the internet be a spirit of nature?',
  offeringLabel: 'YOUR OFFERING',
  offeringEmpty: 'What would you offer?',
  typingNative: 'typing with the headset keyboard',
  tapToType: 'press the trigger on the field to write',
  space: 'space',
  give: 'Leave Your Offering',
  colorsTitle: ['The four colours', 'of the rite'],
  colorsSub: 'they will dye the elements, the loom and the network',
  colorsHint: 'point at a colour and press the trigger',
  begin: 'Begin the rite',
  back: 'back to your offering',
  elements: ['water', 'earth', 'wind', 'fire'],
  invoke: 'INVOKE',
  umbral: ['Re-enchantment Codex', 'draw a sign in the air to begin'],
  invocationTitle: 'Invoke the elements of the web\u2019s firmament that accompany you in this rite.',
  loomTitle: 'Weave symbols into the re-enchantment of the internet.',
  loomDraw: (n) => [`The loom \u00b7 row ${n} of 3`, 'draw a sign: it becomes the rule of the row'],
  loomTurn: (n) => [`The loom \u00b7 row ${n} of 3`, 'turn a full circle; your hand guides the weave'],
  rule: (n, c) => `rule ${n} \u00b7 ${c}`,
  releaseReady: ['The release', 'Grab the loom and throw it into the firmament'],
  releaseHeld: ['The release', 'swing and release the trigger to throw it'],
  servers: ['The servers', 'your loom is written into a data centre in Athens'],
  rising: ['Rising over the network', 'look down \u00b7 Athens, without north or south'],
  world: ['Your loom in the servers of the world', 'twelve remote nodes receive your rows'],
  travels: (o) => `\u201c${o}\u201d travels through the network`,
  spread: ['Your loom lives in the servers of the world', 'point at a thread to find your offerings'],
  ending: ['Your trace remains in the cosmos of the internet', 'trigger: begin again'],
  fall: 'you may feel a gentle fall — let it hold you',
  hud: {
    rite: 'RITE 001', offering: 'OFFERING 1/2', colours: 'COLOURS 2/2', signal: 'SIGNAL \u25ae\u25ae\u25ae\u25ae\u25af', input: 'INPUT: TRIGGER',
    invocation: 'INVOCATION', point: 'POINT AND PRESS THE TRIGGER', approaching: 'APPROACHING',
    loom: 'LOOM', row: 'ROW', turn: 'TURN YOUR BODY TO WEAVE', sign: 'SIGN \u2192 RULE', height: 'HEIGHT', reach: 'REACH', twist: 'TWIST',
    release: 'RELEASE', grab: 'GRAB THE LOOM AND THROW IT INTO THE FIRMAMENT', offerings: 'THE THREE OFFERINGS', find: 'POINT AT A THREAD TO FIND YOUR OFFERINGS', found: (n) => `FOUND ${n} OF 3`, come: 'THE ELEMENTS COME TO YOU', rows: '3 ROWS \u00b7 864 CELLS',
    network: 'NETWORK', srv: { pasillo: 'WRITING \u00b7 ATH-01 \u00b7 ATHENS', elevar: 'RISING OVER THE NETWORK', mundo: '12 NODES \u00b7 3 ROWS' }, contact: 'CONTACT', again: 'TRIGGER: BEGIN AGAIN', draw: 'DRAW A SIGN IN THE AIR',
  },
};
const THREAD = COLORES_DEF.map((c) => new THREE.Color(c));       // la paleta del rito (se reemplaza al iniciar)
const LANA = new THREE.Color(0xe6e6e6), GRIS = new THREE.Color(0x77777d), BLANCO = new THREE.Color(0xffffff);
const TAU = Math.PI * 2, D2R = THREE.MathUtils.degToRad;
const NROWS = 3, SUB = 4, COLS = 72, LOOM_R = 5.0;
const ROW_LAT = [36, 0, -36].map(D2R), SUB_DLAT = D2R(4.2), WARP_LAT = 56, ELEM_LAT = D2R(60);   // hileras muy separadas
const STORE = 'reencantamiento-telares-v1', RITO_KEY = 'reencantamiento-rito';
const FRASE = 'todo lo que está aquí está hecho para un bien mayor';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = THREE.Vector3;
const wrapPI = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (t) => t * t * (3 - 2 * t);
const clamp = THREE.MathUtils.clamp;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const toBits = (s) => Array.from(new TextEncoder().encode(s)).map((b) => b.toString(2).padStart(8, '0')).join('');
const FRASE_BITS = toBits(FRASE);

/* ---------------- estado del rito: ofrenda y paleta ---------------- */
const RITO = loadRito();
function loadRito() {
  try { const r = JSON.parse(localStorage.getItem(RITO_KEY) || 'null'); if (r && r.colores?.length === 4) return r; } catch (e) { /* nada */ }
  return { ofrenda: 'river light', ofrendas: ['river light', 'the memory of moss', 'a slower internet'], colores: COLORES_DEF.slice() };
}
const ROMAN = ['I', 'II', 'III'];
const OFF_EL = [0, 1, 3];   // cada ofrenda se asocia a un elemento (agua, tierra, fuego)
// colores que se recorren con el gatillo en el portal (el primero de cada fila es el de partida)
const PALETAS = [
  ['#6fb3a7', '#6aa3c9', '#9cc9b4', '#4f8f86', '#a9cfd8'],
  ['#d29a55', '#c47a52', '#a9b46a', '#d6b26a', '#9c7a5a'],
  ['#929de0', '#a993d6', '#9fb8dc', '#7480c4', '#c3b9e0'],
  ['#dc8598', '#d98a66', '#c47bb8', '#e0a490', '#b8606f'],
];
function applyRito(r) {
  if (r.ofrendas?.length === 3) RITO.ofrendas = r.ofrendas.map((o, i) => (o || '').trim() || RITO.ofrendas?.[i] || '');
  if (!RITO.ofrendas) RITO.ofrendas = [RITO.ofrenda || '', '', ''];
  RITO.ofrenda = RITO.ofrendas.filter(Boolean).join(' \u00b7 ') || (r.ofrenda || '').trim() || RITO.ofrenda; RITO.colores = r.colores?.length === 4 ? r.colores : RITO.colores;
  RITO.colores.forEach((c, i) => THREAD[i].set(c));
  try { localStorage.setItem(RITO_KEY, JSON.stringify(RITO)); } catch (e) { /* nada */ }
  drawTiles(); window.__tejido?.onRito?.();
}
window.__setRito = applyRito;

/* ---------------- atlas de glifos ---------------- */
const CELL = 64, AG = 16, AH = 10;
const atlas = document.createElement('canvas'); atlas.width = CELL * AG; atlas.height = CELL * AH;
const actx = atlas.getContext('2d');
const atlasTex = new THREE.CanvasTexture(atlas);
atlasTex.colorSpace = THREE.NoColorSpace;
const G = { SH1: 94, SH2: 95, SH3: 96, FULL: 97, HL: 98, D1: 99, D2: 100, VL: 101, DIAM: 102, STAR: 103, DOT: 104, RING: 105, KNOT: 106, XST: 107 };
const SLOT0 = 112, NSLOTS = 16, TILE0 = 128, NTILES = 32;
const gi = (ch) => ch.charCodeAt(0) - 33;
const G0 = gi('0'), G1 = gi('1');
function cellXY(i) { return [(i % AG) * CELL, Math.floor(i / AG) * CELL]; }
function drawAtlas() {
  actx.clearRect(0, 0, atlas.width, CELL * 7);   // filas 0–6: glifos base (las ranuras de signos y teselas se conservan)
  actx.fillStyle = '#fff'; actx.strokeStyle = '#fff';
  actx.textAlign = 'center'; actx.textBaseline = 'middle';
  actx.font = `500 48px ${FONT}`;
  for (let c = 33; c < 127; c++) { const [x, y] = cellXY(c - 33); actx.fillText(String.fromCharCode(c), x + 32, y + 35); }
  const shade = (i, step, s) => { const [x, y] = cellXY(i); for (let yy = 4; yy < 60; yy += step) for (let xx = 4 + ((yy / step) % 2) * (step / 2); xx < 60; xx += step) actx.fillRect(x + xx, y + yy, s, s); };
  shade(G.SH1, 12, 4); shade(G.SH2, 8, 4); shade(G.SH3, 6, 5);
  { const [x, y] = cellXY(G.FULL); actx.fillRect(x + 6, y + 4, 52, 56); }
  { const [x, y] = cellXY(G.HL); actx.fillRect(x, y + 30, 64, 4); }
  { const [x, y] = cellXY(G.VL); actx.fillRect(x + 30, y, 4, 64); }
  actx.lineWidth = 4;
  { const [x, y] = cellXY(G.D1); actx.beginPath(); actx.moveTo(x + 4, y + 60); actx.lineTo(x + 60, y + 4); actx.stroke(); }
  { const [x, y] = cellXY(G.D2); actx.beginPath(); actx.moveTo(x + 4, y + 4); actx.lineTo(x + 60, y + 60); actx.stroke(); }
  { const [x, y] = cellXY(G.DIAM); actx.beginPath(); actx.moveTo(x + 32, y + 8); actx.lineTo(x + 56, y + 32); actx.lineTo(x + 32, y + 56); actx.lineTo(x + 8, y + 32); actx.fill(); }
  { const [x, y] = cellXY(G.STAR); actx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 10 : 30; actx.lineTo(x + 32 + Math.cos(a) * r, y + 32 + Math.sin(a) * r); } actx.fill(); }
  { const [x, y] = cellXY(G.DOT); actx.beginPath(); actx.arc(x + 32, y + 32, 6, 0, TAU); actx.fill(); }
  { const [x, y] = cellXY(G.RING); actx.beginPath(); actx.arc(x + 32, y + 32, 22, 0, TAU); actx.stroke(); actx.beginPath(); actx.arc(x + 32, y + 32, 9, 0, TAU); actx.fill(); }
  { const [x, y] = cellXY(G.XST); actx.lineWidth = 11; actx.lineCap = 'round';   // punto de cruz
    actx.beginPath(); actx.moveTo(x + 12, y + 12); actx.lineTo(x + 52, y + 52); actx.moveTo(x + 52, y + 12); actx.lineTo(x + 12, y + 52); actx.stroke(); actx.lineCap = 'butt'; }
  { const [x, y] = cellXY(G.KNOT); actx.lineWidth = 5; actx.beginPath(); actx.arc(x + 32, y + 20, 13, 0, TAU); actx.stroke(); actx.beginPath(); actx.arc(x + 32, y + 44, 15, 0, TAU); actx.stroke(); }
  atlasTex.needsUpdate = true;
}
// Teselas del tejido: cuadros de 3×3 bits tomados de la ofrenda codificada en UTF-8
function drawTiles() {
  const bits = toBits(RITO.ofrenda || ' ');
  for (let t = 0; t < NTILES; t++) {
    const [x0, y0] = cellXY(TILE0 + t);
    actx.clearRect(x0, y0, CELL, CELL);
    actx.strokeStyle = '#fff'; actx.fillStyle = 'rgba(255,255,255,0.16)'; actx.lineWidth = 3;
    actx.fillRect(x0 + 4, y0 + 4, 56, 56); actx.strokeRect(x0 + 4, y0 + 4, 56, 56);
    actx.fillStyle = '#fff'; actx.font = `600 15px ${FONT}`; actx.textAlign = 'center'; actx.textBaseline = 'middle';
    for (let i = 0; i < 9; i++) {
      const b = bits[(t * 9 + i) % bits.length];
      actx.globalAlpha = b === '1' ? 1 : 0.6;
      actx.fillText(b, x0 + 16 + (i % 3) * 16, y0 + 17 + Math.floor(i / 3) * 16);
    }
    actx.globalAlpha = 1;
  }
  atlasTex.needsUpdate = true;
}
function drawStrokeGlyph(slot, pts) {
  const [x0, y0] = cellXY(slot);
  actx.clearRect(x0, y0, CELL, CELL);
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (const [x, y] of pts) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
  const s = 48 / Math.max(mxx - mnx, mxy - mny, 1e-6), cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
  const path = () => { actx.beginPath(); pts.forEach(([x, y], i) => { const px = x0 + 32 + (x - cx) * s, py = y0 + 32 - (y - cy) * s; i ? actx.lineTo(px, py) : actx.moveTo(px, py); }); };
  actx.strokeStyle = '#fff'; actx.lineCap = actx.lineJoin = 'round';
  actx.globalAlpha = .22; actx.lineWidth = 7; path(); actx.stroke(); actx.globalAlpha = .45; actx.lineWidth = 4; path(); actx.stroke();   // halo luminoso
  actx.globalAlpha = 1; actx.lineWidth = 2; path(); actx.stroke(); atlasTex.needsUpdate = true;   // trazo dos puntos más fino (4 → 2)
}

function drawPixelGlyph(slot, pix) {   // el signo como grilla de 10×10 píxeles: la misma forma en el dibujo, la hilera y la tela
  const [x0, y0] = cellXY(slot); actx.clearRect(x0, y0, CELL, CELL); actx.fillStyle = '#fff';
  for (let i = 0; i < 100; i++) if (pix[i]) actx.fillRect(x0 + 7 + (i % 10) * 5, y0 + 7 + ((i / 10) | 0) * 5, 4.4, 4.4);
  atlasTex.needsUpdate = true;
}

/* ---------------- materiales ---------------- */
const DISPLACE = /* glsl */`
uniform vec4 uSegA[4]; uniform vec4 uSegB[4]; uniform float uRecede; uniform vec3 uCenter;
vec4 displaceWorld(vec3 p){
  for(int i=0;i<4;i++){ if(uSegB[i].w>0.001){ vec3 a=uSegA[i].xyz, b=uSegB[i].xyz, ab=b-a;
    float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-4),0.,1.); vec3 q=a+ab*t; vec3 d=p-q; float l=length(d); float r=uSegA[i].w*uSegB[i].w;
    if(l<r) p=q+(l>1e-3?d/l:vec3(0.,1.,0.))*r; } }
  vec4 wp=modelMatrix*vec4(p,1.);
  vec3 dc=wp.xyz-uCenter; float L=length(dc); float tr=uRecede*12.;
  if(L<tr) wp.xyz=uCenter+dc/max(L,1e-3)*tr;
  return wp;
}`;
const NODISPLACE = 'vec4 displaceWorld(vec3 p){ return modelMatrix*vec4(p,1.); }';
function tangleUniforms() {
  return { uSegA: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uSegB: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    uRecede: { value: 0 }, uCenter: { value: new V(0, 1.6, 0) } };
}
const shared = { uFade: { value: 1 }, uViewH: { value: 900 }, uBg: { value: new THREE.Color(BG) }, uTime: { value: 0 } };
const ATLAS_UV = `vec2 atlasUV(vec2 cell, vec2 pc){ return vec2((cell.x+pc.x)/${AG}., 1.-(cell.y+pc.y)/${AH}.); }`;

class GlyphCloud {
  constructor(max, { displace = null, fogK = 0.045 } = {}) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.gly = new Float32Array(max); this.col = new Float32Array(max * 4); this.siz = new Float32Array(max); this.flw = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3); this.aGly = new THREE.BufferAttribute(this.gly, 1);
    this.aCol = new THREE.BufferAttribute(this.col, 4); this.aSiz = new THREE.BufferAttribute(this.siz, 1); this.aFlw = new THREE.BufferAttribute(this.flw, 1);
    this.attrs = [this.aPos, this.aGly, this.aCol, this.aSiz, this.aFlw];
    for (const a of this.attrs) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('glyph', this.aGly); g.setAttribute('rgba', this.aCol); g.setAttribute('size', this.aSiz); g.setAttribute('flow', this.aFlw);
    const uniforms = { atlas: { value: atlasTex }, uFade: shared.uFade, uViewH: shared.uViewH, uBg: shared.uBg, uTime: shared.uTime, uFog: { value: fogK }, uLocalFade: { value: 1 }, uScale: { value: 1 }, ...(displace || {}) };
    this.mat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `${displace ? DISPLACE : NODISPLACE}
        attribute float glyph; attribute vec4 rgba; attribute float size; attribute float flow;
        uniform float uViewH; uniform float uFog; uniform float uTime; uniform float uScale; varying vec4 vC; varying vec2 vCell; varying float vF;
        void main(){ vec4 wp=displaceWorld(position); vec4 mv=viewMatrix*wp; gl_Position=projectionMatrix*mv;
          float boost=0.;
          if(flow>0.){ float x=fract(flow*3.-uTime*.32); boost=smoothstep(.86,1.,x)+smoothstep(.55,1.,x)*.35; }   // paquetes de información que viajan
          float ps = size<=0. ? 0. : size*uScale*(1.+boost*.35)*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05);
          gl_PointSize=min(ps,220.); vC=vec4(rgba.rgb*(1.+boost*.9)+boost*.25, rgba.a); vCell=vec2(mod(glyph,${AG}.),floor(glyph/${AG}.));
          float d=-mv.z*uFog; vF=1.-exp(-d*d); }`,
      fragmentShader: `uniform sampler2D atlas; uniform vec3 uBg; uniform float uFade; uniform float uLocalFade;
        varying vec4 vC; varying vec2 vCell; varying float vF; ${ATLAS_UV}
        void main(){ float a=texture2D(atlas,atlasUV(vCell,gl_PointCoord)).a; if(a<.3) discard;
          gl_FragColor=vec4(mix(vC.rgb,uBg,vF),vC.a*a*uFade*uLocalFade); }`,
    });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false;
  }
  push(x, y, z, glyph, color, size, a = 1) { const i = this.n++; this.set(i, x, y, z, glyph, color, size, a); return i; }
  set(i, x, y, z, glyph, color, size, a = 1) {
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.gly[i] = glyph;
    this.col[i * 4] = color.r; this.col[i * 4 + 1] = color.g; this.col[i * 4 + 2] = color.b; this.col[i * 4 + 3] = a; this.siz[i] = size; this.dirty = true;
  }
  flush() { if (!this.dirty) return; this.obj.geometry.setDrawRange(0, this.n); for (const a of this.attrs) a.needsUpdate = true; this.dirty = false; }
}
function lineMaterial(displace, opacity, fogK = 0.05) {
  return new THREE.ShaderMaterial({
    uniforms: { uFade: shared.uFade, uBg: shared.uBg, uOp: { value: opacity }, uFog: { value: fogK }, ...(displace || {}) },
    transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: `${displace ? DISPLACE : NODISPLACE}
      varying vec3 vC; varying float vF; uniform float uFog;
      void main(){ vec4 wp=displaceWorld(position); vec4 mv=viewMatrix*wp; gl_Position=projectionMatrix*mv; vC=color; float d=-mv.z*uFog; vF=1.-exp(-d*d); }`,
    fragmentShader: `uniform vec3 uBg; uniform float uFade; uniform float uOp; varying vec3 vC; varying float vF;
      void main(){ gl_FragColor=vec4(mix(vC,uBg,vF),uOp*uFade); }`,
  });
}

/* ---------------- fondo: lluvia de 0 y 1 (la frase codificada) ---------------- */
function buildBinaryRain(rng) {
  const pos = [], gly = [], par = [], siz = [], tone = [];
  const TOP = 11, BOTTOM = -3;
  for (let c = 0; c < 170; c++) {
    const r = 6 + Math.pow(rng(), 0.8) * 22, a = rng() * TAU;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, size = 0.013 * r, step = size * 1.15;
    const speed = 0.22 + rng() * 0.5, phase = rng() * 40, trail = 2.5 + rng() * 4, tn = [0.55, 0.7, 0.85, 1][(rng() * 4) | 0];
    const off = (rng() * FRASE_BITS.length) | 0; let i = 0;
    for (let y = TOP; y > BOTTOM; y -= step) {     // de arriba hacia abajo se lee la frase
      pos.push(x, y, z); gly.push(FRASE_BITS[(off + i++) % FRASE_BITS.length] === '1' ? G1 : G0);
      par.push(speed, phase, trail); siz.push(size); tone.push(tn);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('glyph', new THREE.Float32BufferAttribute(gly, 1));
  g.setAttribute('par', new THREE.Float32BufferAttribute(par, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(siz, 1)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { atlas: { value: atlasTex }, uTime: shared.uTime, uViewH: shared.uViewH, uOp: { value: 0.7 }, uTop: { value: TOP }, uSpan: { value: (TOP - BOTTOM) * 1.6 } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float glyph; attribute vec3 par; attribute float size; attribute float tone;
      uniform float uTime, uViewH, uOp, uTop, uSpan; varying vec2 vCell; varying float vA; varying float vHead;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
        float head=uTop-mod(uTime*par.x+par.y,uSpan); float d=position.y-head;
        float a = d < -.05 ? 0. : exp(-d/par.z); float hb=smoothstep(.3,0.,abs(d));
        float dist=-mv.z*.035; vA=(a*.55+hb*.5)*tone*uOp*(exp(-dist*dist)*.85+.15); vHead=hb;
        gl_PointSize = vA<.01 ? 0. : min(size*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),120.);
        vCell=vec2(mod(glyph,${AG}.),floor(glyph/${AG}.)); }`,
    fragmentShader: `uniform sampler2D atlas; varying vec2 vCell; varying float vA; varying float vHead; ${ATLAS_UV}
      void main(){ float a=texture2D(atlas,atlasUV(vCell,gl_PointCoord)).a; if(a<.3) discard; gl_FragColor=vec4(mix(vec3(.92,.89,.84),vec3(.80,.94,.27),vHead*.55),vA*a); }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = -1;
  return pts;
}

/* ---------------- tela de fondo: trama muy tenue sobre negro cálido ---------------- */
function buildCloth() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uBg: shared.uBg },
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uBg; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec2 uv=vec2(atan(vD.z,vD.x)*120., asin(vD.y)*120.);
        float weave=sin(uv.x*3.1)*sin(uv.y*3.1)*.5+.5; float slub=h(floor(vec2(uv.x*.6,uv.y*12.)));
        gl_FragColor=vec4(uBg*(1.+(weave-.5)*.18+(slub-.5)*.12),1.); }`,
  }));
  m.renderOrder = -3; m.frustumCulled = false; return m;
}

/* ---------------- paisaje de 0 y 1 con relieve ---------------- */
function hash2(ix, iz) { let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash2(ix, iz) * (1 - u) + hash2(ix + 1, iz) * u) * (1 - v) + (hash2(ix, iz + 1) * (1 - u) + hash2(ix + 1, iz + 1) * u) * v;
}
function fbm(x, z, o = 5) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, z * f - i * 9.1); n += a; a *= .5; f *= 2.03; } return s / n; }
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// valle suave cerca de quien mira; cordilleras que crecen con la distancia
function terrainH(x, z) {
  const r = Math.hypot(x, z), far = smooth(6, 40, r);
  const ridge = 1 - Math.abs(fbm(x * .042 + 9, z * .042, 5) * 2 - 1);
  return fbm(x * .11, z * .11, 3) * 1.8 * (.45 + far) + Math.pow(ridge, 2.3) * 17 * far - .6;
}
function buildLandscape(rng) {
  const pos = [], gly = [], siz = [], hh = [], sl = [], nn = [];
  for (let r = 2.5; r < 88;) {
    const sp = 0.17 + 0.017 * r, n = Math.ceil(TAU * r / sp), a0 = rng() * TAU;   // más puntos, más pequeños
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * TAU, rr = r + (rng() - .5) * sp * .6, x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = terrainH(x, z);
      const gx = terrainH(x + .5, z) - h, gz = terrainH(x, z + .5) - h;
      pos.push(x, 0, z); hh.push(h); sl.push(clamp((-gx * .6 + gz * .4) * 1.4 + .15, -1, 1)); nn.push(fbm(x * .09 + 3, z * .09, 2));
      gly.push(FRASE_BITS[(i + (r * 13 | 0)) % FRASE_BITS.length] === '1' ? G1 : G0); siz.push(sp * .42);
    }
    r += sp;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('glyph', new THREE.Float32BufferAttribute(gly, 1)); g.setAttribute('size', new THREE.Float32BufferAttribute(siz, 1));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(hh, 1)); g.setAttribute('aSlope', new THREE.Float32BufferAttribute(sl, 1)); g.setAttribute('aN', new THREE.Float32BufferAttribute(nn, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { atlas: { value: atlasTex }, uTime: shared.uTime, uViewH: shared.uViewH, uOp: { value: 0 }, uSpread: { value: 0 }, uContact: { value: new V(0, -999, 0) },
      uLobe: { value: new THREE.Vector4() }, uSeeds: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 999, 0)) },
      uC0: { value: THREAD[0] }, uC1: { value: THREAD[1] }, uC2: { value: THREAD[2] }, uC3: { value: THREAD[3] } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float glyph; attribute float size; attribute float aH; attribute float aSlope; attribute float aN;
      uniform float uTime, uViewH, uOp, uSpread; uniform vec3 uContact, uC0, uC1, uC2, uC3; uniform vec4 uLobe; uniform vec4 uSeeds[4]; varying vec2 vCell; varying vec4 vCol;
      vec3 pal(float f){ f=mod(f,4.); return f<1.?mix(uC0,uC1,f):f<2.?mix(uC1,uC2,f-1.):f<3.?mix(uC2,uC3,f-2.):mix(uC3,uC0,f-3.); }
      void main(){ vec3 p=position; p.y=aH+.09*sin(p.x*.5+uTime*.6)+.07*sin(p.z*.43-uTime*.45);
        vec4 wp=modelMatrix*vec4(p,1.); vec4 mv=viewMatrix*wp; gl_Position=projectionMatrix*mv;
        float lit=clamp(.32+aSlope*.9+aH*.018,.08,1.);
        // expansión orgánica: lóbulos irregulares desde el contacto y focos que brotan más tarde (coordenadas del paisaje)
        vec2 dv=p.xz-uContact.xz; float d=length(dv), th=atan(dv.y,dv.x);
        float lobes=.62+.24*sin(3.*th+uLobe.x)+.16*sin(5.*th+uLobe.y)+.13*sin(2.*th+uLobe.z)+.08*sin(9.*th+uLobe.w+d*.08);
        float front=uSpread*lobes*(.55+.9*aN);
        float inside=uSpread>0.?1.-smoothstep(front-2.5,front,d):0.;
        float rim=uSpread>0.?exp(-pow((d-front)/1.8,2.))*(.6+.4*aN):0.;
        for(int i=0;i<4;i++){ float g=max(0.,uSpread-uSeeds[i].z)*uSeeds[i].w*(.5+aN); if(g>0.){
          float ds=distance(p.xz,uSeeds[i].xy); inside=max(inside,1.-smoothstep(g-1.5,g,ds)); rim=max(rim,exp(-pow((ds-g)/1.3,2.))*.8); } }
        // red de LED (dirección A) en los cuatro colores: manchas irregulares y hebras radiales
        float pi=floor(mod(aN*4.+th*.6+12.,4.)); vec3 pc=pi<1.?uC0:pi<2.?uC1:pi<3.?uC2:uC3;
        float vi=floor(mod((th+3.1416)/6.2832*23.+aN*2.,4.)); vec3 vc=vi<1.?uC0:vi<2.?uC1:vi<3.?uC2:uC3;
        float vein=step(.9,abs(sin(th*23.+d*.25+aN*6.)))*inside;
        vec3 base=vec3(.62,.6,.55)*lit*.8;
        vec3 col=mix(base,mix(pc*(.55+lit*.7),vc*1.15,vein),inside)+rim*pc*.6;
        float dist=-mv.z*.018; float a=uOp*(exp(-dist*dist)*.92+.08)*(lit*.6+.2+inside*.55+vein*.3+rim*.6);
        vCol=vec4(col,a); vCell=vec2(mod(glyph,${AG}.),floor(glyph/${AG}.));
        gl_PointSize = a<.01 ? 0. : min(size*(.7+inside*.15+vein*.25+rim*.3)*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),5.5); }`,   // puntos finos, también de cerca
    fragmentShader: `uniform sampler2D atlas; varying vec2 vCell; varying vec4 vCol; ${ATLAS_UV}
      void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vCol.rgb,vCol.a*smoothstep(.5,.36,r)); }`,   // punto de LED redondo
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.visible = false;
  return pts;
}

/* ---------------- hilo que atraviesa y une a los elementos ---------------- */
function threadMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uOp: { value: 0 } }, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aS; uniform float uTime; varying vec3 vC; varying float vP;
      void main(){ vC=color; vP=pow(fract(aS*3.-uTime*.08),10.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uOp; varying vec3 vC; varying float vP; void main(){ gl_FragColor=vec4(vC*(1.1+vP*1.6),uOp*(.8+vP*.2)); }`,
  });
}
// etiqueta contextual sobre cada objeto
function makeLabel(k) {   // etiqueta de visor: nombre del elemento y la acción, con esquinas de instrumento
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.375), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
  m.renderOrder = 12; m.userData.draw = () => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 512, 160);
    x.strokeStyle = HUESO; x.globalAlpha = .8; x.lineWidth = 2; x.beginPath(); x.moveTo(8, 150); x.lineTo(60, 98); x.lineTo(500, 98); x.stroke();
    x.globalAlpha = 1; x.fillStyle = HUESO; x.font = `500 40px ${FONT}`; x.textBaseline = 'alphabetic'; x.fillText(TX.elements[k].toUpperCase(), 66, 86);
    x.font = `500 26px ${FONT}`; x.fillStyle = LIMA; x.fillText(`[ TRIGGER ] ${TX.invoke}`, 66, 136); tex.needsUpdate = true;
  };
  m.userData.draw(); return m;
}

/* ---------------- entidades elementales (hilos luminosos) ---------------- */
function entityGeometry(type, rng) {   // motivos bordados en puntada corrida, uno por elemento (dirección B)
  const P = [], T = [], S = [], B = [];
  const stair = (pts) => { const o = [pts[0]]; for (const [x, y] of pts.slice(1)) { const [px, py] = o[o.length - 1]; o.push([x, py], [x, y]); } return o; };
  const running = (pts, bone, z, seg = .034, gap = .014) => {   // puntadas con hueco, tres hebras para dar grosor
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = (d) => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const u = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]; };
    const sd = rng(), tot = L[L.length - 1];
    for (let d = 0; d < tot; d += seg + gap) {
      const a = at(d), b = at(Math.min(tot, d + seg));
      for (const o of [-.0035, 0, .0035]) { P.push(a[0] + o, a[1] + o, z, b[0] + o, b[1] + o, z); T.push(d / tot, (d + seg) / tot); S.push(sd, sd); B.push(bone, bone); }
    }
  };
  const loops = (seed, bone, z, g) => {   // bucles en espejo cuantizados a la grilla
    const r2 = mulberry32(seed), f1 = 1 + (r2() * 3 | 0), f2 = 2 + (r2() * 4 | 0), f3 = 1 + (r2() * 2 | 0), p0 = r2() * 6, p1 = r2() * 6, p2 = r2() * 6;
    let q = []; for (let i = 0; i <= 500; i++) { const t = i / 500;
      const x = 6 * Math.abs(Math.sin(TAU * f1 * t + p0)) + 3 * Math.sin(TAU * f2 * t + p1) ** 2, y = 9 * Math.sin(TAU * f3 * t + p2) + 3 * Math.sin(TAU * f2 * t * 1.5 + p1);
      q.push([Math.round(x), Math.round(y)]); }
    const mn = Math.min(...q.map((v) => v[0])); q = q.map(([x, y]) => [x - mn + .5, y]).filter((v, i, a) => !i || v[0] !== a[i - 1][0] || v[1] !== a[i - 1][1]);
    for (const sg of [1, -1]) running(q.map(([x, y]) => [sg * x * g, y * g]), bone, z);
  };
  if (type === 0) { loops(5, 0, 0, .045); loops(22, 1, .015, .045); }
  else if (type === 2) { loops(330, 0, 0, .042); loops(347, 1, .015, .042); }
  else if (type === 1) {            // tierra: rombos escalonados concéntricos y un núcleo
    const g = .06;
    for (const rr of [2, 4, 6]) {
      const c = [[0, -rr], [rr, 0], [0, rr], [-rr, 0], [0, -rr]], fine = [];
      for (let i = 0; i < 4; i++) for (let t = 0; t <= rr; t++) fine.push([(c[i][0] + (c[i + 1][0] - c[i][0]) * t / rr) * g, (c[i][1] + (c[i + 1][1] - c[i][1]) * t / rr) * g]);
      running(stair(fine), rr === 4 ? 1 : 0, rr * .006);
    }
    for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { running([[(i - .35) * g, (j - .35) * g], [(i + .35) * g, (j + .35) * g]], 1, .04, .05, 0); running([[(i - .35) * g, (j + .35) * g], [(i + .35) * g, (j - .35) * g]], 1, .04, .05, 0); }
  } else {                          // fuego: zigzags escalonados que suben, más altos al centro
    const g = .06;
    for (let k = -3; k <= 3; k++) {
      const h = 9 - Math.abs(k) * 2 + (rng() < .5 ? 1 : 0), x0 = k * g * 2, pts = [];
      for (let j = 0; j < h; j++) pts.push([x0 + (j % 2 ? .6 : -.6) * g * (k >= 0 ? 1 : -1), -4.5 * g + j * g]);
      running(stair(pts), Math.abs(k) === 1 ? 1 : 0, Math.abs(k) * .01);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(S, 1)); geo.setAttribute('aB', new THREE.Float32BufferAttribute(B, 1));
  return geo;
}
function entityMaterial(type, color) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uType: { value: type }, uColor: { value: color }, uOp: { value: 0 }, uHover: { value: 0 }, uBone: { value: new THREE.Color(HUESO) } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float aT; attribute float aSeed; attribute float aB; uniform float uTime, uType, uOp, uHover; varying float vA; varying float vB;
      void main(){ vec3 p=position;
        if(uType<.5){ p.x+=sin(p.y*9.+uTime*1.2)*.008; }                 // agua: ondula
        else if(uType<1.5){ p*=1.+.015*sin(uTime*1.1); }                   // tierra: respira
        else if(uType<2.5){ p.x+=sin(uTime*.9+p.y*6.+aSeed*4.)*.012; }    // viento: se mece
        else { p.y+=max(0.,p.y+.25)*.05*sin(uTime*3.+p.x*20.); }             // fuego: tiembla hacia arriba
        float g=pow(fract(aT*1.2-uTime*.25+aSeed),8.);
        vA=(.78+.22*g)*uOp; vB=aB;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec3 uColor, uBone; uniform float uHover; varying float vA; varying float vB;
      void main(){ vec3 c=mix(uColor,uBone,vB*.9); gl_FragColor=vec4(c*(1.+uHover*.6)+uColor*uHover*.15,vA); }`,
  });
}
/* ---------------- autómata: el signo como regla de tejido ---------- */
const RULES = [90, 30, 150, 105, 45, 73];
function automaton(seed, rule, rows) {
  const out = []; let st = seed.slice();
  for (let r = 0; r < rows; r++) { out.push(st); st = st.map((_, c) => (rule >> ((st[(c - 1 + COLS) % COLS] << 2) | (st[c] << 1) | st[(c + 1) % COLS])) & 1); }
  return out;
}
function resample(pts, n) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d[d.length - 1] || 1, out = []; let j = 0;
  for (let k = 0; k < n; k++) { const t = L * k / (n - 1); while (j < d.length - 2 && d[j + 1] < t) j++;
    const f = (t - d[j]) / ((d[j + 1] - d[j]) || 1); out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]); }
  return { pts: out, len: L };
}
function translateStroke(raw) {
  const { pts } = resample(raw, 37);
  const codes = []; let corners = 0;
  for (let i = 1; i < pts.length; i++) codes.push(((Math.round(Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) / (Math.PI / 4)) % 8) + 8) % 8);
  for (let i = 1; i < codes.length; i++) if (Math.abs(((codes[i] - codes[i - 1] + 12) % 8) - 4) >= 2) corners++;
  const seed = new Array(COLS).fill(0);
  codes.forEach((c, i) => { if (c % 2 === 1 || i % 7 === 0) seed[(i * 2 + c) % COLS] = 1; });
  const rule = RULES[(corners + codes.reduce((a, b) => a + b, 0)) % RULES.length];
  return { pts, codes, corners, seed, rule };
}
function threadColor(f, out) {   // mezcla orgánica entre los cuatro colores
  const t = ((f % 4) + 4) % 4, i = Math.floor(t), u = ease(t - i);
  return out.copy(THREAD[i]).lerp(THREAD[(i + 1) % 4], u);
}

/* ---------------- vidrio líquido: translúcido, con brillo arriba, borde de luz y una leve iridiscencia ---------------- */
function glass(x, x0, y0, w, h, r, { tint = 1 } = {}) {
  const path = (o = 0) => { x.beginPath(); x.roundRect(x0 + o, y0 + o, w - 2 * o, h - 2 * o, Math.max(1, r - o)); };
  const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, `rgba(58,52,46,${.50 * tint})`); g.addColorStop(.45, `rgba(26,22,19,${.62 * tint})`); g.addColorStop(1, `rgba(14,12,10,${.74 * tint})`);
  path(); x.fillStyle = g; x.fill();
  const sh = x.createLinearGradient(0, y0, 0, y0 + Math.min(h, 2 * r) * .55); sh.addColorStop(0, 'rgba(255,255,255,.16)'); sh.addColorStop(1, 'rgba(255,255,255,0)');   // brillo superior
  x.save(); path(); x.clip(); x.fillStyle = sh; x.fillRect(x0, y0, w, Math.min(h, 2 * r) * .55);
  const bl = x.createLinearGradient(0, y0 + h * .7, 0, y0 + h); bl.addColorStop(0, 'rgba(191,227,230,0)'); bl.addColorStop(1, 'rgba(191,227,230,.07)'); x.fillStyle = bl; x.fillRect(x0, y0 + h * .7, w, h * .3); x.restore();   // luz que rebota abajo
  const rim = x.createLinearGradient(x0, y0, x0 + w, y0 + h); rim.addColorStop(0, 'rgba(255,255,255,.55)'); rim.addColorStop(.35, 'rgba(242,181,200,.22)'); rim.addColorStop(.6, 'rgba(191,227,230,.22)'); rim.addColorStop(1, 'rgba(255,255,255,.32)');
  path(); x.strokeStyle = rim; x.lineWidth = 1.8; x.stroke();
  path(3); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1.2; x.stroke();   // segundo borde interior, apenas
}
/* ---------------- imagen de la portada (Intro.png), también dentro del visor ---------------- */
const INTRO_URL = 'https://raw.githubusercontent.com/expanded-interface/files-codex/main/Intro.png';
let introImage = null, introWait = [];
function introImg(onReady) {   // con crossOrigin: si no, el lienzo queda «manchado» y WebGL no lo puede usar como textura
  if (introImage && introImage.complete && introImage.naturalWidth) return introImage;
  if (onReady) introWait.push(onReady);
  if (!introImage) { introImage = new Image(); introImage.crossOrigin = 'anonymous'; introImage.decoding = 'async';
    introImage.onload = () => { const w = introWait; introWait = []; w.forEach((f) => f()); }; introImage.onerror = () => { introWait = []; }; introImage.src = INTRO_URL; }
  return null;
}
if (typeof window !== 'undefined') introImg();   // se pide al cargar, para que ya esté al abrir la cápsula
/* ---------------- sonido (opcional) ---------------- */
const loops = {};
function sonar(name, loop = false) {
  const url = SONIDOS[name]; if (!url) return;
  try {
    if (loop) { for (const k in loops) { loops[k].pause(); } loops[name] = loops[name] || Object.assign(new Audio(url), { loop: true, volume: 0.7 }); loops[name].play().catch(() => {}); }
    else new Audio(url).play().catch(() => {});
  } catch (e) { /* sin sonido */ }
}

/* ---------------- persistencia local ---------------- */
function loadPanos() { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { return []; } }
function savePano(p) { try { const a = loadPanos(); a.push(p); while (a.length > 5) a.shift(); localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) { /* sin almacenamiento */ } }

/* ================================================================== */
class Tejido extends xb.Script {
  init() {
    drawAtlas(); drawTiles();
    document.fonts?.load?.(`500 48px "Red Hat Mono"`).then(() => { drawAtlas(); drawTiles(); this.hudText = ''; for (const pl of [this.title, this.low]) if (pl) pl.userData.text = ''; this.setHud(); }).catch(() => {});
    xb.scene.background = new THREE.Color(BG);
    this.rng = mulberry32(20261130);
    this.tmp = new V(); this.tmp2 = new V(); this.q = new THREE.Quaternion(); this.c3 = new THREE.Color();
    this.stage = new THREE.Group(); this.add(this.stage);          // gira con el giro por pasos
    this.far = new THREE.Group(); this.stage.add(this.far);       // entidades (se acercan al tirar)
    this.tu = tangleUniforms();
    if (CONFIG.enredo) this.buildTangle();
    this.rain = buildBinaryRain(this.rng); this.add(this.rain);
    this.cloth = buildCloth(); this.add(this.cloth);                 // tela oscura de fondo (A+B)
    this.sea = buildLandscape(this.rng); this.stage.add(this.sea);   // paisaje de 0 y 1 (se revela al lanzar)
    this.buildEntities();
    this.orbit = new THREE.Group(); this.add(this.orbit);          // elementos capturados que acompañan
    this.loom = new THREE.Group(); this.loom.visible = false; this.stage.add(this.loom);
    this.buildLoom();
    this.buildUI(); this.buildStroke(); this.buildUmbral();
    this.buildMotes(); this.buildPortal(); this.buildRecognition();
    this.buildBurst(); this.buildCodexCols(); this.buildVignette();   // estallido, corrientes del códex, viñeta de confort
    this.buildGuide();   // instrucciones fijas abajo, con una flecha hacia el objeto
    this.buildSignTools(); this.buildRowLabels();   // círculo de dibujo, botones tejer/borrar y el nombre de cada hilera
    this.buildOrb(); this.buildGrabCue(); this.buildSuspension(); this.buildServers();   // esfera del signo, asas, suspensión y servidores
    this.ui = 'offering'; this.uiK = { hud: 0, text: 0 }; this.dark = false; this.darkK = 0;
    this.act = -1; this.t = 0; this.actT = 0;          // -1: portal (ofrenda y colores dentro de VR)
    this.recovered = 0; this.carried = [];
    this.row = 0; this.phase = 'trazar'; this.swept = 0; this.lastActivity = 0; this.pull = null; this.strokeOn = null;
    this.hand = { dy: 0, rf: 1, tw: 0 };
    this.tu.uRecede.value = 0; this.far.visible = false; this.cursor.obj.visible = false;
    this.setHud();
    window.__tejido = this;
    addEventListener('keydown', (e) => {
      if (this.act === -1) { this.portalKey(e); return; }   // en el portal, el teclado físico escribe la ofrenda
      if (e.code === 'ArrowLeft' || e.code === 'KeyQ') this.snapTurn(1); if (e.code === 'ArrowRight' || e.code === 'KeyE') this.snapTurn(-1);
    });
    sonar('fondo_umbral', true);
  }
  onRito() { // la paleta elegida se aplica a todo lo ya construido
    this.entities?.forEach((e) => e.mat.uniforms.uColor.value.copy(THREAD[e.k]));
    this.rebuildWarpColors?.(); this.hudText = ''; this.setHud();
  }

  /* ---------- construcción ---------- */
  buildTangle() {  // enredo de la v1 (desactivado por defecto, ver CONFIG)
    const r = this.rng, segs = [], cols = [];
    this.tChars = new GlyphCloud(2600, { displace: this.tu, fogK: 0.05 });
    for (let k = 0; k < 230; k++) {
      const rad = 2.2 + r() * 8, th = r() * TAU, ph = Math.acos(2 * r() - 1);
      const p = new V(Math.sin(ph) * Math.cos(th) * rad, Math.cos(ph) * rad * 0.75 + 1.6, Math.sin(ph) * Math.sin(th) * rad);
      const d = new V(r() - .5, r() - .5, r() - .5).normalize(); const c = GRIS.clone().multiplyScalar(0.55 + r() * 0.5);
      for (let i = 0; i < 44; i++) {
        d.add(this.tmp.set(r() - .5, r() - .5, r() - .5).multiplyScalar(0.55)).normalize();
        const n = p.clone().addScaledVector(d, 0.28); if (n.length() < 1.6) n.setLength(1.6);
        segs.push(p.x, p.y, p.z, n.x, n.y, n.z); cols.push(c.r, c.g, c.b, c.r, c.g, c.b); p.copy(n);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.tLines = new THREE.LineSegments(g, lineMaterial(this.tu, 0.55)); this.tLines.frustumCulled = false; this.far.add(this.tLines);
  }
  buildEntities() {
    this.beacons = []; this.entities = [];
    const spec = [[40, 1.2], [130, 2.3], [215, 1.0], [300, 1.9]];   // agua, tierra, viento, fuego
    this.coreCloud = new GlyphCloud(4, { fogK: 0.02 }); this.far.add(this.coreCloud.obj);
    spec.forEach(([deg, h], k) => {
      const a = D2R(deg), dist = 5.6, pos = new V(-Math.sin(a) * dist, h, -Math.cos(a) * dist);
      const mat = entityMaterial(k, THREAD[k].clone());
      const obj = new THREE.LineSegments(entityGeometry(k, mulberry32(77 + k)), mat); obj.frustumCulled = false;
      obj.position.copy(pos); obj.scale.setScalar(1.5); this.far.add(obj);
      const idx = this.coreCloud.push(pos.x, pos.y, pos.z, G.DOT, THREAD[k], 0.0, 1);
      const label = makeLabel(k); this.add(label);
      const e = { k, pos, obj, mat, idx, got: false, label, spin: 0.22 + k * 0.05, hover: 0 };
      this.beacons.push(e); this.entities.push(e);
    });
    this.coreCloud.flush();
    // cada elemento tiene su propio hilo de energía: sube del suelo hacia lo alto, sin unirse a los otros
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 2 * 3), 3));
    g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 1, 0, 1, 0, 1]), 1));
    g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 1, 2, 2, 3, 3]), 1));
    this.pillars = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uOp: { value: [0, 0, 0, 0] }, uC: { value: THREAD } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aV, aK; varying float vV, vK; void main(){ vV=aV; vK=aK; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime; uniform float uOp[4]; uniform vec3 uC[4]; varying float vV, vK;
        void main(){ int k=int(vK+.5); float op=k==0?uOp[0]:k==1?uOp[1]:k==2?uOp[2]:uOp[3]; vec3 c=k==0?uC[0]:k==1?uC[1]:k==2?uC[2]:uC[3];
          float y=vV*90.; float a=smoothstep(0.,1.5,y)*exp(-y*.012);                 // nace en el suelo y se pierde hacia lo alto
          float p=pow(fract(y*.06-uTime*.35+vK*.27),18.)*.9;                           // pulsos que suben
          gl_FragColor=vec4(c*(.55+p),op*a*(.5+p)); }`,
    }));
    this.pillars.frustumCulled = false; this.pillars.visible = false; this.add(this.pillars);
    // halo suave, no un destello: un gradiente radial muy tenue que crece con la cercanía
    const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hx = hc.getContext('2d'), gr = hx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.25, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 128, 128);
    const htex = this.htex = new THREE.CanvasTexture(hc);
    for (const e of this.entities) {
      e.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: htex, color: THREAD[e.k], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      e.halo.visible = false; this.add(e.halo);
    }
    this.web = { visible: false, material: { uniforms: { uOp: { value: 0 } } } };   // el hilo que unía los elementos ya no existe
  }
  updatePillars(vis, h) {
    const P = this.pillars.geometry.attributes.position, ops = this.pillars.material.uniforms.uOp.value, w = new V();
    this.entities.forEach((e, k) => {
      e.obj.getWorldPosition(w); P.setXYZ(k * 2, w.x, Math.min(0, h.y - 1.7), w.z); P.setXYZ(k * 2 + 1, w.x, 90, w.z);
      const target = e.dissolved ? 0 : vis * (e.travel ? 1 : 0.7); ops[k] += (target - ops[k]) * 0.08;
    });
    P.needsUpdate = true; this.pillars.visible = ops.some((o) => o > 0.005);
  }

  buildLoom() {
    this.warpData = [];
    const segs = [], cols = [], grow = [], NS = 30, dl = 2 * WARP_LAT / NS;
    for (let k = 0; k < COLS; k++) {
      const phi = (k / COLS) * TAU, colored = k % 18 === 0;
      for (let i = 0; i < NS; i++) {
        const l1 = D2R(WARP_LAT - i * dl), l0 = D2R(WARP_LAT - (i + 1) * dl);
        const p0 = loomPoint(phi, l0, LOOM_R), p1 = loomPoint(phi, l1, LOOM_R);
        segs.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); cols.push(0, 0, 0, 0, 0, 0); grow.push((i + 1) / NS, i / NS); this.warpData.push(colored ? k / 18 : -1);
      }
    }
    for (const lat of [WARP_LAT, -WARP_LAT]) for (let k = 0; k < 96; k++) {
      const p0 = loomPoint(k / 96 * TAU, D2R(lat), LOOM_R), p1 = loomPoint((k + 1) / 96 * TAU, D2R(lat), LOOM_R);
      segs.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); cols.push(0, 0, 0, 0, 0, 0); const gv = lat > 0 ? 0.02 : 1; grow.push(gv, gv); this.warpData.push(-2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(grow, 1));
    // la urdimbre aparece creciendo desde arriba, donde se posan los elementos
    this.warp = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      uniforms: { uFade: shared.uFade, uBg: shared.uBg, uOp: { value: 0.45 }, uGrow: { value: 0 } }, transparent: true, depthWrite: false, vertexColors: true,
      vertexShader: `attribute float aG; varying vec3 vC; varying float vF; varying float vG;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vC=color; vG=aG; float d=-mv.z*.03; vF=1.-exp(-d*d); }`,
      fragmentShader: `uniform vec3 uBg; uniform float uFade, uOp, uGrow; varying vec3 vC; varying float vF; varying float vG;
        void main(){ if(vG>uGrow) discard; if(fract(vG*96.)<.3) discard; float tip=smoothstep(uGrow-.06,uGrow,vG); gl_FragColor=vec4(mix(vC,uBg,vF)+tip*.6,uOp*uFade*(1.+tip)); }`,
    })); this.warp.frustumCulled = false;
    this.loom.add(this.warp); this.rebuildWarpColors();
    // trama: celdas de las 3 pasadas (ocultas hasta tejerse)
    this.weft = new GlyphCloud(NROWS * SUB * COLS + 8, { fogK: 0.02 });
    for (let r = 0; r < NROWS; r++) for (let s = 0; s < SUB; s++) for (let k = 0; k < COLS; k++) {
      const p = loomPoint(k / COLS * TAU, rowLat(r, s), LOOM_R * 0.995);
      this.weft.push(p.x, p.y, p.z, G.HL, LANA, 0, 1);
    }
    this.shuttleIdx = this.weft.push(0, 0, 0, G.DIAM, LANA, 0, 1);
    this.weftBase = this.weft.pos.slice(0, NROWS * SUB * COLS * 3);
    this.cellKind = new Uint8Array(NROWS * SUB * COLS);   // 0 oculta · 1 cuadrícula · 2 tejida vacía · 3 tejida llena · 4 signo
    this.loom.add(this.weft.obj); this.weft.flush();
    this.rows = [];
    this.buildMeridians(); this.buildCloth3();
  }
  /* ---------- tejido material: cada hilera es una banda de tela; su dibujo nace de la ofrenda y del signo ---------- */
  buildCloth3() {
    this.cloth3 = []; const NW = COLS * 8, NP = 32;
    for (let r = 0; r < NROWS; r++) {
      const nv = (COLS + 1) * 3, pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
      for (let e = 0; e <= COLS; e++) for (let j = 0; j < 3; j++) { const i = e * 3 + j; uv[i * 2] = e / COLS; uv[i * 2 + 1] = j / 2; }
      for (let e = 0; e < COLS; e++) for (let j = 0; j < 2; j++) { const a = e * 3 + j, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      const pat = new THREE.DataTexture(new Uint8Array(NW * NP * 4), NW, NP, THREE.RGBAFormat); pat.magFilter = pat.minFilter = THREE.NearestFilter;
      const mask = new THREE.DataTexture(new Float32Array(COLS * 4).fill(-1), COLS, 1, THREE.RGBAFormat, THREE.FloatType); mask.magFilter = mask.minFilter = THREE.NearestFilter; mask.needsUpdate = true;
      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uPat: { value: pat }, uMask: { value: mask }, uTime: shared.uTime, uNW: { value: NW }, uNP: { value: NP }, uOp: { value: 1 },
          uCA: { value: new THREE.Color() }, uCB: { value: new THREE.Color() }, uMotif: { value: new THREE.Color(HUESO).multiplyScalar(.95) }, uWarp: { value: new THREE.Color('#7d7365') }, uGround: { value: new THREE.Color('#3a3128') } },
        vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*position); gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform sampler2D uPat, uMask; uniform float uTime, uNW, uNP, uOp; uniform vec3 uCA, uCB, uWarp, uGround, uMotif; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
          float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
          vec4 P(vec2 ij){ return texture2D(uPat,(mod(ij,vec2(uNW,uNP))+.5)/vec2(uNW,uNP)); }
          void main(){
            float ci=floor(vUv.x*${COLS}.); float t0=texture2D(uMask,vec2((ci+.5)/${COLS}.,.5)).r; if(t0<0.) discard;
            float rev=clamp((uTime-t0)/.7,0.,1.);
            vec2 g=vec2(vUv.x*uNW, vUv.y*uNP); vec2 ij=floor(g); vec2 f=fract(g);
            if(hs(ij+7.)>rev*1.05||hs(ij*1.3)>uOp) discard;                          // aparece hilo a hilo
            vec4 p=P(ij); bool over=p.r>.5, fig=p.g>.5;
            float tw=.82+.16*(hs(vec2(ij.y,floor(g.x*.2)))-.5), ww=.7+.14*(hs(vec2(ij.x,3.))-.5);   // grosor variable
            bool inWeft=abs(f.y-.5)<tw*.5, inWarp=abs(f.x-.5)<ww*.5;
            bool sw=inWeft&&(over||!inWarp), sp=inWarp&&!sw;
            if(!sw&&!sp){ if(hs(floor(g*vec2(9.,9.)))>.985) { gl_FragColor=vec4(uWarp*.5,1.); return; } discard; }   // pelusa entre hilos
            vec3 c; float L=.75+.4*max(0.,dot(normalize(vN),normalize(vec3(.35,.8,.45))));
            if(sw){
              float pr=sqrt(max(0.,1.-pow((f.y-.5)/(tw*.5),2.)));
              float oL=P(ij+vec2(-1.,0.)).r, oR=P(ij+vec2(1.,0.)).r;
              float e=f.x<.5?((over&&oL>.5)?1.:pow(sin(3.1416*f.x),.6)):((over&&oR>.5)?1.:pow(sin(3.1416*f.x),.6));   // se hunde al pasar bajo la urdimbre
              float fib=.86+.07*sin(g.y*22.+g.x*3.1+hs(vec2(ij.y,1.))*6.)+.14*(hs(floor(g*vec2(4.,16.)))-.5);   // fibras torcidas
              vec3 base=p.b>.5?uMotif:(fig?(mod(ij.y,12.)<6.?uCA:uCB):uGround);   // el signo en hilo hueso
              c=base*pr*fib*(.45+.55*e)*1.2;
            } else {
              float pr=sqrt(max(0.,1.-pow((f.x-.5)/(ww*.5),2.)));
              float fib=.86+.07*sin(g.x*22.+g.y*3.1)+.14*(hs(floor(g*vec2(16.,4.)))-.5);
              c=uWarp*pr*fib*(inWeft?.55:1.)*.9;                                       // sombra de contacto bajo la trama
            }
            float pulse=pow(max(0.,sin(vUv.x*31.4-uTime*1.1)),30.)*.22;                // la información recorre la tela
            c=c*L*(1.+pulse)+vec3(.9,.88,.8)*(1.-rev)*.35;
            float fog=exp(-length(vW-cameraPosition)*.02);
            gl_FragColor=vec4(mix(vec3(.05,.04,.03),c,fog),1.);
          }`,
      });
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; this.loom.add(mesh);
      this.cloth3.push({ mesh, pat, mask, NW, NP, H: new Array(COLS).fill(null) });
    }
  }
  setClothPattern(r, rule) {   // dibujo de la hilera: bits UTF-8 de la ofrenda r como semilla, la regla del signo como ley; simetría especular
    const C = this.cloth3[r], { NW, NP } = C, d = C.pat.image.data;
    const bits = toBits(RITO.ofrendas?.[r] || RITO.ofrenda || ' '), half = NW / 2;
    let st = Array.from({ length: half }, (_, i) => +bits[i % bits.length]);
    for (let p = 0; p < NP; p++) {
      for (let w = 0; w < NW; w++) {
        const v = w < half ? st[w] : st[NW - 1 - w], over = v ? 1 : (p + w) % 2;   // figura en flotado; tafetán de fondo
        const i = (p * NW + w) * 4; d[i] = over * 255; d[i + 1] = v * 255; d[i + 2] = 0; d[i + 3] = 255;
      }
      st = st.map((_, i) => (rule >> ((st[(i - 1 + half) % half] << 2) | (st[i] << 1) | st[(i + 1) % half])) & 1);
    }
    C.pat.needsUpdate = true;
    const dom = [[0, 1], [1, 3], [2, 0]][r];   // cada ofrenda tiñe su hilera con dos de los cuatro colores
    C.mesh.material.uniforms.uCA.value.copy(THREAD[dom[0]]); C.mesh.material.uniforms.uCB.value.copy(THREAD[dom[1]]);
    C.mask.image.data.fill(-1); C.mask.needsUpdate = true; C.H.fill(null); C.mesh.visible = true;
  }
  placeClothColumn(r, k, H) {   // la columna toma la forma que le dio la mano y se revela
    const C = this.cloth3[r]; C.H[k] = H; C.mask.image.data[k * 4] = this.t; C.mask.needsUpdate = true;
    const P = C.mesh.geometry.attributes.position;
    for (const e of [k, k + 1]) {
      const h = C.H[e % COLS] || C.H[(e - 1 + COLS) % COLS] || H, phi = e / COLS * TAU;
      for (let j = 0; j < 3; j++) {
        const off = (j - 1) * (SUB / 2);
        const lat = ROW_LAT[r] + h.dy + off * SUB_DLAT * Math.cos(h.tw), rad = LOOM_R * h.rf * 0.995 + off * 0.26 * Math.sin(h.tw);
        const v = loomPoint(phi, lat, rad); P.setXYZ(e * 3 + j, v.x, v.y, v.z);
      }
    }
    P.needsUpdate = true;
  }
  buildMeridians() {   // la esfera (dirección C): meridianos densos; las tres hileras son bandas en espejo
    const NM = 120, NT = 150, pos = new Float32Array(NM * NT * 3), col = new Float32Array(NM * NT * 3);
    for (let k = 0, i = 0; k < NM; k++) for (let j = 0; j < NT; j++, i++) {
      const lat = -Math.PI / 2 + (j + .5) / NT * Math.PI, p = loomPoint(k / NM * TAU, lat, LOOM_R * 1.01);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.meridians = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uOp: { value: 0 }, uViewH: shared.uViewH, uTime: shared.uTime, uChim: { value: 0 }, uPour: { value: 0 } }, transparent: true, depthWrite: false, vertexColors: true,
      vertexShader: `uniform float uViewH, uTime, uChim, uPour; varying vec3 vC;
        vec3 chim(vec3 q){ float r=length(q), lat=asin(clamp(q.y/r,-1.,1.)), lon=atan(q.x,q.z), t=uTime, a=uChim;
          float k=1.+a*(.11*sin(3.*lon+2.*lat+t*.6)+.07*sin(5.*lat-t*.9+lon)+.04*sin(9.*lon-t*1.3)); float lo=lon+a*.25*sin(lat*2.+t*.4);
          vec3 p=vec3(sin(lo)*cos(lat)*r*k, q.y*k, cos(lo)*cos(lat)*r*k);
          if(uPour>0.){ float low=smoothstep(.1,-1.,q.y/r)*uPour, sp=low*3.+t*.8; p.x=p.x*(1.-low*.75)+sin(sp+lon)*r*.25*low; p.z=p.z*(1.-low*.75)+cos(sp+lon)*r*.25*low; p.y-=low*r*1.8; }
          return p; }
        void main(){ vec3 q=uChim>0.001||uPour>0.001?chim(position):position; vec4 mv=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; vC=color;
        float sc=length(modelMatrix[0].xyz); gl_PointSize=clamp(.034*sc*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),1.,6.); }`,
      fragmentShader: `uniform float uOp; varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vC,uOp*smoothstep(.5,.2,r)); }`,
    }));
    this.meridians.frustumCulled = false; this.meridians.userData.NM = NM; this.meridians.userData.NT = NT; this.loom.add(this.meridians);
  }
  colorMeridians() {
    const { NM, NT } = this.meridians.userData, A = this.meridians.geometry.attributes.color, c = new THREE.Color(), bone = new THREE.Color(HUESO);
    const bands = [0, 1, 3].map((ti, r) => ({ lat: ROW_LAT[r], w: [0.13, 0.16, 0.13][r], col: THREAD[ti] }));
    for (let k = 0, i = 0; k < NM; k++) {
      const ph = k / NM * TAU, sym = Math.abs(((ph * 6 / Math.PI) % 2) - 1);   // simetría especular cada 30°
      for (let j = 0; j < NT; j++, i++) {
        const lat = -Math.PI / 2 + (j + .5) / NT * Math.PI; c.copy(bone).multiplyScalar(.13);
        bands.forEach((b, r) => { const prof = b.w * (.45 + .55 * Math.abs(Math.sin(sym * (3 + r) * Math.PI + r))), d = Math.abs(lat - b.lat);
          if (d < prof) c.copy(b.col).multiplyScalar(1.05 * (.55 + .45 * Math.cos(d / prof * Math.PI / 2))); });
        A.setXYZ(i, c.r, c.g, c.b);
      }
    }
    A.needsUpdate = true;
  }
  rebuildWarpColors() {
    if (!this.warp) return;
    const a = this.warp.geometry.attributes.color, c = new THREE.Color();
    this.warpData.forEach((w, i) => { if (w >= 0) c.copy(THREAD[w]); else if (w === -2) c.copy(LANA).multiplyScalar(.7); else c.copy(LANA).multiplyScalar(.32); a.setXYZ(i * 2, c.r, c.g, c.b); a.setXYZ(i * 2 + 1, c.r, c.g, c.b); });
    a.needsUpdate = true;
  }
  buildKhipu() {
    this.khipu = new THREE.Group(); this.stage.add(this.khipu); this.khipu.visible = false;
    const a = D2R(300), base = new V(-Math.sin(a) * 2.1, 0, -Math.cos(a) * 2.1);
    const top = 2.9, segs = [], cols = [], right = new V(Math.cos(a), 0, -Math.sin(a));
    segs.push(base.x - right.x * 0.3, top, base.z - right.z * 0.3, base.x + right.x * 0.3, top, base.z + right.z * 0.3); cols.push(LANA.r, LANA.g, LANA.b, LANA.r, LANA.g, LANA.b);
    this.cords = [];
    for (let i = 0; i < NROWS; i++) {
      const c = THREAD[i % 4], x = base.x + right.x * (-0.2 + i * 0.2), z = base.z + right.z * (-0.2 + i * 0.2);
      segs.push(x, top, z, x, top - 1.8, z); cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
      this.cords.push({ x, z, c });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.khipu.add(new THREE.LineSegments(g, lineMaterial(null, 0.85, 0.02)));
    this.knots = new GlyphCloud(NROWS * 2, { fogK: 0.02 }); this.khipu.add(this.knots.obj);
  }
  buildUI() {
    this.ring = new GlyphCloud(72 + 16, { fogK: 0 }); this.add(this.ring.obj);
    for (let k = 0; k < 72; k++) this.ring.push(0, 0, 0, G.DOT, LANA, 0.03, 0.55);
    this.ringMarks = 72;
    for (let k = 0; k < 16; k++) this.ring.push(0, 0, 0, G.DOT, LANA, 0, 1);
    this.edge = new GlyphCloud(2, { fogK: 0 }); this.add(this.edge.obj);
    this.edge.push(0, 0, 0, gi('<'), LANA, 0, 1); this.edge.push(0, 0, 0, gi('>'), LANA, 0, 1);
    // panel de estado
    this.hudC = document.createElement('canvas'); this.hudC.width = 1024; this.hudC.height = 300;
    this.hudTex = new THREE.CanvasTexture(this.hudC); this.hudTex.colorSpace = THREE.SRGBColorSpace;
    this.hud = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.293), new THREE.MeshBasicMaterial({ map: this.hudTex, transparent: true, depthTest: false }));
    this.hud.renderOrder = 10; this.add(this.hud); this.hudText = ''; this.hudYaw = 0;
    // visor de instrumento (dirección A): esquinas, tiempo, estado, instrucción, rumbo y lecturas reales
    this.frameC = document.createElement('canvas'); this.frameC.width = 1600; this.frameC.height = 900;
    this.frameTex = new THREE.CanvasTexture(this.frameC); this.frameTex.colorSpace = THREE.SRGBColorSpace;
    this.frame = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.99), new THREE.MeshBasicMaterial({ map: this.frameTex, transparent: true, depthTest: false, opacity: 0.85 }));
    this.frame.renderOrder = 10; this.add(this.frame); this.frameYaw = 0; this.frameT = 0; this.riteT0 = 0;
    // texto de introducción de cada acto (aparece pequeño y se desvanece)
    const textPlane = (w) => {
      const c = document.createElement('canvas'); c.width = 1400; c.height = 140;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
      m.renderOrder = 11; m.userData = { c, tex, t: -1, text: '' }; this.add(m); return m;
    };
    this.title = textPlane(1.6);      // textos de cada acto, a la altura de la vista
    this.low = textPlane(1.3);        // ofrenda y código: ligeramente por debajo de la vista
    this.sigil = new GlyphCloud(1, { fogK: 0 }); this.sigil.push(0, 0, 0, SLOT0, LANA, 0, 0); this.add(this.sigil.obj);
    this.veil = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: BG, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false }));
    this.veil.renderOrder = 9; this.add(this.veil);
  }
  buildStroke() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3)); g.setDrawRange(0, 0);
    this.strokeLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthTest: false }));
    this.strokeLine.renderOrder = 8; this.strokeLine.frustumCulled = false; this.add(this.strokeLine);
    this.strokeFade = 0;
  }
  buildUmbral() {
    this.cursor = new GlyphCloud(1, { fogK: 0 }); this.add(this.cursor.obj);
    this.cursor.push(0, 1.5, -2, gi('_'), LANA, 0.22, 1); this.cursor.flush();
  }
  showTitle(text, dur = 6, delay = 0) { this.showText(this.title, text, dur, delay, `italic 300 34px ${FONT}`, HUESO); }
  showLow(text, dur = 6, delay = 0) { this.showText(this.low, text, dur, delay, `300 30px ${FONT}`, '#d9d2c4'); }
  showText(pl, text, dur, delay, font, color) {
    const U = pl.userData; U.t = 0; U.dur = dur; U.delay = delay;
    if (text !== U.text) {
      U.text = text; const c = U.c.getContext('2d'); c.clearRect(0, 0, 1400, 140);
      c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font;
      const t = text.length > 70 ? text.slice(0, 69) + '…' : text; c.fillText(t, 700, 70); U.tex.needsUpdate = true;
    }
  }

  /* ---------- portal: las tres ofrendas y los colores, dentro de VR ---------- */
  buildPortal() {
    const mk = (cw, ch, w, h, ro) => {
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
      m.renderOrder = ro; m.userData = { c, tex }; this.add(m); return m;
    };
    this.portal = mk(800, 1120, 0.8, 1.12, 13);          // píldora vertical de vidrio
    this.kb = mk(1024, 400, 1.05, 0.41, 13);             // teclado propio: solo si el visor no ofrece el suyo
    // un rayo por mando: escondido hasta que el visor da la pose real del mando; se recalcula en cada cuadro
    this.rays = [0, 1].map(() => {
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      lg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array([1, 0]), 1));
      const line = new THREE.Line(lg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color(HUESO) }, uOp: { value: 0.45 } },
        vertexShader: `attribute float aA; varying float vA; void main(){ vA=aA; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 uC; uniform float uOp; varying float vA; void main(){ gl_FragColor=vec4(uC,uOp*mix(.15,1.,vA)); }` }));
      line.renderOrder = 14; line.frustumCulled = false; line.visible = false; this.add(line);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(LIMA), depthTest: false, transparent: true }));
      dot.renderOrder = 14; dot.visible = false; this.add(dot);
      return { line, dot };
    });
    this.pDot = this.rays[0].dot;   // compatibilidad
    this.raycaster = new THREE.Raycaster();
    const cols = RITO.colores.map((h, i) => Math.max(0, PALETAS[i].indexOf(h)));
    this.P = { step: 1, texts: ['', '', ''], active: 0, hover: null, rects: [], kbRects: [], op: 0, kbOp: 0, show: true, closing: false, cols, blink: 0, caret: true, dirty: true, flash: null, yaw: 0, anchor: new V(0, 1.6, 0), kbOpen: false, native: false };
    // campo de texto real: el teclado del sistema del Quest escribe aquí (WebXR, Quest Browser 26.1+)
    const inp = this.inp = document.createElement('input');
    inp.type = 'text'; inp.maxLength = 80; inp.autocomplete = 'off'; inp.setAttribute('aria-label', TX.offeringLabel);
    inp.style.cssText = 'position:fixed;left:8px;top:8px;width:240px;height:36px;font-size:16px;opacity:0.01;border:0;padding:0;z-index:-1';
    document.body.appendChild(inp);
    const sync = () => this.syncNative();
    for (const ev of ['input', 'change', 'keyup', 'compositionend']) inp.addEventListener(ev, sync);
    inp.addEventListener('blur', () => { this.syncNative(); this.endNative(); });   // al cerrar el teclado, el texto queda en su campo
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    this.watchSession = (ses) => { if (!ses || ses.__kbWatch) return; ses.__kbWatch = true;
      ses.addEventListener('visibilitychange', () => { if (ses.visibilityState === 'visible' && this.P.native) { this.syncNative(); this.endNative(); } }); };
    this.layoutPortal();
  }
  portalOY() { return this.P.step === 1 ? 140 : 33; }   // paso 1: contenido 40–872, bajado ~60 px para dar aire sobre la imagen (los 40 px de la web, a la escala de la cápsula) · paso 2: 120–934 al centro
  layoutPortal() {
    const P = this.P, R = P.rects = [], K = P.kbRects = [];
    if (P.step === 1) {
      for (let i = 0; i < 3; i++) R.push({ id: 'campo' + i, x: 120, y: 410 + i * 118, w: 560, h: 96, kind: 'field', i });
      R.push({ id: 'continuar', x: 250, y: 808, w: 300, h: 64, kind: 'btn', label: TX.cont });
      const filas = ['qwertyuiop', 'asdfghjklñ', ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '⌫'], ['á', 'é', 'í', 'ó', 'ú', '¿', '?', ' ', '✓']];
      filas.forEach((f, j) => { let i = 0; for (const ch of f) {
        const w = ch === ' ' ? 172 : 76, x = 60 + i * 92 + (ch === '✓' ? 96 : 0);
        K.push({ id: 'k:' + ch, x, y: 32 + j * 88, w, h: 72, kind: 'key', label: ch === ' ' ? TX.space : ch }); i++; } });
    } else {
      for (let i = 0; i < 4; i++) R.push({ id: 'orb' + i, x: (i % 2 ? 500 : 300) - 70, y: (i < 2 ? 440 : 610) - 60, w: 140, h: 170, kind: 'orb', i });
      R.push({ id: 'iniciar', x: 230, y: 808, w: 340, h: 64, kind: 'btn', label: TX.invokeBtn, solid: true });
      R.push({ id: 'volver', x: 250, y: 890, w: 300, h: 44, kind: 'link', label: TX.backOfferings });
    }
    P.dirty = true;
  }
  drawCapsule(x) {   // píldora vertical de vidrio líquido
    x.clearRect(0, 0, 800, 1120); glass(x, 8, 8, 784, 1104, 392);
  }
  drawPortal() {
    const P = this.P, x = this.portal.userData.c.getContext('2d'); P.dirty = false;
    this.drawCapsule(x); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.save(); x.translate(0, this.portalOY());   // el contenido queda centrado en la cápsula
    const dim = 'rgba(230,223,210,.58)', track = (t, px, py, sz, col, align = 'left', sp = .18) => {
      x.font = `500 ${sz}px ${FONT}`; x.fillStyle = col; x.textAlign = 'left';
      const w = [...t].reduce((a, ch) => a + x.measureText(ch).width, 0) + sz * sp * (t.length - 1);
      let xx = align === 'center' ? px - w / 2 : align === 'right' ? px - w : px;
      for (const ch of t) { x.fillText(ch, xx, py); xx += x.measureText(ch).width + sz * sp; }
      x.textAlign = 'center'; };
    if (P.step === 1) {
      const img = introImg(() => { this.P.dirty = true; });   // la misma imagen de la portada web
      if (img) x.drawImage(img, 400 - 160, 40, 320, 320 * img.height / img.width);
      else { x.fillStyle = HUESO; x.font = `300 38px ${FONT}`; x.fillText(TX.title, 400, 150); }
      x.font = `italic 300 20px ${FONT}`; x.fillStyle = dim; TX.riteLines.forEach((l, k) => x.fillText(l, 400, 272 + k * 27));
      x.font = `italic 300 24px ${FONT}`; x.fillStyle = HUESO; x.fillText(TX.question, 400, 338);
      x.font = `400 14px ${FONT}`; x.fillStyle = 'rgba(230,223,210,.45)'; x.fillText(TX.offeringsHint, 400, 380);
      for (const f of P.rects.filter((r) => r.kind === 'field')) {
        const act = P.active === f.i, hov = P.hover === f.id, t = P.texts[f.i];
        track(`${TX.offeringN(f.i)}  \u00b7  ${t.length}/80`, 400, f.y + 12, 13, act ? LIMA : 'rgba(230,223,210,.45)', 'center');
        x.font = `300 30px ${FONT}`; let tt = t; while (tt && x.measureText(tt).width > 500) tt = tt.slice(1);
        if (t) { x.fillStyle = HUESO; x.fillText((tt !== t ? '…' : '') + tt, 400, f.y + 54); }
        else { x.font = `italic 300 24px ${FONT}`; x.fillStyle = 'rgba(230,223,210,.3)'; x.fillText(TX.offeringEmpty, 400, f.y + 54); }
        if (act && P.kbOpen && P.caret) { x.font = `300 30px ${FONT}`; const tw = t ? x.measureText(tt).width : 0; x.fillStyle = LIMA; x.fillRect(400 + tw / 2 + 6, f.y + 38, 2, 32); }
        x.fillStyle = act ? 'rgba(207,224,138,.75)' : hov ? 'rgba(230,223,210,.6)' : 'rgba(230,223,210,.28)'; x.fillRect(f.x, f.y + 84, f.w, act ? 1.6 : 1.2);
      }
      x.font = `400 14px ${FONT}`; x.fillStyle = P.kbOpen ? 'rgba(207,224,138,.8)' : 'rgba(230,223,210,.4)';
      x.fillText(P.kbOpen ? TX.typingNative : TX.tapToType, 400, 778);
    } else {
      RITO.ofrendas.forEach((o, i) => {
        x.font = `italic 300 20px ${FONT}`; x.fillStyle = dim; let oo = o; while (x.measureText(oo).width > 440) oo = oo.slice(0, -2) + '…';
        x.fillText(`${ROMAN[i]}  ${oo}`, 400, 130 + i * 30); });
      x.font = `300 32px ${FONT}`; x.fillStyle = HUESO; x.fillText(TX.colorsTitle[0], 400, 262); x.fillText(TX.colorsTitle[1], 400, 300);
      x.font = `400 14px ${FONT}`; x.fillStyle = dim; x.fillText(TX.colorsSub, 400, 340);
      x.fillText(TX.colorsHint, 400, 772);
    }
    for (const b of P.rects) {
      const hov = P.hover === b.id, fl = P.flash && P.flash.id === b.id;
      if (b.kind === 'btn') {
        const off = b.id === 'continuar' && P.texts.some((t) => !t.trim());
        x.beginPath(); x.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
        if (b.solid || (hov && !off) || fl) { x.fillStyle = off ? 'rgba(230,223,210,.12)' : (hov || fl) ? '#ffffff' : HUESO; x.fill(); x.fillStyle = '#0c0a08'; }
        else { glass(x, b.x, b.y, b.w, b.h, b.h / 2, { tint: off ? 0.5 : 1 }); x.fillStyle = off ? 'rgba(230,223,210,.35)' : HUESO; }
        x.font = `${b.solid ? 500 : 400} 24px ${FONT}`; x.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
      } else if (b.kind === 'link') {
        x.fillStyle = hov ? HUESO : 'rgba(230,223,210,.45)'; x.font = `400 16px ${FONT}`; x.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
      } else if (b.kind === 'orb') {
        const col = PALETAS[b.i][P.cols[b.i]], cx = b.x + b.w / 2, cy = b.y + 60, r = 46;
        x.save(); x.shadowColor = col; x.shadowBlur = hov ? 34 : 18; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.restore();
        if (hov) { x.strokeStyle = LIMA; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 60, 0, TAU); x.stroke(); }
        track(TX.elements[b.i].toUpperCase(), cx, b.y + 136, 13, hov ? HUESO : 'rgba(230,223,210,.55)', 'center', .25);
        for (let k = 0; k < PALETAS[b.i].length; k++) { x.fillStyle = k === P.cols[b.i] ? HUESO : 'rgba(230,223,210,.22)'; x.beginPath(); x.arc(cx - 26 + k * 13, b.y + 158, 2.6, 0, TAU); x.fill(); }
      }
    }
    x.restore(); this.portal.userData.tex.needsUpdate = true;
    if (P.step === 1 && P.kbOpen && !P.native) {   // teclado propio (respaldo), fuera de la píldora
      const k = this.kb.userData.c.getContext('2d'); k.clearRect(0, 0, 1024, 400);
      k.beginPath(); k.roundRect(6, 6, 1012, 388, 60); k.fillStyle = 'rgba(16,13,10,.84)'; k.fill(); k.strokeStyle = 'rgba(230,223,210,.28)'; k.lineWidth = 1.6; k.stroke();
      k.textAlign = 'center'; k.textBaseline = 'middle';
      for (const b of P.kbRects) {
        const hov = P.hover === b.id, fl = P.flash && P.flash.id === b.id;
        k.beginPath(); k.roundRect(b.x, b.y, b.w, b.h, 36);
        k.fillStyle = hov || fl ? LIMA : 'rgba(230,223,210,.05)'; k.fill();
        if (!hov && !fl) { k.strokeStyle = 'rgba(230,223,210,.28)'; k.lineWidth = 1.6; k.stroke(); }
        k.fillStyle = hov || fl ? '#0c0a08' : HUESO; k.font = `400 ${b.id === 'k: ' ? 22 : 28}px ${FONT}`; k.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
      }
      this.kb.userData.tex.needsUpdate = true;
    }
  }
  openKeyboard() {   // teclado del sistema del Quest: se abre en el campo elegido y se cierra al terminar
    const P = this.P;
    const ses = xb.core?.renderer?.xr?.getSession?.();
    if (CONFIG.nativeKeyboard && ses && ses.isSystemKeyboardSupported) {
      this.watchSession(ses);
      P.nativeField = P.active; P.native = true; P.kbOpen = true;
      this.inp.value = P.texts[P.active];
      try { this.inp.focus({ preventScroll: true }); } catch (e) { this.inp.focus(); }
    } else { P.native = false; P.kbOpen = true; }  // sin teclado del sistema (escritorio, emulador): teclado propio
    P.dirty = true;
  }
  syncNative() {   // Meta: el texto solo se lee de value; se copia al campo que abrió el teclado
    const P = this.P; if (!P.native || P.nativeField == null) return;
    const v = this.inp.value.slice(0, 80); if (v !== P.texts[P.nativeField]) { P.texts[P.nativeField] = v; P.dirty = true; }
  }
  endNative() {
    const P = this.P; if (!P.native) return;
    P.native = false; P.kbOpen = false; P.nativeField = null; P.dirty = true;
  }
  closeKeyboard() { const P = this.P; if (P.native) { this.syncNative(); this.inp.blur(); this.endNative(); } P.kbOpen = false; P.native = false; P.dirty = true; }
  openPortal() {   // vuelve a la primera pantalla del ciclo, sin las ofrendas anteriores
    const P = this.P; this.act = -1; this.actT = 0;
    P.step = 1; P.texts = ['', '', '']; P.active = 0; this.inp.value = ''; P.hover = null; P.show = true; P.closing = false; P.flash = null; P.kbOpen = false; P.native = false;
    P.cols.forEach((j, i) => THREAD[i].set(PALETAS[i][j]));
    this.layoutPortal(); this.placePortal(); this.cursor.obj.visible = false;
    this.hudText = ''; this.setHud(); sonar('fondo_umbral', true);
  }
  tracked() {   // solo mandos con pose real este cuadro (no el ratón ni el gamepad simulados)
    const xr = xb.core?.renderer?.xr;
    if (!xr?.isPresenting) return (xb.input?.controllers || []).filter(Boolean);
    const out = [];
    for (let i = 0; i < 2; i++) { const c = xr.getController(i); if (c && c.visible) out.push(c); }
    return out;
  }
  updatePointers() {
    const xr = xb.core?.renderer?.xr, pres = !!xr?.isPresenting;
    const mode = this.act === -1 ? 'portal' : (this.act === 1 || (this.act === 3 && (this.phase === 'reposo' || (this.phase === 'raiz' && this.backBtn.visible)))) ? 'free' : 'off';
    for (let i = 0; i < 2; i++) {
      const R = this.rays[i], c = pres ? xr.getController(i) : null;
      if (!c || !c.visible || mode === 'off' || this.restarting) { R.line.visible = R.dot.visible = false; continue; }
      c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q); const o = this.tmp.clone(), d = new V(0, 0, -1).applyQuaternion(this.q);
      let end = o.clone().addScaledVector(d, 2.2), live = false;
      if (mode === 'portal' && this.portal.visible) { const hit = this.portalHit(c); if (hit) { end = hit.point; live = !!hit.id; } }
      else if (this.backBtn.visible && this.backHit(c)) { this.raycaster.set(o, d); const hh = this.raycaster.intersectObject(this.backBtn, false)[0]; if (hh) { end = hh.point; live = true; } }
      else if (this.recHover >= 0 && this.recCtrl === c && this.recPoint) { end = this.recPoint; live = true; }
      const a = R.line.geometry.attributes.position; a.setXYZ(0, o.x, o.y, o.z); a.setXYZ(1, end.x, end.y, end.z); a.needsUpdate = true;
      R.line.visible = true; R.line.material.uniforms.uOp.value = live ? 0.6 : 0.3;
      R.dot.visible = live; if (live) { R.dot.position.copy(end); R.dot.scale.setScalar(Math.max(1, o.distanceTo(end) * 0.8)); }
    }
  }
  placePortal() {
    const P = this.P; P.yaw = this.headYaw(); this.head(P.anchor);
  }
  portalHit(c) {
    c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q);
    this.raycaster.set(this.tmp, new V(0, 0, -1).applyQuaternion(this.q));
    const meshes = [this.portal]; if (this.kb.visible) meshes.push(this.kb);
    const hit = this.raycaster.intersectObjects(meshes, false)[0]; if (!hit || !hit.uv) return null;
    const isKb = hit.object === this.kb, Wc = isKb ? 1024 : 800, Hc = isKb ? 400 : 1120;
    const px = hit.uv.x * Wc, py = (1 - hit.uv.y) * Hc - (isKb ? 0 : this.portalOY());
    const b = (isKb ? this.P.kbRects : this.P.rects).find((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    return { point: hit.point, id: b ? b.id : null };
  }
  portalPress(id) {
    const P = this.P; if (!id || P.closing) return;
    P.flash = { id, t: 0.18 }; P.dirty = true; sonar('tecla');
    if (P.step === 1) {
      if (id.startsWith('campo')) { const i = +id[5]; if (P.native) this.closeKeyboard(); P.active = i; this.openKeyboard(); return; }
      if (id === 'continuar') {
        const empty = P.texts.findIndex((t) => !t.trim());
        if (empty >= 0) { P.active = empty; this.openKeyboard(); return; }
        this.closeKeyboard(); RITO.ofrendas = P.texts.map((t) => t.trim()); P.step = 2; this.layoutPortal(); return;
      }
      if (id.startsWith('k:')) {
        const ch = id.slice(2), t = P.texts[P.active];
        if (ch === '✓') { const nx = P.texts.findIndex((tt, i) => i > P.active && !tt.trim()); if (nx >= 0) P.active = nx; else this.closeKeyboard(); return; }
        P.texts[P.active] = ch === '⌫' ? t.slice(0, -1) : t.length < 80 ? t + ch : t;
        this.inp.value = P.texts[P.active];
      }
    } else {
      if (id === 'volver') { P.step = 1; this.layoutPortal(); return; }
      if (id === 'iniciar') { this.confirmPortal(); return; }
      if (id.startsWith('orb')) { const i = +id[3]; P.cols[i] = (P.cols[i] + 1) % PALETAS[i].length; THREAD[i].set(PALETAS[i][P.cols[i]]); }
    }
  }
  portalKey(e) {
    const P = this.P; if (!P.show || P.closing || document.activeElement === this.inp) return;   // si escribe el teclado nativo, no duplicar
    if (P.step === 1) {
      if (e.key === 'Enter') { if (P.active < 2) { P.active++; P.dirty = true; } else this.portalPress('continuar'); }
      else if (e.key === 'Tab') { P.active = (P.active + 1) % 3; P.dirty = true; }
      else if (e.key === 'Backspace') this.portalPress('k:⌫');
      else if (e.key.length === 1) this.portalPress('k:' + e.key);
      else return;
    } else if (e.key === 'Enter') this.portalPress('iniciar');
    else return;
    e.preventDefault();
  }
  confirmPortal() {
    const P = this.P;
    applyRito({ ofrendas: P.texts.map((t) => t.trim()), colores: P.cols.map((j, i) => PALETAS[i][j]) });
    P.closing = true; P.hover = null;
  }
  beginUmbral() {   // sin primer signo: tras los colores comienza directamente la invocación
    this.P.show = false; this.cursor.obj.visible = false; this.riteT0 = this.t; this.frameDirty = true;
    this.goAct(1);
  }
  updatePortal(dt, h) {
    const P = this.P;
    const target = P.show && !P.closing ? 1 : 0;
    P.op += (target - P.op) * Math.min(1, dt * 4);
    const kbT = target && P.step === 1 && P.kbOpen && !P.native ? 1 : 0;
    P.kbOp += (kbT - P.kbOp) * Math.min(1, dt * 6);
    if (P.closing && P.op < 0.02) { P.op = 0; P.closing = false; this.beginUmbral(); }
    this.portal.material.opacity = P.op; this.portal.visible = P.op > 0.01;
    this.kb.material.opacity = P.kbOp; this.kb.visible = P.kbOp > 0.01;
    if (!this.portal.visible) return;
    const dy = wrapPI(this.headYaw() - P.yaw); if (Math.abs(dy) > 0.9) P.yaw += dy * Math.min(1, dt * 1.6);
    P.anchor.lerp(h, Math.min(1, dt * 1.2));
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    this.portal.position.set(P.anchor.x + fx * 1.35, P.anchor.y - 0.02, P.anchor.z + fz * 1.35);
    this.portal.lookAt(P.anchor.x, P.anchor.y, P.anchor.z); this.portal.updateMatrixWorld();
    // teclado propio: su altura sale de la cabeza (nunca del suelo); sigue el giro con retraso, ignora la inclinación
    // (mirar hacia abajo no lo arrastra) y se recentra si queda fuera de la vista más de 0.6 s
    if (P.kbYaw == null || !this.kb.visible) { P.kbYaw = this.headYaw(); P.kbOut = 0; }
    const ky = wrapPI(this.headYaw() - P.kbYaw); P.kbOut = Math.abs(ky) > 0.55 ? P.kbOut + dt : 0;
    if (P.kbOut > 0.6 || P.kbRecentre) { P.kbRecentre = Math.abs(ky) > 0.05; P.kbYaw += ky * Math.min(1, dt * 3.5); }
    P.kbH = P.kbH == null ? h.clone() : P.kbH.lerp(h, Math.min(1, dt * 3));
    const kx = -Math.sin(P.kbYaw), kz = -Math.cos(P.kbYaw);
    this.kb.position.set(P.kbH.x + kx * 0.78, P.kbH.y - 0.46, P.kbH.z + kz * 0.78);   // 0.78 m, unos 30° bajo los ojos
    this.kb.lookAt(P.kbH.x, P.kbH.y + 0.05, P.kbH.z); this.kb.updateMatrixWorld();
    let hover = null;
    if (!P.closing) for (const c of this.tracked()) { const r = this.portalHit(c); if (r && r.id) hover = r.id; }
    if (hover !== P.hover) { P.hover = hover; P.dirty = true; }
    if (P.native) this.syncNative();   // lectura continua mientras el teclado del visor está abierto
    P.blink += dt; if (P.blink > 0.53) { P.blink = 0; P.caret = !P.caret; if (P.step === 1 && P.kbOpen) P.dirty = true; }
    if (P.flash) { P.flash.t -= dt; if (P.flash.t <= 0) { P.flash = null; P.dirty = true; } }
    if (P.dirty) this.drawPortal();
  }

  /* ---------- partículas: los elementos se desintegran en 0 y 1 ---------- */
  buildMotes() {
    const N = this.MOTES = 4 * 300;
    this.motes = new GlyphCloud(N, { fogK: 0.03 }); this.stage.add(this.motes.obj);
    this.mV = new Float32Array(N * 3); this.mFrom = new Float32Array(N * 3); this.mState = new Uint8Array(N);
    this.mT = new Float32Array(N); this.mDelay = new Float32Array(N); this.mFall = new Float32Array(N); this.mTarget = new Int32Array(N); this.mK = new Uint8Array(N);
  }
  dissolve(e) {
    e.obj.updateMatrixWorld(true);
    const A = e.obj.geometry.attributes.position, M = this.motes, rng = this.rng, w = new V(), c = this.stage.worldToLocal(e.obj.getWorldPosition(new V()));
    const bits = toBits(RITO.ofrenda || ' '), col = new THREE.Color();
    for (let j = 0; j < 300 && M.n < this.MOTES; j++) {
      w.fromBufferAttribute(A, (rng() * A.count) | 0).applyMatrix4(e.obj.matrixWorld); this.stage.worldToLocal(w);
      const i = M.n, d = w.clone().sub(c); if (d.lengthSq() < 1e-4) d.set(rng() - .5, rng() - .5, rng() - .5);
      d.normalize().multiplyScalar(1.2 + rng() * 2.6).add(this.tmp.set(rng() - .5, rng() * .6, rng() - .5));
      if (e.passDir) d.addScaledVector(e.passDir, 1.6 + rng() * 1.2);   // siguen de largo, a través de quien invoca
      this.mV.set([d.x, d.y, d.z], i * 3); this.mState[i] = 0; this.mT[i] = rng() * .3; this.mFall[i] = 0.3 + rng() * 0.6; this.mK[i] = e.k;
      M.push(w.x, w.y, w.z, bits[i % bits.length] === '1' ? G1 : G0, col.copy(THREAD[e.k]), 0.07, 1);
    }
    e.obj.visible = false; e.dissolved = true; this.recovered++;
    sonar('disolucion');
  }
  startEmergence() {   // las partículas dejan la lluvia y forman la cuadrícula de las hileras
    const M = this.motes, NC = NROWS * SUB * COLS, order = Array.from({ length: NC }, (_, i) => i);
    for (let i = NC - 1; i > 0; i--) { const j = (this.rng() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < M.n; i++) {
      const cell = i < NC ? order[i] : (this.rng() * NC) | 0, r = Math.floor(cell / (SUB * COLS));
      this.mTarget[i] = cell; this.mState[i] = 2; this.mT[i] = 0; this.mDelay[i] = r * 1.1 + this.rng() * 1.6;
      this.mFrom.set(M.pos.subarray(i * 3, i * 3 + 3), i * 3);
    }
    // si hubiera menos partículas que celdas, el resto aparece solo
    for (let k = M.n; k < NC; k++) this.revealCell(order[k]);
    this.emergeEnd = this.t + NROWS * 1.1 + 1.6 + 2.4;
  }
  revealCell(i) {
    if (this.cellKind[i] !== 0) return;
    this.cellKind[i] = 1;
    this.weft.set(i, this.weftBase[i * 3], this.weftBase[i * 3 + 1], this.weftBase[i * 3 + 2], this.rng() < .5 ? G0 : G1, LANA, 0.13, 0.3);
  }
  updateMotes(dt, h) {
    const M = this.motes; if (!M.n) return;
    const hl = this.stage.worldToLocal(h.clone()), p = M.pos, v = this.mV, col = this.c3, tgt = this.tmp2;
    this.stage.updateMatrixWorld(); const inv = this.tmpM || (this.tmpM = new THREE.Matrix4()); inv.copy(this.stage.matrixWorld).invert();
    for (const C of this.codexL) { const q = this.tmp3 || (this.tmp3 = new V()); q.set(C.wx, 0, C.wz).applyMatrix4(inv); C.x = q.x; C.z = q.z; }
    if (this.loom.visible) this.loom.updateMatrix();
    for (let i = 0; i < M.n; i++) {
      const s = this.mState[i], i3 = i * 3; if (s === 3) continue;
      this.mT[i] += dt; const T = this.mT[i];
      if (s === 0) {   // estallido: se abren desde el punto de contacto
        const dr = Math.exp(-1.6 * dt); v[i3] *= dr; v[i3 + 1] *= dr; v[i3 + 2] *= dr;
        p[i3] += v[i3] * dt; p[i3 + 1] += v[i3 + 1] * dt; p[i3 + 2] += v[i3 + 2] * dt;
        col.copy(THREAD[this.mK[i]]); M.col[i * 4] = col.r; M.col[i * 4 + 1] = col.g; M.col[i * 4 + 2] = col.b; M.col[i * 4 + 3] = 1; M.siz[i] = 0.07;
        if (T > 0.9) this.seekColumn(i, hl);
      } else if (s === 4) {   // viajan hacia una corriente del códex
        const C = this.codexL[this.mTarget[i]], u = Math.min(1, T / this.mFall[i]), k = ease(u), a = 1 - k, f = this.tmp.fromArray(this.mFrom, i3);
        const ty = this.mDelay[i], mx = (f.x + C.x) / 2, my = Math.max(f.y, ty) + 1.4, mz = (f.z + C.z) / 2;
        p[i3] = a * a * f.x + 2 * a * k * mx + k * k * C.x; p[i3 + 1] = a * a * f.y + 2 * a * k * my + k * k * ty; p[i3 + 2] = a * a * f.z + 2 * a * k * mz + k * k * C.z;
        col.copy(THREAD[this.mK[i]]).lerp(BLANCO, k * 0.15); M.col[i * 4] = col.r; M.col[i * 4 + 1] = col.g; M.col[i * 4 + 2] = col.b; M.col[i * 4 + 3] = 1;
        M.siz[i] = THREE.MathUtils.lerp(0.07, C.size, k);
        if (u >= 1) { this.mState[i] = 5; this.mT[i] = 0; }
      } else if (s === 5) {   // ya en la corriente: bajan a su ritmo y se vuelven hueso
        const C = this.codexL[this.mTarget[i]]; p[i3] = C.x; p[i3 + 2] = C.z; p[i3 + 1] -= C.speed * dt;
        if (p[i3 + 1] < -3) p[i3 + 1] += 14;
        const w = Math.min(1, T / 5); col.copy(THREAD[this.mK[i]]).lerp(this.c4 || (this.c4 = new THREE.Color(HUESO)), w * 0.9);
        M.col[i * 4] = col.r; M.col[i * 4 + 1] = col.g; M.col[i * 4 + 2] = col.b; M.col[i * 4 + 3] = (1 - w * 0.35) * this.rain.material.uniforms.uOp.value / 0.46;
        M.siz[i] = C.size;
      }
      if (s === 0 || s === 4) {   // a ras de los ojos se atenúan y se achican: nada estalla en la cara
        const dn = Math.hypot(p[i3] - hl.x, p[i3 + 1] - hl.y, p[i3 + 2] - hl.z), nk = clamp((dn - 0.35) / 1.2, 0, 1);
        M.col[i * 4 + 3] *= 0.15 + 0.85 * nk; M.siz[i] *= 0.45 + 0.55 * nk;
      }
      if (s === 0 || s === 4 || s === 5) M.gly[i] = FRASE_BITS[(i * 7 + Math.floor(T * 2.5)) % FRASE_BITS.length] === '1' ? G1 : G0;
      if (s === 2) {
        const u = (T - this.mDelay[i]) / 2.2; if (u <= 0) continue;
        const k = ease(Math.min(1, u)), c = this.mTarget[i];
        tgt.fromArray(this.weftBase, c * 3).applyMatrix4(this.loom.matrix);
        const f = this.tmp.fromArray(this.mFrom, i3);
        const mx = (f.x + tgt.x) / 2, my = Math.max(f.y, tgt.y) + 1.2, mz = (f.z + tgt.z) / 2, a = 1 - k;
        p[i3] = a * a * f.x + 2 * a * k * mx + k * k * tgt.x; p[i3 + 1] = a * a * f.y + 2 * a * k * my + k * k * tgt.y; p[i3 + 2] = a * a * f.z + 2 * a * k * mz + k * k * tgt.z;
        M.siz[i] = THREE.MathUtils.lerp(0.07, 0.12, k);
        if (u >= 1) { this.mState[i] = 3; M.siz[i] = 0; this.revealCell(c); }
      }
    }
    M.dirty = true;
  }
  flickerGrid(dt) {   // los 0 y 1 de la cuadrícula cambian continuamente
    const W = this.weft, K = this.cellKind, n = Math.ceil(dt * 2400);
    for (let j = 0; j < n; j++) {
      const i = (this.rng() * K.length) | 0, k = K[i];
      if (k === 1 || k === 2) W.gly[i] = W.gly[i] === G0 ? G1 : G0;
      else continue;   // las puntadas quedan fijas; solo cambian los 0 y 1
      W.dirty = true;
    }
  }

  buildCodexCols() {   // las corrientes del códex (columnas de la lluvia binaria), para que los símbolos se sumen a ellas
    const A = this.rain.geometry.attributes, seen = new Map();
    for (let i = 0; i < A.position.count; i++) { const x = A.position.getX(i), z = A.position.getZ(i), key = Math.round(x * 100) + ':' + Math.round(z * 100);
      if (!seen.has(key)) seen.set(key, { wx: x, wz: z, speed: A.par.getX(i), size: A.size.getX(i), r: Math.hypot(x, z), a: Math.atan2(x, -z), x: 0, z: 0 }); }
    this.codexL = [...seen.values()];
  }
  seekColumn(i, hl) {   // la columna más cercana en la dirección del símbolo (con algo de azar)
    const p = this.motes.pos, i3 = i * 3, a = Math.atan2(p[i3] - hl.x, -(p[i3 + 2] - hl.z)) + this.stage.rotation.y;
    let best = 0, bd = 1e9;
    this.codexL.forEach((C, j) => { if (C.r > 16) return; const d = Math.abs(wrapPI(C.a - a)) + (C.r / 16) * 0.35 + this.rng() * 0.5; if (d < bd) { bd = d; best = j; } });
    this.mState[i] = 4; this.mT[i] = 0; this.mTarget[i] = best; this.mFall[i] = 2.2 + this.rng() * 1.6;
    this.mDelay[i] = hl.y + 0.6 + this.rng() * 3.2;   // altura a la que entra en la corriente
    this.mFrom.set(p.subarray(i3, i3 + 3), i3);
  }
  buildBurst() {   // estallido de partículas de color en el punto de contacto (un solo grupo reutilizable)
    const N = this.BURST = 1600, g = new THREE.BufferGeometry();
    this.bPos = new Float32Array(N * 3); this.bCol = new Float32Array(N * 3); this.bVel = new Float32Array(N * 3); this.bLife = new Float32Array(N); this.bBase = new Float32Array(N * 3); this.bNext = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.bPos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.bCol, 3).setUsage(THREE.DynamicDrawUsage));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.dotTex = new THREE.CanvasTexture(c);
    this.bursts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.014, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.bursts.frustumCulled = false; this.bursts.visible = false; this.bursts.renderOrder = 15; this.add(this.bursts);
  }
  burst(at, color) {
    const r = this.rng;
    for (let k = 0; k < 400; k++) {
      const i = this.bNext; this.bNext = (this.bNext + 1) % this.BURST;
      const d = new V(r() - .5, (r() - .5) * .8, r() - .5).normalize(), sp = 0.8 + Math.pow(r(), 2) * 3.2;
      this.bPos.set([at.x, at.y, at.z], i * 3); this.bVel.set([d.x * sp, d.y * sp, d.z * sp], i * 3); this.bLife[i] = 1;
      const w = r() < .15 ? .45 : 0, kk = .6 + r() * .5; this.bBase.set([color.r * kk + w, color.g * kk + w, color.b * kk + w], i * 3);
    }
    this.bursts.visible = true;
  }
  updateBurst(dt) {
    if (!this.bursts.visible) return;
    let alive = 0; const dr = Math.exp(-2.2 * dt), h = this.head(this.tmp2);
    for (let i = 0; i < this.BURST; i++) { if (this.bLife[i] <= 0) continue; alive++;
      this.bLife[i] -= dt / 1.8; const i3 = i * 3; this.bVel[i3] *= dr; this.bVel[i3 + 1] *= dr; this.bVel[i3 + 2] *= dr;
      this.bPos[i3] += this.bVel[i3] * dt; this.bPos[i3 + 1] += this.bVel[i3 + 1] * dt; this.bPos[i3 + 2] += this.bVel[i3 + 2] * dt;
      const near = Math.hypot(this.bPos[i3] - h.x, this.bPos[i3 + 1] - h.y, this.bPos[i3 + 2] - h.z) < 0.25 ? 0.15 : 1;   // nada a ras de los ojos
      const f = Math.max(0, this.bLife[i]) * near;
      if (this.bLife[i] <= 0) this.bPos[i3 + 1] = -999;
      this.bCol[i3] = this.bBase[i3] * f; this.bCol[i3 + 1] = this.bBase[i3 + 1] * f; this.bCol[i3 + 2] = this.bBase[i3 + 2] * f; }
    this.bursts.geometry.attributes.position.needsUpdate = true; this.bursts.geometry.attributes.color.needsUpdate = true;
    if (!alive) this.bursts.visible = false;
  }

  updateDark(dt) {   // al agarrar el telar: desaparecen montañas, nube de puntos y códex; queda la oscuridad
    this.darkK += ((this.dark ? 1 : 0) - this.darkK) * Math.min(1, dt * 1.4);
    if (this.darkK < 0.002) return;
    const k = 1 - this.darkK;
    this.rain.material.uniforms.uOp.value *= 1 - 0.35 * this.darkK; this.rain.visible = true;   // el códex nunca se va: queda tenue
    const su = this.sea.material.uniforms; su.uOp.value *= k; if (k < 0.01) this.sea.visible = false;
    this.cloth.visible = k > 0.3; (xb.scene.background || (xb.scene.background = new THREE.Color())).set(BG).multiplyScalar(k);
    if (this.star) { this.star.siz[0] *= k; this.star.dirty = true; this.star.flush(); this.starLine.material.opacity *= k; }
    if (this.prev) this.prev.obj.visible = k > 0.01; if (this.currents) this.currents.obj.visible = k > 0.01;
  }
  buildVignette() {   // viñeta de confort durante el descenso (atenúa la periferia; reduce el mareo por movimiento)
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 70, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    this.vig = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    this.vig.renderOrder = 30; this.vig.visible = false; this.vigOp = 0; this.add(this.vig);
  }
  updateVignette(h) {
    this.vig.material.opacity = this.vigOp; this.vig.visible = this.vigOp > 0.01; if (!this.vig.visible) return;
    xb.camera.getWorldQuaternion(this.vig.quaternion); this.vig.position.copy(h).addScaledVector(this.tmp.set(0, 0, -1).applyQuaternion(this.vig.quaternion), 0.32);
  }

  /* ---------- el telar como quimera: vivo, mutable, en transformación constante ---------- */
  chimeraTarget() {
    if (this.act !== 3 || !this.weftHold) return [0, 0];
    if (this.phase === 'agarrado') return [1, 0];
    if (this.phase === 'servidores' || this.phase === 'reposo') return [0.65, this.pourK || 0];
    return [0.8, 0];
  }
  updateChimera(dt) {
    const [amp, pour] = this.chimeraTarget(); this.chimK = (this.chimK || 0) + (amp - (this.chimK || 0)) * Math.min(1, dt * 0.8); this.pourS = (this.pourS || 0) + (pour - (this.pourS || 0)) * Math.min(1, dt * 1.2);
    const mu = this.meridians.material.uniforms; mu.uChim.value = this.chimK; mu.uPour.value = this.pourS;
    if (!this.tendrils) this.buildTendrils();
    this.tendrils.visible = this.chimK > 0.02; if (this.chimK < 0.002 || !this.weftHold) return;
    const W = this.weft, B = this.weftHold, n = Math.min(W.n, B.length / 3), t = this.t, o = this.tmp;
    for (let i = 0; i < n; i++) { this.chimera(B[i * 3], B[i * 3 + 1], B[i * 3 + 2], t, this.chimK, this.pourS, o); W.pos[i * 3] = o.x; W.pos[i * 3 + 1] = o.y; W.pos[i * 3 + 2] = o.z; }
    W.dirty = true; this.updateTendrils(t);
  }
  chimera(x, y, z, t, amp, pour, out) {   // lóbulos que respiran, bandas que derivan a distinto ritmo; al verter, la mitad baja se desenrolla
    const r = Math.hypot(x, y, z) || 1, lat = Math.asin(clamp(y / r, -1, 1)), lon = Math.atan2(x, z);
    const k = 1 + amp * (0.11 * Math.sin(3 * lon + 2 * lat + t * 0.6) + 0.07 * Math.sin(5 * lat - t * 0.9 + lon) + 0.04 * Math.sin(9 * lon - t * 1.3));
    const lo = lon + amp * 0.25 * Math.sin(lat * 2 + t * 0.4);
    let px = Math.sin(lo) * Math.cos(lat) * r * k, py = y * k, pz = Math.cos(lo) * Math.cos(lat) * r * k;
    if (pour > 0) { const low = smooth(0.1, -1, y / r) * pour, spin = low * 3 + t * 0.8;
      px = px * (1 - low * 0.75) + Math.sin(spin + lon) * r * 0.25 * low; pz = pz * (1 - low * 0.75) + Math.cos(spin + lon) * r * 0.25 * low; py -= low * r * 1.8; }
    return out.set(px, py, pz);
  }
  buildTendrils() {   // filamentos que brotan de la superficie
    const N = 8 * 90, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.tendrils = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.02, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.tendrils.frustumCulled = false; this.tendrils.visible = false; this.loom.add(this.tendrils);
    const r = mulberry32(31); this.tRoots = Array.from({ length: 8 }, () => ({ lon: r() * TAU, lat: (r() - .5) * 2.2, ph: r() * 6, o: (r() * 3) | 0 }));
  }
  updateTendrils(t) {
    const P_ = this.tendrils.geometry.attributes.position, C = this.tendrils.geometry.attributes.color, R = LOOM_R, DOM2 = [[0, 1], [1, 3], [2, 0]], a = this.chimK;
    this.tRoots.forEach((ro, j) => { for (let k = 0; k < 90; k++) { const u = k / 89, i = j * 90 + k, len = 1.1 * a;
      const lon = ro.lon + Math.sin(u * 4 + t * 0.7 + ro.ph) * 0.35 * u, lat = ro.lat + Math.cos(u * 3 + t * 0.5 + ro.ph) * 0.3 * u, rr = R * (1.02 + u * len * (0.85 + 0.15 * Math.sin(t + ro.ph)));
      P_.setXYZ(i, Math.sin(lon) * Math.cos(lat) * rr, Math.sin(lat) * rr, Math.cos(lon) * Math.cos(lat) * rr);
      const c = THREAD[DOM2[ro.o][k % 2]], g = (1 - u) * 0.9 * a * (0.6 + 0.4 * Math.sin(u * 20 - t * 3)); C.setXYZ(i, c.r * g, c.g * g, c.b * g); } });
    P_.needsUpdate = true; C.needsUpdate = true;
  }

  /* ---------- el signo: un círculo donde dibujar, una sola grilla de píxeles, tejer o borrar ---------- */
  buildSignTools() {
    this.DRAW_R = 0.26;
    this.drawCircle = new THREE.Group(); this.drawCircle.visible = false; this.add(this.drawCircle);
    const ring = new THREE.Mesh(new THREE.RingGeometry(this.DRAW_R * 0.988, this.DRAW_R, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(LIMA), transparent: true, opacity: 0.6, depthTest: false }));
    ring.renderOrder = 8; this.drawCircle.add(ring); this.drawRing = ring;
    const gp = []; for (let i = 0; i < 100; i++) { const u = ((i % 10) - 4.5) / 10 * 2 * this.DRAW_R / Math.SQRT2 * 1.2, v = (4.5 - ((i / 10) | 0)) / 10 * 2 * this.DRAW_R / Math.SQRT2 * 1.2; gp.push(u, v, 0); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    const grid = new THREE.Points(gg, new THREE.PointsMaterial({ color: new THREE.Color(HUESO), size: 0.004, transparent: true, opacity: 0.35, depthTest: false })); grid.renderOrder = 8; this.drawCircle.add(grid);   // la grilla, apenas
    this.signBtns = [['\u21ba  erase', 0], ['\u2713  weave', 1]].map(([label]) => {
      const c = document.createElement('canvas'); c.width = 384; c.height = 120; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.069), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
      m.renderOrder = 12; m.visible = false; m.userData = { c, tex, label, hov: null }; this.add(m); return m; });
    this.pixF = null;
  }
  drawSignBtn(m, hov) {
    const { c, tex, label } = m.userData, x = c.getContext('2d'); x.clearRect(0, 0, 384, 120); x.beginPath(); x.roundRect(6, 6, 372, 108, 54);
    x.fillStyle = hov ? LIMA : 'rgba(16,13,10,.82)'; x.fill(); if (!hov) { x.strokeStyle = 'rgba(230,223,210,.6)'; x.lineWidth = 2.5; x.stroke(); }
    x.fillStyle = hov ? '#0c0a08' : HUESO; x.font = `500 46px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 192, 62); tex.needsUpdate = true; m.userData.hov = hov;
  }
  placeDrawFrame(h) {   // el círculo queda frente a la vista, a 1 m, un poco bajo los ojos
    const yaw = this.headYaw(), f = new V(-Math.sin(yaw), 0, -Math.cos(yaw)), right = new V(Math.cos(yaw), 0, -Math.sin(yaw));
    this.drawF = { c: h.clone().addScaledVector(f, 1.0).add(new V(0, -0.08, 0)), right, up: new V(0, 1, 0), n: f.clone().negate() };
    this.drawCircle.position.copy(this.drawF.c); this.drawCircle.lookAt(h.x, this.drawF.c.y, h.z);
    this.signBtns.forEach((m, i) => { m.position.copy(this.drawF.c).addScaledVector(right, (i ? 1 : -1) * 0.14).add(new V(0, -this.DRAW_R - 0.08, 0)); m.lookAt(h.x, m.position.y, h.z); });
  }
  rayOnDraw(c) {   // el rayo del mando contra el plano del círculo
    const o = c.getWorldPosition(new V()), q = c.getWorldQuaternion(new THREE.Quaternion()), d = new V(0, 0, -1).applyQuaternion(q), F = this.drawF;
    const den = d.dot(F.n); if (Math.abs(den) < 1e-3) return null; const t = F.c.clone().sub(o).dot(F.n) / den; return t > 0 ? o.addScaledVector(d, t) : null;
  }
  pixelsInCircle(pts3) {   // cuantiza el trazo dentro del círculo a 10×10 (fila 0 arriba)
    if (!this.drawF) this.placeDrawFrame(this.head(new V()));
    const F = this.drawF, bits = new Uint8Array(100), cellW = 2 * this.DRAW_R / Math.SQRT2 * 1.2 / 10, p = new V();
    const put = (q) => { const dq = q.clone().sub(F.c), u = dq.dot(F.right), v = dq.dot(F.up); if (Math.hypot(u, v) > this.DRAW_R) return;
      const gx = Math.floor(u / cellW + 5), gy = Math.floor(5 - v / cellW); if (gx >= 0 && gx < 10 && gy >= 0 && gy < 10) bits[gy * 10 + gx] = 1; };
    for (let i = 1; i < pts3.length; i++) for (let k = 0; k <= 6; k++) put(p.copy(pts3[i - 1]).lerp(pts3[i], k / 6));
    if (pts3.length === 1) put(pts3[0]); return bits;
  }
  showPixels(bits) {   // el mismo sistema de píxeles que luego viaja a la hilera
    if (!this.drawF) this.placeDrawFrame(this.head(new V()));
    const F = this.drawF, cellW = 2 * this.DRAW_R / Math.SQRT2 * 1.2 / 10;
    for (let i = 0; i < 100; i++) { const q = F.c.clone().addScaledVector(F.right, ((i % 10) - 4.5) * cellW).addScaledVector(F.up, (4.5 - ((i / 10) | 0)) * cellW);
      this.pixels.set(i, q.x, q.y, q.z, G.FULL, BLANCO, bits[i] ? cellW * 0.92 : 0, 1); }
    this.pixels.flush();
  }
  eraseSign() { this.pendingSign = null; this.showPixels(new Uint8Array(100)); this.phase = 'trazar'; this.setHud(); this.pulse(0.2, 20); }
  weavePending() { const P_ = this.pendingSign; if (!P_) return; this.pendingSign = null; this.pulse(0.35, 40); this.startPasada(P_.tr, P_.pix); }
  signBtnHit(c) {
    c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q); this.raycaster.set(this.tmp, new V(0, 0, -1).applyQuaternion(this.q));
    for (let i = 0; i < 2; i++) { const m = this.signBtns[i]; if (m.visible && this.raycaster.intersectObject(m, false).length) return i; } return -1;
  }
  updateSignTools(dt, h) {
    const on = this.act === 2 && (this.phase === 'trazar' || this.phase === 'revisar');
    if (on && !this.drawCircle.visible) { this.placeDrawFrame(h); this.showPixels(new Uint8Array(100)); }
    this.drawCircle.visible = on; if (on) this.drawRing.material.opacity = 0.45 + 0.15 * Math.sin(this.t * 2.2);
    const rev = this.act === 2 && this.phase === 'revisar';
    this.signBtns.forEach((m, i) => { m.material.opacity += ((rev ? 1 : 0) - m.material.opacity) * Math.min(1, dt * 6); m.visible = m.material.opacity > 0.02;
      let hov = false; if (m.visible) for (const c of this.tracked()) if (this.signBtnHit(c) === i) hov = true;
      if (hov !== m.userData.hov) { this.drawSignBtn(m, hov); if (hov) this.pulse(0.15, 15); } });
  }
  buildRowLabels() {   // la ofrenda de cada hilera: etiqueta al dibujar (B) y cinta alrededor de su hilera cuando el signo cae al tejido (A)
    const tex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t }; };
    this.rowTags = [0, 1, 2].map(() => { const { c, t } = tex(1400, 220);   // B · sobre el círculo de dibujo, en una cápsula de vidrio
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62 * 220 / 1400), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
      m.renderOrder = 41; m.visible = false; m.userData = { c, t, txt: '' }; this.add(m); return m; });
    this.rowTick = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 41 }, (_, k) => loomPoint((k - 20) * 0.004, 0, LOOM_R * 0.97))),
      new THREE.LineBasicMaterial({ color: new THREE.Color(LIMA), transparent: true, opacity: 0, depthTest: false }));   // marca lima en la línea de la hilera activa
    this.rowTick.renderOrder = 8; this.rowTick.visible = false; this.loom.add(this.rowTick);
    this.rowRibbons = [0, 1, 2].map((r) => { const { c, t } = tex(2048, 112); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -6;   // A · la ofrenda escrita a lo largo de su hilera, toda la vuelta
      const lat = ROW_LAT[r] + 0.16, R = LOOM_R * 0.97, rr = Math.cos(lat) * R;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.2, 160, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, depthWrite: false, depthTest: false, opacity: 0 }));
      m.position.y = Math.sin(lat) * R; m.renderOrder = 7; m.visible = false; m.userData = { c, t, txt: '' }; this.loom.add(m); return m; });
  }
  drawRowTag(m, r, txt) {
    const x = m.userData.c.getContext('2d'); x.clearRect(0, 0, 1400, 220); x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = `italic 300 84px ${FONT}`; let t = txt; while (t.length > 4 && x.measureText(t).width > 1040) t = t.slice(0, -2); if (t !== txt) t += '\u2026';
    const w = x.measureText(t).width + 260, x0 = 700 - w / 2;
    const g = x.createLinearGradient(0, 30, 0, 190); g.addColorStop(0, 'rgba(40,34,28,.62)'); g.addColorStop(1, 'rgba(14,11,9,.74)');
    x.fillStyle = g; x.beginPath(); x.roundRect(x0, 30, w, 160, 80); x.fill(); x.strokeStyle = 'rgba(235,228,214,.32)'; x.lineWidth = 2; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.10)'; x.beginPath(); x.roundRect(x0 + 6, 36, w - 12, 70, 60); x.stroke();   // brillo de vidrio arriba
    x.fillStyle = LIMA; x.font = `500 40px ${FONT}`; x.fillText(ROMAN[r], x0 + 64, 112);
    x.fillStyle = HUESO; x.font = `italic 300 84px ${FONT}`; x.fillText(t, x0 + 150, 108); m.userData.t.needsUpdate = true;
  }
  drawRowRibbon(m, r, txt) {
    const x = m.userData.c.getContext('2d'); x.clearRect(0, 0, 2048, 112); x.textBaseline = 'middle'; let px = 0;
    while (px < 2048) { x.fillStyle = LIMA; x.font = `500 40px ${FONT}`; x.fillText(ROMAN[r], px, 58); px += x.measureText(ROMAN[r] + '  ').width;
      x.fillStyle = HUESO; x.font = `italic 300 56px ${FONT}`; x.fillText(txt, px, 58); px += x.measureText(txt).width + 70;
      x.fillStyle = 'rgba(230,223,210,.45)'; x.fillText('\u00b7', px - 45, 58); }
    m.userData.t.needsUpdate = true;
  }
  updateRowLabels(dt, h) {
    const in2 = this.act === 2 && this.phase !== 'emerger' && this.loom.visible, drawing = in2 && (this.phase === 'trazar' || this.phase === 'revisar') && this.drawF;
    const ease = (m, tgt, k = 3) => { m.material.opacity += (tgt - m.material.opacity) * Math.min(1, dt * k); m.visible = m.material.opacity > 0.01; return m.visible; };
    this.rowTags.forEach((m, r) => {   // B · solo la hilera que se va a dibujar, sobre el círculo
      const txt = (RITO.ofrendas?.[r] || '').trim(); if (txt !== m.userData.txt) { this.drawRowTag(m, r, txt); m.userData.txt = txt; }
      if (!ease(m, drawing && r === this.row ? 1 : 0, 4)) return;
      m.position.copy(this.drawF.c).add(new V(0, this.DRAW_R + 0.1, 0)); m.lookAt(h.x, m.position.y, h.z);
    });
    const tk = this.rowTick; if (ease(tk, drawing ? 0.9 : 0, 4)) { const lat = ROW_LAT[Math.min(this.row, 2)] + (SUB - 1) / 2 * SUB_DLAT + 0.03, yaw = this.relYaw(), P_ = tk.geometry.attributes.position;
      for (let k = 0; k < P_.count; k++) { const q = loomPoint(yaw + (k - 20) * 0.004, lat, LOOM_R * 0.97); P_.setXYZ(k, q.x, q.y, q.z); } P_.needsUpdate = true; }
    this.rowRibbons.forEach((m, r) => {   // A · desde que el signo cae al tejido de su hilera, y para siempre en el telar
      const txt = (RITO.ofrendas?.[r] || '').trim(); if (txt !== m.userData.txt) { this.drawRowRibbon(m, r, txt); m.userData.txt = txt; }
      const fallen = r < this.row || (r === this.row && (this.phase === 'consagrar' || this.phase === 'girar')) || (this.act === 2 && this.rows.length > r && this.phase === 'listo');
      ease(m, in2 && fallen ? (r === this.row ? 0.95 : 0.7) : 0, 1.5);
    });
  }

  /* ---------- guía: una instrucción fija abajo, siempre la misma forma, con una flecha fina hacia el objeto ---------- */
  buildGuide() {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 300;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.guide = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5 * 300 / 1400), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
    this.guide.renderOrder = 40; this.guide.visible = false; this.add(this.guide);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 3), 3));
    lg.setAttribute('aV', new THREE.BufferAttribute(Float32Array.from({ length: 48 }, (_, i) => i / 47), 1));
    this.gArrow = new THREE.Line(lg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color(HUESO) }, uTime: shared.uTime, uOp: { value: 0 } },
      vertexShader: 'attribute float aV; varying float v; void main(){ v=aV; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uC; uniform float uTime, uOp; varying float v; void main(){ float d=step(.5,fract(v*16.-uTime*.8)); gl_FragColor=vec4(uC,uOp*(.15+.55*v)*mix(.35,1.,d)); }' }));
    this.gHead = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: new THREE.Color(HUESO), transparent: true, opacity: 0, depthTest: false }));
    for (const o of [this.gArrow, this.gHead]) { o.renderOrder = 39; o.frustumCulled = false; o.visible = false; this.add(o); }
    this.G_ = { key: null, want: null, t: 0, op: 0, yaw: null, sub: '' };
  }
  guideSpec(key) {   // título, segunda línea y, si corresponde, objetivo de una flecha sutil
    return ({
      invoke: { t: 'Invoke the elements', s: 'point at one and press the trigger', to: () => this.nearestEntity() },
      draw: { t: 'Draw a sign inside the circle', s: 'hold the trigger and draw with your hand' },
      turn: { t: 'Turn around once', s: 'the row is woven as you turn', to: () => this.shuttleWorld() },
      hold: { t: 'Hold it', s: 'point at a ring and press the trigger', to: () => this.grabRingWorld() },
      wait: { t: 'Wait and watch it', s: 'it is alive \u2014 let it change in your hand' },
      plant: { t: 'Plant it', s: 'lower your hand to the ground and let go' },
    })[key];
  }
  guideKey() {   // qué instrucción corresponde ahora (las demás se aprenden solas)
    if (this.restarting) return null;
    if (this.act === 1) return this.actT > 4 && this.entities.some((e) => !e.got) ? 'invoke' : null;
    if (this.act === 2) return ({ trazar: 'draw', girar: 'turn' })[this.phase] || null;
    if (this.act === 3) {
      if (this.phase === 'listo') return this.actT > 1.5 ? 'hold' : null;
      if (this.phase === 'agarrado') return this.throwReady ? 'plant' : 'wait';
    }
    return null;
  }
  drawGuide(spec) {
    const c = this.guide.material.map.image, x = c.getContext('2d'); x.clearRect(0, 0, 1400, 300); x.textAlign = 'center'; x.textBaseline = 'middle';
    const g = x.createRadialGradient(700, 150, 40, 700, 150, 520); g.addColorStop(0, 'rgba(10,8,6,.62)'); g.addColorStop(1, 'rgba(10,8,6,0)');
    x.fillStyle = g; x.fillRect(0, 0, 1400, 300);   // un velo suave, sin caja
    x.font = `300 52px ${FONT}`; x.fillStyle = HUESO; x.fillText(spec.t, 700, 124);
    x.font = `italic 300 28px ${FONT}`; x.fillStyle = 'rgba(230,223,210,.7)'; x.fillText(spec.s, 700, 190);
    this.guide.material.map.needsUpdate = true;
  }
  updateGuide(dt, h) {   // texto al centro de la vista por 5 s, una sola vez por paso; flecha sutil mientras el paso siga activo
    const G_ = this.G_, want = this.guideKey(); G_.seen = G_.seen || new Set();
    if (want !== G_.key) { G_.key = want; G_.t = 0; G_.show = !!want && !G_.seen.has(want); if (G_.show) { G_.seen.add(want); this.drawGuide(this.guideSpec(want)); } }
    G_.t += dt; const spec = G_.key && this.guideSpec(G_.key);
    const op = G_.show ? sstep(0, 0.5, G_.t) * (1 - sstep(4.4, 5, G_.t)) : 0; G_.op = op;
    this.guide.visible = op > 0.01; this.guide.material.opacity = op;
    if (this.guide.visible) {   // al centro de la vista, siguiendo la cabeza con calma
      const q = xb.camera.getWorldQuaternion(this.q), e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
      G_.yaw = G_.yaw == null || G_.t < dt * 1.5 ? e.y : G_.yaw + wrapPI(e.y - G_.yaw) * Math.min(1, dt * 2.5);
      G_.pitch = G_.pitch == null || G_.t < dt * 1.5 ? e.x : G_.pitch + (e.x - G_.pitch) * Math.min(1, dt * 2.5);
      const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(G_.pitch, -0.6, 0.5) + 0.06, G_.yaw, 0, 'YXZ'));
      this.guide.position.copy(h).addScaledVector(this.tmp.set(0, 0, -1).applyQuaternion(dq), 1.5); this.guide.quaternion.copy(dq);
    }
    const tg = spec && spec.to && spec.to(); this.gArrow.visible = this.gHead.visible = false; if (!tg) return;
    // flecha sutil: un arco corto que llega al objetivo desde el lado de quien mira; más tenue cuando el texto ya se fue
    const d = tg.clone().sub(h), L = d.length(); if (L < 0.4) return; d.normalize();
    const a1 = tg.clone().addScaledVector(d, -Math.min(0.2, L * 0.08)), a0 = h.clone().addScaledVector(d, Math.max(0.45, L - 1.1)).add(new V(0, -0.12, 0));
    const mid = a0.clone().lerp(a1, 0.5).add(new V(0, 0.08, 0)), P_ = this.gArrow.geometry.attributes.position;
    for (let i = 0; i < 48; i++) { const t = i / 47, u = 1 - t; P_.setXYZ(i, u * u * a0.x + 2 * u * t * mid.x + t * t * a1.x, u * u * a0.y + 2 * u * t * mid.y + t * t * a1.y, u * u * a0.z + 2 * u * t * mid.z + t * t * a1.z); }
    P_.needsUpdate = true;
    const back = this.tmp.set(P_.getX(43), P_.getY(43), P_.getZ(43)).clone(), side = back.clone().sub(a1).cross(a1.clone().sub(h)).normalize().multiplyScalar(Math.max(0.02, a1.distanceTo(h) * 0.01));
    const HP = this.gHead.geometry.attributes.position; HP.setXYZ(0, back.x + side.x, back.y + side.y, back.z + side.z); HP.setXYZ(1, a1.x, a1.y, a1.z); HP.setXYZ(2, back.x - side.x, back.y - side.y, back.z - side.z); HP.needsUpdate = true;
    const k = 0.28 + 0.22 * op + 0.08 * Math.sin(this.t * 2.2);
    this.gArrow.material.uniforms.uOp.value = k; this.gHead.material.opacity = k * 0.8; this.gArrow.visible = this.gHead.visible = true;
  }
  portalTarget(id) {   // centro de un campo o botón de la cápsula, en el mundo
    const r = this.P.rects.find((q) => q.id === id); if (!r || !this.portal.visible) return null;
    const lp = new V(((r.x + r.w / 2) / 800 - 0.5) * 0.8, (0.5 - (r.y + r.h / 2 + this.portalOY()) / 1120) * 1.12, 0); return this.portal.localToWorld(lp);
  }
  nearestEntity() {   // el elemento pendiente más cercano a la mirada
    const f = xb.camera.getWorldDirection(new V()), h = this.head(new V()); let best = null, bd = -2;
    for (const e of this.entities) if (!e.got) { const w = e.obj.getWorldPosition(new V()), d = w.clone().sub(h).normalize().dot(f); if (d > bd) { bd = d; best = w; } }
    return best && best.add(new V(0, -0.6, 0));
  }
  shuttleWorld() { const i = this.shuttleIdx; if (i == null) return null; this.loom.updateMatrixWorld(); return new V(this.weft.pos[i * 3], this.weft.pos[i * 3 + 1], this.weft.pos[i * 3 + 2]).applyMatrix4(this.weft.obj.matrixWorld); }
  grabRingWorld() { return this.loom.localToWorld(loomPoint(this.relYaw(), -0.05, LOOM_R * 0.97)); }
  pulse(v = 0.3, ms = 30) {   // vibración sutil en los mandos (Quest Browser: gamepad.hapticActuators[0].pulse)
    try { const ses = xb.core?.renderer?.xr?.getSession?.(); if (!ses) return;
      for (const src of ses.inputSources) { const a = src.gamepad?.hapticActuators?.[0]; if (a && a.pulse) a.pulse(v, ms); } } catch (e) { /* sin vibración */ }
  }

  /* ---------- reinicio dentro de VR ---------- */
  beginRestart() { if (!this.restarting) { this.restarting = { t: 0, reset: false }; sonar('trazo'); } }
  updateRestart(dt) {
    const R = this.restarting; R.t += dt;
    if (!R.reset) { this.veil.material.opacity = Math.min(1, Math.max(this.veil.material.opacity, R.t / 1.0)); if (R.t > 1.1) { R.reset = true; this.resetAll(); this.openPortal(); R.t = 0; } }
    else { this.veil.material.opacity = Math.max(0, 1 - R.t / 1.4); if (R.t > 1.4) this.restarting = null; }
  }
  resetAll() {
    if (this.G_) { this.G_.seen = new Set(); this.G_.key = null; }   // las guías vuelven a aparecer para la próxima persona
    this.grab = null; this.flight = null; this.strokeOn = null; this.pull = null; this.weaveHand = null;
    this.row = 0; this.phase = 'trazar'; this.rows = []; this.recovered = 0; this.toLoomAt = 0; this.emergeEnd = 0; this.restartHint = false;
    this.firstSign = null; this.landPos = null; this.hand = { dy: 0, rf: 1, tw: 0 };
    // telar
    this.loom.visible = false; this.loom.position.set(0, 0, 0); this.loom.quaternion.identity(); this.loom.scale.setScalar(1);
    this.warp.material.uniforms.uGrow.value = 0; this.weftAlpha = 0; this.weft.mat.uniforms.uScale.value = 1; this.meridians.material.uniforms.uOp.value = 0;
    this.weft.pos.set(this.weftBase); this.cellKind.fill(0);
    for (let i = 0; i < this.weft.n; i++) { this.weft.siz[i] = 0; this.weft.flw[i] = 0; }
    this.weft.dirty = true;
    if (this.khipu) { this.khipu.visible = false; this.knots.n = 0; this.knots.dirty = true; this.knots.flush(); }
    this.sigil.set(0, 0, 0, 0, SLOT0, LANA, 0, 0); this.sigil.flush();
    this.strokeLine.geometry.setDrawRange(0, 0); this.strokeFade = 0;
    // elementos
    for (const e of this.entities) {
      this.far.attach(e.obj); e.obj.position.copy(e.pos); e.obj.rotation.set(0, 0, 0); e.obj.scale.setScalar(1.5); e.obj.visible = true;
      e.got = false; e.travel = null; e.placed = false; e.dissolved = false; e.spin = 0.22 + e.k * 0.05;
      e.mat.uniforms.uOp.value = 0; e.mat.uniforms.uHover.value = 0; e.label.material.opacity = 0; e.label.visible = false;
    }
    this.far.visible = false; this.pillars.material.uniforms.uOp.value.fill(0); this.pillars.visible = false;
    for (const e of this.entities) { e.halo.material.opacity = 0; e.halo.visible = false; }
    for (const C of this.cloth3) { C.mesh.visible = false; C.mask.image.data.fill(-1); C.mask.needsUpdate = true; C.H.fill(null); }
    this.foundSet.clear(); this.recHover = -1; this.recLabel.visible = false; this.recLabel.material.opacity = 0; this.backBtn.visible = false; this.backBtn.material.opacity = 0; this.backBtn.userData.placed = false;
    this.frameQ = null; this.frameOp = 0;
    this.motes.n = 0; this.motes.dirty = true; this.motes.flush();
    // paisaje
    const su = this.sea.material.uniforms; this.sea.visible = false; su.uOp.value = 0; su.uSpread.value = 0;
    this.resetServers();
    this.dark = false; this.darkK = 0; this.cloth.visible = true; this.rain.visible = true; xb.scene.background = new THREE.Color(BG);
    for (const e of this.entities) e.passDir = null;
    this.weftHold = null; this.chimK = 0; this.pourS = 0; this.pourK = 0; this.throwReady = false; if (this.tendrils) this.tendrils.visible = false; this.pendingSign = null; this.drawF = null;
    if (this.P) this.P.kbYaw = null;
    for (const k of ['currents', 'prev']) { const o = this[k]; if (o) { this.stage.remove(o.obj); o.obj.geometry.dispose(); o.mat.dispose(); this[k] = null; } }
  }

  /* ---------- reconocimiento: señalar las hebras y encontrar cada ofrenda ---------- */
  buildRecognition() {
    const mk = (cw, ch, w, h) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 })); m.renderOrder = 12; m.visible = false; m.userData = { c, tex }; this.add(m); return m; };
    this.recLabel = mk(1024, 300, 1.6, 0.47); this.backBtn = mk(640, 140, 0.5, 0.11); this.foundSet = new Set(); this.recHover = -1; this.recDwell = 0;
    this.drawBackBtn();
  }
  drawBackBtn() {   // botón de vidrio líquido; se redibuja al aparecer (las fuentes ya están cargadas)
    const x = this.backBtn.userData.c.getContext('2d'); x.clearRect(0, 0, 640, 140); glass(x, 4, 4, 632, 132, 66);
    x.fillStyle = HUESO; x.font = `400 42px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TX.backBegin, 320, 72); this.backBtn.userData.tex.needsUpdate = true;
  }
  drawRecLabel(o) {
    const x = this.recLabel.userData.c.getContext('2d'); x.clearRect(0, 0, 1024, 300);
    x.fillStyle = 'rgba(12,10,8,.66)'; x.beginPath(); x.roundRect(150, 40, 860, 252, 18); x.fill();
    x.strokeStyle = HUESO; x.globalAlpha = .7; x.lineWidth = 2; x.beginPath(); x.moveTo(8, 292); x.lineTo(120, 150); x.lineTo(1000, 150); x.stroke(); x.globalAlpha = 1;
    x.fillStyle = HUESO; x.font = `500 30px ${FONT}`; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText(`${TX.offeringN(o)} · ${TX.elements[OFF_EL[o]].toUpperCase()}`, 170, 104);
    x.font = `italic 300 40px ${FONT}`; let t = `“${RITO.ofrendas[o]}”`; while (x.measureText(t).width > 820) t = t.slice(0, -3) + '…”';
    x.fillText(t, 170, 180); x.font = `400 24px ${FONT}`; x.globalAlpha = .6; x.fillText(TX.travelling, 170, 226);
    x.globalAlpha = .85; x.fillText('\u2192 ' + this.nodeNames(o).join(' \u00b7 '), 170, 258); x.globalAlpha = 1;
    this.recLabel.userData.tex.needsUpdate = true;
  }
  tintCurrents(o) {   // la ofrenda señalada se ilumina; las demás se apagan un poco
    if (this.mapMat) this.mapMat.uniforms.uFocus.value = o;
    const C = this.currents; if (!C) return;
    for (let i = 0; i < C.n; i++) { const f = o < 0 ? 1 : this.curOff[i] === o ? 1.9 : 0.35;
      C.col[i * 4] = this.curBase[i * 3] * f; C.col[i * 4 + 1] = this.curBase[i * 3 + 1] * f; C.col[i * 4 + 2] = this.curBase[i * 3 + 2] * f; }
    C.dirty = true;
  }
  updateRecognition(dt, h) {
    const src = this.recSrc || (this.currents && { n: this.currents.n, pos: this.currents.pos, off: this.curOff, siz: this.currents.siz });
    const on = this.act === 3 && this.phase === 'reposo' && src && this.t - this.landT > (this.recSrc ? 1.5 : 5);
    let hit = -1, hp = null, hc = null, best = 0.05;
    if (on) { this.stage.updateMatrixWorld(); for (const c of this.tracked()) {
      c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q); const o = this.tmp.clone(), d = new V(0, 0, -1).applyQuaternion(this.q);
      const P = src.pos, w = new V(), stp = this.recSrc ? 1 : 3;
      for (let i = 0; i < src.n; i += stp) { if (src.siz && src.siz[i] <= 0) continue;
        w.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(this.stage.matrixWorld).sub(o); const al = w.dot(d); if (al < 1) continue;
        const ang = Math.sqrt(Math.max(0, w.lengthSq() - al * al)) / al; if (ang < best) { best = ang; hit = src.off[i]; hp = w.add(o).clone(); hc = c; } }
    } }
    if (hit !== this.recHover) { this.recHover = hit; this.recDwell = 0; this.tintCurrents(hit); if (hit >= 0) { this.drawRecLabel(hit); sonar('tecla'); } }
    if (hit >= 0) {
      this.recDwell += dt; if (this.recDwell > 0.7 && !this.foundSet.has(hit)) { this.foundSet.add(hit); this.frameDirty = true; sonar('nudo'); }
      const L = this.recLabel, dir = hp.clone().sub(h), dist = dir.length(); L.scale.setScalar(clamp(dist / 4, 1, 4));
      L.position.copy(hp).add(new V(0, 0.7 * L.scale.x, 0)).addScaledVector(dir.normalize(), -0.2); L.lookAt(h);
      L.translateX(0.62 * L.scale.x);
    }
    this.recCtrl = hc; this.recPoint = hp;
    const L = this.recLabel; L.material.opacity += ((hit >= 0 ? 1 : 0) - L.material.opacity) * Math.min(1, dt * 8); L.visible = L.material.opacity > 0.01;
    // al encontrar las tres (o tras un rato), aparece el botón para volver al inicio
    const B = this.backBtn, showB = on && (this.foundSet.size >= 3 || this.t - this.landT > 75);
    B.material.opacity += ((showB ? 1 : 0) - B.material.opacity) * Math.min(1, dt * 3); B.visible = B.material.opacity > 0.01;
    if (B.visible) { if (!B.userData.placed) { const yaw = this.headYaw(); B.position.set(h.x - Math.sin(yaw) * 1.3, h.y - 0.32, h.z - Math.cos(yaw) * 1.3); B.lookAt(h); B.userData.placed = true; } }
    else B.userData.placed = false;
  }
  backHit(c) {
    if (!this.backBtn.visible || this.backBtn.material.opacity < 0.5) return false;
    c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q); this.raycaster.set(this.tmp, new V(0, 0, -1).applyQuaternion(this.q));
    return this.raycaster.intersectObject(this.backBtn, false).length > 0;
  }

  /* ---------- utilidades de pose ---------- */
  head(out) { return xb.camera.getWorldPosition(out); }
  headYaw() { xb.camera.getWorldDirection(this.tmp2); return Math.atan2(-this.tmp2.x, -this.tmp2.z); }
  relYaw() { return wrapPI(this.headYaw() - this.stage.rotation.y); }
  snapTurn(dir) {
    if (this.grab) return;
    const d = dir * D2R(30), h = this.head(new V()); h.y = 0;
    this.stage.position.sub(h).applyAxisAngle(new V(0, 1, 0), d).add(h);
    this.stage.rotation.y += d;
    if (this.act === 2 && this.phase === 'girar') { this.swept -= d; this.lastActivity = this.t; }
  }
  rayPoint(controller, dist, out) {
    controller.getWorldPosition(out); controller.getWorldQuaternion(this.q);
    return out.addScaledVector(this.tmp.set(0, 0, -1).applyQuaternion(this.q), dist);
  }
  aimedEntity(c) {
    c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q);
    const dir = new V(0, 0, -1).applyQuaternion(this.q);
    let best = null, bestA = D2R(14);
    for (const b of this.beacons) if (!b.got) { const w = b.obj.getWorldPosition(new V()); const a = dir.angleTo(w.sub(this.tmp)); if (a < bestA) { bestA = a; best = b; } }
    return best;
  }
  /* ---------- entrada ---------- */
  onSelectStart(event) {
    const c = event.source?.controller; if (!c || this.restarting) return;
    if (this.act === -1) { const hit = this.portalHit(c); if (hit) this.portalPress(hit.id); return; }   // el mismo gatillo no dispara un trazo
    if (this.act === 1 && this.actT > 4) { const best = this.aimedEntity(c); if (best) { this.selectEntity(best); return; } }
    if (this.act === 2 && this.phase === 'revisar') { const b = this.signBtnHit(c); if (b === 1) { this.weavePending(); return; } if (b === 0) { this.eraseSign(); return; } }
    if (this.act === 2 && (this.phase === 'trazar' || this.phase === 'revisar')) this.beginStroke(c);
    if (this.act === 3 && this.phase === 'listo') this.beginGrab(c);
    else if (this.act === 3 && this.phase === 'agarrado' && this.throwReady && this.grab) { this.pulse(0.6, 80); this.launch(); return; }   // lánzalo
    if ((this.act === 3 || this.act === 4) && this.backHit(c)) { this.beginRestart(); return; }
    if (this.act === 3 && (this.phase === 'reposo' || this.phase === 'servidores') && this.packetHover && this.packetHover(c) >= 0) this.beginSpin(c);   // tomar la ofrenda y girar el mundo
  }
  selectEntity(e) {   // atraído: se acerca a quien lo invoca y luego se desintegra
    e.got = true;
    e.travel = { from: e.obj.position.clone(), fromS: e.obj.scale.x, t: 0, to: null }; this.frameDirty = true;
    sonar('elemento_capturado');
  }
  elemTarget(k) { return this.loomCenter.clone().add(loomPoint(k * TAU / 4, ELEM_LAT, LOOM_R)); }
  onSelectEnd(event) {
    if (this.pull && (!event.source || event.source.controller === this.pull.c)) this.pull = null;
    if (this.strokeOn && (!event.source || event.source.controller === this.strokeOn.c)) this.endStroke();
    // el telar ya no se suelta al soltar el gatillo: queda en la mano hasta lanzarlo
    if (this.spin && (!event.source || event.source.controller === this.spin.c)) this.spin = null;
  }
  beginStroke(c) {
    const camQ = xb.camera.getWorldQuaternion(new THREE.Quaternion()), F = this.drawF;
    this.strokeOn = { c, pts3: [], right: F ? F.right.clone() : new V(1, 0, 0).applyQuaternion(camQ), up: F ? F.up.clone() : new V(0, 1, 0).applyQuaternion(camQ) };
    this.pendingSign = null; if (this.act === 2 && this.phase === 'revisar') this.phase = 'trazar';
    this.weaveHand = c;
    this.strokeLine.geometry.setDrawRange(0, 0); this.strokeLine.material.opacity = 1; this.strokeFade = 0;
    sonar('trazo');
  }
  sampleStroke() {
    const S = this.strokeOn; if (!S) return;
    const p = this.drawF ? this.rayOnDraw(S.c) : this.rayPoint(S.c, 1.1, new V()); if (!p) return;
    const last = S.pts3[S.pts3.length - 1];
    if (!last || p.distanceTo(last) > 0.006) {
      if (S.pts3.length >= 600) return;
      S.pts3.push(p); const a = this.strokeLine.geometry.attributes.position;
      a.setXYZ(S.pts3.length - 1, p.x, p.y, p.z); a.needsUpdate = true; this.strokeLine.geometry.setDrawRange(0, this.drawF ? 0 : S.pts3.length);
      this.lastActivity = this.t; if (this.drawF) this.showPixels(this.pixelsInCircle(S.pts3));
    }
  }
  endStroke() {
    const S = this.strokeOn; this.strokeOn = null; this.strokeFade = 0.001;
    if (!S || S.pts3.length < 8) return;
    const raw = S.pts3.map((p) => [p.dot(S.right), p.dot(S.up)]);
    let len = 0; for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    if (len < 0.08) return;
    this.strokeCenter = S.pts3.reduce((a, p) => a.add(p), new V()).divideScalar(S.pts3.length); this.sigRight = S.right; this.sigUp = S.up;
    const tr = translateStroke(raw);
    if (this.act === 0) { this.firstSign = tr; this.goAct(1); return; }
    if (this.act === 2) {   // antes de tejer: ver el signo, borrarlo o tejerlo
      const pix = this.pixelsInCircle(S.pts3); if (pix.reduce((a, b) => a + b, 0) < 3) { this.showPixels(new Uint8Array(100)); return; }
      this.pendingSign = { tr, pix }; this.phase = 'revisar'; this.showPixels(pix); this.setHud();
    }
  }
  /* ---------- actos ---------- */
  goAct(n) {
    this.act = n; this.actT = 0;
    if (n === 1) {
      this.loomCenter = this.stage.worldToLocal(this.head(new V()));   // aquí se tejerá
      this.far.visible = true; this.cursor.obj.visible = false; this.recovered = 0; this.toLoomAt = 0; sonar('fondo_invocacion', true);
      this.showTitle(TX.invocationTitle, 4.5);
    }
    if (n === 2) {
      const hl = this.stage.worldToLocal(this.head(new V()));
      this.loom.position.set(hl.x, this.rowTargetY(0, hl) - 3.2, hl.z);   // el telar sube desde abajo
      this.loom.quaternion.identity(); this.loom.scale.setScalar(1);
      if (!this.khipu) this.buildKhipu();
      this.khipu.position.set(hl.x, 0, hl.z);
      this.loom.visible = true; this.khipu.visible = true; this.weftAlpha = 0; this.warp.material.uniforms.uGrow.value = 0;
      this.loom.updateMatrix(); this.startEmergence();      // las hileras surgen de las partículas
      this.row = 0; this.phase = 'emerger'; this.lastActivity = this.t;
      sonar('fondo_telar', true);
      this.showTitle(TX.loomTitle, 5);
    }
    if (n === 3) {
      this.phase = 'listo'; this.weft.siz[this.shuttleIdx] = 0; this.weft.dirty = true;
      this.colorMeridians();   // el telar se cierra en esfera
      // al cerrarse en esfera, aparecen las montañas de 0 y 1 bajo quien mira
      const h = this.head(new V());
      this.sea.position.copy(this.stage.worldToLocal(new V(h.x, Math.min(0, h.y - 1.6) - 1.3, h.z)));
      this.sea.material.uniforms.uSpread.value = 0; this.sea.material.uniforms.uOp.value = 0; this.sea.visible = true;
      sonar('fondo_mar', true);
      savePano({ t: Date.now(), rows: this.rows.map((r) => ({ seed: r.seed, rule: r.rule })), colores: RITO.colores });
    }
    this.setHud();
  }
  restart() { this.beginRestart(); }

  startPasada(tr, pixIn) {
    const pix = pixIn || this.pixelSign(tr.pts), slot = SLOT0 + (this.row % NSLOTS); drawPixelGlyph(slot, pix);
    const rows = automaton(tr.seed, tr.rule, SUB);
    this.rows.push({ seed: tr.seed, rule: tr.rule, slot, rows, pix, corners: tr.corners, code: tr.codes.join(''), placed: new Array(COLS).fill(null), order: 0 });
    this.setClothPattern(this.row, tr.rule); this.stampMotif(this.row, pix);   // el signo, en píxeles, entra al dibujo de su hilera
    // etapas: 1 el signo se condensa · 2 viaja a su hilera · 3 aparece su código · 4 se teje
    this.phase = 'consagrar'; this.consT = 0; this.codeShown = false;
    const c = this.drawF ? this.drawF.c : this.strokeCenter || this.head(new V()).add(new V(0, 0, -1));
    this.sigilFrom = c.clone(); this.sigilSlot = slot; if (this.drawF) { this.sigRight = this.drawF.right; this.sigUp = this.drawF.up; }
    this.setHud();
  }
  readHand(dt, h) {   // la mano da forma al tejido sin que las hileras se crucen
    const c = this.weaveHand || xb.input?.controllers?.[0]; if (!c) return;
    const p = c.getWorldPosition(new V()), q = c.getWorldQuaternion(new THREE.Quaternion());
    const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    const dy = clamp(p.y - (h.y - 0.3), -0.65, 0.65) * 0.22;
    const reach = clamp(Math.hypot(p.x - h.x, p.z - h.z), 0.1, 0.8), rf = 0.85 + reach * 0.35;
    const tw = clamp(e.z, -1.2, 1.2);
    const k = Math.min(1, dt * 5);
    this.hand.dy += (dy - this.hand.dy) * k; this.hand.rf += (rf - this.hand.rf) * k; this.hand.tw += (tw - this.hand.tw) * k;
  }
  placeColumn(r, k) {
    const R = this.rows[r], H = R.placed[k] = { ...this.hand, order: R.order++ };
    const phi = k / COLS * TAU, base = r * SUB * COLS, p = this.weft, col = this.c3;
    for (let s = 0; s < SUB; s++) {
      const off = s - (SUB - 1) / 2;
      const lat = ROW_LAT[r] + H.dy + off * SUB_DLAT * Math.cos(H.tw);
      const rad = LOOM_R * H.rf + off * 0.26 * Math.sin(H.tw);
      const v = loomPoint(phi, lat, rad), i = base + s * COLS + k;
      const on = R.rows[s][k], colored = k % 18 === 0;
      let g, size = 0.24, a = 1;
      let kind;
      if (colored && on) { g = R.slot; col.copy(LANA); size = 0.28; kind = 4; }
      else if (on) { g = G.XST; col.copy(THREAD[(Math.floor(Math.abs(((k + 9) % 18) - 9) / 3) + r + Math.floor(k / 18)) % 4]); size = 0.36; kind = 3; }   // punto de cruz en los cuatro colores, en espejo
      else { g = (k + s) % 2 ? G1 : G0; col.set(HUESO); a = 0.3; size = 0.15; kind = 2; }
      p.set(i, v.x, v.y, v.z, g, col, 0, 0); this.cellKind[i] = 5;   // la cuadrícula binaria se vuelve tela
      p.flw[i] = 0;
    }
    this.placeClothColumn(r, k, H);
  }
  completePasada() {
    const r = this.row, cord = this.cords[r];
    this.knots.push(cord.x, 2.9 - 0.35 - r * 0.25, cord.z, G.KNOT, cord.c, 0.13, 1);
    this.knots.push(cord.x, 2.9 - 1.25, cord.z, this.rows[r].slot, LANA, 0.12, 1); this.knots.flush();
    this.weft.siz[this.shuttleIdx] = 0; this.weft.dirty = true;
    sonar('pasada'); sonar('nudo');
    this.row++; this.phase = 'trazar';
    if (this.row >= NROWS) this.goAct(3); else this.setHud();
  }

  /* ---------- agarre y lanzamiento ---------- */
  beginGrab(c) {
    this.grab = { c, hist: [], t0: this.t, startScale: this.loom.scale.x };
    this.khipu.visible = false; this.phase = 'agarrado'; this.dark = true; sonar('agarre'); this.setHud();   // al agarrar: se van montañas y nube de puntos; el códex queda tenue
    this.grabT = this.t; this.throwReady = false; this.pulse(0.4, 60);
    this.weftHold = Float32Array.from(this.weft.pos.subarray(0, this.weft.n * 3));   // forma de partida de la quimera
  }
  updateGrab(dt) {
    const G_ = this.grab, c = G_.c;
    if (!this.throwReady && this.t - this.grabT > 6) { this.throwReady = true; this.pulse(0.3, 40); }   // espera y obsérvalo; luego, lánzalo
    const cp = c.getWorldPosition(new V()), cq = c.getWorldQuaternion(new THREE.Quaternion());
    G_.hist.push({ t: this.t, p: cp.clone() }); while (G_.hist.length > 10) G_.hist.shift();
    const target = cp.clone().add(new V(0, 0, -0.5).applyQuaternion(cq));
    const u = Math.min(1, (this.t - G_.t0) / 1.2), k = u * u * u * (u * (u * 6 - 15) + 10);   // se pliega a la mano sin saltos
    const lp = this.stage.worldToLocal(target.clone());
    this.loom.position.lerp(lp, 1 - Math.exp(-dt * (2 + 10 * k)));
    const sq = this.stage.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(cq);
    this.loom.quaternion.slerp(sq, 1 - Math.exp(-dt * 5));
    this.loom.scale.setScalar(THREE.MathUtils.lerp(G_.startScale, 0.065, k));   // en la mano: unos 30 cm, para poder mirarlo
  }
  launch() {   // una sola curva continua: sale con el impulso de la mano, se eleva y cae sobre las montañas
    const G_ = this.grab; this.grab = null; if (!G_) return;
    if (this.srvW) { this.launchToServers(G_); return; }   // la esfera queda suspendida y el telar se escribe en los servidores
    const hs = G_.hist, stQi = this.stage.getWorldQuaternion(new THREE.Quaternion()).invert();
    let vel = new V();
    if (hs.length > 2) { const a = hs[Math.max(0, hs.length - 6)], b = hs[hs.length - 1]; vel = b.p.clone().sub(a.p).divideScalar(Math.max(1e-3, b.t - a.t)); }
    vel.applyQuaternion(stQi);                                       // todo en coordenadas del escenario
    const cq = G_.c.getWorldQuaternion(new THREE.Quaternion()), fwd = new V(0, 0, -1).applyQuaternion(cq).applyQuaternion(stQi);
    const dirH = (vel.length() > 1 ? vel.clone() : fwd.clone()).setY(0); if (dirH.lengthSq() < 1e-4) dirH.set(0, 0, -1); dirH.normalize();
    const base = this.sea.position, dist = 13 + Math.min(6, vel.length() * 1.5);
    const cx = this.loom.position.x - base.x + dirH.x * dist, cz = this.loom.position.z - base.z + dirH.z * dist;
    const contactL = new V(base.x + cx, base.y + terrainH(cx, cz) + 0.25, base.z + cz);
    if (vel.length() > 6) vel.setLength(6);
    const P0 = this.loom.position.clone();
    const P1 = P0.clone().addScaledVector(vel, 0.8).addScaledVector(dirH, 1.5).add(new V(0, 3.2, 0));
    const P2 = contactL.clone().addScaledVector(dirH, -2.2).add(new V(0, 7.5, 0));
    this.flight = { P: [P0, P1, P2, contactL], contactL, t: 0, T: 4.6, q0: this.loom.quaternion.clone(), s0: this.loom.scale.x };
    this.phase = 'vuelo'; sonar('lanzamiento'); this.setHud();
  }
  updateFlight(dt) {
    const F = this.flight; F.t += dt;
    const u = Math.min(1, F.t / F.T), s = u + 0.22 * u * (1 - u), a = 1 - s, [P0, P1, P2, P3] = F.P;   // sin pausas ni quiebres
    const p = this.loom.position;
    p.set(0, 0, 0).addScaledVector(P0, a * a * a).addScaledVector(P1, 3 * a * a * s).addScaledVector(P2, 3 * a * s * s).addScaledVector(P3, s * s * s);
    const e = u * u * (3 - 2 * u);
    this.loom.scale.setScalar(THREE.MathUtils.lerp(F.s0, 0.8, e));
    this.loom.quaternion.copy(F.q0).slerp(this.qId || (this.qId = new THREE.Quaternion()), e);
    this.loom.rotateY(Math.sin(u * Math.PI) * 0.9);
    if (u >= 1) this.land();
  }
  land() {   // contacto: el telar se despliega por el territorio
    const F = this.flight; this.flight = null; this.phase = 'reposo'; this.landT = this.t;
    this.landQ = this.loom.quaternion.clone(); this.landS = this.loom.scale.clone();
    this.loom.position.copy(F.contactL); this.landPos = F.contactL.clone();
    const su = this.sea.material.uniforms, rng = mulberry32((Date.now() & 0xffff) + 7), cl = F.contactL.clone().sub(this.sea.position);
    su.uContact.value.copy(cl);
    su.uLobe.value.set(rng() * TAU, rng() * TAU, rng() * TAU, rng() * TAU);
    su.uSeeds.value.forEach((sd) => {   // focos que brotan lejos, como esporas
      const a = rng() * TAU, d = 9 + rng() * 22;
      sd.set(cl.x + Math.cos(a) * d, cl.z + Math.sin(a) * d, 6 + rng() * 22, 0.35 + rng() * 0.45);
    });
    this.buildCurrents(); this.buildPrevious(); sonar('aterrizaje'); this.setHud();
    this.showLow(TX.travels(RITO.ofrenda), 7, 3);
  }
  buildCurrents() {   // los hilos del telar recorren el relieve: suben laderas, cruzan valles
    const n = 46, per = 90, bits = toBits(RITO.ofrenda || ' '), rng = mulberry32(9), base = this.sea.position;
    this.currents = new GlyphCloud(n * per, { fogK: 0.02 }); this.stage.add(this.currents.obj);
    const c0 = this.landPos; this.currentData = []; this.curOffL = []; this.curBaseL = []; this.userXZ = this.stage.worldToLocal(this.head(new V()));
    let bi = 0;
    for (let s = 0; s < n; s++) {
      let a = s / n * TAU + rng() * .3, x = c0.x + Math.cos(a) * 2, z = c0.z + Math.sin(a) * 2;
      const o = s % 3, dom = [[0, 1], [1, 3], [2, 0]][o], col = THREAD[dom[(s / 3 | 0) % 2]].clone().multiplyScalar(0.85 + rng() * 0.3), pace = 0.7 + rng() * 1.1;
      for (let j = 0; j < per; j++) {
        a += .3 * Math.sin(j * .11 + s * 1.7) + (rng() - .5) * .22;
        x += Math.cos(a) * .55; z += Math.sin(a) * .55;
        if (Math.hypot(x - this.userXZ.x, z - this.userXZ.z) < 3.5) continue;
        const y = base.y + terrainH(x - base.x, z - base.z) + 0.32;
        const i = this.currents.push(x, y, z, bits[bi++ % bits.length] === '1' ? G1 : G0, col, 0, 1);
        this.currents.flw[i] = j / per + s * .17 + .001; this.curOffL.push(o); this.curBaseL.push(col.r, col.g, col.b);
        this.currentData.push(Math.hypot(x - c0.x, z - c0.z) * pace + rng() * 1.5);
      }
    }
    this.currents.flush(); this.curOff = Int8Array.from(this.curOffL); this.curBase = Float32Array.from(this.curBaseL);
  }
  buildPrevious() {
    const prev = loadPanos().slice(0, -1).slice(-4), base = this.sea.position;
    this.prev = new GlyphCloud(prev.length * 96 + 1, { fogK: 0.015 }); this.stage.add(this.prev.obj);
    prev.forEach((p, i) => {
      const a = (i / Math.max(1, prev.length)) * TAU + 0.8, cx = this.landPos.x + Math.cos(a) * 26, cz = this.landPos.z + Math.sin(a) * 26;
      const cols = (p.colores || COLORES_DEF).map((h) => new THREE.Color(h));
      for (let j = 0; j < 96; j++) { const t = j / 96 * TAU, rr = 2.6 + .3 * Math.sin(j), x = cx + Math.cos(t) * rr, z = cz + Math.sin(t) * rr;
        this.prev.push(x, base.y + terrainH(x - base.x, z - base.z) + 0.35, z, TILE0 + (j % NTILES), cols[j % 4], 0.32, 0.85); }
    });
    this.prev.flush(); this.prevCount = prev.length;
  }
  /* ---------- HUD ---------- */
  setHud() {   // textos breves: aparecen bajo la vista y se desvanecen
    const lines = [];
    if (this.act === 0) lines.push(...TX.umbral);
    if (this.act === 2) {
      if (this.phase === 'trazar') lines.push(...TX.loomDraw(Math.min(this.row + 1, NROWS)));
      if (this.phase === 'girar') lines.push(...TX.loomTurn(this.row + 1));
    }
    if (this.act === 3) {
      if (this.phase === 'listo') lines.push(...TX.releaseReady);
      if (this.phase === 'agarrado') lines.push(...TX.releaseHeld);
      if (this.phase === 'servidores' && this.srv) lines.push(...({ pasillo: TX.servers, umbral: TX.servers, elevar: TX.rising, mundo: TX.world }[this.srv.stage] || []));
      if (this.phase === 'reposo' && this.srv) lines.push(...TX.spread);
      if (this.phase === 'reposo' && this.restartHint) lines.push(...TX.spread);
    }
    if (this.act === 4) lines.push(...TX.ending);
    this.frameDirty = true;
    const txt = lines.join('\n'); if (txt === this.hudText) return; this.hudText = txt;
    if (!lines.length) { this.hudAge = 99; return; }
    const c = this.hudC.getContext('2d'); c.clearRect(0, 0, 1024, 300);
    c.textAlign = 'center'; c.shadowColor = 'rgba(13,10,8,.9)'; c.shadowBlur = 14;
    c.fillStyle = HUESO; c.font = `300 38px ${FONT}`; c.fillText(lines[0], 512, 128);
    c.font = `300 26px ${FONT}`; c.globalAlpha = .7; c.fillText(lines[1] || '', 512, 180); c.globalAlpha = 1; c.shadowBlur = 0;
    this.hudTex.needsUpdate = true; this.hudAge = 0;
  }
  /* ---------- bucle ---------- */
  update() {
    const dt = Math.min(0.05, xb.getDeltaTime ? xb.getDeltaTime() : 1 / 72); this.t += dt; this.actT += dt;
    shared.uTime.value = this.t;
    const r = xb.core?.renderer;
    if (r) { const s = r.xr?.isPresenting ? r.xr.getSession()?.renderState?.baseLayer : null; shared.uViewH.value = s ? s.framebufferHeight : r.domElement.height; }
    const h = this.head(new V());
    this.sampleStroke();
    this.snapFromSticks();
    this.rain.material.uniforms.uOp.value = Math.min(0.46, this.t / 6) * (this.rainK ?? 1);   // códex tenue (+10 %), siempre presente

    const pres = !!xb.core?.renderer?.xr?.isPresenting;
    if (pres && !this.wasPresenting && this.act === -1) this.placePortal();   // al entrar en VR aparece la ventana de la ofrenda
    this.wasPresenting = pres;
    this.updatePortal(dt, h); this.updateRecognition(dt, h); this.updatePointers(); this.updateGrabCue(dt, h);
    if (this.restarting) this.updateRestart(dt);
    this.updateMotes(dt, h);
    if (this.loom.visible && this.act >= 2) this.flickerGrid(dt);
    if (this.act === 0) {
      const yaw = this.headYaw(); this.cursor.set(0, h.x - Math.sin(yaw) * 2, h.y, h.z - Math.cos(yaw) * 2, gi('_'), LANA, (Math.floor(this.t * 2) % 2) ? 0.22 : 0, 1); this.cursor.flush();
    }
    if (this.act === 1) this.updateInvocacion(dt, h);
    if (this.act === 2) this.updateTelar(dt, h);
    if (this.act >= 3) this.updateLanzamiento(dt, h);
    this.updateOrbit(dt, h);

    if (this.strokeFade > 0) { this.strokeFade += dt; this.strokeLine.material.opacity = Math.max(0, 1 - this.strokeFade / 2.5); if (this.strokeFade > 2.5) { this.strokeFade = 0; this.strokeLine.geometry.setDrawRange(0, 0); } }
    this.updateTitle(dt, h);
    this.ring.obj.visible = this.act === 2 && this.phase !== 'emerger'; if (this.ring.obj.visible) this.updateRing(h); this.edge.obj.visible = false;   /* indicador de giro de 360°, a la altura de la cintura */ this.updateUi(dt); this.updateStar(h); this.updateHudPose(h, dt); this.updateFrame(h, dt); this.updateBurst(dt); this.updateChimera(dt); this.updateDark(dt); this.updateVignette(h); this.updateSignTools(dt, h); this.updateRowLabels(dt, h); this.updateGuide(dt, h);
    this.veil.position.copy(h);
    for (const c of [this.coreCloud, this.weft, this.ring, this.edge, this.currents, this.motes]) c?.flush();
  }
  updateTitle(dt, h) {
    this.hudAge = (this.hudAge ?? 99) + dt; const A = this.hudAge;
    const op = A < .7 ? A / .7 : A < 5.5 ? 1 : Math.max(0, 1 - (A - 5.5) / 1.6);
    this.hud.material.opacity = op * 0.95 * this.uiK.text * (this.ui === 'end' ? 1 : 0);   // las instrucciones de texto ya no se muestran this.hud.visible = this.hud.material.opacity > 0.01;
    for (const [pl, y, d] of [[this.title, 0.28, 2.2], [this.low, -0.36, 2.0]]) {
      const T = pl.userData.t; if (T === undefined || T < 0) continue;
      const nt = pl.userData.t = T + dt, D = pl.userData.dur, del = pl.userData.delay || 0, u = nt - del;
      pl.material.opacity = (u < 0 ? 0 : u < 1 ? u : u > D - 1.4 ? Math.max(0, (D - u) / 1.4) : 1) * this.uiK.text; pl.visible = pl.material.opacity > 0.01;
      const yaw = this.hudYaw; pl.position.set(h.x - Math.sin(yaw) * d, h.y + y, h.z - Math.cos(yaw) * d); pl.lookAt(h);
      if (u > D) { pl.userData.t = -1; pl.material.opacity = 0; }
    }
  }
  snapFromSticks() {
    for (const c of xb.input?.controllers || []) {
      const ax = c?.gamepad?.axes; if (!ax || ax.length < 3) continue;
      const x = Math.abs(ax[2]) > Math.abs(ax[0]) ? ax[2] : ax[0];
      c.userData.snapLatch = c.userData.snapLatch || false;
      if (!c.userData.snapLatch && Math.abs(x) > 0.75) { this.snapTurn(x > 0 ? -1 : 1); c.userData.snapLatch = true; }
      if (Math.abs(x) < 0.3) c.userData.snapLatch = false;
    }
  }
  updateInvocacion(dt, h) {
    const vis = clamp((this.actT - 4) / 2.5, 0, 1);       // el texto se va antes de que aparezcan los elementos
    let aimed = null;
    for (const c of this.tracked()) { const a = this.aimedEntity(c); if (a) aimed = a; }
    if (aimed && aimed !== this.lastAimed) this.pulse(0.25, 25); this.lastAimed = aimed;   // al entrar en el rango de un elemento
    for (const e of this.entities) {
      const u = e.mat.uniforms;
      let glow = 0;
      if (!e.got) {      // los que esperan miran a quien invoca, quietos
        e.obj.lookAt(h);
        u.uOp.value = vis; u.uHover.value += ((e === aimed ? .45 : 0) - u.uHover.value) * Math.min(1, dt * 6); glow = vis * (.18 + u.uHover.value * .25);
      } else if (e.travel) {   // avanza en línea recta hacia quien lo invoca, ganando luz al acercarse
        const T = e.travel; T.t += dt / 3.2; const uu = Math.min(1, T.t), k = uu * uu * (3 - 2 * uu);
        if (!T.to) { T.to = this.far.worldToLocal(new V(h.x, h.y - 0.38, h.z)); e.passDir = T.to.clone().sub(T.from).normalize(); }   // atraviesa el cuerpo: el contacto es a la altura del pecho
        e.obj.position.copy(T.from).lerp(T.to, k);
        e.obj.scale.setScalar(THREE.MathUtils.lerp(T.fromS, 0.55, k)); e.obj.lookAt(h);
        u.uOp.value = 1; u.uHover.value = .45 + k * 1.4; glow = .25 + k * .75;
        if (T.t >= 1) { e.travel = null; this.burst(e.obj.getWorldPosition(new V()), THREAD[e.k]); this.dissolve(e); }
      }
      if (e.halo) {
        const w = e.obj.getWorldPosition(this.tmp); e.halo.position.copy(w); e.halo.scale.setScalar(e.obj.scale.x * 2.2);
        e.halo.material.opacity += ((e.dissolved ? 0 : glow * .55) - e.halo.material.opacity) * Math.min(1, dt * 6); e.halo.visible = e.halo.material.opacity > 0.01;
      }
      // indicación contextual sobre el objeto apuntado
      const show = !e.got && e === aimed && vis > 0.5 ? 1 : 0, L = e.label;
      L.material.opacity += (show - L.material.opacity) * Math.min(1, dt * 8); L.visible = L.material.opacity > 0.01;
      if (L.visible) { const w = e.obj.getWorldPosition(new V()); L.position.set(w.x, w.y + 1.25, w.z); L.lookAt(h.x, w.y + 1.25, h.z); }
      this.coreCloud.set(e.idx, 0, 0, 0, G.DOT, THREAD[e.k], 0, 0);
    }
    this.updatePillars(vis, h);
    if (this.recovered >= 4 && !this.toLoomAt) this.toLoomAt = this.t + 3.0;   // la lluvia de partículas respira antes del telar
    if (this.toLoomAt && this.t > this.toLoomAt) { this.toLoomAt = 0; this.goAct(2); }
  }
  recover(b) {
    b.got = true; this.pull = null; this.recovered++;
    this.coreCloud.set(b.idx, 0, 0, 0, G.DOT, THREAD[b.k], 0, 0);
    this.orbit.attach(b.obj); b.slot = this.carried.length; this.carried.push(b);
    b.mat.uniforms.uHover.value = 0.6;
    sonar('elemento_capturado'); this.setHud();
  }
  updateOrbit(dt, h) {  // las capturas se acumulan girando y brillando alrededor del espacio central
    this.orbit.position.copy(h);
    this.carried.forEach((b, i) => {
      const a = this.t * 0.3 + i * TAU / 4, tgt = this.tmp.set(Math.cos(a) * 1.5, -0.2 + 0.12 * Math.sin(this.t * .7 + i), Math.sin(a) * 1.5);
      b.obj.position.lerp(tgt, Math.min(1, dt * 1.5));
      const s = b.obj.scale.x + (0.3 - b.obj.scale.x) * Math.min(1, dt * 1.5); b.obj.scale.setScalar(s);
      b.obj.rotation.y += dt * 0.4;
      b.mat.uniforms.uOp.value = 0.85 + 0.15 * Math.sin(this.t * 2 + i);
    });
  }
  rowTargetY(r, hl) { return hl.y - 0.1 - Math.sin(ROW_LAT[Math.min(r, NROWS - 1)]) * LOOM_R; }   // la hilera en curso, a la altura de la vista
  updateTelar(dt, h) {
    const g = this.warp.material.uniforms.uGrow; g.value = Math.min(1.02, g.value + dt / 5);   // la urdimbre crece junto con las partículas
    this.weftAlpha = Math.min(1, this.weftAlpha + dt / 3); this.weft.mat.uniforms.uLocalFade.value = this.weftAlpha;
    if (this.pillars.visible) this.updatePillars(0, h);
    // el telar se desplaza de abajo hacia arriba: cada hilera nueva sube hasta quedar frente a la vista
    const hl = this.stage.worldToLocal(h.clone()), L = this.loom.position;
    L.y += (this.rowTargetY(this.row, hl) - L.y) * (1 - Math.exp(-dt * 0.9));
    const kx = 1 - Math.exp(-dt * 0.4); L.x += (hl.x - L.x) * kx; L.z += (hl.z - L.z) * kx;
    if (this.phase === 'emerger' && this.t > this.emergeEnd) {
      this.phase = 'trazar'; this.lastActivity = this.t; this.setHud(); this.pulse(0.45, 70);   // el telar está listo
    }
    this.readHand(dt, h);
    if (this.phase === 'consagrar') this.updateConsagrar(dt, h);
    if (this.phase === 'girar') {
      const y = this.relYaw(), d = wrapPI(y - this.lastYaw); this.lastYaw = y;
      if (Math.abs(d) > 0.002) { this.swept += d; this.lastActivity = this.t; }
      const prog = Math.min(1, Math.abs(this.swept) / TAU), sign = this.swept >= 0 ? 1 : -1, R = this.rows[this.row];
      for (let k = 0; k < COLS; k++) {
        if (R.placed[k]) continue;
        let off = wrapPI(k / COLS * TAU - this.startYaw) * sign; if (off < 0) off += TAU;
        if (off <= prog * TAU + 1e-4) this.placeColumn(this.row, k);
      }
      const sp = loomPoint(y, ROW_LAT[this.row] + this.hand.dy, LOOM_R * this.hand.rf * 0.97);
      this.weft.set(this.shuttleIdx, sp.x, sp.y, sp.z, G.DIAM, LANA, 0.4, 1);
      if (prog >= 1) { for (let k = 0; k < COLS; k++) if (!R.placed[k]) this.placeColumn(this.row, k); this.completePasada(); }
    }
  }
  updateConsagrar(dt, h) {   // el signo queda dentro de una esfera, se vuelve píxeles, viaja a su hilera y se teje
    this.consT += dt; const T = this.consT, R = this.rows[this.row];
    const y = this.relYaw(), target = this.loom.localToWorld(loomPoint(y, ROW_LAT[this.row], LOOM_R * 0.96));
    this.updateOrbSign(T, target, R);
    if (T > 2.9 && !this.codeShown) { this.codeShown = true; this.showLow(TX.rule(R.rule, R.code.slice(0, 16)), 3.4); }
    if (T > 3.6) {
      this.sigil.set(0, 0, 0, 0, this.sigilSlot, LANA, 0, 0); this.sigil.flush(); this.hideOrb();
      this.phase = 'girar'; this.swept = 0; this.lastYaw = this.relYaw(); this.startYaw = this.lastYaw; this.lastActivity = this.t; this.setHud();
    }
  }
  updateLanzamiento(dt, h) {
    if (this.grab) this.updateGrab(dt);
    if (this.flight) this.updateFlight(dt);
    if (this.srv) this.updateServers(dt, h);
    this.weft.mat.uniforms.uScale.value = Math.max(0.1, this.loom.scale.x);
    const su = this.sea.material.uniforms;
    if (this.sea.visible && !this.srv) su.uOp.value = Math.min(1, su.uOp.value + dt / 3);
    if (this.phase === 'reposo' && !this.srv) {
      const T = this.t - this.landT, e = ease(Math.min(1, T / 8));
      this.loom.quaternion.copy(this.landQ).slerp(new THREE.Quaternion(), ease(Math.min(1, T / 2.5)));
      this.loom.scale.set(THREE.MathUtils.lerp(this.landS.x, 2.6, e), THREE.MathUtils.lerp(this.landS.y, 0.12, e), THREE.MathUtils.lerp(this.landS.z, 2.6, e));
      const g = Math.min(1, T / 30);
      su.uSpread.value = 95 * (g * g * (3 - 2 * g)) * (1 + 0.04 * Math.sin(T * 0.9));   // la red se propaga, respirando
      if (!this.restartHint && T > 10) { this.restartHint = true; this.setHud(); }
      if (this.currents) {
        const reach = su.uSpread.value * 0.62 + 2;
        for (let i = 0; i < this.currents.n; i++) this.currents.siz[i] = this.currentData[i] < reach ? 0.17 : 0;
        this.currents.dirty = true;
      }
    } else if (this.phase === 'listo') {   // la esfera se centra alrededor de quien mira
      const hl = this.stage.worldToLocal(h.clone()); this.loom.position.lerp(hl, 1 - Math.exp(-dt * 0.8));
    }
    const mo = this.meridians.material.uniforms.uOp; mo.value = Math.min(0.95, mo.value + dt / 2.5);
    if (this.act === 4 && !this.restarting) this.veil.material.opacity = Math.min(0.75, this.actT / 6);
  }
  updateStar(h) {   // la estrella en lo alto del firmamento, sobre el lugar donde cayó el telar
    if (!this.star) {
      this.star = new GlyphCloud(1, { fogK: 0 }); this.star.push(0, 0, 0, G.STAR, new THREE.Color(HUESO), 0, 1); this.add(this.star.obj);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      this.starLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(HUESO), transparent: true, opacity: 0, depthWrite: false })); this.starLine.frustumCulled = false; this.add(this.starLine);
    }
    const on = this.act >= 3 && this.landPos;
    if (!on) { this.star.siz[0] = 0; this.star.dirty = true; this.star.flush(); this.starLine.visible = false; return; }
    const w = this.stage.localToWorld(this.landPos.clone()), top = new V(w.x, w.y + 44, w.z);
    this.star.set(0, top.x, top.y, top.z, G.STAR, new THREE.Color(HUESO), 2.2, 1); this.star.flush();
    const a = this.starLine.geometry.attributes.position; a.setXYZ(0, top.x, top.y - 1.5, top.z); a.setXYZ(1, w.x, w.y + 1.2, w.z); a.needsUpdate = true;
    this.starLine.visible = true; this.starLine.material.opacity = Math.min(0.14, this.starLine.material.opacity + 0.002);
  }
  updateRing(h) {
    const y0 = h.y - 0.45, R = 0.62, yaw = this.headYaw();   // brújula elevada
    for (let k = 0; k < 72; k++) { const a = k / 72 * TAU; this.ring.set(k, h.x - Math.sin(a) * R, y0, h.z - Math.cos(a) * R, G.DOT, LANA, 0.026, 0.5); }
    let m = this.ringMarks; const marks = []; let edgeTarget = null;
    if (this.act === 1 && this.actT > 4) for (const b of this.beacons) if (!b.got) {
      const w = b.obj.getWorldPosition(new V()); const a = Math.atan2(-(w.x - h.x), -(w.z - h.z));
      marks.push([a, G.DOT, THREAD[b.k], 0.08]);
      if (edgeTarget === null || Math.abs(wrapPI(a - yaw)) < Math.abs(wrapPI(edgeTarget - yaw))) edgeTarget = a;
    }
    if (this.act === 2) {
      const st = this.stage.rotation.y;
      if (this.phase === 'girar') {
        const sign = this.swept >= 0 ? 1 : -1, n = Math.floor(Math.min(1, Math.abs(this.swept) / TAU) * 12);
        for (let i = 0; i <= n && marks.length < 14; i++) marks.push([this.startYaw + st + sign * i / 12 * TAU, G.SH3, THREAD[i % 4], 0.05]);
        marks.push([yaw, G.DIAM, LANA, 0.08]); edgeTarget = yaw + sign * 1.4;
      }
      marks.push([D2R(300) + st, G.KNOT, LANA, 0.06]);
    }
    if (this.act === 3 && this.phase === 'reposo' && this.landPos) {
      const w = this.stage.localToWorld(this.landPos.clone()); marks.push([Math.atan2(-(w.x - h.x), -(w.z - h.z)), G.STAR, LANA, 0.08]);
    }
    for (const [a, g, c, s] of marks) { if (m >= this.ring.max) break; this.ring.set(m++, h.x - Math.sin(a) * R, y0 + 0.02, h.z - Math.cos(a) * R, g, c, s, 1); }
    for (; m < this.ring.max; m++) this.ring.siz[m] = 0;
    this.ring.n = this.ring.max; this.ring.dirty = true;
    this.edge.siz[0] = this.edge.siz[1] = 0; this.edge.dirty = true;
    if (edgeTarget !== null) {
      const d = wrapPI(edgeTarget - yaw);
      if (Math.abs(d) > D2R(40)) {
        const camQ = xb.camera.getWorldQuaternion(this.q), side = d > 0 ? -1 : 1, i = d > 0 ? 0 : 1;
        const p = new V(side * 0.42, 0, -1.2).applyQuaternion(camQ).add(h);
        this.edge.set(i, p.x, p.y, p.z, d > 0 ? gi('<') : gi('>'), LANA, 0.16 + 0.03 * Math.sin(this.t * 6), 1);
      }
    }
  }
  uiName() {
    if (this.act === -1) return 'offering';
    if (this.act <= 1) return 'elements';
    if (this.act === 2) return 'weaving';
    if (this.act === 4) return 'end';
    const ph = this.phase;
    if (ph === 'listo') return 'complete';
    if (ph === 'agarrado' || ph === 'vuelo') return 'grabbed';
    if (ph === 'servidores' && this.srv) return this.srv.stage === 'pasillo' ? 'servers' : this.srv.stage === 'umbral' ? 'umbral' : 'world';
    return 'world';
  }
  updateUi(dt) {   // un solo lugar decide qué capas se ven; las transiciones son fundidos suaves
    const n = this.uiName(); if (n !== this.ui) { this.ui = n; this.frameDirty = true; }
    const tgt = UI[n], k = Math.min(1, dt * 2.5);
    for (const key of ['hud', 'text']) this.uiK[key] += (tgt[key] - this.uiK[key]) * k;
  }
  updateFrame(h, dt) {   // visor mínimo: solo las tres ofrendas, los orbes guía y los cuatro elementos
    const op = this.uiK.hud * 0.92;
    this.frame.material.opacity = op; this.frame.visible = op > 0.01; if (!this.frame.visible) return;
    xb.camera.getWorldQuaternion(this.q); const eu = new THREE.Euler().setFromQuaternion(this.q, 'YXZ'); eu.z = 0;   // sin inclinarse con la cabeza
    const tq = new THREE.Quaternion().setFromEuler(eu); if (!this.frameQ) this.frameQ = tq.clone();
    const ang = this.frameQ.angleTo(tq); this.frameQ.slerp(tq, 1 - Math.exp(-dt * (ang > 0.5 ? 7 : 3.2)));
    this.frame.position.copy(h).addScaledVector(new V(0, 0, -1).applyQuaternion(this.frameQ), 1.45); this.frame.quaternion.copy(this.frameQ);
    const st = this.entities.map((e) => (e.dissolved ? 2 : e.travel ? 1 : 0)).join('');
    if (st !== this.frameSt) { this.frameSt = st; this.frameDirty = true; }
    if (!this.frameDirty) return; this.frameDirty = false;
    const c = this.frameC.getContext('2d'), W = 1600, Hh = 900, m = 70;
    const track = (t, x, y, sz, a, align = 'left', w = 500, sp = .14) => {
      c.font = `${w} ${sz}px ${FONT}`; c.globalAlpha = a; c.textAlign = 'left';
      const tw = [...t].reduce((s, ch) => s + c.measureText(ch).width, 0) + sz * sp * (t.length - 1);
      let xx = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
      for (const ch of t) { c.fillText(ch, xx, y); xx += c.measureText(ch).width + sz * sp; } };
    c.clearRect(0, 0, W, Hh); c.fillStyle = HUESO; c.textBaseline = 'middle';
    track(TX.hud.offerings, W - m - 12, m + 22, 24, .6, 'right');   // la ofrenda activa: las tres ofrendas del rito
    RITO.ofrendas.forEach((o, i) => {
      c.font = `italic 300 30px ${FONT}`; let oo = o; while (c.measureText(oo).width > 560) oo = oo.slice(0, -2) + '\u2026';
      c.globalAlpha = .62; c.textAlign = 'right'; c.fillText(oo, W - m - 12, m + 68 + i * 38);
      const ow = c.measureText(oo).width; track(ROMAN[i], W - m - 28 - ow, m + 68 + i * 38, 20, .45, 'right', 500, .08); });
    this.entities.forEach((e, i) => {   // orbes guía con los colores del rito y los cuatro elementos
      const s = +st[i], ox = W / 2 - 210 + i * 140, oy = Hh - m - 80, col = '#' + THREAD[i].getHexString();
      c.globalAlpha = s === 2 ? .4 : 1; c.save(); c.shadowColor = col; c.shadowBlur = s === 1 ? 34 : 16; c.fillStyle = col;
      c.beginPath(); c.arc(ox, oy, 18, 0, TAU); c.fill(); c.restore();
      if (s) { c.globalAlpha = s === 1 ? .9 : .55; c.strokeStyle = s === 1 ? col : HUESO; c.lineWidth = 2.2; c.beginPath(); c.arc(ox, oy, 27, 0, TAU); c.stroke(); }
      track(TX.elements[i].toUpperCase(), ox, oy + 48, 18, s === 2 ? .35 : .65, 'center', 500, .25);
    });
    c.globalAlpha = 1; this.frameTex.needsUpdate = true;
  }
  updateHudPose(h, dt) {   // ligeramente por debajo de la vista principal
    const yaw = this.headYaw(); this.hudYaw += wrapPI(yaw - this.hudYaw) * Math.min(1, dt * 2);
    const f = new V(-Math.sin(this.hudYaw), 0, -Math.cos(this.hudYaw));
    this.hud.position.copy(h).addScaledVector(f, 1.3); this.hud.position.y = h.y - 0.48;
    this.hud.lookAt(h.x, h.y - 0.1, h.z);
  }
}

function loomPoint(phi, lat, R) { return new V(-Math.sin(phi) * Math.cos(lat) * R, Math.sin(lat) * R, -Math.cos(phi) * Math.cos(lat) * R); }
function rowLat(r, s) { return ROW_LAT[r] + (s - (SUB - 1) / 2) * SUB_DLAT; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- arranque ---------------- */
RITO.colores.forEach((c, i) => THREAD[i].set(c));
const options = new xb.Options();
options.enableVR();
options.referenceSpaceType = 'local-floor';
options.foveationLevel = 1;
options.simulator.environments = [{ name: 'telar', manifestPath: './simulador-vacio.json' }]; // sin sala simulada
if (/OculusBrowser|Quest/i.test(navigator.userAgent)) options.formFactor = 'vr';
options.xrButton.enabled = false;   // botón propio: pide la sesión directamente dentro del clic
if (navigator.xr && 'offerSession' in navigator.xr) { try { Object.defineProperty(navigator.xr, 'offerSession', { value: undefined, configurable: true }); } catch (e) { /* nada */ } }

const diag = (ok, t) => window.__diag?.(ok, t);
instalarServidores(Tejido.prototype, { THREAD, HUESO, LIMA, FONT, OFF_EL, TX, RITO, G, GlyphCloud, shared, toBits, loomPoint, LOOM_R, sonar, BLANCO, ease, ROW_LAT });
instalarRaiz(Tejido.prototype, { THREAD, HUESO, LIMA, RITO, G0, G1, GlyphCloud, shared });
xb.add(new Tejido());
try {
  await xb.init(options);
  window.__tejidoCargado = true;
  diag(true, 'Experience loaded');
  wireEnterButton();
} catch (e) {
  diag(false, 'Could not start XR Blocks: ' + (e?.message || e));
  throw e;
}

function wireEnterButton() {
  const btn = document.getElementById('entrar'); if (!btn) return;
  const sm = xb.core?.webXRSessionManager, renderer = xb.core?.renderer;
  const intro = document.getElementById('intro');
  const label = 'Enter the VR experience';
  const lluvia = document.getElementById('lluvia');
  const hideIntro = () => { if (intro) intro.style.display = 'none'; if (lluvia) lluvia.style.display = 'none'; };
  const showIntro = () => { if (intro) intro.style.display = ''; if (lluvia) lluvia.style.display = ''; };
  const desktop = () => { btn.disabled = false; btn.textContent = 'Enter the experience (desktop)'; btn.onclick = () => { iniciarAmbiente(); hideIntro(); window.__tejido?.openPortal(); }; };
  if (!navigator.xr) { desktop(); return; }
  sm?.addEventListener?.('sessionerror', (e) => diag(false, 'Session error: ' + (e.error?.message || e.error)));
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (!ok) { desktop(); return; } btn.disabled = false; btn.textContent = label; }).catch(desktop);
  let busy = false;
  const reset = () => { busy = false; showIntro(); btn.disabled = false; btn.textContent = label; };
  btn.onclick = () => {
    if (busy) return; busy = true; btn.textContent = 'entering\u2026'; iniciarAmbiente();
    const base = sm?.getSessionOptions?.() || {};
    // solo funciones que el Quest acepta en VR: XR Blocks añade 'unbounded', que en immersive-vr provoca NotSupportedError
    const optional = ['local-floor', 'bounded-floor', 'hand-tracking'];
    navigator.xr.requestSession('immersive-vr', { optionalFeatures: optional })
      .catch((err) => { console.warn('[xr] first request failed, retrying plain', err); renderer?.xr?.setReferenceSpaceType?.('local'); return navigator.xr.requestSession('immersive-vr'); })
      .then(async (session) => {
        session.addEventListener('end', () => { window.__tejido?.inp?.blur(); reset(); });
        if (sm?.onSessionStartedInternal) await sm.onSessionStartedInternal(session); else await renderer.xr.setSession(session);
        hideIntro(); diag(true, 'VR session started');
      })
      .catch((err) => { diag(false, `Could not enter VR: ${err?.name || ''} ${err?.message || err}`); btn.textContent = 'try again'; busy = false; });
  };
}
