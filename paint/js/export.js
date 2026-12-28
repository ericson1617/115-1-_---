/* 作品代碼（QR code）、作品卡 PNG、實際大小 PDF */
(function (root) {
  'use strict';
  const G = root.G, D = root.D;
  const RULE = ['move', 'quarter', 'half', 'third', 'sixth'], SHAPE = ['square', 'rect', 'slant', 'hex', 'tri'], PATTERN = ['mix', 'two', 'row', 'none'], ZOOM = [2.6, 4.2, 6.5, 9];
  const cl = (x, a, b) => Math.max(a, Math.min(b, Math.round(x)));

  function pack(S, eps, strokes, paint) {
    const o = [2, RULE.indexOf(S.rule), SHAPE.indexOf(S.shape), S.style === 'smooth' ? 1 : 0, S.pal, PATTERN.indexOf(S.pattern), Math.max(0, ZOOM.indexOf(S.zoom)), S.line === false ? 0 : 1];
    const u = (x) => cl((x + 1) * 100, 0, 255);
    S.free.forEach((f) => { o.push(f.length); f.forEach((q) => o.push(u(q[0]), u(q[1]))); });
    o.push(S.stamps.length); S.stamps.forEach((s) => o.push(s.k, u(s.x), u(s.y), cl(s.s * 100, 0, 255), cl((s.r || 0) / Math.PI * 100 + 100, 0, 255), s.c));
    const st = strokes ? S.strokes.map((s) => ({ ...s, p: G.simplify(s.p, eps) })) : [];
    o.push(st.length); st.forEach((s) => { const p = s.p.slice(0, 255); o.push(s.c, cl(s.w * 1000, 0, 255), p.length); p.forEach((q) => o.push(u(q[0]), u(q[1]))); });
    const ps = paint ? Object.entries(S.paint).slice(0, 250) : [];
    o.push(ps.length); ps.forEach(([k, c]) => { const [i, j, m] = k.split(',').map(Number); o.push(i + 128 & 255, j + 128 & 255, m * 16 + c); });
    return btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function encode(S, max) { // 太長時先簡化筆畫，再捨去單片上色，最後才捨去筆畫
    for (const [e, s, p] of [[.006, 1, 1], [.012, 1, 1], [.02, 1, 1], [.02, 1, 0], [.035, 1, 0], [.05, 1, 0], [0, 0, 1], [0, 0, 0]]) {
      const c = pack(S, e, s, p); if (!max || c.length <= max) return { code: c, full: !!s || !S.strokes.length };
    }
    return { code: pack(S, 0, 0, 0), full: false };
  }
  function decode(code) {
    try {
      const b = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); let i = 0;
      const n = () => { if (i >= b.length) throw 0; return b[i++]; }, u = () => n() / 100 - 1;
      if (n() !== 2) return null;
      const S = { rule: RULE[n()], shape: SHAPE[n()], style: n() ? 'smooth' : 'sharp', pal: n(), pattern: PATTERN[n()], zoom: ZOOM[n()], line: !!n(), free: [], strokes: [], stamps: [], paint: {}, title: '' };
      if (!G.RULES[S.rule] || !G.RULES[S.rule].shapes.includes(S.shape) || !D.PALS[S.pal] || !S.pattern || !S.zoom) return null;
      G.make(S.rule, S.shape).free.forEach(() => { const f = []; for (let k = n(); k > 0; k--) f.push([u(), u()]); S.free.push(f); });
      for (let k = n(); k > 0; k--) { const s = { k: n(), x: u(), y: u(), s: n() / 100, r: (n() - 100) / 100 * Math.PI, c: n() }; if (D.STAMPS[s.k] && D.PENS[s.c]) S.stamps.push(s); }
      for (let k = n(); k > 0; k--) { const s = { c: n(), w: n() / 1000, p: [] }; for (let m = n(); m > 0; m--) s.p.push([u(), u()]); if (D.PENS[s.c] && s.p.length) S.strokes.push(s); }
      for (let k = n(); k > 0; k--) { const a = n() - 128, c = n() - 128, m = n(); if (D.PENS[m & 15]) S.paint[[a, c, m >> 4].join()] = m & 15; }
      return S;
    } catch (_) { return null; }
  }
  const link = (code) => location.origin + location.pathname + '#w=' + code;

  const libs = {};
  const lib = (src) => libs[src] || (libs[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }));

  function drawQR(ctx, text, x, y, size) {
    const q = root.qrcode(0, 'L'); q.addData(text); q.make(); const n = q.getModuleCount(), m = Math.max(1, Math.floor(size / (n + 8))), off = Math.floor((size - n * m) / 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size); ctx.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x + off + c * m, y + off + r * m, m, m);
  }
  async function card(S, who) {
    await lib('js/vendor/qrcode.js'); if (document.fonts) await document.fonts.load('40px Huninn', '鑲嵌');
    const W = 2400, H = 1920, foot = 620, m = 60, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.save(); x.translate(m, m); x.beginPath(); x.rect(0, 0, W - 2 * m, H - foot - m); x.clip();
    D.art(x, W - 2 * m, H - foot - m, { x: 0, y: 0, s: (W - 2 * m) / S.zoom }, S, { lw: 5, grainK: 2 }); x.restore();
    const F = 'Huninn, "PingFang TC", "Microsoft JhengHei", sans-serif', y = H - foot;
    x.fillStyle = D.INK; x.textBaseline = 'alphabetic';
    const fitT = (t, size, max) => { do { x.font = `${size}px ${F}`; size -= 4; } while (x.measureText(t).width > max && size > 30); };
    fitT(S.title || '我的鑲嵌畫', 120, 1700); x.fillText(S.title || '我的鑲嵌畫', m, y + 190);
    const line = whoLine(who); fitT(line || ' ', 66, 1700); x.fillText(line, m, y + 315);
    x.fillStyle = '#5E7376'; x.font = `50px ${F}`; x.fillText(`${G.RULES[S.rule].name}鑲嵌　從${G.SHAPES[S.shape].name}開始`, m, y + 420);
    const { code, full: whole } = encode(S, 640); drawQR(x, link(code), W - m - 590, y + 15, 590);
    const full = encode(S).code, blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    return { whole, blob: new Blob([embed(new Uint8Array(await blob.arrayBuffer()), 'tessellation', full + '|' + encodeURIComponent(JSON.stringify({ ...who, title: S.title, share: S.share })))], { type: 'image/png' }) };
  }
  // 完整作品也寫在 PNG 裡，直接開原檔時一筆都不會少
  let T = null;
  const crc = (a) => { if (!T) T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); let c = -1; a.forEach((b) => { c = T[(c ^ b) & 255] ^ (c >>> 8); }); return (c ^ -1) >>> 0; };
  function embed(png, key, text) {
    const body = new TextEncoder().encode('tEXt' + key + '\0' + text), out = new Uint8Array(png.length + body.length + 8), v = new DataView(out.buffer), at = 33;
    out.set(png.subarray(0, at)); v.setUint32(at, body.length - 4); out.set(body, at + 4); v.setUint32(at + 4 + body.length, crc(body)); out.set(png.subarray(at), at + 8 + body.length); return out;
  }
  function extract(a) {
    if (a[0] !== 137 || a[1] !== 80) return null; const v = new DataView(a.buffer, a.byteOffset, a.length); let i = 8;
    while (i + 8 < a.length) { const n = v.getUint32(i), t = String.fromCharCode(...a.subarray(i + 4, i + 8)); if (t === 'tEXt') { const s = new TextDecoder().decode(a.subarray(i + 8, i + 8 + n)); if (s.startsWith('tessellation\0')) return s.slice(13); } if (t === 'IDAT') return null; i += 12 + n; }
    return null;
  }
  async function open(file) {
    const raw = extract(new Uint8Array(await file.arrayBuffer())); if (raw) { const [code, meta] = raw.split('|'), S = decode(code); if (S) { try { const m = JSON.parse(decodeURIComponent(meta)); S.title = String(m.title || '').slice(0, 16); if (/^[a-z0-9]{12,24}$/.test(m.share || '')) S.share = m.share; Object.defineProperty(S, 'who', { value: m }); } catch (_) {} return S; } }
    await lib('js/vendor/jsQR.js'); const url = URL.createObjectURL(file), im = new Image();
    try { await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    for (const crop of [1, 0]) for (const max of [1100, 1700]) { // 先找右下角，再找整張
      const w = im.width * (crop ? .32 : 1), h = im.height * (crop ? .4 : 1), k = Math.min(crop ? 2 : 1, max / Math.max(w, h)); c.width = w * k; c.height = h * k;
      x.drawImage(im, im.width - w, im.height - h, w, h, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), q = root.jsQR(d.data, c.width, c.height);
      if (q) { const m = q.data.split('#w=')[1]; const S = m && decode(m); if (S) return S; }
    }
    return null;
  }

  // PDF：外框線、實際大小；list 每一項是一頁 {S, w, h（公分）, unit（一單位幾公分）, single, who}
  function pdf(list) {
    const pt = 72 / 2.54, f = (n) => n.toFixed(2), enc = new TextEncoder(), parts = [], pos = []; let size = 0;
    const put = (d) => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); size += u.length; };
    const obj = (n, body, bin) => { pos[n] = size; put(`${n} 0 obj`); put(body); if (bin) { put('stream\n'); put(bin); put('\nendstream'); } put('\nendobj\n'); };
    put('%PDF-1.4\n');
    list.forEach((o, i) => {
      const S = o.S, W = o.w * pt, H = o.h * pt, k = o.unit * pt, g = G.make(S.rule, S.shape), out = G.outline(g, S), n = 3 + i * 3;
      let s = `${o.single ? 1.4 : .9} w 1 J 1 j 0.2 G\n`;
      const draw = (M, cx, cy) => { out.forEach((p, j) => { const q = G.app(M, p); s += `${f(W / 2 + (q[0] - cx) * k)} ${f(H / 2 - (q[1] - cy) * k)} ${j ? 'l' : 'm'}\n`; }); s += 'h S\n'; };
      const cap = o.single ? caption(S, o.who || {}) : null;
      if (o.single) {
        const xs = out.map((p) => p[0]), ys = out.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; draw(G.I, cx, cy);
        const r = 2.6, q = r * .5523; s += '0.2 g\n'; g.P.forEach((p) => { const x = W / 2 + (p[0] - cx) * k, y = H / 2 - (p[1] - cy) * k; s += `${f(x + r)} ${f(y)} m ${f(x + r)} ${f(y + q)} ${f(x + q)} ${f(y + r)} ${f(x)} ${f(y + r)} c ${f(x - q)} ${f(y + r)} ${f(x - r)} ${f(y + q)} ${f(x - r)} ${f(y)} c ${f(x - r)} ${f(y - q)} ${f(x - q)} ${f(y - r)} ${f(x)} ${f(y - r)} c ${f(x + q)} ${f(y - r)} ${f(x + r)} ${f(y - q)} ${f(x + r)} ${f(y)} c f\n`; });
        s += `q ${f(16 * pt)} 0 0 ${f(1.6 * pt)} ${f(1.8 * pt)} ${f(H - 3.2 * pt)} cm /T Do Q\n`;
      } else G.tiles(g, [-W / 2 / k, -H / 2 / k, W / 2 / k, H / 2 / k]).forEach((t) => draw(t.M, 0, 0));
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(W)} ${f(H)}]/Contents ${n + 1} 0 R/Resources<<${cap ? `/XObject<</T ${n + 2} 0 R>>` : ''}>>>>`);
      obj(n + 1, `<</Length ${s.length + 1}>>`, enc.encode(s + '\n'));
      if (cap) obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${cap.w}/Height ${cap.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${cap.data.length}>>`, cap.data); else obj(n + 2, 'null');
    });
    obj(1, '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>');
    obj(2, `<</Type/Pages/Kids[${list.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]/Count ${list.length}>>`);
    const N = 3 + list.length * 3, x = size; let t = `xref\n0 ${N}\n0000000000 65535 f \n`; for (let i = 1; i < N; i++) t += String(pos[i]).padStart(10, '0') + ' 00000 n \n';
    put(t + `trailer<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' });
  }
  const whoLine = (w) => [w.cls && w.cls + ' 班', w.seat && w.seat + ' 號', w.name].filter(Boolean).join('　');
  function caption(S, who) { // 姓名列畫成圖片放進 PDF，中文字才不會缺字
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1600; c.height = 160; x.fillStyle = '#fff'; x.fillRect(0, 0, 1600, 160); x.fillStyle = '#333'; x.textBaseline = 'middle';
    x.font = '68px Huninn, "PingFang TC", "Microsoft JhengHei", sans-serif'; x.fillText([whoLine(who), S.title].filter(Boolean).join('　'), 0, 80, 1600);
    return { w: 1600, h: 160, data: Uint8Array.from(atob(c.toDataURL('image/jpeg', .9).split(',')[1]), (q) => q.charCodeAt(0)) };
  }
  async function save(blob, name) {
    const ios = /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare) { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } return again(f, blob, name); } }
    down(blob, name);
  }
  // iPad 有時要再點一次才肯打開儲存選單：把作品秀出來，按一下就能存
  function again(f, blob, name) {
    const u = URL.createObjectURL(blob), box = document.createElement('div'); box.className = 'saveBox'; const card = document.createElement('div'); box.append(card);
    if (/^image/.test(blob.type)) { const im = new Image(); im.src = u; im.alt = '作品卡'; card.append(im); }
    const row = document.createElement('div'), go = document.createElement('button'), no = document.createElement('button'); row.append(no, go); card.append(row);
    go.type = no.type = 'button'; go.className = 'btn main'; go.textContent = '儲存'; no.className = 'btn'; no.textContent = '關閉';
    const close = () => { box.remove(); URL.revokeObjectURL(u); }; no.onclick = close;
    go.onclick = () => navigator.share({ files: [f] }).then(close, (e) => { if (e.name !== 'AbortError') { close(); down(blob, name); } });
    document.body.append(box);
  }
  function down(blob, name) {
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  const hideName = (t, name) => { t = t || ''; const n = (name || '').replace(/\s/g, ''); [n, n.length > 2 ? n.slice(1) : ''].forEach((q) => { if (q.length > 1) t = t.split(q).join('○'.repeat(q.length)); }); return t; };
  root.X = { hideName, ready: () => lib('js/vendor/qrcode.js').catch(() => { delete libs['js/vendor/qrcode.js']; }), encode, decode, link, card, open, pdf, save, ZOOM };
})(window);
