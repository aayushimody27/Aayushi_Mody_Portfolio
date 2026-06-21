/* site.js — Aayushi Mody portfolio. Role-relevant animations.
   Vanilla JS + canvas/SVG. All colour pulled from CSS vars so the
   theme / signal tweaks flow through automatically. */

(function () {
  'use strict';
  const root = document.documentElement;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = (n) => getComputedStyle(root).getPropertyValue(n).trim();

  // expose shared helpers to the interactive modules
  window.__viz = { get RM() { return RM; }, V, fitCanvas, whenVisible };

  // ── DPR-aware canvas helper ───────────────────────────────────────────────
  function fitCanvas(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }

  // run an animation only while its element is on screen
  function whenVisible(el, onStart, onStop) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { e.isIntersecting ? onStart() : (onStop && onStop()); });
    }, { threshold: 0.12 });
    io.observe(el);
  }

  // ── scroll reveals ────────────────────────────────────────────────────────
  (function reveals() {
    const els = document.querySelectorAll('.reveal, .stagger');
    if (RM) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          const el = e.target;
          if (el.classList.contains('stagger')) {
            [...el.children].forEach((c, k) => { c.style.transitionDelay = (k * 70) + 'ms'; });
          }
          el.classList.add('in');
          io.unobserve(el);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
  })();

  // ── count-up numbers ──────────────────────────────────────────────────────
  function countTo(el, to, dur, dec, suffix, prefix) {
    dec = dec || 0; suffix = suffix || ''; prefix = prefix || '';
    if (RM) { el.textContent = prefix + to.toFixed(dec) + suffix; return; }
    const t0 = performance.now();
    function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      const v = to * e;
      el.textContent = prefix + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.dec || '0', 10);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    let done = false;
    whenVisible(el, () => { if (!done) { done = true; countTo(el, to, 1500, dec, suffix, prefix); } });
  });

  // ════════════════════════════════════════════════════════════════════════
  // 1 — HERO: ALERT TRIAGE STREAM
  //   A field of automated alerts drifts past (noise). The eye — Aayushi's
  //   review — flags the few that matter: they stop, ring, and escalate.
  // ════════════════════════════════════════════════════════════════════════
  (function heroStream() {
    const cv = document.getElementById('hero-canvas');
    if (!cv) return;
    let ctx, w, h, dots = [], flags = [], raf = null, t = 0, nextFlag = 0.5;
    const SCEN = ['INSIDER', 'FRONT-RUNNING', 'SPOOFING', 'WASH TRADE', 'LAYERING', 'MANIPULATION'];

    function build() {
      const r = fitCanvas(cv); ctx = r.ctx; w = r.w; h = r.h;
      const n = Math.round((w * h) / 5600);
      dots = [];
      for (let i = 0; i < n; i++) {
        dots.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: 16 + Math.random() * 42, r: 0.8 + Math.random() * 2.2,
          a: 0.14 + Math.random() * 0.34,
        });
      }
    }
    function flag() {
      // pick a dot in the right two-thirds & upper-mid band to escalate
      const cand = dots.filter((d) => d.x > w * 0.32 && d.y > h * 0.16 && d.y < h * 0.86);
      if (!cand.length) return;
      const d = cand[(Math.random() * cand.length) | 0];
      flags.push({ x: d.x, y: d.y, born: t, life: 1.9, label: SCEN[(Math.random() * SCEN.length) | 0], ref: d });
      if (flags.length > 7) flags.shift();
    }
    function frame(ts) {
      if (!ctx) return;
      const dt = 1 / 60; t += dt;
      ctx.clearRect(0, 0, w, h);
      const ink = V('--ink'), flagc = V('--flag'), mute = V('--mute');

      // noise dots
      for (const d of dots) {
        const flagged = flags.some((f) => f.ref === d && (t - f.born) < f.life);
        if (!flagged) { d.x += d.vx * dt; if (d.x > w + 6) { d.x = -6; d.y = Math.random() * h; } }
        ctx.beginPath();
        ctx.fillStyle = ink;
        ctx.globalAlpha = d.a;
        ctx.arc(d.x, d.y, d.r, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // flagged escalations
      for (let i = flags.length - 1; i >= 0; i--) {
        const f = flags[i]; const age = t - f.born;
        if (age > f.life) { flags.splice(i, 1); continue; }
        const p = age / f.life;
        const ringIn = Math.min(1, age / 0.5);
        const fade = p < 0.78 ? 1 : 1 - (p - 0.78) / 0.22;
        const R = 7 + ringIn * 9;
        // expanding sonar ring
        ctx.globalAlpha = 0.5 * fade * (1 - (age % 1.2) / 1.2);
        ctx.strokeStyle = flagc; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(f.x, f.y, R + (age % 1.2) * 26, 0, 6.2832); ctx.stroke();
        // core ring + crosshair
        ctx.globalAlpha = fade;
        ctx.strokeStyle = flagc; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 6.2832); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(f.x - R - 6, f.y); ctx.lineTo(f.x - R - 1, f.y);
        ctx.moveTo(f.x + R + 1, f.y); ctx.lineTo(f.x + R + 6, f.y);
        ctx.moveTo(f.x, f.y - R - 6); ctx.lineTo(f.x, f.y - R - 1);
        ctx.moveTo(f.x, f.y + R + 1); ctx.lineTo(f.x, f.y + R + 6);
        ctx.stroke();
        // leader + label
        const lx = f.x + R + 12, ly = f.y - R - 12;
        ctx.beginPath(); ctx.moveTo(f.x + R * 0.7, f.y - R * 0.7); ctx.lineTo(lx - 4, ly + 4); ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.fillStyle = flagc;
        ctx.font = "600 10px 'Helvetica Neue', Helvetica, Arial, sans-serif";
        ctx.textBaseline = 'alphabetic';
        const lab = '↑ L2 · ' + f.label;
        ctx.fillText(lab, lx, ly);
        ctx.globalAlpha = 0.55 * fade;
        ctx.fillStyle = mute;
        ctx.font = "500 9px 'Helvetica Neue', Helvetica, Arial, sans-serif";
        ctx.fillText('ESCALATED', lx, ly + 13);
        ctx.globalAlpha = 1;
      }

      if (t > nextFlag) { flag(); nextFlag = t + 0.42 + Math.random() * 0.6; }
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (RM) { build(); staticFrame(); return; }
      if (!raf) { if (!flags.length) { flag(); flag(); flag(); } raf = requestAnimationFrame(frame); }
    }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    function staticFrame() {
      const ink = V('--ink');
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) { ctx.globalAlpha = d.a; ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.28); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    build();
    window.addEventListener('resize', () => { build(); if (RM) staticFrame(); });
    whenVisible(cv, start, stop);
  })();

  // ════════════════════════════════════════════════════════════════════════
  // 2 — SPOOFING / LAYERING DETECTION
  //   A price tape with a depth ladder. Phantom bids stack up to push the
  //   price, then cancel before execution. The review brackets the pattern.
  // ════════════════════════════════════════════════════════════════════════
  (function spoofing() {
    const cv = document.getElementById('spoof-canvas');
    if (!cv) return;
    let ctx, w, h, raf = null, t = 0;
    const tape = document.getElementById('spoof-tape');
    function build() { const r = fitCanvas(cv); ctx = r.ctx; w = r.w; h = r.h; }

    // price path over the loop (0..1). Spikes up while spoof active, reverts.
    function priceAt(p) {
      // baseline drift + bump during 0.30–0.62 (the manipulation window)
      let base = 0.52 + 0.05 * Math.sin(p * 6.28 * 1.5);
      let bump = 0;
      if (p > 0.30 && p < 0.66) {
        const q = (p - 0.30) / 0.36;
        bump = Math.sin(q * Math.PI) * 0.26;     // rise then fall back
      }
      if (p >= 0.66 && p < 0.74) { bump = -0.06 * (1 - (p - 0.66) / 0.08); } // overshoot revert
      return base - bump; // lower y = higher price (canvas y grows down)
    }

    function frame() {
      if (!ctx) return;
      t += 1 / 60; const LOOP = 9; const p = (t % LOOP) / LOOP;
      ctx.clearRect(0, 0, w, h);
      const ink = V('--ink'), mute = V('--mute'), faint = V('--faint'),
            line = V('--line'), flag = V('--flag'), fsoft = V('--flag-soft');
      const padL = 16, padR = 128, padT = 56, padB = 50;
      const gx = padL, gw = w - padL - padR, gy = padT, gh = h - padT - padB;

      // grid hairlines
      ctx.strokeStyle = line; ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) { const y = gy + (gh * i) / 4; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke(); }
      ctx.globalAlpha = 1;

      // price line drawn up to current p
      const SEG = 120; const curX = gx + gw * p;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= SEG; i++) {
        const pp = (i / SEG) * p; const x = gx + gw * pp; const y = gy + gh * priceAt(pp);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      // head dot
      const hy = gy + gh * priceAt(p);
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(curX, hy, 3, 0, 6.28); ctx.fill();

      // depth ladder on the right — phantom bids appear during window then vanish
      const ladX = gx + gw + 26, ladW = padR - 40, levels = 7;
      ctx.font = "10px 'Helvetica Neue', Helvetica, Arial, sans-serif";
      const spoofActive = p > 0.30 && p < 0.60;
      const cancelFlash = p >= 0.60 && p < 0.66;
      for (let i = 0; i < levels; i++) {
        const ly = gy + 6 + (gh - 12) * (i / (levels - 1));
        const isBid = i >= levels / 2;
        // genuine resting size
        let size = 0.18 + 0.12 * Math.abs(Math.sin(i * 1.7 + 1));
        let phantom = false;
        if (isBid && (spoofActive || cancelFlash)) { size = 0.55 + 0.4 * Math.sin((i - 3) * 0.9); phantom = true; }
        ctx.globalAlpha = cancelFlash ? 0.25 : (phantom ? 0.9 : 0.5);
        ctx.fillStyle = phantom ? flag : faint;
        const bw = Math.max(0, ladW * size);
        ctx.fillRect(ladX, ly - 5, bw, 8);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = mute; ctx.font = "9px 'Helvetica Neue', Helvetica, Arial, sans-serif";
      ctx.fillText('BID DEPTH', ladX, gy - 12);

      // detection bracket over the manipulation window
      if (p > 0.30) {
        const bx0 = gx + gw * 0.30, bx1 = gx + gw * Math.min(p, 0.66);
        ctx.globalAlpha = 0.5; ctx.fillStyle = fsoft;
        ctx.fillRect(bx0, gy, bx1 - bx0, gh);
        ctx.globalAlpha = 1; ctx.strokeStyle = flag; ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(bx0, gy, bx1 - bx0, gh);
        ctx.setLineDash([]);
        if (p > 0.5) {
          ctx.fillStyle = flag; ctx.font = "600 10px 'Helvetica Neue', Helvetica, Arial, sans-serif";
          ctx.fillText('LAYERING DETECTED', bx0, gy - 10);
        }
      }

      // live tape text
      if (tape) {
        const pxv = (118 + (1 - priceAt(p)) * 12).toFixed(2);
        let state = 'monitoring';
        if (spoofActive) state = 'orders building · price lifting';
        else if (cancelFlash) state = 'orders cancelled before fill';
        else if (p >= 0.66 && p < 0.8) state = 'price reverts — no genuine intent';
        tape.innerHTML = '<b>£' + pxv + '</b> &nbsp; ' + state;
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && !RM) raf = requestAnimationFrame(frame); if (RM) { build(); t = 9 * 0.55; frame(); cancelAnimationFrame(raf); raf = null; } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    build(); window.addEventListener('resize', build);
    whenVisible(cv, start, stop);
  })();

  // ════════════════════════════════════════════════════════════════════════
  // 3 — MARKET-ABUSE SCAN
  //   The day's cross-asset alerts as a grid. A review sweep passes through;
  //   most clear as noise, a few resolve into named abuse patterns.
  // ════════════════════════════════════════════════════════════════════════
  (function scan() {
    const cv = document.getElementById('scan-canvas');
    if (!cv) return;
    let ctx, w, h, raf = null, t = 0, grid = [], cols = 0, rows = 0;
    const counter = document.getElementById('scan-count');
    const patEl = document.getElementById('scan-pattern');
    const PAT = ['Insider dealing', 'Front-running', 'Spoofing', 'Wash trades', 'Marking the close'];
    let reviewed = 0;

    function build() {
      const r = fitCanvas(cv); ctx = r.ctx; w = r.w; h = r.h;
      cols = Math.max(14, Math.round(w / 30)); rows = Math.max(6, Math.round(h / 30));
      grid = [];
      for (let c = 0; c < cols; c++) for (let row = 0; row < rows; row++) {
        grid.push({ c, r: row, flagged: Math.random() < 0.07, pat: PAT[(Math.random() * PAT.length) | 0], lit: 0 });
      }
    }
    function frame() {
      if (!ctx) return;
      t += 1 / 60; const LOOP = 7.5; const p = (t % LOOP) / LOOP;
      ctx.clearRect(0, 0, w, h);
      const ink = V('--ink'), faint = V('--faint'), flag = V('--flag'), mute = V('--mute');
      const padX = 18, padY = 26; const gw = w - padX * 2, gh = h - padY * 2 - 16;
      const cw = gw / cols, ch = gh / rows;
      const sweepX = padX + gw * p;
      let curPat = '';

      for (const g of grid) {
        const x = padX + (g.c + 0.5) * cw, y = padY + (g.r + 0.5) * ch;
        const dist = x - sweepX;
        // light up just after the sweep crosses
        if (dist < 0 && dist > -cw * 1.2 && g.lit < 1) g.lit = Math.min(1, g.lit + 0.14);
        if (p < 0.02) g.lit = 0; // reset each loop
        const passed = x < sweepX;
        if (g.flagged) {
          const a = 0.25 + 0.75 * g.lit;
          ctx.globalAlpha = a; ctx.strokeStyle = flag; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.28); ctx.stroke();
          ctx.globalAlpha = a; ctx.fillStyle = flag; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 6.28); ctx.fill();
          if (Math.abs(dist) < cw * 0.7) curPat = g.pat;
        } else {
          ctx.globalAlpha = passed ? 0.16 : 0.30;
          ctx.fillStyle = passed ? faint : ink;
          ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 6.28); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      // sweep line
      const grad = ctx.createLinearGradient(sweepX - 24, 0, sweepX, 0);
      grad.addColorStop(0, 'transparent'); grad.addColorStop(1, flag);
      ctx.strokeStyle = grad; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(sweepX, padY - 6); ctx.lineTo(sweepX, padY + gh + 6); ctx.stroke();
      ctx.globalAlpha = 1;

      reviewed = Math.round(p * 1284);
      if (counter) counter.textContent = reviewed.toLocaleString('en-US');
      if (patEl && curPat) patEl.textContent = curPat;
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && !RM) raf = requestAnimationFrame(frame); if (RM) { build(); t = 7.5 * 0.7; frame(); cancelAnimationFrame(raf); raf = null; } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    build(); window.addEventListener('resize', build);
    whenVisible(cv, start, stop);
  })();

  // ════════════════════════════════════════════════════════════════════════
  // 4 — PORTFOLIO vs NIFTY 50  (academic project, +13.21%)
  // ════════════════════════════════════════════════════════════════════════
  (function portfolio() {
    const svg = document.getElementById('pf-svg');
    if (!svg) return;
    const W = 560, H = 300, padL = 8, padR = 8, padT = 24, padB = 28;
    const gw = W - padL - padR, gh = H - padT - padB;
    // 11 weeks of relative performance; portfolio outperforms, ends +13.21
    const pf = [0, 1.2, 0.6, 2.8, 4.1, 3.5, 6.2, 7.9, 9.4, 11.6, 13.21];
    const bm = [0, 0.8, -0.4, 1.1, 2.0, 1.4, 2.9, 3.4, 4.0, 4.8, 5.6];
    const maxV = 14, minV = -1;
    const X = (i, arr) => padL + gw * (i / (arr.length - 1));
    const Y = (v) => padT + gh * (1 - (v - minV) / (maxV - minV));
    const path = (arr) => arr.map((v, i) => (i ? 'L' : 'M') + X(i, arr).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');

    const NS = 'http://www.w3.org/2000/svg';
    function el(n, a) { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    // zero baseline
    svg.appendChild(el('line', { x1: padL, y1: Y(0), x2: W - padR, y2: Y(0), stroke: 'var(--line)', 'stroke-width': 1 }));
    for (let v = 0; v <= 12; v += 4) {
      svg.appendChild(el('line', { x1: padL, y1: Y(v), x2: W - padR, y2: Y(v), stroke: 'var(--hair)', 'stroke-width': 1 }));
      const tx = el('text', { x: W - padR, y: Y(v) - 4, 'text-anchor': 'end', fill: 'var(--faint)', 'font-size': 10, 'font-family': 'var(--helv)' });
      tx.textContent = '+' + v + '%'; svg.appendChild(tx);
    }
    // benchmark
    const bmP = el('path', { d: path(bm), fill: 'none', stroke: 'var(--cleared)', 'stroke-width': 1.8, 'stroke-dasharray': '4 4' });
    // portfolio
    const pfP = el('path', { d: path(pf), fill: 'none', stroke: 'var(--flag)', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    svg.appendChild(bmP); svg.appendChild(pfP);
    // end markers
    const endDot = el('circle', { cx: X(pf.length - 1, pf), cy: Y(pf[pf.length - 1]), r: 4, fill: 'var(--flag)' });
    svg.appendChild(endDot);

    function setDraw(p, len) { p.style.strokeDasharray = len; p.style.strokeDashoffset = len; }
    const L1 = pfP.getTotalLength(), L2 = bmP.getTotalLength();
    if (!RM) { setDraw(pfP, L1); setDraw(bmP, L2); endDot.style.opacity = 0; }

    let played = false;
    whenVisible(svg, () => {
      if (played || RM) return; played = true;
      pfP.style.transition = 'stroke-dashoffset 2.1s cubic-bezier(.3,.7,.3,1)';
      bmP.style.transition = 'stroke-dashoffset 2.1s cubic-bezier(.3,.7,.3,1)';
      requestAnimationFrame(() => { pfP.style.strokeDashoffset = 0; bmP.style.strokeDashoffset = 0; });
      setTimeout(() => { endDot.style.transition = 'opacity .4s'; endDot.style.opacity = 1; }, 1900);
    });
  })();

  // ════════════════════════════════════════════════════════════════════════
  // 5 — STAT-STRIP MICRO-VIZ  (animated sparkline per metric)
  // ════════════════════════════════════════════════════════════════════════
  (function sparks() {
    const cvs = [...document.querySelectorAll('canvas.spark')];
    if (!cvs.length) return;
    const items = cvs.map((cv) => {
      const r = fitCanvas(cv);
      return { cv, ctx: r.ctx, w: r.w, h: r.h, type: cv.dataset.spark, seed: Math.random() * 10 };
    });
    window.addEventListener('resize', () => items.forEach((it) => { const r = fitCanvas(it.cv); it.ctx = r.ctx; it.w = r.w; it.h = r.h; }));
    let raf = null, t0 = performance.now();

    function area(it, t) {
      const { ctx, w, h } = it; const ink = V('--ink'), cl = V('--cleared'), faint = V('--faint');
      const n = 36, pad = 2;
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const x = pad + (w - pad * 2) * i / n;
        const base = 0.2 + 0.62 * (i / n);            // rising trend
        const wob = 0.10 * Math.sin(i * 0.6 + t * 1.2 + it.seed);
        const y = h - 3 - (h - 8) * Math.max(0.04, base + wob);
        pts.push([x, y]);
      }
      ctx.beginPath(); ctx.moveTo(pts[0][0], h);
      pts.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.lineTo(pts[n][0], h); ctx.closePath();
      ctx.globalAlpha = 0.12; ctx.fillStyle = cl; ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.strokeStyle = cl; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
      const hp = pts[n]; ctx.fillStyle = cl; ctx.beginPath(); ctx.arc(hp[0], hp[1], 2.4, 0, 6.283); ctx.fill();
    }
    function bars(it, t) {
      const { ctx, w, h } = it; const flag = V('--flag'), faint = V('--faint');
      const n = 9, gap = 4, bw = (w - gap * (n - 1)) / n;
      for (let i = 0; i < n; i++) {
        const grow = Math.max(0, Math.min(1, t * 1.4 - i * 0.08));
        const v = (0.3 + 0.6 * Math.abs(Math.sin(i * 0.9 + it.seed))) * grow;
        const bh = (h - 4) * v; const x = i * (bw + gap);
        const hot = i === 6;
        ctx.globalAlpha = hot ? 0.95 : 0.5; ctx.fillStyle = hot ? flag : faint;
        ctx.fillRect(x, h - bh, bw, bh);
      }
      ctx.globalAlpha = 1;
    }
    function segments(it, t) {
      const { ctx, w, h } = it; const ink = V('--ink'), cl = V('--cleared'), faint = V('--faint');
      const n = 4, gap = 8, sw = (w - gap * (n - 1)) / n, y = h - 8;
      const labels = ['EQ', 'FX', 'FI', 'CM'];
      ctx.font = "9px 'Helvetica Neue', Helvetica, Arial, sans-serif";
      for (let i = 0; i < n; i++) {
        const x = i * (sw + gap);
        const on = (Math.sin(t * 1.6 + i * 1.3 + it.seed) > -0.3);
        ctx.fillStyle = on ? cl : faint; ctx.globalAlpha = on ? 0.9 : 0.4;
        ctx.fillRect(x, y, sw, 3);
        ctx.globalAlpha = on ? 1 : 0.45; ctx.fillStyle = on ? ink : faint;
        ctx.fillText(labels[i], x, y - 6);
      }
      ctx.globalAlpha = 1;
    }
    function ring(it, t) {
      const { ctx, w, h } = it; const flag = V('--flag'), faint = V('--faint');
      const cx = 18, cy = h / 2, R = Math.min(14, h / 2 - 3);
      ctx.lineWidth = 3; ctx.strokeStyle = faint; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
      const frac = Math.min(1, t / 1.6);
      ctx.globalAlpha = 1; ctx.strokeStyle = flag; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + 6.283 * frac); ctx.stroke();
      ctx.lineCap = 'butt';
      // six cert ticks
      ctx.fillStyle = flag;
      for (let i = 0; i < 6; i++) {
        const lit = (t * 3) > i + 1;
        ctx.globalAlpha = lit ? 0.9 : 0.25;
        ctx.fillRect(cx + R + 12 + (i % 3) * 9, cy - 7 + Math.floor(i / 3) * 9, 5, 5);
      }
      ctx.globalAlpha = 1;
    }
    const FN = { area, bars, segments, ring };

    function loop(ts) {
      const t = (ts - t0) / 1000;
      for (const it of items) { it.ctx.clearRect(0, 0, it.w, it.h); (FN[it.type] || area)(it, t); }
      raf = requestAnimationFrame(loop);
    }
    function start() { if (RM) { for (const it of items) (FN[it.type] || area)(it, 2.2); return; } if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    const anchor = document.querySelector('.stats') || items[0].cv;
    whenVisible(anchor, start, stop);
  })();

  // ── tiny header progress underline on scroll ──────────────────────────────
  (function navActive() {
    const links = [...document.querySelectorAll('.nav a')];
    const map = links.map((a) => ({ a, sec: document.querySelector(a.getAttribute('href')) })).filter((m) => m.sec);
    if (!map.length) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((l) => (l.style.color = ''));
          const m = map.find((x) => x.sec === e.target);
          if (m) m.a.style.color = 'var(--ink)';
        }
      });
    }, { threshold: 0.5 });
    map.forEach((m) => io.observe(m.sec));
  })();
})();
