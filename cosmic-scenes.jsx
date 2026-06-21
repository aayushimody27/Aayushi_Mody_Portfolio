// cosmic-scenes.jsx — celestial "sense of scale" fun-fact scenes.
// Monochrome / Helvetica. Circles as celestial bodies + typographic facts.
// Depends on animations.jsx (Stage, Sprite, useSprite, Easing, clamp, interpolate).

const HELV = "'Helvetica Neue', Helvetica, Arial, 'Liberation Sans', sans-serif";

// Theme is provided by the host so the Paper/Void tweak can flip everything.
const CosmicCtx = React.createContext({
  ink: '#16140E', paper: '#ECE9E1',
  mute: 'rgba(22,20,14,0.55)', faint: 'rgba(22,20,14,0.14)',
  body: '#16140E', glow: 'rgba(22,20,14,0.06)', motion: true,
});
const useCosmic = () => React.useContext(CosmicCtx);

// ── tiny helpers ─────────────────────────────────────────────────────────────
// fade/slide a block in over [in0,in0+inDur] and out over the last outDur of dur
function reveal(localTime, dur, { in0 = 0, inDur = 0.6, outDur = 0.5, rise = 14 } = {}) {
  const outStart = Math.max(in0 + inDur, dur - outDur);
  if (localTime < in0) return { opacity: 0, ty: rise };
  if (localTime < in0 + inDur) {
    const t = Easing.easeOutCubic(clamp((localTime - in0) / inDur, 0, 1));
    return { opacity: t, ty: (1 - t) * rise };
  }
  if (localTime > outStart) {
    const t = Easing.easeInCubic(clamp((localTime - outStart) / outDur, 0, 1));
    return { opacity: 1 - t, ty: -t * 8 };
  }
  return { opacity: 1, ty: 0 };
}

// ── primitive: a celestial body (circle) ──────────────────────────────────────
function Body({ cx, cy, d, fill = true, color, stroke = 1, opacity = 1, dashed = false }) {
  const { body } = useCosmic();
  const c = color || body;
  return (
    <div style={{
      position: 'absolute',
      left: cx - d / 2, top: cy - d / 2,
      width: d, height: d, borderRadius: '50%',
      background: fill ? c : 'transparent',
      border: fill ? 'none' : `${stroke}px ${dashed ? 'dashed' : 'solid'} ${c}`,
      opacity,
      willChange: 'transform, opacity',
    }} />
  );
}

// label tick: a thin leader line + caption, used to annotate bodies
function Tick({ x, y, w = 0, h = 0, label, sub, align = 'left', opacity = 1 }) {
  const { ink, mute, faint } = useCosmic();
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h,
        borderLeft: w === 0 ? `1px solid ${faint}` : 'none',
        borderTop: h === 0 ? `1px solid ${faint}` : 'none' }} />
      {label && <div style={{ position: 'absolute', left: align === 'right' ? 'auto' : w + 12,
        right: align === 'right' ? -(w) + 0 : 'auto',
        top: h - 8, fontFamily: HELV, fontSize: 13, letterSpacing: '0.18em',
        textTransform: 'uppercase', color: mute, whiteSpace: 'nowrap',
        textAlign: align }}>{label}</div>}
      {sub && <div style={{ position: 'absolute', left: w + 12, top: h + 10,
        fontFamily: HELV, fontSize: 15, color: ink, whiteSpace: 'nowrap' }}>{sub}</div>}
    </div>
  );
}

// scene index counter, top-left
function SceneTag({ n, total = 6, title }) {
  const { mute } = useCosmic();
  return (
    <div style={{ position: 'absolute', left: 64, top: 56, fontFamily: HELV, color: mute }}>
      <span style={{ fontSize: 13, letterSpacing: '0.22em' }}>
        {String(n).padStart(2, '0')} <span style={{ opacity: 0.5 }}>/ {String(total).padStart(2, '0')}</span>
      </span>
      <span style={{ fontSize: 13, letterSpacing: '0.22em', marginLeft: 18, textTransform: 'uppercase' }}>{title}</span>
    </div>
  );
}

// big typographic fact block, bottom-left
function Fact({ eyebrow, headline, sub, localTime, dur, x = 64, bottom = 84, max = 760 }) {
  const { ink, mute } = useCosmic();
  const r1 = reveal(localTime, dur, { in0: 0.25, inDur: 0.7 });
  const r2 = reveal(localTime, dur, { in0: 0.5, inDur: 0.7 });
  const r3 = reveal(localTime, dur, { in0: 0.8, inDur: 0.7 });
  return (
    <div style={{ position: 'absolute', left: x, bottom, maxWidth: max }}>
      {eyebrow && <div style={{ opacity: r1.opacity, transform: `translateY(${r1.ty}px)`,
        fontFamily: HELV, fontSize: 14, letterSpacing: '0.28em', textTransform: 'uppercase',
        color: mute, marginBottom: 18 }}>{eyebrow}</div>}
      <div style={{ opacity: r2.opacity, transform: `translateY(${r2.ty}px)`,
        fontFamily: HELV, fontWeight: 700, fontSize: 58, lineHeight: 1.04,
        letterSpacing: '-0.02em', color: ink, textWrap: 'balance' }}>{headline}</div>
      {sub && <div style={{ opacity: r3.opacity, transform: `translateY(${r3.ty}px)`,
        fontFamily: HELV, fontSize: 21, lineHeight: 1.4, color: mute, marginTop: 20,
        maxWidth: 560, textWrap: 'pretty' }}>{sub}</div>}
    </div>
  );
}

// rolling number counter
function countup(progress, to, ease = Easing.easeOutCubic) {
  return Math.round(ease(clamp(progress, 0, 1)) * to);
}
function fmt(n) { return n.toLocaleString('en-US'); }

// ════════════════════════════════════════════════════════════════════════════
// SCENES
// ════════════════════════════════════════════════════════════════════════════

// 00 — INTRO
function SceneIntro() {
  const { localTime, duration } = useSprite();
  const { ink, mute, body, motion } = useCosmic();
  const r = reveal(localTime, duration, { in0: 0.3, inDur: 0.9, outDur: 0.6, rise: 18 });
  const pulse = motion ? 1 + 0.06 * Math.sin(localTime * 1.6) : 1;
  const dotD = 18 * pulse;
  return (
    <>
      <div style={{ position: 'absolute', left: '50%', top: 300, transform: 'translateX(-50%)' }}>
        <div style={{ position: 'absolute', left: -dotD / 2, top: -dotD / 2, width: dotD, height: dotD,
          borderRadius: '50%', background: body }} />
        <div style={{ position: 'absolute', left: -60, top: -60, width: 120, height: 120,
          borderRadius: '50%', border: `1px solid ${mute}`, opacity: 0.25 * r.opacity,
          transform: `scale(${1 + (localTime % 3) / 3 * 0.6})` }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center',
        opacity: r.opacity, transform: `translateY(${r.ty}px)` }}>
        <div style={{ fontFamily: HELV, fontSize: 15, letterSpacing: '0.4em',
          textTransform: 'uppercase', color: mute }}>A Sense of Scale</div>
        <div style={{ fontFamily: HELV, fontWeight: 700, fontSize: 64, letterSpacing: '-0.025em',
          color: ink, marginTop: 22, lineHeight: 1.02 }}>How big. How far.</div>
        <div style={{ fontFamily: HELV, fontSize: 20, color: mute, marginTop: 18 }}>
          Six facts about the size and distance of things, told in circles.
        </div>
      </div>
    </>
  );
}

// 01 — THE SUN (a million Earths)
function SceneSun() {
  const { localTime, duration } = useSprite();
  const { mute } = useCosmic();
  const grow = Easing.easeOutCubic(clamp(localTime / 1.4, 0, 1));
  const sunD = 470 * grow;
  const cx = 470, cy = 360;
  const earthOpacity = clamp((localTime - 1.2) / 0.6, 0, 1);
  const n = countup((localTime - 0.5) / 3.0, 1300000);
  return (
    <>
      <SceneTag n={1} title="The Sun" />
      <Body cx={cx} cy={cy} d={sunD} />
      {/* Earth, tiny — parked in clear space lower-left */}
      <Body cx={150} cy={560} d={6} opacity={earthOpacity} />
      <div style={{ position: 'absolute', left: 166, top: 553, opacity: earthOpacity,
        fontFamily: HELV, fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: mute }}>Earth · 1 px</div>
      <Fact
        eyebrow="Volume"
        headline={<>You could pour <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(n)}</span> Earths into the Sun.</>}
        sub="And the Sun is a perfectly average star — 99.86% of the whole solar system's mass is just… it."
        localTime={localTime} dur={duration} x={760} max={420} bottom={300}
      />
    </>
  );
}

// 02 — LIGHT (8 min 20 s)
function SceneLight() {
  const { localTime, duration } = useSprite();
  const { mute, body, faint } = useCosmic();
  const cyL = 232;
  const xSun = 230, xEarth = 1050;
  const travel = clamp((localTime - 0.8) / 4.2, 0, 1);
  const px = xSun + (xEarth - xSun) * Easing.easeInOutSine(travel);
  // clock 0:00 → 8:20 (500s)
  const secs = Math.round(travel * 500);
  const mm = Math.floor(secs / 60), ss = secs % 60;
  return (
    <>
      <SceneTag n={2} title="Light" />
      {/* path */}
      <div style={{ position: 'absolute', left: xSun, top: cyL, width: xEarth - xSun, height: 0,
        borderTop: `1px dashed ${faint}` }} />
      <Body cx={xSun} cy={cyL} d={104} />
      <Body cx={xEarth} cy={cyL} d={24} fill={false} stroke={2} />
      {/* photon */}
      <div style={{ position: 'absolute', left: px - 5, top: cyL - 5, width: 10, height: 10,
        borderRadius: '50%', background: body, opacity: travel > 0 && travel < 1 ? 1 : 0.0,
        boxShadow: `0 0 0 6px ${faint}` }} />
      <div style={{ position: 'absolute', left: xSun - 6, top: cyL + 70, fontFamily: HELV, fontSize: 12,
        letterSpacing: '0.18em', textTransform: 'uppercase', color: mute }}>Sun</div>
      <div style={{ position: 'absolute', left: xEarth - 14, top: cyL + 26, fontFamily: HELV, fontSize: 12,
        letterSpacing: '0.18em', textTransform: 'uppercase', color: mute }}>Earth</div>
      {/* clock */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center',
        fontFamily: HELV, fontWeight: 700, fontSize: 40, letterSpacing: '0.04em', color: body,
        fontVariantNumeric: 'tabular-nums' }}>
        {mm}:{String(ss).padStart(2, '0')}
      </div>
      <Fact
        eyebrow="Distance · 150 million km"
        headline="The sunlight on your skin left the Sun 8 min 20 s ago."
        sub="Look at the Sun and you see the past. If it vanished, we wouldn't notice for over eight minutes."
        localTime={localTime} dur={duration} max={680}
      />
    </>
  );
}

// 03 — JUPITER
function SceneJupiter() {
  const { localTime, duration } = useSprite();
  const { mute, body } = useCosmic();
  const cx = 410, cy = 350;
  const grow = Easing.easeOutCubic(clamp(localTime / 1.3, 0, 1));
  const jD = 380 * grow;
  // a scatter of tiny earths drifting toward Jupiter
  const n = countup((localTime - 1.2) / 2.2, 1300);
  return (
    <>
      <SceneTag n={3} title="Jupiter" />
      <Body cx={cx} cy={cy} d={jD} />
      {/* great red spot ~ a hollow ring (Earth-sized storm) */}
      <Body cx={cx + jD * 0.16} cy={cy + jD * 0.12} d={Math.max(0, jD * 0.13)} fill={false} stroke={2} opacity={0.5 * grow} />
      <div style={{ position: 'absolute', left: cx + jD * 0.16 + 10, top: cy + jD * 0.12 - 7,
        fontFamily: HELV, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase',
        color: body, opacity: 0.65 * grow }}>1 Earth</div>
      <Fact
        eyebrow="Volume"
        headline={<><span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(n)}</span> Earths would fit inside Jupiter.</>}
        sub="Its Great Red Spot — that one swirling storm — is itself wide enough to swallow our entire planet whole."
        localTime={localTime} dur={duration} x={760} max={430} bottom={300}
      />
    </>
  );
}

// 04 — THE MOON drifting away
function SceneMoon() {
  const { localTime, duration } = useSprite();
  const { mute, faint, body } = useCosmic();
  const cx = 380, cy = 360;
  const drift = Easing.easeInOutSine(clamp((localTime - 0.6) / 4, 0, 1));
  const moonX = cx + 250 + drift * 120;
  return (
    <>
      <SceneTag n={4} title="The Moon" />
      <Body cx={cx} cy={cy} d={150} />
      {/* orbit hint */}
      <div style={{ position: 'absolute', left: cx - (moonX - cx) - 24, top: cy - (moonX - cx) - 24,
        width: (moonX - cx + 24) * 2, height: (moonX - cx + 24) * 2, borderRadius: '50%',
        border: `1px dashed ${faint}` }} />
      <Body cx={moonX} cy={cy} d={42} />
      {/* arrow of drift */}
      <div style={{ position: 'absolute', left: moonX + 30, top: cy - 1, width: 70, height: 0,
        borderTop: `1px solid ${mute}`, opacity: 0.6 }} />
      <div style={{ position: 'absolute', left: cx - 16, top: cy + 86, fontFamily: HELV, fontSize: 12,
        letterSpacing: '0.18em', textTransform: 'uppercase', color: mute }}>Earth</div>
      <Fact
        eyebrow="Distance · 384,400 km, and rising"
        headline="The Moon drifts 3.8 cm farther from us every year."
        sub="About the pace your fingernails grow. A billion years ago it loomed far larger in the sky than it does tonight."
        localTime={localTime} dur={duration} x={760} max={430} bottom={300}
      />
    </>
  );
}

// 05 — PROXIMA CENTAURI (the void)
function SceneProxima() {
  const { localTime, duration } = useSprite();
  const { mute, faint, body, motion } = useCosmic();
  const cyL = 330;
  const starOp = clamp((localTime - 1.6) / 1.2, 0, 1);
  const twinkle = motion ? 0.7 + 0.3 * Math.sin(localTime * 4) : 1;
  // scale bar sweeping across the gap
  const sweep = clamp((localTime - 0.6) / 3.5, 0, 1);
  return (
    <>
      <SceneTag n={5} title="The Nearest Star" />
      <Body cx={150} cy={cyL} d={70} />
      <div style={{ position: 'absolute', left: 120, top: cyL + 52, fontFamily: HELV, fontSize: 12,
        letterSpacing: '0.18em', textTransform: 'uppercase', color: mute }}>Our Sun</div>
      {/* the gap line */}
      <div style={{ position: 'absolute', left: 150, top: cyL, width: 980 * sweep, height: 0,
        borderTop: `1px solid ${faint}` }} />
      {/* Proxima, tiny */}
      <div style={{ position: 'absolute', left: 1130 - 4, top: cyL - 4, width: 8, height: 8,
        borderRadius: '50%', background: body, opacity: starOp * twinkle,
        boxShadow: `0 0 0 5px ${faint}` }} />
      <div style={{ position: 'absolute', left: 1078, top: cyL + 20, fontFamily: HELV, fontSize: 12,
        letterSpacing: '0.16em', textTransform: 'uppercase', color: mute, opacity: starOp }}>Proxima</div>
      <Fact
        eyebrow="Distance · 4.24 light-years"
        headline="The closest star is 40 trillion km away."
        sub="If the Sun were here and Proxima Centauri a marble, you'd have to walk roughly 100 km to place it. Space is mostly the space."
        localTime={localTime} dur={duration} max={700} />
    </>
  );
}

// 06 — THE MILKY WAY
function SceneGalaxy() {
  const { localTime, duration } = useSprite();
  const { mute, body, faint, motion } = useCosmic();
  const cx = 410, cy = 350;
  const spin = motion ? localTime * 0.18 : 0.4;
  const appear = Easing.easeOutCubic(clamp(localTime / 1.6, 0, 1));
  // build a spiral of dots
  const dots = [];
  const N = 200;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const arm = i % 2;
    const ang = t * Math.PI * 4 + arm * Math.PI + spin;
    const rad = 24 + t * 250;
    const dx = Math.cos(ang) * rad;
    const dy = Math.sin(ang) * rad * 0.42; // flatten = disc seen near-edge
    const size = 1.5 + (1 - t) * 2.5;
    const op = (0.25 + 0.6 * (1 - t)) * appear;
    dots.push(<div key={i} style={{ position: 'absolute', left: cx + dx - size / 2, top: cy + dy - size / 2,
      width: size, height: size, borderRadius: '50%', background: body, opacity: op }} />);
  }
  // the Sun's place in the suburbs
  const sunAng = 0.62 * Math.PI * 4 + spin;
  const sunRad = 24 + 0.62 * 250;
  const sx = cx + Math.cos(sunAng) * sunRad, sy = cy + Math.sin(sunAng) * sunRad * 0.42;
  return (
    <>
      <SceneTag n={6} title="The Milky Way" />
      <div style={{ position: 'absolute', left: cx - 30, top: cy - 30, width: 60, height: 60,
        borderRadius: '50%', background: body, opacity: appear,
        filter: 'blur(6px)' }} />
      {dots}
      {/* you are here */}
      <div style={{ position: 'absolute', left: sx - 4, top: sy - 4, width: 8, height: 8,
        borderRadius: '50%', border: `1.5px solid ${body}`, opacity: appear }} />
      <div style={{ position: 'absolute', left: sx + 12, top: sy - 8, fontFamily: HELV, fontSize: 11,
        letterSpacing: '0.16em', textTransform: 'uppercase', color: mute, opacity: appear }}>You are here</div>
      <Fact
        eyebrow="Diameter · 100,000 light-years"
        headline="Home is one dot in 100+ billion."
        sub="Light needs 100,000 years to cross our galaxy — and there are roughly two trillion galaxies beyond it."
        localTime={localTime} dur={duration} x={760} max={430} bottom={300} />
    </>
  );
}

// 07 — OUTRO
function SceneOutro() {
  const { localTime, duration } = useSprite();
  const { ink, mute, body, motion } = useCosmic();
  const r = reveal(localTime, duration, { in0: 0.3, inDur: 0.9, outDur: 0.6, rise: 16 });
  const dotD = 12 + (motion ? 4 * Math.sin(localTime * 1.4) : 0);
  return (
    <>
      <div style={{ position: 'absolute', left: '50%', top: 270, transform: 'translateX(-50%)',
        width: dotD, height: dotD, marginLeft: -dotD / 2, borderRadius: '50%', background: body,
        opacity: r.opacity }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 320, textAlign: 'center',
        opacity: r.opacity, transform: `translateY(${r.ty}px)` }}>
        <div style={{ fontFamily: HELV, fontWeight: 700, fontSize: 52, letterSpacing: '-0.025em',
          color: ink, lineHeight: 1.05 }}>Everything is a circle.<br />Everything is far away.</div>
        <div style={{ fontFamily: HELV, fontSize: 18, color: mute, marginTop: 24 }}>
          Scale is just a matter of where you choose to stand.
        </div>
      </div>
    </>
  );
}

Object.assign(window, {
  CosmicCtx, useCosmic, HELV,
  SceneIntro, SceneSun, SceneLight, SceneJupiter, SceneMoon, SceneProxima, SceneGalaxy, SceneOutro,
});
