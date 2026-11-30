// EL REENCANTAMIENTO — experiencia WebXR con XR Blocks (evolución de TEJIDO)
// Portal (ofrenda y colores, dentro de VR) · Acto 0 umbral · Acto I invocación · Acto II telar · Acto III lanzamiento · reinicio sin salir de VR
import * as THREE from 'three';
import * as xb from 'xrblocks';

/* ------------------------------------------------------------------ */
/* Sonido: pega aquí las URLs de tus archivos (mismo servidor).         */
/* Los "fondo_*" se reproducen en loop; el resto son eventos cortos.     */
/* ------------------------------------------------------------------ */
const SONIDOS = {
  fondo_umbral: null, fondo_invocacion: null, fondo_telar: null, fondo_mar: null,
  trazo: null, tecla: null, elemento_capturado: null, disolucion: null, pasada: null, nudo: null, agarre: null, lanzamiento: null, aterrizaje: null,
};
// El enredo de la primera versión queda disponible, pero el fondo ahora es la lluvia binaria.
const CONFIG = { enredo: false };

const BG = 0x050505;
const FONT = '"Red Hat Mono", ui-monospace, monospace';
const ELEMENTOS = ['agua', 'tierra', 'viento', 'fuego'];
const COLORES_DEF = ['#62c8c0', '#e4ac4e', '#7e92e2', '#e25c70'];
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
const toBits = (s) => Array.from(new TextEncoder().encode(s)).map((b) => b.toString(2).padStart(8, '0')).join('');
const FRASE_BITS = toBits(FRASE);

/* ---------------- estado del rito: ofrenda y paleta ---------------- */
const RITO = loadRito();
function loadRito() {
  try { const r = JSON.parse(localStorage.getItem(RITO_KEY) || 'null'); if (r && r.colores?.length === 4) return r; } catch (e) { /* nada */ }
  return { ofrenda: 'una semilla de silencio', colores: COLORES_DEF.slice() };
}
// colores que se recorren con el gatillo en el portal (el primero de cada fila es el de partida)
const PALETAS = [
  ['#62c8c0', '#3fa7d6', '#9be3c4', '#2f7f8f', '#bfe9ff'],
  ['#e4ac4e', '#c9783a', '#a6c46b', '#8a5a3c', '#f2d68a'],
  ['#7e92e2', '#b3a6f0', '#dfe6ee', '#5a6fb8', '#9fd1e8'],
  ['#e25c70', '#f08a4b', '#d64fb0', '#ff9e7a', '#b8324a'],
];
function applyRito(r) {
  RITO.ofrenda = (r.ofrenda || '').trim() || RITO.ofrenda; RITO.colores = r.colores?.length === 4 ? r.colores : RITO.colores;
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
const G = { SH1: 94, SH2: 95, SH3: 96, FULL: 97, HL: 98, D1: 99, D2: 100, VL: 101, DIAM: 102, STAR: 103, DOT: 104, RING: 105, KNOT: 106 };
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
  actx.strokeStyle = '#fff'; actx.lineWidth = 4; actx.lineCap = actx.lineJoin = 'round'; actx.beginPath();   // trazo más fino que en la v1 (6 → 4)
  pts.forEach(([x, y], i) => { const px = x0 + 32 + (x - cx) * s, py = y0 + 32 - (y - cy) * s; i ? actx.lineTo(px, py) : actx.moveTo(px, py); });
  actx.stroke(); atlasTex.needsUpdate = true;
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
      uniform float uTime, uViewH, uOp, uTop, uSpan; varying vec2 vCell; varying float vA;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
        float head=uTop-mod(uTime*par.x+par.y,uSpan); float d=position.y-head;
        float a = d < -.05 ? 0. : exp(-d/par.z); float hb=smoothstep(.3,0.,abs(d));
        float dist=-mv.z*.035; vA=(a*.7+hb*.9)*tone*uOp*(exp(-dist*dist)*.85+.15);
        gl_PointSize = vA<.01 ? 0. : min(size*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),120.);
        vCell=vec2(mod(glyph,${AG}.),floor(glyph/${AG}.)); }`,
    fragmentShader: `uniform sampler2D atlas; varying vec2 vCell; varying float vA; ${ATLAS_UV}
      void main(){ float a=texture2D(atlas,atlasUV(vCell,gl_PointCoord)).a; if(a<.3) discard; gl_FragColor=vec4(vec3(1.),vA*a); }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = -1;
  return pts;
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
    const sp = 0.3 + 0.03 * r, n = Math.ceil(TAU * r / sp), a0 = rng() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * TAU, rr = r + (rng() - .5) * sp * .6, x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = terrainH(x, z);
      const gx = terrainH(x + .5, z) - h, gz = terrainH(x, z + .5) - h;
      pos.push(x, 0, z); hh.push(h); sl.push(clamp((-gx * .6 + gz * .4) * 1.4 + .15, -1, 1)); nn.push(fbm(x * .09 + 3, z * .09, 2));
      gly.push(FRASE_BITS[(i + (r * 13 | 0)) % FRASE_BITS.length] === '1' ? G1 : G0); siz.push(sp * .66);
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
        float ang=th/6.2831+.5;
        vec3 pc=pal(ang*4.+aN*1.5+d*.03);
        vec3 col=mix(vec3(.9)*lit,pc*(.5+lit*.9),inside*.9)+rim*pc*.8;
        float dist=-mv.z*.018; float a=uOp*(exp(-dist*dist)*.92+.08)*(lit*.75+.25+inside*.35+rim*.8);
        vCol=vec4(col,a); vCell=vec2(mod(glyph,${AG}.),floor(glyph/${AG}.));
        gl_PointSize = a<.01 ? 0. : min(size*(1.+rim*.5)*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),90.); }`,
    fragmentShader: `uniform sampler2D atlas; varying vec2 vCell; varying vec4 vCol; ${ATLAS_UV}
      void main(){ float a=texture2D(atlas,atlasUV(vCell,gl_PointCoord)).a; if(a<.3) discard; gl_FragColor=vec4(vCol.rgb,vCol.a*a); }`,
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
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.255), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
  m.renderOrder = 12; m.userData.draw = (t) => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 512, 96);
    x.fillStyle = 'rgba(5,5,5,.55)'; x.beginPath(); x.roundRect(4, 14, 504, 68, 34); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.roundRect(26, 32, 30, 34, 9); x.stroke();   // gatillo
    x.beginPath(); x.moveTo(41, 38); x.lineTo(41, 52); x.stroke();
    x.fillStyle = '#f2f2f2'; x.font = `400 30px ${FONT}`; x.textBaseline = 'middle'; x.fillText(t, 74, 49); tex.needsUpdate = true;
  };
  m.userData.draw(text); return m;
}

/* ---------------- entidades elementales (hilos luminosos) ---------------- */
function entityGeometry(type, rng) {
  const P = [], T = [], S = [];
  const seg = (a, b, ta, tb, s) => { P.push(a.x, a.y, a.z, b.x, b.y, b.z); T.push(ta, tb); S.push(s, s); };
  if (type === 0) {        // agua: ondulaciones y filamentos fluidos
    for (let f = 0; f < 34; f++) {
      const ph = rng() * TAU, amp = .08 + rng() * .16, k = 2.2 + rng() * 1.6, yo = (rng() - .5) * .25, s = rng(); let prev = null;
      for (let i = 0; i <= 48; i++) {
        const t = i / 48, env = Math.pow(Math.sin(Math.PI * t), 1.4), x = (t - .5) * 1.5;
        const p = new V(x, yo * env + amp * env * Math.sin(k * t * TAU + ph), .14 * env * Math.cos(t * 9 + f));
        if (prev) seg(prev, p, (i - 1) / 48, t, s); prev = p;
      }
    }
  } else if (type === 1) { // tierra: ramificaciones y estructuras minerales
    const br = (p, d, l, depth) => {
      if (depth > 5 || l < .04) return;
      let q = p.clone(); const n = 3;
      for (let i = 0; i < n; i++) { d = d.clone().add(new V((rng() - .5) * .7, (rng() - .5) * .5, (rng() - .5) * .7)).normalize(); const r = q.clone().addScaledVector(d, l / n); seg(q, r, depth / 6, (depth + .3) / 6, rng()); q = r; }
      if (depth >= 3 && rng() < .35) {  // faceta mineral
        const c = q, m = 5, rr = .025 + rng() * .03, pts = [];
        for (let j = 0; j < m; j++) { const a = j / m * TAU; pts.push(c.clone().add(new V(Math.cos(a) * rr, Math.sin(a) * rr, (rng() - .5) * rr))); }
        for (let j = 0; j < m; j++) seg(pts[j], pts[(j + 1) % m], .9, .95, rng());
      }
      const k = 1 + (rng() < .7 ? 1 : 0) + (rng() < .25 ? 1 : 0);
      for (let i = 0; i < k; i++) br(q, d.clone().add(new V((rng() - .5) * 1.4, (rng() - .2) * .8, (rng() - .5) * 1.4)).normalize(), l * (.58 + rng() * .15), depth + 1);
    };
    for (let i = 0; i < 6; i++) br(new V(0, -.35, 0), new V((rng() - .5) * 1.2, 1, (rng() - .5) * 1.2).normalize(), .32 + rng() * .14, 0);
  } else if (type === 2) { // viento: corrientes y filamentos ligeros
    for (let f = 0; f < 30; f++) {
      let p = new V(-.75 + rng() * .2, (rng() - .5) * .7, (rng() - .5) * .6); const s = rng(); let prev = p.clone();
      for (let i = 1; i <= 40; i++) {
        const a = .35 * Math.sin(p.x * 3.5 + f * .4) + .5 * Math.sin(p.y * 4.5 + i * .05) - .1;
        p = p.clone().add(new V(Math.cos(a) * .038, Math.sin(a) * .03, .012 * Math.sin(i * .3 + f)));
        seg(prev, p, (i - 1) / 40, i / 40, s); prev = p;
      }
    }
  } else {                 // fuego: pulsaciones y expansión luminosa
    for (let f = 0; f < 52; f++) {
      const dir = new V(rng() - .5, rng() - .5, rng() - .5).normalize(), bend = new V(rng() - .5, rng() - .5, rng() - .5).multiplyScalar(.8);
      const L = .25 + rng() * .45, s = rng(); let prev = dir.clone().multiplyScalar(.06);
      for (let i = 1; i <= 22; i++) {
        const t = i / 22, p = dir.clone().add(bend.clone().multiplyScalar(t * t)).normalize().multiplyScalar(.06 + t * L);
        seg(prev, p, (i - 1) / 22, t, s); prev = p;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(S, 1));
  return g;
}
function entityMaterial(type, color) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uType: { value: type }, uColor: { value: color }, uOp: { value: 0 }, uHover: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aT; attribute float aSeed; uniform float uTime, uType, uOp, uHover; varying float vA;
      void main(){ vec3 p=position;
        if(uType<.5){ p.y+=sin(p.x*7.+uTime*1.6+aSeed*6.)*.045; p.z+=cos(p.x*5.+uTime*1.1+aSeed*4.)*.035; }
        else if(uType<1.5){ p*=1.+.03*sin(uTime*1.2+aSeed*3.); }
        else if(uType<2.5){ p.x+=sin(uTime*.9+aT*6.+aSeed*5.)*.07; p.y+=cos(uTime*.7+aT*5.+aSeed*3.)*.05; }
        else { float r=length(p); p*=1.+.16*sin(uTime*2.6-r*9.); }
        float g=pow(fract(aT*1.3-uTime*.35+aSeed),7.);
        vA=(.3+.7*g)*uOp*(1.+uHover*.8);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ gl_FragColor=vec4(uColor*(.65+vA*.6),vA); }`,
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
    this.sea = buildLandscape(this.rng); this.stage.add(this.sea);   // paisaje de 0 y 1 (se revela al lanzar)
    this.buildEntities();
    this.orbit = new THREE.Group(); this.add(this.orbit);          // elementos capturados que acompañan
    this.loom = new THREE.Group(); this.loom.visible = false; this.stage.add(this.loom);
    this.buildLoom();
    this.buildUI(); this.buildStroke(); this.buildUmbral();
    this.buildMotes(); this.buildPortal();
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
      const label = makeLabel(`invocar ${ELEMENTOS[k]}`); this.add(label);
      const e = { k, pos, obj, mat, idx, got: false, label, spin: 0.22 + k * 0.05, hover: 0 };
      this.beacons.push(e); this.entities.push(e);
    });
    this.coreCloud.flush();
    // un solo hilo sube y baja atravesando cada elemento y los une entre sí
    this.webN = 4 * 64; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.webN * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.webN * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(this.webN).map((_, i) => i / this.webN), 1));
    this.web = new THREE.Line(g, threadMaterial()); this.web.frustumCulled = false; this.web.visible = false; this.add(this.web);
    this.web2 = new THREE.Line(g, this.web.material); this.web2.frustumCulled = false; this.web2.position.set(0.012, 0, 0.012); this.web.add(this.web2);
  }
  updateWeb(op) {
    const P = this.web.geometry.attributes.position, C = this.web.geometry.attributes.color, c = this.c3;
    const pts = this.entities.map((e) => e.obj.getWorldPosition(new V()));
    let i = 0;
    for (let k = 0; k < 4; k++) {
      const a = pts[k], b = pts[(k + 1) % 4], up = k % 2 === 0;           // alterna: baja por uno, sube por el siguiente
      const yA = up ? a.y + 6 : a.y - 4, yB = up ? b.y + 6 : b.y - 4;
      for (let j = 0; j < 64; j++, i++) {
        const t = j / 63; let x, y, z;
        if (t < .3) { const u = t / .3; x = a.x; z = a.z; y = THREE.MathUtils.lerp(a.y, yA, ease(u)); }            // atraviesa al elemento en vertical
        else if (t < .7) { const u = (t - .3) / .4; x = THREE.MathUtils.lerp(a.x, b.x, u); z = THREE.MathUtils.lerp(a.z, b.z, u); y = THREE.MathUtils.lerp(yA, yB, u) + (up ? 1 : -1) * Math.sin(u * Math.PI) * 1.2; }
        else { const u = (t - .7) / .3; x = b.x; z = b.z; y = THREE.MathUtils.lerp(yB, b.y, ease(u)); }
        P.setXYZ(i, x, y, z); c.copy(THREAD[k]).lerp(THREAD[(k + 1) % 4], t); C.setXYZ(i, c.r, c.g, c.b);
      }
    }
    P.needsUpdate = C.needsUpdate = true; this.web.material.uniforms.uOp.value = op;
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
        void main(){ if(vG>uGrow) discard; float tip=smoothstep(uGrow-.06,uGrow,vG); gl_FragColor=vec4(mix(vC,uBg,vF)+tip*.6,uOp*uFade*(1.+tip)); }`,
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
    this.strokeLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: 1, depthTest: false }));
    this.strokeLine.renderOrder = 8; this.strokeLine.frustumCulled = false; this.add(this.strokeLine);
    this.strokeFade = 0;
  }
  buildUmbral() {
    this.cursor = new GlyphCloud(1, { fogK: 0 }); this.add(this.cursor.obj);
    this.cursor.push(0, 1.5, -2, gi('_'), LANA, 0.22, 1); this.cursor.flush();
  }
  showTitle(text, dur = 6, delay = 0) { this.showText(this.title, text, dur, delay, `italic 300 34px ${FONT}`, '#ececec'); }
  showLow(text, dur = 6, delay = 0) { this.showText(this.low, text, dur, delay, `300 30px ${FONT}`, '#cfcfcf'); }
  showText(pl, text, dur, delay, font, color) {
    const U = pl.userData; U.t = 0; U.dur = dur; U.delay = delay;
    if (text !== U.text) {
      U.text = text; const c = U.c.getContext('2d'); c.clearRect(0, 0, 1400, 140);
      c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font;
      const t = text.length > 70 ? text.slice(0, 69) + '…' : text; c.fillText(t, 700, 70); U.tex.needsUpdate = true;
    }
  }

  /* ---------- portal: la ofrenda y los colores se piden dentro de VR ---------- */
  buildPortal() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 800;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.portal = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
    this.portal.renderOrder = 13; this.add(this.portal);
    this.pDot = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }));
    this.pDot.renderOrder = 14; this.add(this.pDot);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.pRay = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthTest: false }));
    this.pRay.renderOrder = 14; this.pRay.frustumCulled = false; this.add(this.pRay);
    this.raycaster = new THREE.Raycaster();
    const cols = RITO.colores.map((h, i) => Math.max(0, PALETAS[i].indexOf(h)));
    this.P = { c, tex, step: 1, text: '', hover: null, rects: [], op: 0, show: true, closing: false, cols, blink: 0, caret: true, dirty: true, flash: null, yaw: 0, anchor: new V(0, 1.6, 0) };
    this.layoutPortal();
  }
  layoutPortal() {
    const P = this.P, R = P.rects = [];
    if (P.step === 1) {
      const KW = 76, KH = 62, GAP = 8, x0 = (1024 - (10 * KW + 9 * GAP)) / 2;
      const filas = ['qwertyuiop', 'asdfghjklñ', ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '⌫'], ['á', 'é', 'í', 'ó', 'ú', '¿', '?', ' ']];
      filas.forEach((f, j) => { let i = 0; for (const ch of f) {
        const w = ch === ' ' ? 3 * KW + 2 * GAP : KW;
        R.push({ id: ch, x: x0 + i * (KW + GAP), y: 372 + j * (KH + GAP), w, h: KH, kind: 'key', label: ch === ' ' ? 'espacio' : ch }); i++; } });
      R.push({ id: 'entregar', x: 302, y: 668, w: 420, h: 66, kind: 'btn', label: 'Entregar la ofrenda' });
    } else {
      for (let i = 0; i < 4; i++) R.push({ id: 'orb' + i, x: 512 + (i - 1.5) * 210 - 70, y: 300, w: 140, h: 190, kind: 'orb', i });
      R.push({ id: 'iniciar', x: 332, y: 600, w: 360, h: 66, kind: 'btn', label: 'Iniciar el rito' });
      R.push({ id: 'volver', x: 362, y: 690, w: 300, h: 50, kind: 'link', label: 'volver a la ofrenda' });
    }
    P.dirty = true;
  }
  drawPortal() {
    const P = this.P, x = P.c.getContext('2d'); P.dirty = false;
    x.clearRect(0, 0, 1024, 800);
    const g = x.createRadialGradient(512, 160, 40, 512, 400, 620); g.addColorStop(0, 'rgba(40,40,44,.9)'); g.addColorStop(1, 'rgba(10,10,12,.94)');
    x.fillStyle = g; x.beginPath(); x.roundRect(8, 8, 1008, 784, [150, 170, 140, 160]); x.fill();
    x.strokeStyle = 'rgba(236,236,236,.22)'; x.lineWidth = 2; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const wrap = (t, y, font, color, maxW, lh) => { x.font = font; x.fillStyle = color; const ws = t.split(' '); let line = '', yy = y;
      for (const w of ws) { const tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > maxW && line) { x.fillText(line, 512, yy); line = w; yy += lh; } else line = tt; }
      if (line) x.fillText(line, 512, yy); return yy; };
    if (P.step === 1) {
      x.font = `300 52px ${FONT}`; x.fillStyle = '#ececec'; x.fillText('El reencantamiento', 512, 70);
      wrap('El rito de los símbolos para dejar en la web el reencantamiento de un cosmos que merece invocar la sabiduría.', 122, `italic 300 21px ${FONT}`, '#d6d6d6', 880, 28);
      x.font = `italic 300 29px ${FONT}`; x.fillStyle = '#ffffff'; x.fillText('¿Puede la web ser un espíritu de la naturaleza?', 512, 214);
      x.textAlign = 'left'; x.font = `300 17px ${FONT}`; x.fillStyle = '#9a9a9a'; x.fillText('tu ofrenda', 112, 262);
      const shown = P.text || '', caret = P.caret ? '▏' : ' ';
      x.font = `300 28px ${FONT}`; let t = shown; while (t && x.measureText(t + caret).width > 790) t = t.slice(1);
      if (shown) { x.fillStyle = '#ffffff'; x.fillText((t !== shown ? '…' : '') + t + caret, 112, 304); }
      else { x.fillStyle = '#6c6c6c'; x.fillText('¿qué le entregarías?', 112, 304); x.fillStyle = '#ffffff'; x.fillText(caret, 112, 304); }
      x.fillStyle = 'rgba(236,236,236,.5)'; x.fillRect(112, 332, 800, 2); x.textAlign = 'center';
    } else {
      wrap(`«${RITO.ofrenda}»`, 96, `italic 300 26px ${FONT}`, '#bdbdbd', 820, 34);
      x.font = `300 34px ${FONT}`; x.fillStyle = '#ececec'; x.fillText('Los cuatro colores del rito', 512, 196);
      x.font = `300 19px ${FONT}`; x.fillStyle = '#9a9a9a'; x.fillText('teñirán los elementos, el telar y la red', 512, 236);
      x.fillText('apunta a un color y presiona el gatillo para cambiarlo', 512, 548);
    }
    for (const b of P.rects) {
      const hov = P.hover === b.id, fl = P.flash && P.flash.id === b.id;
      if (b.kind === 'key') {
        x.fillStyle = fl ? 'rgba(236,236,236,.45)' : hov ? 'rgba(236,236,236,.2)' : 'rgba(236,236,236,.04)';
        x.beginPath(); x.roundRect(b.x, b.y, b.w, b.h, 14); x.fill();
        x.strokeStyle = hov ? 'rgba(255,255,255,.85)' : 'rgba(236,236,236,.28)'; x.lineWidth = 2; x.stroke();
        x.fillStyle = '#f0f0f0'; x.font = `400 ${b.id === ' ' ? 22 : 28}px ${FONT}`; x.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
      } else if (b.kind === 'btn') {
        const off = b.id === 'entregar' && !P.text.trim();
        x.fillStyle = off ? '#2a2a2a' : hov ? '#ffffff' : '#dcdcdc'; x.beginPath(); x.roundRect(b.x, b.y, b.w, b.h, 33); x.fill();
        if (hov && !off) { x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.roundRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 39); x.stroke(); }
        x.fillStyle = off ? '#8a8a8a' : '#0a0a0a'; x.font = `400 26px ${FONT}`; x.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
      } else if (b.kind === 'link') {
        x.fillStyle = hov ? '#ffffff' : '#9a9a9a'; x.font = `300 21px ${FONT}`; x.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
      } else if (b.kind === 'orb') {
        const col = PALETAS[b.i][P.cols[b.i]], cx = b.x + b.w / 2, cy = b.y + 66;
        x.save(); x.shadowColor = col; x.shadowBlur = hov ? 48 : 26; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, hov ? 60 : 54, 0, TAU); x.fill(); x.restore();
        x.strokeStyle = hov ? '#ffffff' : 'rgba(236,236,236,.3)'; x.lineWidth = hov ? 3 : 2; x.beginPath(); x.arc(cx, cy, 66, 0, TAU); x.stroke();
        x.fillStyle = hov ? '#ffffff' : '#9a9a9a'; x.font = `300 21px ${FONT}`; x.fillText(ELEMENTOS[b.i], cx, b.y + 168);
      }
    }
    P.tex.needsUpdate = true;
  }
  openPortal() {   // vuelve a la primera pantalla del ciclo, sin la ofrenda anterior
    const P = this.P; this.act = -1; this.actT = 0;
    P.step = 1; P.text = ''; P.hover = null; P.show = true; P.closing = false; P.flash = null;
    this.layoutPortal(); this.placePortal(); this.cursor.obj.visible = false;
    this.hudText = ''; this.setHud(); sonar('fondo_umbral', true);
  }
  placePortal() {
    const P = this.P; P.yaw = this.headYaw(); this.head(P.anchor);
  }
  portalHit(c) {
    c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q);
    this.raycaster.set(this.tmp, new V(0, 0, -1).applyQuaternion(this.q));
    const hit = this.raycaster.intersectObject(this.portal, false)[0]; if (!hit || !hit.uv) return null;
    const px = hit.uv.x * 1024, py = (1 - hit.uv.y) * 800;
    const b = this.P.rects.find((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    return { point: hit.point, id: b ? b.id : null };
  }
  portalPress(id) {
    const P = this.P; if (!id || P.closing) return;
    P.flash = { id, t: 0.18 }; P.dirty = true; sonar('tecla');
    if (P.step === 1) {
      if (id === 'entregar') { if (P.text.trim()) { RITO.ofrenda = P.text.trim(); P.step = 2; this.layoutPortal(); } return; }
      if (id === '⌫') P.text = P.text.slice(0, -1);
      else if (P.text.length < 80) P.text += id;
    } else {
      if (id === 'volver') { P.step = 1; this.layoutPortal(); return; }
      if (id === 'iniciar') { this.confirmPortal(); return; }
      if (id.startsWith('orb')) { const i = +id[3]; P.cols[i] = (P.cols[i] + 1) % PALETAS[i].length; THREAD[i].set(PALETAS[i][P.cols[i]]); }
    }
  }
  portalKey(e) {
    const P = this.P; if (!P.show || P.closing) return;
    if (P.step === 1) {
      if (e.key === 'Enter') this.portalPress('entregar');
      else if (e.key === 'Backspace') this.portalPress('⌫');
      else if (e.key.length === 1) this.portalPress(e.key);
      else return;
    } else if (e.key === 'Enter') this.portalPress('iniciar');
    else return;
    e.preventDefault();
  }
  confirmPortal() {
    const P = this.P;
    applyRito({ ofrenda: P.text.trim(), colores: P.cols.map((j, i) => PALETAS[i][j]) });
    P.closing = true; P.hover = null;
  }
  beginUmbral() {
    this.P.show = false; this.act = 0; this.actT = 0; this.cursor.obj.visible = true;
    this.hudText = ''; this.setHud(); this.showLow(`«${RITO.ofrenda}»`, 7, 1.2);
  }
  updatePortal(dt, h) {
    const P = this.P;
    const target = P.show && !P.closing ? 1 : 0;
    P.op += (target - P.op) * Math.min(1, dt * 4);
    if (P.closing && P.op < 0.02) { P.op = 0; P.closing = false; this.beginUmbral(); }
    this.portal.material.opacity = P.op; this.portal.visible = P.op > 0.01;
    this.pDot.visible = this.pRay.visible = false;
    if (!this.portal.visible) return;
    // acompaña a quien mira si se gira demasiado
    const dy = wrapPI(this.headYaw() - P.yaw); if (Math.abs(dy) > 0.9) P.yaw += dy * Math.min(1, dt * 1.6);
    P.anchor.lerp(h, Math.min(1, dt * 1.2));
    this.portal.position.set(P.anchor.x - Math.sin(P.yaw) * 1.25, P.anchor.y - 0.12, P.anchor.z - Math.cos(P.yaw) * 1.25);
    this.portal.lookAt(P.anchor.x, P.anchor.y - 0.05, P.anchor.z); this.portal.updateMatrixWorld();
    let hover = null, hitC = null, hitP = null;
    if (!P.closing) for (const c of xb.input?.controllers || []) { if (!c) continue; const r = this.portalHit(c); if (r) { hitC = c; hitP = r.point; if (r.id) hover = r.id; } }
    if (hover !== P.hover) { P.hover = hover; P.dirty = true; }
    if (hitP) {
      this.pDot.visible = this.pRay.visible = true; this.pDot.position.copy(hitP);
      const a = this.pRay.geometry.attributes.position, o = hitC.getWorldPosition(new V());
      a.setXYZ(0, o.x, o.y, o.z); a.setXYZ(1, hitP.x, hitP.y, hitP.z); a.needsUpdate = true;
    }
    P.blink += dt; if (P.blink > 0.53) { P.blink = 0; P.caret = !P.caret; if (P.step === 1) P.dirty = true; }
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
    if (this.loom.visible) this.loom.updateMatrix();
    for (let i = 0; i < M.n; i++) {
      const s = this.mState[i], i3 = i * 3; if (s === 3) continue;
      this.mT[i] += dt; const T = this.mT[i];
      if (s === 0 || s === 1) {
        if (s === 0) { const dr = Math.exp(-1.5 * dt); v[i3] *= dr; v[i3 + 1] *= dr; v[i3 + 2] *= dr; if (T > 1.5) this.mState[i] = 1; }
        else { const dr = Math.exp(-0.8 * dt); v[i3] *= dr; v[i3 + 2] *= dr; v[i3 + 1] += (-this.mFall[i] - v[i3 + 1]) * Math.min(1, dt * 0.8); }
        p[i3] += v[i3] * dt; p[i3 + 1] += v[i3 + 1] * dt; p[i3 + 2] += v[i3 + 2] * dt;
        if (p[i3 + 1] < hl.y - 3.2) p[i3 + 1] += 11;                 // vuelve a caer desde arriba, como la lluvia
        const w = Math.min(1, T / 2.2); col.copy(THREAD[this.mK[i]]).lerp(BLANCO, w);
        M.gly[i] = FRASE_BITS[(i * 7 + Math.floor(T * 2.5)) % FRASE_BITS.length] === '1' ? G1 : G0;
        M.col[i * 4] = col.r; M.col[i * 4 + 1] = col.g; M.col[i * 4 + 2] = col.b; M.col[i * 4 + 3] = 1 - w * 0.25;
        M.siz[i] = 0.07;
      } else if (s === 2) {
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
      else if (k === 3) W.gly[i] = TILE0 + ((this.rng() * NTILES) | 0);
      else continue;
      W.dirty = true;
    }
  }

  /* ---------- reinicio dentro de VR ---------- */
  beginRestart() { if (!this.restarting) { this.restarting = { t: 0, reset: false }; sonar('trazo'); } }
  updateRestart(dt) {
    const R = this.restarting; R.t += dt;
    if (!R.reset) { this.veil.material.opacity = Math.min(1, Math.max(this.veil.material.opacity, R.t / 1.0)); if (R.t > 1.1) { R.reset = true; this.resetAll(); this.openPortal(); R.t = 0; } }
    else { this.veil.material.opacity = Math.max(0, 1 - R.t / 1.4); if (R.t > 1.4) this.restarting = null; }
  }
  resetAll() {
    this.grab = null; this.flight = null; this.strokeOn = null; this.pull = null; this.weaveHand = null;
    this.row = 0; this.phase = 'trazar'; this.rows = []; this.recovered = 0; this.toLoomAt = 0; this.emergeEnd = 0; this.restartHint = false;
    this.firstSign = null; this.landPos = null; this.hand = { dy: 0, rf: 1, tw: 0 };
    // telar
    this.loom.visible = false; this.loom.position.set(0, 0, 0); this.loom.quaternion.identity(); this.loom.scale.setScalar(1);
    this.warp.material.uniforms.uGrow.value = 0; this.weftAlpha = 0; this.weft.mat.uniforms.uScale.value = 1;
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
    this.far.visible = false; this.web.visible = false; this.web.material.uniforms.uOp.value = 0;
    this.motes.n = 0; this.motes.dirty = true; this.motes.flush();
    // paisaje
    const su = this.sea.material.uniforms; this.sea.visible = false; su.uOp.value = 0; su.uSpread.value = 0;
    for (const k of ['currents', 'prev']) { const o = this[k]; if (o) { this.stage.remove(o.obj); o.obj.geometry.dispose(); o.mat.dispose(); this[k] = null; } }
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
    if (this.act === 0 || (this.act === 2 && this.phase === 'trazar')) this.beginStroke(c);
    if (this.act === 3 && this.phase === 'listo') this.beginGrab(c);
    if (this.act === 4 || (this.act === 3 && this.phase === 'reposo' && this.restartHint)) this.beginRestart();
  }
  selectEntity(e) {   // atraído: se acerca a quien lo invoca y luego se desintegra
    e.got = true;
    e.travel = { from: e.obj.position.clone(), fromS: e.obj.scale.x, t: 0, side: this.rng() < .5 ? -1 : 1 };
    sonar('elemento_capturado');
  }
  elemTarget(k) { return this.loomCenter.clone().add(loomPoint(k * TAU / 4, ELEM_LAT, LOOM_R)); }
  onSelectEnd(event) {
    if (this.pull && (!event.source || event.source.controller === this.pull.c)) this.pull = null;
    if (this.strokeOn && (!event.source || event.source.controller === this.strokeOn.c)) this.endStroke();
    if (this.grab && (!event.source || event.source.controller === this.grab.c)) this.launch();
  }
  beginStroke(c) {
    const camQ = xb.camera.getWorldQuaternion(new THREE.Quaternion());
    this.strokeOn = { c, pts3: [], right: new V(1, 0, 0).applyQuaternion(camQ), up: new V(0, 1, 0).applyQuaternion(camQ) };
    this.weaveHand = c;
    this.strokeLine.geometry.setDrawRange(0, 0); this.strokeLine.material.opacity = 1; this.strokeFade = 0;
    sonar('trazo');
  }
  sampleStroke() {
    const S = this.strokeOn; if (!S) return;
    const p = this.rayPoint(S.c, 1.1, new V());
    const last = S.pts3[S.pts3.length - 1];
    if (!last || p.distanceTo(last) > 0.006) {
      if (S.pts3.length >= 600) return;
      S.pts3.push(p); const a = this.strokeLine.geometry.attributes.position;
      a.setXYZ(S.pts3.length - 1, p.x, p.y, p.z); a.needsUpdate = true; this.strokeLine.geometry.setDrawRange(0, S.pts3.length);
      this.lastActivity = this.t;
    }
  }
  endStroke() {
    const S = this.strokeOn; this.strokeOn = null; this.strokeFade = 0.001;
    if (!S || S.pts3.length < 8) return;
    const raw = S.pts3.map((p) => [p.dot(S.right), p.dot(S.up)]);
    let len = 0; for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    if (len < 0.08) return;
    this.strokeCenter = S.pts3.reduce((a, p) => a.add(p), new V()).divideScalar(S.pts3.length);
    const tr = translateStroke(raw);
    if (this.act === 0) { this.firstSign = tr; this.goAct(1); return; }
    if (this.act === 2) this.startPasada(tr);
  }
  /* ---------- actos ---------- */
  goAct(n) {
    this.act = n; this.actT = 0;
    if (n === 1) {
      this.loomCenter = this.stage.worldToLocal(this.head(new V()));   // aquí se tejerá
      this.far.visible = true; this.cursor.obj.visible = false; this.recovered = 0; this.toLoomAt = 0; sonar('fondo_invocacion', true);
      this.showTitle('Invoca los elementos del firmamento de la web que te acompañan en este rito.', 4.5);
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
      this.showTitle('Teje símbolos que acompañen el entretejido del reencantamiento de Internet.', 5);
    }
    if (n === 3) {
      this.phase = 'listo'; this.weft.siz[this.shuttleIdx] = 0; this.weft.dirty = true;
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

  startPasada(tr) {
    const slot = SLOT0 + (this.row % NSLOTS); drawStrokeGlyph(slot, tr.pts);
    const rows = automaton(tr.seed, tr.rule, SUB);
    this.rows.push({ seed: tr.seed, rule: tr.rule, slot, rows, corners: tr.corners, code: tr.codes.join(''), placed: new Array(COLS).fill(null), order: 0 });
    // etapas: 1 el signo se condensa · 2 viaja a su hilera · 3 aparece su código · 4 se teje
    this.phase = 'consagrar'; this.consT = 0; this.codeShown = false;
    const c = this.strokeCenter || this.head(new V()).add(new V(0, 0, -1));
    this.sigilFrom = c.clone(); this.sigilSlot = slot;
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
      else if (on) { g = TILE0 + ((k * 7 + s * 3 + r * 11) % NTILES); threadColor(k / 18 + r * .7, col); kind = 3; }
      else { g = (k + s) % 2 ? G1 : G0; col.copy(LANA); a = 0.45; size = 0.19; kind = 2; }
      p.set(i, v.x, v.y, v.z, g, col, size, a); this.cellKind[i] = kind;
      p.flw[i] = on ? (H.order / COLS) + r * .33 + s * .015 + 0.001 : 0;
    }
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
    this.khipu.visible = false; this.phase = 'agarrado'; sonar('agarre'); this.setHud();
  }
  updateGrab(dt) {
    const G_ = this.grab, c = G_.c;
    const cp = c.getWorldPosition(new V()), cq = c.getWorldQuaternion(new THREE.Quaternion());
    G_.hist.push({ t: this.t, p: cp.clone() }); while (G_.hist.length > 10) G_.hist.shift();
    const target = cp.clone().add(new V(0, 0, -0.5).applyQuaternion(cq));
    const u = Math.min(1, (this.t - G_.t0) / 1.2), k = u * u * u * (u * (u * 6 - 15) + 10);   // se pliega a la mano sin saltos
    const lp = this.stage.worldToLocal(target.clone());
    this.loom.position.lerp(lp, 1 - Math.exp(-dt * (2 + 10 * k)));
    const sq = this.stage.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(cq);
    this.loom.quaternion.slerp(sq, 1 - Math.exp(-dt * 5));
    this.loom.scale.setScalar(THREE.MathUtils.lerp(G_.startScale, 0.1, k));
  }
  launch() {   // una sola curva continua: sale con el impulso de la mano, se eleva y cae sobre las montañas
    const G_ = this.grab; this.grab = null; if (!G_) return;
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
    this.showLow(`«${RITO.ofrenda}» viaja por la red`, 7, 3);
  }
  buildCurrents() {   // los hilos del telar recorren el relieve: suben laderas, cruzan valles
    const n = 46, per = 90, bits = toBits(RITO.ofrenda || ' '), rng = mulberry32(9), base = this.sea.position;
    this.currents = new GlyphCloud(n * per, { fogK: 0.02 }); this.stage.add(this.currents.obj);
    const c0 = this.landPos; this.currentData = []; this.userXZ = this.stage.worldToLocal(this.head(new V()));
    let bi = 0;
    for (let s = 0; s < n; s++) {
      let a = s / n * TAU + rng() * .3, x = c0.x + Math.cos(a) * 2, z = c0.z + Math.sin(a) * 2;
      const col = threadColor(s / n * 4 + rng(), new THREE.Color()), pace = 0.7 + rng() * 1.1;
      for (let j = 0; j < per; j++) {
        a += .3 * Math.sin(j * .11 + s * 1.7) + (rng() - .5) * .22;
        x += Math.cos(a) * .55; z += Math.sin(a) * .55;
        if (Math.hypot(x - this.userXZ.x, z - this.userXZ.z) < 3.5) continue;
        const y = base.y + terrainH(x - base.x, z - base.z) + 0.32;
        const i = this.currents.push(x, y, z, bits[bi++ % bits.length] === '1' ? G1 : G0, col, 0, 1);
        this.currents.flw[i] = j / per + s * .17 + .001;
        this.currentData.push(Math.hypot(x - c0.x, z - c0.z) * pace + rng() * 1.5);
      }
    }
    this.currents.flush();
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
    if (this.act === 0) lines.push('El reencantamiento', 'traza un signo en el aire para comenzar');
    if (this.act === 2) {
      if (this.phase === 'trazar') lines.push(`El telar · hilera ${Math.min(this.row + 1, NROWS)} de ${NROWS}`, 'traza un signo: será la regla de la hilera');
      if (this.phase === 'girar') lines.push(`El telar · hilera ${this.row + 1} de ${NROWS}`, 'gira una vuelta completa; tu mano guía el tejido');
    }
    if (this.act === 3) {
      if (this.phase === 'listo') lines.push('El lanzamiento', 'agarra el telar con el gatillo, oriéntalo y suéltalo');
      if (this.phase === 'agarrado') lines.push('El lanzamiento', 'suelta el gatillo para lanzarlo');
      if (this.phase === 'reposo' && this.restartHint) lines.push('Tu telar se extiende por la red', 'gatillo: volver a empezar');
    }
    if (this.act === 4) lines.push('Tu huella queda en el cosmos de Internet', 'gatillo: volver a empezar');
    const txt = lines.join('\n'); if (txt === this.hudText) return; this.hudText = txt;
    if (!lines.length) { this.hudAge = 99; return; }
    const c = this.hudC.getContext('2d'); c.clearRect(0, 0, 1024, 300);
    c.fillStyle = 'rgba(5,5,5,0.62)'; c.beginPath(); c.roundRect(0, 60, 1024, 170, 40); c.fill();
    c.textAlign = 'center';
    c.fillStyle = '#f0f0f0'; c.font = `400 38px ${FONT}`; c.fillText(lines[0], 512, 128);
    c.font = `300 28px ${FONT}`; c.fillStyle = '#c4c4c4'; c.fillText(lines[1] || '', 512, 182);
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
    this.rain.material.uniforms.uOp.value = Math.min(0.7, this.t / 4);

    const pres = !!xb.core?.renderer?.xr?.isPresenting;
    if (pres && !this.wasPresenting && this.act === -1) this.placePortal();   // al entrar en VR aparece la ventana de la ofrenda
    this.wasPresenting = pres;
    this.updatePortal(dt, h);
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
    this.updateRing(h); this.updateHudPose(h, dt);
    this.veil.position.copy(h);
    for (const c of [this.coreCloud, this.weft, this.ring, this.edge, this.currents, this.motes]) c?.flush();
  }
  updateTitle(dt, h) {
    this.hudAge = (this.hudAge ?? 99) + dt; const A = this.hudAge;
    const op = A < .7 ? A / .7 : A < 5.5 ? 1 : Math.max(0, 1 - (A - 5.5) / 1.6);
    this.hud.material.opacity = op * 0.95; this.hud.visible = op > 0.01;
    for (const [pl, y, d] of [[this.title, 0.28, 2.2], [this.low, -0.36, 2.0]]) {
      const T = pl.userData.t; if (T === undefined || T < 0) continue;
      const nt = pl.userData.t = T + dt, D = pl.userData.dur, del = pl.userData.delay || 0, u = nt - del;
      pl.material.opacity = u < 0 ? 0 : u < 1 ? u : u > D - 1.4 ? Math.max(0, (D - u) / 1.4) : 1;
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
    for (const c of xb.input?.controllers || []) { const a = c && this.aimedEntity(c); if (a) aimed = a; }
    for (const e of this.entities) {
      const u = e.mat.uniforms;
      if (!e.got) {      // los que esperan siguen girando
        e.obj.rotation.y += dt * e.spin; e.obj.rotation.x = 0.15 * Math.sin(this.t * 0.4 + e.k);
        u.uOp.value = vis; u.uHover.value += ((e === aimed ? 1 : 0) - u.uHover.value) * Math.min(1, dt * 6);
      } else if (e.travel) {   // atracción: empieza lento y acelera hacia quien lo invoca, en espiral
        const T = e.travel; T.t += dt / 2.6; const uu = Math.min(1, T.t), k = 1 - Math.cos(uu * Math.PI / 2);
        const yaw = this.headYaw(), to = this.far.worldToLocal(new V(h.x - Math.sin(yaw) * 0.95, h.y - 0.15, h.z - Math.cos(yaw) * 0.95));
        const sw = Math.sin(uu * Math.PI) * 0.7 * T.side, ang = uu * Math.PI * 2.5;
        e.obj.position.copy(T.from).lerp(to, k).add(this.tmp.set(Math.cos(ang) * sw, Math.sin(ang) * sw * 0.5, Math.sin(ang) * sw));
        e.obj.scale.setScalar(THREE.MathUtils.lerp(T.fromS, 0.42, k));
        e.obj.rotation.y += dt * (0.6 + uu * 7); e.obj.rotation.x += dt * uu * 2;
        u.uOp.value = 1; u.uHover.value += (1 - u.uHover.value) * Math.min(1, dt * 2);
        if (T.t >= 1) { e.travel = null; this.dissolve(e); }
      }
      // indicación contextual sobre el objeto apuntado
      const show = !e.got && e === aimed && vis > 0.5 ? 1 : 0, L = e.label;
      L.material.opacity += (show - L.material.opacity) * Math.min(1, dt * 8); L.visible = L.material.opacity > 0.01;
      if (L.visible) { const w = e.obj.getWorldPosition(new V()); L.position.set(w.x, w.y + 1.25, w.z); L.lookAt(h.x, w.y + 1.25, h.z); }
      this.coreCloud.set(e.idx, 0, 0, 0, G.DOT, THREAD[e.k], 0, 0);
    }
    const alive = this.entities.filter((e) => !e.got).length;        // el hilo se apaga a medida que los elementos se entregan
    this.webOp = (this.webOp ?? 0) + (vis * 0.9 * alive / 4 - (this.webOp ?? 0)) * Math.min(1, dt * 2);
    this.web.visible = this.webOp > 0.01; if (this.web.visible) this.updateWeb(this.webOp);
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
    if (this.web.visible) { const o = Math.max(0, this.web.material.uniforms.uOp.value - dt / 3); this.updateWeb(o); this.web.visible = o > 0; }
    // el telar se desplaza de abajo hacia arriba: cada hilera nueva sube hasta quedar frente a la vista
    const hl = this.stage.worldToLocal(h.clone()), L = this.loom.position;
    L.y += (this.rowTargetY(this.row, hl) - L.y) * (1 - Math.exp(-dt * 0.9));
    const kx = 1 - Math.exp(-dt * 0.4); L.x += (hl.x - L.x) * kx; L.z += (hl.z - L.z) * kx;
    if (this.phase === 'emerger' && this.t > this.emergeEnd) {
      this.phase = 'trazar'; this.lastActivity = this.t; this.setHud();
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
  updateConsagrar(dt, h) {   // el signo se condensa, viaja a su hilera y deja ver su código, en momentos distintos
    this.consT += dt; const T = this.consT, R = this.rows[this.row];
    const y = this.relYaw(), target = this.loom.localToWorld(loomPoint(y, ROW_LAT[this.row], LOOM_R * 0.96));
    let p, size;
    if (T < 1.1) { p = this.sigilFrom.clone(); size = THREE.MathUtils.lerp(0.12, 0.42, ease(T / 1.1)); }
    else { const u = ease(Math.min(1, (T - 1.1) / 1.5)); p = this.sigilFrom.clone().lerp(target, u); p.y += Math.sin(u * Math.PI) * 0.4; size = THREE.MathUtils.lerp(0.42, 0.3, u); }
    this.sigil.set(0, p.x, p.y, p.z, this.sigilSlot, LANA, size, 1); this.sigil.flush();
    if (T > 2.7 && !this.codeShown) { this.codeShown = true; this.showLow(`regla ${R.rule} · ${R.code.slice(0, 16)}`, 3.4); }
    if (T > 3.3) {
      this.sigil.set(0, 0, 0, 0, this.sigilSlot, LANA, 0, 0); this.sigil.flush();
      this.phase = 'girar'; this.swept = 0; this.lastYaw = this.relYaw(); this.startYaw = this.lastYaw; this.lastActivity = this.t; this.setHud();
    }
  }
  updateLanzamiento(dt, h) {
    if (this.grab) this.updateGrab(dt);
    if (this.flight) this.updateFlight(dt);
    this.weft.mat.uniforms.uScale.value = Math.max(0.1, this.loom.scale.x);
    const su = this.sea.material.uniforms;
    if (this.sea.visible) su.uOp.value = Math.min(1, su.uOp.value + dt / 3);
    if (this.phase === 'reposo') {
      const T = this.t - this.landT, e = ease(Math.min(1, T / 8));
      this.loom.quaternion.copy(this.landQ).slerp(new THREE.Quaternion(), ease(Math.min(1, T / 2.5)));
      this.loom.scale.set(THREE.MathUtils.lerp(this.landS.x, 2.6, e), THREE.MathUtils.lerp(this.landS.y, 0.12, e), THREE.MathUtils.lerp(this.landS.z, 2.6, e));
      const g = Math.min(1, T / 30);
      su.uSpread.value = 95 * (g * g * (3 - 2 * g)) * (1 + 0.04 * Math.sin(T * 0.9));   // la red se propaga, respirando
      if (!this.restartHint && T > 10) { this.restartHint = true; this.setHud(); }
      if (this.currents) {
        const reach = su.uSpread.value * 0.62 + 2;
        for (let i = 0; i < this.currents.n; i++) this.currents.siz[i] = this.currentData[i] < reach ? 0.36 : 0;
        this.currents.dirty = true;
      }
      if (this.act === 3 && T > 34) this.goAct(4);
    } else if (this.phase === 'listo') {   // la esfera se centra alrededor de quien mira
      const hl = this.stage.worldToLocal(h.clone()); this.loom.position.lerp(hl, 1 - Math.exp(-dt * 0.8));
    }
    if (this.act === 4 && !this.restarting) this.veil.material.opacity = Math.min(0.75, this.actT / 6);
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
xb.add(new Tejido());
try {
  await xb.init(options);
  window.__tejidoCargado = true;
  diag(true, 'Experiencia cargada');
  wireEnterButton();
} catch (e) {
  diag(false, 'No se pudo iniciar XR Blocks: ' + (e?.message || e));
  throw e;
}

function wireEnterButton() {
  const btn = document.getElementById('entrar'); if (!btn) return;
  const sm = xb.core?.webXRSessionManager, renderer = xb.core?.renderer;
  const intro = document.getElementById('intro');
  const label = 'Entrar a la experiencia VR';
  const lluvia = document.getElementById('lluvia');
  const hideIntro = () => { if (intro) intro.style.display = 'none'; if (lluvia) lluvia.style.display = 'none'; };
  const showIntro = () => { if (intro) intro.style.display = ''; if (lluvia) lluvia.style.display = ''; };
  const desktop = () => { btn.disabled = false; btn.textContent = 'Entrar a la experiencia (escritorio)'; btn.onclick = () => { hideIntro(); window.__tejido?.openPortal(); }; };
  if (!navigator.xr) { desktop(); return; }
  sm?.addEventListener?.('sessionerror', (e) => diag(false, 'Error de sesión: ' + (e.error?.message || e.error)));
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (!ok) { desktop(); return; } btn.disabled = false; btn.textContent = label; }).catch(desktop);
  let busy = false;
  const reset = () => { busy = false; showIntro(); btn.disabled = false; btn.textContent = label; };
  btn.onclick = () => {
    if (busy) return; busy = true; btn.textContent = 'entrando…';
    const base = sm?.getSessionOptions?.() || {};
    const optional = ['local-floor', 'bounded-floor', 'hand-tracking', ...(base.optionalFeatures || [])].filter((v, i, a) => a.indexOf(v) === i && v !== 'webgpu');
    navigator.xr.requestSession('immersive-vr', { optionalFeatures: optional })
      .catch((err) => { diag(false, `Intento 1: ${err.name} ${err.message} → reintento simple`); renderer?.xr?.setReferenceSpaceType?.('local'); return navigator.xr.requestSession('immersive-vr'); })
      .then(async (session) => {
        session.addEventListener('end', reset);
        if (sm?.onSessionStartedInternal) await sm.onSessionStartedInternal(session); else await renderer.xr.setSession(session);
        hideIntro(); diag(true, 'Sesión VR iniciada');
      })
      .catch((err) => { diag(false, `No se pudo entrar en VR: ${err?.name || ''} ${err?.message || err}`); btn.textContent = 'reintentar'; busy = false; });
  };
}
