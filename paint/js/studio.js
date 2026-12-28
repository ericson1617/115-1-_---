/* 第3站 我的鑲嵌畫：選規則 → 捏形狀 → 畫花紋 → 上色 → 收作品 */
(function (root) {
  'use strict';
  const G = root.G, D = root.D, X = root.X, INK = D.INK;
  const el = (id) => document.getElementById(id);
  const make = (t, cls, text) => { const e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; if (t === 'button') e.type = 'button'; return e; };
  const fresh = (rule, shape) => ({ rule, shape, style: 'smooth', free: G.make(rule, shape).free.map(() => []), strokes: [], stamps: [], pal: 0, pattern: 'mix', zoom: 4.2, paint: {}, line: true, title: '' });
  const st = (k, x, y, s, c, r) => ({ k, x, y, s, r: r || 0, c: c == null ? 13 : c });
  const demo = (rule, shape, style, free, stamps, pal, pattern, name, zoom, strokes) => Object.assign(fresh(rule, shape), { style, free, stamps, pal, pattern, zoom: zoom || 4.2, name, strokes: strokes || [] });
  const SAMPLES = [
    demo('move', 'square', 'sharp', [[[.08, -.2], [.3, .02], [.7, .02], [.92, -.2]], []], [st(0, -.18, .02, .19), st(0, .18, .02, .19), st(4, 0, .22, .42), st(6, -.32, .24, .2), st(6, .32, .24, .2)], 0, 'mix', '小貓'),
    demo('move', 'rect', 'smooth', [[[.3, -.1], [.7, .08]], [[.2, .2], [.5, -.14], [.8, .2]]], [st(0, .33, -.1, .19), st(7, -.12, .02, .5, 12)], 1, 'mix', '小魚', 6.5),
    demo('move', 'square', 'sharp', [[[.5, -.34]], []], [st(14, -.22, -.04, .24), st(14, .22, -.04, .24)], 3, 'row', '小房子', 4.2, [{ c: 10, w: .05, p: [[0, .12], [0, .3]] }]),
    demo('quarter', 'square', 'smooth', [[[.35, .24], [.7, -.1]], [[.35, .24], [.7, -.1]]], [st(11, 0, 0, .34, 2)], 4, 'two', '風車'),
    demo('half', 'square', 'smooth', [[[.12, -.14], [.3, -.16]], [[.14, -.13], [.3, -.12]], [[.12, -.14], [.3, -.16]], [[.14, -.13], [.3, -.12]]], [st(0, .27, -.12, .19), st(5, .52, -.2, .24), st(7, -.14, .1, .42, 12)], 1, 'two', '飛鳥'),
    demo('third', 'hex', 'smooth', [[[.3, .22], [.7, -.16]], [[.3, .22], [.7, -.16]], [[.3, .22], [.7, -.16]]], [st(12, 0, 0, .5, 9)], 0, 'two', '花瓣'),
  ];
  const KEY = 'tessellation-works';
  const store = { all() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; } }, put(l) { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 12))); } catch (_) {} } };

  // 小縮圖
  function thumb(S, w, h, zoom) {
    const c = make('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.style.aspectRatio = w + '/' + h; const x = c.getContext('2d'); x.scale(d, d);
    D.art(x, w, h, { x: 0, y: 0, s: w / (zoom || S.zoom) }, S, { lw: 1.4 }); return c;
  }

  // 大家的作品：只送作品名稱和圖案，不送班級座號姓名
  const hideName = X.hideName;
  const WAIT = 'tessellation-send';
  const Gallery = {
    async send(w) { // 先記下來再送，沒送成功的下次打開會補送
      const q = this.queue().filter((x) => x.id !== w.id); q.push(w); this.queue(q); await this.flush();
    },
    queue(q) { try { if (q) localStorage.setItem(WAIT, JSON.stringify(q.slice(-8))); return JSON.parse(localStorage.getItem(WAIT) || '[]'); } catch (_) { return q || []; } },
    async flush() {
      if (!root.GALLERY_API) return;
      for (const w of this.queue()) try { const r = await (await fetch(root.GALLERY_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(w), keepalive: true })).json(); if (r.ok) this.queue(this.queue().filter((x) => x.id !== w.id || x.code !== w.code)); } catch (_) {}
    },
    async load() { if (!root.GALLERY_API) return null; try { return (await (await fetch(root.GALLERY_API)).json()).works || []; } catch (_) { return null; } },
  };
  function show(list, i) { // 看大圖，可以往前往後翻
    const box = make('div', 'saveBox'), card = make('div'), cv = make('canvas'), name = make('p', 'bigName'), row = make('div'), prev = make('button', 'btn', '上一張'), no = make('button', 'btn', '關閉'), next = make('button', 'btn main', '下一張');
    const draw = () => { const w = list[i], d = 2, W = 720, H = 480; cv.width = W * d; cv.height = H * d; const x = cv.getContext('2d'); x.scale(d, d); D.art(x, W, H, { x: 0, y: 0, s: W / w.S.zoom }, w.S, { lw: 2.4 }); name.textContent = w.title; name.append(make('small', '', G.RULES[w.S.rule].name)); };
    const step = (k) => { i = (i + k + list.length) % list.length; draw(); }, key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); };
    const close = () => { box.remove(); removeEventListener('keydown', key); removeEventListener('hashchange', close); };
    prev.onclick = () => step(-1); next.onclick = () => step(1); no.onclick = close; box.onclick = (e) => { if (e.target === box) close(); }; addEventListener('keydown', key); addEventListener('hashchange', close);
    prev.disabled = next.disabled = list.length < 2; row.append(prev, no, next); card.append(cv, name, row); box.append(card); document.body.append(box); draw();
  }

  class Studio {
    constructor(given) {
      this.pen = { c: 13, w: .03, tool: 'pen', stamp: 0 }; this.color = 0; this.hist = []; this.redoList = []; this.who = { cls: '', seat: '', name: '' }; this.shapeTool = 'drag'; this.size = 7.5;
      const me = this;
      this.stage = new D.Stage(el('studioCv'), {
        draw(c, W, H) { me.draw(c, W, H); }, down(w, p) { me.on('down', w, p); }, move(w, p) { me.on('move', w, p); }, up(w, p) { me.on('up', w, p); }, fit() { me.zoom(); },
      });
      document.querySelectorAll('#stSteps button').forEach((b) => { b.onclick = () => this.go(+b.dataset.n); });
      el('stUndo').onclick = () => this.undo(); el('stNext').onclick = () => this.go(this.n + 1); el('stPrev').onclick = () => this.go(this.n - 1);
      if (given) { this.S = given; this.id = Date.now(); this.go(4); } else this.go(1);
    }
    destroy() { this.keep(true); this.stage.destroy(); const c = el('studioCv'); c.replaceWith(c.cloneNode()); }
    get g() { return G.make(this.S.rule, this.S.shape); }
    load(S) { this.S = JSON.parse(JSON.stringify(S)); delete this.S.name; this.hist = []; this.id = Date.now(); this.sel = null; }

    snap() { this.hist.push(JSON.stringify(this.S)); if (this.hist.length > 60) this.hist.shift(); this.btns(); }
    undo() { const s = this.hist.pop(); if (!s) return; const { title, share } = this.S; this.S = JSON.parse(s); this.S.title = title; if (share) this.S.share = share; this.sel = null; this.tray(); this.changed(); }
    btns() { el('stUndo').disabled = !this.hist.length || this.n === 5 || this.n === 1; }
    changed() { this.btns(); this.stage.draw(); clearTimeout(this.tm); this.tm = setTimeout(() => this.keep(), 700); }
    keep() { if (!this.S || !this.id || (!this.hist.length && !this.kept)) return; this.kept = true; const l = store.all().filter((w) => w.id !== this.id); l.unshift({ id: this.id, S: this.S }); store.put(l); }

    go(n) {
      if (n > 1 && !this.S) return; if (n < 1 || n > 5) return; this.n = n; this.sel = null;
      document.querySelectorAll('#stSteps button').forEach((b) => { b.setAttribute('aria-current', String(+b.dataset.n === n)); b.disabled = !this.S && +b.dataset.n > 1; });
      el('studio').dataset.n = n; el('stPick').hidden = n !== 1; el('stDone').hidden = n !== 5; el('stNav').hidden = n === 1;
      el('stNext').hidden = n === 5; el('stPrev').disabled = n === 1;
      if (n === 1) this.pick(); if (n === 5) this.done(); this.tray(); this.btns(); this.zoom(); this.stage.fit();
    }
    zoom() {
      const s = this.stage; if (!s || !s.W || !this.S) return; const m = Math.min(s.W, s.H), r = this.g.r;
      if (this.n === 2) s.view = { x: 0, y: 0, s: m * .5 / (r * 1.55) }; else if (this.n === 3) s.view = { x: 0, y: 0, s: m * .5 / (r * 1.22) }; else s.view = { x: 0, y: 0, s: s.W / this.S.zoom };
    }

    // ---- 1 選規則 ----
    pick() {
      const box = el('stPick'); box.innerHTML = ''; box.scrollTop = 0;
      const sec = (t) => { const s = make('section'); s.append(make('h2', '', t)); box.append(s); return s; };
      const works = store.all();
      const a = sec('從空白開始'), row = make('div', 'rules'); a.append(row);
      const free = { move: { square: [[[.5, -.2]], [[.5, .2]]], rect: [[[.5, -.16]], [[.5, .16]]], slant: [[[.5, -.18]], [[.5, .16]]], hex: [[[.5, -.2]], [[.5, .2]], [[.5, -.2]]] }, quarter: { square: [[[.5, .26]], [[.5, .26]]] }, half: { square: [[[.25, .17]], [[.25, .17]], [[.25, .17]], [[.25, .17]]], slant: [[[.25, .15]], [[.25, .15]], [[.25, .15]], [[.25, .15]]], tri: [[[.25, .15]], [[.25, .15]], [[.25, .15]]] }, third: { hex: [[[.5, .25]], [[.5, .25]], [[.5, .25]]] }, sixth: { tri: [[[.5, .18]], [[.25, .14]]] } };
      Object.entries(G.RULES).forEach(([r, R], ri) => R.shapes.forEach((s) => {
        const b = make('button', 'rule'); const P = Object.assign(fresh(r, s), { free: free[r][s], pal: 0, pattern: 'two' }); b.append(thumb(P, 200, 130, 3.6)); const t = make('span', '', R.name); t.append(make('small', '', G.SHAPES[s].name)); b.append(t);
        b.onclick = () => { this.load(fresh(r, s)); this.kept = false; this.go(2); }; row.append(b);
      }));
      const c = sec('從範例改起'), r2 = make('div', 'rules'); c.append(r2);
      SAMPLES.forEach((S) => { const b = make('button', 'rule'); b.append(thumb(S, 200, 130)); const t = make('span', '', S.name); t.append(make('small', '', G.RULES[S.rule].name)); b.append(t); b.onclick = () => { this.load(S); this.kept = false; this.go(2); }; r2.append(b); });
      const d = sec('接著畫'), r3 = make('div', 'rules'); d.append(r3);
      const up = make('button', 'rule open'); up.append(make('b', '', '打開作品卡'), make('small', '', '選一張存過的作品卡圖片')); up.onclick = () => el('stFile').click(); r3.append(up);
      el('stFile').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const S = await X.open(f).catch(() => null); if (!S) return root.toast('這張圖片找不到作品，請選有 QR code 的作品卡。'); this.load(S); this.kept = false; this.go(4); };
      works.forEach((w) => {
        let pic; try { pic = thumb(w.S, 200, 130); } catch (_) { return; }
        const wrap = make('div', 'work'), b = make('button', 'rule'); b.append(pic); const t = make('span', '', w.S.title || '未命名'); const dt = new Date(w.id); t.append(make('small', '', `${dt.getMonth() + 1}/${dt.getDate()} ${dt.getHours()}:${String(dt.getMinutes()).padStart(2, '0')}`)); b.append(t);
        b.onclick = () => { this.load(w.S); this.S.title = w.S.title; this.id = w.id; this.kept = true; this.go(4); };
        const x = make('button', 'del', '刪除'); x.onclick = () => { if (x.dataset.sure) { store.put(store.all().filter((q) => q.id !== w.id)); if (this.id === w.id) { this.id = Date.now(); this.kept = false; this.hist = []; } wrap.remove(); } else { x.dataset.sure = 1; x.textContent = '確定刪除'; setTimeout(() => { delete x.dataset.sure; x.textContent = '刪除'; }, 2500); } };
        wrap.append(b, x); r3.append(wrap);
      });
      const e = sec('大家的作品'), bar = make('div', 'group'), r4 = make('div', 'rules'); e.classList.add('all'); e.hidden = true; box.insertBefore(e, d); const again = make('button', 'chip', '更新'); bar.append(e.firstChild, again); e.append(bar, r4);
      again.onclick = async () => { again.disabled = true; if (!await this.everyone(e, r4)) root.toast('現在讀不到作品，等一下再按一次。'); again.disabled = false; }; Gallery.flush().then(() => this.everyone(e, r4));
    }

    async everyone(sec, row) {
      const list = await Gallery.load(); if (!list) return false; row.innerHTML = '';
      const ok = list.map((w) => ({ title: String(w.title || '未命名').slice(0, 16), S: X.decode(String(w.code)) })).filter((w) => w.S);
      ok.forEach((w, i) => { let pic; try { pic = thumb(w.S, 200, 130); } catch (_) { return; } const b = make('button', 'rule'); b.append(pic); const t = make('span', '', w.title); t.append(make('small', '', G.RULES[w.S.rule].name)); b.append(t); b.onclick = () => show(ok, i); row.append(b); });
      sec.hidden = !ok.length; return true;
    }

    // ---- 工具列 ----
    tray() {
      const box = el('stTray'); box.innerHTML = ''; el('stEdit').innerHTML = ''; el('stEdit').hidden = true; const n = this.n; el('stTip').textContent = '';
      const group = (cls) => { const d = make('div', 'group ' + (cls || '')); box.append(d); return d; };
      const seg = (parent, list, cur, fn) => list.forEach(([t, v]) => { const b = make('button', 'chip', t); b.setAttribute('aria-pressed', String(v === cur)); b.onclick = () => { fn(v); this.tray(); this.changed(); }; parent.append(b); });
      if (n === 2) {
        seg(group(), [['拉一拉', 'drag'], ['用畫的', 'draw']], this.shapeTool, (v) => { this.shapeTool = v; this.sel = null; });
        seg(group(), [['直線', 'sharp'], ['曲線', 'smooth']], this.S.style, (v) => { const old = this.S.style; if (old === v) return; this.snap(); this.S.style = v; if (G.crosses(G.outline(this.g, this.S))) { this.S.style = old; this.hist.pop(); root.toast('換成這種線會打結，先把點拉開一點。'); } });
        const d = group(), del = make('button', 'chip', '刪掉這個點'); del.disabled = !this.sel; del.onclick = () => { this.snap(); const o = this.S.free[this.sel[0]].slice(); this.S.free[this.sel[0]].splice(this.sel[1], 1); if (G.crosses(G.outline(this.g, this.S))) { this.S.free[this.sel[0]] = o; this.hist.pop(); root.toast('刪掉會打結，先把旁邊的點拉開。'); } this.sel = null; this.tray(); this.changed(); }; d.append(del);
        const rs = make('button', 'chip', '重來'); rs.onclick = () => { this.snap(); this.S.free = this.g.free.map(() => []); this.S.strokes = []; this.S.stamps = []; this.tray(); this.changed(); }; d.append(rs);
        el('stTip').textContent = this.shapeTool === 'drag' ? '按住紙片的邊，往外拉或往裡推。' : '沿著一條邊，從一個角畫到另一個角。';
      } else if (n === 3) {
        const cur = this.pen; seg(group(), [['畫筆', 'pen'], ['貼紙', 'stamp'], ['擦掉', 'erase']], cur.tool, (v) => { cur.tool = v; this.sel = null; });
        if (cur.tool === 'pen') { const w = group(); [[.018, .35], [.035, .6], [.07, 1]].forEach(([v, k], i) => { const b = make('button', 'chip nib'); b.setAttribute('aria-label', ['細', '中', '粗'][i]); b.setAttribute('aria-pressed', String(cur.w === v || (i === 0 && cur.w === .03 && (cur.w = v)))); const o = make('i'); o.style.width = o.style.height = k + 'em'; b.append(o); b.onclick = () => { cur.w = v; this.tray(); }; w.append(b); }); }
        if (cur.tool === 'stamp') {
          const w = group('stamps'); D.STAMPS.forEach((s, k) => { const b = make('button', 'stamp'); b.setAttribute('aria-label', s.name); b.setAttribute('aria-pressed', String(k === cur.stamp)); const c = make('canvas'); c.width = c.height = 88; const x = c.getContext('2d'); x.translate(44, 44); x.scale(56, 56); s.d(x, D.PENS[cur.c === 12 ? 7 : cur.c]); b.append(c); b.onclick = () => { cur.stamp = k; this.sel = null; this.tray(); }; w.append(b); });
          if (this.sel != null) { const e = el('stEdit'), s = this.S.stamps[this.sel]; e.hidden = false; [['變大', () => { s.s = Math.min(1.2, s.s * 1.18); }], ['變小', () => { s.s = Math.max(.08, s.s / 1.18); }], ['轉一轉', () => { s.r = (s.r || 0) + Math.PI / 12; if (s.r > Math.PI) s.r -= 2 * Math.PI; }], ['拿掉', () => { this.S.stamps.splice(this.sel, 1); this.sel = null; }]].forEach(([t, f]) => { const b = make('button', 'chip', t); b.onclick = () => { this.snap(); f(); this.changed(); if (this.sel == null) this.tray(); }; e.append(b); }); }
        }
        if (cur.tool !== 'erase') this.pens(group('pens'), cur.c, (c) => { cur.c = c; if (cur.tool === 'stamp' && this.sel != null) { this.snap(); this.S.stamps[this.sel].c = c; this.changed(); } this.tray(); });
        el('stTip').textContent = { pen: '畫在中間這片上，每一片都會跟著有。', stamp: '點紙片貼上貼紙，拖一拖可以移動。', erase: '點一下要擦掉的線或貼紙。' }[cur.tool];
      } else if (n === 4) {
        const p = group('pals'); D.PALS.forEach((q, i) => { const b = make('button', 'pal'); b.setAttribute('aria-label', q.name); b.setAttribute('aria-pressed', String(i === this.S.pal && this.S.pattern !== 'none')); q.c.forEach((c) => { const s = make('i'); s.style.background = c; b.append(s); }); b.onclick = () => { this.snap(); this.S.pal = i; if (this.S.pattern === 'none') this.S.pattern = 'mix'; this.tray(); this.changed(); }; p.append(b); });
        seg(group(), [['五色', 'mix'], ['交錯', 'two'], ['一排一色', 'row'], ['空白', 'none']], this.S.pattern, (v) => { this.snap(); this.S.pattern = v; if (v === 'none') this.S.paint = {}; });
        const z = group(); [['－', 1], ['＋', -1]].forEach(([t, d]) => { const b = make('button', 'chip sq', t); b.setAttribute('aria-label', d > 0 ? '紙片變小' : '紙片變大'); const i = X.ZOOM.indexOf(this.S.zoom) + d; b.disabled = !X.ZOOM[i]; b.onclick = () => { this.S.zoom = X.ZOOM[i]; this.zoom(); this.tray(); this.changed(); }; z.append(b); });
        const o = make('button', 'chip', '黑線'); o.setAttribute('aria-pressed', String(this.S.line)); o.onclick = () => { this.snap(); this.S.line = !this.S.line; this.tray(); this.changed(); }; z.append(o);
        this.pens(group('pens'), this.color, (c) => { this.color = c; this.tray(); }); el('stTip').textContent = '選一枝色筆，點紙片就能換顏色。';
      }
      this.btns();
    }
    pens(box, cur, fn) { D.PENS.forEach((c, i) => { const b = make('button', 'pen'); b.style.setProperty('--c', c); b.setAttribute('aria-label', D.PEN_NAMES[i]); b.setAttribute('aria-pressed', String(i === cur)); b.onclick = () => fn(i); box.append(b); }); }

    // ---- 觸控 ----
    on(ev, w, p) { const f = this[{ 2: 'shape', 3: 'deco', 4: 'paintAt' }[this.n] + '_' + ev]; if (f) f.call(this, w, p); }
    // 每條邊上的控制點（含對邊跟著動的那一份）
    handles() {
      const g = this.g, out = []; g.edges.forEach((e, k) => { const f = this.S.free[e.f]; f.forEach((q, i) => { out.push({ k, f: e.f, i, p: G.app(e.M, G.toXY(g.free[e.f], q)), main: !e.rev }); if (e.self) out.push({ k, f: e.f, i, p: G.app(e.M, G.toXY(g.free[e.f], [1 - q[0], -q[1]])), flip: true }); }); }); return out;
    }
    toFree(k, w, flip) { const g = this.g, e = g.edges[k], q = G.toTH(g.free[e.f], G.app(G.inv(e.M), w)); return flip ? [1 - q[0], -q[1]] : q; }
    near(w) { // 離手指最近的邊
      const g = this.g; let m = 1e9, r = null;
      g.edges.forEach((e, k) => { const a = G.edgePts(g, this.S, k); for (let i = 0; i < a.length - 1; i++) { const q = G.toTH([a[i], a[i + 1]], w), t = Math.max(0, Math.min(1, q[0])), c = [a[i][0] + (a[i + 1][0] - a[i][0]) * t, a[i][1] + (a[i + 1][1] - a[i][1]) * t], d = G.len(G.sub(c, w)); if (d < m) { m = d; r = { k, d, at: c }; } } }); return r;
    }
    shape_down(w) {
      const R = this.stage.rem / this.stage.view.s; this.hold = null;
      if (this.shapeTool === 'draw') { const n = this.near(w); if (n && n.d < R * 4) this.trace = { k: n.k, pts: [w] }; return; }
      const h = this.handles().map((q) => ({ ...q, d: G.len(G.sub(q.p, w)) })).sort((a, b) => a.d - b.d)[0];
      if (h && h.d < R * 1.9) { this.snap(); this.hold = h; }
      else {
        const n = this.near(w); if (!n || n.d > R * 2.6) { if (this.sel) { this.sel = null; this.tray(); } return; }
        const e = this.g.edges[n.k]; let q = this.toFree(n.k, n.at); const flip = !!(e.self && q[0] > .5); if (flip) q = [1 - q[0], -q[1]];
        const f = this.S.free[e.f]; if (f.length >= 8) return root.toast('這條邊的點已經很多了，拖動原本的點試試。'); this.snap();
        let i = 0; const line = [[0, 0], ...f, [e.self ? .5 : 1, 0]]; let best = 1e9; // 插在最近的那一段
        for (let k = 0; k < line.length - 1; k++) { const t = G.toTH([line[k], line[k + 1]], q), u = Math.max(0, Math.min(1, t[0])), c = [line[k][0] + (line[k + 1][0] - line[k][0]) * u, line[k][1] + (line[k + 1][1] - line[k][1]) * u], d = G.len(G.sub(c, q)); if (d < best) { best = d; i = k; } }
        f.splice(i, 0, q); this.hold = { k: n.k, f: e.f, i, flip };
      }
      this.sel = [this.hold.f, this.hold.i]; this.tray(); this.changed();
    }
    shape_move(w) {
      if (this.trace) { this.trace.pts.push(w); return; } const h = this.hold; if (!h) return;
      let q = this.toFree(h.k, w, h.flip); const e = this.g.edges[h.k], c = (x, a, b) => Math.max(a, Math.min(b, x)); q = [c(q[0], e.self ? -.3 : -.4, e.self ? .75 : 1.4), c(q[1], -.7, .7)];
      const f = this.S.free[h.f], old = f[h.i];
      for (let k = 1; k > .05; k *= .5) { f[h.i] = [old[0] + (q[0] - old[0]) * k, old[1] + (q[1] - old[1]) * k]; if (!G.crosses(G.outline(this.g, this.S))) return; } f[h.i] = old;
    }
    shape_up() {
      if (this.trace) {
        const { k, pts } = this.trace; this.trace = null; const e = this.g.edges[k]; let q = pts.map((p) => this.toFree(k, p)); if (q.length < 4) return this.stage.draw();
        if (q[0][0] > q[q.length - 1][0]) q.reverse();
        if (e.self) { const a = q.filter((p) => p[0] <= .5), b = q.filter((p) => p[0] > .5); q = a.length >= b.length ? a : b.map((p) => [1 - p[0], -p[1]]).reverse(); }
        const top = e.self ? .47 : .96; q = q.filter((p) => p[0] > (e.self ? .03 : .04) && p[0] < top); if (!q.length) return root.toast('畫長一點，從角到角。');
        let eps = .012, r; do { r = q.length > 1 ? G.simplify(q, eps) : q; eps *= 1.4; } while (r.length > 8);
        const old = this.S.free[e.f]; this.snap(); this.S.free[e.f] = r; if (G.crosses(G.outline(this.g, this.S))) { this.S.free[e.f] = old; this.hist.pop(); root.toast('線打結了，再畫一次。'); }
        return this.changed();
      }
      if (this.hold) { this.hold = null; this.changed(); }
    }
    deco_down(w) {
      const S = this.S, t = this.pen, R = this.stage.rem / this.stage.view.s, inside = G.inside(G.outline(this.g, S), w); this.cur = null; this.drag = null;
      if (t.tool === 'pen') { this.wait = !inside; if (!inside) return; if (S.strokes.length >= 80) return root.toast('已經畫很多筆了，先擦掉幾筆再畫。'); this.snap(); this.cur = { c: t.c, w: t.w, p: [w] }; S.strokes.push(this.cur); return; }
      const hit = S.stamps.map((s, i) => ({ i, d: Math.hypot(s.x - w[0], s.y - w[1]) / Math.max(s.s * .55, R * 1.3) })).filter((q) => q.d < 1).sort((a, b) => a.d - b.d)[0];
      if (t.tool === 'erase') { this.wipe(w, hit); this.erasing = true; return; }
      if (hit) { this.snap(); this.sel = hit.i; const s = S.stamps[hit.i]; this.drag = [w[0] - s.x, w[1] - s.y]; }
      else if (inside) { if (S.stamps.length >= 24) return root.toast('貼紙貼滿了，先拿掉幾張再貼。'); this.snap(); S.stamps.push({ k: t.stamp, x: w[0], y: w[1], s: t.stamp === 4 ? .42 : .24, r: 0, c: t.c === 12 ? 7 : t.c }); this.sel = S.stamps.length - 1; this.drag = [0, 0]; } else this.sel = null;
      this.tray();
    }
    wipe(w, hit) {
      const S = this.S, R = this.stage.rem / this.stage.view.s; if (hit) { this.snap(); S.stamps.splice(hit.i, 1); return this.changed(); }
      for (let i = S.strokes.length - 1; i >= 0; i--) { const s = S.strokes[i]; if (s.p.some((p, k) => { const n = s.p[k + 1] || p, q = n === p ? [0, 0] : G.toTH([p, n], w), t = Math.max(0, Math.min(1, q[0])); return Math.hypot(p[0] + (n[0] - p[0]) * t - w[0], p[1] + (n[1] - p[1]) * t - w[1]) < s.w / 2 + R * .7; })) { this.snap(); S.strokes.splice(i, 1); return this.changed(); } }
    }
    deco_move(w) {
      if (this.wait) return this.deco_down(w);
      if (this.cur) { const p = this.cur.p, L = p[p.length - 1]; if (Math.hypot(L[0] - w[0], L[1] - w[1]) > .008) { p.push([Math.max(-1, Math.min(1.5, w[0])), Math.max(-1, Math.min(1.5, w[1]))]); delete this.cur._p; } }
      else if (this.drag && this.sel != null) { const s = this.S.stamps[this.sel]; s.x = Math.max(-.95, Math.min(.95, w[0] - this.drag[0])); s.y = Math.max(-.95, Math.min(.95, w[1] - this.drag[1])); }
      else if (this.erasing) this.wipe(w);
    }
    deco_up() { this.wait = false; if (this.cur) { this.cur.p = G.simplify(this.cur.p, .004); delete this.cur._p; this.cur = null; } this.drag = null; this.erasing = false; this.changed(); }
    paintAt_down(w) { this.snap(); this.painted = false; this.dab(w); if (!this.painted) this.hist.pop(); this.btns(); }
    paintAt_move(w) { if (this.painted !== null) this.dab(w); }
    paintAt_up() { this.painted = null; this.changed(); }
    dab(w) {
      const g = this.g, out = this.outNow || (this.outNow = G.outline(g, this.S)); const t = G.tiles(g, [w[0], w[1], w[0], w[1]]).find((q) => G.inside(out, G.app(G.inv(q.M), w))); this.outNow = null;
      if (t && this.S.paint[t.key] !== this.color) { this.S.paint[t.key] = this.color; this.painted = true; this.stage.draw(); }
    }

    // ---- 畫面 ----
    draw(c, W, H) {
      if (!this.S || this.n === 1 || !this.stage) return D.mat(c, W, H);
      const S = this.S, v = this.stage.view, rem = this.stage.rem;
      if (this.n >= 4) { D.art(c, W, H, v, S, { lw: 2.4 }); return; }
      const g = this.g, P = D.path(G.outline(g, S)), u = 1 / v.s;
      D.art(c, W, H, v, S, { lw: 1.5, ink: 'rgba(36,55,58,.35)', fill: (t) => ['#F1F5F2', '#DCE8E4', '#E8EEDD'][G.tone(g, t, 'two', 5)], grain: false, decor: false });
      if (S.strokes.length || S.stamps.length) { c.save(); c.globalAlpha = .28; G.tiles(g, [v.x - W / 2 * u, v.y - H / 2 * u, v.x + W / 2 * u, v.y + H / 2 * u]).forEach((t) => { if (t.key === '0,0,0') return; c.save(); c.translate(W / 2, H / 2); c.scale(v.s, v.s); c.transform(...t.M); D.decor(c, S, P); c.restore(); }); c.restore(); }
      this.stage.inWorld((x) => {
        x.save(); x.shadowColor = 'rgba(36,55,58,.3)'; x.shadowBlur = 22 * this.stage.dpr; x.shadowOffsetY = 6 * this.stage.dpr; x.fillStyle = S.pattern === 'none' ? '#fff' : D.PALS[S.pal].c[0]; x.fill(P); x.restore();
        D.decor(x, S, P); x.strokeStyle = INK; x.lineWidth = 3.4 * u; x.lineJoin = 'round'; x.stroke(P);
      });
      if (this.n === 2) {
        g.P.forEach((p) => { const q = this.stage.screen(p); c.beginPath(); c.arc(q[0], q[1], rem * .24, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); });
        g.pivots.forEach((p) => { const q = this.stage.screen(p); c.beginPath(); c.arc(q[0], q[1], rem * .42, 0, 7); c.fillStyle = '#D8453B'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.beginPath(); c.arc(q[0], q[1], rem * .12, 0, 7); c.fillStyle = '#fff'; c.fill(); });
        if (this.shapeTool === 'drag') {
          const H1 = this.handles(); H1.forEach((h) => { const q = this.stage.screen(h.p), on = this.sel && this.sel[0] === h.f && this.sel[1] === h.i; c.beginPath(); c.arc(q[0], q[1], rem * (on ? .62 : .48), 0, 7); c.fillStyle = on ? '#D8453B' : '#F08E4A'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); });
          g.edges.forEach((e, k) => { if (S.free[e.f].length) return; const ed = g.free[e.f]; (e.self ? [.25, .75] : [.5]).forEach((t) => { const q = this.stage.screen(G.app(e.M, G.toXY(ed, [t, 0]))); c.beginPath(); c.arc(q[0], q[1], rem * .46, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#F08E4A'; c.stroke(); }); });
        }
        if (this.trace) { c.beginPath(); this.trace.pts.forEach((p, i) => { const q = this.stage.screen(p); i ? c.lineTo(...q) : c.moveTo(...q); }); c.strokeStyle = '#F08E4A'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
      }
      if (this.n === 3 && this.pen.tool === 'stamp' && this.sel != null && S.stamps[this.sel]) { const s = S.stamps[this.sel], q = this.stage.screen([s.x, s.y]); c.beginPath(); c.arc(q[0], q[1], s.s * .62 * v.s + 6, 0, 7); c.setLineDash([7, 6]); c.lineWidth = 2.5; c.strokeStyle = '#2C5AA0'; c.stroke(); c.setLineDash([]); }
    }

    // ---- 5 收作品 ----
    done() {
      X.ready(); el('stShare').hidden = !root.GALLERY_API;
      const f = { stTitle: ['title', this.S], stCls: ['cls', this.who], stSeat: ['seat', this.who], stName: ['name', this.who] };
      Object.entries(f).forEach(([id, [k, o]]) => { el(id).value = o[k] || ''; el(id).oninput = (e) => { o[k] = e.target.value.trim(); if (k === 'title') { this.kept = true; this.changed(); } }; });
      const name = (t) => [this.who.cls, this.who.seat, this.who.name, this.S.title || '我的鑲嵌畫', t].filter(Boolean).join('_').replace(/[\\/:*?"<>|\s]+/g, '') ;
      const need = () => { const m = [['stCls', '班級'], ['stSeat', '座號'], ['stName', '姓名']].find(([id]) => !el(id).value.trim()); if (m) { root.toast('先填' + m[1] + '。'); el(m[0]).focus(); } return !m; };
      const busy = async (b, fn) => { b.disabled = true; try { await fn(); } catch (_) { root.toast('沒有存成功，再按一次試試。'); } b.disabled = false; };
      el('stCard').onclick = (e) => { if (need()) busy(e.currentTarget, async () => { this.kept = true; this.keep(); const c = await X.card(this.S, this.who); if (!c.whole) root.toast('花紋很多，QR code 只記得形狀和貼紙。要找回全部花紋，請用「打開作品卡」。'); await X.save(c.blob, name() + '.png'); }); };
      el('stSend').onclick = () => { if (!root.GALLERY_API) return; if (!this.S.share) this.S.share = Array.from({ length: 16 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''); this.kept = true; this.keep(); Gallery.send({ id: this.S.share, title: hideName(this.S.title, this.who.name), code: X.encode(this.S, 2500).code }); };
      const mark = () => document.querySelectorAll('#stSize button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === this.size)));
      document.querySelectorAll('#stSize button').forEach((b) => { b.onclick = () => { this.size = +b.dataset.v; mark(); }; }); mark();
      document.querySelectorAll('[data-pdf]').forEach((b) => { b.onclick = () => { const k = b.dataset.pdf, o = { k8: [39, 27, 0, '描線稿8K'], a4: [29.7, 21, 0, '描線稿A4'], one: [21, 29.7, 1, '單片模板'] }[k]; if (o[2] && !need()) return; busy(b, () => X.save(X.pdf([{ S: this.S, w: o[0], h: o[1], unit: this.size, single: o[2], who: this.who }]), name(o[3]) + '.pdf')); }; });
    }
  }
  root.Studio = Studio; root.SAMPLES = SAMPLES; root.thumb = thumb;
})(window);
