// Entwine — app wiring. Reads inputs, draws the harmonograph live, handles
// sharing, the Print Pass paywall, and exports.

import { buildParams, generatePoints, render } from './harmonograph.js';
import { THEMES, getTheme } from './themes.js';
import { decodeState, updateUrl, shareUrl } from './share.js';
import { isUnlocked, redeem } from './license.js';
import { exportPNG, exportSVG } from './export.js';
import { CONFIG } from './config.js';

const $ = (sel) => document.querySelector(sel);

const els = {
  canvas: $('#stage'),
  nameA: $('#nameA'),
  nameB: $('#nameB'),
  date: $('#date'),
  themes: $('#themes'),
  examples: $('#examples'),
  caption: $('#caption'),
  share: $('#shareBtn'),
  downloadFree: $('#downloadFree'),
  printBtn: $('#printBtn'),
  toast: $('#toast'),
  // paywall
  paywall: $('#paywall'),
  buyLink: $('#buyLink'),
  keyInput: $('#keyInput'),
  redeemBtn: $('#redeemBtn'),
  redeemMsg: $('#redeemMsg'),
  closePaywall: $('#closePaywall'),
  priceTag: $('#priceTag'),
  paywallPrice: $('#paywallPrice'),
};

const state = {
  nameA: '',
  nameB: '',
  date: '',
  theme: 'midnight',
};

let unlocked = isUnlocked();

// ── rendering ──────────────────────────────────────────────────────────
function currentParams() {
  return buildParams(state.nameA || 'A', state.nameB || 'B', state.date);
}

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = els.canvas.getBoundingClientRect();
  els.canvas.width = Math.round(rect.width * dpr);
  els.canvas.height = Math.round(rect.height * dpr);
}

function draw() {
  fitCanvas();
  const ctx = els.canvas.getContext('2d');
  const theme = getTheme(state.theme);
  const params = currentParams();
  const points = generatePoints(params, 1);
  render(ctx, points, theme, {
    width: els.canvas.width,
    height: els.canvas.height,
    lineWidth: 1.05,
    caption: captionParts(),
  });
  updateCaption();
}

// Names + date split for the on-artwork signature. null when no names yet.
function captionParts() {
  const a = state.nameA?.trim();
  const b = state.nameB?.trim();
  if (!a && !b) return null;
  const names = [a || '—', b || '—'].join('  &  ');
  const d = formatDate(state.date);
  return { names, date: d ? `since ${d}` : '' };
}

function formatDate(d) {
  if (!d) return '';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return '';
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function captionText() {
  const a = state.nameA?.trim();
  const b = state.nameB?.trim();
  if (!a && !b) return '';
  const names = [a || '—', b || '—'].join(' & ');
  const d = formatDate(state.date);
  return d ? `${names} · since ${d}` : names;
}

function updateCaption() {
  // The names are now rendered on the artwork itself; the line below the frame
  // becomes a subtle hint instead of duplicating them.
  els.caption.textContent = captionParts() ? 'Made to frame — yours alone.' : 'Two names. One shape.';
}

// ── inputs ─────────────────────────────────────────────────────────────
function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
const drawDebounced = debounce(draw, 120);

function readInputs() {
  state.nameA = els.nameA.value;
  state.nameB = els.nameB.value;
  state.date = els.date.value;
  updateUrl(state);
}

function bindInputs() {
  [els.nameA, els.nameB].forEach((el) =>
    el.addEventListener('input', () => {
      readInputs();
      drawDebounced();
    })
  );
  els.date.addEventListener('change', () => {
    readInputs();
    draw();
  });
}

// ── themes ─────────────────────────────────────────────────────────────
function buildThemeSwatches() {
  els.themes.innerHTML = '';
  THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.className = 'swatch';
    btn.type = 'button';
    btn.dataset.theme = t.id;
    btn.title = t.name;
    btn.setAttribute('aria-label', t.name);
    const bg = t.bgGradient ? t.bgGradient[0] : t.bg;
    btn.style.background = `linear-gradient(135deg, ${t.a}, ${t.b})`;
    btn.style.borderColor = bg;
    btn.innerHTML = `<span class="swatch-name">${t.name}</span>`;
    btn.addEventListener('click', () => {
      state.theme = t.id;
      updateUrl(state);
      markActiveTheme();
      draw();
    });
    els.themes.appendChild(btn);
  });
  markActiveTheme();
}
function markActiveTheme() {
  els.themes.querySelectorAll('.swatch').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === state.theme);
  });
}

// ── examples ───────────────────────────────────────────────────────────
const EXAMPLES = [
  { a: 'Marie', b: 'Pierre', theme: 'midnight' },
  { a: 'Sol', b: 'Luna', theme: 'aurora' },
  { a: 'Romeo', b: 'Juliet', theme: 'ember' },
  { a: 'Yuki', b: 'Haru', theme: 'rose' },
];
function buildExamples() {
  els.examples.innerHTML = '';
  EXAMPLES.forEach((ex) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = `${ex.a} & ${ex.b}`;
    chip.addEventListener('click', () => {
      els.nameA.value = ex.a;
      els.nameB.value = ex.b;
      state.nameA = ex.a;
      state.nameB = ex.b;
      state.theme = ex.theme;
      markActiveTheme();
      updateUrl(state);
      draw();
    });
    els.examples.appendChild(chip);
  });
}

// ── toast ──────────────────────────────────────────────────────────────
let toastTimer;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

// ── share ──────────────────────────────────────────────────────────────
async function doShare() {
  const url = shareUrl(state, CONFIG.SITE_URL.startsWith('http') ? null : null) || shareUrl(state);
  const link = shareUrl(state);
  const title = `${captionText() || 'Our Entwine'}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Entwine', text: title, url: link });
      return;
    } catch {
      /* fell through to clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(link);
    toast('Share link copied to clipboard');
  } catch {
    toast(link);
  }
}

// ── paywall ────────────────────────────────────────────────────────────
function openPaywall() {
  els.paywall.classList.add('open');
  els.paywall.setAttribute('aria-hidden', 'false');
  els.keyInput.focus();
}
function closePaywall() {
  els.paywall.classList.remove('open');
  els.paywall.setAttribute('aria-hidden', 'true');
}

function refreshPrintButton() {
  if (unlocked) {
    els.printBtn.textContent = 'Download print files ✓';
    els.printBtn.classList.add('unlocked');
  } else {
    els.printBtn.textContent = `Get the Print Pass — ${CONFIG.price}`;
    els.printBtn.classList.remove('unlocked');
  }
}

async function handlePrintClick() {
  if (!unlocked) {
    openPaywall();
    return;
  }
  // Unlocked: export high-res PNG + offer SVG.
  toast('Rendering your print files…');
  await exportPNG({
    params: currentParams(),
    theme: getTheme(state.theme),
    unlocked: true,
    caption: captionParts(),
  });
  exportSVG({ params: currentParams(), theme: getTheme(state.theme), caption: captionParts() });
  toast('Saved print PNG + SVG');
}

async function handleRedeem() {
  els.redeemMsg.textContent = 'Checking…';
  const res = await redeem(els.keyInput.value);
  els.redeemMsg.textContent = res.message;
  if (res.ok) {
    unlocked = true;
    refreshPrintButton();
    setTimeout(() => {
      closePaywall();
      handlePrintClick();
    }, 700);
  }
}

// ── boot ───────────────────────────────────────────────────────────────
function applyState(s) {
  if (s.nameA) els.nameA.value = s.nameA;
  if (s.nameB) els.nameB.value = s.nameB;
  if (s.date) els.date.value = s.date;
  state.nameA = els.nameA.value;
  state.nameB = els.nameB.value;
  state.date = els.date.value;
  if (s.theme && getTheme(s.theme).id === s.theme) state.theme = s.theme;
}

// True once a real Gumroad/Lemon Squeezy product URL is wired in. Until then
// the site degrades gracefully — safe to deploy the free experience early.
const paymentsLive = !String(CONFIG.BUY_URL).includes('REPLACE_ME');

function init() {
  // Config-driven labels.
  els.priceTag && (els.priceTag.textContent = CONFIG.price);
  els.paywallPrice && (els.paywallPrice.textContent = CONFIG.price);
  if (paymentsLive) {
    els.buyLink.href = CONFIG.BUY_URL;
    els.buyLink.textContent = `Get the Print Pass — ${CONFIG.price}`;
    els.buyLink.classList.remove('disabled');
  } else {
    els.buyLink.removeAttribute('href');
    els.buyLink.textContent = 'Print Pass — opening soon ✨';
    els.buyLink.classList.add('disabled');
  }

  buildThemeSwatches();
  buildExamples();

  // Deep link or a warm default example.
  const shared = decodeState();
  if (shared) {
    applyState(shared);
  } else {
    els.nameA.value = 'Marie';
    els.nameB.value = 'Pierre';
    state.nameA = 'Marie';
    state.nameB = 'Pierre';
  }
  markActiveTheme();
  bindInputs();

  els.share.addEventListener('click', doShare);
  els.downloadFree.addEventListener('click', async () => {
    toast('Rendering…');
    await exportPNG({
      params: currentParams(),
      theme: getTheme(state.theme),
      unlocked: false,
      caption: captionParts(),
    });
    toast('Saved (web resolution)');
  });
  els.printBtn.addEventListener('click', handlePrintClick);
  els.redeemBtn.addEventListener('click', handleRedeem);
  els.keyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleRedeem();
  });
  els.closePaywall.addEventListener('click', closePaywall);
  els.paywall.addEventListener('click', (e) => {
    if (e.target === els.paywall) closePaywall();
  });

  refreshPrintButton();
  updateUrl(state);
  draw();

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(draw, 150);
  });
}

document.addEventListener('DOMContentLoaded', init);
