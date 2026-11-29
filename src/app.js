// TEJIDO · la red como telar — experiencia WebXR con XR Blocks
// Acto 0 umbral · Acto I enredo · Acto II telar · Acto III paño
import * as THREE from 'three';
import * as xb from 'xrblocks';

/* ------------------------------------------------------------------ */
/* Sonido: pega aquí las URLs de tus archivos (mismo servidor).         */
/* Los "fondo_*" se reproducen en loop; el resto son eventos cortos.     */
/* ------------------------------------------------------------------ */
const SONIDOS = {
  fondo_umbral: null, fondo_enredo: null, fondo_telar: null, fondo_pano: null,
  trazo: null, hilo_recuperado: null, pasada: null, nudo: null, salida: null,
};

const BG = 0x0d0908;
const DYE = { carmin: 0xc4243a, indigo: 0x4a62b4, ocre: 0xd69634, verde: 0x6f9450, lana: 0xe8dec8, gris: 0x75757d };
const THREAD = [DYE.carmin, DYE.indigo, DYE.ocre, DYE.verde].map((c) => new THREE.Color(c));
const LANA = new THREE.Color(DYE.lana), GRIS = new THREE.Color(DYE.gris), OCRE = new THREE.Color(DYE.ocre);
const TAU = Math.PI * 2;
const NROWS = 7, SUB = 5, COLS = 72, LOOM_R = 4.2;
const STORE = 'tejido-panos-v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = THREE.Vector3;
const wrapPI = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (t) => t * t * (3 - 2 * t);

/* ---------------- atlas de glifos (ASCII + bloques dibujados) ------- */
const CELL = 64, AG = 16, AH = 8;
const atlas = document.createElement('canvas'); atlas.width = CELL * AG; atlas.height = CELL * AH;
const actx = atlas.getContext('2d');
const atlasTex = new THREE.CanvasTexture(atlas);
atlasTex.colorSpace = THREE.NoColorSpace;
const G = { SH1: 94, SH2: 95, SH3: 96, FULL: 97, HL: 98, D1: 99, D2: 100, VL: 101, DIAM: 102, STAR: 103, DOT: 104, RING: 105, KNOT: 106 };
const SLOT0 = 112, NSLOTS = 16;
const gi = (ch) => ch.charCodeAt(0) - 33;
function cellXY(i) { return [(i % AG) * CELL, Math.floor(i / AG) * CELL]; }
function drawAtlas() {
  actx.clearRect(0, 0, atlas.width, atlas.height);
  actx.fillStyle = '#fff'; actx.strokeStyle = '#fff';
  actx.textAlign = 'center'; actx.textBaseline = 'middle';
  actx.font = 'bold 50px ui-monospace, "DejaVu Sans Mono", "Roboto Mono", monospace';
  for (let c = 33; c < 127; c++) { const [x, y] = cellXY(c - 33); actx.fillText(String.fromCharCode(c), x + 32, y + 35); }
  const shade = (i, step, s) => { const [x, y] = cellXY(i); for (let yy = 4; yy < 60; yy += step) for (let xx = 4 + ((yy / step) % 2) * (step / 2); xx < 60; xx += step) actx.fillRect(x + xx, y + yy, s, s); };
  shade(G.SH1, 12, 4); shade(G.SH2, 8, 4); shade(G.SH3, 6, 5);
  { const [x, y] = cellXY(G.FULL); actx.fillRect(x + 6, y + 4, 52, 56); }
  { const [x, y] = cellXY(G.HL); actx.fillRect(x, y + 29, 64, 6); }
  { const [x, y] = cellXY(G.VL); actx.fillRect(x + 29, y, 6, 64); }
  actx.lineWidth = 6;
  { const [x, y] = cellXY(G.D1); actx.beginPath(); actx.moveTo(x + 4, y + 60); actx.lineTo(x + 60, y + 4); actx.stroke(); }
  { const [x, y] = cellXY(G.D2); actx.beginPath(); actx.moveTo(x + 4, y + 4); actx.lineTo(x + 60, y + 60); actx.stroke(); }
  { const [x, y] = cellXY(G.DIAM); actx.beginPath(); actx.moveTo(x + 32, y + 6); actx.lineTo(x + 58, y + 32); actx.lineTo(x + 32, y + 58); actx.lineTo(x + 6, y + 32); actx.fill(); }
  { const [x, y] = cellXY(G.STAR); actx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 10 : 30; actx.lineTo(x + 32 + Math.cos(a) * r, y + 32 + Math.sin(a) * r); } actx.fill(); }
  { const [x, y] = cellXY(G.DOT); actx.beginPath(); actx.arc(x + 32, y + 32, 6, 0, TAU); actx.fill(); }
  { const [x, y] = cellXY(G.RING); actx.lineWidth = 6; actx.beginPath(); actx.arc(x + 32, y + 32, 22, 0, TAU); actx.stroke(); actx.beginPath(); actx.arc(x + 32, y + 32, 9, 0, TAU); actx.fill(); }
  { const [x, y] = cellXY(G.KNOT); actx.lineWidth = 7; actx.beginPath(); actx.arc(x + 32, y + 20, 13, 0, TAU); actx.stroke(); actx.beginPath(); actx.arc(x + 32, y + 44, 15, 0, TAU); actx.stroke(); }
  atlasTex.needsUpdate = true;
}
function drawStrokeGlyph(slot, pts) {
  const [x0, y0] = cellXY(slot);
  actx.clearRect(x0, y0, CELL, CELL);
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (const [x, y] of pts) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
  const s = 48 / Math.max(mxx - mnx, mxy - mny, 1e-6), cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
  actx.lineWidth = 6; actx.lineCap = actx.lineJoin = 'round'; actx.beginPath();
  pts.forEach(([x, y], i) => { const px = x0 + 32 + (x - cx) * s, py = y0 + 32 - (y - cy) * s; i ? actx.lineTo(px, py) : actx.moveTo(px, py); });
  actx.stroke(); atlasTex.needsUpdate = true;
}

/* ---------------- materiales: puntos-glifo y líneas ----------------- */
// Desplazamiento compartido por el enredo: túneles (hilos tirados) y retroceso hacia la cáscara.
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
const shared = { uFade: { value: 1 }, uViewH: { value: 900 }, uBg: { value: new THREE.Color(BG) } };

class GlyphCloud {
  constructor(max, { displace = null, fogK = 0.045 } = {}) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.gly = new Float32Array(max); this.col = new Float32Array(max * 4); this.siz = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3); this.aGly = new THREE.BufferAttribute(this.gly, 1);
    this.aCol = new THREE.BufferAttribute(this.col, 4); this.aSiz = new THREE.BufferAttribute(this.siz, 1);
    for (const a of [this.aPos, this.aGly, this.aCol, this.aSiz]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('glyph', this.aGly); g.setAttribute('rgba', this.aCol); g.setAttribute('size', this.aSiz);
    const uniforms = { atlas: { value: atlasTex }, uFade: shared.uFade, uViewH: shared.uViewH, uBg: shared.uBg, uFog: { value: fogK }, uLocalFade: { value: 1 }, ...(displace || {}) };
    this.mat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `${displace ? DISPLACE : NODISPLACE}
        attribute float glyph; attribute vec4 rgba; attribute float size;
        uniform float uViewH; uniform float uFog; varying vec4 vC; varying vec2 vCell; varying float vF;
        void main(){ vec4 wp=displaceWorld(position); vec4 mv=viewMatrix*wp; gl_Position=projectionMatrix*mv;
          float ps = size<=0. ? 0. : size*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05);
          gl_PointSize=min(ps,220.); vC=rgba; vCell=vec2(mod(glyph,16.),floor(glyph/16.));
          float d=-mv.z*uFog; vF=1.-exp(-d*d); }`,
      fragmentShader: `uniform sampler2D atlas; uniform vec3 uBg; uniform float uFade; uniform float uLocalFade;
        varying vec4 vC; varying vec2 vCell; varying float vF;
        void main(){ vec2 uv=vec2((vCell.x+gl_PointCoord.x)/16., 1.-(vCell.y+gl_PointCoord.y)/8.);
          float a=texture2D(atlas,uv).a; if(a<.3) discard;
          gl_FragColor=vec4(mix(vC.rgb,uBg,vF),vC.a*uFade*uLocalFade); }`,
    });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false;
  }
  push(x, y, z, glyph, color, size, a = 1) { const i = this.n++; this.set(i, x, y, z, glyph, color, size, a); return i; }
  set(i, x, y, z, glyph, color, size, a = 1) {
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.gly[i] = glyph;
    this.col[i * 4] = color.r; this.col[i * 4 + 1] = color.g; this.col[i * 4 + 2] = color.b; this.col[i * 4 + 3] = a; this.siz[i] = size; this.dirty = true;
  }
  flush() { if (!this.dirty) return; this.obj.geometry.setDrawRange(0, this.n); for (const a of [this.aPos, this.aGly, this.aCol, this.aSiz]) a.needsUpdate = true; this.dirty = false; }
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
// trazo → código de cadena (8 direcciones) → fila semilla + regla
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
    drawAtlas();
    xb.scene.background = new THREE.Color(BG);
    this.rng = mulberry32(20261129);
    this.tmp = new V(); this.tmp2 = new V(); this.q = new THREE.Quaternion();
    this.stage = new THREE.Group(); this.add(this.stage);          // gira con el giro por pasos
    this.far = new THREE.Group(); this.stage.add(this.far);       // enredo + hilos (se mueve al tirar)
    this.tu = tangleUniforms();
    this.buildTangle(); this.buildBeacons();
    this.loom = new THREE.Group(); this.loom.visible = false; this.stage.add(this.loom);
    this.buildLoom(); this.buildKhipu();
    this.buildUI(); this.buildStroke(); this.buildUmbral();
    this.act = 0; this.t = 0; this.actT = 0;
    this.recovered = 0; this.carried = [];
    this.row = 0; this.phase = 'trazar'; this.swept = 0; this.lastActivity = 0; this.pull = null; this.strokeOn = null;
    this.tu.uRecede.value = 0; this.far.visible = false;
    this.setHud();
    window.__tejido = this;
    addEventListener('keydown', (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyQ') this.snapTurn(1); if (e.code === 'ArrowRight' || e.code === 'KeyE') this.snapTurn(-1); });
    sonar('fondo_umbral', true);
  }

  /* ---------- construcción ---------- */
  buildTangle() {
    const r = this.rng, segs = [], cols = [];
    this.tChars = new GlyphCloud(2600, { displace: this.tu, fogK: 0.05 });
    const chars = [G.HL, G.D1, G.D2, G.VL, gi('~'), gi('%'), gi('&'), gi('#')];
    for (let k = 0; k < 230; k++) {
      let rad = 2.2 + r() * 8, th = r() * TAU, ph = Math.acos(2 * r() - 1);
      const p = new V(Math.sin(ph) * Math.cos(th) * rad, Math.cos(ph) * rad * 0.75 + 1.6, Math.sin(ph) * Math.sin(th) * rad);
      const d = new V(r() - .5, r() - .5, r() - .5).normalize();
      const c = GRIS.clone().multiplyScalar(0.55 + r() * 0.5);
      for (let i = 0; i < 44; i++) {
        d.add(this.tmp.set(r() - .5, r() - .5, r() - .5).multiplyScalar(0.55)).normalize();
        const n = p.clone().addScaledVector(d, 0.28);
        if (n.length() < 1.6) n.setLength(1.6);
        segs.push(p.x, p.y, p.z, n.x, n.y, n.z); cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
        if (i % 5 === 0 && this.tChars.n < this.tChars.max) this.tChars.push(p.x, p.y, p.z, chars[(r() * chars.length) | 0], c, 0.16, 0.85);
        p.copy(n);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.tLines = new THREE.LineSegments(g, lineMaterial(this.tu, 0.55)); this.tLines.frustumCulled = false;
    this.far.add(this.tLines, this.tChars.obj); this.tChars.flush();
  }
  buildBeacons() {
    this.beacons = [];
    const spec = [[40, 0.9], [130, 2.6], [215, 1.4], [300, 2.2]];
    this.bCloud = new GlyphCloud(8, { fogK: 0.02 });
    spec.forEach(([deg, h], k) => {
      const a = THREE.MathUtils.degToRad(deg), dist = 5.6;
      const pos = new V(-Math.sin(a) * dist, h, -Math.cos(a) * dist);
      const g = new THREE.BufferGeometry().setFromPoints([new V(pos.x, -6, pos.z), new V(pos.x, 9, pos.z)]);
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: THREAD[k], transparent: true, opacity: 0.85 }));
      this.far.add(line);
      const idx = this.bCloud.push(pos.x, pos.y, pos.z, G.STAR, THREAD[k], 0.42, 1);
      this.beacons.push({ k, pos, line, idx, got: false, seg: 0 });
    });
    this.far.add(this.bCloud.obj); this.bCloud.flush();
    this.carriedCloud = new GlyphCloud(4, { fogK: 0 }); this.add(this.carriedCloud.obj);
  }
  buildLoom() {
    // urdimbre: meridianos de la esfera
    const segs = [], cols = [];
    for (let k = 0; k < COLS; k++) {
      const phi = (k / COLS) * TAU, colored = k % 18 === 0, c = colored ? THREAD[k / 18] : LANA.clone().multiplyScalar(0.5);
      for (let i = 0; i < 40; i++) {
        const l0 = THREE.MathUtils.degToRad(-66 + i * 3.3), l1 = l0 + THREE.MathUtils.degToRad(3.3);
        const p0 = loomPoint(phi, l0, LOOM_R), p1 = loomPoint(phi, l1, LOOM_R);
        segs.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
    }
    // cuerda madre (arriba) y anillo de base
    for (const lat of [66, -66]) for (let k = 0; k < 96; k++) {
      const p0 = loomPoint(k / 96 * TAU, THREE.MathUtils.degToRad(lat), LOOM_R), p1 = loomPoint((k + 1) / 96 * TAU, THREE.MathUtils.degToRad(lat), LOOM_R);
      segs.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); cols.push(LANA.r, LANA.g, LANA.b, LANA.r, LANA.g, LANA.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.warp = new THREE.LineSegments(g, lineMaterial(null, 0.5, 0.03)); this.warp.frustumCulled = false;
    this.loom.add(this.warp);
    // trama: celdas de las 7 pasadas (ocultas hasta tejerse)
    this.weft = new GlyphCloud(NROWS * SUB * COLS + 8, { fogK: 0.02 });
    for (let r = 0; r < NROWS; r++) for (let s = 0; s < SUB; s++) for (let k = 0; k < COLS; k++) {
      const p = loomPoint(k / COLS * TAU, rowLat(r, s), LOOM_R * 0.995);
      this.weft.push(p.x, p.y, p.z, G.HL, LANA, 0, 1);
    }
    this.shuttleIdx = this.weft.push(0, 0, 0, G.DIAM, OCRE, 0, 1);
    this.loom.add(this.weft.obj); this.weft.flush();
    this.rows = [];
  }
  buildKhipu() {
    this.khipu = new THREE.Group(); this.stage.add(this.khipu); this.khipu.visible = false;
    const a = THREE.MathUtils.degToRad(300), base = new V(-Math.sin(a) * 2.1, 0, -Math.cos(a) * 2.1);
    this.khipuBase = base;
    const top = 3.1, segs = [], cols = [];
    const right = new V(Math.cos(a), 0, -Math.sin(a));
    segs.push(base.x - right.x * 0.4, top, base.z - right.z * 0.4, base.x + right.x * 0.4, top, base.z + right.z * 0.4); cols.push(LANA.r, LANA.g, LANA.b, LANA.r, LANA.g, LANA.b);
    this.cords = [];
    for (let i = 0; i < NROWS; i++) {
      const c = [THREAD[i % 4], LANA][i === 6 ? 1 : 0], x = base.x + right.x * (-0.36 + i * 0.12), z = base.z + right.z * (-0.36 + i * 0.12);
      segs.push(x, top, z, x, top - 1.9, z); cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
      this.cords.push({ x, z, c });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.khipu.add(new THREE.LineSegments(g, lineMaterial(null, 0.9, 0.02)));
    this.knots = new GlyphCloud(NROWS * 2, { fogK: 0.02 }); this.khipu.add(this.knots.obj);
  }
  buildUI() {
    // brújula anular a la altura de la cintura (orientada al mundo, sigue la posición de la cabeza)
    this.ring = new GlyphCloud(72 + 16, { fogK: 0 }); this.add(this.ring.obj);
    for (let k = 0; k < 72; k++) this.ring.push(0, 0, 0, G.DOT, LANA, 0.03, 0.55);
    this.ringMarks = 72;
    for (let k = 0; k < 16; k++) this.ring.push(0, 0, 0, G.DOT, LANA, 0, 1);
    // flechas de borde
    this.edge = new GlyphCloud(2, { fogK: 0 }); this.add(this.edge.obj);
    this.edge.push(0, 0, 0, gi('<'), LANA, 0, 1); this.edge.push(0, 0, 0, gi('>'), LANA, 0, 1);
    // panel de texto
    this.hudC = document.createElement('canvas'); this.hudC.width = 1024; this.hudC.height = 300;
    this.hudTex = new THREE.CanvasTexture(this.hudC); this.hudTex.colorSpace = THREE.SRGBColorSpace;
    this.hud = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.293), new THREE.MeshBasicMaterial({ map: this.hudTex, transparent: true, depthTest: false }));
    this.hud.renderOrder = 10; this.add(this.hud); this.hudText = '';
    this.hudYaw = 0;
    // velo para el fundido final
    this.veil = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: BG, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false }));
    this.veil.renderOrder = 9; this.add(this.veil);
  }
  buildStroke() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3)); g.setDrawRange(0, 0);
    this.strokeLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: OCRE, transparent: true, opacity: 1, depthTest: false }));
    this.strokeLine.renderOrder = 8; this.strokeLine.frustumCulled = false; this.add(this.strokeLine);
    this.strokeFade = 0;
  }
  buildUmbral() {
    this.cursor = new GlyphCloud(1, { fogK: 0 }); this.add(this.cursor.obj);
    this.cursor.push(0, 1.5, -2, gi('_'), LANA, 0.22, 1); this.cursor.flush();
  }

  /* ---------- utilidades de pose ---------- */
  head(out) { return xb.camera.getWorldPosition(out); }
  headYaw() { xb.camera.getWorldDirection(this.tmp2); return Math.atan2(-this.tmp2.x, -this.tmp2.z); }
  relYaw() { return wrapPI(this.headYaw() - this.stage.rotation.y); }
  snapTurn(dir) {
    const d = dir * THREE.MathUtils.degToRad(30), h = this.head(new V()); h.y = 0;
    this.stage.position.sub(h).applyAxisAngle(new V(0, 1, 0), d).add(h);
    this.stage.rotation.y += d;
    if (this.act === 2 && this.phase === 'girar') { this.swept -= d; this.lastActivity = this.t; } // el giro del mando también teje
  }
  rayPoint(controller, dist, out) {
    controller.getWorldPosition(out); controller.getWorldQuaternion(this.q);
    return out.addScaledVector(this.tmp.set(0, 0, -1).applyQuaternion(this.q), dist);
  }

  /* ---------- entrada ---------- */
  onSelectStart(event) {
    const c = event.source?.controller; if (!c) return;
    if (this.act === 1) {
      // ¿apunta a un hilo?
      c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q);
      const dir = new V(0, 0, -1).applyQuaternion(this.q);
      let best = null, bestA = THREE.MathUtils.degToRad(14);
      for (const b of this.beacons) if (!b.got) {
        const w = this.far.localToWorld(b.pos.clone()); const a = dir.angleTo(w.sub(this.tmp));
        if (a < bestA) { bestA = a; best = b; }
      }
      if (best) { this.pull = { b: best, c, start: this.far.worldToLocal(this.head(new V())) }; return; }
    }
    if (this.act === 0 || (this.act === 2 && this.phase === 'trazar')) this.beginStroke(c);
    if (this.act === 4) this.restart();
  }
  onSelectEnd(event) {
    if (this.pull && (!event.source || event.source.controller === this.pull.c)) this.pull = null;
    if (this.strokeOn && (!event.source || event.source.controller === this.strokeOn.c)) this.endStroke();
  }
  beginStroke(c) {
    const camQ = xb.camera.getWorldQuaternion(new THREE.Quaternion());
    this.strokeOn = { c, pts3: [], right: new V(1, 0, 0).applyQuaternion(camQ), up: new V(0, 1, 0).applyQuaternion(camQ) };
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
    const tr = translateStroke(raw);
    if (this.act === 0) { this.firstSign = tr; this.goAct(1); return; }
    if (this.act === 2) this.startPasada(tr);
  }

  /* ---------- actos ---------- */
  goAct(n) {
    this.act = n; this.actT = 0;
    if (n === 1) { this.far.visible = true; this.cursor.obj.visible = false; sonar('fondo_enredo', true); }
    if (n === 2) {
      const h = this.head(new V());
      this.loomCenter = this.stage.worldToLocal(h.clone());
      this.loom.position.set(this.loomCenter.x, 0, this.loomCenter.z);
      this.khipu.position.set(this.loomCenter.x, 0, this.loomCenter.z);
      this.loom.visible = true; this.khipu.visible = true; this.weftAlpha = 0;
      this.tu.uCenter.value.copy(h);
      this.row = 0; this.phase = 'trazar'; this.lastActivity = this.t;
      sonar('fondo_telar', true);
    }
    if (n === 3) {
      savePano({ t: Date.now(), rows: this.rows.map((r) => ({ seed: r.seed, rule: r.rule })) });
      this.exitFrom = this.loom.position.y; sonar('salida'); sonar('fondo_pano', true);
      this.buildPanoStrip(); this.buildPrevious();
    }
    if (n === 4) { /* fundido */ }
    this.setHud();
  }
  restart() { try { location.reload(); } catch (e) { /* nada */ } }

  startPasada(tr) {
    const slot = SLOT0 + (this.row % NSLOTS); drawStrokeGlyph(slot, tr.pts);
    const rows = automaton(tr.seed, tr.rule, SUB);
    this.rows.push({ seed: tr.seed, rule: tr.rule, slot, rows, corners: tr.corners, code: tr.codes.join('') });
    this.phase = 'girar'; this.swept = 0; this.lastYaw = this.relYaw(); this.startYaw = this.lastYaw; this.lastActivity = this.t;
    this.setHud();
  }
  revealRow(r, progress, dirSign) {
    const R = this.rows[r], base = r * SUB * COLS;
    for (let s = 0; s < SUB; s++) for (let k = 0; k < COLS; k++) {
      const phi = k / COLS * TAU; let off = wrapPI(phi - this.startYaw) * dirSign; if (off < 0) off += TAU;
      const i = base + s * COLS + k, p = this.weft;
      if (off > progress * TAU + 1e-4) { p.siz[i] = 0; p.dirty = true; continue; }
      const on = R.rows[s][k], colored = k % 18 === 0;
      const dye = THREAD[(r + Math.floor(k / 18)) % 4];
      let g, c, size = 0.27, a = 1;
      if (colored && on) { g = R.slot; c = OCRE; size = 0.34; }
      else if (on) { g = (k + s + r) % 5 ? G.SH3 : G.SH2; c = dye; }
      else { g = G.HL; c = LANA; a = 0.4; size = 0.22; }
      p.gly[i] = g; p.col[i * 4] = c.r; p.col[i * 4 + 1] = c.g; p.col[i * 4 + 2] = c.b; p.col[i * 4 + 3] = a; p.siz[i] = size; p.dirty = true;
    }
  }
  completePasada() {
    const r = this.row, cord = this.cords[r];
    this.knots.push(cord.x, 3.1 - 0.35 - r * 0.2, cord.z, G.KNOT, cord.c, 0.13, 1);
    this.knots.push(cord.x, 3.1 - 1.2, cord.z, this.rows[r].slot, OCRE, 0.12, 1); this.knots.flush();
    this.weft.siz[this.shuttleIdx] = 0; this.weft.dirty = true;
    sonar('pasada'); sonar('nudo');
    this.row++; this.phase = 'trazar';
    if (this.row >= NROWS) this.goAct(3); else this.setHud();
  }
  buildPanoStrip() {
    this.strip = new GlyphCloud(NROWS * SUB * COLS, { fogK: 0 }); this.strip.obj.visible = false; this.add(this.strip.obj);
    this.stripReveal = 0;
  }
  layoutStrip(reveal) {
    const h = this.head(new V()), yaw = this.panoYaw ?? (this.panoYaw = this.headYaw());
    const fwd = new V(-Math.sin(yaw), 0, -Math.cos(yaw)), right = new V(Math.cos(yaw), 0, -Math.sin(yaw));
    const W = 5.4, Hh = 1.6, c0 = h.clone().addScaledVector(fwd, 3.4); c0.y = h.y + 0.1;
    this.strip.n = 0;
    for (let r = 0; r < this.rows.length; r++) for (let s = 0; s < SUB; s++) for (let k = 0; k < COLS; k++) {
      const u = k / (COLS - 1), v = (r * SUB + s) / (NROWS * SUB - 1);
      const on = this.rows[r].rows[s][k], vis = u <= reveal;
      const p = c0.clone().addScaledVector(right, (u - 0.5) * W); p.y = c0.y + (v - 0.5) * Hh;
      const colored = k % 18 === 0;
      this.strip.push(p.x, p.y, p.z, on ? (colored ? this.rows[r].slot : G.SH3) : G.HL, on ? (colored ? OCRE : THREAD[(r + Math.floor(k / 18)) % 4]) : LANA, vis ? (on ? 0.075 : 0.06) : 0, on ? 1 : 0.35);
    }
    this.strip.flush();
  }
  buildPrevious() {
    const prev = loadPanos().slice(0, -1).slice(-4);
    this.prev = new GlyphCloud(prev.length * 140 + 1, { fogK: 0.02 }); this.stage.add(this.prev.obj);
    prev.forEach((p, i) => {
      const a = (i / Math.max(1, prev.length)) * TAU + 0.6, cx = this.loomCenter.x + Math.cos(a) * 9, cz = this.loomCenter.z + Math.sin(a) * 9, cy = -6 - i;
      for (let j = 0; j < 140; j++) {
        const th = j / 140 * TAU * 7, lat = (j / 140 - 0.5) * 2.4, rr = 1.1;
        const c = THREAD[(j + i) % 4];
        this.prev.push(cx + Math.cos(th) * Math.cos(lat) * rr, cy + Math.sin(lat) * rr, cz + Math.sin(th) * Math.cos(lat) * rr, G.SH2, c, 0.2, 0.85);
      }
    });
    this.prev.flush(); this.prevCount = prev.length;
  }

  /* ---------- HUD ---------- */
  setHud() {
    const lines = [];
    const st = 'simulación · especulación · inspirado en khipu y telar, sin diseños ceremoniales';
    if (this.act === 0) lines.push('TEJIDO', 'traza un signo para empezar', 'gatillo sostenido y dibuja en el aire', st);
    if (this.act === 1) lines.push('I · EL ENREDO', `apunta a un hilo y mantén el gatillo · ${this.recovered}/4`, 'gira: hay hilos atrás, arriba y abajo', st);
    if (this.act === 2) {
      const R = this.rows[this.row];
      lines.push(`II · EL TELAR   pasada ${Math.min(this.row + 1, NROWS)}/${NROWS}`,
        this.phase === 'trazar' ? 'traza un signo: será la regla de la fila' : `gira una vuelta completa · ${Math.round(Math.abs(this.swept) / TAU * 360)}°/360°`,
        R && this.phase === 'girar' ? `código ${R.code.slice(0, 10)}… → regla ${R.rule}` : (this.pressure > 0.05 ? 'el enredo vuelve: sigue tejiendo' : 'sentado: joystick gira de a 30°'), st);
    }
    if (this.act === 3) lines.push('III · EL PAÑO', 'sales por el cenit: mira hacia abajo', `paño guardado en este visor · anteriores: ${this.prevCount || 0}`, st);
    if (this.act === 4) lines.push('_', 'el enredo no desaparece: solo retrocede', 'gatillo: volver a empezar', st);
    const txt = lines.join('\n'); if (txt === this.hudText) return; this.hudText = txt;
    const c = this.hudC.getContext('2d'); c.clearRect(0, 0, 1024, 300);
    c.fillStyle = 'rgba(13,9,8,0.78)'; c.fillRect(0, 0, 1024, 300);
    c.fillStyle = '#ece2d2'; c.font = 'bold 44px ui-monospace, "DejaVu Sans Mono", monospace'; c.fillText(lines[0], 28, 62);
    c.font = '30px ui-monospace, "DejaVu Sans Mono", monospace'; c.fillStyle = '#d69634'; c.fillText(lines[1] || '', 28, 122);
    c.fillStyle = '#c8bcae'; c.fillText(lines[2] || '', 28, 172);
    c.font = '19px ui-monospace, "DejaVu Sans Mono", monospace'; c.fillStyle = '#968476'; c.fillText(lines[3] || '', 28, 268);
    this.hudTex.needsUpdate = true;
  }

  /* ---------- bucle ---------- */
  update() {
    const dt = Math.min(0.05, xb.getDeltaTime ? xb.getDeltaTime() : 1 / 72); this.t += dt; this.actT += dt;
    const r = xb.core?.renderer;
    if (r) { const s = r.xr?.isPresenting ? r.xr.getSession()?.renderState?.baseLayer : null; shared.uViewH.value = s ? s.framebufferHeight : r.domElement.height; }
    const h = this.head(new V());
    this.sampleStroke();
    this.snapFromSticks();

    if (this.act === 0) {
      const yaw = this.headYaw(); this.cursor.set(0, h.x - Math.sin(yaw) * 2, h.y, h.z - Math.cos(yaw) * 2, gi('_'), LANA, (Math.floor(this.t * 2) % 2) ? 0.22 : 0, 1); this.cursor.flush();
      this.tu.uRecede.value = 0;
    }
    if (this.act === 1) this.updateEnredo(dt, h);
    if (this.act === 2) this.updateTelar(dt, h);
    if (this.act >= 3) this.updatePano(dt, h);

    // trazo que se desvanece
    if (this.strokeFade > 0) { this.strokeFade += dt; this.strokeLine.material.opacity = Math.max(0, 1 - this.strokeFade / 2.5); if (this.strokeFade > 2.5) { this.strokeFade = 0; this.strokeLine.geometry.setDrawRange(0, 0); } }
    this.updateRing(h); this.updateHudPose(h, dt);
    this.veil.position.copy(h);
    for (const c of [this.tChars, this.bCloud, this.weft, this.ring, this.edge, this.carriedCloud]) c.flush();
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
  updateEnredo(dt, h) {
    shared.uFade.value = Math.min(1, this.actT / 2.5);
    this.far.rotation.y += dt * 0.006; // deriva lenta: flotar
    // hilos: pulso y realce al apuntar
    for (const b of this.beacons) if (!b.got) this.bCloud.set(b.idx, b.pos.x, b.pos.y, b.pos.z, G.STAR, THREAD[b.k], 0.42 + 0.08 * Math.sin(this.t * 3 + b.k), 1);
    if (this.pull) {
      const b = this.pull.b, w = this.far.localToWorld(b.pos.clone()), d = w.clone().sub(h), dist = d.length();
      this.pull.speed = Math.min(1.5, (this.pull.speed || 0) + dt * 1.2);
      if (dist > 0.7) this.far.position.addScaledVector(this.far.parent.worldToLocal(h.clone().add(d.normalize())).sub(this.far.parent.worldToLocal(h.clone())), -this.pull.speed * dt);
      const seg = this.tu.uSegA.value[b.k], segB = this.tu.uSegB.value[b.k];
      seg.set(this.pull.start.x, this.pull.start.y, this.pull.start.z, 1.4); segB.set(b.pos.x, b.pos.y, b.pos.z, Math.min(1, (segB.w || 0) + dt * 0.8));
      if (dist <= 0.75) this.recover(b);
      this.lastActivity = this.t;
    }
    // hilos recuperados orbitan cerca
    this.carried.forEach((k, i) => { const a = this.t * 0.5 + i * TAU / 4; this.carriedCloud.set(i, h.x + Math.cos(a) * 0.9, h.y - 0.2, h.z + Math.sin(a) * 0.9, G.STAR, THREAD[k], 0.12, 1); });
    if (this.recovered >= 4 && !this.toLoomAt) this.toLoomAt = this.t + 1.5;
    if (this.toLoomAt && this.t > this.toLoomAt) { this.toLoomAt = 0; this.goAct(2); }
  }
  recover(b) {
    b.got = true; this.pull = null; this.recovered++; b.line.visible = false;
    this.bCloud.set(b.idx, 0, 0, 0, G.STAR, THREAD[b.k], 0, 0);
    this.carried.push(b.k); this.carriedCloud.n = Math.max(this.carriedCloud.n, this.carried.length);
    sonar('hilo_recuperado'); this.setHud();
  }
  updateTelar(dt, h) {
    // el enredo retrocede a la cáscara; vuelve a entrar si no hay actividad
    const idle = this.t - this.lastActivity;
    this.pressure = THREE.MathUtils.clamp((idle - 20) / 20, 0, 1);
    const target = 1 - 0.72 * this.pressure;
    this.tu.uRecede.value += (target - this.tu.uRecede.value) * Math.min(1, dt * 0.6);
    this.tu.uCenter.value.copy(h);
    this.weftAlpha = Math.min(1, this.weftAlpha + dt / 3); this.weft.mat.uniforms.uLocalFade.value = this.weftAlpha;
    this.carriedCloud.n = 0; this.carriedCloud.dirty = true;
    // subir con el tejido: la fila en curso queda a la altura del pecho
    const lat = rowLat(Math.min(this.row, NROWS - 1), SUB / 2);
    const targetY = h.y - 0.15 - Math.sin(lat) * LOOM_R;
    this.loom.position.y += (targetY - this.loom.position.y) * Math.min(1, dt * 0.8);
    this.khipu.position.y = 0;
    if (this.phase === 'girar') {
      const y = this.relYaw(), d = wrapPI(y - this.lastYaw); this.lastYaw = y;
      if (Math.abs(d) > 0.002) { this.swept += d; this.lastActivity = this.t; }
      const prog = Math.min(1, Math.abs(this.swept) / TAU), sign = this.swept >= 0 ? 1 : -1;
      this.revealRow(this.row, prog, sign);
      const sp = loomPoint(y, rowLat(this.row, SUB / 2), LOOM_R * 0.97);
      this.weft.set(this.shuttleIdx, sp.x, sp.y, sp.z, G.DIAM, OCRE, 0.42, 1);
      if (Math.floor(prog * 36) !== this.lastHudStep) { this.lastHudStep = Math.floor(prog * 36); this.setHud(); }
      if (prog >= 1) this.completePasada();
    }
    if (Math.abs(this.pressure - (this.lastPressure || 0)) > 0.1) { this.lastPressure = this.pressure; this.setHud(); }
  }
  updatePano(dt, h) {
    const T = this.actT;
    // salir por el cenit: el telar baja y queda bajo los pies
    const e = ease(Math.min(1, T / 9));
    this.loom.position.y = this.exitFrom - e * (LOOM_R * 2 + 2.5);
    this.khipu.position.y = this.loom.position.y + 0.6;
    this.tu.uRecede.value += (1.35 - this.tu.uRecede.value) * Math.min(1, dt * 0.4);
    if (T > 10) { this.strip.obj.visible = true; this.layoutStrip(Math.min(1, (T - 10) / 6)); }
    if (this.act === 3 && T > 26) this.goAct(4);
    if (this.act === 4) { this.veil.material.opacity = Math.min(0.94, this.actT / 4); }
  }
  updateRing(h) {
    const y0 = h.y - 0.62, R = 0.62, yaw = this.headYaw();
    for (let k = 0; k < 72; k++) { const a = k / 72 * TAU; this.ring.set(k, h.x - Math.sin(a) * R, y0, h.z - Math.cos(a) * R, G.DOT, LANA, 0.028, 0.5); }
    let m = this.ringMarks; const marks = [];
    let edgeTarget = null;
    if (this.act === 1) for (const b of this.beacons) if (!b.got) {
      const w = this.far.localToWorld(b.pos.clone()); const a = Math.atan2(-(w.x - h.x), -(w.z - h.z));
      marks.push([a, G.STAR, THREAD[b.k], 0.07]);
      if (!edgeTarget || Math.abs(wrapPI(a - yaw)) < Math.abs(wrapPI(edgeTarget - yaw))) edgeTarget = a;
    }
    if (this.act === 2) {
      const st = this.stage.rotation.y;
      if (this.phase === 'girar') {
        const sign = this.swept >= 0 ? 1 : -1, n = Math.floor(Math.min(1, Math.abs(this.swept) / TAU) * 12);
        for (let i = 0; i <= n && marks.length < 14; i++) marks.push([this.startYaw + st + sign * i / 12 * TAU, G.SH3, OCRE, 0.05]);
        marks.push([yaw, G.DIAM, OCRE, 0.08]);
        edgeTarget = yaw + sign * 1.4;
      }
      const ka = THREE.MathUtils.degToRad(300) + st; marks.push([ka, G.KNOT, LANA, 0.06]);
    }
    for (const [a, g, c, s] of marks) { if (m >= this.ring.max) break; this.ring.set(m++, h.x - Math.sin(a) * R, y0 + 0.02, h.z - Math.cos(a) * R, g, c, s, 1); }
    for (; m < this.ring.max; m++) this.ring.siz[m] = 0;
    this.ring.n = this.ring.max; this.ring.dirty = true;
    // flechas al borde de la vista
    this.edge.siz[0] = this.edge.siz[1] = 0; this.edge.dirty = true;
    if (edgeTarget !== null) {
      const d = wrapPI(edgeTarget - yaw);
      if (Math.abs(d) > THREE.MathUtils.degToRad(40)) {
        const camQ = xb.camera.getWorldQuaternion(this.q), side = d > 0 ? -1 : 1, i = d > 0 ? 0 : 1;
        const p = new V(side * 0.42, 0, -1.2).applyQuaternion(camQ).add(h);
        this.edge.set(i, p.x, p.y, p.z, d > 0 ? gi('<') : gi('>'), LANA, 0.16 + 0.03 * Math.sin(this.t * 6), 1);
      }
    }
  }
  updateHudPose(h, dt) {
    const yaw = this.headYaw(); this.hudYaw += wrapPI(yaw - this.hudYaw) * Math.min(1, dt * 2);
    const f = new V(-Math.sin(this.hudYaw), 0, -Math.cos(this.hudYaw));
    this.hud.position.copy(h).addScaledVector(f, 1.25); this.hud.position.y = h.y - 0.42;
    this.hud.lookAt(h.x, h.y - 0.1, h.z);
  }
}

function loomPoint(phi, lat, R) { return new V(-Math.sin(phi) * Math.cos(lat) * R, Math.sin(lat) * R, -Math.cos(phi) * Math.cos(lat) * R); }
function rowLat(r, s) { const span = THREE.MathUtils.degToRad(120), n = NROWS * SUB; return THREE.MathUtils.degToRad(-60) + ((r * SUB + s) / n) * span; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- arranque ---------------- */
const options = new xb.Options();
options.enableVR();
options.referenceSpaceType = 'local-floor';
options.foveationLevel = 1;
options.simulator.environments = [{ name: 'telar', manifestPath: './simulador-vacio.json' }]; // sin sala simulada
options.xrButton = { ...options.xrButton, appTitle: 'TEJIDO', appDescription: 'la red como telar · un rito para reencantar internet', startText: 'Entrar al telar (VR)' };
// En el Quest Browser no hace falta el simulador de escritorio.
if (/OculusBrowser|Quest/i.test(navigator.userAgent)) options.formFactor = 'vr';
// Usamos nuestro propio botón: pide la sesión directamente dentro del clic.
options.xrButton.enabled = false;
// Evita que una sesión "ofrecida" quede pendiente y bloquee la petición del botón.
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
  if (!navigator.xr) { btn.textContent = 'VR no disponible en este navegador'; return; }
  sm?.addEventListener?.('sessionerror', (e) => diag(false, 'Error de sesión: ' + (e.error?.message || e.error)));
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
    if (!ok) { btn.textContent = 'VR no disponible en este dispositivo'; return; }
    btn.disabled = false; btn.textContent = 'ENTRAR AL TELAR (VR)';
  });
  let busy = false;
  const reset = () => { busy = false; btn.style.display = ''; const ti = document.getElementById('titulo'); if (ti) ti.style.display = ''; btn.disabled = false; btn.textContent = 'ENTRAR AL TELAR (VR)'; };
  btn.onclick = () => {
    if (busy) return; busy = true; btn.textContent = 'entrando…';
    const base = sm?.getSessionOptions?.() || {};
    const optional = ['local-floor', 'bounded-floor', 'hand-tracking', ...(base.optionalFeatures || [])].filter((v, i, a) => a.indexOf(v) === i && v !== 'webgpu');
    // requestSession se llama dentro del clic, sin esperas previas
    navigator.xr.requestSession('immersive-vr', { optionalFeatures: optional })
      .catch((err) => {
        diag(false, `Intento 1: ${err.name} ${err.message} → reintento simple`);
        renderer?.xr?.setReferenceSpaceType?.('local');
        return navigator.xr.requestSession('immersive-vr');
      })
      .then(async (session) => {
        session.addEventListener('end', reset);
        if (sm?.onSessionStartedInternal) await sm.onSessionStartedInternal(session);
        else await renderer.xr.setSession(session);
        btn.style.display = 'none'; const ti = document.getElementById('titulo'); if (ti) ti.style.display = 'none';
        diag(true, 'Sesión VR iniciada');
      })
      .catch((err) => { diag(false, `No se pudo entrar en VR: ${err?.name || ''} ${err?.message || err}`); btn.textContent = 'reintentar'; busy = false; });
  };
}
