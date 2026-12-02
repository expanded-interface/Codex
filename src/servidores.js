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
const NODES = [
  [39.04, -77.49, 'UNITED STATES', 0, 5427], [50.11, 8.68, 'GERMANY', 1, 529], [51.51, -0.13, 'UNITED KINGDOM', 2, 523],
  [31.23, 121.47, 'CHINA', 1, 449], [43.65, -79.38, 'CANADA', 1, 337], [48.86, 2.35, 'FRANCE', 0, 322],
  [-33.87, 151.21, 'AUSTRALIA', 0, 314], [52.37, 4.9, 'NETHERLANDS', 2, 298], [55.76, 37.62, 'RUSSIA', 0, 251],
  [35.68, 139.69, 'JAPAN', 2, 222], [-23.55, -46.63, 'BRAZIL', 1, 175], [20.59, -100.39, 'MEXICO', 2, 175]];
const NODE_W = NODES.map((n) => 0.75 + 0.55 * Math.log(n[4] / 150) / Math.log(5427 / 150));   // tamaño del anillo según cuántos centros tiene
const DOM = [[0, 1], [1, 3], [2, 0]];   // cada ofrenda tiñe con dos de los cuatro colores (igual que su hilera)
const AISLE_X = 1.35, RACK_D = 1.0, RACK_W = 0.6, RACK_H = 2.15, RACK_STEP = 0.66, Z0 = -15.3, Z1 = 9.6;
const DISC_R0 = 600, DISC_R1 = 12, DROP = 3.2, GLOBE_R = 2.3, GLOBE_C = new V(0, 1.45, -4.6);
// tiempos de la secuencia (s)
// soltar 0–2.4 · emergen 0.4–5.7 · escritura 2.2–8.5 · umbral 9–12 · descenso 12–19.5 · globo 19.5–25.5 · traspaso 25.5–31 · reposo
const T_WRITE0 = 2.2, T_WRITE1 = 8.5, T_UMB0 = 9, T_RISE0 = 12, T_RISE1 = 19.5, T_THR0 = 17, T_THR1 = 21, T_MORPH0 = 19.5, T_MORPH1 = 25.5, T_TR0 = 25.5, T_TR1 = 31;

const ll2v = (lat, lon) => { const a = lat * D2R, o = lon * D2R; return new V(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)); };
// Atenas al frente (+Z, mirando a quien está de pie), luego el giro: Rz(ROLL)·Rx(lat0)·Ry(−lon0)
const GEO_Q = new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), ROLL)
  .multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), ORIGIN[0] * D2R))
  .multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), -ORIGIN[1] * D2R));
const geo = (lat, lon) => ll2v(lat, lon).applyQuaternion(GEO_Q);
// azimutal equidistante desde Atenas, en el suelo: lo que en el globo queda arriba, en el disco queda al frente
function disc(s) { const n = s.clone().normalize(), c = Math.acos(THREE.MathUtils.clamp(n.z, -1, 1)) / Math.PI, f = Math.atan2(n.y, n.x); return [c * Math.cos(f), -c * Math.sin(f), c]; }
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
    if (T < 1.5) { p = from.clone(); rad = 0.21 * D.ease(Math.min(1, T / 0.7)); orbA = Math.min(1, T / 0.5); }
    else { const u = D.ease(Math.min(1, (T - 1.5) / 1.5)); p = from.clone().lerp(target, u); p.y += Math.sin(u * Math.PI) * 0.35; rad = THREE.MathUtils.lerp(0.21, 0.13, u); orbA = 1; }
    sigA = 1 - sstep(0.7, 1.25, T); pixA = sstep(0.75, 1.5, T);
    if (T > 3) { const v = Math.min(1, (T - 3) / 0.6); orbA = 1 - v; rad *= 1 + v * 0.8; pixA *= 1 - v; }
    this.orb.visible = orbA > 0.01; this.orb.position.copy(p); this.orb.scale.setScalar(Math.max(1e-3, rad)); this.orb.material.uniforms.uOp.value = orbA;
    this.sigil.set(0, p.x, p.y, p.z, this.sigilSlot, D.BLANCO, rad * 1.5 * sigA, sigA); this.sigil.flush();
    const bits = R.pix, cell = rad * 1.15 / 10, order = this.pixOrder || (this.pixOrder = Array.from({ length: 100 }, (_, i) => (i * 37) % 100));
    for (let i = 0; i < 100; i++) {
      const gx = i % 10, gy = (i / 10) | 0, on = bits[i] && pixA > order[i] / 140;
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

  /* ---------- el pasillo del centro de datos ---------- */
  P.buildServers = function () {
    const W = this.srvW = new THREE.Group(); W.visible = false; this.stage.add(W);
    const racks = []; for (const side of [-1, 1]) for (let z = Z0; z <= Z1; z += RACK_STEP) racks.push([side, z]);
    this.racks = racks;
    // cuerpos oscuros (una sola malla instanciada)
    const box = new THREE.BoxGeometry(RACK_D, RACK_H, RACK_W); box.translate(0, RACK_H / 2, 0);
    const bodyM = new THREE.MeshBasicMaterial({ color: 0x15110e, transparent: true, opacity: 0 });
    const body = new THREE.InstancedMesh(box, bodyM, racks.length), mtx = new THREE.Matrix4();
    racks.forEach(([s, z], i) => { mtx.makeTranslation(s * (AISLE_X + RACK_D / 2), 0, z); body.setMatrixAt(i, mtx); });
    body.frustumCulled = false; W.add(body); this.rackBody = body;
    // aristas, ranuras de las unidades y baldosas del piso: una sola geometría de líneas
    const seg = [], col = [], push = (a, b, c, k) => { seg.push(...a, ...b); col.push(c * k, c * k, c * k * 0.94, c * k, c * k, c * k * 0.94); };
    for (const [s, z] of racks) {
      const xf = s * AISLE_X, xb = s * (AISLE_X + RACK_D), z0 = z - RACK_W / 2 + 0.01, z1 = z + RACK_W / 2 - 0.01;
      for (const [x, k] of [[xf, 1], [xb, 0.45]]) { push([x, 0, z0], [x, RACK_H, z0], 0.9, k); push([x, 0, z1], [x, RACK_H, z1], 0.9, k); push([x, RACK_H, z0], [x, RACK_H, z1], 0.9, k); }
      push([xf, RACK_H, z0], [xb, RACK_H, z0], 0.9, 0.5); push([xf, RACK_H, z1], [xb, RACK_H, z1], 0.9, 0.5);
      for (let y = 0.12; y < RACK_H - 0.05; y += 0.089) push([xf + s * 0.002, y, z0 + 0.03], [xf + s * 0.002, y, z1 - 0.03], 0.9, 0.32);   // unidades
    }
    for (let z = Z0 - 0.3; z <= Z1 + 0.3; z += 0.6) push([-AISLE_X, 0.002, z], [AISLE_X, 0.002, z], 0.9, 0.22);   // baldosas perforadas
    for (const x of [-0.6, 0, 0.6]) push([x, 0.002, Z0 - 0.3], [x, 0.002, Z1 + 0.3], 0.9, 0.22);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.rackLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
    this.rackLines.frustumCulled = false; W.add(this.rackLines);
    // luces de estado: cada luz es un bit de la ofrenda que se escribe en ese rack
    const n = racks.length * 3 * 18, pos = new Float32Array(n * 3), ac = new Float32Array(n * 3), ab = new Float32Array(n), ad = new Float32Array(n), ap = new Float32Array(n);
    let i = 0; const zS = -3.6;
    racks.forEach(([s, z], r) => {
      const o = Math.floor(r / 2) % 3, bits = toBits(RITO.ofrendas?.[o] || RITO.ofrenda || ' ');
      for (let cx = 0; cx < 3; cx++) for (let cy = 0; cy < 18; cy++, i++) {
        const y = 0.2 + cy * 0.105, zz = z - 0.17 + cx * 0.17;
        pos[i * 3] = s * (AISLE_X - 0.006); pos[i * 3 + 1] = y; pos[i * 3 + 2] = zz;
        const c = THREAD[DOM[o][(cx + cy) % 2]]; ac[i * 3] = c.r; ac[i * 3 + 1] = c.g; ac[i * 3 + 2] = c.b;
        ab[i] = +(bits[(r * 7 + cx * 18 + cy) % bits.length] === '1'); ad[i] = Math.abs(z - zS) + (RACK_H - y) * 0.5; ap[i] = ((r * 31 + cx * 7 + cy * 13) % 97) / 97;
      }
    });
    this.ledData = { o: racks.map((_, r) => Math.floor(r / 2) % 3), ac };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(ac, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(ab, 1)); g.setAttribute('aD', new THREE.BufferAttribute(ad, 1)); g.setAttribute('aP', new THREE.BufferAttribute(ap, 1));
    this.leds = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uViewH: shared.uViewH, uWrite: { value: 0 }, uOp: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aC; attribute float aB, aD, aP; uniform float uTime, uWrite, uOp, uViewH; varying vec3 vC; varying float vA;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          float w=smoothstep(aD+.9,aD,uWrite), front=smoothstep(aD+1.6,aD+.4,uWrite)*(1.-w);             // la escritura avanza por el pasillo
          float blink=aB>.5 ? .55+.45*step(.35,fract(uTime*(.5+aP*1.6)+aP*7.)) : .2;
          vC=mix(vec3(.16,.15,.13),aC*(.75+.7*blink),w)+vec3(.9,.88,.8)*front*.6; vA=uOp*mix(.4,1.,max(w,front));
          float sc=length(modelMatrix[0].xyz); gl_PointSize=clamp(.026*sc*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),1.,7.); }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q=abs(gl_PointCoord-.5); if(max(q.x,q.y)>.4) discard; gl_FragColor=vec4(vC,vA); }`,
    }));
    this.leds.frustumCulled = false; W.add(this.leds);
    // hilos que bajan desde la esfera a los racks cercanos
    const near = racks.map((r, k) => [r, k]).filter(([[, z]], k) => z > -11 && z < 6 && k % 2 === 0);
    const tp = new Float32Array(near.length * 6), tv = new Float32Array(near.length * 2), tc = new Float32Array(near.length * 6), td = new Float32Array(near.length * 2);
    near.forEach(([[s, z], k], j) => { const o = this.ledData.o[k], c = THREAD[DOM[o][j % 2]];
      tp.set([0, 0, 0, s * (AISLE_X + RACK_D / 2), RACK_H, z], j * 6); tv.set([0, 1], j * 2); tc.set([c.r, c.g, c.b, c.r, c.g, c.b], j * 6); td.set([Math.abs(z - zS), Math.abs(z - zS)], j * 2); });
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('aV', new THREE.BufferAttribute(tv, 1));
    tg.setAttribute('aC', new THREE.BufferAttribute(tc, 3)); tg.setAttribute('aD', new THREE.BufferAttribute(td, 1));
    this.rackThreads = new THREE.LineSegments(tg, new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uWrite: { value: 0 }, uOp: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aV, aD; attribute vec3 aC; varying float vV, vD; varying vec3 vC; void main(){ vV=aV; vD=aD; vC=aC; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime, uWrite, uOp; varying float vV, vD; varying vec3 vC;
        void main(){ float reach=clamp((uWrite-vD*.6)*.5,0.,1.); if(vV>reach) discard;        // el hilo baja hasta su rack
          float p=pow(fract(vV*4.-uTime*.6),12.); gl_FragColor=vec4(vC*(.6+p*1.3),uOp*(.3+p*.7)); }`,
    }));
    this.rackThreads.frustumCulled = false; W.add(this.rackThreads); this.rackThreadN = near.length;
    // fichas de los racks donde se escribe cada ofrenda
    this.rackTags = [0, 1, 2].map((o) => {
      const c = document.createElement('canvas'); c.width = 640; c.height = 300; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.244), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
      const s = o === 1 ? 1 : -1, z = [-1.95, -3.3, -5.25][o]; m.position.set(s * (AISLE_X - 0.02), 1.5, z); m.rotation.y = -s * Math.PI / 2;
      m.userData = { c, tex, o, d: Math.abs(z + 3.6) }; m.renderOrder = 6; W.add(m); return m;
    });
    this.buildMap(); this.buildRise(); this.buildVoid(); this.buildStreams();
  };
  /* ---------- los racks suben del suelo, del más cercano al más lejano ---------- */
  P.buildRise = function () {
    const racks = this.racks, rackOf = (x, z) => { if (Math.abs(x) < AISLE_X - 0.02) return -1; const side = x < 0 ? -1 : 1; let best = -1, bd = 1e9;
      racks.forEach(([sd, rz], i) => { if (sd !== side) return; const d = Math.abs(rz - z); if (d < bd) { bd = d; best = i; } }); return best; };
    const L = this.rackLines.geometry.attributes.position, E = this.leds.geometry.attributes.position;
    this.rise = { L0: Float32Array.from(L.array), E0: Float32Array.from(E.array), lr: new Int16Array(L.count), er: new Int16Array(E.count), done: false, m: new THREE.Matrix4(),
      delay: racks.map(([, z]) => Math.abs(z + 3.6) * 0.28) };
    for (let i = 0; i < L.count; i++) this.rise.lr[i] = this.rise.L0[i * 3 + 1] < 0.01 ? -1 : rackOf(this.rise.L0[i * 3], this.rise.L0[i * 3 + 2]);
    for (let i = 0; i < E.count; i++) this.rise.er[i] = rackOf(this.rise.E0[i * 3], this.rise.E0[i * 3 + 2]);
  };
  P.updateRise = function (t) {
    const R = this.rise; if (R.done && t > 6) return;
    const L = this.rackLines.geometry.attributes.position, E = this.leds.geometry.attributes.position, sink = RACK_H + 0.05;
    const k = this.racks.map((_, i) => sstep(0.4 + R.delay[i], 2.4 + R.delay[i], t));
    this.racks.forEach(([sd, z], i) => { R.m.makeTranslation(sd * (AISLE_X + RACK_D / 2), -(1 - k[i]) * sink, z); this.rackBody.setMatrixAt(i, R.m); });
    this.rackBody.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < L.count; i++) { const r = R.lr[i]; let y = R.L0[i * 3 + 1]; if (r >= 0) y = Math.max(0, y - (1 - k[r]) * sink); L.setY(i, y); }
    for (let i = 0; i < E.count; i++) { const r = R.er[i]; let y = R.E0[i * 3 + 1]; if (r >= 0) { y -= (1 - k[r]) * sink; if (y < 0.02) y = -50; } E.setY(i, y); }
    L.needsUpdate = true; E.needsUpdate = true; R.done = t > 6;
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
  /* ---------- traspaso: corrientes de color desde cada banda del telar hasta sus países ---------- */
  P.buildStreams = function () {
    const N = NODES.length * 60, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.streams = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.03, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.streams.frustumCulled = false; this.streams.visible = false; this.streamJit = Float32Array.from({ length: N * 4 }, () => Math.random()); this.add(this.streams);
  };
  P.updateStreams = function (t, sw) {
    const k = sstep(T_TR0, T_TR0 + 1, t) * (1 - sstep(T_TR1 - 1, T_TR1 + 2, t));
    this.streams.visible = k > 0.003; if (!this.streams.visible) return;
    const P_ = this.streams.geometry.attributes.position, C = this.streams.geometry.attributes.color, J = this.streamJit, R = LOOM_R * this.loom.scale.x * 0.75;
    const a = new V(), b = new V(), m = new V(), q = new V(); this.mapG.updateMatrixWorld();
    NODES.forEach(([, , , o], j) => {
      a.copy(sw).add(new V(0, Math.sin(ROW_LAT[o]) * R, 0)); b.copy(GLOBE_C).addScaledVector(this.nodeDirs[j], GLOBE_R * 1.01); this.mapG.localToWorld(b);
      m.copy(a).lerp(b, 0.5); m.y += 0.7 - o * 0.2;
      for (let n = 0; n < 60; n++) { const i = j * 60 + n, u = (t * 0.3 + n / 60 + J[i * 4] * 0.05) % 1, w = 1 - u, sp = Math.sin(Math.PI * u) * 0.14;
        q.set(0, 0, 0).addScaledVector(a, w * w).addScaledVector(m, 2 * w * u).addScaledVector(b, u * u).add(new V((J[i * 4 + 1] - .5) * sp, (J[i * 4 + 2] - .5) * sp, (J[i * 4 + 3] - .5) * sp));
        P_.setXYZ(i, q.x, q.y, q.z); const c = THREAD[DOM[o][n % 2]], g = k * (0.35 + 0.6 * Math.sin(Math.PI * u)); C.setXYZ(i, c.r * g, c.g * g, c.b * g); }
    });
    P_.needsUpdate = true; C.needsUpdate = true;
  };
  P.refreshLeds = function () {   // los bits de las ofrendas de este rito
    const A = this.leds.geometry.attributes.aB, per = 54;
    this.racks.forEach((_, r) => { const bits = toBits(RITO.ofrendas?.[this.ledData.o[r]] || RITO.ofrenda || ' ');
      for (let cx = 0; cx < 3; cx++) for (let cy = 0; cy < 18; cy++) A.setX(r * per + cx * 18 + cy, +(bits[(r * 7 + cx * 18 + cy) % bits.length] === '1')); });
    A.needsUpdate = true;
    const C = this.leds.geometry.attributes.aC, k = this.ledData;
    this.racks.forEach((_, r) => { for (let cx = 0; cx < 3; cx++) for (let cy = 0; cy < 18; cy++) { const c = THREAD[DOM[k.o[r]][(cx + cy) % 2]]; C.setXYZ(r * per + cx * 18 + cy, c.r, c.g, c.b); } });
    C.needsUpdate = true;
  };
  P.drawRackTags = function () {
    for (const m of this.rackTags) {
      const { c, tex, o } = m.userData, x = c.getContext('2d'), col = THREAD[DOM[o][0]];
      x.clearRect(0, 0, 640, 300); x.fillStyle = 'rgba(12,10,8,.82)'; x.beginPath(); x.roundRect(4, 4, 632, 292, 14); x.fill();
      x.strokeStyle = 'rgba(230,223,210,.45)'; x.lineWidth = 2; x.stroke();
      x.fillStyle = `#${col.getHexString()}`; x.fillRect(30, 34, 14, 14);
      x.fillStyle = HUESO; x.textBaseline = 'middle'; x.textAlign = 'left';
      x.font = `400 22px ${FONT}`; x.globalAlpha = .6; x.fillText(`ATH-01 · RACK ${String(7 + o * 5).padStart(2, '0')} · ATHENS`, 58, 42);
      x.globalAlpha = 1; x.font = `500 28px ${FONT}`; x.fillText(TX.offeringN(o), 30, 98);
      x.font = `italic 300 32px ${FONT}`; let t = `“${RITO.ofrendas?.[o] || ''}”`; while (x.measureText(t).width > 580 && t.length > 4) t = t.slice(0, -3) + '…”'; x.fillText(t, 30, 152);
      const bits = toBits(RITO.ofrendas?.[o] || ' ').slice(0, 32).replace(/(.{8})/g, '$1 ').trim();
      x.font = `400 20px ${FONT}`; x.globalAlpha = .55; x.fillText('WRITING', 30, 214); x.fillText(bits, 30, 250); x.globalAlpha = 1;
      tex.needsUpdate = true;
    }
  };

  /* ---------- el mundo: disco centrado en Atenas → globo ---------- */
  P.buildMap = function () {
    // land(fila, lon): la fila ya es índice de la grilla (antes se restaba lat0 dos veces y la tierra quedaba 58° más al sur)
    const raw = atob(LAND.b64), land = (la, lo) => { const r = la, k = r * LAND.nlon + lo; return r >= 0 && r < LAND.nlat && (raw.charCodeAt(k >> 3) >> (7 - (k & 7))) & 1; };
    const S = [], Dd = [], C = [], K = [], Tt = [], O = [], Gg = [], Ww = [], b = bone();
    const add = (s, c, k, t = 0, o = -1, w = 1) => { const [x, z, g] = disc(s); S.push(s.x, s.y, s.z); Dd.push(x, z); C.push(c.r, c.g, c.b); K.push(k); Tt.push(t); O.push(o); Gg.push(g); Ww.push(w); };
    for (let r = 0; r < LAND.nlat; r++) for (let lo = 0; lo < LAND.nlon; lo++) {
      const lat = LAND.lat0 + r + 0.5, lon = -180 + lo + 0.5, L = land(r, lo);
      if (L) add(geo(lat, lon), b.clone().multiplyScalar(0.85), 1);
      else if (r % 3 === 1 && lo % 3 === 1) add(geo(lat, lon), b.clone().multiplyScalar(0.5), 0);
    }
    for (const km of [5000, 10000, 15000]) for (let i = 0; i < 300; i++) {   // anillos de distancia desde Atenas
      const c = km / 20015 * Math.PI, a = i / 300 * TAU; add(new V(Math.sin(c) * Math.cos(a), Math.sin(c) * Math.sin(a), Math.cos(c)), b.clone().multiplyScalar(0.6), 5);
    }
    const ath = new V(0, 0, 1); this.nodeDirs = [];
    NODES.forEach(([la, lo, , o], j) => {   // hebras torcidas desde Atenas a cada nodo
      const s1 = geo(la, lo), om = ath.angleTo(s1), ax = new V().crossVectors(ath, s1).normalize(), col = THREAD[DOM[o][j % 2]];
      const n = 70 + Math.round(om * 30);
      for (let st = 0; st < 2; st++) for (let i = 0; i < n; i++) {
        const t = i / (n - 1), q = new THREE.Quaternion().setFromAxisAngle(ax, om * t), p = ath.clone().applyQuaternion(q);
        const side = new V().crossVectors(p, ax).normalize();
        const tw = t * om * 7 + st * Math.PI + j, hw = 0.012 * Math.sin(Math.PI * t) + 0.004;   // dos hebras que se enrollan
        p.addScaledVector(ax, 0.1 * Math.sin(Math.PI * t) * (j % 2 ? 1 : -1) * Math.min(1, om) + Math.cos(tw) * hw).addScaledVector(side, Math.sin(tw) * hw);
        p.normalize().multiplyScalar(1 + (0.035 * om + 0.01) * Math.sin(Math.PI * t));
        add(p, col, 2, t, o);
      }
      add(s1, col, 3, 1, o, NODE_W[j]); this.nodeDirs.push(s1);
    });
    add(ath.clone(), new THREE.Color(LIMA), 4, 0);
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(Float32Array.from(a), k);
    g.setAttribute('position', f(S, 3)); g.setAttribute('aS', f(S, 3)); g.setAttribute('aD', f(Dd, 2)); g.setAttribute('aC', f(C, 3));
    g.setAttribute('aK', f(K, 1)); g.setAttribute('aT', f(Tt, 1)); g.setAttribute('aO', f(O, 1)); g.setAttribute('aG', f(Gg, 1)); g.setAttribute('aW', f(Ww, 1));
    this.mapData = { S, K, O, n: K.length };
    this.mapMat = new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uViewH: shared.uViewH, uDiscR: { value: DISC_R0 }, uDiscY: { value: 0 }, uGlobeR: { value: GLOBE_R }, uGlobeC: { value: GLOBE_C.clone() },
        uM: { value: 0 }, uOp: { value: 0 }, uLand: { value: 0 }, uThr: { value: 0 }, uFocus: { value: -1 }, uSize: { value: 0.05 },
        uTr: { value: 0 }, uSite: { value: this.nodeDirs.map((d) => d.clone()) }, uSW: { value: NODE_W.slice() },
        uC1: { value: NODES.map((n) => THREAD[DOM[n[3]][0]]) }, uC2: { value: NODES.map((n) => THREAD[DOM[n[3]][1]]) } },
      transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aS, aC; attribute vec2 aD; attribute float aK, aT, aO, aG, aW;
        uniform float uTime, uViewH, uDiscR, uDiscY, uGlobeR, uM, uOp, uLand, uThr, uFocus, uSize, uTr; uniform vec3 uGlobeC;
        uniform vec3 uSite[${NODES.length}], uC1[${NODES.length}], uC2[${NODES.length}]; uniform float uSW[${NODES.length}];
        float nz(vec3 p){ return sin(p.x*5.1+sin(p.y*3.7)*2.)*cos(p.y*4.3+p.z*2.9)*.5+sin(p.z*6.3+p.x*2.2)*.5; }
        varying vec3 vC; varying float vA, vK;
        void main(){
          float m=clamp(uM*1.7-aG*.7,0.,1.); m=m*m*(3.-2.*m);                                  // el disco se cierra desde Atenas hacia el antípoda
          vec3 pd=vec3(aD.x*uDiscR,uDiscY,aD.y*uDiscR), pg=uGlobeC+aS*uGlobeR;
          if(aK>1.5&&aK<2.5) pd.y+=(length(aS)-1.)*uDiscR*.6;                                 // las hebras se elevan un poco sobre el disco
          vec3 p=mix(pd,pg,m); p.y+=sin(m*3.1416)*uGlobeR*.5*aG;
          vec4 wp=modelMatrix*vec4(p,1.); vec4 mv=viewMatrix*wp; gl_Position=projectionMatrix*mv;
          float face=dot(normalize(mat3(modelMatrix)*aS),normalize(cameraPosition-wp.xyz));
          float vis=mix(1.,smoothstep(-.04,.2,face),m), a=1., sz=1.;
          if(aK<.5){ a=.14*uLand; sz=.7; }
          else if(aK<1.5){ a=.78*uLand*mix(1.,.55+.45*face,m); }
          else if(aK<2.5){ a=step(aT,uThr)*(.5+1.1*pow(fract(aT*3.-uTime*.22+aO*.31),8.)); sz=1.15; }
          else if(aK<3.5){ a=step(.99,uThr); sz=4.2*aW*(1.+uTr*(.25+.25*sin(uTime*2.4+aO*2.)));  }   // anillo del país: tamaño según sus centros de datos
          else if(aK<4.5){ a=uLand; sz=5.5; vis=1.; }
          else { a=.22*uLand; sz=.6; }
          float f=uFocus<0.?1.:(abs(aO-uFocus)<.5?1.75:(aK>1.5&&aK<3.5?.28:.8));            // la ofrenda señalada se ilumina
          vec3 c=aC;
          if(aK<1.5 && uTr>0.){   // el color del telar se posa en cada país y se expande de forma orgánica
            vec3 n=normalize(aS); float best=0.; vec3 bc=c;
            for(int j=0;j<${NODES.length};j++){ float d=acos(clamp(dot(n,uSite[j]),-1.,1.))+.2*nz(n*2.+float(j));
              float w=exp(-pow(d/max(.01,.6*uSW[j]*uTr),2.)*1.5); if(w>best){ best=w; bc=mix(uC1[j],uC2[j],nz(n*3.+float(j))*.5+.5); } }
            float w=smoothstep(.12,.6,best); c=mix(c,bc*(aK<.5?1.4:1.25),w); if(aK<.5) a=mix(a,.4*uLand,w); }
          vC=c*f; vA=a*vis*uOp; vK=aK;
          gl_PointSize=vA<.003?0.:clamp(uSize*sz*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.05),1.,22.); }`,
      fragmentShader: `varying vec3 vC; varying float vA, vK;
        void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; float a;
          if(vK>2.5&&vK<4.5) a=smoothstep(.5,.42,r)*smoothstep(.3,.36,r)+smoothstep(.17,.11,r);   // nodos: anillo con centro
          else a=smoothstep(.5,.2,r);
          if(a<.02) discard; gl_FragColor=vec4(vC,vA*a); }`,
    });
    const pts = new THREE.Points(g, this.mapMat); pts.frustumCulled = false;
    this.mapG = new THREE.Group(); this.mapG.add(pts); this.mapG.visible = false; this.stage.add(this.mapG);
    // nombres de los nodos
    this.nodeTags = NODES.map(([, , name, o]) => {
      const c = document.createElement('canvas'); c.width = 384; c.height = 64; const x = c.getContext('2d');
      x.font = `400 30px ${FONT}`; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = HUESO; x.fillText(name, 8, 32);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false })); s.center.set(0, 0.5);
      s.scale.set(0.42, 0.07, 1); s.visible = false; s.renderOrder = 6; this.mapG.add(s); s.userData.o = o; return s;
    });
  };

  /* ---------- lanzamiento → suspensión → servidores ---------- */
  P.launchToServers = function (G_) {
    const hs = G_.hist, stQi = this.stage.getWorldQuaternion(new THREE.Quaternion()).invert();
    let vel = new V();
    if (hs.length > 2) { const a = hs[Math.max(0, hs.length - 6)], b = hs[hs.length - 1]; vel = b.p.clone().sub(a.p).divideScalar(Math.max(1e-3, b.t - a.t)); }
    vel.applyQuaternion(stQi); if (vel.length() > 6) vel.setLength(6);
    const cq = G_.c.getWorldQuaternion(new THREE.Quaternion()), fwd = new V(0, 0, -1).applyQuaternion(cq).applyQuaternion(stQi);
    const hl = this.stage.worldToLocal(this.head(new V()));
    const dirH = (vel.length() > 1 ? vel.clone() : fwd.clone()).setY(0); if (dirH.lengthSq() < 1e-4) dirH.set(0, 0, -1); dirH.normalize();
    const target = hl.clone().addScaledVector(dirH, 3.6).add(new V(0, 1.1, 0));
    const P0 = this.loom.position.clone(), P1 = P0.clone().addScaledVector(vel, 0.45).add(new V(0, 1.2, 0)), P2 = target.clone().add(new V(0, 0.9, 0)).addScaledVector(dirH, -0.6);
    const O = new V(hl.x, Math.max(hl.y - 1.6, hl.y - 1.75), hl.z);   // el suelo bajo quien mira; aquí está Atenas
    this.srv = { t: 0, P: [P0, P1, P2, target], target, q0: this.loom.quaternion.clone(), s0: this.loom.scale.x, O, yaw: Math.atan2(-dirH.x, -dirH.z), hand: G_.c, stage: 'pasillo' };
    for (const W of [this.srvW, this.mapG]) { W.position.copy(O); W.rotation.set(0, this.srv.yaw, 0); W.scale.setScalar(1); }
    this.srvW.visible = true; this.mapG.visible = true; this.drawRackTags(); this.refreshLeds();
    this.phase = 'servidores'; sonar('lanzamiento'); this.setHud();
  };
  P.suspendedWorld = function (out) { return this.stage.localToWorld(out.copy(this.loom.position)); };
  P.updateServers = function (dt, h) {
    const S = this.srv; S.t += dt; const t = S.t;
    const fw = new V(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)), rt = new V(Math.cos(S.yaw), 0, -Math.sin(S.yaw));
    // 1 · soltar: la esfera sale de la mano, sube y queda suspendida, girando
    const u = Math.min(1, t / 2.4), s = u * u * (3 - 2 * u), a = 1 - s, [P0, P1, P2, P3] = S.P;
    const m = sstep(T_MORPH0, T_MORPH1, t);
    if (u < 1) this.loom.position.set(0, 0, 0).addScaledVector(P0, a * a * a).addScaledVector(P1, 3 * a * a * s).addScaledVector(P2, 3 * a * s * s).addScaledVector(P3, s * s * s);
    else this.loom.position.lerp(P3.clone().add(new V(0, 0.05 * Math.sin(t * 0.9), 0)), 1 - Math.exp(-dt * 1.5));
    if (m > 0) {   // vista aérea: la esfera tejida se aparta arriba a la izquierda para que se vean las dos esferas
      const hl = this.stage.worldToLocal(h.clone()), air = hl.addScaledVector(fw, 2.1).addScaledVector(rt, -1.6).add(new V(0, 0.75, 0));
      this.loom.position.lerp(air, m);
    }
    this.loom.scale.setScalar(THREE.MathUtils.lerp(S.s0, 0.11, s) * (1 - 0.2 * m));
    this.loom.quaternion.copy(S.q0).slerp(this.qId || (this.qId = new THREE.Quaternion()), s); this.loom.rotateY(t * 0.25);
    const sw = this.suspendedWorld(new V());
    const H = this.suspHalo; H.visible = true; H.position.copy(sw); H.scale.setScalar(1.6 + 0.1 * Math.sin(t * 1.3)); H.material.opacity = Math.min(0.5, t / 3) * (0.8 + 0.2 * Math.sin(t * 1.7));
    // hilo de luz hacia la mano (se suelta al formarse el globo)
    const hand = S.hand && S.hand.visible !== false && this.tracked().includes(S.hand) ? S.hand.getWorldPosition(new V()) : h.clone().add(new V(0, -0.45, 0));
    setCurve(this.handThread, sw, hand, 0.25 + 0.1 * Math.sin(t)); this.handThread.material.uniforms.uOp.value = Math.min(1, t / 1.5) * (1 - m);
    this.handThread.material.uniforms.uDir.value = -1; this.handThread.visible = m < 0.99;
    this.sea.visible = false;
    // 2 · emergen: los racks suben del suelo · 3 · escritura: los hilos bajan y las luces escriben los bits
    this.updateRise(t);
    const e = sstep(T_RISE0, T_RISE1, t), rIn = sstep(0.2, 0.8, t), rUmb = 1 - 0.6 * sstep(T_UMB0, T_RISE0, t), rOut = 1 - sstep(0.4, 0.85, e);
    const rOp = rIn * rUmb * rOut; this.rackBody.material.opacity = rOp * 0.94; this.rackLines.material.opacity = rOp * 0.55; this.leds.material.uniforms.uOp.value = rOp;
    const wr = THREE.MathUtils.lerp(0, 30, sstep(T_WRITE0, T_WRITE1, t)); this.leds.material.uniforms.uWrite.value = wr; this.rackThreads.material.uniforms.uWrite.value = wr;
    this.rackThreads.material.uniforms.uOp.value = rOp * (1 - sstep(T_UMB0, T_RISE0, t));
    for (const tg of this.rackTags) tg.material.opacity = rOp * sstep(tg.userData.d + 0.5, tg.userData.d + 2, wr);
    const sl = this.srvW.worldToLocal(sw.clone()), TP = this.rackThreads.geometry.attributes.position;
    for (let j = 0; j < this.rackThreadN; j++) TP.setXYZ(j * 2, sl.x, sl.y, sl.z); TP.needsUpdate = true;
    // 4 · umbral: el suelo se suelta, luz abajo y una línea breve
    this.updateVoid(S, t);
    if (t > T_UMB0 && S.stage === 'pasillo') { S.stage = 'umbral'; this.showLow(TX.fall, 4, 0.6); this.setHud(); }
    // 5 · descenso: quien mira no se mueve; el mundo baja y se encoge, con viñeta de confort
    const k = Math.exp(Math.log(DISC_R1 / DISC_R0) * e);
    this.srvW.scale.setScalar(k); this.srvW.position.y = S.O.y - DROP * e; this.srvW.visible = rOp > 0.003;
    this.vigOp = 0.6 * sstep(T_RISE0 - 0.5, T_RISE0 + 1.5, t) * (1 - sstep(T_MORPH0, T_MORPH0 + 2.5, t));
    const mu = this.mapMat.uniforms; mu.uDiscR.value = DISC_R0 * k; mu.uDiscY.value = -DROP * e; mu.uOp.value = 1;
    mu.uLand.value = sstep(0.3, 0.85, e); mu.uThr.value = sstep(T_THR0, T_THR1, t);
    // 6 · el disco se cierra en un globo; Atenas al frente
    mu.uM.value = m; mu.uSize.value = THREE.MathUtils.lerp(0.055, 0.03, m);
    if (e > 0.02 && S.stage === 'umbral') { S.stage = 'elevar'; this.setHud(); }
    if (m > 0.02 && S.stage === 'elevar') { S.stage = 'mundo'; this.setHud(); }
    // 7 · traspaso: los colores del telar viajan a los países y se expanden
    const tr = sstep(T_TR0 + 0.8, T_TR1 - 0.5, t); mu.uTr.value = tr; this.updateStreams(t, sw);
    const ma = Math.min(1, m * 1.7), mm = ma * ma * (3 - 2 * ma), athL = new V(0, -DROP * e, 0).lerp(GLOBE_C.clone().add(new V(0, 0, GLOBE_R)), mm);
    const ath = this.mapG.localToWorld(athL);
    if (mu.uLand.value > 0.05) { setCurve(this.athensThread, sw, ath, -0.2 * (1 - mm)); this.athensThread.material.uniforms.uOp.value = mu.uLand.value * (1 - sstep(T_TR0, T_TR0 + 2, t)); }
    for (const tg of this.nodeTags) tg.visible = false;   // sin etiquetas sobre el planeta
    if (t > T_TR1 && this.phase === 'servidores') {   // reposo: se pueden señalar las hebras para encontrar las ofrendas
      this.phase = 'reposo'; this.landT = this.t; this.landPos = this.loom.position.clone(); this.buildRecSrc(); this.setHud(); sonar('aterrizaje');
    }
  };
  P.updateNodeTags = function (m, h) {
    const op = sstep(0.9, 1, m), cam = h;
    this.nodeTags.forEach((s, j) => {
      const p = GLOBE_C.clone().addScaledVector(this.nodeDirs[j], GLOBE_R * 1.05); s.position.copy(p);
      const w = this.mapG.localToWorld(p.clone()), n = this.nodeDirs[j].clone().transformDirection(this.mapG.matrixWorld), face = n.dot(cam.clone().sub(w).normalize());
      const focus = this.mapMat.uniforms.uFocus.value, fo = focus < 0 || focus === s.userData.o ? 1 : 0.3;
      s.material.opacity = op * fo * sstep(0.05, 0.3, face) * 0.85; s.visible = s.material.opacity > 0.01;
    });
  };
  P.buildRecSrc = function () {   // posiciones de las hebras y nodos en el escenario, para señalarlas
    const { S, K, O, n } = this.mapData, idx = []; for (let i = 0; i < n; i++) if ((K[i] === 2 && i % 2 === 0) || K[i] === 3) idx.push(i);
    const pos = new Float32Array(idx.length * 3), off = new Int8Array(idx.length), v = new V();
    this.mapG.updateMatrix();
    idx.forEach((i, j) => { v.set(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]).multiplyScalar(GLOBE_R).add(GLOBE_C).applyMatrix4(this.mapG.matrix); pos.set([v.x, v.y, v.z], j * 3); off[j] = O[i]; });
    this.recSrc = { n: idx.length, pos, off };
  };
  P.nodeNames = (o) => NODES.filter((nd) => nd[3] === o).map((nd) => nd[2]);
  P.resetServers = function () {
    this.srv = null; this.recSrc = null;
    if (this.srvW) { this.srvW.visible = false; this.mapG.visible = false; this.mapMat.uniforms.uFocus.value = -1; this.mapMat.uniforms.uM.value = 0; this.mapMat.uniforms.uThr.value = 0; this.mapMat.uniforms.uLand.value = 0; }
    for (const l of [this.handThread, this.athensThread]) if (l) { l.visible = false; l.material.uniforms.uOp.value = 0; }
    if (this.suspHalo) { this.suspHalo.visible = false; this.suspHalo.material.opacity = 0; }
    this.nodeTags?.forEach((s) => { s.visible = false; s.material.opacity = 0; });
    this.hideOrb?.(); this.grabCueOp = 0;
    if (this.mapMat) this.mapMat.uniforms.uTr.value = 0;
    if (this.voidPts) { this.voidPts.visible = false; this.voidLight.visible = false; } if (this.streams) this.streams.visible = false; this.vigOp = 0;
    if (this.rise) { this.rise.done = false; this.updateRise(0); this.srvW.scale.setScalar(1); }
  };
}
