/* globe.js — hero 3D order-flow globe.
   A rotating point-cloud sphere of global cross-asset trades. Auto-spins,
   drag to rotate (with momentum). A handful of points flag live and link.
   Monochrome; colours pulled from CSS vars. */

(function () {
  'use strict';
  const cv = document.getElementById('globe-canvas');
  if (!cv || !window.__viz) return;
  const { V, fitCanvas, whenVisible, RM } = window.__viz;

  let ctx, w, h, raf = null, t = 0;
  let yaw = 0.4, pitch = -0.42, vYaw = 0.0032, vPitch = 0;
  let dragging = false, px = 0, py = 0, lastDX = 0, lastDY = 0;

  const N = 620;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * 2.399963229;          // golden angle
    pts.push({ x: Math.cos(th) * rad, y, z: Math.sin(th) * rad });
  }

  // a few live "flagged" trades that pulse + carry an asset tag
  const TAGS = ['EQ', 'FX', 'FI', 'CMD', 'EQ', 'FX', 'DERIV', 'FI'];
  const flags = [];
  for (let k = 0; k < 8; k++) {
    const p = pts[(Math.random() * N) | 0];
    flags.push({ p, tag: TAGS[k % TAGS.length], phase: Math.random() * 6.28, on: 0 });
  }

  // great-circle rings for globe structure
  const rings = [];
  function buildRing(ax, ay, az, n) {
    const r = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      // circle in plane then rotate by (ax,ay,az) tilt — precompute base circle, tilt at draw
      r.push({ a });
    }
    return { pts: r, tilt: az };
  }
  rings.push({ tilt: 0 });          // equator
  rings.push({ tilt: 0.6 });
  rings.push({ tilt: -0.7 });

  function project(x, y, z, R) {
    // yaw around Y
    let cy = Math.cos(yaw), sy = Math.sin(yaw);
    let X = x * cy + z * sy;
    let Z = -x * sy + z * cy;
    // pitch around X
    let cx = Math.cos(pitch), sx = Math.sin(pitch);
    let Y = y * cx - Z * sx;
    let Z2 = y * sx + Z * cx;
    const camD = R * 3.2;
    const persp = camD / (camD - Z2 * R);
    return { sx: w / 2 + X * R * persp, sy: h / 2 + Y * R * persp, depth: Z2, persp };
  }

  function frame() {
    if (!ctx) return;
    t += 1 / 60;
    if (!dragging) { yaw += vYaw; pitch += vPitch; vPitch *= 0.94; if (Math.abs(vYaw) > 0.0032) vYaw *= 0.97; }
    pitch = Math.max(-1.1, Math.min(1.1, pitch));
    ctx.clearRect(0, 0, w, h);
    const ink = V('--ink'), flagc = V('--flag'), mute = V('--mute'), faint = V('--faint');
    const R = Math.min(w, h) * 0.40;

    // rings
    ctx.lineWidth = 1;
    for (const rg of rings) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        // base circle in XZ plane, then tilt around X by rg.tilt
        let x = Math.cos(a), z = Math.sin(a), y = 0;
        const ct = Math.cos(rg.tilt), st = Math.sin(rg.tilt);
        const y2 = y * ct - z * st, z2 = y * st + z * ct;
        const pr = project(x, y2, z2, R);
        ctx.globalAlpha = 0.10 + 0.10 * ((pr.depth + 1) / 2);
        ctx.strokeStyle = ink;
        if (!started) { ctx.moveTo(pr.sx, pr.sy); started = true; } else ctx.lineTo(pr.sx, pr.sy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // points (sorted back-to-front)
    const proj = pts.map((p) => ({ p, pr: project(p.x, p.y, p.z, R) }));
    proj.sort((a, b) => a.pr.depth - b.pr.depth);
    for (const o of proj) {
      const d = (o.pr.depth + 1) / 2;          // 0 back .. 1 front
      const size = (0.7 + d * 2.0) * o.pr.persp;
      ctx.globalAlpha = 0.10 + d * 0.55;
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(o.pr.sx, o.pr.sy, Math.max(0.3, size), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // flagged trades
    const screenFlags = [];
    for (const f of flags) {
      const pr = project(f.p.x, f.p.y, f.p.z, R);
      const d = (pr.depth + 1) / 2;
      f.on = Math.max(0, Math.min(1, f.on + 0.02));
      const pulse = (Math.sin(t * 2.4 + f.phase) + 1) / 2;
      if (pr.depth > -0.1) {                     // only when on near/front hemisphere
        ctx.globalAlpha = (0.4 + d * 0.6);
        ctx.strokeStyle = flagc; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, 6 + pulse * 5, 0, 6.283); ctx.stroke();
        ctx.fillStyle = flagc; ctx.beginPath(); ctx.arc(pr.sx, pr.sy, 2.2, 0, 6.283); ctx.fill();
        screenFlags.push({ x: pr.sx, y: pr.sy, tag: f.tag, d });
      }
    }
    // link two of the front flags (cross-market correlation)
    if (screenFlags.length >= 2) {
      ctx.globalAlpha = 0.35; ctx.strokeStyle = flagc; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      const a = screenFlags[0], b = screenFlags[screenFlags.length - 1];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    // tags
    ctx.globalAlpha = 1; ctx.font = "600 9px 'Helvetica Neue', Helvetica, Arial, sans-serif";
    for (const s of screenFlags) {
      ctx.globalAlpha = 0.5 + s.d * 0.5; ctx.fillStyle = flagc;
      ctx.fillText(s.tag, s.x + 9, s.y - 8);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }

  function staticFrame() {
    ctx.clearRect(0, 0, w, h);
    const ink = V('--ink'); const R = Math.min(w, h) * 0.40;
    const proj = pts.map((p) => ({ p, pr: project(p.x, p.y, p.z, R) }));
    proj.sort((a, b) => a.pr.depth - b.pr.depth);
    for (const o of proj) { const d = (o.pr.depth + 1) / 2; ctx.globalAlpha = 0.1 + d * 0.55; ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(o.pr.sx, o.pr.sy, 0.7 + d * 2, 0, 6.28); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  function build() { const r = fitCanvas(cv); ctx = r.ctx; w = r.w; h = r.h; }
  function start() { if (RM) { build(); staticFrame(); return; } if (!raf) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  // drag to rotate
  function down(e) { dragging = true; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); px = e.clientX; py = e.clientY; lastDX = lastDY = 0; }
  function move(e) {
    if (!dragging) return;
    const dx = (e.clientX - px), dy = (e.clientY - py);
    yaw += dx * 0.008; pitch += dy * 0.006; lastDX = dx; lastDY = dy; px = e.clientX; py = e.clientY;
  }
  function up() {
    if (!dragging) return; dragging = false;
    vYaw = lastDX * 0.008 || 0.0032; vPitch = lastDY * 0.006;
    if (Math.abs(vYaw) < 0.0032) vYaw = 0.0032;
  }
  cv.style.cursor = 'grab';
  cv.addEventListener('pointerdown', (e) => { cv.style.cursor = 'grabbing'; down(e); });
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', () => { cv.style.cursor = 'grab'; up(); });

  build();
  window.addEventListener('resize', () => { build(); if (RM) staticFrame(); });
  whenVisible(cv, start, stop);
})();
