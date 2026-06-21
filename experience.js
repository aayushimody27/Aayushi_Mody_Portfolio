/* experience.js — interactive experience. Switch role, click an activity,
   the stage plays a matching micro-animation. Monochrome, CSS-var driven. */

(function () {
  'use strict';
  if (!window.__viz) return;
  const { V, fitCanvas, whenVisible, RM } = window.__viz;
  const cv = document.getElementById('xp-stage');
  if (!cv) return;

  let ctx, w, h, raf = null;
  let active = 'triage', t0 = performance.now(), st = {};
  function build() { const r = fitCanvas(cv); ctx = r.ctx; w = r.w; h = r.h; }
  build();
  window.addEventListener('resize', build);

  const F = (s) => "600 " + s + "px 'Helvetica Neue',Helvetica,Arial,sans-serif";

  // ── drawers ───────────────────────────────────────────────────────────────
  const DRAW = {
    // Alert triage — items stream in, sorted to noise or escalation
    triage(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      if (!st.parts) { st.parts = []; st.spawn = 0; }
      if (t - st.spawn > 0.5) { st.spawn = t; const esc = Math.random() < 0.28; st.parts.push({ x: 40, y: h / 2 + (Math.random() - 0.5) * 30, esc, born: t, decided: false, ty: 0 }); }
      const splitX = w * 0.52, endX = w - 70;
      ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.fillStyle = mute;
      ctx.fillText('INCOMING ALERTS', 40, 28);
      ctx.textAlign = 'right'; ctx.fillStyle = flag; ctx.fillText('ESCALATE · L2', w - 24, 30);
      ctx.fillStyle = mute; ctx.fillText('CLEARED · NOISE', w - 24, h - 18); ctx.textAlign = 'left';
      // guide lines
      ctx.strokeStyle = faint; ctx.globalAlpha = 0.4; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(splitX, h / 2); ctx.lineTo(endX, 46); ctx.moveTo(splitX, h / 2); ctx.lineTo(endX, h - 34); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      st.parts = st.parts.filter((p) => t - p.born < 6);
      for (const p of st.parts) {
        if (p.x < splitX) { p.x += 2.4; }
        else if (!p.decided && p.x >= splitX) { p.decided = true; p.targY = p.esc ? 46 : h - 34; }
        if (p.decided) { p.x += 2.4; p.y += (p.targY - p.y) * 0.06; }
        const a = Math.min(1, (t - p.born) / 0.3) * Math.max(0, 1 - (p.x - endX) / 40);
        ctx.globalAlpha = a;
        if (p.esc && p.decided) {
          ctx.strokeStyle = flag; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 6.283); ctx.stroke();
          ctx.fillStyle = flag; ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.283); ctx.fill();
        } else { ctx.fillStyle = ink; ctx.globalAlpha = a * 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 6.283); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    },
    // Trade-pattern analysis — price + volume, anomaly bracket
    pattern(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), fsoft = V('--flag-soft');
      const pad = 30, gw = w - pad * 2, gh = h * 0.5, gy = 24;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.beginPath();
      const n = 60; let ax = 0, ay = 0;
      for (let i = 0; i <= n; i++) {
        const x = pad + gw * i / n;
        let v = 0.5 + 0.2 * Math.sin(i * 0.28 + t * 0.6) + 0.08 * Math.sin(i * 0.7);
        if (i > 38 && i < 46) { v -= 0.3 * Math.sin((i - 38) / 8 * Math.PI); if (i === 42) { ax = x; ay = gy + gh * v; } }
        const y = gy + gh * v; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      // volume bars
      const vy = gy + gh + 24, vh = h - vy - 24;
      for (let i = 0; i < 40; i++) {
        const x = pad + gw * i / 40; const spike = (i > 38 && i < 46);
        const bh = vh * (0.2 + 0.5 * Math.abs(Math.sin(i * 0.6 + t)) + (spike ? 0.5 : 0));
        ctx.fillStyle = spike ? flag : faint; ctx.globalAlpha = spike ? 0.9 : 0.5;
        ctx.fillRect(x, vy + vh - bh, gw / 50, bh);
      }
      ctx.globalAlpha = 1;
      // anomaly bracket
      const bx0 = pad + gw * 38 / 60, bx1 = pad + gw * 46 / 60;
      ctx.fillStyle = fsoft; ctx.globalAlpha = 0.6; ctx.fillRect(bx0, gy, bx1 - bx0, gh);
      ctx.globalAlpha = 1; ctx.strokeStyle = flag; ctx.setLineDash([3, 3]); ctx.strokeRect(bx0, gy, bx1 - bx0, gh); ctx.setLineDash([]);
      ctx.fillStyle = flag; ctx.font = F(10); ctx.fillText('PRICE × VOLUME ANOMALY', bx0, gy - 8);
    },
    // Structured due diligence — checklist ticking
    diligence(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      const items = ['Price-movement check', 'Volume-spike review', 'News correlation', 'Client trading history'];
      const x = 46, y0 = 40, gap = (h - 80) / items.length;
      ctx.font = "13px 'Helvetica Neue',Helvetica,Arial,sans-serif";
      items.forEach((it, i) => {
        const y = y0 + gap * i + 4; const done = t > i * 0.7 + 0.4;
        const p = Math.max(0, Math.min(1, (t - (i * 0.7 + 0.4)) / 0.4));
        ctx.strokeStyle = done ? flag : faint; ctx.lineWidth = 1.4;
        ctx.strokeRect(x, y - 11, 16, 16);
        if (done) { ctx.strokeStyle = flag; ctx.beginPath(); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x + 6.5, y + 1.5 * p + 1); ctx.lineTo(x + 13, y - 7); ctx.stroke(); }
        ctx.fillStyle = done ? ink : mute; ctx.globalAlpha = done ? 1 : 0.6;
        ctx.fillText(it, x + 28, y + 1); ctx.globalAlpha = 1;
      });
      if (t > items.length * 0.7 + 0.8) { ctx.fillStyle = flag; ctx.font = F(11); ctx.fillText('→ DISPOSITION SUBSTANTIATED', x, h - 16); }
    },
    // Escalation L1 → L2 — packet travels
    escalate(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      const ax = w * 0.24, bx = w * 0.76, cy = h / 2;
      [['L1', ax, 'Review'], ['L2', bx, 'Compliance']].forEach((nd) => {
        ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(nd[1], cy, 30, 0, 6.283); ctx.stroke();
        ctx.fillStyle = ink; ctx.font = F(15); ctx.textAlign = 'center'; ctx.fillText(nd[0], nd[1], cy + 5);
        ctx.fillStyle = mute; ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.fillText(nd[2], nd[1], cy + 50);
      });
      ctx.textAlign = 'left';
      ctx.strokeStyle = faint; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax + 32, cy); ctx.lineTo(bx - 32, cy); ctx.stroke();
      const p = (t % 2) / 2; const pkx = ax + 32 + (bx - ax - 64) * p;
      ctx.fillStyle = flag; ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.beginPath(); ctx.arc(pkx, cy, 4, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = flag; ctx.font = F(9); ctx.fillText('CASE FILE', pkx - 22, cy - 12);
    },
    // Surveillance dashboards — animated bars + donut
    dashboard(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      const pad = 34; const bx = pad, bw = w * 0.46;
      ctx.fillStyle = mute; ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.fillText('ALERT VOLUME', bx, 26);
      const bars = 7, gap = 8, each = (bw - gap * (bars - 1)) / bars, base = h - 36;
      for (let i = 0; i < bars; i++) {
        const target = 0.3 + 0.6 * Math.abs(Math.sin(i * 1.1 + 1));
        const grow = Math.min(1, t / 1.2);
        const bh = (h - 70) * target * grow * (0.9 + 0.1 * Math.sin(t * 2 + i));
        ctx.fillStyle = i === 4 ? flag : ink; ctx.globalAlpha = i === 4 ? 0.9 : 0.45;
        ctx.fillRect(bx + i * (each + gap), base - bh, each, bh);
      }
      ctx.globalAlpha = 1;
      // donut — escalation ratio
      const dx = w * 0.78, dy = h / 2, R = Math.min(w * 0.13, h * 0.3);
      ctx.lineWidth = 8; ctx.strokeStyle = faint; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(dx, dy, R, 0, 6.283); ctx.stroke();
      const frac = 0.26 * Math.min(1, t / 1.4);
      ctx.globalAlpha = 1; ctx.strokeStyle = flag; ctx.beginPath(); ctx.arc(dx, dy, R, -Math.PI / 2, -Math.PI / 2 + 6.283 * frac); ctx.stroke();
      ctx.fillStyle = mute; ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.textAlign = 'center';
      ctx.fillText('ESCALATION', dx, dy + R + 22); ctx.fillText('RATIO', dx, dy + R + 34); ctx.textAlign = 'left';
    },
    // ITR filing — document fields filling + stamp
    doc(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint');
      const dw = w * 0.34, dh = h * 0.74, dx = w / 2 - dw / 2, dy = h / 2 - dh / 2;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.strokeRect(dx, dy, dw, dh);
      const lines = 7;
      for (let i = 0; i < lines; i++) {
        const ly = dy + 22 + i * (dh - 36) / lines; const fill = Math.min(1, Math.max(0, t - i * 0.35));
        ctx.fillStyle = faint; ctx.globalAlpha = 0.4; ctx.fillRect(dx + 16, ly, dw - 32, 4);
        ctx.fillStyle = ink; ctx.globalAlpha = 0.85; ctx.fillRect(dx + 16, ly, (dw - 32) * fill * (0.5 + 0.5 * ((i * 37) % 10) / 10), 4);
      }
      ctx.globalAlpha = 1;
      if (t > lines * 0.35 + 0.4) {
        ctx.save(); ctx.translate(dx + dw - 16, dy + dh - 16); ctx.rotate(-0.2);
        ctx.strokeStyle = flag; ctx.lineWidth = 1.4; ctx.strokeRect(-46, -22, 46, 22);
        ctx.fillStyle = flag; ctx.font = F(10); ctx.textAlign = 'center'; ctx.fillText('FILED', -23, -7); ctx.textAlign = 'left'; ctx.restore();
      }
    },
    // GST returns — monthly bars
    gst(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      const months = ['A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D', 'J', 'F', 'M'];
      const pad = 34, gw = w - pad * 2, each = gw / months.length, base = h - 34;
      ctx.fillStyle = mute; ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.fillText('MONTHLY / QUARTERLY FILINGS', pad, 26);
      months.forEach((m, i) => {
        const grow = Math.max(0, Math.min(1, t - i * 0.12));
        const bh = (h - 80) * (0.3 + 0.5 * Math.abs(Math.sin(i * 0.9))) * grow;
        const q = (i % 3 === 2);
        ctx.fillStyle = q ? flag : ink; ctx.globalAlpha = q ? 0.9 : 0.5;
        ctx.fillRect(pad + i * each + 2, base - bh, each - 6, bh);
        ctx.fillStyle = mute; ctx.globalAlpha = 0.7; ctx.font = "9px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.textAlign = 'center';
        ctx.fillText(m, pad + i * each + each / 2, base + 14); ctx.textAlign = 'left';
      });
      ctx.globalAlpha = 1;
    },
    // Tax regime advisory — old vs new comparison
    compare(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      const grow = Math.min(1, t / 1.2);
      const items = [{ l: 'OLD REGIME', v: 0.82, x: w * 0.3 }, { l: 'NEW REGIME', v: 0.58, x: w * 0.7, best: true }];
      const bw = w * 0.16, base = h - 44;
      items.forEach((it) => {
        const bh = (h - 90) * it.v * grow;
        ctx.fillStyle = it.best ? flag : faint; ctx.globalAlpha = it.best ? 0.9 : 0.6;
        ctx.fillRect(it.x - bw / 2, base - bh, bw, bh);
        ctx.fillStyle = mute; ctx.globalAlpha = 1; ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif"; ctx.textAlign = 'center';
        ctx.fillText(it.l, it.x, base + 16);
        if (it.best && grow > 0.9) { ctx.fillStyle = flag; ctx.font = F(10); ctx.fillText('✓ OPTIMAL', it.x, base - bh - 12); }
      });
      ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    },
    // Reconciliation — two columns, matching links
    reconcile(t) {
      const ink = V('--ink'), flag = V('--flag'), faint = V('--faint'), mute = V('--mute');
      const ax = w * 0.26, bx = w * 0.74, n = 5, y0 = 44, gap = (h - 80) / n;
      ctx.fillStyle = mute; ctx.font = "10px 'Helvetica Neue',Helvetica,Arial,sans-serif";
      ctx.fillText('BANK', ax - 14, 26); ctx.fillText('BOOKS', bx - 16, 26);
      for (let i = 0; i < n; i++) {
        const y = y0 + gap * i; const matched = t > i * 0.6 + 0.5;
        ctx.fillStyle = ink; ctx.globalAlpha = 0.7; ctx.fillRect(ax - 30, y, 50, 8); ctx.fillRect(bx - 20, y, 50, 8);
        ctx.strokeStyle = matched ? flag : faint; ctx.globalAlpha = matched ? 0.9 : 0.3; ctx.lineWidth = matched ? 1.4 : 1;
        ctx.setLineDash(matched ? [] : [2, 3]);
        ctx.beginPath(); ctx.moveTo(ax + 20, y + 4); ctx.lineTo(bx - 20, y + 4); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      if (t > n * 0.6 + 0.7) { ctx.fillStyle = flag; ctx.font = F(11); ctx.textAlign = 'center'; ctx.fillText('RECONCILED', w / 2, h - 16); ctx.textAlign = 'left'; }
    },
  };

  function loop(ts) {
    const t = (ts - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    (DRAW[active] || DRAW.triage)(t);
    raf = requestAnimationFrame(loop);
  }
  function setActive(name) { active = name; st = {}; t0 = performance.now(); if (RM) { ctx.clearRect(0, 0, w, h); (DRAW[active] || DRAW.triage)(2.5); } }
  function start() { if (RM) { setActive(active); return; } if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  // ── wire UI ───────────────────────────────────────────────────────────────
  const tabs = [...document.querySelectorAll('[data-role-tab]')];
  const groups = [...document.querySelectorAll('[data-role-group]')];
  const descEl = document.getElementById('xp-desc');
  function selectActivity(btn) {
    document.querySelectorAll('[data-anim].on').forEach((b) => b.classList.remove('on'));
    btn.classList.add('on');
    if (descEl) descEl.textContent = btn.dataset.desc || '';
    setActive(btn.dataset.anim);
  }
  function selectRole(role) {
    tabs.forEach((t) => t.classList.toggle('on', t.dataset.roleTab === role));
    groups.forEach((g) => { g.style.display = g.dataset.roleGroup === role ? '' : 'none'; });
    const first = document.querySelector(`[data-role-group="${role}"] [data-anim]`);
    if (first) selectActivity(first);
  }
  tabs.forEach((tb) => tb.addEventListener('click', () => selectRole(tb.dataset.roleTab)));
  document.querySelectorAll('[data-anim]').forEach((b) => b.addEventListener('click', () => selectActivity(b)));

  // init
  selectRole(tabs[0] ? tabs[0].dataset.roleTab : 'bnp');
  whenVisible(cv, start, stop);
})();
