/* 換頁、首頁動畫、瀏覽次數 */
(function (root) {
  'use strict';
  const G = root.G, D = root.D, el = (id) => document.getElementById(id);
  root.CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tm; root.toast = (t) => { const b = el('toast'); b.textContent = t; b.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => b.classList.remove('on'), 2800); };
  let now = null, raf = 0;
  root.go = (h) => { if (location.hash === '#' + h) route(); else location.hash = h; };

  function route() {
    const h = location.hash.slice(1); let page = ['move', 'turn', 'studio'].includes(h) ? h : 'home', given = null;
    if (h.startsWith('w=')) { given = root.X.decode(h.slice(2)); page = 'studio'; history.replaceState(null, '', location.pathname + '#studio'); }
    if (now) { now.destroy(); now = null; } cancelAnimationFrame(raf);
    el('home').hidden = page !== 'home'; el('lesson').hidden = page !== 'move' && page !== 'turn'; el('studio').hidden = page !== 'studio';
    document.title = { home: '鑲嵌畫室', move: '第1站 平移｜鑲嵌畫室', turn: '第2站 旋轉｜鑲嵌畫室', studio: '我的鑲嵌畫｜鑲嵌畫室' }[page];
    root.app = null;
    if (page === 'home') home();
    else if (page === 'studio') { now = new root.Studio(given); if (h.startsWith('w=') && !given) root.toast('這個 QR code 打不開，換一張作品卡試試。'); }
    else { el('lsTitle').innerHTML = page === 'move' ? '<small>第1站</small> 平移' : '<small>第2站</small> 旋轉'; now = new root.Lesson(page); }
    root.app = now;
  }

  // 首頁：整面紙片慢慢變形
  function home() {
    const cv = el('homeCv'), c = cv.getContext('2d'), S = { rule: 'move', shape: 'square', style: 'smooth', free: [[], []], strokes: [], stamps: [], pal: 0, pattern: 'mix', paint: {}, line: true };
    let last = 0;
    const frame = (t) => {
      raf = requestAnimationFrame(frame); if (t - last < 40 && last) return; last = t || 1;
      const W = innerWidth, H = innerHeight, d = Math.min(1.5, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const a = root.CALM ? 1 : t / 4200; S.free = [[[.28, .15 * Math.sin(a)], [.72, -.17 * Math.sin(a * .8 + 1)]], [[.3, .16 * Math.cos(a * .9)], [.7, .15 * Math.sin(a * .7 + 2)]]];
      c.setTransform(d, 0, 0, d, 0, 0); D.art(c, W, H, { x: 0, y: 0, s: Math.max(W, H) / 7.5 }, S, { lw: 2 }); if (root.CALM) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(frame);
    document.querySelectorAll('[data-pic]').forEach((p) => { if (p.dataset.ok) return; p.dataset.ok = 1; const d = 2; p.width = 340 * d; p.height = 200 * d; const x = p.getContext('2d'); x.scale(d, d); const Q = root.SAMPLES[+p.dataset.pic]; D.art(x, 340, 200, { x: 0, y: 0, s: 340 / 4 }, Q, { lw: 2 }); });
  }

  document.querySelectorAll('.full').forEach((b) => {
    if (!document.documentElement.requestFullscreen) { b.hidden = true; return; }
    b.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));
  });
  addEventListener('focusout', () => setTimeout(() => { if (!/INPUT/.test(document.activeElement.tagName)) scrollTo(0, 0); }, 60)); // 收起鍵盤後把畫面放回原位
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  // 用滑鼠時（投影）顯示點擊的位置
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; const r = document.createElement('i'); r.className = 'ring'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.append(r); setTimeout(() => r.remove(), 520); }, true);

  // 瀏覽次數（只在正式網站計數；同一次開啟只算一次，兩個服務都連不上就不顯示）
  (async () => {
    const show = (n) => { el('countN').textContent = Number(n).toLocaleString('zh-TW'); el('count').hidden = false; };
    let old = null; try { old = sessionStorage.getItem('visit-no'); } catch (_) {} if (old) return show(old);
    if (!/github\.io$/.test(location.hostname)) return;
    const ns = 'ericson1617-tessellation-paint';
    for (const [u, k] of [[`https://abacus.jasoncameron.dev/hit/${ns}/visits`, 'value'], [`https://api.counterapi.dev/v1/${ns}/visits/up`, 'count']]) {
      try { const n = (await (await fetch(u)).json())[k]; if (Number.isFinite(n)) { show(n); try { sessionStorage.setItem('visit-no', n); } catch (_) {} return; } } catch (_) {}
    }
  })();
  addEventListener('hashchange', route);
  const start = () => { route(); }; if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('20px Huninn', '鑲嵌'), new Promise((r) => setTimeout(r, 1500))]).then(start, start); else start();
})(window);
