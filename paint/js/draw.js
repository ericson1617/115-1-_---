/* 畫面：底板、紙片、色鉛筆質感、貼紙 */
(function (root) {
  'use strict';
  const G = root.G;
  const INK = '#24373A';
  const PALS = [
    { name: '糖果', c: ['#F4A6A0', '#8FC3E3', '#F8D57E', '#9ED3B5', '#C9B1E0'] },
    { name: '海洋', c: ['#6FB1C4', '#F4E3B5', '#3E7FA3', '#BFE0DD', '#EE9C7A'] },
    { name: '森林', c: ['#A3BE7C', '#F0EBD8', '#6C9170', '#E2CF86', '#CF9566'] },
    { name: '夕陽', c: ['#F49D5C', '#F9D27C', '#E46F5E', '#F7E6CF', '#B7678D'] },
    { name: '夜晚', c: ['#4F6FA8', '#9FB8DC', '#33497A', '#F5D77B', '#8A78B4'] },
    { name: '素描', c: ['#FFFFFF', '#DDE2E2', '#F7F3E8', '#BFC9CA', '#EAE4D6'] },
  ];
  const PENS = ['#E05A4B', '#F08E4A', '#F7CF5C', '#B5CE6A', '#5FA777', '#4FA8A8', '#7CB9E0', '#3F6DB3', '#8D74B8', '#F0A3B4', '#9A6B4B', '#F9D9BD', '#FFFFFF', '#2B3336'];
  const PEN_NAMES = ['紅', '橘', '黃', '黃綠', '綠', '藍綠', '天空藍', '藍', '紫', '粉紅', '咖啡', '膚色', '白', '黑'];

  // 斜斜的色鉛筆筆觸，四邊可以無縫相接
  let grainCv = null;
  function grain() {
    if (grainCv) return grainCv;
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'); let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const px = r() * N, py = r() * N, L = 26 + r() * 60, a = -.92 + r() * .16, w = .6 + r() * 1.7;
      x.strokeStyle = r() < .78 ? `rgba(255,255,255,${.08 + r() * .2})` : `rgba(40,60,70,${.02 + r() * .05})`;
      x.lineWidth = w;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
        x.beginPath(); x.moveTo(px + ox, py + oy);
        x.quadraticCurveTo(px + ox + Math.cos(a) * L / 2 + 1.5, py + oy + Math.sin(a) * L / 2, px + ox + Math.cos(a) * L, py + oy + Math.sin(a) * L); x.stroke();
      }
    }
    return (grainCv = c);
  }
  function pencil(ctx, w, h, k) {
    ctx.save(); const p = ctx.createPattern(grain(), 'repeat');
    ctx.scale(k || 1, k || 1); ctx.fillStyle = p; ctx.fillRect(0, 0, w / (k || 1), h / (k || 1)); ctx.restore();
  }
  function path(poly) {
    const p = new Path2D(); poly.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p;
  }

  // 貼紙：原點置中，大約 1 單位大
  const line = (x, w) => { x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = INK; };
  const dot = (x, a, b, r, c) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = c; x.fill(); };
  const STAMPS = [
    { name: '圓眼睛', d(x) { dot(x, 0, 0, .42, '#fff'); line(x, .07); x.stroke(); dot(x, .06, .03, .24, INK); dot(x, .14, -.07, .08, '#fff'); } },
    { name: '瞇眼睛', d(x) { line(x, .11); x.beginPath(); x.arc(0, .16, .34, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); } },
    { name: '微笑', d(x) { line(x, .1); x.beginPath(); x.arc(0, -.22, .42, Math.PI * .2, Math.PI * .8); x.stroke(); } },
    { name: '大笑', d(x) { x.beginPath(); x.moveTo(-.4, -.16); x.quadraticCurveTo(0, -.06, .4, -.16); x.quadraticCurveTo(.3, .4, 0, .4); x.quadraticCurveTo(-.3, .4, -.4, -.16); x.fillStyle = '#C94F4A'; x.fill(); line(x, .07); x.stroke(); } },
    { name: '鬍鬚', d(x) { line(x, .06); [-1, 1].forEach((s) => [-.16, .02, .2].forEach((y) => { x.beginPath(); x.moveTo(s * .24, y * .6); x.lineTo(s * .72, y * 1.3); x.stroke(); })); x.beginPath(); x.moveTo(-.09, -.1); x.lineTo(.09, -.1); x.lineTo(0, .02); x.closePath(); x.fillStyle = INK; x.fill(); } },
    { name: '鳥嘴', d(x) { x.beginPath(); x.moveTo(-.3, -.28); x.quadraticCurveTo(.2, -.26, .48, 0); x.quadraticCurveTo(.2, .2, -.3, .26); x.closePath(); x.fillStyle = '#F2A63B'; x.fill(); line(x, .06); x.stroke(); x.beginPath(); x.moveTo(-.28, 0); x.lineTo(.4, 0); x.stroke(); } },
    { name: '腮紅', d(x) { x.globalAlpha *= .6; x.beginPath(); x.ellipse(0, 0, .36, .22, 0, 0, 7); x.fillStyle = '#EE7F7F'; x.fill(); } },
    { name: '鱗片', c: 1, d(x, c) { x.lineWidth = .08; x.lineCap = 'round'; x.strokeStyle = c; [[-.28, -.26], [.12, -.26], [-.08, .02], [.32, .02], [-.28, .3], [.12, .3]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, .17, -1.3, 1.3); x.stroke(); }); } },
    { name: '波浪', c: 1, d(x, c) { x.lineWidth = .09; x.lineCap = 'round'; x.strokeStyle = c; [-.26, 0, .26].forEach((y) => { x.beginPath(); x.moveTo(-.5, y); x.bezierCurveTo(-.3, y - .18, -.2, y + .18, 0, y); x.bezierCurveTo(.2, y - .18, .3, y + .18, .5, y); x.stroke(); }); } },
    { name: '葉脈', c: 1, d(x, c) { x.lineWidth = .07; x.lineCap = 'round'; x.strokeStyle = c; x.beginPath(); x.moveTo(0, .5); x.lineTo(0, -.5); [-.2, .06, .32].forEach((y) => { x.moveTo(-.3, y - .2); x.lineTo(0, y); x.lineTo(.3, y - .2); }); x.stroke(); } },
    { name: '愛心', c: 1, d(x, c) { x.beginPath(); x.moveTo(0, .42); x.bezierCurveTo(-.75, -.08, -.36, -.62, 0, -.22); x.bezierCurveTo(.36, -.62, .75, -.08, 0, .42); x.fillStyle = c; x.fill(); } },
    { name: '星星', c: 1, d(x, c) { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .21 : .5, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = c; x.fill(); x.lineWidth = .06; x.stroke(); } },
    { name: '小花', c: 1, d(x, c) { for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2; dot(x, Math.cos(a) * .27, Math.sin(a) * .27, .2, c); } dot(x, 0, 0, .15, '#FFF3C9'); } },
    { name: '圓點', c: 1, d(x, c) { dot(x, 0, 0, .3, c); } },
    { name: '窗戶', d(x) { x.beginPath(); x.rect(-.36, -.42, .72, .84); x.fillStyle = '#FFF6D6'; x.fill(); line(x, .07); x.stroke(); x.beginPath(); x.moveTo(0, -.42); x.lineTo(0, .42); x.moveTo(-.36, 0); x.lineTo(.36, 0); x.stroke(); } },
    { name: '鈕扣', c: 1, d(x, c) { dot(x, 0, 0, .3, c); line(x, .05); x.stroke(); [[-.09, -.09], [.09, -.09], [-.09, .09], [.09, .09]].forEach(([a, b]) => dot(x, a, b, .045, INK)); } },
  ];
  const strokeAttr = (ctx, s) => { ctx.strokeStyle = PENS[s.c]; ctx.lineWidth = s.w; ctx.lineCap = ctx.lineJoin = 'round'; };
  function strokePath(pts) {
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 1) p.lineTo(pts[0][0] + .001, pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    if (pts.length > 1) p.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    return p;
  }
  function decor(ctx, S, clip) {
    if (!S.strokes.length && !S.stamps.length) return;
    ctx.save(); if (clip) ctx.clip(clip);
    S.strokes.forEach((s) => { strokeAttr(ctx, s); ctx.stroke(s._p || strokePath(s.p)); });
    S.stamps.forEach((s) => { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r || 0); ctx.scale(s.s, s.s); STAMPS[s.k].d(ctx, PENS[s.c]); ctx.restore(); });
    ctx.restore();
  }

  const colorOf = (S, g, t) => {
    const p = S.paint[t.key]; if (p != null) return PENS[p];
    if (S.pattern === 'none') return '#FFFFFF';
    return PALS[S.pal].c[G.tone(g, t, S.pattern, 5)];
  };
  // 畫滿整面。view：{x,y,s}＝世界中心與每單位像素
  function art(ctx, W, H, view, S, o) {
    o = o || {}; const g = G.make(S.rule, S.shape), out = o.out || G.outline(g, S), P = path(out);
    const box = [view.x - W / 2 / view.s, view.y - H / 2 / view.s, view.x + W / 2 / view.s, view.y + H / 2 / view.s];
    const ts = o.tiles || G.tiles(g, box); const base = ctx.getTransform();
    S.strokes.forEach((s) => { if (!s._p) Object.defineProperty(s, '_p', { value: strokePath(s.p), configurable: true }); });
    const put = (t, fn) => { ctx.save(); ctx.translate(W / 2 - view.x * view.s, H / 2 - view.y * view.s); ctx.scale(view.s, view.s); ctx.transform(...t.M); fn(); ctx.restore(); };
    const lw = (o.lw || 2.2) / view.s;
    ts.forEach((t) => put(t, () => { ctx.fillStyle = ctx.strokeStyle = o.fill ? o.fill(t) : colorOf(S, g, t); ctx.fill(P); ctx.lineWidth = .8 / view.s; ctx.stroke(P); }));
    if (o.grain !== false) { ctx.save(); ctx.setTransform(base); pencil(ctx, W, H, o.grainK); ctx.restore(); }
    ts.forEach((t) => put(t, () => {
      if (o.decor !== false) decor(ctx, S, P);
      if (S.line !== false || o.line) { ctx.strokeStyle = o.ink || INK; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(P); }
    }));
    return ts;
  }
  // 切割墊底板
  function mat(ctx, W, H, step) {
    ctx.fillStyle = '#D3E3DE'; ctx.fillRect(0, 0, W, H);
    const s = step || 48; ctx.strokeStyle = 'rgba(255,255,255,.55)';
    for (let i = 0, x = (W / 2) % s; x < W; x += s, i++) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = (H / 2) % s; y < H; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }

  // 一塊會自己調整大小的畫布
  class Stage {
    constructor(cv, h) {
      this.cv = cv; this.h = h; this.ctx = cv.getContext('2d'); this.view = { x: 0, y: 0, s: 100 }; this.anims = [];
      this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(cv.parentElement);
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      let id = null;
      cv.addEventListener('pointerdown', (e) => { if (id !== null || e.button > 0) return; id = e.pointerId; try { cv.setPointerCapture(id); } catch (_) {} e.preventDefault(); const p = pos(e); this.h.down && this.h.down(this.world(p), p); this.draw(); });
      cv.addEventListener('pointermove', (e) => { const p = pos(e); if (id === null) { if (e.pointerType === 'mouse' && this.h.hover) this.h.hover(this.world(p), p); return; } if (e.pointerId !== id) return; const L = e.getCoalescedEvents && this.h.fine ? e.getCoalescedEvents() : []; (L.length ? L : [e]).forEach((q) => { const w = pos(q); this.h.move && this.h.move(this.world(w), w); }); this.draw(); });
      const end = (e) => { if (e.pointerId !== id) return; id = null; const p = pos(e); this.h.up && this.h.up(this.world(p), p, e.type === 'pointercancel'); this.draw(); };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      this.fit();
    }
    get rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize); }
    world(p) { return [(p[0] - this.W / 2) / this.view.s + this.view.x, (p[1] - this.H / 2) / this.view.s + this.view.y]; }
    screen(p) { return [(p[0] - this.view.x) * this.view.s + this.W / 2, (p[1] - this.view.y) * this.view.s + this.H / 2]; }
    fit() {
      const r = this.cv.parentElement.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      const d = Math.min(2, window.devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.dpr = d;
      this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
      this.h.fit && this.h.fit(this); this.paint();
    }
    draw() { if (!this.q) this.q = requestAnimationFrame(() => { this.q = 0; this.paint(); }); }
    paint() {
      if (!this.W || this.dead) return; const now = performance.now();
      this.anims = this.anims.filter((a) => { const k = Math.min(1, (now - a.t0) / a.ms); if (k < 0) return true; a.f(a.ease === false ? k : 1 - Math.pow(1 - k, 3)); if (k >= 1) { a.end && a.end(); return false; } return true; });
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.ctx.clearRect(0, 0, this.W, this.H);
      this.h.draw(this.ctx, this.W, this.H, this); if (this.anims.length) this.draw();
    }
    anim(ms, f, end, delay) { this.anims.push({ t0: performance.now() + (delay || 0), ms: root.CALM ? 1 : ms, f, end }); this.draw(); }
    inWorld(fn) { const c = this.ctx; c.save(); c.translate(this.W / 2 - this.view.x * this.view.s, this.H / 2 - this.view.y * this.view.s); c.scale(this.view.s, this.view.s); fn(c); c.restore(); }
    destroy() { this.dead = true; this.ro.disconnect(); }
  }
  root.D = { INK, PALS, PENS, PEN_NAMES, STAMPS, path, pencil, decor, strokePath, art, mat, Stage, colorOf };
})(window);
