// EL REENCANTAMIENTO — después del lanzamiento: la esfera queda suspendida, unida a la mano por un hilo de luz,
// y el código del telar se escribe en los servidores. Pasillo de un centro de datos en Atenas → la vista se eleva →
// el mundo como disco centrado en Atenas (sin norte ni sur) → el disco se cierra en un globo con los nodos remotos.
import * as THREE from 'three';
import { LAND } from './landmask.js';

const V = THREE.Vector3, TAU = Math.PI * 2, D2R = Math.PI / 180;
const ORIGIN = [37.98, 23.73];          // punto de lanzamiento: Atenas
const ROLL = 137 * D2R;                 // el mundo gira alrededor de Atenas: ni el norte arriba ni el sur abajo
// Los 12 países con más centros de datos (Cloudscene 2025, citado en el AI Index 2026 de Stanford HAI; Brasil y México: 150–200 c/u).
// lat, lon (su principal polo de centros de datos), país, ofrenda que llega ahí, centros de datos
export const NODES = [
  [39.04, -77.49, 'UNITED STATES', 0, 5427], [50.11, 8.68, 'GERMANY', 1, 529], [51.51, -0.13, 'UNITED KINGDOM', 2, 523],
  [31.23, 121.47, 'CHINA', 1, 449], [43.65, -79.38, 'CANADA', 1, 337], [48.86, 2.35, 'FRANCE', 0, 322],
  [-33.87, 151.21, 'AUSTRALIA', 0, 314], [52.37, 4.9, 'NETHERLANDS', 2, 298], [55.76, 37.62, 'RUSSIA', 0, 251],
  [35.68, 139.69, 'JAPAN', 2, 222], [-23.55, -46.63, 'BRAZIL', 1, 175], [20.59, -100.39, 'MEXICO', 2, 175]];
const NODE_W = NODES.map((n) => 0.75 + 0.55 * Math.log(n[4] / 150) / Math.log(5427 / 150));   // tamaño del anillo según cuántos centros tiene
export const DOM = [[0, 1], [1, 3], [2, 0]];   // cada ofrenda tiñe con dos de los cuatro colores (igual que su hilera)
// composición: los servidores forman un anillo abierto frente a quien mira; la esfera flota sobre su centro.
// Al descender, el anillo se hunde bajo la esfera; debajo aparece el mundo y la esfera queda orbitando encima de él.
const CDIST = 9, RING_R = 6, N_MONO = 11, SPH_H = 5.2;            // centro del anillo (m al frente), radio, monolitos, altura de la esfera
const GLOBE_R = 1.5, GLOBE_C = new V(0, -1.35, -3.6), ORBIT_R = 2.15, ORBIT_H = 0.85;   // el mundo queda bajo la vista; la esfera orbita por encima
// tiempos de la secuencia (s)
// soltar 0–2.4 · emergen 0.4–6 · el códex corre por los hilos 2–9 · umbral 9–12 · descenso y vertido 12–19.5 · el mundo se cierra 19.5–25.5 · traspaso 25.5–31 · reposo
const T_WRITE0 = 2, T_WRITE1 = 9, T_UMB0 = 9, T_RISE0 = 12, T_RISE1 = 19.5, T_THR0 = 17, T_THR1 = 21, T_MORPH0 = 19.5, T_MORPH1 = 25.5, T_TR0 = 25.5, T_TR1 = 31;

const ll2v = (lat, lon) => { const a = lat * D2R, o = lon * D2R; return new V(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)); };
// Atenas al frente (+Z, mirando a quien está de pie), luego el giro: Rz(ROLL)·Rx(lat0)·Ry(−lon0)
const GEO_Q = new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), ROLL)
  .multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), ORIGIN[0] * D2R))
  .multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), -ORIGIN[1] * D2R));
const geo = (lat, lon) => ll2v(lat, lon).applyQuaternion(GEO_Q);
// azimutal equidistante desde Atenas, en el suelo: lo que en el globo queda arriba, en el disco queda al frente
function disc(s) { const n = s.clone().normalize(), c = Math.acos(THREE.MathUtils.clamp(n.z, -1, 1)) / Math.PI, f = Math.atan2(n.y, n.x); return [c * Math.cos(f), -c * Math.sin(f), c]; }
const clamp = THREE.MathUtils.clamp;
const sstep = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function instalarServidores(P, D) {
  const { THREAD, HUESO, LIMA, FONT, OFF_EL, TX, RITO, G, GlyphCloud, shared, toBits, loomPoint, LOOM_R, sonar, ROW_LAT } = D;
  const bone = () => new THREE.Color(HUESO);

  /* ---------- signo dentro de una esfera → píxeles ---------- */
  P.buildOrb = function () {
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({
      uniforms: { uOp: { value: 0 }, uC: { value: bone() } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*position); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uOp; uniform vec3 uC; varying vec3 vN; varying vec3 vV;
        void main(){ float f=1.-abs(dot(normalize(vN),vV)); float rim=pow(f,2.6);                 // vidrio: borde que brilla, centro casi transparente
          float hl=pow(max(0.,dot(reflect(-vV,normalize(vN)),normalize(vec3(-.4,.8,.3)))),40.)*.6;   // reflejo fino
          gl_FragColor=vec4(uC*(.6+rim*.7)+hl,(rim*.62+.035+hl)*uOp); }`,
    }));
    this.orb.renderOrder = 7; this.orb.visible = false; this.orb.frustumCulled = false; this.add(this.orb);
    this.pixels = new GlyphCloud(100, { fogK: 0 }); for (let i = 0; i < 100; i++) this.pixels.push(0, 0, 0, G.FULL, D.BLANCO, 0, 1);
    this.pixels.obj.renderOrder = 8; this.add(this.pixels.obj);
  };
  P.pixelSign = function (pts) {   // el trazo cuantizado en una grilla de 10×10 (fila 0 arriba)
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
    const s = 8.6 / Math.max(c - a, d - b, 1e-6), cx = (a + c) / 2, cy = (b + d) / 2, bits = new Uint8Array(100);
    for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 10; k++) {
      const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 10, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 10;
      const gx = Math.round((x - cx) * s + 4.5), gy = Math.round((cy - y) * s + 4.5);
      if (gx >= 0 && gx < 10 && gy >= 0 && gy < 10) bits[gy * 10 + gx] = 1;
    }
    return bits;
  };
  P.stampMotif = function (r, bits) {   // el signo en píxeles entra al dibujo de la hilera: hilo hueso sobre tafetán, repetido doce veces
    const C = this.cloth3[r], { NW, NP } = C, dd = C.pat.image.data, p0 = Math.floor((NP - 10) / 2);
    for (let m = 0; m < 12; m++) {
      const w0 = 19 + 48 * m;
      for (let p = p0 - 1; p <= p0 + 10; p++) for (let w = w0 - 1; w <= w0 + 10; w++) { const i = (p * NW + w) * 4; dd[i] = ((p + w) % 2) * 255; dd[i + 1] = 0; dd[i + 2] = 0; }
      for (let gy = 0; gy < 10; gy++) for (let gx = 0; gx < 10; gx++) if (bits[gy * 10 + gx]) {
        const p = p0 + 9 - gy, w = w0 + 9 - gx, i = (p * NW + w) * 4;   // visto desde dentro: u crece hacia la izquierda
        dd[i] = 255; dd[i + 1] = 255; dd[i + 2] = 255;
      }
    }
    C.pat.needsUpdate = true;
  };
  P.updateOrbSign = function (T, target, R) {   // 0–.7 la esfera envuelve el signo · .7–1.5 el signo se vuelve píxeles · 1.5–3 viaja · 3–3.6 se teje
    const from = this.sigilFrom, right = this.sigRight || new V(1, 0, 0), up = this.sigUp || new V(0, 1, 0);
    let p, rad, sigA, pixA, orbA;
    if (T < 1.5) { p = from.clone(); rad = this.DRAW_R ? this.DRAW_R * Math.SQRT2 * 1.2 / 1.15 : 0.21; orbA = 0; }
    else { const u = D.ease(Math.min(1, (T - 1.5) / 1.5)), r0 = this.DRAW_R ? this.DRAW_R * Math.SQRT2 * 1.2 / 1.15 : 0.21; p = from.clone().lerp(target, u); p.y += Math.sin(u * Math.PI) * 0.35; rad = THREE.MathUtils.lerp(r0, 0.13, u); orbA = 0; }
    sigA = 0; pixA = 1; orbA = 0;   // un solo sistema: los píxeles del dibujo viajan tal cual a su hilera
    if (T > 3) { const v = Math.min(1, (T - 3) / 0.6); orbA = 1 - v; rad *= 1 + v * 0.8; pixA *= 1 - v; }
    this.orb.visible = orbA > 0.01; this.orb.position.copy(p); this.orb.scale.setScalar(Math.max(1e-3, rad)); this.orb.material.uniforms.uOp.value = orbA;
    this.sigil.set(0, p.x, p.y, p.z, this.sigilSlot, D.BLANCO, rad * 1.5 * sigA, sigA); this.sigil.flush();
    const bits = R.pix, cell = rad * 1.15 / 10;
    for (let i = 0; i < 100; i++) {
      const gx = i % 10, gy = (i / 10) | 0, on = bits[i] && pixA > 0.01;
      const q = p.clone().addScaledVector(right, (gx - 4.5) * cell).addScaledVector(up, (4.5 - gy) * cell);
      this.pixels.set(i, q.x, q.y, q.z, G.FULL, D.BLANCO, on ? cell * 0.92 : 0, Math.min(1, pixA * 1.2));
    }
    this.pixels.flush();
  };
  P.hideOrb = function () { this.orb.visible = false; for (let i = 0; i < 100; i++) this.pixels.siz[i] = 0; this.pixels.dirty = true; this.pixels.flush(); };

  /* ---------- indicadores para agarrar el telar ---------- */
  P.buildGrabCue = function () {   // sin texto: anillos lima concéntricos que laten donde se agarra, y uno en la punta del mando
    this.grabCue = new GlyphCloud(12, { fogK: 0 }); for (let i = 0; i < 12; i++) this.grabCue.push(0, 0, 0, G.RING, new THREE.Color(LIMA), 0, 1);
    this.grabCue.obj.renderOrder = 9; this.add(this.grabCue.obj);
    this.grabTags = []; this.grabCueOp = 0;
  };
  P.updateGrabCue = function (dt, h) {
    const on = this.act === 3 && this.phase === 'listo' && this.actT > 1.5;
    this.grabCueOp += ((on ? 1 : 0) - this.grabCueOp) * Math.min(1, dt * 4);
    const op = this.grabCueOp, C = this.grabCue, lime = new THREE.Color(LIMA);
    for (let i = 0; i < 12; i++) C.siz[i] = 0;
    C.obj.visible = op > 0.01;
    if (op > 0.01) {
      const y = this.relYaw();   // tres asas en la esfera del telar, frente a la vista
      [[-0.28, 0.06], [0, -0.05], [0.28, 0.08]].forEach(([d, lat], i) => { const w = this.loom.localToWorld(loomPoint(y + d, lat, LOOM_R * 0.97));
        [0.22, 0.4, 0.6].forEach((s, k) => { const ph = (this.t * 0.8 + k / 3) % 1;   // ondas que se abren hacia afuera
          C.set(i * 3 + k, w.x, w.y, w.z, G.RING, lime, s * (0.75 + 0.5 * ph) * op, [1, .55, .25][k] * (1 - ph * 0.6) * op); }); });
      this.tracked().slice(0, 2).forEach((c, i) => { const p = this.rayPoint(c, 0.07, new V()); C.set(9 + i, p.x, p.y, p.z, G.RING, lime, (0.04 + 0.012 * Math.sin(this.t * 3.2)) * op, op); });
    }
    C.dirty = true; C.flush();
  };

  /* ---------- esfera suspendida: halo e hilo de luz hacia la mano ---------- */
  P.buildSuspension = function () {
    this.suspHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.htex, color: bone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.suspHalo.visible = false; this.add(this.suspHalo);
    const mkLine = (n) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aV', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => i / (n - 1)), 1));
      const l = new THREE.Line(g, new THREE.ShaderMaterial({
        uniforms: { uTime: shared.uTime, uOp: { value: 0 }, uC: { value: bone() }, uDir: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute float aV; varying float vV; void main(){ vV=aV; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float uTime, uOp, uDir; uniform vec3 uC; varying float vV;
          void main(){ float p=pow(fract(vV*3.-uTime*.45*uDir),14.); float e=smoothstep(0.,.08,vV)*smoothstep(1.,.92,vV);
            gl_FragColor=vec4(uC*(.7+p*1.4),uOp*(.32+p*.68)*(.35+.65*e)); }`,
      }));
      l.frustumCulled = false; l.visible = false; this.add(l); return l;
    };
    this.handThread = mkLine(40);              // de la esfera a la mano que la lanzó
    this.athensThread = mkLine(48);            // de la esfera a Atenas
    this.athensThread.material.uniforms.uC.value = new THREE.Color(LIMA).lerp(bone(), 0.55);
  };
  const setCurve = (line, a, b, sag) => {     // curva suave con caída, como un hilo
    const P_ = line.geometry.attributes.position, n = P_.count, m = a.clone().lerp(b, 0.5); m.y -= sag;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), u = 1 - t; P_.setXYZ(i, u * u * a.x + 2 * u * t * m.x + t * t * b.x, u * u * a.y + 2 * u * t * m.y + t * t * b.y, u * u * a.z + 2 * u * t * m.z + t * t * b.z); }
    P_.needsUpdate = true; line.visible = true;
  };

  /* ---------- umbral: el suelo se suelta y se abre una luz abajo ---------- */
  P.buildVoid = function () {
    const N = 3200, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const a = Math.random() * TAU, d = 0.4 + Math.pow(Math.random(), 0.6) * 9; seed.set([Math.cos(a) * d, Math.sin(a) * d, Math.random(), 0.3 + Math.random() * 0.4], i * 4); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    this.voidPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.018, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.voidPts.frustumCulled = false; this.voidPts.visible = false; this.voidSeed = seed; this.stage.add(this.voidPts);
    this.voidLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.htex, color: new THREE.Color('#aab8c8'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.voidLight.visible = false; this.stage.add(this.voidLight);
  };
  P.updateVoid = function (S, t) {
    const k = sstep(T_UMB0, T_UMB0 + 1.2, t) * (1 - sstep(T_RISE0 + 1, T_RISE0 + 4, t));
    this.voidPts.visible = this.voidLight.visible = k > 0.003; if (!this.voidPts.visible) return;
    const P_ = this.voidPts.geometry.attributes.position, C = this.voidPts.geometry.attributes.color, sd = this.voidSeed, u = Math.max(0, t - T_UMB0), O = S.O;
    for (let i = 0; i < P_.count; i++) { const x = sd[i * 4], z = sd[i * 4 + 1], d = Math.hypot(x, z), lift = d < 4 ? Math.pow(sd[i * 4 + 2], 3) * u * 0.35 * (4 - d) / 4 : 0;
      P_.setXYZ(i, O.x + x, O.y + lift, O.z + z); const c = sd[i * 4 + 3] * k * (lift > 0.05 ? 1.25 : 1); C.setXYZ(i, c * .9, c * .87, c * .8); }
    P_.needsUpdate = true; C.needsUpdate = true;
    const fw = new V(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)); this.voidLight.position.set(O.x, O.y - 2.6, O.z).addScaledVector(fw, 3.2);
    this.voidLight.scale.setScalar(9 + u * 0.6); this.voidLight.material.opacity = 0.45 * k;
  };
  /* ---------- servidores: monolitos de urdimbre (estelas oscuras envueltas en hilos; el códex cae por dentro) ---------- */
  P.buildServers = function () {
    const W = this.srvW = new THREE.Group(); W.visible = false; this.stage.add(W);   // en el centro de la composición, frente a quien mira
    const r = mulberry(11), C = new V(0, 0, 0), tp = [], tv = [], ts = [], tc = [], tm = [];
    this.monos = []; this.monoTops = [];
    const coreMat = (i) => new THREE.ShaderMaterial({ transparent: true, uniforms: { uFloor: { value: -1e5 }, uOp: { value: 0 } },
      vertexShader: 'varying vec3 vN, vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float uFloor, uOp; varying vec3 vN, vW; void main(){ if(vW.y<uFloor) discard; vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-abs(dot(V,vN)),3.);
        float d=length(cameraPosition-vW); vec3 c=(vec3(.03,.025,.022)+vec3(.85,.8,.72)*fr*.08)*exp(-d*.016); gl_FragColor=vec4(c,uOp); }` });
    for (let i = 0; i < N_MONO; i++) {
      const a = Math.PI * (0.22 + 1.56 * i / (N_MONO - 1)), H = 9 + r() * 8 + (Math.abs(Math.cos(a)) > 0.8 ? 4 : 0), wb = 0.9 + r() * 0.8, sides = 4 + ((r() * 3) | 0), top = 0.18 + r() * 0.2;
      const rr = RING_R + (r() - .5) * 2, cx = Math.sin(a) * rr, cz = Math.cos(a) * rr;   // el hueco del anillo (+z local) mira hacia quien llega
      const geo = new THREE.CylinderGeometry(wb * top, wb, H, sides, 1, false); geo.translate(0, H / 2, 0);
      const core = new THREE.Mesh(geo, coreMat(i)); core.position.set(cx, 0, cz); core.rotation.y = r() * 6;
      const lean = new V(-cx, 0, -cz).normalize().multiplyScalar(0.05 + r() * 0.06); core.rotateOnWorldAxis(new V(lean.z, 0, -lean.x), lean.length());
      core.renderOrder = 2; W.add(core); core.updateMatrix(); this.monos.push({ core, H, base: core.position.clone() });
      this.monoTops.push(new V(0, H * 0.99, 0).applyMatrix4(core.matrix));
      const threads = 70 + ((r() * 40) | 0), o = i % 3;
      for (let k = 0; k < threads; k++) {   // hilos sobre las caras; algunos quedan sueltos arriba, como urdimbre
        const ang = k / threads * TAU, rad = (y) => (wb + (wb * top - wb) * y) * (Math.cos(Math.PI / sides) / Math.cos(((ang + Math.PI / sides) % (2 * Math.PI / sides)) - Math.PI / sides)) * 1.02;
        const seg = 16, extra = r() < .25 ? 0.25 + r() * 0.5 : 0, sd = r(), c = THREAD[DOM[o][k % 2]];
        for (let j = 0; j < seg; j++) for (const y of [j / seg, (j + 1) / seg]) { const yy = y * (1 + extra), rad0 = yy <= 1 ? rad(yy) : rad(1) * (1 + (yy - 1) * 2.5);
          const lp = new V(Math.cos(ang) * rad0, yy * H, Math.sin(ang) * rad0).applyMatrix4(core.matrix); tp.push(lp.x, lp.y, lp.z); tv.push(yy); ts.push(sd); tc.push(c.r, c.g, c.b); tm.push(i); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(tv, 1));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(ts, 1)); g.setAttribute('aC', new THREE.Float32BufferAttribute(tc, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(tm, 1));
    this.monoLines = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: shared.uTime, uRise: { value: new Array(N_MONO).fill(0) }, uH: { value: this.monos.map((m) => m.H) }, uWrite: { value: 0 }, uOp: { value: 0 }, uFloor: { value: -1e5 } },
      vertexShader: `attribute float aV, aS, aM; attribute vec3 aC; uniform float uRise[${N_MONO}], uH[${N_MONO}]; varying float vV, vS, vD, vY; varying vec3 vC;
        void main(){ int m=int(aM+.5); float rs=0., hh=0.; for(int i=0;i<${N_MONO};i++){ if(i==m){ rs=uRise[i]; hh=uH[i]; } }
          vec3 p=position; p.y-=(1.-rs)*(hh+.2); vV=aV; vS=aS; vC=aC; vec4 w=modelMatrix*vec4(p,1.); vY=w.y; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime, uWrite, uOp, uFloor; varying float vV, vS, vD, vY; varying vec3 vC;
        void main(){ if(vY<uFloor) discard; float bits=step(.5,fract(sin(floor(vV*90.+vS*40.)*12.9898)*43758.5));
          float head=pow(fract(vV*1.3+uTime*(.06+vS*.08)+vS*7.),26.)*uWrite;          // el códex cae por dentro de los hilos
          vec3 bone=vec3(.9,.86,.78); vec3 c=bone*(.09+.07*bits)+vC*head*(1.6+bits)+bone*head*.35;
          float a=(.5+.5*smoothstep(1.,.0,vV-1.))*exp(-vD*.016)*smoothstep(0.,.08,vV)*uOp; gl_FragColor=vec4(c*a,1.); }` }));
    this.monoLines.frustumCulled = false; this.monoLines.renderOrder = 3; W.add(this.monoLines);
    // suelo del anillo: círculos concéntricos de puntos
    const fp = [], fc = []; for (let k = 0; k < 22; k++) { const rr = 0.8 + k * 0.45, m = Math.floor(rr * 36); for (let j = 0; j < m; j++) { const a = j / m * TAU; fp.push(Math.cos(a) * rr, 0.01, Math.sin(a) * rr); const gg = 0.05 + 0.22 * Math.exp(-k * 0.18); fc.push(gg, gg * .96, gg * .9); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3));
    this.monoFloor = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.03, map: this.dotTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); this.monoFloor.frustumCulled = false; W.add(this.monoFloor);
    // hilos de luz de la esfera a la cima de cada monolito
    const lp = new Float32Array(N_MONO * 2 * 3), lv = new Float32Array(N_MONO * 2), lc = new Float32Array(N_MONO * 2 * 3);
    for (let i = 0; i < N_MONO; i++) { lv[i * 2] = 0; lv[i * 2 + 1] = 1; const c = THREAD[DOM[i % 3][0]]; lc.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aV', new THREE.BufferAttribute(lv, 1)); lg.setAttribute('aC', new THREE.BufferAttribute(lc, 3));
    this.monoThreads = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uOp: { value: 0 } },
      vertexShader: 'attribute float aV; attribute vec3 aC; varying float vV; varying vec3 vC; void main(){ vV=aV; vC=aC; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uTime, uOp; varying float vV; varying vec3 vC; void main(){ float p=pow(fract(vV*4.-uTime*.5),12.); gl_FragColor=vec4(vC*(.5+p*1.4),uOp*(.25+p*.75)); }' }));
    this.monoThreads.frustumCulled = false; this.add(this.monoThreads); this.monoThreads.visible = false;
    this.buildWorld(); this.buildVoid(); this.buildPour(); this.buildOrbit();
  };

  /* ---------- el mundo: tierra iluminada, atmósfera, red viva entre países ---------- */
  P.buildWorld = function () {
    const WG = this.worldG = new THREE.Group(); WG.visible = false; this.stage.add(WG);
    const raw = atob(LAND.b64), landAt = (row, lo) => row >= 0 && row < LAND.nlat && (raw.charCodeAt((row * LAND.nlon + lo) >> 3) >> (7 - ((row * LAND.nlon + lo) & 7))) & 1;
    const S = [], Dd = [], K = [], Tt = [], O = [], Gg = [], Ww = [], Cc = [];
    const add = (s, k, t = 0, o = -1, w = 1, c = null) => { const [x, z, g] = disc(s); S.push(s.x, s.y, s.z); Dd.push(x, z); K.push(k); Tt.push(t); O.push(o); Gg.push(g); Ww.push(w); const cc = c || { r: 0, g: 0, b: 0 }; Cc.push(cc.r, cc.g, cc.b); };
    for (let rr = 0; rr < LAND.nlat * 2; rr++) for (let lo = 0; lo < 720; lo++) if (landAt(rr >> 1, lo >> 1)) add(geo(LAND.lat0 + rr / 2 + 0.25, -180 + lo / 2 + 0.25), 1);   // tierra cada medio grado
    const NO = 14000; for (let i = 0; i < NO; i++) { const y = 1 - 2 * (i + .5) / NO, r0 = Math.sqrt(1 - y * y), th = i * 2.39996323; add(new V(Math.cos(th) * r0, y, Math.sin(th) * r0), 0); }   // océano, sin anillos en los polos
    for (let la = -60; la <= 60; la += 30) for (let lo = 0; lo < 360; lo += 1.5) add(geo(la, lo), 5);   // retícula, apenas
    for (let lo = 0; lo < 360; lo += 30) for (let la = -80; la <= 80; la += 1.5) add(geo(la, lo), 5);
    this.nodeDirs = NODES.map(([la, lo]) => geo(la, lo));
    const r = mulberry(12), arcs = [];
    NODES.forEach((n, j) => { this.nodeDirs.map((d, k) => [k, this.nodeDirs[j].angleTo(d)]).filter(([k]) => k !== j).sort((a, b) => a[1] - b[1]).slice(0, 2)
      .forEach(([k]) => { if (!arcs.some(([a, b]) => (a === j && b === k) || (a === k && b === j))) arcs.push([j, k]); }); });
    this.arcs = arcs;
    arcs.forEach(([j, k], ai) => {   // arcos entre países vecinos
      const a = this.nodeDirs[j], b = this.nodeDirs[k], om = a.angleTo(b), ax = new V().crossVectors(a, b).normalize(), n = Math.max(30, Math.floor(om * 420)), o = NODES[j][3];
      for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(ax, om * t)).multiplyScalar(1 + 0.14 * Math.sin(Math.PI * t) * om); add(p, 2, t, o, 1, THREAD[DOM[o][i % 2]]); }
    });
    NODES.forEach((n, j) => { const o = n[3]; for (let f = 0; f < 9; f++) {   // micelio: filamentos que se ramifican sobre la superficie
      let p = this.nodeDirs[j].clone(), d = new V(r() - .5, r() - .5, r() - .5).cross(p).normalize();
      for (let i = 0; i < 26; i++) { d.add(new V(r() - .5, r() - .5, r() - .5).multiplyScalar(0.5)).cross(p).cross(p).negate().normalize(); p.addScaledVector(d, 0.012).normalize(); add(p.clone().multiplyScalar(1.003), 6, i / 26, o, 1, THREAD[DOM[o][f % 2]]); } } });
    NODES.forEach((n, j) => add(this.nodeDirs[j].clone().multiplyScalar(1.01), 3, 1, n[3], NODE_W[j], THREAD[DOM[n[3]][0]]));
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(Float32Array.from(a), k);
    g.setAttribute('position', f(S, 3)); g.setAttribute('aS', f(S, 3)); g.setAttribute('aD', f(Dd, 2)); g.setAttribute('aK', f(K, 1)); g.setAttribute('aT', f(Tt, 1));
    g.setAttribute('aO', f(O, 1)); g.setAttribute('aG', f(Gg, 1)); g.setAttribute('aW', f(Ww, 1)); g.setAttribute('aC', f(Cc, 3));
    const NN = NODES.length;
    this.worldMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { uTime: shared.uTime, uViewH: shared.uViewH, uRot: { value: new THREE.Matrix3() }, uGC: { value: GLOBE_C.clone() }, uGR: { value: GLOBE_R }, uDC: { value: new V(0, -8, -CDIST) }, uDR: { value: 40 },
        uM: { value: 0 }, uOp: { value: 0 }, uLand: { value: 0 }, uThr: { value: 0 }, uTr: { value: 0 }, uFocus: { value: -1 }, uL: { value: new V(-0.6, 0.55, 0.6).normalize() },
        uSite: { value: this.nodeDirs.map((d) => d.clone()) }, uSW: { value: NODE_W.slice() }, uC1: { value: NODES.map((n) => THREAD[DOM[n[3]][0]]) }, uC2: { value: NODES.map((n) => THREAD[DOM[n[3]][1]]) } },
      vertexShader: `attribute vec3 aS, aC; attribute vec2 aD; attribute float aK, aT, aO, aG, aW;
        uniform float uTime, uViewH, uGR, uDR, uM, uOp, uLand, uThr, uTr, uFocus; uniform vec3 uGC, uDC, uL; uniform mat3 uRot;
        uniform vec3 uSite[${NN}], uC1[${NN}], uC2[${NN}]; uniform float uSW[${NN}]; varying vec3 vC; varying float vA, vK;
        float nz(vec3 p){ return sin(p.x*5.1+sin(p.y*3.7)*2.)*cos(p.y*4.3+p.z*2.9)*.5+sin(p.z*6.3+p.x*2.2)*.5; }
        void main(){
          float m=clamp(uM*1.7-aG*.7,0.,1.); m=m*m*(3.-2.*m);                               // el disco se cierra desde Atenas hacia el antípoda
          vec3 n=uRot*aS; vec3 nn=normalize(n);
          vec3 pd=uDC+vec3(aD.x*uDR,0.,aD.y*uDR); if(aK>1.5&&aK<2.5) pd.y+=(length(aS)-1.)*uDR*.4;
          vec3 pg=uGC+n*uGR; vec3 p=mix(pd,pg,m); p.y+=sin(m*3.1416)*uGR*.6*aG;
          vec4 wp=modelMatrix*vec4(p,1.); vec4 mv=viewMatrix*wp; gl_Position=projectionMatrix*mv;
          vec3 wn=normalize(mat3(modelMatrix)*nn); float face=dot(wn,normalize(cameraPosition-wp.xyz));
          float lit=mix(.6,max(0.,dot(nn,uL)),m), rim=pow(1.-max(0.,face),3.)*m, vis=mix(1.,smoothstep(-.04,.2,face),m);
          vec3 bone=vec3(.9,.87,.8), c=bone; float a=1., sz=1.;
          if(aK<.5){ c=vec3(.82,.86,.95)*(.06+.12*lit+.22*rim); a=uLand*.9; sz=.8; }
          else if(aK<1.5){ c=bone*(.16+.72*lit+.35*rim); a=uLand; }
          else if(aK<2.5){ float pu=.35+.65*pow(sin(aT*9.-uTime*1.6+aO)*.5+.5,6.); c=aC*(.6+pu*1.2); a=step(aT,uThr)*pu; sz=1.5; }
          else if(aK<3.5){ c=aC*1.4; a=step(.99,uThr); sz=5.*aW*(1.+uTr*(.25+.25*sin(uTime*2.4+aO*2.))); }
          else if(aK<5.5){ c=bone*.1; a=m*uLand; sz=.7; }
          else { c=aC*.8; a=uThr*(1.-aT)*(.6+.4*sin(uTime*2.+aT*9.)); sz=1.1; }
          if(aK<1.5 && uTr>0.){   // el color del telar se posa en cada país y se expande, orgánico
            float best=0.; vec3 bc=c; for(int j=0;j<${NN};j++){ float d=acos(clamp(dot(normalize(aS),uSite[j]),-1.,1.))+.18*nz(aS*2.+float(j));
              float w=exp(-pow(d/max(.01,.55*uSW[j]*uTr),2.)*1.5); if(w>best){ best=w; bc=mix(uC1[j],uC2[j],nz(aS*3.+float(j))*.5+.5); } }
            float w=smoothstep(.12,.6,best); c=mix(c,bc*(aK<.5?.7:(.45+1.*lit)),w*(aK<.5?.6:.9)); }
          float f=uFocus<0.?1.:(abs(aO-uFocus)<.5?1.7:(aK>1.5?.35:.85)); vC=c*f; vA=a*vis*uOp; vK=aK;
          gl_PointSize=vA<.003?0.:clamp(.011*sz*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),1.,24.); }`,
      fragmentShader: `varying vec3 vC; varying float vA, vK;
        void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; float a; if(vK>2.5&&vK<3.5) a=smoothstep(.5,.42,r)*smoothstep(.3,.36,r)+smoothstep(.17,.11,r); else a=smoothstep(.5,.15,r);
          if(a<.02) discard; gl_FragColor=vec4(vC,vA*a); }` });
    const pts = new THREE.Points(g, this.worldMat); pts.frustumCulled = false; WG.add(pts);
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R * 1.06, 64, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      uniforms: { uL: this.worldMat.uniforms.uL, uOp: { value: 0 } }, vertexShader: 'varying vec3 vN, vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform vec3 uL; uniform float uOp; varying vec3 vN, vW; void main(){ vec3 V=normalize(cameraPosition-vW); float f=pow(1.-abs(dot(V,vN)),3.); float l=.35+.65*max(0.,dot(-vN,uL)); gl_FragColor=vec4(vec3(.62,.7,.82)*f*l*.55*uOp,1.); }' }));
    this.atmo.position.copy(GLOBE_C); WG.add(this.atmo);
    this.globeQ = new THREE.Quaternion(); this.packets = [0, 1, 2].map((o) => ({ o, s: o * 1.3, path: NODES.map((n, j) => [j, n]).filter(([, n]) => n[3] === o).sort((a, b) => a[1][1] - b[1][1]).map(([j]) => j) }));
    const N = 3 * 46, pg2 = new THREE.BufferGeometry(); pg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    pg2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.packetPts = new THREE.Points(pg2, new THREE.PointsMaterial({ size: 0.035, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.packetPts.frustumCulled = false; this.packetPts.visible = false; this.add(this.packetPts);
    this.pkRing = new GlyphCloud(3, { fogK: 0 }); for (let i = 0; i < 3; i++) this.pkRing.push(0, 0, 0, G.RING, new THREE.Color(LIMA), 0, 1); this.pkRing.obj.renderOrder = 22; this.add(this.pkRing.obj);
    this.packetW = [new V(), new V(), new V()];
  };
  P.globeLocal = function (dir, lift = 0, out = new V()) {   // punto del globo (en coordenadas del mundo) para una dirección en el marco del mapa
    return out.copy(dir).applyQuaternion(this.globeQ).multiplyScalar(GLOBE_R * (1.01 + lift)).add(GLOBE_C);
  };
  P.updatePackets = function (dt, vis) {   // cada ofrenda viaja de país en país por sus arcos
    const P_ = this.packetPts.geometry.attributes.position, C = this.packetPts.geometry.attributes.color, q = new V();
    this.packetPts.visible = vis > 0.01; if (!this.packetPts.visible) return;
    this.worldG.updateMatrixWorld();
    this.packets.forEach((pk, idx) => { pk.s += dt / 4.5; const L = pk.path.length;
      const at = (s) => { const i = Math.floor(s) % L, t = s - Math.floor(s), a = this.nodeDirs[pk.path[i]], b = this.nodeDirs[pk.path[(i + 1) % L]], om = a.angleTo(b), ax = new V().crossVectors(a, b).normalize();
        const tt = t * t * (3 - 2 * t); return a.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(ax, om * tt)).multiplyScalar(1 + 0.16 * Math.sin(Math.PI * tt) * Math.max(om, .4)); };
      for (let k = 0; k < 46; k++) { const d = at(Math.max(0, pk.s - k * 0.006)), w = this.worldG.localToWorld(this.globeLocal(d, 0, q)), i = idx * 46 + k; if (k === 0) this.packetW[idx].copy(w);
        P_.setXYZ(i, w.x, w.y, w.z); const g = vis * (k === 0 ? 1.6 : 0.9 * (1 - k / 46)), c = THREAD[DOM[pk.o][0]]; C.setXYZ(i, (c.r * .4 + .6) * g, (c.g * .4 + .58) * g, (c.b * .4 + .52) * g); } });
    P_.needsUpdate = true; C.needsUpdate = true;
  };
  P.packetTarget = function () { if (!this.packetPts.visible) return null; const h = this.head(new V()), yaw = this.headYaw(), f = new V(-Math.sin(yaw), -0.4, -Math.cos(yaw)).normalize(); let best = null, bd = -2;
    for (const w of this.packetW) { const d = w.clone().sub(h).normalize().dot(f); if (d > bd) { bd = d; best = w; } } return best && best.clone(); };

  /* ---------- el vertido y la órbita ---------- */
  P.buildPour = function () {   // tres corrientes trenzadas que bajan de la esfera hacia el mundo
    const N = 3 * 900, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.pour = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pour.frustumCulled = false; this.pour.visible = false; this.pourJ = Float32Array.from({ length: N }, () => Math.random()); this.add(this.pour);
  };
  P.updatePour = function (t, top, bottom, k) {
    this.pour.visible = k > 0.01; if (!this.pour.visible) return;
    const P_ = this.pour.geometry.attributes.position, C = this.pour.geometry.attributes.color, J = this.pourJ, H = top.y - bottom.y;
    for (let o = 0; o < 3; o++) for (let i = 0; i < 900; i++) { const n = o * 900 + i, u = (J[n] + t * 0.08) % 1, a = u * 16 + o * 2.1 + J[n] * 0.3, rad = 0.25 + u * 2.4 * (0.7 + 0.3 * k);
      P_.setXYZ(n, top.x + Math.cos(a) * rad, top.y - u * H * Math.min(1, k * 1.4), top.z + Math.sin(a) * rad); const c = THREAD[DOM[o][i % 2]], g = k * (0.35 + 0.7 * (1 - u)); C.setXYZ(n, c.r * g, c.g * g, c.b * g); }
    P_.needsUpdate = true; C.needsUpdate = true;
  };
  P.buildOrbit = function () {   // la órbita del telar sobre el mundo, y su hilo trenzado hacia la tierra
    const op = [], oc = []; for (let i = 0; i < 360; i++) { const a = i / 360 * TAU; op.push(Math.cos(a) * ORBIT_R, GLOBE_C.y + GLOBE_R + ORBIT_H + 0.08 * Math.sin(a * 2), GLOBE_C.z + Math.sin(a) * ORBIT_R); oc.push(.16, .155, .145); }
    const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); og.setAttribute('color', new THREE.Float32BufferAttribute(oc, 3));
    this.orbitPath = new THREE.Points(og, new THREE.PointsMaterial({ size: 0.02, map: this.dotTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.orbitPath.frustumCulled = false; this.worldG.add(this.orbitPath);
    const N = 3 * 220, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.braid = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.022, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.braid.frustumCulled = false; this.braid.visible = false; this.add(this.braid);
  };
  P.orbitPos = function (a, out = new V()) { return out.set(Math.cos(a) * ORBIT_R, GLOBE_C.y + GLOBE_R + ORBIT_H + 0.08 * Math.sin(a * 2), GLOBE_C.z + Math.sin(a) * ORBIT_R); };
  P.updateBraid = function (t, from, to, k) {
    this.braid.visible = k > 0.01; if (!this.braid.visible) return;
    const P_ = this.braid.geometry.attributes.position, C = this.braid.geometry.attributes.color, mid = from.clone().lerp(to, 0.5).add(new V(0, 0.35, 0)), q = new V();
    for (let o = 0; o < 3; o++) for (let i = 0; i < 220; i++) { const n = o * 220 + i, u = (i / 220 + t * 0.12) % 1, w = 1 - u, tw = u * 18 + o * 2.1 - t * 2;
      q.set(0, 0, 0).addScaledVector(from, w * w).addScaledVector(mid, 2 * w * u).addScaledVector(to, u * u).add(new V(Math.cos(tw), Math.sin(tw), Math.cos(tw * .7)).multiplyScalar(0.035 * Math.sin(Math.PI * u)));
      P_.setXYZ(n, q.x, q.y, q.z); const c = THREAD[DOM[o][i % 2]], g = k * (0.25 + 0.55 * Math.sin(Math.PI * u)); C.setXYZ(n, c.r * g, c.g * g, c.b * g); }
    P_.needsUpdate = true; C.needsUpdate = true;
  };

  /* ---------- lanzamiento → servidores → descenso → mundo ---------- */
  P.launchToServers = function (G_) {
    const hl = this.stage.worldToLocal(this.head(new V())), stQi = this.stage.getWorldQuaternion(new THREE.Quaternion()).invert();
    const cq = G_.c.getWorldQuaternion(new THREE.Quaternion()), fwd = new V(0, 0, -1).applyQuaternion(cq).applyQuaternion(stQi).setY(0);
    const yaw = this.headYaw() - this.stage.rotation.y, dirH = new V(-Math.sin(yaw), 0, -Math.cos(yaw));
    const O = new V(hl.x, hl.y - 1.6, hl.z);   // el suelo bajo quien mira
    const C = O.clone().addScaledVector(dirH, CDIST), SW = C.clone().add(new V(0, SPH_H, 0));
    const P0 = this.loom.position.clone(), P1 = P0.clone().add(new V(0, 1.2, 0)).addScaledVector(dirH, 1.5), P2 = SW.clone().add(new V(0, 1.0, 0)).addScaledVector(dirH, -2);
    this.srv = { t: 0, P: [P0, P1, P2, SW], SW, C, O, yaw: Math.atan2(-dirH.x, -dirH.z), hand: G_.c, stage: 'pasillo', s0: this.loom.scale.x, q0: this.loom.quaternion.clone(), a0: null };
    this.srvW.position.copy(C); this.srvW.rotation.set(0, this.srv.yaw, 0); this.srvW.scale.setScalar(1); this.srvW.visible = true;
    this.worldG.position.copy(O); this.worldG.rotation.set(0, this.srv.yaw, 0); this.worldG.visible = true; this.globeQ.identity();
    this.phase = 'servidores'; this.spin = null; sonar('lanzamiento'); this.setHud();
  };
  P.suspendedWorld = function (out) { return this.stage.localToWorld(out.copy(this.loom.position)); };
  P.updateServers = function (dt, h) {
    const S = this.srv; S.t += dt; const t = S.t;
    // 1 · soltar: la esfera vuela sobre el centro del anillo y queda suspendida, girando
    const u = Math.min(1, t / 2.4), s = u * u * (3 - 2 * u), a = 1 - s, [P0, P1, P2, P3] = S.P;
    const e = sstep(T_RISE0, T_RISE1, t), m = sstep(T_MORPH0, T_MORPH1, t);
    const SWnow = P3.clone().add(new V(0, -2.2 * e, 0));   // durante el descenso baja un poco; los servidores se hunden mucho más
    if (u < 1) this.loom.position.set(0, 0, 0).addScaledVector(P0, a * a * a).addScaledVector(P1, 3 * a * a * s).addScaledVector(P2, 3 * a * s * s).addScaledVector(P3, s * s * s);
    else this.loom.position.lerp(SWnow.clone().add(new V(0, 0.06 * Math.sin(t * 0.9), 0)), 1 - Math.exp(-dt * 1.5));
    if (m > 0) {   // opción B: la esfera pasa a orbitar por encima del mundo, nunca a su lado
      if (S.a0 == null) { const rel = this.worldG.worldToLocal(this.suspendedWorld(new V())); S.a0 = Math.atan2(rel.z - GLOBE_C.z, rel.x); }
      const ang = S.a0 + Math.max(0, t - T_MORPH0) * 0.12 * (0.3 + 0.7 * m), orb = this.stage.worldToLocal(this.worldG.localToWorld(this.orbitPos(ang)));
      this.loom.position.lerp(orb, m);
    }
    const targetScale = THREE.MathUtils.lerp(0.32, 0.075, m);
    this.loom.scale.setScalar(THREE.MathUtils.lerp(S.s0, targetScale, s));
    this.loom.quaternion.copy(S.q0).slerp(this.qId || (this.qId = new THREE.Quaternion()), s); this.loom.rotateY(t * 0.25);
    const sw = this.suspendedWorld(new V());
    const Hh = this.suspHalo; Hh.visible = true; Hh.position.copy(sw); Hh.scale.setScalar((1.6 + 0.1 * Math.sin(t * 1.3)) * THREE.MathUtils.lerp(4, 1, m)); Hh.material.opacity = Math.min(0.45, t / 3) * (0.8 + 0.2 * Math.sin(t * 1.7));
    const hand = S.hand && S.hand.visible !== false && this.tracked().includes(S.hand) ? S.hand.getWorldPosition(new V()) : h.clone().add(new V(0, -0.45, 0));
    setCurve(this.handThread, sw, hand, 0.25 + 0.1 * Math.sin(t)); this.handThread.material.uniforms.uOp.value = Math.min(1, t / 1.5) * (1 - sstep(4, 8, t)); this.handThread.material.uniforms.uDir.value = -1;
    this.handThread.visible = t < 8;
    this.sea.visible = false;
    // 2 · emergen del suelo, del más cercano al más lejano · 3 · el códex corre por sus hilos
    const rise = this.monos.map((mo, i) => sstep(0.4 + i * 0.35, 3.2 + i * 0.35, t)), lm = this.monoLines.material.uniforms;
    lm.uRise.value = rise; lm.uWrite.value = sstep(T_WRITE0, T_WRITE1, t); const rOp = sstep(0.2, 0.9, t) * (1 - sstep(0.75, 1, e));
    lm.uOp.value = rOp * (1 - 0.4 * sstep(T_UMB0, T_RISE0, t)); this.monoFloor.material.opacity = rOp * (1 - sstep(0, 0.4, e));
    this.srvW.updateMatrixWorld(); const floorY = t < 6.5 ? this.srvW.localToWorld(new V()).y + 0.01 : -1e5; lm.uFloor.value = floorY;
    this.monos.forEach((mo, i) => { mo.core.position.y = -(1 - rise[i]) * (mo.H + 0.2); mo.core.material.uniforms.uFloor.value = floorY; mo.core.material.uniforms.uOp.value = rOp; });
    // hilos de luz de la esfera a las cimas
    const TP = this.monoThreads.geometry.attributes.position, tO = sstep(T_WRITE0, T_WRITE0 + 2, t) * (1 - sstep(T_UMB0, T_RISE0 + 2, t));
    this.monoThreads.visible = tO > 0.01; if (this.monoThreads.visible) { this.monos.forEach((mo, i) => { mo.core.updateMatrixWorld(); const top = mo.core.localToWorld(new V(0, mo.H * 0.98, 0)); TP.setXYZ(i * 2, sw.x, sw.y - 0.4, sw.z); TP.setXYZ(i * 2 + 1, top.x, top.y, top.z); }); TP.needsUpdate = true; this.monoThreads.material.uniforms.uOp.value = tO * 0.8; }
    // 4 · umbral: el suelo se suelta, luz abajo, una línea breve (en la guía)
    this.updateVoid(S, t);
    if (t > T_UMB0 && S.stage === 'pasillo') { S.stage = 'umbral'; this.setHud(); }
    // 5 · descenso: los servidores se hunden desde el centro de la composición y quedan bajo la esfera; la esfera vierte
    this.srvW.position.y = S.O.y - 26 * e * e; this.srvW.scale.setScalar(1 - 0.45 * e); this.srvW.visible = rOp > 0.003;
    this.vigOp = 0.55 * sstep(T_RISE0 - 0.5, T_RISE0 + 1.5, t) * (1 - sstep(T_MORPH0, T_MORPH0 + 2.5, t));
    this.pourK = sstep(T_RISE0 + 0.5, T_RISE0 + 3, t) * (1 - sstep(T_MORPH0 - 0.5, T_MORPH0 + 3, t));
    const wu = this.worldMat.uniforms; this.worldG.updateMatrixWorld();
    const discC = new V(0, -9 - 18 * e, -CDIST); wu.uDC.value.copy(discC); wu.uDR.value = THREE.MathUtils.lerp(40, 9, e); wu.uOp.value = sstep(T_RISE0 + 1, T_RISE0 + 4, t);
    wu.uLand.value = sstep(0.2, 0.7, e); wu.uThr.value = sstep(T_THR0, T_THR1, t);
    this.updatePour(t, sw.clone().add(new V(0, -0.3, 0)), this.worldG.localToWorld(discC.clone()), this.pourK);
    // 6 · el disco se cierra en un globo bajo la vista; la esfera orbita encima
    wu.uM.value = m; this.atmo.material.uniforms.uOp.value = sstep(0.75, 1, m); this.orbitPath.material.opacity = sstep(0.6, 1, m) * 0.9;
    if (e > 0.02 && S.stage === 'umbral') { S.stage = 'elevar'; this.setHud(); }
    if (m > 0.02 && S.stage === 'elevar') { S.stage = 'mundo'; this.setHud(); }
    // 7 · traspaso: los colores del telar viajan y se expanden; las ofrendas recorren sus países
    wu.uTr.value = sstep(T_TR0 + 0.8, T_TR1 - 0.5, t);
    const near = this.worldG.localToWorld(this.globeLocal(this.nodeDirs[(Math.floor(t / 6) * 5) % NODES.length], 0, new V()));
    this.updateBraid(t, sw, near, sstep(0.7, 1, m) * (0.5 + 0.8 * sstep(T_TR0, T_TR0 + 1, t)));
    this.updateSpin(); wu.uRot.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(this.globeQ));
    this.updatePackets(dt, sstep(T_TR0, T_TR0 + 2, t));
    if (t > T_TR1 && this.phase === 'servidores') { this.phase = 'reposo'; this.landT = this.t; this.landPos = this.loom.position.clone(); this.setHud(); sonar('aterrizaje'); }
  };

  /* ---------- señalar una ofrenda y girar el mundo con la mano ---------- */
  P.packetHover = function (c) {   // ¿apunta el mando a una ofrenda en viaje?
    c.getWorldPosition(this.tmp); c.getWorldQuaternion(this.q); const o = this.tmp.clone(), d = new V(0, 0, -1).applyQuaternion(this.q);
    let best = -1, bd = 0.07; this.packetW.forEach((w, i) => { const v = w.clone().sub(o), al = v.dot(d); if (al < 0.3) return; const ang = Math.sqrt(Math.max(0, v.lengthSq() - al * al)) / al; if (ang < bd) { bd = ang; best = i; } });
    return best;
  };
  P.beginSpin = function (c) { c.getWorldQuaternion(this.q); this.spin = { c, d0: new V(0, 0, -1).applyQuaternion(this.q), q0: this.globeQ.clone() }; this.pulse(0.3, 30); };
  P.updateSpin = function () {   // arrastrar: el mundo gira como si lo tomaras de su superficie; la ofrenda sigue su ruta
    const S = this.spin; if (!S) return; S.c.getWorldQuaternion(this.q); const d1 = new V(0, 0, -1).applyQuaternion(this.q);
    const wq = this.worldG.getWorldQuaternion(new THREE.Quaternion()), wi = wq.clone().invert();
    const dq = new THREE.Quaternion().setFromUnitVectors(S.d0.clone().applyQuaternion(wi), d1.clone().applyQuaternion(wi));
    const amp = new THREE.Quaternion().slerp(dq, 1).multiply(dq).multiply(dq);   // ×3: girar sin estirar el brazo
    this.globeQ.copy(amp.multiply(S.q0)).normalize();
  };
  P.updateRecognition = function (dt, h) {
    const on = this.act === 3 && (this.phase === 'reposo' || (this.phase === 'servidores' && this.srv && this.srv.t > T_TR0 + 2));
    let hit = -1, hc = null; if (on) for (const c of this.tracked()) { const k = this.packetHover(c); if (k >= 0) { hit = k; hc = c; } }
    if (this.spin) { hit = this.recHover; hc = this.spin.c; }
    if (hit !== this.recHover) { this.recHover = hit; this.recDwell = 0; this.worldMat.uniforms.uFocus.value = hit; if (hit >= 0) { this.drawRecLabel(this.packets[hit].o); this.pulse(0.2, 20); } }
    const R = this.pkRing; for (let i = 0; i < 3; i++) R.siz[i] = 0;
    if (hit >= 0) { const w = this.packetW[hit]; R.set(0, w.x, w.y, w.z, G.RING, new THREE.Color(LIMA), 0.11 + 0.01 * Math.sin(this.t * 4), 1);
      this.recDwell += dt; if (this.recDwell > 0.7 && !this.foundSet.has(hit)) { this.foundSet.add(hit); sonar('nudo'); }
      const L = this.recLabel, dir = w.clone().sub(h), dist = dir.length(); L.scale.setScalar(clamp(dist / 4, 0.6, 2)); L.position.copy(w).add(new V(0, 0.45 * L.scale.x, 0)).addScaledVector(dir.normalize(), -0.2); L.lookAt(h); L.translateX(0.62 * L.scale.x); }
    R.dirty = true; R.flush();
    this.recCtrl = hc; this.recPoint = hit >= 0 ? this.packetW[hit].clone() : null;
    const L = this.recLabel; L.material.opacity += ((hit >= 0 ? 1 : 0) - L.material.opacity) * Math.min(1, dt * 8); L.visible = L.material.opacity > 0.01;
    const B = this.backBtn, showB = on && this.phase === 'reposo' && (this.foundSet.size >= 3 || this.t - this.landT > 75);
    B.material.opacity += ((showB ? 1 : 0) - B.material.opacity) * Math.min(1, dt * 3); B.visible = B.material.opacity > 0.01;
    if (B.visible) { if (!B.userData.placed) { const yaw = this.headYaw(); B.position.set(h.x - Math.sin(yaw) * 1.3, h.y - 0.32, h.z - Math.cos(yaw) * 1.3); B.lookAt(h); B.userData.placed = true; } }
    else B.userData.placed = false;
  };
  P.nodeNames = (o) => NODES.filter((nd) => nd[3] === o).map((nd) => nd[2]);
  P.updateNodeTags = function () {};
  P.resetServers = function () {
    this.srv = null; this.spin = null;
    if (this.srvW) { this.srvW.visible = false; this.worldG.visible = false; const u = this.worldMat.uniforms; u.uFocus.value = -1; u.uM.value = 0; u.uThr.value = 0; u.uLand.value = 0; u.uTr.value = 0; u.uOp.value = 0; this.globeQ.identity(); }
    for (const o of [this.pour, this.braid, this.packetPts, this.monoThreads]) if (o) o.visible = false;
    if (this.pkRing) { for (let i = 0; i < 3; i++) this.pkRing.siz[i] = 0; this.pkRing.dirty = true; this.pkRing.flush(); }
    if (this.handThread) { this.handThread.visible = false; this.handThread.material.uniforms.uOp.value = 0; }
    if (this.athensThread) this.athensThread.visible = false;
    if (this.suspHalo) { this.suspHalo.visible = false; this.suspHalo.material.opacity = 0; }
    this.hideOrb?.(); this.grabCueOp = 0; this.pourK = 0;
    if (this.voidPts) { this.voidPts.visible = false; this.voidLight.visible = false; } this.vigOp = 0;
  };
}
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
