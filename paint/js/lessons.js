/* 第1站 平移、第2站 旋轉：一步一個動作 */
(function (root) {
  'use strict';
  const G = root.G, D = root.D, INK = D.INK, FONT = 'Huninn, "PingFang TC", "Microsoft JhengHei", sans-serif';
  const PAPER = '#8FC3E3', CUT = '#F08E4A', SECOND = '#F8D57E';
  const TONES = [PAPER, SECOND, '#9ED3B5', '#F4A6A0'];
  const el = (id) => document.getElementById(id);

  function pieces(g, st, bent) { // bent[k]：false 直的、true 彎的、'half' 只剪了前半
    const out = [];
    g.P.forEach((p, k) => {
      const a = bent[k] ? G.edgePts(g, st, k, bent[k] === 'half') : [p, g.P[(k + 1) % g.P.length]];
      for (let i = 0; i < a.length - 1; i++) out.push(a[i]);
    });
    return out;
  }

  class Lesson {
    constructor(kind) {
      this.kind = kind; this.el = el('lesson');
      const me = this;
      this.stage = new D.Stage(el('lessonCv'), {
        draw(c, W, H) { D.mat(c, W, H, me.stage ? me.stage.rem * 2.6 : 48); if (me.step) me.step.draw(c, W, H); },
        down(w, p) { me.step.down && me.step.down(w, p); }, move(w, p) { me.step.move && me.step.move(w, p); },
        up(w, p) { me.step.up && me.step.up(w, p); }, fit() { me.zoom(); },
      });
      this.tabs = kind === 'move' ? ['move'] : ['quarter', 'half', 'third'];
      this.names = { quarter: '90°', half: '180°', third: '120°' };
      this.tab = this.tabs[0]; this.passed = {}; this.buildTabs(); this.load(this.tab);
      el('lsNext').onclick = () => this.next(); el('lsPrev').onclick = () => this.prev(); el('lsRedo').onclick = () => this.go(this.i, true);
      this.key = (e) => { if (e.key === 'ArrowRight' && !el('lsNext').disabled) this.next(); if (e.key === 'ArrowLeft') this.prev(); };
      addEventListener('keydown', this.key);
    }
    destroy() { removeEventListener('keydown', this.key); this.stage.destroy(); const c = el('lessonCv'), n = c.cloneNode(); c.replaceWith(n); }
    buildTabs() {
      const box = el('lsTabs'); box.innerHTML = ''; box.hidden = this.kind === 'move';
      if (this.kind === 'move') return;
      [...this.tabs, 'quiz'].forEach((t) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t === 'quiz' ? '小考驗' : this.names[t]; b.dataset.t = t;
        b.onclick = () => (t === 'quiz' ? this.openQuiz() : this.load(t)); box.append(b);
      });
    }
    mark() { [...el('lsTabs').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === this.tab))); }
    load(tab) {
      this.tab = tab; const g = this.g = G.make(tab, tab === 'third' ? 'hex' : 'square');
      this.st = { style: 'sharp', free: g.free.map(() => []) };
      if (tab === 'move') { this.st.free[1] = [[.5, -.3]]; this.cutK = 3; this.pasteK = 1; this.f = 1; }
      else { this.cutK = 0; this.pasteK = { quarter: 3, half: 0, third: 5 }[tab]; this.f = 0; this.st.free[0] = [tab === 'half' ? [.25, .24] : [.5, .3]]; }
      this.pivot = g.pivots[0]; this.deg = G.RULES[tab].deg;
      this.steps = tab === 'move' ? ['cut', 'slide', 'join', 'fill', 'both', 'quiz'] : ['cut', 'spin', 'ring', 'fill', 'both'];
      this.mark(); this.go(0);
    }
    openQuiz() { this.tab = 'quiz'; this.steps = ['quiz']; this.mark(); this.go(0); }
    next() {
      if (this.step.next) return this.step.next();
      if (this.i < this.steps.length - 1) return this.go(this.i + 1);
      const k = this.tabs.indexOf(this.tab);
      if (k < this.tabs.length - 1) this.load(this.tabs[k + 1]); else this.openQuiz();
    }
    prev() { if (this.i > 0) this.go(this.i - 1); else if (this.kind === 'turn' && this.tab !== 'quarter') this.load(this.tab === 'quiz' ? 'third' : this.tabs[this.tabs.indexOf(this.tab) - 1]); }
    go(i) {
      this.i = i; this.stage.anims = []; this.extra(); this.say(''); this.nextLabel('下一步');
      this.step = null; const name = this.steps[i]; this.step = this[name](); this.zoom();
      const dots = el('lsDots'); dots.innerHTML = ''; this.steps.forEach((s, k) => { const d = document.createElement('i'); if (k <= i) d.className = 'on'; dots.append(d); }); dots.hidden = this.steps.length < 2;
      el('lsPrev').disabled = i === 0 && (this.kind === 'move' || this.tab === 'quarter');
      this.stage.draw();
    }
    say(t, good) { const p = el('lsSay'); p.textContent = t; p.classList.toggle('good', !!good); }
    ready(v) { el('lsNext').disabled = !v; el('lsNext').classList.toggle('pulse', !!v); }
    nextLabel(t) { el('lsNext').textContent = t; }
    extra(list) {
      const box = el('lsExtra'); box.innerHTML = '';
      (list || []).forEach((o) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (o.big ? ' big' : ''); b.textContent = o.t; if (o.on != null) b.setAttribute('aria-pressed', String(o.on)); b.onclick = o.go; box.append(b); });
      box.hidden = !box.children.length;
    }
    zoom() {
      const s = this.stage; if (!s || !s.W || !this.step) return; const z = this.step.span || [2.6, 1.75];
      s.view = { x: (this.step.at || [0, 0])[0], y: (this.step.at || [0, 0])[1], s: Math.min(s.W / z[0], s.H / z[1]) };
    }
    // ---- 畫圖小工具（世界座標） ----
    shape(poly, fill, o) {
      o = o || {};
      this.stage.inWorld((c) => {
        const u = 1 / this.stage.view.s; if (o.M) c.transform(...o.M); const p = D.path(poly);
        if (o.alpha) c.globalAlpha = o.alpha;
        if (o.lift) { c.shadowColor = 'rgba(36,55,58,.28)'; c.shadowBlur = 16 * this.stage.dpr; c.shadowOffsetY = 6 * this.stage.dpr; }
        if (fill) { c.fillStyle = fill; c.fill(p); } c.shadowColor = 'transparent';
        if (o.dash) c.setLineDash([9 * u, 7 * u]);
        if (o.line !== false) { c.strokeStyle = o.ink || INK; c.lineWidth = (o.lw || 2.6) * u; c.lineJoin = 'round'; c.stroke(p); }
      });
    }
    pline(pts, color, w, dash) {
      this.stage.inWorld((c) => { const u = 1 / this.stage.view.s; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); if (dash) c.setLineDash([9 * u, 8 * u]); c.strokeStyle = color; c.lineWidth = w * u; c.lineCap = c.lineJoin = 'round'; c.stroke(); });
    }
    knob(p, color, big) {
      const c = this.stage.ctx, q = this.stage.screen(p), r = this.stage.rem * (big ? .78 : .5);
      c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = color; c.fill(); c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.stroke();
    }
    corners(M) { this.g.P.forEach((p) => { const q = this.stage.screen(M ? G.app(M, p) : p), c = this.stage.ctx; c.beginPath(); c.arc(q[0], q[1], this.stage.rem * .26, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); }); }
    pin(p) { // 旋轉中心
      const c = this.stage.ctx, q = this.stage.screen(p), r = this.stage.rem * .5;
      c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = '#D8453B'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.arc(q[0], q[1], r * .28, 0, 7); c.fillStyle = '#fff'; c.fill();
    }
    text(t, p, size, color, plate) {
      const c = this.stage.ctx, q = this.stage.screen(p); c.font = `${this.stage.rem * size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (plate) { const w = c.measureText(t).width + this.stage.rem * 1.1, h = this.stage.rem * size * 1.7; c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(q[0] - w / 2, q[1] - h / 2, w, h, h / 2) : c.rect(q[0] - w / 2, q[1] - h / 2, w, h); c.fill(); }
      c.fillStyle = color || INK; c.fillText(t, q[0], q[1] + 1);
    }
    arrow(a, b, color) {
      const v = G.sub(b, a), L = G.len(v); if (L < .06) return; const u = [v[0] / L, v[1] / L], h = .07, n = [-u[1], u[0]], k = [b[0] - u[0] * h, b[1] - u[1] * h];
      this.pline([a, k], color, 5); this.stage.inWorld((c) => { c.beginPath(); c.moveTo(...b); c.lineTo(k[0] + n[0] * h * .7, k[1] + n[1] * h * .7); c.lineTo(k[0] - n[0] * h * .7, k[1] - n[1] * h * .7); c.fillStyle = color; c.fill(); });
    }
    bent(mode) { // before：只剪、after：兩邊都好了
      const b = this.g.P.map(() => false);
      if (this.tab === 'half') b[0] = mode === 'after' ? true : 'half'; else { b[this.cutK] = true; if (mode === 'after') b[this.pasteK] = true; }
      return b;
    }
    get cutPiece() { const a = G.edgePts(this.g, this.st, this.cutK, true); return this.tab === 'half' ? a.slice(0, -1) : a; }
    knobAt() { const e = this.g.edges[this.cutK]; return G.app(e.M, G.toXY(this.g.free[this.f], this.st.free[this.f][0])); }
    styleChips(redo) {
      this.extra([['直線', 'sharp'], ['曲線', 'smooth']].map(([t, v]) => ({ t, on: this.st.style === v, go: () => { this.st.style = v; this.styleChips(redo); this.stage.draw(); } })));
    }

    // ---- 1 剪 ----
    cut() {
      const e = this.g.edges[this.cutK], lim = this.tab === 'half' ? [.08, .42, .08, .34] : [.16, .84, .1, .44];
      this.say(this.tab === 'half' ? '拖一拖橘點，在上邊的左半段剪一塊。' : this.tab === 'move' ? '拖一拖橘點，在左邊剪一塊。' : '拖一拖橘點，在上邊剪一塊。');
      this.styleChips(); this.ready(true); let on = false;
      const sgn = this.tab === 'move' ? -1 : 1;
      return {
        draw: () => {
          this.shape(this.g.P, PAPER); this.shape(this.cutPiece, CUT, { line: false });
          this.pline(this.tab === 'half' ? this.cutPiece : G.edgePts(this.g, this.st, this.cutK), INK, 3, true); this.corners();
          if (this.deg) this.pin(this.pivot); this.knob(this.knobAt(), CUT, true);
        },
        down: (w) => { on = G.len(G.sub(w, this.knobAt())) * this.stage.view.s < this.stage.rem * 3.4; },
        move: (w) => {
          if (!on) return; const q = G.toTH(this.g.free[this.f], G.app(G.inv(e.M), w)), c = (x, a, b) => Math.max(a, Math.min(b, x));
          this.st.free[this.f][0] = [c(q[0], lim[0], lim[1]), sgn * c(q[1] * sgn, lim[2], lim[3])];
        },
        up: () => { on = false; },
      };
    }
    // ---- 2 平移貼上 ----
    slide() {
      const target = G.sub(this.g.P[1], this.g.P[0]); let d = [0, 0], from = null, done = false; this.ready(false);
      this.say('把剪下來的紙片，推到對面的邊。');
      const hull = this.cutPiece;
      return {
        span: [3.1, 1.75],
        draw: () => {
          this.shape(pieces(this.g, this.st, this.bent('before')), PAPER);
          if (!done) { this.shape(hull, null, { dash: true, ink: 'rgba(36,55,58,.45)', lw: 2 }); this.shape(hull, null, { M: G.shift(target), dash: true, ink: '#fff', lw: 3.4 }); }
          this.shape(hull, CUT, { M: G.shift(d), lift: !!from }); this.corners();
          const y = this.g.P[3][1] + .2; this.arrow([this.g.P[0][0], y], [this.g.P[0][0] + d[0], y], CUT);
        },
        down: (w) => { if (!done && (G.inside(hull, G.sub(w, d)) || G.len(G.sub(w, G.app(G.shift(d), this.knobAt()))) < .4)) from = G.sub(w, d); },
        move: (w) => { if (from) d = G.sub(w, from); },
        up: () => {
          if (!from) return; from = null; const s = d.slice(), ok = G.len(G.sub(d, target)) < .24, to = ok ? target : [0, 0];
          if (ok) done = true; else if (G.len(d) > .35) this.say('這裡接不起來，推到正對面的邊試試。');
          this.stage.anim(260, (k) => { d = [s[0] + (to[0] - s[0]) * k, s[1] + (to[1] - s[1]) * k]; }, () => { if (ok) { this.say('貼好了！只有推過去，沒有轉、也沒有翻面，這就是平移。', true); this.ready(true); } });
        },
      };
    }
    // ---- 2 旋轉貼上 ----
    spin() {
      let a = 0, last = null, done = false; const hull = this.cutPiece, pv = this.pivot, goal = this.deg; this.ready(false);
      this.say(`按住剪下來的紙片，繞著紅點順時針轉 ${goal}°。`);
      const ang = (w) => Math.atan2(w[1] - pv[1], w[0] - pv[0]) * 180 / Math.PI;
      const start = ang(this.knobAt());
      return {
        at: [-.12, -.02], span: [2.7, 1.9],
        draw: () => {
          this.shape(pieces(this.g, this.st, this.bent('before')), PAPER);
          if (!done) { this.shape(hull, null, { dash: true, ink: 'rgba(36,55,58,.45)', lw: 2 }); this.shape(hull, null, { M: G.rot(pv, goal), dash: true, ink: '#fff', lw: 3.4 }); }
          const r = Math.min(.42, G.len(G.sub(this.knobAt(), pv)) + .1);
          if (Math.abs(a) > 1) this.arc(pv, r, start, a);
          this.shape(hull, CUT, { M: G.rot(pv, a), lift: last !== null }); this.corners(); this.pin(pv);
          this.text(Math.round(a) + '°', [this.g.P[0][0] - .52, .0], 2.1, INK, true);
        },
        down: (w) => { if (!done && G.len(G.sub(w, pv)) < .95) last = ang(w); },
        move: (w) => { if (last === null) return; const n = ang(w); let v = n - last; if (v > 180) v -= 360; if (v < -180) v += 360; last = n; a = Math.max(-200, Math.min(270, a + v)); },
        up: () => {
          if (last === null) return; last = null; const s = a, ok = Math.abs(a - goal) < 14 || (goal === 180 && Math.abs(a + 180) < 14), to = ok ? (a < 0 ? -goal : goal) : 0;
          if (ok) done = true; else if (a < -25) this.say('方向相反了，往順時針轉轉看。'); else if (Math.abs(a) > 25) this.say(`還沒貼到邊上，轉到 ${goal}° 試試。`);
          this.stage.anim(300, (k) => { a = s + (to - s) * k; }, () => { if (ok) { a = to; this.say(goal === 180 ? '貼好了！繞著邊的中點轉半圈，剛好貼到右半段。' : `貼好了！繞著角落轉 ${goal}°，剛好貼到旁邊那條邊。`, true); this.ready(true); } });
        },
      };
    }
    arc(p, r, from, a) {
      this.stage.inWorld((c) => { const R = Math.PI / 180; c.beginPath(); c.moveTo(...p); c.arc(p[0], p[1], r, from * R, (from + a) * R, a < 0); c.closePath(); c.fillStyle = 'rgba(216,69,59,.18)'; c.fill(); c.beginPath(); c.arc(p[0], p[1], r, from * R, (from + a) * R, a < 0); c.strokeStyle = '#D8453B'; c.lineWidth = 4 / this.stage.view.s; c.stroke(); });
    }
    get tile() { return pieces(this.g, this.st, this.bent('after')); }
    // ---- 3 平移接第二片 ----
    join() {
      const T = this.tile, home = [-.62, 0]; let d = [1.62, .32], from = null, done = false; this.ready(false);
      this.say('再拿一片一模一樣的，接到旁邊。');
      const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      return {
        span: [4.3, 2.7], at: [0, .05],
        draw: () => {
          this.shape(T, PAPER, { M: G.shift(home) });
          this.shape(T, SECOND, { M: G.shift(G.mul(G.shift(home), G.shift(d)).slice(4)), lift: !!from });
        },
        down: (w) => { if (!done && G.inside(T, [w[0] - home[0] - d[0], w[1] - home[1] - d[1]])) from = G.sub(w, d); },
        move: (w) => { if (from) d = G.sub(w, from); },
        up: () => {
          if (!from) return; from = null; const s = d.slice(), t = spots.find((q) => G.len(G.sub(q, d)) < .28); if (!t) return; done = true;
          this.stage.anim(240, (k) => { d = [s[0] + (t[0] - s[0]) * k, s[1] + (t[1] - s[1]) * k]; }, () => { this.say('接起來了！凸出來的地方，剛好補進凹進去的地方。', true); this.ready(true); });
        },
      };
    }
    // ---- 3 整片轉一圈 ----
    ring() {
      const T = this.tile, pv = this.pivot, n = 360 / this.deg; let put = 1, a = 0, last = null, busy = false; this.ready(false);
      this.say(`按住黃色這片，繞著紅點轉 ${this.deg}°，接到旁邊。`);
      const ang = (w) => Math.atan2(w[1] - pv[1], w[0] - pv[0]) * 180 / Math.PI;
      const settle = (to, ok) => { const s = a; busy = true; this.stage.anim(300, (k) => { a = s + (to - s) * k; }, () => {
        busy = false; if (!ok) return; put++; a = 0;
        if (put >= n) { this.extra(); this.say(`${n} 片剛好轉滿一圈，${n} × ${this.deg}° = 360°。`, true); this.ready(true); } else this.say(`再轉 ${this.deg}°。已經有 ${put} 片了。`);
      }); };
      if (n > 2) this.extra([{ t: '幫我轉完', go: () => { const run = () => { if (put < n && !busy) { settle(this.deg, true); this.stage.anim(420, () => {}, run); } }; run(); } }]);
      return {
        at: pv, span: [3.6, 2.75],
        draw: () => {
          for (let i = 0; i < put; i++) this.shape(T, TONES[i % 2 && n === 3 ? 1 : i % (n === 3 ? 3 : 2)], { M: G.rot(pv, this.deg * i) });
          if (put < n) { const M = G.rot(pv, this.deg * (put - 1) + a); this.shape(T, TONES[n === 3 ? put % 3 : put % 2], { M, lift: true, alpha: .93 }); }
          this.pin(pv); if (put < n && Math.abs(a) > 2) this.text(Math.round(a) + '°', [pv[0], pv[1] - .24], 1.7, INK, true);
        },
        down: (w) => { if (put < n && !busy) last = ang(w); },
        move: (w) => { if (last === null) return; const m = ang(w); let v = m - last; if (v > 180) v -= 360; if (v < -180) v += 360; last = m; a = Math.max(-60, Math.min(220, a + v)); },
        up: () => { if (last === null) return; last = null; const ok = Math.abs(a - this.deg) < 16; settle(ok ? this.deg : 0, ok); },
      };
    }
    // ---- 4 鋪滿 ----
    fill() {
      const T = this.tile, g = this.g; const fly = {}; this.ready(false);
      const all = () => { const s = this.stage, v = s.view, x = s.W / 2 / v.s, y = s.H / 2 / v.s; return G.tiles(g, [v.x - x, v.y - y, v.x + x, v.y + y], g.r); };
      const on = new Set(); let count = 0;
      (this.tab === 'move' ? [[0, 0, 0], this.g.lat[0][0] ? [1, 0, 0] : [0, -1, 0]] : g.coset.map((_, k) => [0, 0, k])).forEach((k) => on.add(k.join()));
      this.say('點一點空白的地方，一片一片鋪上去。');
      const drop = (t, delay) => { if (on.has(t.key) || fly[t.key]) return; fly[t.key] = { t, k: 0 }; this.stage.anim(420, (k) => { if (fly[t.key]) fly[t.key].k = k; }, () => { delete fly[t.key]; on.add(t.key); count++; check(); }, delay); };
      const check = () => { if (count >= 6 || all().every((t) => on.has(t.key))) { this.ready(true); if (all().every((t) => on.has(t.key))) { this.extra(); this.say('沒有空隙，也沒有重疊，可以一直鋪下去，這就是鑲嵌。', true); } } };
      this.extra([{ t: '全部鋪滿', big: true, go: () => { all().sort((a, b) => G.len(a.c) - G.len(b.c)).forEach((t, i) => drop(t, i * 45)); } }]);
      const tone = (t) => (this.tab === 'move' ? TONES[G.mod(t.i + t.j, 2)] : TONES[G.tone(g, t, 'two', 5)]);
      return {
        at: this.deg ? this.pivot : [0, 0], span: [5.2, 3.5],
        draw: () => {
          all().forEach((t) => { if (on.has(t.key)) this.shape(T, tone(t), { M: t.M, lw: 2.2 }); });
          Object.values(fly).forEach(({ t, k }) => { const q = 1 - k, C = this.deg ? this.pivot : [0, 0], v = [(C[0] - t.c[0]) * q, (C[1] - t.c[1]) * q], r = this.deg ? t.k * this.deg * -q : 0; this.shape(T, tone(t), { M: G.mul(G.shift(v), G.mul(G.rot(t.c, r), t.M)), alpha: .35 + .65 * k, lift: true, lw: 2.2 }); });
          if (this.deg) this.pin(this.pivot);
        },
        down: (w) => { const t = all().find((q) => G.inside(T, G.app(G.inv(q.M), w))); if (t) drop(t); },
      };
    }
    // ---- 5 每組邊都能剪 ----
    both() {
      const g = this.g, st = this.st; st.free.forEach((f, i) => { if (!f.length) st.free[i] = [g.selfFree[i] ? [.25, .001] : [.5, .001]]; }); this.ready(true);
      this.say(this.tab === 'move' ? '上下這一組也可以剪。拖拖看，整張圖跟著變。' : '其他邊也可以剪。拖拖看，整張圖跟著變。', false);
      this.styleChips();
      if (this.kind === 'turn' && this.tab !== 'third') this.nextLabel(`換${this.names[this.tabs[this.tabs.indexOf(this.tab) + 1]]}`); else this.nextLabel('小考驗');
      let hold = null; const pos = (k) => { const e = g.edges[k]; return G.app(e.M, G.toXY(g.free[e.f], st.free[e.f][0])); };
      return {
        span: [4.2, 2.8],
        draw: (c, W, H) => {
          const S = { rule: g.rule, shape: g.shape, style: st.style, free: st.free, strokes: [], stamps: [], paint: {} };
          D.art(c, W, H, this.stage.view, S, { lw: 2.2, fill: (t) => (this.tab === 'move' ? TONES[G.mod(t.i + t.j, 2)] : TONES[G.tone(g, t, 'two', 5)]) });
          this.shape(G.outline(g, st), null, { lw: 6 });
          g.pivots.forEach((p) => this.pin(p)); g.edges.forEach((e, k) => this.knob(pos(k), e.f === (hold == null ? -1 : g.edges[hold].f) ? '#D8453B' : CUT));
        },
        down: (w) => { let m = 1e9; hold = null; g.edges.forEach((e, k) => { const L = G.len(G.sub(w, pos(k))) * this.stage.view.s; if (L < m && L < this.stage.rem * 2.8) { m = L; hold = k; } }); },
        move: (w) => {
          if (hold == null) return; const e = g.edges[hold], q = G.toTH(g.free[e.f], G.app(G.inv(e.M), w)), old = st.free[e.f][0], c = (x, a, b) => Math.max(a, Math.min(b, x));
          st.free[e.f][0] = g.selfFree[e.f] ? [c(q[0], .06, .44), c(q[1], -.36, .36)] : [c(q[0], .12, .88), c(q[1], -.46, .46)];
          if (G.crosses(G.outline(g, st))) st.free[e.f][0] = old;
        },
        up: () => { hold = null; },
      };
    }
    // ---- 小考驗 ----
    quiz() { const q = this.kind === 'move' ? this.quizMove() : this.quizTurn(); this.ready(false); return q; }
    finish(score) {
      this.extra([{ t: '再玩一次', go: () => this.go(this.i) }]); this.nextLabel('去畫室'); this.ready(true);
      this.say(score === 3 ? '三題都一次答對！可以去畫自己的鑲嵌圖了。' : `三題完成，一次就答對 ${score} 題。可以去畫自己的鑲嵌圖了。`, true);
    }
    quizMove() {
      // 每邊用 [位置, 往外凸多少]；左右同一位置一凸一凹才接得起來
      const Q = [
        { ok: { r: [[.5, .28]], l: [[.5, -.28]] }, no: { r: [[.5, .28]], l: [[.5, .28]] }, sharp: 1, bad: '顏色變深的地方，紙片疊在一起了。', why: '右邊凸出來，左邊就要凹進去，形狀才補得起來。' },
        { ok: { t: [[.3, .26]], b: [[.3, -.26]] }, no: { t: [[.3, .26]], b: [[.7, -.26]] }, sharp: 1, why: '凸的和凹的要在正對面，位置對齊才接得上。' },
        { ok: { r: [[.28, .17], [.72, -.17]], l: [[.28, -.17], [.72, .17]], t: [[.5, .2]], b: [[.5, -.2]] }, no: { r: [[.28, .17], [.72, -.17]], l: [[.28, .17], [.72, -.17]], t: [[.5, .2]], b: [[.5, -.2]] }, why: '兩組對邊都要能補起來，整片才鋪得滿。' },
      ];
      const poly = (d, sharp) => {
        const f = (a) => (sharp ? a : G.smooth(a)), L = (k) => d[k] || [], h = .5;
        const T = f([[-h, -h], ...L('t').map(([p, o]) => [p - h, -h - o]), [h, -h]]), R = f([[h, -h], ...L('r').map(([p, o]) => [h + o, p - h]), [h, h]]);
        const B = f([[-h, h], ...L('b').map(([p, o]) => [p - h, h + o]), [h, h]]).reverse(), F = f([[-h, -h], ...L('l').map(([p, o]) => [-h - o, p - h]), [-h, h]]).reverse();
        return [T, R, B, F].reduce((s, a) => s.concat(a.slice(0, -1)), []);
      };
      let n = 0, score = 0, first = true, pick = null, k = 0, flip = Math.random() < .5, over = false;
      const ask = () => { pick = null; k = 0; first = true; flip = Math.random() < .5; this.ready(false); this.extra(); this.nextLabel('下一題'); this.say(`第 ${n + 1} 題：哪一片只靠平移，就能鋪滿？點點看。`); };
      const c = (s) => [s ? .95 : -.95, 0], isOk = (s) => (s === 1) === flip;
      setTimeout(ask, 0);
      return {
        span: [4.2, 2.4],
        next: () => { if (over) { root.go('studio'); return; } n++; if (n >= 3) { n = 2; over = true; this.finish(score); return; } ask(); this.stage.draw(); },
        draw: () => {
          const q = Q[n];
          if (pick === null) { [0, 1].forEach((s) => { this.shape(poly(isOk(s) ? q.ok : q.no, q.sharp), s ? SECOND : PAPER, { M: G.shift(c(s)) }); this.text(s ? 'B' : 'A', c(s), 2.6); }); return; }
          const P = poly(isOk(pick) ? q.ok : q.no, q.sharp), o = c(pick), ctx = this.stage.ctx;
          for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) if (k > .02 || !(i || j)) this.shape(P, '#fff', { M: G.shift([o[0] * (1 - k) + i * k, j * k]), line: false, alpha: i || j ? k : 1 });
          ctx.save(); ctx.globalCompositeOperation = 'multiply';
          for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) this.shape(P, isOk(pick) ? ((i + j) % 2 ? '#F8D57E' : '#9BCBE8') : '#F6B78C', { M: G.shift([o[0] * (1 - k) + i * k, j * k]), lw: 1.8, alpha: i || j ? k : 1 }); ctx.restore();
        },
        down: (w) => {
          if (over || pick !== null) return; const s = [0, 1].find((x) => Math.abs(w[0] - c(x)[0]) < .8 && Math.abs(w[1]) < .85); if (s == null) return; pick = s; const ok = isOk(s);
          this.stage.anim(1100, (v) => { k = v; }, () => {
            if (ok) { if (first) score++; this.say('答對了！' + Q[n].why, true); this.nextLabel(n < 2 ? '下一題' : '看結果'); this.ready(true); }
            else { first = false; this.say(Q[n].bad || '露出底板的是空隙，顏色變深的是重疊。'); this.extra([{ t: '再選一次', big: true, go: () => { pick = null; k = 0; this.extra(); this.say(`第 ${n + 1} 題：哪一片只靠平移，就能鋪滿？點點看。`); this.stage.draw(); } }]); }
          });
        },
      };
    }
    quizTurn() {
      const Q = [
        { g: ['quarter', 'square'], free: [[[.5, .28]], [[.5, -.2]]], from: '0,0,0', to: '0,0,1', opt: ['平移', '旋轉'], a: 1, ask: '從 A 到 B，是平移還是旋轉？', why: 'A 和 B 的方向不一樣，是旋轉。' },
        { g: ['half', 'square'], free: [[[.25, .2]], [[.25, -.16]], [[.25, .1]], [[.25, .16]]], from: '0,0,0', to: '1,0,0', opt: ['平移', '旋轉'], a: 0, ask: '從 A 到 B，是平移還是旋轉？', why: 'A 和 B 的方向一模一樣，只是推過去，是平移。' },
        { g: ['third', 'hex'], free: [[[.5, .28]], [[.5, -.2]], [[.5, .15]]], from: '0,0,0', to: '0,0,1', opt: ['90°', '120°', '180°'], a: 1, ask: '從 A 到 B，順時針轉了幾度？', why: '三片剛好圍成一圈，360° ÷ 3 = 120°。' },
      ];
      let n = 0, score = 0, first = true, k = -1, over = false, q, g, st, T, A, B;
      const ask = () => {
        q = Q[n]; g = this.g = G.make(...q.g); st = { style: 'smooth', free: q.free }; T = G.outline(g, st); const ts = G.tiles(g, [-6, -6, 6, 6]); A = ts.find((t) => t.key === q.from); B = ts.find((t) => t.key === q.to); k = -1; first = true;
        this.step.at = G.mid(A.c, B.c); this.zoom(); this.ready(false); this.say(`第 ${n + 1} 題：${q.ask}`); this.nextLabel(n < 2 ? '下一題' : '看結果'); opts(); this.stage.draw();
      };
      const opts = () => this.extra(q.opt.map((t, i) => ({ t, big: true, go: () => answer(i) })));
      const answer = (i) => {
        this.extra(); k = 0; this.stage.anim(1500, (v) => { k = v; }, () => {
          if (i === q.a) { if (first) score++; this.say('答對了！' + q.why, true); this.ready(true); }
          else { first = false; this.say(n === 2 ? '再想想看，幾片圍在一起剛好轉滿一圈？' : '再看一次 A 是怎麼到 B 的，方向有沒有變？'); opts(); }
        });
      };
      setTimeout(ask, 0);
      return {
        span: [4.6, 3], next: () => { if (over) { root.go('studio'); return; } n++; if (n >= 3) { n = 2; over = true; k = -1; this.finish(score); this.stage.draw(); return; } ask(); },
        draw: (c, W, H) => {
          if (!q) return; const S = { rule: g.rule, shape: g.shape, ...st, strokes: [], stamps: [], paint: {} };
          D.art(c, W, H, this.stage.view, S, { lw: 1.6, ink: 'rgba(36,55,58,.45)', fill: (t) => (t.key === A.key ? PAPER : t.key === B.key ? SECOND : '#F3F6F4') });
          [A, B].forEach((t) => this.shape(T, null, { M: t.M, lw: 4 }));
          if (k >= 0) { const turn = q.to.split(',')[2] !== '0', d = G.RULES[g.rule].deg * k, M = turn ? G.rot(g.pivots[0], d) : G.shift([(B.c[0] - A.c[0]) * k, (B.c[1] - A.c[1]) * k]); this.shape(T, CUT, { M: G.mul(M, A.M), alpha: .85, lift: true }); if (turn) this.pin(g.pivots[0]); }
          this.text('A', A.c, 2.2); this.text('B', B.c, 2.2);
        },
      };
    }
  }
  root.Lesson = Lesson;
})(window);
