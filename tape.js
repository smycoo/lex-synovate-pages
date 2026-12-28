/* A brief, tied in pink tape. Drawn in fine lines like an engraving, with the tape as the one bright thing on the page.
   The loose ends move as slowly as cloth does. It stops when it's off the screen, and stands still for anyone who has asked for less motion. */
(() => {
  const c = document.getElementById("tape"); if (!c) return;
  const x = c.getContext("2d"), hero = c.parentElement, note = document.getElementById("tapeNote"), still = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, H = 0, light = 0.4, aim = 0.4, raf = 0, last = 0, seen = true; const began = performance.now();
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
  const ink = (a) => `rgba(196,203,220,${a})`, pink = (a, k = 0.5) => `rgba(${Math.round(mix(168, 246, k))},${Math.round(mix(72, 172, k))},${Math.round(mix(100, 186, k))},${a})`;

  function size() { const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return; W = r.width; H = r.height; c.width = Math.round(W * d); c.height = Math.round(H * d); x.setTransform(d, 0, 0, d, 0, 0); draw(still.matches ? 1e6 : performance.now() - began); }
  /** Beside the words on a wide screen, below them on a narrow one. */
  const place = () => { if (W > 900) return { cx: W * 0.72, cy: H * 0.5, s: clamp(H / 760, 0.74, 1.15) }; const h = Math.min(W * 1.02, 480); return { cx: W * 0.5, cy: H - h * 0.5 - 52, s: clamp(h / 640, 0.5, 0.78) }; };
  const cubic = (p, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; return [a * p[0] + b * p[2] + d * p[4] + e * p[6], a * p[1] + b * p[3] + d * p[5] + e * p[7]]; };

  /** A length of tape: lines running along it, closer together where it turns away from the light. */
  function ribbon(path, wide, twist, upto, alpha) {
    const n = 64, pts = []; for (let i = 0; i <= n; i++) { const t = (i / n) * upto; pts.push([...path(t), t]); }
    const at = pts.map(([px, py, t], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, f = Math.cos(twist(t)); return { px, py, nx: -dy / l, ny: dx / l, f }; });
    const edge = (j) => { x.beginPath(); at.forEach((p, i) => { const o = j * wide * mix(0.16, 1, Math.abs(p.f)); x[i ? "lineTo" : "moveTo"](p.px + p.nx * o, p.py + p.ny * o); }); };
    x.beginPath(); at.forEach((p, i) => { const o = wide * mix(0.16, 1, Math.abs(p.f)); x[i ? "lineTo" : "moveTo"](p.px + p.nx * o, p.py + p.ny * o); }); [...at].reverse().forEach((p) => { const o = -wide * mix(0.16, 1, Math.abs(p.f)); x.lineTo(p.px + p.nx * o, p.py + p.ny * o); }); x.closePath(); x.fillStyle = "#0d1426"; x.globalAlpha = 0.85 * alpha; x.fill(); x.globalAlpha = alpha; x.fillStyle = pink(0.34, 0.12); x.fill();
    for (let j = 0; j <= 8; j++) { const v = j / 4 - 1, rim = j === 0 || j === 8; x.lineWidth = rim ? 1.5 : 0.9; x.strokeStyle = pink(rim ? 0.95 : 0.42 + 0.22 * Math.cos(v * 3), rim ? 0.72 : 0.5); edge(v); x.stroke(); } x.globalAlpha = 1;
  }

  function draw(t) {
    const g = place(), s = g.s, sec = still.matches ? 0 : t / 1000, come = ease(clamp(t / 1500)), tie = ease(clamp((t - 900) / 1500)), bow = ease(clamp((t - 1900) / 1100)), loose = ease(clamp((t - 2100) / 1700)); x.clearRect(0, 0, W, H); x.lineJoin = x.lineCap = "round";
    const glow = x.createRadialGradient(g.cx + (light - 0.5) * 300 * s, g.cy - 60 * s, 20, g.cx, g.cy, 520 * s); glow.addColorStop(0, "rgba(58,70,106,.5)"); glow.addColorStop(0.5, "rgba(26,35,60,.36)"); glow.addColorStop(1, "rgba(10,15,28,0)"); x.fillStyle = glow; x.fillRect(0, 0, W, H);

    // The brief: folded long, a few papers deep, with its back sheet uppermost.
    const w = 168 * s, h = 262 * s, turn = -0.13; x.save(); x.translate(g.cx, g.cy); x.rotate(turn); x.globalAlpha = come;
    for (let i = 9; i >= 0; i--) { const o = i * 4.2 * s, skew = Math.sin(i * 2.3) * 2.2 * s; x.beginPath(); x.rect(-w + o * 0.75 + skew, -h + o, w * 2, h * 2); x.fillStyle = i ? "#0c1323" : "#111a30"; x.fill(); x.strokeStyle = ink(i ? 0.2 + 0.03 * (9 - i) : 0.72); x.lineWidth = i ? 0.9 : 1.4; x.stroke(); }
    // Ruled by hand: two lines down the margin, and writing too fine to read. What it says is nobody else's business.
    x.strokeStyle = ink(0.26); x.lineWidth = 0.9; for (const m of [-w + 34 * s, -w + 38 * s]) { x.beginPath(); x.moveTo(m, -h); x.lineTo(m, h); x.stroke(); }
    const hatch = (y, from, to, seed, a) => { x.strokeStyle = ink(a); x.lineWidth = 0.9; x.beginPath(); for (let k = 0; k <= 90; k++) { const u = k / 90, gap = Math.sin(u * 31 + seed * 3) > 0.72, px = mix(from, to, u), py = y + (Math.sin(u * 160 + seed * 9) * 2.7 + Math.sin(u * 71 + seed) * 1.7) * s; gap || !k ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke(); };
    const near = 0.2 + 0.26 * (1 - Math.abs(light - 0.5)); [[-206, 0.86], [-182, 0.6], [-140, 0.92], [-120, 0.88], [-100, 0.5], [92, 0.9], [112, 0.82], [132, 0.93], [152, 0.42], [204, 0.7]].forEach(([y, l], i) => hatch(y * s, -w + 54 * s, mix(-w + 54 * s, w - 24 * s, l), i + 1, near));
    x.restore();

    // The tape goes round both ways, and is tied where it crosses.
    const co = Math.cos(turn), si = Math.sin(turn), on = (px, py) => [g.cx + (px * co - py * si), g.cy + (px * si + py * co)], kx = 18 * s, ky = -22 * s, [X, Y] = on(kx, ky), wide = 11.5 * s, flat = () => 0.12;
    if (tie > 0) { ribbon((t) => on(mix(-w, w + 6 * s, t), ky + Math.sin(t * Math.PI) * -5 * s), wide, flat, Math.max(0.02, tie), 1); ribbon((t) => on(kx + Math.sin(t * Math.PI) * 3 * s, mix(-h, h + 36 * s, t)), wide, flat, Math.max(0.02, tie), 1); }
    if (loose > 0) {
      const a = Math.sin(sec * 0.42) * 20 * s, b = Math.sin(sec * 0.35 + 1.4) * 24 * s, far = W > 900;
      ribbon((t) => cubic([X, Y, X + 90 * s, Y + 120 * s, X + 60 * s + a, Y + 220 * s, X + (far ? 250 : 170) * s + b, Y + 330 * s], t), wide, (t) => t * 5.2 + Math.sin(sec * 0.3) * 0.35, Math.max(0.02, loose), 1);
      ribbon((t) => cubic([X, Y, X - 70 * s, Y + 90 * s, X - 220 * s + b, Y + 70 * s, X - (far ? 262 : 210) * s + a, Y + 236 * s], t), wide, (t) => t * 4.4 + 0.3 + Math.sin(sec * 0.27 + 2) * 0.35, Math.max(0.02, loose), 1);
    }
    if (bow > 0) { const sw = Math.sin(sec * 0.5) * 3 * s, loop = (d) => (t) => { const q = cubic([0, 0, d * 118 * s, -118 * s, d * 176 * s, 16 * s + sw * d, 0, 0], t); return [X + q[0] * mix(0.2, 1, bow), Y + q[1] * mix(0.2, 1, bow)]; }; for (const d of [-1, 1]) ribbon(loop(d), wide, (t) => (t - 0.5) * 2.5, 1, bow);
      x.save(); x.translate(X, Y); x.rotate(turn + 0.1); x.globalAlpha = bow; x.beginPath(); x.ellipse(0, 0, 15 * s, 13 * s, 0, 0, 7); x.fillStyle = "#1a1226"; x.fill(); x.fillStyle = pink(0.42, 0.2); x.fill(); x.strokeStyle = pink(1, 0.75); x.lineWidth = 1.5; x.stroke(); x.lineWidth = 0.9; x.strokeStyle = pink(0.6, 0.6); for (const q of [-7, -2, 3, 8]) { x.beginPath(); x.moveTo(q * s, -10 * s); x.quadraticCurveTo((q + 3) * s, 0, q * s, 10 * s); x.stroke(); } x.restore(); }
    if (note) { const [nx, ny] = on(w + 8 * s, -h * 0.62), wideNote = W > 900; hero.style.setProperty("--px", wideNote ? `${Math.min(nx, W - 190)}px` : "20px"); hero.style.setProperty("--py", wideNote ? `${ny}px` : `${H - 34}px`); note.style.opacity = bow; }
  }
  const tick = (now) => { raf = 0; if (!seen || document.hidden || still.matches) return; if (now - last > 30) { last = now; light += (aim - light) * 0.04; draw(now - began); } raf = requestAnimationFrame(tick); }, go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  hero.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") aim = clamp((e.clientX - W * 0.45) / (W * 0.55), 0.05, 0.95); }, { passive: true }); hero.addEventListener("pointerleave", () => { aim = 0.4; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(c); new ResizeObserver(size).observe(c); document.addEventListener("visibilitychange", go); still.addEventListener("change", () => { size(); go(); });
})();
