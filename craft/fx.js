// はこにわクラフトのエフェクト：かけら・けむり・光のつぶ・落ちたアイテム・ひび・ねらいのわく・手に持ったブロック・ほたる・ちる葉
import * as THREE from 'three';

export const FX = {
  chips: 700, puffs: 300, glows: 200,    // 同時に出せる数
  breakN: 16, hitN: 3,                   // こわれたとき・たたいたときのかけらの数
  dropSize: 0.3, magnet: 2.8, pick: 0.55, magnetWait: 0.45, dropLife: 300,   // 落ちたアイテム：大きさ・すいよせるきょり・とるきょり・すいよせはじめ（秒）・きえるまで（秒）
  fireflies: 16, motes: 26, leafEvery: 0.35,   // ほたる・光にうかぶちりの数、葉がちる間（秒）
  crackN: 6,                             // ひびの段の数
};
const GRAV = 22;

export function makeFx(ctx) {
  const {scene, camera, get, solid, tex, BL} = ctx;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---- かけら（小さな箱。光があたる・地面ではねる） ----
  const chipMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), FX.chips);
  chipMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); chipMesh.frustumCulled = false; chipMesh.count = 0; chipMesh.castShadow = false; chipMesh.receiveShadow = true;
  chipMesh.setColorAt(0, new THREE.Color(1, 1, 1));
  scene.add(chipMesh);
  const chips = [];
  function chip(x, y, z, vx, vy, vz, col, sx, sy, sz, life, o = {}) {
    if (chips.length >= FX.chips) chips.shift();
    chips.push({x, y, z, vx, vy, vz, col, sx, sy, sz, life, max: life, rx: rnd(0, 6), ry: rnd(0, 6), wx: rnd(-9, 9), wy: rnd(-9, 9), g: o.g ?? 1, drag: o.drag || 0, flut: o.flut || 0});
  }
  // ---- けむり・あわ（やわらかい丸）と、光のつぶ（足し算でかさねる。にじむ） ----
  const mkPoints = (cap, add) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: {uH: {value: 600}},
      vertexShader: 'attribute vec4 aC;attribute float aS;uniform float uH;varying vec4 vC;void main(){vC=aC;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aS*uH/max(-mv.z,.1);}',
      fragmentShader: add ? 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.5);gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}'
        : 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d)*vC.a;if(a<.01)discard;gl_FragColor=vec4(vC.rgb,a);}',
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; scene.add(p);
    return {g, m, L: [], cap};
  };
  const puffs = mkPoints(FX.puffs, false), glows = mkPoints(FX.glows, true);
  function puff(x, y, z, vx, vy, vz, col, size, life, a = 0.6, grow = 1.6) { if (puffs.L.length >= puffs.cap) puffs.L.shift(); puffs.L.push({x, y, z, vx, vy, vz, col, size, life, max: life, a, grow}); }
  function glow(x, y, z, vx, vy, vz, col, size, life, o = {}) { if (glows.L.length >= glows.cap) glows.L.shift(); const p = {x, y, z, vx, vy, vz, col, size, life, max: life, a: 1, grow: 0, ...o}; glows.L.push(p); return p; }

  // ---- ブロックの色（面の絵から、いくつかとる） ----
  const palette = {};
  function colorsOf(id) {
    if (palette[id]) return palette[id];
    const b = BL[id], names = b.all ? [b.all] : [b.side, b.top], out = [];
    for (const n of names) {
      const im = tex[n] && tex[n].image; if (!im) continue;
      const c = document.createElement('canvas'); c.width = c.height = 16;
      const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, Math.min(32, im.width), Math.min(32, im.height), 0, 0, 16, 16);
      const d = g.getImageData(0, 0, 16, 16).data;
      for (let i = 0; i < 12; i++) { const k = Math.floor(Math.random() * 256) * 4; if (d[k + 3] > 100) out.push(new THREE.Color().setRGB(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, THREE.SRGBColorSpace)); }
      c.width = c.height = 0;
    }
    if (!out.length) out.push(new THREE.Color(0.6, 0.5, 0.4));
    return (palette[id] = out);
  }
  const pickCol = id => { const L = colorsOf(id); return L[Math.floor(Math.random() * L.length)]; };
  const DUST = new THREE.Color(0.86, 0.8, 0.68), WHITE = new THREE.Color(1, 1, 1), LEAFC = [new THREE.Color(0x4f8f2c), new THREE.Color(0x76b23a), new THREE.Color(0xa8cf4a)], WATERC = new THREE.Color(0.55, 0.85, 1);

  function breakBlock(id, x, y, z) {
    for (let i = 0; i < FX.breakN; i++) {
      const s = rnd(0.07, 0.17);
      chip(x + rnd(0.15, 0.85), y + rnd(0.15, 0.85), z + rnd(0.15, 0.85), rnd(-2.2, 2.2), rnd(1.5, 5), rnd(-2.2, 2.2), pickCol(id), s, s, s, rnd(0.6, 1.1));
    }
    for (let i = 0; i < 5; i++) puff(x + rnd(0.2, 0.8), y + rnd(0.2, 0.7), z + rnd(0.2, 0.8), rnd(-0.6, 0.6), rnd(0.2, 0.9), rnd(-0.6, 0.6), DUST, rnd(0.35, 0.6), rnd(0.35, 0.6), 0.4);
  }
  // n：面の向き（たたいた面から、かけらがとぶ）
  function hitBlock(id, x, y, z, n) {
    const px = x + 0.5 + n[0] * 0.52, py = y + 0.5 + n[1] * 0.52, pz = z + 0.5 + n[2] * 0.52;
    for (let i = 0; i < FX.hitN; i++) {
      const s = rnd(0.04, 0.09);
      chip(px + rnd(-0.25, 0.25) * (1 - Math.abs(n[0])), py + rnd(-0.25, 0.25) * (1 - Math.abs(n[1])), pz + rnd(-0.25, 0.25) * (1 - Math.abs(n[2])), n[0] * rnd(0.8, 2) + rnd(-0.8, 0.8), n[1] * rnd(0.8, 2) + rnd(1, 2.6), n[2] * rnd(0.8, 2) + rnd(-0.8, 0.8), pickCol(id), s, s, s, rnd(0.4, 0.7));
    }
    puff(px, py, pz, n[0] * 0.4, 0.3, n[2] * 0.4, DUST, 0.28, 0.3, 0.3);
  }
  function placeBlock(id, x, y, z) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; puff(x + 0.5 + Math.cos(a) * 0.5, y + 0.08, z + 0.5 + Math.sin(a) * 0.5, Math.cos(a) * 1.1, 0.25, Math.sin(a) * 1.1, DUST, 0.3, 0.35, 0.45); }
    flashes.push({x: x + 0.5, y: y + 0.5, z: z + 0.5, t: 0});
  }
  function leaves(x, y, z, r, n, burst) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.283), d = Math.sqrt(Math.random()) * r, s = rnd(0.09, 0.15);
      chip(x + Math.cos(a) * d, y + rnd(-0.6, 0.6), z + Math.sin(a) * d, rnd(-0.5, 0.5) + (burst ? Math.cos(a) * 1.5 : 0), burst ? rnd(0.5, 2.5) : rnd(-0.3, 0), rnd(-0.5, 0.5) + (burst ? Math.sin(a) * 1.5 : 0), LEAFC[Math.floor(Math.random() * 3)], s, 0.012, s * 0.7, rnd(2.2, 4), {g: 0.09, drag: 1.6, flut: 1});
    }
  }
  function woodChips(x, y, z, n) {
    for (let i = 0; i < n; i++) { const s = rnd(0.04, 0.08); chip(x + rnd(-0.2, 0.2), y + rnd(-0.2, 0.2), z + rnd(-0.2, 0.2), rnd(-1.8, 1.8), rnd(1, 3.2), rnd(-1.8, 1.8), pickCol(9), s * 2, s * 0.5, s, rnd(0.5, 0.9)); }
  }
  function dust(x, y, z, n, sp = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283); puff(x + Math.cos(a) * 0.2, y + 0.05, z + Math.sin(a) * 0.2, Math.cos(a) * sp * rnd(0.6, 1.4), rnd(0.15, 0.5), Math.sin(a) * sp * rnd(0.6, 1.4), DUST, rnd(0.3, 0.5), rnd(0.35, 0.55), 0.4); } }
  function splash(x, y, z, k = 1) {
    for (let i = 0; i < 14 * k; i++) { const a = rnd(0, 6.283), s = rnd(0.04, 0.08); chip(x + Math.cos(a) * 0.25, y, z + Math.sin(a) * 0.25, Math.cos(a) * rnd(0.6, 2.2), rnd(2, 4.6) * k, Math.sin(a) * rnd(0.6, 2.2), WATERC, s, s, s, rnd(0.5, 0.9)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; puff(x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * 1.3, 0.2, Math.sin(a) * 1.3, WHITE, 0.3, 0.5, 0.5); }
  }
  function sparkle(x, y, z, n, col = new THREE.Color(1, 0.9, 0.5)) {
    for (let i = 0; i < n; i++) glow(x + rnd(-0.3, 0.3), y + rnd(-0.2, 0.4), z + rnd(-0.3, 0.3), rnd(-0.8, 0.8), rnd(0.4, 1.6), rnd(-0.8, 0.8), col, rnd(0.1, 0.2), rnd(0.4, 0.8), {k: 5});
  }

  // ---- 置いたときの光るわく ----
  const flashes = [];
  const flashGeo = new THREE.BoxGeometry(1, 1, 1), flashPool = [];
  const edgeFS = `uniform float uA;uniform vec3 uC;varying vec2 vUv;void main(){vec2 q=abs(vUv-.5)*2.;float e=max(q.x,q.y);float a=smoothstep(.88,.97,e)*uA+uA*.04;gl_FragColor=vec4(uC*(1.+a),a);}`;
  const edgeMat = (c, a) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uA: {value: a}, uC: {value: new THREE.Color(c)}}, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: edgeFS});
  // ---- ねらっているブロックのわく（白くやわらかく光る） ----
  const aimBox = new THREE.Mesh(new THREE.BoxGeometry(1.012, 1.012, 1.012), edgeMat(0xffffff, 0.75));
  aimBox.visible = false; aimBox.renderOrder = 2; scene.add(aimBox);
  // ---- ひび（ほるほど広がる） ----
  const crackTex = (() => {
    const N = FX.crackN, S = 64, c = document.createElement('canvas'); c.width = S * N; c.height = S;
    const g = c.getContext('2d'); g.lineCap = 'round';
    let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const lines = [];
    for (let i = 0; i < 9; i++) { let a = i / 9 * 6.283 + r() * 0.5, x = 32, y = 32; const pts = [[x, y]]; const len = 4 + Math.floor(r() * 3); for (let k = 0; k < len; k++) { a += (r() - 0.5) * 1.1; const d = 5 + r() * 6; x += Math.cos(a) * d; y += Math.sin(a) * d; pts.push([x, y]); } lines.push(pts); }
    for (let s = 0; s < N; s++) {
      const k = (s + 1) / N;
      for (const [col, w] of [['rgba(255,255,255,.2)', 3.4], ['rgba(30,20,16,.9)', 2]]) {
        g.strokeStyle = col; g.lineWidth = w;
        lines.forEach((pts, i) => { const n = Math.max(0, Math.min(pts.length - 1, Math.round(pts.length * k * (0.6 + (i % 3) * 0.2)))); if (n < 1) return; g.beginPath(); g.moveTo(s * S + pts[0][0], pts[0][1]); for (let j = 1; j <= n; j++) g.lineTo(s * S + pts[j][0], pts[j][1]); g.stroke(); });
      }
    }
    const t = new THREE.CanvasTexture(c); t.repeat.set(1 / N, 1); t.magFilter = THREE.LinearFilter; return t;
  })();
  const crackBox = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({map: crackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  crackBox.visible = false; crackBox.renderOrder = 2; scene.add(crackBox);
  function crack(x, y, z, k) { if (k < 0) { crackBox.visible = false; return; } crackBox.visible = true; crackBox.position.set(x + 0.5, y + 0.5, z + 0.5); crackTex.offset.x = Math.min(FX.crackN - 1, Math.floor(k * FX.crackN)) / FX.crackN; }
  function aim(a) { if (!a) { aimBox.visible = false; return; } aimBox.visible = true; aimBox.position.set(a.x + 0.5, a.y + 0.5, a.z + 0.5); }

  // ---- 落ちたアイテム（小さなブロックがはねて、近づくとすいよせられる） ----
  const drops = [], dropGeo = new THREE.BoxGeometry(FX.dropSize, FX.dropSize, FX.dropSize), dropMats = {};
  const faceMats = {};
  const faceMat = n => faceMats[n] || (faceMats[n] = new THREE.MeshLambertMaterial({map: tex[n], alphaTest: n === 'leaves' ? 0.5 : 0}));
  const matsOf = id => { if (dropMats[id]) return dropMats[id]; const b = BL[id], s = faceMat(b.all || b.side), t = faceMat(b.all || b.top), u = faceMat(b.all || b.bot); return (dropMats[id] = [s, s, t, u, s, s]); };
  // ブロックでない物（素材・家具）：形を、はば size のはこに入る大きさにして、まん中を原点に
  function thingObj(id, size) {
    const src = ctx.thing(id), box = new THREE.Box3().setFromObject(src), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = size / Math.max(sz.x, sz.y, sz.z), g = new THREE.Group();
    src.position.sub(c); g.add(src); g.scale.setScalar(k);
    g.traverse(o => { o.castShadow = true; });
    return g;
  }
  function dropItem(id, n, x, y, z, vx = rnd(-1.2, 1.2), vy = rnd(2.5, 4), vz = rnd(-1.2, 1.2)) {
    const m = ctx.thing(id) ? thingObj(id, FX.dropSize * 1.5) : new THREE.Mesh(dropGeo, matsOf(id)); m.castShadow = true; scene.add(m);
    drops.push({id, n, x, y, z, vx, vy, vz, age: 0, m, spin: rnd(0, 6), wait: 0});
  }
  function collectAll() { for (const d of drops) { ctx.pickup(d.id, d.n, true); scene.remove(d.m); } drops.length = 0; }

  // ---- 手に持ったブロック（画面の右下。歩くとゆれ、ほる・置くでふる） ----
  const handScene = new THREE.Scene(), handHemi = new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1), handSun = new THREE.DirectionalLight(0xffffff, 1);
  handScene.add(handHemi, handSun);
  const handGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  let handMesh = null, handId = 0, swingT = 9, switchT = 9, placeT = 9, bobPh = 0;
  const hand = {
    set(id) { if (id === handId) return; handId = id; switchT = 0; if (handMesh) { handScene.remove(handMesh); handMesh = null; } if (id) { handMesh = ctx.thing(id) ? thingObj(id, 0.16) : new THREE.Mesh(handGeo, matsOf(id)); handScene.add(handMesh); } },
    swing() { swingT = 0; }, place() { placeT = 0; },
  };
  const HV = new THREE.Vector3(), HQ = new THREE.Quaternion(), HE = new THREE.Euler();

  // ---- まわりの空気：夜のほたる・昼の光にうかぶちり・木からちる葉 ----
  const flies = [], motes = [];
  let leafT = 0;

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  // st：{pl（自分）, moving（歩いている速さ 0〜1）, night（夜の暗さ 0〜1）, sunC, ambC, sunDir, trees（近くの木の葉の場所 [{x,y,z,r}]）, paused}
  function update(dt, now, st) {
    // かけら
    let n = 0;
    for (let i = chips.length - 1; i >= 0; i--) {
      const p = chips[i];
      p.life -= dt; if (p.life <= 0) { chips.splice(i, 1); continue; }
      p.vy -= GRAV * p.g * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = Math.max(p.vy, -1.1); }
      if (p.flut) { p.vx += Math.sin(now / 300 + p.rx * 5) * 1.5 * dt; p.vz += Math.cos(now / 340 + p.ry * 5) * 1.5 * dt; }
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt;
      if (solid(get(Math.floor(nx), Math.floor(ny), Math.floor(nz)))) {
        if (solid(get(Math.floor(p.x), Math.floor(ny), Math.floor(p.z)))) { p.vy *= -0.3; p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.5; p.wy *= 0.5; if (p.flut) { p.vx = p.vz = p.vy = 0; p.g = 0; p.flut = 0; p.wx = p.wy = 0; p.rx = 0; } }
        else { p.vx *= -0.4; p.vz *= -0.4; }
      } else { p.x = nx; p.y = ny; p.z = nz; }
      p.rx += p.wx * dt; p.ry += p.wy * dt;
      const k = Math.min(1, p.life / 0.25);
      Q.setFromEuler(E.set(p.rx, p.ry, 0)); M4.compose(P.set(p.x, p.y, p.z), Q, S.set(p.sx * k, p.sy * k, p.sz * k));
      chipMesh.setMatrixAt(n, M4); chipMesh.setColorAt(n, p.col); n++;
    }
    chipMesh.count = n; chipMesh.instanceMatrix.needsUpdate = true; if (chipMesh.instanceColor) chipMesh.instanceColor.needsUpdate = true;
    // けむり・光のつぶ
    for (const sys of [puffs, glows]) {
      const pa = sys.g.attributes.position.array, ca = sys.g.attributes.aC.array, sa = sys.g.attributes.aS.array;
      let k = 0;
      for (let i = sys.L.length - 1; i >= 0; i--) {
        const p = sys.L[i];
        p.life -= dt; if (p.life <= 0) { sys.L.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (sys === puffs) { const d = Math.exp(-3 * dt); p.vx *= d; p.vz *= d; p.vy *= d; }
        const t = 1 - p.life / p.max, fade = sys === puffs ? (1 - t) * (1 - t) : Math.sin(Math.min(1, t * 6) * 1.5708) * Math.min(1, p.life / 0.3);
        pa[k * 3] = p.x; pa[k * 3 + 1] = p.y; pa[k * 3 + 2] = p.z;
        const kk = p.k || 1, bl = p.blink ? 0.35 + 0.65 * Math.max(0, Math.sin(now / 1000 * p.blink + p.ph)) : 1;
        ca[k * 4] = p.col.r * kk; ca[k * 4 + 1] = p.col.g * kk; ca[k * 4 + 2] = p.col.b * kk; ca[k * 4 + 3] = p.a * fade * bl;
        sa[k] = p.size * (1 + p.grow * t); k++;
      }
      sys.g.setDrawRange(0, k); sys.g.attributes.position.needsUpdate = sys.g.attributes.aC.needsUpdate = sys.g.attributes.aS.needsUpdate = true;
      sys.m.uniforms.uH.value = ctx.viewH() / (2 * Math.tan(camera.fov * Math.PI / 360));
    }
    // 置いたときの光るわく
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      if (!f.m) { f.m = flashPool.pop() || new THREE.Mesh(flashGeo, edgeMat(0xfff6d8, 1)); f.m.renderOrder = 2; scene.add(f.m); }
      f.t += dt; const k = f.t / 0.22;
      if (k >= 1) { scene.remove(f.m); flashPool.push(f.m); flashes.splice(i, 1); continue; }
      f.m.position.set(f.x, f.y, f.z); f.m.scale.setScalar(1.02 + k * 0.16); f.m.material.uniforms.uA.value = (1 - k) * 0.9;
    }
    aimBox.material.uniforms.uA.value = 0.6 + 0.2 * Math.sin(now / 260);
    if (st.paused) return;
    // 落ちたアイテム
    const pl = st.pl;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += dt; d.wait -= dt;
      if (d.age > FX.dropLife) { scene.remove(d.m); drops.splice(i, 1); continue; }
      const dx = pl.x - d.x, dy = pl.y + 0.8 - d.y, dz = pl.z - d.z, dist = Math.hypot(dx, dy, dz);
      if (d.age > FX.magnetWait && d.wait <= 0 && dist < FX.magnet) {
        if (dist < FX.pick) {
          const left = ctx.pickup(d.id, d.n, false);
          if (left <= 0) { sparkle(d.x, d.y, d.z, 3); scene.remove(d.m); drops.splice(i, 1); continue; }
          d.n = left; d.wait = 2;
        } else { const a = 34 * dt / dist; d.vx += dx * a; d.vy += dy * a + GRAV * dt; d.vz += dz * a; const k = Math.exp(-4 * dt); d.vx *= k; d.vy *= k; d.vz *= k; }
      }
      d.vy -= GRAV * dt;
      const h = FX.dropSize / 2;
      let nx = d.x + d.vx * dt; if (solid(get(Math.floor(nx), Math.floor(d.y), Math.floor(d.z)))) { nx = d.x; d.vx *= -0.3; } d.x = nx;
      let nz = d.z + d.vz * dt; if (solid(get(Math.floor(d.x), Math.floor(d.y), Math.floor(nz)))) { nz = d.z; d.vz *= -0.3; } d.z = nz;
      let ny = d.y + d.vy * dt;
      if (solid(get(Math.floor(d.x), Math.floor(ny - h), Math.floor(d.z)))) { ny = Math.floor(ny - h) + 1 + h; d.vy = Math.abs(d.vy) > 2 ? -d.vy * 0.35 : 0; d.vx *= 0.7; d.vz *= 0.7; }
      if (solid(get(Math.floor(d.x), Math.floor(ny), Math.floor(d.z)))) ny = Math.floor(ny) + 1 + h;   // うまったら上へ
      d.y = ny;
      if (get(Math.floor(d.x), Math.floor(d.y), Math.floor(d.z)) === 15) { d.vy += (GRAV + 6) * dt; d.vy *= Math.exp(-3 * dt); }   // 水にはうく
      d.spin += dt * 1.8;
      d.m.position.set(d.x, d.y + 0.06 + Math.sin(d.age * 3) * 0.04, d.z); d.m.rotation.set(0.35, d.spin, 0);
    }
    // 手に持ったブロック
    swingT += dt; switchT += dt; placeT += dt;
    if (handMesh) {
      bobPh += dt * (st.moving > 0.1 ? 9 : 0);
      const bob = st.moving > 0.1 ? 1 : 0;
      const sw = swingT < 0.22 ? Math.sin(swingT / 0.22 * Math.PI) : 0, pc = placeT < 0.18 ? Math.sin(placeT / 0.18 * Math.PI) : 0, dip = switchT < 0.2 ? 1 - switchT / 0.2 : 0;
      const asp = camera.aspect;
      HV.set(Math.min(0.4, 0.27 * asp) + Math.sin(bobPh) * 0.012 * bob - sw * 0.1, -0.29 + Math.abs(Math.cos(bobPh)) * 0.014 * bob - sw * 0.08 - dip * 0.3 - pc * 0.03, -0.55 - sw * 0.12 - pc * 0.16);
      handMesh.position.copy(HV).applyMatrix4(camera.matrixWorld);
      handMesh.quaternion.copy(camera.quaternion).multiply(HQ.setFromEuler(HE.set(0.18 - sw * 1.0 - pc * 0.3, 0.7, 0.08)));
      handHemi.color.copy(st.ambC); handSun.color.copy(st.sunC); handSun.position.copy(st.sunDir);
    }
    // ほたる（夜、草の近く）
    const want = st.night > 0.45 ? FX.fireflies : 0;
    for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; if (f.life <= 0.05 || Math.hypot(f.x - pl.x, f.z - pl.z) > 22) flies.splice(i, 1); }
    while (flies.length < want) {
      const a = rnd(0, 6.283), r = rnd(3, 16), x = pl.x + Math.cos(a) * r, z = pl.z + Math.sin(a) * r;
      let y = Math.floor(pl.y) + 6; while (y > 1 && !solid(get(Math.floor(x), y - 1, Math.floor(z)))) y--;
      if (get(Math.floor(x), y - 1, Math.floor(z)) !== 1) { if (Math.random() < 0.5) break; continue; }
      flies.push(glow(x, y + rnd(0.3, 1.6), z, 0, 0, 0, new THREE.Color(0.75, 1, 0.35), 0.14, rnd(6, 12), {k: 7, blink: rnd(1.5, 3), ph: rnd(0, 6), fly: 1}));
    }
    for (const f of flies) { f.vx += rnd(-1, 1) * dt * 1.2; f.vy += rnd(-1, 1) * dt * 0.8; f.vz += rnd(-1, 1) * dt * 1.2; const k = Math.exp(-1.2 * dt); f.vx *= k; f.vy *= k; f.vz *= k; }
    // 昼：日の光にうかぶ、こまかいちり
    for (let i = motes.length - 1; i >= 0; i--) if (motes[i].life <= 0.05) motes.splice(i, 1);
    if (st.night < 0.2) while (motes.length < FX.motes) {
      const m = glow(pl.x + rnd(-9, 9), pl.y + rnd(0.2, 4), pl.z + rnd(-9, 9), rnd(-0.15, 0.15), rnd(-0.05, 0.1), rnd(-0.15, 0.15), new THREE.Color(1, 0.95, 0.75), rnd(0.035, 0.07), rnd(4, 9), {k: 1.3});
      motes.push(m);
    }
    // 木から、ときどき葉がちる
    leafT -= dt;
    if (leafT <= 0 && st.trees.length) { leafT = FX.leafEvery; const t = st.trees[Math.floor(Math.random() * st.trees.length)]; leaves(t.x, t.y, t.z, t.r, 1, false); }
  }
  return {update, breakBlock, hitBlock, placeBlock, leaves, woodChips, dust, splash, sparkle, crack, aim, dropItem, collectAll, hand, handScene, drops};
}
