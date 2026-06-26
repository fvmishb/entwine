// The engine: derive two "pendulums" (one per person) from names + a date,
// then plot the classic lateral-harmonograph curve. The drawing is the
// physical interference of the two people's motion — "the shape of you two."

import { hashString, makeRng, ranged, normalizeName } from './seed.js';

// A harmonograph draws:
//   x(t) = Ax1*sin(fx1*t + px1)*e^(-d1*t) + Ax2*sin(fx2*t + px2)*e^(-d2*t)
//   y(t) = Ay1*sin(fy1*t + py1)*e^(-d3*t) + Ay2*sin(fy2*t + py2)*e^(-d4*t)
// Person A owns one pendulum (the *1 terms), Person B the other (*2 terms).
// The "met date" gently couples them (shared rotation + phase nudge), so two
// couples with the same names but a different date still differ.

function pendulumFromName(name, salt) {
  const seed = hashString(normalizeName(name) + '|' + salt);
  const rng = makeRng(seed);
  // Frequencies cluster near small integers with a tiny detune — the detune
  // is what makes the lines slowly drift and never perfectly overlap.
  const baseX = 1 + Math.floor(ranged(rng, 0, 4)); // 1..4
  const baseY = 1 + Math.floor(ranged(rng, 0, 4)); // 1..4
  const detune = () => ranged(rng, -0.02, 0.02);
  return {
    fx: baseX + detune(),
    fy: baseY + detune(),
    px: ranged(rng, 0, Math.PI * 2),
    py: ranged(rng, 0, Math.PI * 2),
    // Decay over the whole draw (progress-based). Low = the figure stays full
    // and only gently settles; high = it spirals inward sooner. Kept gentle so
    // every pairing fills the frame with many overlapping loops.
    lambda: ranged(rng, 0.45, 1.05),
    // Amplitude split between the two people (kept near-balanced).
    a: ranged(rng, 0.42, 0.58),
  };
}

function dateCoupling(dateStr) {
  if (!dateStr) return { rot: 0, phase: 0 };
  const seed = hashString('date|' + dateStr);
  const rng = makeRng(seed);
  return {
    rot: ranged(rng, -Math.PI, Math.PI), // whole-figure rotation
    phase: ranged(rng, -0.6, 0.6),       // shared phase nudge (entanglement)
  };
}

// Build the full parameter set for a pairing.
export function buildParams(nameA, nameB, dateStr) {
  const A = pendulumFromName(nameA, 'A');
  const B = pendulumFromName(nameB, 'B');
  const couple = dateCoupling(dateStr);
  return { A, B, couple };
}

// Generate the polyline points in normalized [-1, 1] space.
// `quality` scales the number of samples (preview vs print).
export function generatePoints(params, quality = 1) {
  const { A, B, couple } = params;
  const steps = Math.floor(9000 * quality);
  const dt = 0.0145;
  const pts = new Float32Array(steps * 2);

  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const p = i / steps; // normalized progress 0..1
    const eA = Math.exp(-A.lambda * p);
    const eB = Math.exp(-B.lambda * p);

    let x =
      A.a * Math.sin(A.fx * t + A.px + couple.phase) * eA +
      B.a * Math.sin(B.fx * t + B.px - couple.phase) * eB;
    let y =
      A.a * Math.sin(A.fy * t + A.py + couple.phase) * eA +
      B.a * Math.sin(B.fy * t + B.py - couple.phase) * eB;

    // Apply the date's shared rotation.
    const cr = Math.cos(couple.rot);
    const sr = Math.sin(couple.rot);
    const rx = x * cr - y * sr;
    const ry = x * sr + y * cr;

    pts[i * 2] = rx;
    pts[i * 2 + 1] = ry;
  }
  return pts;
}

// Render points onto a canvas context. Pure function of (ctx, points, theme, size).
// Draws as a continuous, gradient-tinted stroke on a filled background.
export function render(ctx, points, theme, opts = {}) {
  const { width, height } = opts;
  const margin = opts.margin ?? Math.min(width, height) * 0.11;
  const cx = width / 2;
  const cy = height / 2;
  const n = points.length / 2;

  // Background.
  if (theme.bgGradient) {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, theme.bgGradient[0]);
    g.addColorStop(1, theme.bgGradient[1]);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = theme.bg;
  }
  ctx.fillRect(0, 0, width, height);

  // Auto-fit: center the figure and scale it to fill the frame, whatever the
  // names. Guarantees a balanced, framed composition for every pairing.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = points[i * 2];
    const y = points[i * 2 + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const figW = maxX - minX || 1;
  const figH = maxY - minY || 1;
  const fcx = (minX + maxX) / 2;
  const fcy = (minY + maxY) / 2;
  // Reserve bottom space for the names caption so the layout reads like a real
  // keepsake print: the figure sits above, the names sit below.
  const hasCaption = !!(opts.caption && opts.caption.names);
  const bottomPad = hasCaption ? Math.min(width, height) * 0.16 : 0;
  const availH = height - margin * 2 - bottomPad;
  const cyFig = margin + availH / 2;
  const fit = Math.min((width - margin * 2) / figW, availH / figH);
  const mapX = (x) => cx + (x - fcx) * fit;
  const mapY = (y) => cyFig + (y - fcy) * fit;

  // Optional soft vignette for depth (centered on the figure).
  if (theme.vignette) {
    const r = Math.max(width, height) * 0.62;
    const vg = ctx.createRadialGradient(cx, cyFig, r * 0.25, cx, cyFig, r);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, theme.vignette);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const baseWidth = (opts.lineWidth ?? 1.05) * (width / 900);
  const segLen = Math.max(1, Math.floor(n / 260));
  const glow = theme.blend === 'lighter';

  // Glow pass (luminous bloom) for additive themes, then the crisp pass.
  const passes = glow
    ? [
        { w: baseWidth * 5.5, alpha: (theme.alpha ?? 0.5) * 0.16 },
        { w: baseWidth, alpha: theme.alpha ?? 0.5 },
      ]
    : [{ w: baseWidth, alpha: theme.alpha ?? 0.5 }];

  ctx.globalCompositeOperation = theme.blend || 'source-over';

  for (const pass of passes) {
    ctx.lineWidth = pass.w;
    ctx.globalAlpha = pass.alpha;
    for (let i = 0; i < n - 1; i += segLen) {
      const tNorm = i / n;
      const mix = 0.5 + 0.5 * Math.sin(tNorm * Math.PI * 6); // oscillate A<->B
      ctx.strokeStyle = lerpColor(theme.a, theme.b, mix);
      ctx.beginPath();
      const end = Math.min(i + segLen + 1, n);
      for (let j = i; j < end; j++) {
        const px = mapX(points[j * 2]);
        const py = mapY(points[j * 2 + 1]);
        if (j === i) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // The names — drawn as part of the artwork, so the piece is unmistakably
  // "theirs," not an anonymous abstract curve.
  if (hasCaption) {
    drawCaption(ctx, opts.caption, width, height, theme);
  }
}

// Elegant typographic signature (names + date) set below the figure.
function drawCaption(ctx, cap, width, height, theme) {
  const light = theme.blend === 'multiply'; // rose / sumi ink are light grounds
  ctx.save();
  ctx.textAlign = 'center';
  const cx = width / 2;

  // Hairline rule above the names, in a blended accent — a printed-keepsake cue.
  const ruleY = height - height * (cap.date ? 0.165 : 0.13);
  const ruleW = width * 0.13;
  ctx.strokeStyle = light ? 'rgba(60,50,65,0.35)' : 'rgba(255,255,255,0.32)';
  ctx.lineWidth = Math.max(1, width / 1100);
  ctx.beginPath();
  ctx.moveTo(cx - ruleW, ruleY);
  ctx.lineTo(cx + ruleW, ruleY);
  ctx.stroke();

  // Names.
  ctx.fillStyle = light ? 'rgba(28,22,32,0.92)' : 'rgba(255,255,255,0.94)';
  ctx.font = `300 ${Math.round(width * 0.05)}px Georgia, "Times New Roman", serif`;
  const namesY = height - height * (cap.date ? 0.092 : 0.058);
  ctx.fillText(cap.names, cx, namesY);

  // Date / subtitle.
  if (cap.date) {
    ctx.fillStyle = light ? 'rgba(60,50,65,0.7)' : 'rgba(255,255,255,0.6)';
    ctx.font = `italic 300 ${Math.round(width * 0.026)}px Georgia, serif`;
    ctx.fillText(cap.date, cx, height - height * 0.044);
  }
  ctx.restore();
}

// --- small color helpers (hex -> rgb lerp) ---
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}
function lerpColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `rgb(${r},${g},${bl})`;
}
