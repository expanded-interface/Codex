// EL REENCANTAMIENTO — cierre «Arraigo» (opción B).
// No se lanza el telar: se planta. Los servidores emergen, se hunden a medias y sus hilos quedan como raíces bajo un piso
// que deja verlas; el mundo crece desde lejos hasta escala 1:1 (de pie sobre Atenas) sin que el piso se mueva nunca;
// el códex se posa en el suelo, la montaña vuelve con los colores del telar y los signos brotan. No hay pantalla de final.
import * as THREE from 'three';
import { LAND } from './landmask.js';
import { NODES, DOM } from './servidores.js';
import { filtroAmbiente } from './ambiente.js';

const V = THREE.Vector3, TAU = Math.PI * 2, D2R = Math.PI / 180;
const sstep = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ATHENS = [37.98, 23.73];
const R_W = 60, CAP = 40 * D2R, NEAR = 9;        // radio del mundo a escala habitable (m), casquete visible, zona cercana sin puntos (la ocupa la montaña)
const HAND_LOW = 0.5;                               // la mano a menos de esto del suelo planta el telar
// línea de tiempo del cierre (s desde que se planta)
const T_SINK = 3.4, T_RISE = 0.8, T_SINK0 = 9, T_SINK1 = 15, T_ROOT0 = 6, T_ROOT1 = 17, T_WORLD0 = 14, T_WORLD1 = 34, T_ARC0 = 22, T_ARC1 = 42;
const T_CODEX0 = 20, T_CODEX1 = 36, T_LAND0 = 26, T_LAND1 = 56, T_SPROUT0 = 40, T_SPROUT1 = 70, T_BACK = 60;

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const geoV = (la, lo) => new V(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));

export function instalarRaiz(P, D) {
  const { THREAD, HUESO, LIMA, RITO, G0, G1, GlyphCloud, shared } = D;
  const TH = (o, k) => THREAD[DOM[o][k % 2]];

  /* ---------- construcción (una vez, la primera vez que se planta) ---------- */
  P.buildRaiz = function () {
    const RG = this.raizG = new THREE.Group(); RG.visible = false; this.stage.add(RG);
    const dotMat = (size) => new THREE.PointsMaterial({ size, map: this.dotTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    // raíces: desde el punto de siembra hacia la base de cada servidor, bajo el piso; crecen con uGrow
    { const r = rng(7), pos = [], col = [], gg = [];
      this.monos.forEach((mo, i) => { const base = mo.base.clone(); base.y = -2.6; const o = i % 3;
        for (let f = 0; f < 4; f++) { let p = new V(0, -0.03, 0), d = base.clone().sub(p).normalize(); const steps = 120;
          for (let s = 0; s < steps; s++) { const t = s / steps; d.add(new V(r() - .5, (r() - .62) * .6, r() - .5).multiplyScalar(0.5)).add(base.clone().sub(p).normalize().multiplyScalar(0.35)).normalize();
            const q = p.clone().addScaledVector(d, 0.09); if (q.y > -0.04) q.y = -0.04; const c = TH(o, f), g = 0.5 * (1 - t * .7);
            pos.push(p.x, p.y, p.z, q.x, q.y, q.z); col.push(c.r * g, c.g * g, c.b * g, c.r * g, c.g * g, c.b * g); gg.push(t, t + 1 / steps); p = q;
            if (r() < 0.04) { let b = p.clone(), bd = d.clone().add(new V(r() - .5, -.3, r() - .5)).normalize();
              for (let k = 0; k < 22; k++) { const nb = b.clone().addScaledVector(bd, 0.05); if (nb.y > -0.04) nb.y = -0.04; const gk = g * (1 - k / 22);
                pos.push(b.x, b.y, b.z, nb.x, nb.y, nb.z); col.push(c.r * gk, c.g * gk, c.b * gk, c.r * gk, c.g * gk, c.b * gk); gg.push(t + k * 0.004, t + (k + 1) * 0.004); b = nb; bd.add(new V(r() - .5, -.2, r() - .5).multiplyScalar(.6)).normalize(); } } } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(gg, 1));
      this.roots = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uGrow: { value: 0 }, uOp: { value: 0 }, uTime: shared.uTime },
        vertexShader: 'attribute float aG; varying vec3 vC; varying float vG; void main(){ vC=color; vG=aG; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform float uGrow, uOp, uTime; varying vec3 vC; varying float vG; void main(){ if(vG>uGrow) discard; float tip=smoothstep(uGrow-.08,uGrow,vG); float p=.75+.25*sin(vG*40.-uTime*1.5); gl_FragColor=vec4(vC*(p+tip*1.6),uOp); }' }));
      this.roots.frustumCulled = false; this.roots.renderOrder = 2; RG.add(this.roots); }
    // el mundo a escala 1:1: casquete de una esfera de 60 m con Atenas bajo los pies; aparece desde lejos hacia cerca
    { const athens = geoV(ATHENS[0] * D2R, ATHENS[1] * D2R), q = new THREE.Quaternion().setFromUnitVectors(athens, new V(0, 1, 0)), qi = q.clone().invert(), C = new V(0, -R_W, 0);
      const raw = atob(LAND.b64), landAt = (row, lo) => row >= 0 && row < LAND.nlat && (raw.charCodeAt((row * LAND.nlon + lo) >> 3) >> (7 - ((row * LAND.nlon + lo) & 7))) & 1;
      const nodes = NODES.map((n) => [geoV(n[0] * D2R, n[1] * D2R), n[3]]), pos = [], col = [], dist = [], r = rng(9), cc = Math.cos(CAP), c0 = Math.cos(NEAR / R_W);
      for (let i = 0; i < 90000; i++) { const z = cc + (c0 - cc) * r(), ph = r() * TAU, s0 = Math.sqrt(1 - z * z), lp = new V(Math.cos(ph) * s0, z, Math.sin(ph) * s0);
        const d = lp.clone().applyQuaternion(qi), la = Math.asin(d.y) / D2R, lo = Math.atan2(d.x, d.z) / D2R, land = landAt(Math.floor(la - LAND.lat0), (Math.floor(lo + 180) + 360) % 360);
        if (!land && r() > 0.22) continue;
        let c; if (land) { let best = 0, bo = 0; for (const [nd, o] of nodes) { const w = Math.exp(-Math.pow(d.angleTo(nd) / 0.16, 2)); if (w > best) { best = w; bo = o; } }
          c = new THREE.Color(.9, .86, .78).multiplyScalar(0.3 + 0.35 * r()).lerp(TH(bo, i).clone().multiplyScalar(1.15), Math.min(1, best * 1.3)); }
        else c = new THREE.Color(.55, .6, .7).multiplyScalar(0.16);
        const w = lp.multiplyScalar(R_W).add(C); pos.push(w.x, w.y, w.z); col.push(c.r, c.g, c.b); dist.push(Math.acos(Math.min(1, z)) * R_W); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dist, 1));
      this.bigWorld = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
        uniforms: { uReveal: { value: 0 }, uOp: { value: 0 }, uC: { value: new V(0, -R_W, 0) }, uViewH: shared.uViewH, uTex: { value: this.dotTex } },
        vertexShader: `attribute float aD; uniform float uReveal, uOp, uViewH; uniform vec3 uC; varying vec3 vC; varying float vA;
          void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(position-uC); vec3 wn=normalize(mat3(modelMatrix)*n);
            float face=dot(wn,normalize(cameraPosition-w.xyz));                                   // del otro lado de la curvatura no se ve
            float front=mix(${(CAP * R_W).toFixed(1)}, ${NEAR.toFixed(1)}, uReveal);              // el mundo llega desde el horizonte hacia quien mira
            vA=uOp*smoothstep(-.02,.06,face)*smoothstep(front-3.,front,aD)*exp(-aD*.012); vC=color;
            vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; gl_PointSize=vA<.003?0.:clamp(.07*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.1),1.,6.); }`,
        fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ float a=texture2D(uTex,gl_PointCoord).a; if(a*vA<.01) discard; gl_FragColor=vec4(vC*vA*a,1.); }' }));
      this.bigWorld.frustumCulled = false; RG.add(this.bigWorld);
      // caminos hacia los doce países: nacen donde se plantó y se pierden sobre el horizonte
      const ap = [], ac = [], at = [];
      nodes.forEach(([dst, o], j) => { const om = athens.angleTo(dst), ax = new V().crossVectors(athens, dst).normalize(), n = 900;
        for (let i = 0; i <= n; i++) { const t = i / n, dd = athens.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(ax, om * t)).applyQuaternion(q);
          const h = 0.06 + Math.sin(Math.PI * t) * R_W * om * 0.035, w = dd.multiplyScalar(R_W + h).add(C), c = TH(o, i >> 3), g = 0.5 + 0.7 * Math.pow(Math.sin(t * 80 - j) * .5 + .5, 10);
          ap.push(w.x, w.y, w.z); ac.push(c.r * g, c.g * g, c.b * g); at.push(t * om * R_W); } });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(ac, 3)); pg.setAttribute('aD', new THREE.Float32BufferAttribute(at, 1));
      this.paths = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
        uniforms: { uReach: { value: 0 }, uOp: { value: 0 }, uTime: shared.uTime, uViewH: shared.uViewH, uTex: { value: this.dotTex } },
        vertexShader: `attribute float aD; uniform float uReach, uOp, uTime, uViewH; varying vec3 vC; varying float vA;
          void main(){ vA=uOp*step(aD,uReach)*exp(-aD*.01)*(.7+.3*sin(aD*.8-uTime*2.)); vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
            gl_PointSize=vA<.003?0.:clamp(.05*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.1),1.,5.); }`,
        fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ float a=texture2D(uTex,gl_PointCoord).a; if(a*vA<.01) discard; gl_FragColor=vec4(vC*vA*a,1.); }' }));
      this.paths.frustumCulled = false; RG.add(this.paths); }
    // el códex se posa: ceros y unos quietos en el suelo
    { const r = rng(31); this.codexFloor = new GlyphCloud(700, { fogK: 0.03 }); this.codexFloorData = [];
      for (let i = 0; i < 700; i++) { const a = r() * TAU, d = 1.2 + Math.pow(r(), 0.8) * 11; this.codexFloorData.push([Math.sin(a) * d, 0.03, -Math.cos(a) * d, r() < .5 ? G0 : G1, 0.08 + r() * 0.07, r() * 0.8]); this.codexFloor.push(0, 0, 0, G0, new THREE.Color(HUESO), 0, 0); }
      this.codexFloor.obj.visible = false; RG.add(this.codexFloor.obj); }
    this.raizHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.htex, color: 0xfff2dc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); this.raizHalo.scale.setScalar(0.9); RG.add(this.raizHalo);
  };
  P.buildSprouts = function () {   // los signos de las tres hileras brotan del suelo, de pie
    if (this.sprouts) { this.sprouts.parent?.remove(this.sprouts); this.sprouts.geometry.dispose(); }
    const r = rng(21), pos = [], col = [], gg = [], del = [];
    for (let s = 0; s < 36; s++) { const a = r() * TAU, d = 1.2 + Math.pow(r(), 1.4) * 5.5, cx = Math.sin(a) * d, cz = -Math.cos(a) * d, row = s % 3, pix = this.rows[row]?.pix || new Uint8Array(100);
      const size = 0.06 + r() * 0.04, face = Math.atan2(cx, cz), dl = r() * 0.5;
      for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { if (!pix[y * 10 + x]) continue; const lx = (x - 4.5) * size, ly = (9 - y) * size, c = TH(row, x + y), g = 2.2 * Math.exp(-d * 0.05);
        pos.push(cx + Math.cos(face) * lx, ly + 0.02, cz - Math.sin(face) * lx); col.push(c.r * g, c.g * g, c.b * g); gg.push((9 - y) / 9); del.push(dl); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(gg, 1)); g.setAttribute('aDel', new THREE.Float32BufferAttribute(del, 1));
    this.sprouts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uGrow: { value: 0 }, uTime: shared.uTime, uViewH: shared.uViewH, uTex: { value: this.dotTex } },
      vertexShader: `attribute float aG, aDel; uniform float uGrow, uTime, uViewH; varying vec3 vC; varying float vA;
        void main(){ float g=clamp((uGrow-aDel)*2.,0.,1.); vA=smoothstep(aG-.1,aG,g)*(.8+.2*sin(uTime*1.3+aDel*20.)); vC=color;
          vec3 p=position; p.y*=g; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=vA<.01?0.:clamp(.075*projectionMatrix[1][1]*uViewH*.5/max(-mv.z,.1),1.,9.); }`,
      fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ float a=texture2D(uTex,gl_PointCoord).a; if(a*vA<.01) discard; gl_FragColor=vec4(vC*vA*a,1.); }' }));
    this.sprouts.frustumCulled = false; this.raizG.add(this.sprouts);
  };

  /* ---------- plantar ---------- */
  P.floorLocal = function () { return this.stage.worldToLocal(new V(0, 0, 0)).y; };   // local-floor: el suelo es y = 0 en el mundo
  const updateGrab0 = P.updateGrab;
  P.updateGrab = function (dt) {
    updateGrab0.call(this, dt);
    if (!this.throwReady || !this.grab) return;
    const hp = this.grab.c.getWorldPosition(new V());
    if (hp.y < HAND_LOW) { this.pulse(0.6, 90); this.plant(this.grab, hp); }   // la mano llegó al suelo: se suelta ahí
  };
  const launch0 = P.launch;
  P.launch = function () {   // con el gatillo (también sentado): se planta frente a la mano
    const G_ = this.grab; if (!G_ || !this.monos) return launch0.call(this);
    const hp = G_.c.getWorldPosition(new V()), q = G_.c.getWorldQuaternion(new THREE.Quaternion()), d = new V(0, 0, -1).applyQuaternion(q);
    const t = d.y < -0.15 ? Math.min(3, -hp.y / d.y) : 0.9; this.plant(G_, hp.addScaledVector(d.setY(Math.min(d.y, 0)), t));
  };
  P.plant = function (G_, wp) {
    this.grab = null; if (!this.raizG) this.buildRaiz(); this.buildSprouts();
    const fl = this.floorLocal(), p = this.stage.worldToLocal(wp.clone()); p.y = fl;
    const h = this.stage.worldToLocal(this.head(new V())), yaw = Math.atan2(-(p.x - h.x), -(p.z - h.z));
    this.srv = { mode: 'raiz', stage: 'raiz', t: 0, P: p, L0: this.loom.position.clone(), s0: this.loom.scale.x, yaw, landOn: false, back: false };
    const RG = this.raizG; RG.position.copy(p); RG.rotation.set(0, yaw + Math.PI, 0); RG.visible = true;   // mismo marco que el anillo: las raíces llegan a cada servidor
    const W = this.srvW; W.position.copy(p); W.rotation.set(0, yaw + Math.PI, 0); W.scale.setScalar(1); W.visible = true;   // el anillo rodea a quien plantó
    this.monoLines.material.uniforms.uFloor.value = -1e5; this.monos.forEach((m) => { m.core.material.uniforms.uFloor.value = -1e5; });
    this.phase = 'raiz'; filtroAmbiente(1400, 40); this.setHud();
  };

  /* ---------- la transformación ---------- */
  const updateServers0 = P.updateServers;
  P.updateServers = function (dt, h) {
    const S = this.srv; if (S.mode !== 'raiz') return updateServers0.call(this, dt, h);
    S.t += dt; const t = S.t, fl = S.P.y;
    // 1 · el telar baja al suelo y entra en él
    const u = sstep(0, 2.4, t), dn = sstep(2.2, T_SINK, t);
    this.loom.position.copy(S.L0).lerp(S.P, u).add(new V(0, 0.35 * Math.sin(Math.PI * u) - 0.4 * dn, 0));
    this.loom.scale.setScalar(THREE.MathUtils.lerp(S.s0, 0.03, u)); this.loom.rotateY(dt * 0.8); this.loom.visible = t < T_SINK + 0.2;
    this.raizHalo.position.set(0, 0.04, 0); this.raizHalo.material.opacity = 0.5 * sstep(1.6, 2.6, t) * (1 - 0.6 * sstep(6, 14, t));
    if (!S.pulsed && t > T_SINK) { S.pulsed = true; this.pulse(0.35, 60); }
    // 2 · los servidores emergen alrededor, el códex corre por sus hilos, y se hunden a medias: sus hilos ya son raíces
    const sink = sstep(T_SINK0, T_SINK1, t), lm = this.monoLines.material.uniforms;
    const rise = this.monos.map((mo, i) => sstep(T_RISE + i * 0.25, T_RISE + 2.8 + i * 0.25, t));
    lm.uRise.value = rise.map((rs, i) => rs - sink * (0.74 + 0.06 * (i % 3)) * this.monos[i].H / (this.monos[i].H + 0.2));
    lm.uWrite.value = sstep(3, 8, t) * (1 - 0.5 * sink); lm.uOp.value = sstep(0.4, 1.4, t) * (1 - 0.45 * sink);
    this.monos.forEach((mo, i) => { mo.core.position.y = -(1 - rise[i]) * (mo.H + 0.2) - sink * (0.74 + 0.06 * (i % 3)) * mo.H; mo.core.material.uniforms.uOp.value = lm.uOp.value * (0.9 - 0.4 * sink); });
    this.monoFloor.material.opacity = 0.75 * sstep(0.5, 3, t);   // el piso: anillos de puntos que dejan ver lo que hay debajo
    const ru = this.roots.material.uniforms; ru.uGrow.value = sstep(T_ROOT0, T_ROOT1, t) * 1.02; ru.uOp.value = sstep(T_ROOT0, T_ROOT0 + 2, t);
    if (!S.rootsDone && t > T_ROOT1) { S.rootsDone = true; this.pulse(0.25, 40); }
    // 3 · el mundo llega desde el horizonte; los caminos hacia los doce países nacen donde se plantó
    const wu = this.bigWorld.material.uniforms; wu.uReveal.value = sstep(T_WORLD0, T_WORLD1, t); wu.uOp.value = sstep(T_WORLD0, T_WORLD0 + 3, t);
    const pu = this.paths.material.uniforms; pu.uReach.value = 120 * Math.pow(sstep(T_ARC0, T_ARC1, t), 1.6); pu.uOp.value = sstep(T_ARC0, T_ARC0 + 2, t);
    // 4 · el códex se posa en el suelo
    const ck = sstep(T_CODEX0, T_CODEX1, t), CF = this.codexFloor; CF.obj.visible = ck > 0.01;
    if (CF.obj.visible && !S.codexDone) { const bone = new THREE.Color(HUESO); this.codexFloorData.forEach(([x, y, z, g, s, d], i) => CF.set(i, x, y + (1 - sstep(d, d + 0.2, ck)) * 2.5, z, g, bone, s * sstep(d, d + 0.2, ck), 0.55)); CF.n = CF.max; CF.dirty = true; CF.flush(); if (ck >= 1) S.codexDone = true; }
    this.rainK = 1 - 0.5 * ck;
    // 5 · la montaña vuelve, teñida desde el punto de siembra con los colores del telar
    if (t > T_LAND0 && !S.landOn) { S.landOn = true; this.dark = false; const su = this.sea.material.uniforms; this.sea.visible = true; su.uContact.value.copy(S.P).sub(this.sea.position); su.uSpread.value = 0; }
    if (S.landOn) { const su = this.sea.material.uniforms, k = sstep(T_LAND0, T_LAND1, t); su.uOp.value = 0.55 * k; /* la montaña vuelve, más tenue que los signos que brotan */ su.uSpread.value = 70 * k * (1 + 0.04 * Math.sin(t * 0.9)); }
    // 6 · los signos brotan
    this.sprouts.material.uniforms.uGrow.value = sstep(T_SPROUT0, T_SPROUT1, t) * 1.5;
    // 7 · sin pantalla de final: al minuto, discreto y a los pies, el botón para volver
    const B = this.backBtn;
    if (t > T_BACK) { if (!S.back) { S.back = true; this.drawBackBtn(); const hw = this.head(new V()), yw = this.headYaw(); B.position.set(hw.x - Math.sin(yw) * 0.9, 0.32, hw.z - Math.cos(yw) * 0.9); B.lookAt(hw.x, hw.y + 0.6, hw.z); B.userData.placed = true; }
      B.visible = true; B.material.opacity = Math.min(0.9, B.material.opacity + dt * 0.3); }
  };
  const recognition0 = P.updateRecognition;
  P.updateRecognition = function (dt, h) { if (this.srv && this.srv.mode === 'raiz') return; return recognition0.call(this, dt, h); };
  const reset0 = P.resetServers;
  P.resetServers = function () {
    reset0.call(this);
    if (this.raizG) { this.raizG.visible = false; this.roots.material.uniforms.uGrow.value = 0; this.bigWorld.material.uniforms.uOp.value = 0; this.paths.material.uniforms.uOp.value = 0; this.codexFloor.obj.visible = false; this.raizHalo.material.opacity = 0; }
    if (this.sprouts) this.sprouts.material.uniforms.uGrow.value = 0;
    this.rainK = 1; filtroAmbiente(20000, 3);
  };
}
