/* 鑲嵌的幾何：起始形狀、邊的配對規則、整面鋪排 */
(function (root) {
  'use strict';
  const I = [1, 0, 0, 1, 0, 0];
  // 矩陣順序與 canvas 相同；mul(A,B) 表示先做 B 再做 A
  const mul = (A, B) => [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  const app = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
  const inv = (M) => { // 只處理平移與旋轉
    const [a, b, c, d, e, f] = M;
    return [a, c, b, d, -(a * e + b * f), -(c * e + d * f)];
  };
  const shift = (v) => [1, 0, 0, 1, v[0], v[1]];
  const rot = (c, deg) => { // 正的角度在畫面上是順時針
    const r = deg * Math.PI / 180, k = Math.cos(r), s = Math.sin(r);
    return [k, s, -s, k, c[0] - k * c[0] + s * c[1], c[1] - s * c[0] - k * c[1]];
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = (v) => Math.hypot(v[0], v[1]);

  const center = (v) => {
    const c = v.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]).map((x) => x / v.length);
    return v.map((p) => sub(p, c));
  };
  const hex = () => center([0, 1, 2, 3, 4, 5].map((i) => {
    const a = (-120 + 60 * i) * Math.PI / 180; return [Math.cos(a) * .62, Math.sin(a) * .62];
  }));
  const H3 = Math.sqrt(3) / 2;
  const SHAPES = {
    square: { name: '正方形', v: center([[0, 0], [1, 0], [1, 1], [0, 1]]) },
    rect: { name: '長方形', v: center([[0, 0], [1.3, 0], [1.3, .8], [0, .8]]) },
    slant: { name: '平行四邊形', v: center([[.32, 0], [1.32, 0], [1, .9], [0, .9]]) },
    hex: { name: '六邊形', v: hex() },
    tri: { name: '三角形', v: center([[.65, 0], [1.3, 1.3 * H3], [0, 1.3 * H3]]) },
  };
  const RULES = {
    move: { name: '平移', deg: 0, shapes: ['square', 'rect', 'slant', 'hex'] },
    quarter: { name: '旋轉 90°', deg: 90, shapes: ['square'] },
    half: { name: '旋轉 180°', deg: 180, shapes: ['square', 'slant', 'tri'] },
    third: { name: '旋轉 120°', deg: 120, shapes: ['hex'] },
    sixth: { name: '旋轉 60°', deg: 60, shapes: ['tri'] },
  };

  // 一組規則＋形狀：自由邊 free、外框各邊 edges、同一格裡的紙片 coset、整面平移 lat、旋轉中心 pivots
  const cache = {};
  function make(rule, shape) {
    const id = rule + '/' + shape;
    if (cache[id]) return cache[id];
    const P = SHAPES[shape].v, n = P.length, g = { rule, shape, P, id };
    if (rule === 'move') {
      const m = n / 2, S = [];
      g.free = []; g.edges = [];
      for (let k = 0; k < m; k++) { g.free.push([P[k], P[k + 1]]); g.edges.push({ f: k, M: I, rev: false }); }
      for (let k = 0; k < m; k++) { S[k] = sub(P[(k + m + 1) % n], P[k]); g.edges.push({ f: k, M: shift(S[k]), rev: true }); }
      g.coset = [I]; g.lat = [S[0], S[1]]; g.pivots = [];
    } else if (rule === 'half') {
      g.free = P.map((p, k) => [p, P[(k + 1) % n]]);
      g.self = true;
      g.edges = P.map((p, k) => ({ f: k, M: I, rev: false }));
      g.pivots = P.map((p, k) => mid(p, P[(k + 1) % n]));
      if (n === 4) { g.coset = [I, rot(g.pivots[1], 180)]; g.lat = [sub(P[2], P[0]), sub(P[3], P[1])]; }
      else { g.coset = [I, rot(g.pivots[0], 180)]; g.lat = [sub(P[1], P[0]), sub(P[2], P[0])]; }
    } else if (rule === 'quarter') {
      g.free = [[P[0], P[1]], [P[2], P[3]]];
      g.edges = [{ f: 0, M: I, rev: false }, { f: 1, M: rot(P[2], 90), rev: true }, { f: 1, M: I, rev: false }, { f: 0, M: rot(P[0], 90), rev: true }];
      g.coset = [0, 90, 180, 270].map((d) => rot(P[0], d));
      const a = sub(P[1], P[0]), b = sub(P[3], P[0]);
      g.lat = [[2 * a[0], 2 * a[1]], [2 * b[0], 2 * b[1]]]; g.pivots = [P[0], P[2]];
    } else if (rule === 'third') {
      g.free = [[P[0], P[1]], [P[2], P[3]], [P[4], P[5]]];
      g.edges = [];
      for (let k = 0; k < 3; k++) {
        g.edges[2 * k] = { f: k, M: I, rev: false };
        g.edges[(2 * k + 5) % 6] = { f: k, M: rot(P[2 * k], 120), rev: true };
      }
      g.coset = [0, 120, 240].map((d) => rot(P[0], d));
      const t = (c) => { const M = mul(rot(P[0], 120), rot(c, -120)); return [M[4], M[5]]; };
      g.lat = [t(P[2]), t(P[4])]; g.pivots = [P[0], P[2], P[4]];
    } else { // sixth
      const m = mid(P[1], P[2]);
      g.free = [[P[0], P[1]], [P[1], P[2]]];
      g.edges = [{ f: 0, M: I, rev: false }, { f: 1, M: I, rev: false, self: true }, { f: 0, M: rot(P[0], 60), rev: true }];
      g.coset = [0, 1, 2, 3, 4, 5].map((k) => rot(P[0], 60 * k));
      const a = [2 * (m[0] - P[0][0]), 2 * (m[1] - P[0][1])], R = rot([0, 0], 60);
      g.lat = [a, app(R, a)]; g.pivots = [P[0], m];
    }
    g.edges.forEach((e) => { if (g.self) e.self = true; });
    g.selfFree = g.free.map((_, f) => g.edges.some((e) => e.f === f && e.self));
    g.r = Math.max(...P.map(len));
    return (cache[id] = g);
  }

  // 邊上的點用 (t,h)：t 沿著邊、h 垂直往紙片裡面為正，單位都是邊長
  const toXY = (ed, q) => {
    const d = sub(ed[1], ed[0]); return [ed[0][0] + d[0] * q[0] - d[1] * q[1], ed[0][1] + d[1] * q[0] + d[0] * q[1]];
  };
  const toTH = (ed, p) => {
    const d = sub(ed[1], ed[0]), v = sub(p, ed[0]), L = d[0] * d[0] + d[1] * d[1];
    return [(v[0] * d[0] + v[1] * d[1]) / L, (v[1] * d[0] - v[0] * d[1]) / L];
  };
  function smooth(pts, n) { // 向心 Catmull-Rom，不容易打結
    if (pts.length < 3) return pts.slice();
    const out = [pts[0]], N = n || 9;
    const ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
    const q = [ext(pts[0], pts[1]), ...pts, ext(pts[pts.length - 1], pts[pts.length - 2])];
    const kn = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])));
    for (let i = 1; i < q.length - 2; i++) {
      const [a, b, c, d] = [q[i - 1], q[i], q[i + 1], q[i + 2]];
      const t1 = kn(a, b), t2 = t1 + kn(b, c), t3 = t2 + kn(c, d);
      const L = (p, s, r, u, t) => [0, 1].map((k) => (p[k] * (u - t) + s[k] * (t - r)) / (u - r));
      for (let j = 1; j <= N; j++) {
        const t = t1 + (t2 - t1) * j / N;
        const A1 = L(a, b, 0, t1, t), A2 = L(b, c, t1, t2, t), A3 = L(c, d, t2, t3, t);
        out.push(L(L(A1, A2, 0, t2, t), L(A2, A3, t1, t3, t), t1, t2, t));
      }
    }
    return out;
  }
  // 自由邊的折線（(t,h) 座標）
  function freeTH(g, st, f, onlyHalf) {
    const own = st.free[f] || [];
    let q;
    if (g.selfFree[f]) {
      const a = [[0, 0], ...own, [.5, 0]];
      const c = st.style === 'smooth' ? smooth(a) : a;
      if (onlyHalf) return [...c, [1, 0]];
      q = c.concat(c.slice(0, -1).reverse().map((p) => [1 - p[0], -p[1]]));
    } else { q = [[0, 0], ...own, [1, 0]]; if (st.style === 'smooth') q = smooth(q); }
    return q;
  }
  const edgePts = (g, st, k, onlyHalf) => {
    const e = g.edges[k], a = freeTH(g, st, e.f, onlyHalf).map((q) => app(e.M, toXY(g.free[e.f], q)));
    return e.rev ? a.reverse() : a;
  };
  // 整片外框。cutOnly：只有自由邊凹下去，還沒貼到對邊（教學步驟用）
  function outline(g, st, cutOnly) {
    const out = [];
    g.edges.forEach((e, k) => {
      let a;
      if (cutOnly && e.rev) a = [g.P[k], g.P[(k + 1) % g.P.length]];
      else a = edgePts(g, st, k, cutOnly && e.self);
      for (let i = 0; i < a.length - 1; i++) out.push(a[i]);
    });
    return out;
  }
  function crosses(poly) {
    const n = poly.length;
    const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const c = poly[j], d = poly[(j + 1) % n];
        if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) ||
            Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue;
        if (o(a, b, c) * o(a, b, d) <= 0 && o(c, d, a) * o(c, d, b) <= 0) return true;
      }
    }
    return false;
  }
  const inside = (poly, p) => {
    let r = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
    }
    return r;
  };
  // 蓋住矩形 [x0,y0,x1,y1] 的所有紙片
  function tiles(g, box, pad) {
    const [u, v] = g.lat, D = u[0] * v[1] - u[1] * v[0], p = pad == null ? g.r * 1.7 : pad;
    const out = [], X = [box[0] - p, box[2] + p], Y = [box[1] - p, box[3] + p];
    g.coset.forEach((C, k) => {
      let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9; const c = app(C, [0, 0]);
      X.forEach((x) => Y.forEach((y) => {
        const a = x - c[0], b = y - c[1], i = (a * v[1] - b * v[0]) / D, j = (u[0] * b - u[1] * a) / D;
        i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
      }));
      for (let i = Math.ceil(i0); i <= i1; i++) for (let j = Math.ceil(j0); j <= j1; j++) {
        const s = [i * u[0] + j * v[0], i * u[1] + j * v[1]], x = c[0] + s[0], y = c[1] + s[1];
        if (x < X[0] || x > X[1] || y < Y[0] || y > Y[1]) continue;
        out.push({ i, j, k, M: mul(shift(s), C), c: [x, y], key: i + ',' + j + ',' + k });
      }
    });
    return out;
  }
  // 自動配色的色號：相鄰的紙片不同色
  const mod = (a, n) => ((a % n) + n) % n;
  function tone(g, t, pattern, n) {
    const three = g.shape === 'hex';
    if (pattern === 'two') {
      if (g.rule === 'move') return three ? mod(t.i + 2 * t.j, 3) : mod(t.i + t.j, 2);
      return g.rule === 'third' ? t.k : t.k % 2;
    }
    if (pattern === 'row') return mod(Math.round((t.c[1] - g.coset[0][5]) / (g.rowH || (g.rowH = rowH(g)))), n);
    if (g.rule === 'move') return mod(t.i + 2 * t.j, n);
    return (g.mix || (g.mix = mixTable(g)))[[mod(t.i, 3), mod(t.j, 3), t.k].join()] % n;
  }
  // 旋轉類的五色配色表：每 3×3 格重複一次，相鄰不同色
  function mixTable(g) {
    const flat = outline(g, { style: 'sharp', free: g.free.map(() => []) });
    const ts = tiles(g, [-1, -1, 1, 1], g.r * 6), id = (t) => [mod(t.i, 3), mod(t.j, 3), t.k].join(), nb = {};
    ts.forEach((t) => {
      if (len(t.c) > g.r * 4) return;
      const set = nb[id(t)] || (nb[id(t)] = new Set());
      g.P.forEach((a, k) => {
        const b = g.P[(k + 1) % g.P.length], p = app(t.M, [(a[0] + b[0]) * .51, (a[1] + b[1]) * .51]);
        const q = ts.find((x) => inside(flat, app(inv(x.M), p))); if (q) set.add(id(q));
      });
    });
    const keys = Object.keys(nb); let seed = 7, best = null, low = 1e9;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 400 && low; n++) {
      const c = {}, used = [0, 0, 0, 0, 0]; let bad = 0;
      keys.map((k) => [rnd(), k]).sort((a, b) => a[0] - b[0]).forEach(([, k]) => {
        const no = new Set([...nb[k]].map((x) => c[x]));
        const ok = [0, 1, 2, 3, 4].filter((x) => !no.has(x)).sort((a, b) => used[a] - used[b]);
        if (!ok.length) bad++;
        c[k] = ok.length ? ok[0] : 0; used[c[k]]++;
      });
      if (bad < low) { low = bad; best = c; }
    }
    return best;
  }
  function rowH(g) {
    const ys = g.P.map((p) => p[1]); return (Math.max(...ys) - Math.min(...ys)) * (g.shape === 'hex' ? .75 : 1);
  }
  function simplify(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const a = pts[0], b = pts[pts.length - 1], d = sub(b, a), L = len(d) || 1e-9; let m = 0, at = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const v = sub(pts[i], a), h = L < 1e-6 ? len(v) : Math.abs(v[0] * d[1] - v[1] * d[0]) / L;
      if (h > m) { m = h; at = i; }
    }
    if (m <= eps) return [a, b];
    return simplify(pts.slice(0, at + 1), eps).slice(0, -1).concat(simplify(pts.slice(at), eps));
  }
  root.G = { I, mul, app, inv, shift, rot, sub, mid, len, SHAPES, RULES, make, toXY, toTH, smooth, freeTH, edgePts, outline, crosses, inside, tiles, tone, simplify, mod };
})(typeof window === 'undefined' ? globalThis : window);
