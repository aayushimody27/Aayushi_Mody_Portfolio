/* competency.js — six live "artifact" cards for core competencies,
   plus a shared 3D pointer-tilt utility. Monochrome, CSS-var driven. */

(function () {
  'use strict';
  if (!window.__viz) return;
  const { V, fitCanvas, whenVisible, RM } = window.__viz;

  // ── 3D pointer tilt for [data-tilt] elements ──────────────────────────────
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    const max = parseFloat(el.dataset.tilt) || 7;
    let raf = null;
    function onMove(e) {
      const r = el.getBoundingClientRect();
      const cx = (e.clientX - r.left) / r.width - 0.5;
      const cy = (e.clientY - r.top) / r.height - 0.5;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateY(${cx * max}deg) rotateX(${-cy * max}deg) translateZ(0)`;
        const sh = el.querySelector('[data-tilt-shine]');
        if (sh) sh.style.background = `radial-gradient(420px circle at ${(cx + 0.5) * 100}% ${(cy + 0.5) * 100}%, var(--flag-soft), transparent 60%)`;
      });
    }
    function reset() { el.style.transform = 'perspective(900px) rotateY(0) rotateX(0)'; }
    if (!RM) {
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', reset);
    }
  });

  // ── artifact drawers ──────────────────────────────────────────────────────
  // each: (ctx, w, h, t, hov)  — hov in [0,1] eased presence/hover boost
  const DRAW = {
    // 1. Market abuse detection — radar sweep + blips
    detection(ctx, w, h, t, hov) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint');
      const cx = w / 2, cy = h / 2 + 4, R = Math.min(w, h) * 0.4;
      ctx.strokeStyle = faint; ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx, cy, R * i / 3, 0, 6.283); ctx.stroke(); }
      ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
      const sweep = t * (1.1 + hov * 0.8);
      const grad = ctx.createConicGradient ? null : null;
      ctx.globalAlpha = 0.5; ctx.strokeStyle = flag; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R); ctx.stroke();
      // blips
      const blips = [[0.7, 1.1], [2.1, 0.6], [3.7, 0.85], [5.2, 0.5]];
      ctx.globalAlpha = 1;
      blips.forEach((b, i) => {
        const ang = b[0], rr = b[1] * R;
        const near = Math.cos(sweep - ang) > 0.985;
        ctx.fillStyle = (i === 1) ? flag : ink;
        ctx.globalAlpha = (i === 1) ? (near ? 1 : 0.55) : 0.3;
        ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, i === 1 ? 3.2 : 2, 0, 6.283); ctx.fill();
        if (i === 1 && near) { ctx.strokeStyle = flag; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 6, 0, 6.283); ctx.stroke(); }
      });
      ctx.globalAlpha = 1;
    },
    // 2. Trade surveillance — price line + flagged candle
    surveillance(ctx, w, h, t, hov) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint');
      const n = 26, pad = 14, gw = w - pad * 2, gh = h - pad * 2;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.beginPath();
      let fy = 0, fx = 0;
      for (let i = 0; i < n; i++) {
        const x = pad + gw * i / (n - 1);
        let v = 0.5 + 0.18 * Math.sin(i * 0.5 + t * 0.8) + 0.07 * Math.sin(i * 1.3);
        if (i === 18) { v -= 0.28 * (0.5 + 0.5 * Math.sin(t * 2)); fy = pad + gh * v; fx = x; } // anomaly
        const y = pad + gh * v;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      // anomaly flag
      ctx.strokeStyle = flag; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(fx, fy, 5 + 2 * (0.5 + 0.5 * Math.sin(t * 3)), 0, 6.283); ctx.stroke();
      ctx.fillStyle = flag; ctx.beginPath(); ctx.arc(fx, fy, 2, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
    },
    // 3. Capital markets — order-book depth ladder
    capital(ctx, w, h, t, hov) {
      const ink = V('--ink'), faint = V('--faint'), flag = V('--flag');
      const rows = 6, pad = 16, mid = h / 2, rh = (h - pad * 2) / rows;
      for (let i = 0; i < rows; i++) {
        const y = pad + i * rh + rh / 2;
        const bid = 0.3 + 0.5 * Math.abs(Math.sin(i * 0.9 + t * 1.2 + hov));
        const ask = 0.3 + 0.5 * Math.abs(Math.cos(i * 0.8 + t));
        ctx.fillStyle = ink; ctx.globalAlpha = 0.7;
        ctx.fillRect(w / 2 - 2 - (w / 2 - pad) * bid, y - rh * 0.3, (w / 2 - pad) * bid, rh * 0.6);
        ctx.globalAlpha = 0.35;
        ctx.fillRect(w / 2 + 2, y - rh * 0.3, (w / 2 - pad) * ask, rh * 0.6);
      }
      ctx.globalAlpha = 1; ctx.strokeStyle = flag; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(w / 2, pad); ctx.lineTo(w / 2, h - pad); ctx.stroke();
    },
    // 4. Financial analysis — two arc gauges (ROE, P/E)
    analysis(ctx, w, h, t, hov) {
      const ink = V('--ink'), faint = V('--faint'), flag = V('--flag'), mute = V('--mute');
      const gs = [{ x: w * 0.3, lbl: 'ROE', v: 0.72 }, { x: w * 0.7, lbl: 'P/E', v: 0.46 }];
      const cy = h / 2 + 6, R = Math.min(w * 0.22, h * 0.34);
      gs.forEach((g) => {
        ctx.lineWidth = 3; ctx.strokeStyle = faint; ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(g.x, cy, R, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke();
        const fill = g.v * (0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t + g.x)));
        ctx.strokeStyle = ink; ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(g.x, cy, R, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * fill); ctx.stroke();
        // needle
        const a = Math.PI * 0.8 + Math.PI * 1.4 * fill;
        ctx.strokeStyle = flag; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(g.x, cy); ctx.lineTo(g.x + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
        ctx.fillStyle = mute; ctx.font = "9px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.textAlign = 'center';
        ctx.fillText(g.lbl, g.x, cy + R + 12);
      });
      ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    },
    // 5. Retail banking — EMI schedule bars filling
    banking(ctx, w, h, t, hov) {
      const ink = V('--ink'), faint = V('--faint'), flag = V('--flag');
      const n = 9, pad = 16, gap = 6, bw = (w - pad * 2 - gap * (n - 1)) / n, base = h - pad;
      const prog = (t * (0.5 + hov * 0.6)) % (n + 3);
      for (let i = 0; i < n; i++) {
        const full = (h - pad * 2) * (0.45 + 0.5 * (i / n));
        const paid = i < prog ? 1 : (i < prog + 1 ? prog - i : 0);
        const x = pad + i * (bw + gap);
        ctx.fillStyle = faint; ctx.globalAlpha = 0.5; ctx.fillRect(x, base - full, bw, full);
        ctx.fillStyle = i < prog ? ink : flag; ctx.globalAlpha = 0.95;
        ctx.fillRect(x, base - full * paid, bw, full * paid);
      }
      ctx.globalAlpha = 1;
    },
    // 6. Accounting & tax — ledger columns balancing + tick
    accounting(ctx, w, h, t, hov) {
      const ink = V('--ink'), faint = V('--faint'), flag = V('--flag'), mute = V('--mute');
      const pad = 18, colW = (w - pad * 3) / 2, base = h - pad - 14;
      const bal = 0.5 + 0.5 * Math.sin(t * 1.4);
      [[pad, 'DR', bal], [pad * 2 + colW, 'CR', 1 - bal * 0 + 0]].forEach((c, k) => {
        const x = c[0];
        // stack of entries
        for (let i = 0; i < 4; i++) {
          const hh = (h - pad * 2 - 14) * (0.16 + 0.05 * i);
          const yy = base - (i + 1) * (hh * 0.7);
          ctx.fillStyle = ink; ctx.globalAlpha = 0.25 + 0.12 * i; ctx.fillRect(x, yy, colW, hh * 0.6);
        }
        ctx.fillStyle = mute; ctx.globalAlpha = 1; ctx.font = "9px 'Helvetica Neue',Helvetica,Arial,sans-serif";
        ctx.fillText(c[1], x, base + 12);
      });
      // balance beam
      const ang = (bal - 0.5) * 0.18;
      const cxp = w / 2, cyp = pad + 6;
      ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(ang);
      ctx.strokeStyle = flag; ctx.lineWidth = 1.4; ctx.globalAlpha = Math.abs(ang) < 0.03 ? 1 : 0.5;
      ctx.beginPath(); ctx.moveTo(-w * 0.28, 0); ctx.lineTo(w * 0.28, 0); ctx.stroke();
      ctx.restore();
      // balanced tick
      if (Math.abs(ang) < 0.03) { ctx.strokeStyle = flag; ctx.lineWidth = 1.6; ctx.globalAlpha = 1; ctx.beginPath(); ctx.moveTo(cxp - 5, cyp - 2); ctx.lineTo(cxp - 1, cyp + 3); ctx.lineTo(cxp + 6, cyp - 6); ctx.stroke(); }
      ctx.globalAlpha = 1;
    },
  };

  // ── wire up the cards + shared loop ───────────────────────────────────────
  const cards = [...document.querySelectorAll('canvas[data-art]')].map((cv) => {
    const r = fitCanvas(cv);
    return { cv, ctx: r.ctx, w: r.w, h: r.h, name: cv.dataset.art, hov: 0 };
  });
  if (!cards.length) return;
  cards.forEach((c) => {
    const host = c.cv.closest('[data-art-host]') || c.cv;
    host.addEventListener('pointerenter', () => (c.target = 1));
    host.addEventListener('pointerleave', () => (c.target = 0));
    c.target = 0;
  });
  window.addEventListener('resize', () => cards.forEach((c) => { const r = fitCanvas(c.cv); c.ctx = r.ctx; c.w = r.w; c.h = r.h; }));

  let raf = null, t0 = performance.now();
  function loop(ts) {
    const t = (ts - t0) / 1000;
    for (const c of cards) {
      c.hov += ((c.target || 0) - c.hov) * 0.08;
      c.ctx.clearRect(0, 0, c.w, c.h);
      (DRAW[c.name] || (() => {}))(c.ctx, c.w, c.h, t, c.hov);
    }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (RM) { for (const c of cards) (DRAW[c.name] || (() => {}))(c.ctx, c.w, c.h, 1.2, 0); return; } if (!raf) { t0 = performance.now() - 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  const anchor = document.getElementById('skills') || cards[0].cv;
  whenVisible(anchor, start, stop);
})();
