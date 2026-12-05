// はこにわクラフトの、せいれいのくらし：食べる・ねる・はたらく・あそぶ・話す・ながめる。時間と雨でかわる。
// 形・骨の動き・顔は、はこにわぐらしの 3D のせいれい（js/3d/spirits.js・pose-data.js）。くらしの決まりは、ゲームのせいれい（.claude/rules/spirits.md）を島にうつした物。
// 道は、立てるマス（足もとがふさがっていて、体の所があいている・水でない）を、ふつうの A* でさがす。
import {POSE} from '../js/3d/pose-data.js';
import {ELS} from '../js/3d/look.js';

// ---- 数字（実数） ----
// 体・歩く
const SP_R = 0.3;                        // 体の半はば（ブロック）
const SP_WALK = 1.5;                     // 歩く速さ（ブロック/秒）
const SP_RUN = 2.7;                      // おにごっこで走る速さ（ブロック/秒）
const SP_STEPV = 8.4;                    // 1ブロックの段をのぼるときに、とぶ速さ
const SP_HOPV = 5.5;                     // うれしいときの、ぴょん
const SP_DOWN = 3;                       // 1歩でおりられる深さ（ブロック）
const SP_WALKCYC = 0.5;                  // 歩く動きの1回ぶんで進む長さ（1ブロックあたりの回数）
// 気持ちの数（0〜100）。へり方・ふえ方は、ゲームの時計の1時間あたり
const NEED = {
  hunDown: 4, hunDownSleep: 2,           // おなか：起きている・ねている
  eneDown: 5, eneUp: 12,                 // げんき：起きているとへる・ねるとふえる
  funDown: 5,                            // たのしさ（ゲームと同じ）
};
const HUNGRY = 35;                       // おなかがこれより少ないと、食べにいく（顔も、おなかがすいた顔）
const TIRED = 25;                        // げんきがこれより少ないと、ひるねする（顔は、30より少ないと、つかれた顔）
const TIREDFACE = 30;
const FUNLOW = {earth: 30, water: 30, fire: 30, wind: 60, wood: 30};   // たのしさがこれより少ないと、仕事より先にあそぶ（ゲームと同じ。風は60）
const HAPPY = 70;                        // たのしさがこれより多いと、にっこり
const PLAYP = 0.05;                      // 昼、たのしさがへっていなくても、仕事より先にあそぶ割合（ゲームと同じ）
// ふえる数
const GAIN = {
  berry: 50, forage: 30,                 // おなか：ベリーをつんで食べる・草の中の木の実をさがして食べる
  quirk: 15, chase: 25, dance: 20, talk: 10, sunset: 5, rainjoy: 5, petted: 5,   // たのしさ
};
// 時刻（時）
const T = {
  sleep: 21, wake: 5.75, wakeEnd: 6.5,   // ねる・起きる・のびをおえる
  sunset: 17.5, sunsetEnd: 19.3,         // 夕焼けを見る
  home: 19.5,                            // 夕焼けのあとは、はじめの場所へもどる
};
const SUNSETP = 0.7;                     // 夕方のひまなとき、夕焼けを見る割合（1日1回）
// 場所（ブロック）
const AREA = 16;                         // はじめの場所から、はたらく・あそぶ はんい
const FOODAREA = 32;                     // ベリーをさがす はんい
const SLEEPR = 3;                        // ねる所（はじめの場所のまわりの輪の半径）
// 仕事：かかる秒・1日にみんなでする数・属性ごとのえらびやすさ
const JOB = {
  chop: {sec: 9, day: 2},                // 木を切りたおす（丸太・葉が落ちる）
  mow: {sec: 4, day: 12},                // 草むら・雑草をかる
  mine: {sec: 6, day: 3},                // 地面に出ている石をほる（石が落ちる）
  water: {sec: 7, day: 99},              // 花に水をやる（島はかわらない）
};
const JOBW = {
  earth: {mine: 4, mow: 1, water: 1, chop: 1},
  wood: {water: 4, mow: 2, chop: 1},
  water: {water: 4, mow: 1},
  fire: {chop: 4, mine: 1, mow: 1},
  wind: {mow: 3, chop: 1, water: 1},
};
const WORKP = 0.6, TALKP = 0.15;
const CRAFTP = 0.8;                      // 昼のひまなとき、作業台の依頼があれば、それを作る割合（のこりは、ふだんの仕事）
const STORESEC = 0.8;                    // とった物を箱・材料置き場にしまうのにかかる秒
const WEEDMAT = {weed0g: 'shina', weed0k: 'kasa', weedc: 'funba'};   // かった雑草 → 素材（草むら tuft は、なにもない）         // 昼のひまなとき：はたらく・おしゃべり（のこりは、お散歩）
// あそび・話す
const FIGHT = {dmg: 10, cool: 1.5};   // 火のせいれいが、なぐる強さ・間かく（秒）。この数字は Claude が置いた
const GUARD = {dmg: 10, cool: 5.6, range: 6};   // 見張り台（Lv1）：木の矢の強さ・うつ間かく（6.7分＝時計の分を秒に）・とどく長さ（ブロック）
const SITP = 0.12, SITSEC = 14;          // ひまなとき、いすにすわる割合・すわっている秒
const QUIRKSEC = 8, CHASESEC = 14, DANCESEC = 10, TALKSEC = 12, NAPSEC = 25, EATSEC = 5, SHELTERSEC = 20, RAINJOYSEC = 10;
const TALKTURN = 2.6;                    // おしゃべりで、話す番がかわる秒
const WAVECD = 60;                       // すれちがいに手をふったあと、つぎにふるまでの秒
const WAVEDIST = 1.8;                    // すれちがいに手をふる近さ（ブロック）
const PLGREET = {near: 4, far: 12, cd: 120};   // 自分が近くに来たら手をふる近さ・はなれたと見る遠さ・つぎまでの秒
const PETCD = 60;                        // タップでたのしさがふえるのは、1人にこの秒に1回
const BUBSEC = 2.6;                      // ふきだしを出しておく秒
const SNDFAR = 20;                       // せいれいの音がとどく遠さ（ブロック）

// ---- ふきだしの文（絵文字は使わない） ----
const SAY = {
  hi: ['やあ', 'こんにちは', 'あ、きたきた', 'いい島だね'],
  happy: ['いい日だね', 'あそぼう', '♪', 'たのしいね'],
  hungry: ['おなか、すいたなあ', 'ベリー、ないかな'],
  sleepy: ['ふわぁ…ねむい', 'ちょっと、やすみたい'],
  sleep: ['すぅ…', 'むにゃ…'],
  sit: ['ふぅ', 'ひとやすみ', 'いい いすだね'],
  rain: ['雨だね', 'しっとりしてきた'],
  chop: ['この木、もらうね', 'たおれるよー'],
  mow: ['草かり中だよ', 'すっきりさせるね'],
  mine: ['いい石、あるかな', 'かたいなあ'],
  water: ['お花に水をあげてるの', 'たっぷり飲んでね'],
  eat: ['もぐもぐ', 'あまい'],
  play: ['いま、あそんでるの', 'まってー'],
  scared: ['こわい！', 'たすけて！', 'わあっ'], fight: ['えいっ', 'まけないぞ', 'あっちいけ！'],
  talk: ['それでね', 'うん、うん', 'ふふ', 'ほんと？', 'なるほど'],
  wave: ['やっ', 'おつかれ'],
  tag: ['タッチ', 'つかまえた'],
  sunset: ['きれいだね', 'もう夕方か'],
  wake: ['おはよう', 'ふわぁ'],
  hello: ['はじめまして', 'よろしくね', 'きたよー'],
  felled: ['たおれたー', 'ふう'],
  store: ['しまっておくね', 'よいしょ'],
  craft: ['とんとん', 'もうすこし'],
  made: ['できたよ', 'しまっておいたよ'],
};
const pick = L => L[Math.floor(Math.random() * L.length)];

export function makeLife(c) {
  // c：get・solid・stand・landY・inW・topY・hitsAt・W・H・GRAV・ID（WATER・STONE・GRASS など）・home()・spirits・spH()・trees・treeList・TREEKIND・cut（木の番号→たおした時）・fellTree・setBlock・fx・sfx(名前,大きさ,高さ)・pl・hour()・dh（1コマで進んだ時間）・day()・rainK()・decorAt(x,z)・mow(x,z)・mowed(x,z)・picked・save()・camera・bubbles（ふきだしを入れる所）
  const {get, solid, inW, W} = c, ID = c.ID, stand = c.stand || solid;   // stand：足もとにできる物
  const sps = [];
  const cnt = {d: -1, chop: 0, mow: 0, mine: 0};   // その日に、みんなでした仕事の数
  const FRONT = [[0, 1], [1, 0], [0, -1], [-1, 0]];   // 向き r の正面のとなり（南・東・北・西）
  const busy = new Set();                // ほかのせいれいがねらっている物（木の番号・マス）
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const nearHome = (x, z, r) => { const h = c.home(); return Math.hypot(x + 0.5 - h.x, z + 0.5 - h.z) <= r; };

  // ---- 立てる所と道 ----
  const wet = (x, y, z) => get(x, y, z) === ID.WATER;
  const free = (x, y, z) => !solid(get(x, y, z)) && !wet(x, y, z) && !c.furn.blockAt(x, y, z);
  const headN = () => Math.max(1, Math.ceil(c.spH() - 0.05));
  // (x,z) で、高さ y0 から上1・下 SP_DOWN の間で立てる所（足もとの高さ）。ないときは -1
  function standAt(x, z, y0) {
    if (!inW(x, 0, z)) return -1;
    const hn = headN();
    for (const y of [y0, y0 + 1, y0 - 1, y0 - 2, y0 - 3]) {
      if (y < 1 || y > c.H - 3) continue;
      if (!stand(get(x, y - 1, z)) || wet(x, y - 1, z)) continue;
      let ok = true; for (let k = 0; k < hn; k++) if (!free(x, y + k, z)) { ok = false; break; }
      if (ok) return y;
    }
    return -1;
  }
  // 小さい順のヒープ（[点, x, z]）
  function hpush(H, v) { H.push(v); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= v[0]) break; H[i] = H[p]; i = p; } H[i] = v; }
  function hpop(H) {
    const top = H[0], v = H.pop(); if (!H.length) return top;
    let i = 0; for (;;) { let l = i * 2 + 1; if (l >= H.length) break; if (l + 1 < H.length && H[l + 1][0] < H[l][0]) l++; if (H[l][0] >= v[0]) break; H[i] = H[l]; i = l; }
    H[i] = v; return top;
  }
  // A*：(sx,sz,sy) から、ok(x,z) のマスへ（goal があれば、そこに近いほうから）。かえすのは [{x,z,y}]（はじめの所はのぞく）
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function findPath(sx, sz, sy, ok, goal, lim = 4000) {
    const key = (x, z) => x + z * W, open = [], g = new Map(), prev = new Map(), ys = new Map();
    const hh = (x, z) => goal ? Math.hypot(x - goal.x, z - goal.z) : 0;
    const k0 = key(sx, sz); g.set(k0, 0); ys.set(k0, sy); hpush(open, [hh(sx, sz), sx, sz]);
    let n = 0;
    while (open.length && n++ < lim) {
      const [, x, z] = hpop(open);
      const kk = key(x, z), y = ys.get(kk);
      if (ok(x, z, y) && !(x === sx && z === sz && n > 1)) {
        const out = []; let q = kk;
        while (q !== k0) { out.push({x: q % W, z: Math.floor(q / W), y: ys.get(q)}); q = prev.get(q); }
        return out.reverse();
      }
      for (const [dx, dz] of D8) {
        const nx = x + dx, nz = z + dz;
        if (!nearHome(nx, nz, FOODAREA + 6)) continue;
        const ny = standAt(nx, nz, y);
        if (ny < 0) continue;
        if (dx && dz) { // ななめは、両がわのマスも通れるとき
          const a = standAt(x + dx, z, y), b = standAt(x, z + dz, y);
          if (a < 0 || b < 0 || a !== y || b !== y || ny !== y) continue;
        }
        const nk = key(nx, nz), ng = g.get(kk) + (dx && dz ? 1.414 : 1) + (ny > y ? 0.6 : 0);
        if (g.has(nk) && g.get(nk) <= ng) continue;
        g.set(nk, ng); prev.set(nk, kk); ys.set(nk, ny); hpush(open, [ng + hh(nx, nz), nx, nz]);
      }
    }
    return null;
  }
  const cellOf = s => ({x: Math.floor(s.x), z: Math.floor(s.z), y: Math.floor(s.y + 0.01)});
  // (tx,tz) へ行く道。near：そのマスのとなりでよい
  function pathTo(s, tx, tz, near) {
    const p = cellOf(s);
    const ok = near ? (x, z) => Math.max(Math.abs(x - tx), Math.abs(z - tz)) === 1 : (x, z) => x === tx && z === tz;
    if (ok(p.x, p.z)) return [];
    return findPath(p.x, p.z, p.y, ok, {x: tx, z: tz});
  }
  // 近いほうから、ok(x,z,y) のマスをさがす（道ごと）
  function pathFind(s, ok, lim) { const p = cellOf(s); if (ok(p.x, p.z, p.y)) return []; return findPath(p.x, p.z, p.y, ok, null, lim); }

  // ---- 初め ----
  function init() {
    sps.length = 0;
    const h = c.home();
    const have = c.elements ? c.elements() : ELS;   // いるせいれい（はじめは土だけ。あとは、むかえる）
    ELS.forEach((el, i) => {
      if (!have.includes(el)) return;
      const a = i / ELS.length * Math.PI * 2;
      let x = Math.round(h.x + Math.cos(a) * 3), z = Math.round(h.z + Math.sin(a) * 3);
      let y = standAt(x, z, c.topY(x, z) + 1);
      if (y < 0) { x = Math.floor(h.x); z = Math.floor(h.z); y = c.topY(x, z) + 1; }
      add(el, i, x, y, z);
    });
  }
  // せいれいを1人 立たせる（x,z はマス・y は足もとの高さ）
  function add(el, i, x, y, z) {
    const o = {el, i, x: x + 0.5, y, z: z + 0.5, vy: 0, ground: false, yaw: Math.random() * 6.28,
      hun: 70 + Math.random() * 25, ene: 80 + Math.random() * 20, fun: 55 + Math.random() * 30,
      act: null, path: null, mo: 'stand', ph: Math.random(), fm: 'n', walk: false, react: null, bub: null,
      cd: {wave: 0, pl: 0, pet: 0, think: Math.random() * 2}, plFar: true, sunsetD: -1, rainD: -1, stuck: 0, lastD: 0};
    sps.push(o); return o;
  }
  // 神殿の前に、せいれいをむかえる（ぴょんと はねて、あいさつ）
  function summon(el, x, y, z) {
    const o = add(el, ELS.indexOf(el), x, y, z);
    react(o, 'banzai', 2.4, {hop: true, say: SAY.hello, fm: 'hap'});
    sfx(o, 'joyc', 0.5, 1.1); c.fx.sparkle(o.x, o.y + c.spH(), o.z, 16);
    return o;
  }

  // ---- 音とふきだし ----
  function sfx(s, k, vol, rt) { const d = Math.hypot(s.x - c.pl.x, s.y - c.pl.y, s.z - c.pl.z); if (d < SNDFAR) c.sfx(k, vol * (1 - d / SNDFAR), rt); }
  function say(s, L) { s.bub = {txt: typeof L === 'string' ? L : pick(L), t: BUBSEC}; }

  // ---- 動き（その場の反応）：act を止めて、mo を dur 秒 ----
  function react(s, mo, dur, o = {}) { s.react = {mo, t: 0, dur, fm: o.fm, ph: 0}; if (o.say) say(s, o.say); if (o.hop && s.ground) s.vy = SP_HOPV; if (o.face) s.yaw = Math.atan2(o.face.x - s.x, o.face.z - s.z); }

  // ---- 行動 ----
  // a：{k, stage（'go' 歩いて行く・'do' する）, t（する秒）, dur}。go(s,a) で道をきめ、do(s,a,dt) が true でおわる
  const ACT = {};
  function start(s, k, o = {}) {
    stop(s);
    const a = {k, stage: 'go', t: 0, ...o};
    const A = ACT[k];
    if (A.go) { const p = A.go(s, a); if (!p) return false; s.path = p; } else s.path = [];
    s.act = a; s.stuck = 0; if (a.lock != null) busy.add(a.lock);
    return true;
  }
  function stop(s) { const a = s.act; if (!a) return; if (a.lock != null) busy.delete(a.lock); if (ACT[a.k].end) ACT[a.k].end(s, a); s.act = null; s.path = null; }
  const faceTo = (s, x, z) => { s.yaw = Math.atan2(x - s.x, z - s.z); };

  // お散歩：はんいの中の、行ける所へ。ついたら、少し立ち止まる
  ACT.wander = {
    go(s, a) {
      const h = c.home(), r = a.r || AREA;
      for (let k = 0; k < 6; k++) {
        const x = Math.floor(h.x + (Math.random() * 2 - 1) * r), z = Math.floor(h.z + (Math.random() * 2 - 1) * r);
        if (!nearHome(x, z, r)) continue;
        const p = pathTo(s, x, z); if (p && p.length) { a.dur = 2 + Math.random() * 4; a.mo = Math.random() < 0.25 ? pick(['lookUp', 'lookback', 'admire']) : 'stand'; return p; }
      }
      return null;
    },
    do: (s, a) => a.t >= a.dur, mo: (s, a) => a.mo,
  };
  // ---- 家具の使い方：ベッドでねる・いす・ベンチ・スツール・クッションにすわる ----
  // 使える席：{o（家具）, x,y,z（すわる・ねる所）, fx,fz（のる前・おりたあとに立つ、正面のマス）, key}。kind：'sit'・'sleep'
  function seats(kind, from) {
    const out = [];
    for (const o of c.furn.list) {
      const top = c.furn.info(o.id)[kind]; if (top == null) continue;
      if (kind === 'guard') {   // 見張り台：1つの台に1人。台のまんなかの上に立つ。のぼる前は、台のまわりの いちばん近い立てる所
        const cs = o.cells, x0 = Math.min(...cs.map(q => q[0])), z0 = Math.min(...cs.map(q => q[2])), x1 = Math.max(...cs.map(q => q[0])), z1 = Math.max(...cs.map(q => q[2]));
        let best = null;
        for (let X = x0 - 1; X <= x1 + 1; X++) for (let Z = z0 - 1; Z <= z1 + 1; Z++) {
          if (X >= x0 && X <= x1 && Z >= z0 && Z <= z1) continue;
          const y = standAt(X, Z, o.y); if (y < 0) continue;
          const d = from ? Math.hypot(X + 0.5 - from.x, Z + 0.5 - from.z) : 0; if (!best || d < best.d) best = {X, Z, d};
        }
        if (best) { const [dx, dz] = FRONT[o.r]; out.push({o, x: (x0 + x1 + 1) / 2, y: o.y + top, z: (z0 + z1 + 1) / 2, fx: best.X, fz: best.Z, key: 'g' + o.x + ',' + o.y + ',' + o.z, dx, dz}); }
        continue;
      }
      const [dx, dz] = FRONT[o.r];
      o.cells.forEach(([cx, cy, cz]) => out.push({o, x: cx + 0.5, y: cy + top, z: cz + 0.5, fx: cx + dx, fz: cz + dz, key: 'f' + cx + ',' + cy + ',' + cz}));
    }
    return out;
  }
  // いちばん近い、あいている席へ行く道（なければ null）。a.seat・a.lock をきめる
  function goSeat(s, a, kind, r) {
    const L = seats(kind, s).filter(q => !busy.has(q.key) && nearHome(q.x, q.z, r)).sort((p, q) => dist(p, s) - dist(q, s));
    for (const q of L.slice(0, 3)) { const p = pathTo(s, q.fx, q.fz); if (p) { a.seat = q; a.lock = q.key; return p; } }
    return null;
  }
  const perch = (s, q) => { s.perch = {x: q.x, y: q.y, z: q.z}; s.vy = 0; s.yaw = Math.atan2(FRONT[q.o.r][0], FRONT[q.o.r][1]); };
  function unperch(s, q) {
    if (!s.perch) return;
    s.perch = null; s.x = q.fx + 0.5; s.z = q.fz + 0.5;
    const y = standAt(q.fx, q.fz, q.o.y); s.y = y >= 0 ? y : q.o.y; s.vy = 0;
  }
  // ねる：ベッドがあれば、ベッドで。なければ、はじめの場所のまわりの輪の、自分の所で、丸くなって
  ACT.sleep = {
    go(s, a) {
      const bed = goSeat(s, a, 'sleep', FOODAREA); if (bed) return bed;
      const h = c.home(), an = s.i / ELS.length * Math.PI * 2 + 0.4;
      const tx = Math.floor(h.x + Math.cos(an) * SLEEPR), tz = Math.floor(h.z + Math.sin(an) * SLEEPR);
      return pathTo(s, tx, tz) || pathFind(s, (x, z) => nearHome(x, z, SLEEPR + 2), 1500) || [];
    },
    do(s, a) {
      if (a.seat) { if (!c.furn.list.includes(a.seat.o)) return true; if (a.t === 0) perch(s, a.seat); }
      else if (a.t === 0) s.yaw = s.i * 1.7;
      return !isNight();
    },
    mo: (s, a) => a.seat ? 'bed' : 'sleepcurl', fm: () => 'shut', sleep: true, end(s, a) { if (a.seat) unperch(s, a.seat); },
  };
  // すわる：いす・ベンチ・スツール・クッションに、正面を向いて、ひと休み
  ACT.sit = {
    go: (s, a) => goSeat(s, a, 'sit', AREA),
    do(s, a) {
      if (!c.furn.list.includes(a.seat.o)) return true;
      if (a.t === 0) { perch(s, a.seat); if (Math.random() < 0.4) say(s, SAY.sit); }
      return a.t >= SITSEC;
    },
    mo: () => 'sit', end(s, a) { unperch(s, a.seat); },
  };
  // ひるね：その場ですわって、うとうと
  ACT.nap = {do: (s, a) => a.t >= NAPSEC || s.ene >= 70, mo: () => 'doze', fm: () => 'shut', sleep: true};
  // 起きる：のび → あくび
  ACT.wake = {do(s, a) { if (a.t === 0) say(s, SAY.wake); return a.t >= 5.5; }, mo: (s, a) => a.t < 3 ? 'qstretch' : 'yawn'};
  // ---- 夜：コワイノが来たとき（night.js がよぶ）----
// にげる：コワイノから はなれる（はじめの場所のほうへ）。見えなくなって3秒したら、おわり
ACT.flee = {
  run: true, mo: s => s.walk ? 'chase' : 'tremble', fm: () => 'shock',
  do(s, a, dt) {
    const e = c.night.nearest(s, 12);
    if (!e) { a.safe = (a.safe || 0) + dt; return a.safe > 3; }
    a.safe = 0;
    const h = c.home(), dx = s.x - e.x, dz = s.z - e.z, n = Math.hypot(dx, dz) || 1;
    let tx = s.x + dx / n * 4, tz = s.z + dz / n * 4;
    if (Math.hypot(tx - h.x, tz - h.z) > AREA) { tx = h.x; tz = h.z; }   // はんいの外へは にげない：はじめの場所へ
    a.tgt = {x: tx, z: tz};
    if (a.t === 0 || Math.random() < dt * 0.4) say(s, SAY.scared);
    return a.t > 40;
  },
};
// たたかう（火のせいれい）：近くのコワイノへ走って、なぐる
ACT.fight = {
  run: true, mo: (s, a) => a.hitT > 0 ? 'punch' : s.walk ? 'chase' : 'stand', fm: () => 'brave',
  do(s, a, dt) {
    const e = a.e;
    if (!e || e.dead || !c.night.enemies.includes(e)) return true;
    const d = Math.hypot(e.x - s.x, e.z - s.z);
    a.hitT = (a.hitT || 0) - dt; a.cool = (a.cool || 0) - dt;
    a.tgt = d > 0.9 ? {x: e.x, z: e.z} : {x: s.x, z: s.z};
    if (d <= 1.1 && Math.abs(e.y - s.y) < 1.6) {
      faceTo(s, e.x, e.z);
      if (a.cool <= 0) { a.cool = FIGHT.cool; a.hitT = 0.5; c.night.hit(e, FIGHT.dmg, 0.4, s); sfx(s, 'fireatk', 0.6, 1); say(s, SAY.fight); }
    }
    return a.t > 30;
  },
};
// 見張り台に立つ：木の矢で、近くのコワイノをうつ
ACT.guard = {
  go: (s, a) => goSeat(s, a, 'guard', AREA + 10),
  do(s, a, dt) {
    if (!c.furn.list.includes(a.seat.o)) return true;
    if (a.t === 0) { perch(s, a.seat); s.yaw = Math.atan2(a.seat.x - a.seat.fx - 0.5, a.seat.z - a.seat.fz - 0.5); a.cool = 1; }
    a.cool -= dt;
    if (a.cool <= 0) {
      const e = c.night.nearest(s, GUARD.range);
      if (e) { a.cool = GUARD.cool; a.shot = 0.6; faceTo(s, e.x, e.z); c.night.shoot(s, e, GUARD.dmg); } else a.cool = 0.5;
    }
    a.shot = (a.shot || 0) - dt;
    return !c.night.active() && a.t > 3;
  },
  mo: (s, a) => (a.shot || 0) > 0 ? 'draw' : 'stand', end(s, a) { unperch(s, a.seat); },
};
// 夕焼け：西を向いて、地面にすわる
  // 呼ばれる：お話のために、守り神のそばへ（すこし はやあし）
  ACT.come = {
    spd: 2.4, go: (s, a) => pathTo(s, Math.floor(c.pl.x), Math.floor(c.pl.z), true),
    do: (s, a) => Math.hypot(s.x - c.pl.x, s.z - c.pl.z) < 3.7 || a.t > 14, mo: () => 'stand',
  };
  ACT.sunset = {
    do(s, a) { s.yaw = -Math.PI / 2; if (a.t > 4 && !a.said && Math.random() < 0.01) { a.said = 1; say(s, SAY.sunset); } return c.hour() >= T.sunsetEnd || c.hour() < T.sunset; },
    mo: () => 'sunset', end: (s) => { s.fun = Math.min(100, s.fun + GAIN.sunset); },
  };
  // 食べる：実のあるベリーのしげみのとなりで、つんで、すわって食べる
  ACT.eat = {
    go(s, a) {
      const L = c.treeList.filter(t => t.kind === 'berry' && !c.cut.has(t.id) && !c.picked.has(t.id) && !busy.has('t' + t.id) && nearHome(t.x, t.z, FOODAREA)).sort((p, q) => dist(p, s) - dist(q, s));
      for (const t of L.slice(0, 3)) { const p = pathTo(s, t.x, t.z, true); if (p) { a.tree = t; a.lock = 't' + t.id; return p; } }
      return null;
    },
    do(s, a) {
      const t = a.tree;
      if (a.t < 3) { faceTo(s, t.x + 0.5, t.z + 0.5); if (c.picked.has(t.id) || c.cut.has(t.id)) return true; return false; }
      if (!a.got) { a.got = 1; c.picked.set(t.id, c.time()); c.trees.setFruit(t.id, false); sfx(s, 'tgrass', 0.5, 1.1); c.save(); say(s, SAY.eat); }
      return a.t >= 3 + EATSEC;
    },
    mo: (s, a) => a.t < 3 ? 'pluck' : 'sit_eat_fruit', fm: (s, a) => a.t >= 3 ? 'hap' : null,
    end(s, a) { if (a.got) s.hun = Math.min(100, s.hun + GAIN.berry); },
  };
  // 木の実さがし（ベリーがないとき）：草の上で、さがして食べる。島はかわらない
  ACT.forage = {
    go(s) { return pathFind(s, (x, z, y) => get(x, y - 1, z) === ID.GRASS && Math.random() < 0.08 && nearHome(x, z, AREA), 800); },
    do: (s, a) => a.t >= 4 + EATSEC, mo: (s, a) => a.t < 4 ? 'forage' : 'eat_fruit', fm: (s, a) => a.t >= 4 ? 'hap' : null,
    end(s, a) { if (a.t >= 4) s.hun = Math.min(100, s.hun + GAIN.forage); },
  };
  // 木を切りたおす：オーク・実のなる木・枯れ木。となりに立って、おので
  ACT.chop = {
    go(s, a) {
      const L = c.treeList.filter(t => t.kind !== 'berry' && !c.cut.has(t.id) && !busy.has('t' + t.id) && nearHome(t.x, t.z, AREA)).sort((p, q) => dist(p, s) - dist(q, s));
      for (const t of L.slice(0, 3)) { const p = pathTo(s, t.x, t.z, true); if (p) { a.tree = t; a.lock = 't' + t.id; return p; } }
      return null;
    },
    do(s, a, dt, beat) {
      const t = a.tree;
      if (c.cut.has(t.id)) return true;
      faceTo(s, t.x + 0.5, t.z + 0.5);
      if (a.t === 0 && Math.random() < 0.5) say(s, SAY.chop);
      if (beat) { const big = c.TREEKIND[t.kind].cells > 1; sfx(s, big ? 'chop' : 'tgrass', big ? 0.45 : 0.5); c.trees.hit(t.id); if (big) c.fx.woodChips(t.x + 0.5 + (s.x - t.x - 0.5) * 0.4, t.y + 0.5, t.z + 0.5 + (s.z - t.z - 0.5) * 0.4, 4); }
      if (a.t >= JOB.chop.sec) { cnt.chop++; c.fellTree(t, Math.atan2(t.x + 0.5 - s.x, t.z + 0.5 - s.z), s); react(s, 'clap', 1.6, {say: SAY.felled, fm: 'hap'}); return true; }
      return false;
    },
    mo: () => 'chop', beat: [0.8],
  };
  // 草むら・雑草をかる（花はかけない）
  const isWeed = k => k === 'tuft' || k === 'weedc' || k === 'weed0g' || k === 'weed0k';
  ACT.mow = {
    go(s, a) {
      const p = pathFind(s, (x, z, y) => {
        for (const [dx, dz] of D8) { const X = x + dx, Z = z + dz, d = c.decorAt(X, Z); if (d && isWeed(d.k) && !busy.has('m' + X + ',' + Z) && nearHome(X, Z, AREA)) { a.cell = {x: X, z: Z}; return true; } }
        return false;
      }, 1500);
      if (p) a.lock = 'm' + a.cell.x + ',' + a.cell.z;
      return p;
    },
    do(s, a, dt, beat) {
      faceTo(s, a.cell.x + 0.5, a.cell.z + 0.5);
      if (beat) sfx(s, 'tgrass', 0.4, 0.9);
      if (a.t >= JOB.mow.sec) {
        const d = c.decorAt(a.cell.x, a.cell.z);
        if (d && !c.mowed(a.cell.x, a.cell.z)) { cnt.mow++; const y = c.topY(a.cell.x, a.cell.z) + 1; c.fx.leaves(a.cell.x + 0.5, y + 0.15, a.cell.z + 0.5, 0.3, 6, true); c.mow(a.cell.x, a.cell.z); if (WEEDMAT[d.k]) carry(s, [[c.MAT[WEEDMAT[d.k]], 1]]); }
        return true;
      }
      return false;
    },
    mo: () => 'weed', beat: [0.6],
  };
  // 石をほる：上に何もない石のブロック。となりのマスから、つるはしで
  ACT.mine = {
    go(s, a) {
      const p = pathFind(s, (x, z, y) => {
        for (const [dx, dz] of D8.slice(0, 4)) {
          const X = x + dx, Z = z + dz;
          for (const Y of [y - 1, y]) if (get(X, Y, Z) === ID.STONE && !solid(get(X, Y + 1, Z)) && !wet(X, Y + 1, Z) && !busy.has('s' + X + ',' + Y + ',' + Z) && nearHome(X, Z, AREA) && !c.near(X, Y, Z)) { a.cell = {x: X, y: Y, z: Z}; return true; }
        }
        return false;
      }, 2500);
      if (p) a.lock = 's' + a.cell.x + ',' + a.cell.y + ',' + a.cell.z;
      return p;
    },
    do(s, a, dt, beat) {
      const {x, y, z} = a.cell;
      if (get(x, y, z) !== ID.STONE) return true;
      faceTo(s, x + 0.5, z + 0.5);
      if (a.t === 0 && Math.random() < 0.4) say(s, SAY.mine);
      if (beat) { sfx(s, 'blkStone', 0.55); c.fx.hitBlock(ID.STONE, x, y, z, [Math.sign(Math.round(s.x - x - 0.5)), 1, Math.sign(Math.round(s.z - z - 0.5))]); }
      if (a.t >= JOB.mine.sec) {
        cnt.mine++;
        const w = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(d => wet(x + d[0], y + d[1], z + d[2]));
        c.setBlock(x, y, z, w ? ID.WATER : 0); sfx(s, 'blkStone', 0.8, 0.85);
        c.fx.breakBlock(ID.STONE, x, y, z); carry(s, [[ID.STONE, 1]]);
        return true;
      }
      return false;
    },
    mo: () => 'mine', beat: [0.59],
  };
  // 花に水：じょうろで。島はかわらない
  ACT.water = {
    go(s, a) {
      return pathFind(s, (x, z, y) => {
        for (const [dx, dz] of D8.slice(0, 4)) { const X = x + dx, Z = z + dz, d = c.decorAt(X, Z); if (d && d.flower && nearHome(X, Z, AREA) && Math.random() < 0.5) { a.cell = {x: X, z: Z}; return true; } }
        return false;
      }, 1500);
    },
    do(s, a) {
      faceTo(s, a.cell.x + 0.5, a.cell.z + 0.5);
      if (a.t === 0 && Math.random() < 0.3) say(s, SAY.water);
      if (s.tip && Math.random() < 0.25) c.fx.splash(s.tip.x, s.tip.y - 0.1, s.tip.z, 0.12);
      return a.t >= JOB.water.sec;
    },
    mo: () => 'water', an: true,
  };
  // 属性ごとのしぐさ（ゲームのひとりのときのしぐさ）：土 小石をならべる・木 花のにおい・水 水べをのぞく・火 手をかざす・風 くるくる
  ACT.quirk = {
    go(s, a) {
      if (s.el === 'fire') { const F = c.furn.list.filter(o => o.id === 'campfire' && nearHome(o.x, o.z, AREA)).sort((p, q) => dist(p, s) - dist(q, s)); for (const o of F.slice(0, 2)) { const p = pathTo(s, o.x, o.z, true); if (p) { a.look = {x: o.x, z: o.z}; a.mo = 'qwarm'; return p; } } }   // 火の子は、たき火に手をかざす
      if (s.el === 'wood') { const p = pathFind(s, (x, z) => D8.slice(0, 4).some(([dx, dz]) => { const d = c.decorAt(x + dx, z + dz); if (d && d.flower) { a.look = {x: x + dx, z: z + dz}; return true; } return false; }), 1200); if (p) { a.mo = 'qsniff'; return p; } a.mo = 'qlookup'; return []; }
      if (s.el === 'water') { const p = pathFind(s, (x, z, y) => D8.slice(0, 4).some(([dx, dz]) => { if (wet(x + dx, y - 1, z + dz) || wet(x + dx, y, z + dz)) { a.look = {x: x + dx, z: z + dz}; return true; } return false; }), 2500); if (p) { a.mo = 'qpeek'; return p; } a.mo = 'qbox'; return []; }
      a.mo = {earth: 'qstone', fire: 'qwarm', wind: 'qspin'}[s.el]; return [];
    },
    do(s, a) { if (a.look) faceTo(s, a.look.x + 0.5, a.look.z + 0.5); if (a.t > 3 && !a.said && s.el === 'wind') { a.said = 1; say(s, '♪'); } return a.t >= QUIRKSEC; },
    mo: (s, a) => a.mo, fm: () => 'hap', end(s, a) { if (a.t >= QUIRKSEC) s.fun = Math.min(100, s.fun + GAIN.quirk); },
  };
  // おにごっこ：おに（it）がにげる子を追いかけて、タッチしたら、おにがかわる
  ACT.chase = {
    do(s, a, dt) {
      const o = a.mate;
      if (!o.act || o.act.k !== 'chase' || o.act.mate !== s) return true;
      if (a.it) {
        a.tgt = {x: o.x, z: o.z};
        if (dist(s, o) < 0.75 && a.t - (a.tag || 0) > 2) { a.it = false; o.act.it = true; a.tag = o.act.tag = a.t; react(o, 'shoulderDrop', 0.8); say(s, SAY.tag); sfx(s, 'joyc', 0.3, 1.2); }
      } else if (!a.tgt || dist(s, a.tgt) < 0.6 || (a.re = (a.re || 0) - dt) < 0) {
        const h = c.home(), an = Math.atan2(s.z - o.z, s.x - o.x) + (Math.random() - 0.5) * 1.6;
        a.tgt = {x: s.x + Math.cos(an) * 4, z: s.z + Math.sin(an) * 4}; a.re = 1.5;
        if (Math.hypot(a.tgt.x - h.x, a.tgt.z - h.z) > AREA * 0.6) a.tgt = {x: h.x + (Math.random() - 0.5) * 6, z: h.z + (Math.random() - 0.5) * 6};
      }
      return a.t >= CHASESEC;
    },
    run: true, mo: (s) => s.walk ? 'chase' : 'stand', fm: () => 'hap', end(s, a) { s.fun = Math.min(100, s.fun + GAIN.chase); },
  };
  // ダンス：さそった子のまわりで、いっしょにおどる・手をたたく
  ACT.dance = {
    go(s, a) { if (!a.lead) return []; const L = a.lead, an = Math.random() * 6.28; return pathTo(s, Math.floor(L.x + Math.cos(an) * 1.6), Math.floor(L.z + Math.sin(an) * 1.6)) || []; },
    do(s, a) { if (a.lead) faceTo(s, a.lead.x, a.lead.z); if (a.t > 2 && !a.said && Math.random() < 0.02) { a.said = 1; say(s, '♪'); } return a.t >= DANCESEC; },
    mo: (s, a) => a.lead && a.t % 4 < 2 ? 'clap' : 'dance', fm: () => 'hap', end(s, a) { if (a.t >= DANCESEC) s.fun = Math.min(100, s.fun + GAIN.dance); },
  };
  // おしゃべり：2人で、まん中に歩いていって、むかいあって、かわりばんこに話す
  ACT.talk = {
    go(s, a) { return pathTo(s, Math.floor(a.at.x + (a.lead ? -0.7 : 0.7)), Math.floor(a.at.z)) || pathTo(s, Math.floor(a.at.x), Math.floor(a.at.z), true) || []; },
    do(s, a) {
      const o = a.mate;
      if (!o.act || o.act.k !== 'talk' || o.act.mate !== s) return true;
      if (o.act.stage !== 'do') { a.t = 0; return false; }   // あいてが来るまで、まつ
      faceTo(s, o.x, o.z);
      const turn = Math.floor(a.t / TALKTURN), mine = (turn % 2 === 0) === !!a.lead;
      if (mine && a.turn !== turn) { a.turn = turn; if (c.murmur) c.murmur(s); a.mo = pick(['talk', 'talkjoy', 'talkthink', 'talktilt', 'talkproud']); if (Math.random() < 0.55) say(s, SAY.talk); }
      if (!mine) a.mo = turn % 3 === 1 ? 'lnod' : 'chatwait';
      return a.t >= TALKSEC;
    },
    mo: (s, a) => a.mo || 'chatwait', fm: (s, a) => a.mo === 'talkjoy' ? 'hap' : null, end(s, a) { if (a.t >= TALKSEC) { s.fun = Math.min(100, s.fun + GAIN.talk); if (a.lead && c.onTalk) c.onTalk(); } },
  };
  // 雨：水のせいれいは、ばんざいしてよろこぶ。木と風のせいれいは、頭に葉っぱ
  ACT.rainjoy = {do: (s, a) => a.t >= RAINJOYSEC || c.rainK() < 0.5, mo: () => 'banzai', fm: () => 'hap', end(s, a) { s.fun = Math.min(100, s.fun + GAIN.rainjoy); }};
  ACT.leafhat = {do: (s, a) => a.t >= RAINJOYSEC || c.rainK() < 0.5, mo: () => 'qrain'};
  // 雨やどり：いちばん近い木の下で、空を見上げる
  ACT.shelter = {
    go(s, a) {
      const L = c.treeList.filter(t => c.TREEKIND[t.kind].cells > 1 && t.kind !== 'dead' && !c.cut.has(t.id) && nearHome(t.x, t.z, AREA)).sort((p, q) => dist(p, s) - dist(q, s));
      for (const t of L.slice(0, 2)) { const p = pathTo(s, t.x, t.z, true); if (p) { a.tree = t; return p; } }
      return null;
    },
    do: (s, a) => a.t >= SHELTERSEC || c.rainK() < 0.5, mo: (s, a) => a.t % 8 < 4 ? 'lookUp' : 'stand',
  };

  // とった物を持つ（あとで、しまいに行く）
  function carry(s, L) { s.carry = s.carry || {}; for (const [id, n] of L) s.carry[id] = (s.carry[id] || 0) + n; }
  // しまう：持っている物を、いちばん近い箱（なければ材料置き場）へ
  ACT.store = {
    go(s, a) {
      const first = +Object.keys(s.carry)[0], o = c.furn.storeNear(s, first);
      if (!o) return [];
      a.box = o; const p = pathTo(s, o.x, o.z, true); return p || [];
    },
    do(s, a) {
      if (a.box) faceTo(s, a.box.x + 0.5, a.box.z + 0.5);
      if (a.t === 0 && Math.random() < 0.3) say(s, SAY.store);
      if (a.t < STORESEC) return false;
      for (const id in s.carry) c.furn.stPut(id, s.carry[id], s);
      s.carry = null; sfx(s, 'twood', 0.35, 1.2);
      return true;
    },
    mo: () => 'carry',
  };
  // 作業台・はたおり機で、たのまれた物を作る：台の正面に立って、時計の分ぶん
  ACT.craft = {
    go(s, a) {
      const od = c.furn.orderFor(s); if (!od) return null;
      const o = od.at, [dx, dz] = FRONT[o.r], tx = o.x + dx, tz = o.z + dz;
      const p = pathTo(s, tx, tz) || pathTo(s, o.x, o.z, true); if (!p) return null;
      od.who = s; s.order = od; a.od = od; return p;
    },
    do(s, a, dt, beat) {
      const od = a.od, o = od.at;
      if (!c.furn.orders.includes(od) || !c.furn.list.includes(o)) return true;
      faceTo(s, o.x + 0.5, o.z + 0.5);
      if (a.t === 0 && Math.random() < 0.4) say(s, SAY.craft);
      if (beat) sfx(s, od.k === 'nuno' ? 'loomk' : 'knockw', 0.35);
      od.done = (od.done || 0) + c.dh() * 60;
      if (od.done < c.furn.needMin(od)) return isNight() || s.hun < HUNGRY || s.ene < TIRED;   // 夜・おなか・つかれで手をとめる（つづきは、あとで）
      c.orderDone(od, s);
      react(s, 'clap', 1.6, {say: SAY.made, fm: 'hap'});
      return true;
    },
    end(s, a) { if (a.od && c.furn.orders.includes(a.od)) a.od.who = null; s.order = null; },
    mo: () => 'craft', beat: [0.5],
  };

  // ---- なにをするか ----
  const isNight = () => { const h = c.hour(); return h >= T.sleep || h < T.wake; };
  function pickW(w) { let n = 0; for (const k in w) n += w[k]; let r = Math.random() * n; for (const k in w) if ((r -= w[k]) < 0) return k; return null; }
  // ひまな子（ねていない・いっしょにすることがない）
  const idle = s => !s.react && (!s.act || s.act.k === 'wander');
  function partner(s, r = 10) { return sps.filter(o => o !== s && idle(o) && dist(o, s) < r && o.ene >= TIRED && o.hun >= HUNGRY).sort((p, q) => dist(p, s) - dist(q, s))[0]; }
  function think(s) {
    const h = c.hour(), day = c.day(), rain = c.rainK() > 0.5;
    if (c.night.active()) {
      const e = c.night.nearest(s, 18);
      if (e && s.el === 'fire' && start(s, 'fight', {e})) return;
      if (e && start(s, 'guard')) return;
      const near = c.night.nearest(s, 10);
      if (near && start(s, 'flee')) return;
    }
    if (isNight()) { if (h >= T.home || h < T.wake) { start(s, 'sleep') || start(s, 'nap'); return; } }
    if (h >= T.wake && h < T.wakeEnd && s.wokeD !== day) { s.wokeD = day; start(s, 'wake'); return; }
    if (s.hun < HUNGRY) { if (start(s, 'eat') || start(s, 'forage')) return; }
    if (s.ene < TIRED) { start(s, 'nap'); return; }
    if (s.carry && start(s, 'store')) return;
    if (rain && s.rainD !== day) {
      s.rainD = day;
      if (s.el === 'water' && start(s, 'rainjoy')) return;
      if ((s.el === 'wood' || s.el === 'wind') && start(s, 'leafhat')) return;
    }
    if (h >= T.sunset && h < T.sunsetEnd && !rain && s.sunsetD !== day) { s.sunsetD = day; if (Math.random() < SUNSETP && start(s, 'sunset')) return; }
    if (h >= T.home) { start(s, 'wander', {r: SLEEPR + 3}); return; }
    if (rain && s.el !== 'water' && Math.random() < 0.5 && start(s, 'shelter')) return;
    if (!rain && (s.fun < FUNLOW[s.el] || Math.random() < PLAYP) && play(s)) return;
    if (Math.random() < CRAFTP && c.furn.orderFor(s) && start(s, 'craft')) return;
    if (!rain && Math.random() < SITP && start(s, 'sit')) return;
    const r = Math.random();
    if (r < WORKP && work(s)) return;
    if (r < WORKP + TALKP && talk(s)) return;
    start(s, 'wander');
  }
  function play(s) {
    const o = partner(s), r = Math.random();
    if (o && r < 0.35) { if (start(s, 'chase', {mate: o, it: true})) { if (start(o, 'chase', {mate: s, it: false})) { say(s, 'まてー'); return true; } stop(s); } }
    if (o && r < 0.6 && start(s, 'dance')) {
      for (const q of sps.filter(q => q !== s && idle(q) && dist(q, s) < 10).slice(0, 2)) start(q, 'dance', {lead: s});
      return true;
    }
    return start(s, 'quirk');
  }
  function talk(s) {
    const o = partner(s, 12);
    if (!o) return false;
    const at = {x: (s.x + o.x) / 2, z: (s.z + o.z) / 2};
    if (!start(s, 'talk', {mate: o, at, lead: true})) return false;
    if (!start(o, 'talk', {mate: s, at, lead: false})) { stop(s); return false; }
    return true;
  }
  function work(s) {
    if (cnt.d !== c.day()) { cnt.d = c.day(); cnt.chop = cnt.mow = cnt.mine = 0; }
    const w = {...JOBW[s.el]};
    if (c.rainK() > 0.5) delete w.water;   // 雨の日は、花に水をやらない
    for (const k in w) if (cnt[k] != null && cnt[k] + sps.filter(q => q.act && q.act.k === k).length >= JOB[k].day) delete w[k];
    for (let n = 0; n < 3; n++) { const k = pickW(w); if (!k) return false; if (start(s, k)) return true; delete w[k]; }
    return false;
  }

  // ---- 1コマ ----
  function step(dt) {
    const dh = c.dh(), night = isNight();
    const frozen = c.frozen && c.frozen();   // お話のあいだ：話すせいれいだけ うごく
    for (const s of sps) {
      if (frozen && !s.hold) continue;
      // 気持ちの数
      const sl = s.act && ACT[s.act.k].sleep && s.act.stage === 'do';
      s.hun = Math.max(0, s.hun - (sl ? NEED.hunDownSleep : NEED.hunDown) * dh);
      s.ene = Math.max(0, Math.min(100, s.ene + (sl ? NEED.eneUp : -NEED.eneDown) * dh));
      if (!sl) s.fun = Math.max(0, s.fun - NEED.funDown * dh);
      for (const k in s.cd) s.cd[k] -= dt;
      if (s.bub && (s.bub.t -= dt) <= 0) s.bub = null;
      // その場の反応
      if (s.react) { s.react.t += dt; if (s.react.t >= s.react.dur) s.react = null; }
      let vx = 0, vz = 0;
      const a = s.act;
      // お話のとき：自分（守り神）のほうを向いて、話す動き・聞く動きをする
      if (s.hold) { s.yaw = Math.atan2(c.pl.x - s.x, c.pl.z - s.z); if (!s.react || s.react.hold) s.react = {mo: s.hold.mo, t: 0, dur: 999, fm: s.hold.fm, ph: s.react ? s.react.ph : 0, hold: 1}; }
      if (!s.react) {
        if (!a) { if (s.cd.think <= 0) { s.cd.think = 0.3 + Math.random() * 0.6; think(s); } }
        else if (a.stage === 'go') {
          // 道にそって歩く（おにごっこは、ねらう所へまっすぐ）
          const A = ACT[a.k];
          if (A.run) a.stage = 'do';
          else if (!s.path || !s.path.length) { a.stage = 'do'; }
          else {
            const p = s.path[0], tx = p.x + 0.5, tz = p.z + 0.5, d = Math.hypot(tx - s.x, tz - s.z);
            if (d < 0.3) s.path.shift();
            else { const k = SP_WALK * (A.spd || 1); vx = (tx - s.x) / d * k; vz = (tz - s.z) / d * k; s.yaw = Math.atan2(vx, vz); }
          }
          if ((s.stuck += dt) > 12) { stop(s); s.cd.think = 1; }   // 道がふさがった
        }
        if (s.act && s.act.stage === 'do') {
          s.stuck = 0;
          const A = ACT[s.act.k], aa = s.act;
          if (A.run && aa.tgt) { const d = Math.hypot(aa.tgt.x - s.x, aa.tgt.z - s.z); if (d > 0.3) { vx = (aa.tgt.x - s.x) / d * SP_RUN; vz = (aa.tgt.z - s.z) / d * SP_RUN; s.yaw = Math.atan2(vx, vz); } }
          // 動きの拍（おのをふりおろす所 など）
          let beat = false;
          if (A.beat) { const r = (POSE.mo[A.mo(s, aa)] || POSE.mo.stand)[2], p0 = (aa.t * r) % 1, p1 = ((aa.t + dt) * r) % 1; beat = A.beat.some(b => p0 < p1 ? p0 < b && b <= p1 : b > p0 || b <= p1); }
          const done = A.do(s, aa, dt, beat);
          aa.t += dt;
          if (done && s.act === aa) { stop(s); s.cd.think = 0.2 + Math.random() * 0.5; }
        }
        // 夜になったら、ねる（ねる・ひるね・起きる のほかは、やめる）
        if (night && s.act && !['sleep', 'nap', 'wake', 'flee', 'fight', 'guard'].includes(s.act.k) && c.hour() >= T.sleep) stop(s);
      }
      // すれちがいに手をふる（昼・どちらも歩いている・ひまなとき）
      if (!night && !s.react && s.walk && s.cd.wave <= 0 && (!s.act || s.act.k === 'wander')) {
        const o = sps.find(o => o !== s && !o.react && o.cd.wave <= 0 && (!o.act || o.act.k === 'wander') && dist(o, s) < WAVEDIST);
        if (o) { s.cd.wave = o.cd.wave = WAVECD; react(s, 'wave', 1.6, {face: o, say: SAY.wave}); react(o, 'wave', 1.6, {face: s}); vx = vz = 0; }
      }
      // 自分が近くに来たら、手をふる
      const dp = Math.hypot(c.pl.x - s.x, c.pl.z - s.z);
      if (dp > PLGREET.far) s.plFar = true;
      else if (dp < PLGREET.near && s.plFar && !night && s.cd.pl <= 0 && idle(s)) { s.plFar = false; s.cd.pl = PLGREET.cd; react(s, 'wave', 1.8, {face: c.pl, say: SAY.hi, fm: 'hap'}); }
      move(s, s.react ? 0 : vx, s.react ? 0 : vz, dt);
      pose(s, dt);
    }
  }
  // 体を動かす：1ブロックの段はとんでのぼる・重さ・水にういたら岸へ
  function move(s, vx, vz, dt) {
    if (s.perch) { s.x = s.perch.x; s.y = s.perch.y; s.z = s.perch.z; s.vy = 0; s.ground = true; s.walk = false; s.lastD = 0; return; }   // 家具の上
    const {hitsAt} = c, spH = c.spH();
    if ((vx || vz) && s.ground) {
      const sp = Math.hypot(vx, vz), ax = Math.floor(s.x + vx / sp * (SP_R + 0.2)), fz = Math.floor(s.z + vz / sp * (SP_R + 0.2)), fy = Math.floor(s.y + 0.01);
      if ((ax !== Math.floor(s.x) || fz !== Math.floor(s.z)) && solid(get(ax, fy, fz)) && !hitsAt(ax + 0.5, fy + 1, fz + 0.5, SP_R, spH) && !hitsAt(s.x, fy + 1, s.z, SP_R, spH)) s.vy = SP_STEPV;
    }
    const inWater = wet(Math.floor(s.x), Math.floor(s.y + 0.3), Math.floor(s.z));
    if (inWater) { s.vy = Math.min(s.vy + 30 * dt, 2); if (s.act && s.act.k !== 'wander') stop(s); if (!s.act) start(s, 'wander', {r: 6}); }
    else s.vy = Math.max(s.vy - c.GRAV * dt, -40);
    const ox = s.x, oz = s.z;
    let nx = s.x + vx * dt; if (hitsAt(nx, s.y, s.z, SP_R, spH)) nx = s.x; s.x = nx;
    let nz = s.z + vz * dt; if (hitsAt(s.x, s.y, nz, SP_R, spH)) nz = s.z; s.z = nz;
    let ny = s.y + s.vy * dt;
    s.ground = false;
    if (hitsAt(s.x, ny, s.z, SP_R, spH)) {
      if (s.vy < 0) { ny = c.landY(s.x, ny, s.z); s.ground = true; if (hitsAt(s.x, ny, s.z, SP_R, spH)) ny = s.y; } else ny = s.y;
      s.vy = 0;
    }
    s.y = ny;
    for (let k = 0; k < 4 && hitsAt(s.x, s.y, s.z, SP_R, spH); k++) s.y = Math.floor(s.y) + 1;   // 体の中にブロックが来たら、上へ
    if (s.y < -10) { const h = c.home(); s.x = h.x; s.z = h.z; s.y = c.topY(Math.floor(h.x), Math.floor(h.z)) + 1; s.vy = 0; stop(s); }
    s.lastD = Math.hypot(s.x - ox, s.z - oz);
    s.walk = s.lastD > SP_WALK * dt * 0.3;
  }
  // 動きの名前・動きの中の場所・顔
  function pose(s, dt) {
    let mo = 'stand', fm = null, rate = null;
    const R = s.react, a = s.act, A = a && ACT[a.k];
    if (R) { mo = R.mo; fm = R.fm; R.ph += dt; }
    else if (s.walk) mo = A && A.run ? A.mo(s, a) : 'walk';
    else if (a && a.stage === 'do') { mo = A.mo(s, a); fm = A.fm && A.fm(s, a); }
    if (mo !== s.mo) { s.mo = mo; s.ph = 0; }
    const m = POSE.mo[mo] || POSE.mo.stand;
    if (mo === 'walk' || mo === 'chase') s.ph += s.lastD * SP_WALKCYC;
    else if (m[2] === 'ph') s.ph = R ? Math.min(0.999, R.ph / R.dur) : Math.min(0.999, (a ? a.t : 0) / 2);
    else { rate = m[2]; s.ph += dt * rate; }
    // 顔：ねている → とじた目（ほかの顔より先）・おなかがすいた・つかれた・にっこり
    const sl = A && A.sleep && a.stage === 'do' && !R;
    s.fm = sl ? 'shut' : fm || (s.hun < HUNGRY ? 'hungry' : s.ene < TIREDFACE ? 'tired' : s.fun >= HAPPY ? 'hap' : 'n');
    s.an = !!(A && A.an && a.stage === 'do' && !R);
  }

  // ---- タップ：こちらを向いて、いまの気持ちの動きと、ひとこと ----
  function tap(s) {
    const a = s.act, A = a && ACT[a.k], face = c.pl;
    if (A && A.sleep && a.stage === 'do') { say(s, SAY.sleep); return; }
    if (s.cd.pet <= 0) { s.cd.pet = PETCD; s.fun = Math.min(100, s.fun + GAIN.petted); }
    const job = a && a.stage === 'do' && SAY[a.k] && ['chop', 'mow', 'mine', 'water', 'eat'].includes(a.k);
    if (job) { react(s, 'wave', 1.4, {face, say: SAY[a.k]}); return; }
    if (s.hun < HUNGRY) react(s, 'talksad', 2, {face, say: SAY.hungry, fm: 'hungry'});
    else if (s.ene < TIREDFACE) react(s, 'yawn', 2, {face, say: SAY.sleepy, fm: 'tired'});
    else if (c.rainK() > 0.5) react(s, 'lookUp', 2, {face, say: SAY.rain});
    else if (s.fun >= HAPPY) { react(s, 'banzai', 1.6, {face, say: SAY.happy, fm: 'hap', hop: true}); sfx(s, 'joyc', 0.35); c.fx.sparkle(s.x, s.y + c.spH(), s.z, 8); }
    else react(s, 'wave', 1.6, {face, say: SAY.hi, fm: 'hap'});
  }

  // ---- 描く ----
  const bubEl = [];
  function draw() {
    c.spirits.set(sps.map(s => {
      let gy = Math.floor(s.y + 0.01);
      while (gy > 0 && !stand(get(Math.floor(s.x), gy - 1, Math.floor(s.z)))) gy--;
      const o = {el: s.el, x: s.x, y: s.y, z: s.z, gy, yaw: s.yaw, mo: s.mo, ph: s.ph, fm: s.fm, cheek: s.fm === 'hap', an: s.an};
      s.tipO = o;
      return o;
    }));
    for (const s of sps) s.tip = s.tipO && s.tipO.tip;
    // ふきだし：頭の上の場所を、画面の点に
    const cam = c.camera, w = innerWidth, h = innerHeight;
    sps.forEach((s, i) => {
      let e = bubEl[i];
      if (!e) { e = bubEl[i] = document.createElement('div'); e.className = 'bub pn'; c.bubbles.appendChild(e); }
      const d = Math.hypot(s.x - c.pl.x, s.y - c.pl.y, s.z - c.pl.z);
      if (!s.bub || d > 18) { if (e.style.display !== 'none') e.style.display = 'none'; return; }
      V.set(s.x, s.y + c.spH() + 0.35, s.z).project(cam);
      if (V.z > 1 || Math.abs(V.x) > 1.1 || Math.abs(V.y) > 1.1) { e.style.display = 'none'; return; }
      if (e.textContent !== s.bub.txt) e.textContent = s.bub.txt;
      e.style.display = 'block';
      e.style.transform = `translate(${((V.x + 1) / 2 * w).toFixed(1)}px,${((1 - V.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%) scale(${Math.max(0.7, Math.min(1, 6 / d)).toFixed(2)})`;
      e.style.opacity = Math.min(1, s.bub.t / 0.3).toFixed(2);
    });
  }
  const V = new c.camera.position.constructor();

  // お話の係：hold（話す・聞く動き）をつける・はずす。come：呼ぶ
  function hold(s, mo, fm) { s.hold = {mo, fm}; if (s.act) stop(s); }
  function release(s) { s.hold = null; if (s.react && s.react.hold) s.react = null; s.cd.think = 0.3; }
  function come(s) {
    if (s.hold || (s.cd.faint || 0) > 0 || Math.hypot(s.x - c.pl.x, s.z - c.pl.z) < 3.7) return true;
    return start(s, 'come');
  }
  return {hold, release, come, sps, init, summon, step, draw, tap, cnt, ACT, start, stop, think, findPath, standAt, SP_R, carry, react, say, isNight, SAY, faceTo};
}
