(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* a page opened from a link starts at the top; back, forward, and reload keep their place */
  const nav = performance.getEntriesByType('navigation')[0];
  if (!location.hash && (!nav || nav.type === 'navigate')) {
    let moved = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((n) => addEventListener(n, () => { moved = true; }, { once: true, passive: true }));
    const top = () => { if (!moved && scrollY) scrollTo({ top: 0, behavior: 'instant' }); };
    top(); addEventListener('load', top); setTimeout(top, 400);
  }

  /* menu */
  const btn = $('.menu-btn'), pop = $('.menu-pop');
  if (btn) {
    const open = (on, back = true) => {
      pop.hidden = !on; btn.setAttribute('aria-expanded', on);
      if (on) $('.menu-close').focus({ preventScroll: true }); else if (back) btn.focus({ preventScroll: true });
    };
    btn.onclick = () => open(true);
    $('.menu-close').onclick = () => open(false);
    pop.addEventListener('click', (e) => { if (e.target.closest('li a')) open(false, false); });
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target)) open(false, false); });
    document.addEventListener('keydown', (e) => {
      if (pop.hidden) return;
      if (e.key === 'Escape') open(false);
      if (e.key === 'Tab') {
        const f = $$('a,button', pop), a = document.activeElement;
        if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* where the reader is: menu items and step dots */
  const follow = (links, line, past) => {
    const list = links.map((a) => [a, document.getElementById(a.hash.slice(1))]).filter((p) => p[1]);
    if (!list.length) return () => {};
    return () => {
      let k = 0; const y = innerHeight * line;
      list.forEach((p, i) => { if (p[1].getBoundingClientRect().top <= y) k = i; });
      if (!past && scrollY + innerHeight >= document.documentElement.scrollHeight - 4) k = list.length - 1;
      list.forEach((p, i) => {
        if (i === k) p[0].setAttribute('aria-current', 'true'); else p[0].removeAttribute('aria-current');
      });
    };
  };
  const upd = [follow($$('.menu-pop li a'), 0.35, false), follow($$('.dots a'), 0.5, true)];
  let wait = 0;
  const onScroll = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; upd.forEach((f) => f()); }); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  /* home: loose marks and birds on the left settle into rows on the right; the cursor brings order around itself */
  const cv = $('.field canvas');
  if (cv) {
    const hero = $('.hero'), head = $('h1'), RH = 28, CW = 48, widths = [34, 30, 16, 14, 26, 22];
    let marks = [], W, H, d, c, q, A, pt = { x: -9999, y: -9999 }, raf = 0, seen = true;
    const build = () => {
      W = cv.offsetWidth; H = cv.offsetHeight; if (!W || !H) return;
      d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; c = cv.getContext('2d');
      const h = hero.getBoundingClientRect(), t = head.getBoundingClientRect(), b = btn.getBoundingClientRect();
      q = [t.left, t.top - h.top, t.right, t.bottom - h.top]; A = h.height - 314;
      const mx = b.left + b.width / 2, my = b.top + b.height / 2, cm = Math.round((mx + 8) / CW), rm = Math.floor((my - 12) / RH);
      let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const old = marks, sky = []; marks = [];
      for (let r = 0; r < H / RH + 1; r++) for (let k = 0; k < W / CW + 1; k++) {
        const gx = mx - 5 + (k - cm) * CW, gy = my + (r - rm) * RH, j = (((k - cm) % 6) + 9) % 6, p = Math.min(1, Math.max(0, (gx / W - 0.12) / 0.56)), ch = 1 - p * p * (3 - 2 * p);
        const a = rnd(), b2 = rnd(), e = rnd(), f = rnd(), g = rnd(), g2 = (g * 7919) % 1, i = marks.length;
        const bx = gx + (a - 0.5) * 190 * ch, by = gy + (b2 - 0.5) * 150 * ch;
        const bird = g2 < 0.5 && ch > 0.12 && e <= 0.86 && sky.every((z) => Math.hypot(z[0] - bx, (z[1] - by) * 1.5) > 62);
        if (bird) sky.push([bx, by]);
        marks.push({ gx, gy, ch, ox: (a - 0.5) * 190, oy: (b2 - 0.5) * 150, rot: (e - 0.5) * (bird ? 0.45 : 3), bird, w0: bird ? 20 + g * 22 : 6 + g * 34, fl: 3.4 + b2 * 2.2, w1: widths[j] * (0.7 + 0.3 * a), lime: ch < 0.08 ? j === 3 && f < 0.34 : f < 0.07, ph: a * 6.28, sp: 0.25 + b2 * 0.35, k: old[i] ? old[i].k : 0.55, skip: ch < 0.08 ? false : e > 0.86 });
      }
    };
    // full strength above the headline, then a long quiet tail under the case studies title
    const stops = [[0, 1], [70, 0.42], [315, 0.4], [490, 0.28], [700, 0]];
    const tail = (y) => {
      const u = y - A; if (u <= 0) return 1; if (u >= 700) return 0;
      for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const [x0, a0] = stops[i - 1], [x1, a1] = stops[i]; return a0 + (a1 - a0) * (u - x0) / (x1 - x0); }
    };
    const quiet = (x, y) => { const u = Math.hypot((x - (q[0] + q[2]) / 2) / ((q[2] - q[0]) * 0.92), (y - (q[1] + q[3]) / 2) / ((q[3] - q[1]) * 1.15)), v = Math.min(1, Math.max(0, (u - 0.3) / 0.7)); return 0.45 + 0.55 * v * v * (3 - 2 * v); };
    const soft = (x, y) => W < 760 ? 0 : Math.max(1 - Math.hypot(W - x, y) / 520, 1 - Math.hypot(W - x, A + 314 - y) / 520, 1 - Math.hypot(x, A + 314 - y) / 420) * 1.5;
    const draw = (t, still) => {
      if (!c) return; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); c.lineWidth = 3; c.lineCap = c.lineJoin = 'round';
      const s = t / 1000;
      for (const m of marks) {
        if (m.skip) continue;
        const near = Math.max(0, 1 - Math.hypot(m.gx - pt.x, m.gy - pt.y) / 210), want = m.ch * (1 - Math.min(1, near * 1.7));
        m.k += (want - m.k) * (still ? 1 : 0.055);
        const k = m.k, dr = still ? 0 : Math.sin(s * m.sp + m.ph) * (m.bird ? 16 : 9) * k, x = m.gx + m.ox * k + dr, y = m.gy + m.oy * k + dr * 0.6;
        const h = quiet(x + 10, y), a = tail(y) * h; if (a <= 0.02) continue;
        const w = m.w1 + (m.w0 - m.w1) * Math.min(1, k * 1.2), l = Math.max(1, w - 3) / 2;
        c.save(); c.translate(x + w / 2, y); c.rotate(m.rot * k);
        c.globalAlpha = a * (m.lime ? 0.95 * h : 0.3 + 0.16 * (1 - k) + (m.bird ? 0.16 * k : 0)); c.strokeStyle = m.lime ? '#cbe564' : '#acacab';
        c.beginPath();
        if (m.bird) {
          const glide = 0.5 + 0.5 * Math.sin(s * 0.5 + m.ph * 3), wing = still ? 0.8 : 0.72 + 0.5 * glide * Math.sin(s * m.fl + m.ph), up = l * 0.68 * wing * Math.min(1, k * 1.25), y0 = up * 0.5;
          c.moveTo(-l, y0 - up); c.lineTo(0, y0); c.lineTo(l, y0 - up);
        } else { c.moveTo(-l, 0); c.lineTo(l, 0); }
        // towards the corners the marks go out of focus
        const v = Math.max(0, Math.min(1, soft(x, y)));
        if (v > 0.04) { const g = c.globalAlpha; c.lineWidth = 3 + v * 5; c.globalAlpha = g * 0.17; c.stroke(); c.lineWidth = 3 + v * 2.5; c.globalAlpha = g * 0.24; c.stroke(); c.lineWidth = 3; c.globalAlpha = g * (1 - v) * 0.6; }
        c.stroke(); c.restore();
      }
    };
    const run = () => {
      cancelAnimationFrame(raf); if (calm.matches) { draw(0, true); return; }
      if (!seen || document.hidden) return;
      const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    };
    const at = (e) => { const r = cv.getBoundingClientRect(); pt = { x: e.clientX - r.left, y: e.clientY - r.top }; if (calm.matches) draw(0, true); };
    addEventListener('pointermove', at, { passive: true });
    document.addEventListener('pointerleave', () => { pt = { x: -9999, y: -9999 }; });
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pt = { x: -9999, y: -9999 }; });
    new ResizeObserver(() => { build(); if (calm.matches) draw(0, true); }).observe(cv);
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; run(); }).observe(cv);
    calm.addEventListener('change', run); document.addEventListener('visibilitychange', run);
    if (document.fonts) document.fonts.ready.then(() => { build(); run(); });
    build(); run();
  }

  /* before and after */
  $$('.ba').forEach((el) => {
    const knob = $('.knob', el); let p = 41, held = false, raf = 0;
    const set = (v) => { p = Math.min(100, Math.max(0, v)); el.style.setProperty('--p', p + '%'); knob.setAttribute('aria-valuenow', Math.round(p)); knob.setAttribute('aria-valuetext', Math.round(p) + '% config file, ' + Math.round(100 - p) + '% TOMS widget'); };
    const pos = (e) => { const r = el.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    const take = () => { held = true; cancelAnimationFrame(raf); };
    el.addEventListener('pointerdown', (e) => { if (e.button) return; take(); el.classList.add('drag', 'mouse'); el.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse' || e.target.closest('.knob')) pos(e); knob.focus({ preventScroll: true }); });
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) pos(e); });
    el.addEventListener('click', (e) => { if (e.detail) pos(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el.addEventListener(n, () => el.classList.remove('drag')));
    knob.addEventListener('blur', () => el.classList.remove('mouse'));
    knob.addEventListener('keydown', (e) => {
      el.classList.remove('mouse');
      const s = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, PageDown: -20, PageUp: 20 }[e.key];
      if (s) { e.preventDefault(); take(); set(p + s); } else if (e.key === 'Home') { e.preventDefault(); take(); set(0); } else if (e.key === 'End') { e.preventDefault(); take(); set(100); }
    });
    set(41);
    // one small nudge shows that the line moves
    if (!calm.matches) new IntersectionObserver((e, ob) => {
      if (!e[0].isIntersecting) return; ob.disconnect(); if (held) return; const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0 - 300) / 1500); if (k > 0) set(41 + Math.sin(k * Math.PI * 2) * 7 * (1 - k * 0.4)); if (k < 1 && !held) raf = requestAnimationFrame(step); else if (!held) set(41); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 }).observe(el);
  });

  /* marker tuning: walks through the tested styles until the reader takes a slider */
  $$('.tune').forEach((el) => {
    const g = $('g', el), [iw, io] = $$('input', el), [ow, oo] = $$('output', el);
    const path = [[1, 50], [2, 50], [3, 50], [4, 50], [4, 75], [4, 100], [2, 100]]; let w = 1, o = 50, held = false, raf = 0, tm = 0;
    const set = (a, b, hand) => { w = a; o = b; g.setAttribute('stroke-width', (a * 2.64).toFixed(2)); g.setAttribute('opacity', (b / 100).toFixed(3)); if (!hand) { iw.value = a; io.value = b; } ow.textContent = Math.round(a * 10) / 10 + ' px'; oo.textContent = Math.round(b) + '%'; };
    const stop = () => { cancelAnimationFrame(raf); clearTimeout(tm); };
    const go = (i) => {
      const [w1, o1] = path[i % path.length], w0 = w, o0 = o, t0 = performance.now();
      const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 500)), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; set(w0 + (w1 - w0) * e, o0 + (o1 - o0) * e); if (k < 1) raf = requestAnimationFrame(step); else tm = setTimeout(() => go(i + 1), i % path.length === 6 ? 1800 : 800); };
      raf = requestAnimationFrame(step);
    };
    [iw, io].forEach((r) => { r.addEventListener('pointerdown', () => { held = true; stop(); }); r.addEventListener('input', () => { held = true; stop(); set(+iw.value, +io.value, true); }); r.addEventListener('focus', () => { if (r.matches(':focus-visible')) { held = true; stop(); } }); });
    if (calm.matches) { set(2, 100); return; }
    set(1, 50);
    new IntersectionObserver((e) => { stop(); if (e[0].isIntersecting && !held) go(1); }, { threshold: 0.4 }).observe(el);
  });

  /* small screens: open a picture at a readable size */
  const view = $('.view');
  if (view) {
    const im = $('img', view), box = $('.view-in', view); let from = null;
    $$('.zoom').forEach((b) => b.addEventListener('click', () => { from = b; const s = $('img', b.parentElement); im.src = s.dataset.full || s.currentSrc; im.alt = s.alt; view.showModal(); im.decode().catch(() => {}).then(() => { box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; }); }));
    $('.x', view).onclick = () => view.close();
    view.addEventListener('close', () => { im.removeAttribute('src'); if (from) from.focus({ preventScroll: true }); });
  }
})();
