// Export to PNG (and SVG for Print Pass holders). Free downloads are
// web-resolution with a small mark; the Print Pass unlocks 300-DPI, mark-free
// files. The names are drawn into the artwork itself (via render()), so every
// export looks like a finished, personalized keepsake print.

import { generatePoints, render } from './harmonograph.js';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function watermark(ctx, width, height) {
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = `${Math.round(width * 0.02)}px sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText('entwine.art', width - width * 0.04, height - height * 0.02);
  ctx.restore();
}

// Render a fresh, high-quality canvas independent of the on-screen one.
function renderToCanvas(params, theme, size, quality, caption) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = Math.round(size * 1.25); // 4:5 print ratio
  const ctx = canvas.getContext('2d');
  const points = generatePoints(params, quality);
  render(ctx, points, theme, {
    width: canvas.width,
    height: canvas.height,
    lineWidth: 1.0,
    caption,
  });
  return { canvas, ctx };
}

export async function exportPNG({ params, theme, unlocked, caption }) {
  const size = unlocked ? 4800 : 1280; // 4800x6000 ≈ 16x20in @ 300dpi
  const quality = unlocked ? 2.2 : 1;
  const { canvas, ctx } = renderToCanvas(params, theme, size, quality, caption);

  if (!unlocked) watermark(ctx, canvas.width, canvas.height);

  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  triggerDownload(blob, `entwine-${unlocked ? 'print' : 'web'}.png`);
}

// SVG export — Print Pass only. Infinite resolution for large framing.
// Mirrors the canvas layout: figure up top, names caption below.
export function exportSVG({ params, theme, caption }) {
  const W = 2000;
  const H = 2500;
  const margin = Math.min(W, H) * 0.11;
  const cx = W / 2;
  const points = generatePoints(params, 1.4);
  const n = points.length / 2;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = points[i * 2], y = points[i * 2 + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const fcx = (minX + maxX) / 2, fcy = (minY + maxY) / 2;

  const hasCaption = !!(caption && caption.names);
  const bottomPad = hasCaption ? Math.min(W, H) * 0.16 : 0;
  const availH = H - margin * 2 - bottomPad;
  const cyFig = margin + availH / 2;
  const fit = Math.min((W - margin * 2) / (maxX - minX || 1), availH / (maxY - minY || 1));

  let d = '';
  for (let i = 0; i < n; i++) {
    const px = (cx + (points[i * 2] - fcx) * fit).toFixed(1);
    const py = (cyFig + (points[i * 2 + 1] - fcy) * fit).toFixed(1);
    d += (i === 0 ? 'M' : 'L') + px + ' ' + py + ' ';
  }

  const light = theme.blend === 'multiply';
  const bg = theme.bgGradient ? theme.bgGradient[1] : theme.bg || '#05070f';
  const stroke = theme.a;

  let cap = '';
  if (hasCaption) {
    const namesColor = light ? 'rgba(28,22,32,0.92)' : 'rgba(255,255,255,0.94)';
    const dateColor = light ? 'rgba(60,50,65,0.7)' : 'rgba(255,255,255,0.6)';
    const ruleColor = light ? 'rgba(60,50,65,0.35)' : 'rgba(255,255,255,0.32)';
    const ruleY = H - H * (caption.date ? 0.165 : 0.13);
    const namesY = H - H * (caption.date ? 0.092 : 0.058);
    cap =
      `<line x1="${cx - W * 0.13}" y1="${ruleY}" x2="${cx + W * 0.13}" y2="${ruleY}" stroke="${ruleColor}" stroke-width="${Math.max(1, W / 1100)}"/>` +
      `<text x="${cx}" y="${namesY}" fill="${namesColor}" font-family="Georgia, serif" font-size="${Math.round(W * 0.05)}" font-weight="300" text-anchor="middle">${escapeXml(caption.names)}</text>`;
    if (caption.date) {
      cap += `<text x="${cx}" y="${H - H * 0.044}" fill="${dateColor}" font-family="Georgia, serif" font-style="italic" font-size="${Math.round(W * 0.026)}" text-anchor="middle">${escapeXml(caption.date)}</text>`;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${bg}"/>
  <path d="${d.trim()}" fill="none" stroke="${stroke}" stroke-width="0.9" stroke-opacity="0.5" stroke-linecap="round" stroke-linejoin="round"/>
  ${cap}
</svg>`;

  triggerDownload(new Blob([svg], { type: 'image/svg+xml' }), 'entwine-print.svg');
}

function escapeXml(s) {
  return String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}
