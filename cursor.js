/* cursor.js — surveillance "target-acquisition" reticle cursor.
   A reticle tracks the pointer; over interactive elements it locks on
   with corner brackets + a readout. All colour pulled from CSS vars,
   so theme / signal tweaks flow through. Disabled on touch / reduced-motion. */

(function () {
  // Enable when a fine pointer (mouse/trackpad/pen) exists. Pure-touch
  // devices report no fine pointer, so the reticle stays off there.
  const hasFine = window.matchMedia('(any-pointer: fine)').matches
               || window.matchMedia('(pointer: fine)').matches;
  if (!hasFine) return;

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── build DOM ──────────────────────────────────────────────────────────
  const root = document.createElement('div');
  root.className = 'reticle';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="ret-ring">
      <span class="ret-tick t"></span><span class="ret-tick r"></span>
      <span class="ret-tick b"></span><span class="ret-tick l"></span>
    </div>
    <div class="ret-box">
      <span class="rc tl"></span><span class="rc tr"></span>
      <span class="rc bl"></span><span class="rc br"></span>
    </div>
    <div class="ret-dot"></div>
    <div class="ret-tag"><span class="ret-tag-dot"></span><span class="ret-tag-txt">TRACKING</span></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('has-reticle');

  const ring = root.querySelector('.ret-ring');
  const box  = root.querySelector('.ret-box');
  const dot  = root.querySelector('.ret-dot');
  const tag  = root.querySelector('.ret-tag');
  const tagTxt = root.querySelector('.ret-tag-txt');

  // ── state ──────────────────────────────────────────────────────────────
  let mx = innerWidth / 2, my = innerHeight / 2;   // true pointer
  let rx = mx, ry = my;                             // eased ring position
  let target = null;                               // locked element
  let tRect = null;                                // its rect (live)
  let visible = false, down = false;
  let raf = null;

  const LOCK_SEL = 'a, button, .art-card, .xp-act, .xp-tab, .chip, .van, .award, [data-cursor]';

  function labelFor(el) {
    if (el.dataset && el.dataset.cursor && el.dataset.cursor !== 'true') return el.dataset.cursor.toUpperCase();
    if (el.classList.contains('art-card')) return 'INSPECT';
    if (el.classList.contains('xp-act'))   return 'REPLAY';
    if (el.classList.contains('xp-tab'))   return 'SWITCH ROLE';
    if (el.classList.contains('chip'))     return 'SUBJECT';
    if (el.classList.contains('award') || el.classList.contains('van')) return 'DETAIL';
    if (el.tagName === 'A')      return 'OPEN';
    if (el.tagName === 'BUTTON') return 'SELECT';
    return 'TARGET';
  }

  // ── pointer events ─────────────────────────────────────────────────────
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    mx = e.clientX; my = e.clientY;
    if (!visible) { visible = true; root.classList.add('on'); rx = mx; ry = my; }
    const hit = e.target.closest ? e.target.closest(LOCK_SEL) : null;
    if (hit !== target) {
      target = hit;
      if (target) {
        root.classList.add('lock');
        tagTxt.textContent = labelFor(target);
      } else {
        root.classList.remove('lock');
        tagTxt.textContent = 'TRACKING';
      }
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    down = true; root.classList.add('down');
  });
  window.addEventListener('pointerup', () => { down = false; root.classList.remove('down'); });

  window.addEventListener('mouseleave', () => { visible = false; root.classList.remove('on'); });
  window.addEventListener('blur', () => { visible = false; root.classList.remove('on'); });
  document.addEventListener('mouseenter', () => { if (mx) { visible = true; root.classList.add('on'); } });

  // keep box glued to a moving / scrolling target
  function refreshRect() { if (target && target.isConnected) tRect = target.getBoundingClientRect(); else { tRect = null; } }
  window.addEventListener('scroll', refreshRect, { passive: true });
  window.addEventListener('resize', refreshRect);

  // ── render loop ────────────────────────────────────────────────────────
  function frame() {
    // ease ring toward pointer (snappier when free, looser when locked)
    const k = RM ? 1 : (target ? 0.32 : 0.2);
    rx += (mx - rx) * k; ry += (my - ry) * k;

    // dot rides the exact pointer
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;

    if (target && target.isConnected) {
      tRect = target.getBoundingClientRect();
      const pad = 7;
      const bx = tRect.left - pad, by = tRect.top - pad;
      const bw = tRect.width + pad * 2, bh = tRect.height + pad * 2;
      box.style.transform = `translate(${bx}px, ${by}px)`;
      box.style.width = bw + 'px';
      box.style.height = bh + 'px';
      // ring eases toward the target centre so the morph reads as "acquiring"
      const cx = tRect.left + tRect.width / 2, cy = tRect.top + tRect.height / 2;
      ring.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      // tag sits just below the locked box
      tag.style.transform = `translate(${cx}px, ${by + bh + 12}px) translate(-50%, 0)`;
    } else {
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      tag.style.transform = `translate(${rx}px, ${ry + 26}px) translate(-50%, 0)`;
    }

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // pause loop when tab hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf), raf = null; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
})();
