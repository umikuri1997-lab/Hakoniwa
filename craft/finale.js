// はこにわクラフトの草原のおわり：ヌシのかけら（あしあと・なかよしの想い）・霧のむこうの影・きょうだいの花畑・最後の夜・ヌシ様の再会。
// 目標（story.js の fin）ごとに、はじめ（start）・毎コマ（step）・ようす（hint）・おわり（done）。条件は、ブロックの世界に読みかえた（STATE.md）。
import * as THREE from 'three';
import {NUSHI_OPEN, NUSHI_REU, KIRI_L1, KIRI_L2, E09, E16} from './story.js';

const FLOWERC = {bellf: 0x7a8cff, lily: 0xfff4f4, clover: 0xdff7d0};
export function makeFinale(c) {
  const {scene, st} = c;
  const marks = [];                      // 光る目じるし {m, id}
  const dist = (x, z) => Math.hypot(x - c.pl.x, z - c.pl.z);
  const dirTxt = (x, z) => { const dx = x - c.pl.x, dz = z - c.pl.z, a = Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8; return Math.round(Math.hypot(dx, dz)) + 'マス ' + ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][a] + 'のほう'; };
  // 島の中の、たいらで歩ける所を n か所（たがいに 8マス以上はなれる）
  function spots(n, r0, r1) {
    const h = c.home(), out = [];
    for (let t = 0; t < 600 && out.length < n; t++) {
      const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = Math.floor(h.x + Math.cos(a) * r), z = Math.floor(h.z + Math.sin(a) * r);
      if (!c.inW(x - 1, 0, z - 1) || !c.inW(x + 1, 0, z + 1)) continue;
      const y = c.topY(x, z), id = c.get(x, y, z);
      if (y < c.SEA + 1 || (id !== c.ID.GRASS && id !== c.ID.DIRT) || c.get(x, y + 1, z) || c.furn.furnAt(x, y + 1, z)) continue;
      if (c.stump && Math.hypot(x - c.stump.x, z - c.stump.z) < 5) continue;
      if (out.some(q => Math.hypot(q[0] - x, q[2] - z) < 8)) continue;
      out.push([x, y + 1, z]);
    }
    return out;
  }
  // 目じるし：足あと（大きな うすい黄色の足）・たね（小さな光る玉）・かけら（大きな光る結晶）
  function mark(kind, x, y, z, col) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: col || 0xfff0a0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending});
    if (kind === 'foot') {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), m); pad.rotation.x = -Math.PI / 2; pad.scale.set(1, 1.4, 1); g.add(pad);
      for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), m); t.rotation.x = -Math.PI / 2; t.position.set((i - 1.5) * 0.3, 0.005, -0.95 + Math.abs(i - 1.5) * -0.1); g.add(t); }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 10, 1, true), new THREE.MeshBasicMaterial({color: col || 0xfff0a0, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending})); beam.position.y = 2.5; g.add(beam);
    } else if (kind === 'seed') {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m); o.position.y = 0.6; g.add(o); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8, 1, true), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending})); beam.position.y = 2; g.add(beam);
    } else {
      const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), m); o.position.y = 1.0; o.scale.y = 1.5; g.add(o); g.userData.o = o;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 8, 10, 1, true), new THREE.MeshBasicMaterial({color: col || 0xfff0a0, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending})); beam.position.y = 4; g.add(beam);
    }
    g.position.set(x + 0.5, y + 0.05, z + 0.5); scene.add(g); marks.push({g, kind}); return g;
  }
  function clearMarks(kind) { for (let i = marks.length - 1; i >= 0; i--) if (!kind || marks[i].kind === kind) { scene.remove(marks[i].g); marks.splice(i, 1); } }
  const markOf = (arr, i, kind, col) => mark(kind, arr[i][0], arr[i][1], arr[i][2], col);
  // もちあげた物（保存した場所から、目じるしをつくりなおす）
  let built = false;
  function rebuild() {
    built = true;
    (st.fp || []).forEach((p, i) => { if (!(st.fpGot || []).includes(i)) { const g = markOf(st.fp, i, 'foot'); g.userData.i = i; g.userData.kind = 'fp'; } });
    (st.sd || []).forEach((p, i) => { if (!(st.sdGot || []).includes(i)) { const g = markOf(st.sd, i, 'seed', FLOWERC[st.ch.nushiFlower] || 0xffffff); g.userData.i = i; g.userData.kind = 'sd'; } });
    if (st.shardAt && !st.shardTaken) { const g = mark('shard', ...st.shardAt, 0xffe27a); g.userData.kind = 'shard'; }
  }
  const take = kind => { for (let i = marks.length - 1; i >= 0; i--) { const g = marks[i].g; if (g.userData.kind === kind && dist(g.position.x, g.position.z) < 2.2) { const i2 = g.userData.i; scene.remove(g); marks.splice(i, 1); return i2 == null ? 0 : i2; } } return -1; };

  // ---- 目標ごと ----
  const need = {
    lv5: () => 3, wood6: () => 5,
  };
  function start(id) {
    if (id === 'lv5') { st.fp = spots(3, 16, 36); st.fpGot = []; rebuild(); }
    if (id === 'omoi') st.talk0 = st.talks || 0;
    if (id === 'kiri') { st.stormDay = c.day() + 1; st.kiriSeen = false; c.toast('あしたは、あらしになりそう'); }
    if (id === 'wood6') { st.sd = spots(5, 12, 36); st.sdGot = []; rebuild(); }
    if (id === 'nushi') { st.finalDay = c.day() + 3; }
  }
  const treeD = () => c.stump ? Math.hypot(c.stump.x - c.pl.x, c.stump.z - c.pl.z) : 1e9;
  const hh = () => c.hour();
  function done(id) {
    if (id === 'lv5') return (st.fpGot || []).length >= 3;
    if (id === 'omoi') return (st.talks || 0) - (st.talk0 || 0) >= 12;
    if (id === 'kiri') return !!st.kiriSeen;
    if (id === 'wood6') return (st.sdGot || []).length >= 5 && c.plantedNear(st.ch.nushiFlower) >= 5;
    if (id === 'nushi') return !!st.cleared;
    return false;
  }
  function hint(id) {
    if (id === 'lv5') { const L = (st.fp || []).map((p, i) => [p, i]).filter(([p, i]) => !(st.fpGot || []).includes(i)).sort((a, b) => dist(a[0][0], a[0][2]) - dist(b[0][0], b[0][2])); return 'ヌシ様のあしあと ' + (st.fpGot || []).length + '/3　光る足あとに近づこう' + (L[0] ? '（いちばん近い：' + dirTxt(L[0][0][0], L[0][0][2]) + '）' : ''); }
    if (id === 'omoi') return 'せいれいどうしの おしゃべり ' + Math.min(12, (st.talks || 0) - (st.talk0 || 0)) + '/12　みんなが なかよく すごすのを まもろう';
    if (id === 'kiri') return c.day() < st.stormDay ? 'あしたは、あらし' : c.day() === st.stormDay ? 'きょうは、あらし' : 'あらしのあとの朝、島の南のはしの霧へ行こう';
    if (id === 'wood6') {
      const g = (st.sdGot || []).length;
      return g < 5 ? 'きょうだいがかくした たね ' + g + '/5　光る玉をさがそう' : FLOWERN[st.ch.nushiFlower] + 'を、御神木のそばに5本植えよう ' + Math.min(5, c.plantedNear(st.ch.nushiFlower)) + '/5';
    }
    if (id === 'nushi') {
      const d = c.day();
      if (st.cleared) return 'ヌシ様が、帰ってきた';
      if (st.setSh >= 3) return 'あしたの朝、ヌシ様が帰ってくる';
      if (st.finalWon) return (st.shards || 0) >= 3 ? 'さいごのかけらを、御神木へとどけよう' : 'さいごのかけらを、ひろおう（光る結晶）';
      if (d < st.finalDay) return '影たちが、御神木の力に ひかれてくる。' + (st.finalDay - d) + '日めの夜に そなえよう（柵・見張り台・罠）';
      return '今夜、いちばん大きな影が来る。御神木を守りぬこう';
    }
    return '';
  }
  const FLOWERN = {bellf: 'ききょう', lily: 'ゆり', clover: 'シロツメクサ'};
  // ---- 毎コマ ----
  let acc = 0; const later = [];   // ゲームの時間でまつ（ポーズ中はすすまない）
  function step(dt, g) {
    for (const q of [...later]) { q.t -= dt; if (q.t <= 0) { later.splice(later.indexOf(q), 1); q.fn(); } }
    if (!built && st.i >= 0) rebuild();
    for (const m of marks) { const o = m.g.userData.o; if (o) { o.rotation.y += dt * 1.5; o.position.y = 1.0 + Math.sin(performance.now() / 500) * 0.12; } }
    acc -= dt; if (acc > 0) return; acc = 0.4;
    const id = g && g.fin;
    if (id === 'lv5') { const i = take('fp'); if (i >= 0) { (st.fpGot = st.fpGot || []).push(i); c.fx.sparkle(c.pl.x, c.pl.y + 0.6, c.pl.z, 14); c.sfx('wdone', 0.5, 1.3); c.toast('ヌシ様のあしあと ' + st.fpGot.length + '/3'); } }
    if (id === 'wood6') {
      const i = take('sd'); if (i >= 0) { (st.sdGot = st.sdGot || []).push(i); c.fx.sparkle(c.pl.x, c.pl.y + 0.6, c.pl.z, 10); c.sfx('wdone', 0.5, 1.5); c.toast('たねを見つけた ' + st.sdGot.length + '/5'); if (st.sdGot.length >= 5) { c.give('seed_' + st.ch.nushiFlower, 5); c.toast(FLOWERN[st.ch.nushiFlower] + 'のたねを 5つ もらった'); } }
    }
    if (id === 'kiri' && !st.kiriSeen && !st.kiriBusy) kiriTry();
    if (id === 'nushi') nushiStep();
    // かけら：ひろう
    const sh = take('shard'); if (sh >= 0) { st.shardTaken = true; c.addShard(); c.toast('さいごの かけらを ひろった！'); c.sfx('wdone', 0.7, 1.4); c.fx.sparkle(c.pl.x, c.pl.y + 0.8, c.pl.z, 24); if ((st.shards || 0) >= 3 && !st.e09) { st.e09 = 1; c.talk(E09); } }
  }
  // ---- 霧のむこうの影：あらしのつぎの朝（7〜16時）、島の南のはしで ----
  let fog = null;
  function kiriTry() {
    if (c.talkOn() || c.day() <= st.stormDay || hh() < 7 || hh() >= 16) return;
    const f = c.sps().find(s => s.el === 'wood'), n = c.sps().find(s => s.el === 'earth'); if (!f || !n || (f.cd.faint > 0)) return;
    st.kiriBusy = true;
    const h = c.home(); let X = Math.floor(h.x), Z = Math.floor(h.z) + 22; let y = c.topY(X, Z) + 1; for (let k = 0; k < 14 && y < c.SEA + 1; k++) { Z -= 1; y = c.topY(X, Z) + 1; }
    const px = X + 0.5, pz = Z + 0.5;
    c.talk(KIRI_L1, () => {
      for (const s of [f, n]) { c.life.stop(s); s.react = null; }
      n.x = px; n.z = pz; n.y = y; f.x = px - 0.4; f.z = pz - 3; f.y = c.topY(Math.floor(f.x), Math.floor(f.z)) + 1;
      c.pl.x = px; c.pl.z = pz - 6; c.pl.y = c.topY(Math.floor(c.pl.x), Math.floor(c.pl.z)) + 1;
      fog = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), new THREE.MeshBasicMaterial({color: 0xf0f4f8, transparent: true, opacity: 0.55, depthWrite: false})); b.position.set((i % 3 - 1) * 2, 1 + (i % 2) * 0.6, (i > 2 ? 1 : -1) * 1.5); fog.add(b); }
      fog.position.set(px, y, pz); scene.add(fog);
      const foe = c.night.add('basic', px, y, pz + 2.6); foe.stun = 99; foe.hp = 9999;
      c.fx.sparkle(f.x, f.y + 0.6, f.z, 16, new THREE.Color(0.5, 1, 0.4));
      // フタバがかばう：まわりの草が かれる
      const dry = [];
      for (const [cx0, cz0, R] of [[f.x, f.z, 4.2], [f.x, f.z, 8], [c.pl.x, c.pl.z, 8]]) {
        for (let X2 = Math.floor(cx0) - 9; X2 <= Math.floor(cx0) + 9; X2++) for (let Z2 = Math.floor(cz0) - 9; Z2 <= Math.floor(cz0) + 9; Z2++) { const t = c.topY(X2, Z2); if (c.inW(X2, 0, Z2) && c.get(X2, t, Z2) === c.ID.GRASS && Math.hypot(X2 - cx0, Z2 - cz0) <= R && dry.length < 40) { c.setBlock(X2, t, Z2, c.ID.DRY); dry.push([X2, t, Z2]); } }
        if (dry.length >= 12) break;
      }
      st.dry = dry; c.shake(0.4); c.sfx('click', 0.6, 0.5);
      c.talk(KIRI_L2, () => { for (const q of [...c.night.enemies]) c.night.hit(q, 99999, 0); if (fog) { scene.remove(fog); fog = null; } st.kiriSeen = true; st.kiriBusy = false; c.save(); });
    });
  }
  // ---- 最後の夜のあとさき ----
  function nushiStep() {
    const d = c.day(), h = hh();
    if (st.finalDay != null && !st.finalWon) {
      if (d === st.finalDay - 2 && h >= 17 && h < 19 && !st.hint2) { st.hint2 = 1; c.toast('夜の風が、つめたくなってきた……'); }
      if (d === st.finalDay && h >= 18 && h < 20 && !st.e16 && !c.talkOn()) { st.e16 = 1; c.talk(E16); }
    }
    if (st.finalWon && st.shardAt && !st.shardMarked) { st.shardMarked = 1; rebuild(); }
    // かけらを御神木へ
    if ((st.shards || 0) >= 3 && st.e09 && !st.setSh && c.stump && treeD() < 3.8 && !c.talkOn()) { st.setSh = 3; st.setDay = d; c.stump.setShards(3); c.stump.glow(1); c.toast('3つのかけらが、御神木にとどいた！'); c.sfx('wdone', 0.7, 1.2); c.fx.sparkle(c.stump.x, c.stump.y + 2.5, c.stump.z, 40, new THREE.Color(1, 0.9, 0.5)); }
    // 朝：ヌシ様が帰ってくる
    if (st.setSh >= 3 && !st.cleared && d > st.setDay && h >= 6.5 && h < 16 && !c.talkOn() && !st.nushiBusy) nushiReturns();
  }
  function nushiReturns() {
    st.nushiBusy = true; const T = c.stump, ring = c.sps();
    ring.forEach((s, i) => { c.life.stop(s); s.react = null; const a = i / ring.length * 6.283 + 0.4; s.x = T.x + Math.cos(a) * 2.4; s.z = T.z + Math.sin(a) * 2.4; s.y = c.topY(Math.floor(s.x), Math.floor(s.z)) + 1; s.yaw = Math.atan2(T.x - s.x, T.z - s.z); s.cd.think = 9999; });
    c.pl.x = T.x; c.pl.z = T.z + 6; c.pl.y = c.topY(Math.floor(c.pl.x), Math.floor(c.pl.z)) + 1;
    c.talk(NUSHI_OPEN, () => {
      T.glow(2); c.sfx('wdone', 0.8, 1.0); c.fx.sparkle(T.x, T.y + 2.5, T.z, 80, new THREE.Color(1, 0.95, 0.7));
      for (const s of ring) c.life.react(s, 'storyTouch', 3, {});
      later.push({t: 2.6, fn: () => {
        // 花が咲く・かれた草がもどる
        for (const q of st.dry || []) if (c.get(q[0], q[1], q[2]) === c.ID.DRY) c.setBlock(q[0], q[1], q[2], c.ID.GRASS);
        c.bloom(T.x, T.z, 9, 70);
        c.talk(NUSHI_REU, () => {
          st.cleared = true; st.nushiBusy = false; for (const s of ring) s.cd.think = 0; c.toast('ステージクリア！'); c.sfx('wdone', 0.9, 1.5); c.save();
        });
      }});
    });
  }
  return {start, step, done, hint, clearMarks, rebuild, spots, mark, take, get marks() { return marks; }};
}
