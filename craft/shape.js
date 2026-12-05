// はこにわクラフトの「形のブロック」：柵・柵のドア・ドア・窓・はしご・階段・坂・橋・花壇のふち。
// 1マスの中の小さな箱（と、坂のくさび）でできている。ふつうの箱のブロックとちがい、面はコードで作る（main.js の emitShape）。
// 向き r は家具と同じ（0 正面が南・1 東・2 北・3 西）。正面は +z。state の m：下2ビット＝向き・4＝ひらいている・8＝ドアの上のマス
// 数字は、見た目（ブロックの割合）と、ぶつかる高さ（柵は1.5。ジャンプで1.32までなので、とびこえられない）。

// 箱の6つの面（main.js の FACES と同じ角のならび。三角は 0,1,2 と 2,1,3）
const FACE = [
  {d: [-1, 0, 0], c: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]]},
  {d: [1, 0, 0], c: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]]},
  {d: [0, -1, 0], c: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]]},
  {d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]]},
  {d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]]},
  {d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]},
];
// (x,z) を、1マスの中でまわす（r 回、東むきへ）
const rotXZ = (r, x, z) => { for (let i = 0; i < r; i++) [x, z] = [z, 1 - x]; return [x, z]; };
const rotN = (r, x, z) => { for (let i = 0; i < r; i++) [x, z] = [z, -x]; return [x, z]; };
const rotBox = (r, b) => {
  const [ax, az] = rotXZ(r, b[0], b[2]), [bx, bz] = rotXZ(r, b[3], b[5]);
  return [Math.min(ax, bx), b[1], Math.min(az, bz), Math.max(ax, bx), b[4], Math.max(az, bz)];
};

// 箱の面：{p: 4つの角, n: 向き, t: 絵の名前, cull: となりが ふさがっていたら 見せない向き（マスのさかいの面だけ）, uv: 4つの角の絵の場所（なければ、世界の場所から）}
function boxQuads(b, t, uv) {
  const out = [];
  for (const f of FACE) {
    const p = f.c.map(c => [c[0] ? b[3] : b[0], c[1] ? b[4] : b[1], c[2] ? b[5] : b[2]]);
    const ax = f.d[0] ? 0 : f.d[1] ? 1 : 2, edge = f.d[ax] > 0 ? 1 : 0;
    const cull = p.every(q => q[ax] === edge) ? f.d : null;
    out.push({p, n: f.d.slice(), t, cull, uv: uv ? p.map(q => uv(q, f.d)) : null});
  }
  return out;
}
const turn = (r, qs) => qs.map(q => ({...q, p: q.p.map(([x, y, z]) => { const [a, c] = rotXZ(r, x, z); return [a, y, c]; }), n: ((n) => { const [a, c] = rotN(r, n[0], n[2]); return [a, n[1], c]; })(q.n), cull: q.cull && (() => { const [a, c] = rotN(r, q.cull[0], q.cull[2]); return [a, q.cull[1], c]; })()}));
const boxes = (list, t) => list.flatMap(b => boxQuads(b, t));

export const FENCEH = 1.5;                // 柵にぶつかる高さ（ブロック）
const ARMS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // 北・東・南・西（世界の向き。柵は、つながる向きに のびる）

// 見た目の面。o：{r, open, top, conn(dx,dz)＝つながるか}
export function shapeQuads(kind, o) {
  const r = o.r || 0;
  if (kind === 'fence' || kind === 'edge') {
    const low = kind === 'edge', H = low ? 0.3 : 1, w = low ? 0.2 : 0.12, bs = [];
    bs.push([0.5 - w, 0, 0.5 - w, 0.5 + w, H, 0.5 + w]);
    ARMS.forEach(([dx, dz]) => {
      if (!o.conn(dx, dz)) return;
      const rails = low ? [[0, 0.22]] : [[0.3, 0.44], [0.64, 0.78]], t = low ? 0.09 : 0.05, near = 0.5 + w * 0.5, far = 0.5 - w * 0.5;
      for (const [a, b] of rails) bs.push(dx ? [dx > 0 ? near : 0, a, 0.5 - t, dx > 0 ? 1 : far, b, 0.5 + t] : [0.5 - t, a, dz > 0 ? near : 0, 0.5 + t, b, dz > 0 ? 1 : far]);
    });
    return boxes(bs);
  }
  if (kind === 'gate') {
    const bs = [[0, 0, 0.35, 0.14, 1.05, 0.65], [0.86, 0, 0.35, 1, 1.05, 0.65]];
    if (!o.open) for (const [a, b] of [[0.28, 0.42], [0.62, 0.76]]) bs.push([0.14, a, 0.44, 0.86, b, 0.56]);
    else for (const [a, b] of [[0.28, 0.42], [0.62, 0.76]]) bs.push([0.02, a, 0.66, 0.12, b, 1], [0.88, a, 0.66, 0.98, b, 1]);
    if (!o.open) bs.push([0.14, 0.28, 0.44, 0.22, 0.76, 0.56], [0.78, 0.28, 0.44, 0.86, 0.76, 0.56]);
    return turn(r, boxes(bs));
  }
  if (kind === 'door') {
    // よこ：絵の左はんぶん（0〜1）が木のドア、右はんぶん（1〜2）が よぞらのドア。たて：下のマス 0〜1・上のマス 1〜2
    const b = o.open ? [0, 0, 0.02, 0.13, 1, 0.98] : [0, 0, 0.42, 1, 1, 0.58], v0 = o.top ? 1 : 0, off = o.alt ? 1 : 0;
    return turn(r, boxQuads(b, 'door', (p, n) => n[2] ? [(n[2] > 0 ? p[0] : 1 - p[0]) + off, p[1] + v0] : n[0] ? [(n[0] > 0 ? 1 - p[2] : p[2]) * 0.1 + off, p[1] + v0] : [p[0] * 0.1 + off, v0]));
  }
  if (kind === 'pane') {
    const f = [[0, 0, 0.4, 1, 0.14, 0.6], [0, 0.86, 0.4, 1, 1, 0.6], [0, 0.14, 0.4, 0.14, 0.86, 0.6], [0.86, 0.14, 0.4, 1, 0.86, 0.6]];
    return turn(r, [...boxes(f), ...boxQuads([0.14, 0.14, 0.47, 0.86, 0.86, 0.53], 'glass')]);
  }
  if (kind === 'ladder') {
    const bs = [[0.14, 0, 0, 0.24, 1, 0.1], [0.76, 0, 0, 0.86, 1, 0.1]];
    for (const y of [0.1, 0.4, 0.7]) bs.push([0.24, y, 0.02, 0.76, y + 0.09, 0.1]);
    return turn(r, boxes(bs));
  }
  if (kind === 'stairs') return turn(r, boxes([[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0, 1, 1, 0.5]]));
  if (kind === 'plank') return boxes([[0, 0.8, 0, 1, 1, 1]]);
  if (kind === 'slope') {
    // くさび：うしろ（北）が高く、正面（南）が低い
    const q = (p, n, cull) => ({p, n, t: undefined, cull, uv: null});
    const s = Math.SQRT1_2;
    return turn(r, [
      q([[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]], [0, -1, 0], [0, -1, 0]),
      q([[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]], [0, 0, -1], [0, 0, -1]),
      q([[0, 0, 1], [1, 0, 1], [0, 1, 0], [1, 1, 0]], [0, s, s], null),
      q([[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 0, 1]], [-1, 0, 0], [-1, 0, 0]),
      q([[1, 0, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]], [1, 0, 0], [1, 0, 0]),
    ]);
  }
  return [];
}

// ぶつかる箱（マスの中。[x0,y0,z0,x1,y1,z1]）
export function shapeBoxes(kind, o) {
  const r = o.r || 0;
  if (kind === 'fence' || kind === 'edge') {
    const H = kind === 'edge' ? 0.3 : FENCEH, w = kind === 'edge' ? 0.22 : 0.18, bs = [[0.5 - w, 0, 0.5 - w, 0.5 + w, H, 0.5 + w]];
    for (const [dx, dz] of ARMS) if (o.conn(dx, dz)) bs.push(dx ? [dx > 0 ? 0.5 : 0, 0, 0.5 - w, dx > 0 ? 1 : 0.5, H, 0.5 + w] : [0.5 - w, 0, dz > 0 ? 0.5 : 0, 0.5 + w, H, dz > 0 ? 1 : 0.5]);
    return bs;
  }
  if (kind === 'gate') return [[0, 0, 0.3, 0.14, FENCEH, 0.7], [0.86, 0, 0.3, 1, FENCEH, 0.7], ...(o.open ? [] : [[0.14, 0, 0.38, 0.86, FENCEH, 0.62]])].map(b => rotBox(r, b));
  if (kind === 'door') return [rotBox(r, o.open ? [0, 0, 0, 0.14, 1, 1] : [0, 0, 0.38, 1, 1, 0.62])];
  if (kind === 'pane') return [rotBox(r, [0, 0, 0.35, 1, 1, 0.65])];
  if (kind === 'stairs') return [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0, 1, 1, 0.5]].map(b => rotBox(r, b));
  if (kind === 'plank') return [[0, 0.8, 0, 1, 1, 1]];
  if (kind === 'slope') return [0, 1, 2, 3].map(k => rotBox(r, [0, 0, 1 - (k + 1) / 4, 1, (k + 1) / 4, 1 - k / 4]));
  return [];   // はしごは、ぶつからない（のぼる）
}
