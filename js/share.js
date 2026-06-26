// Shareable deep links — virality engine. State lives in the URL hash so
// any drawing can be reopened, tweaked, or sent to a partner.

const KEYS = { a: 'a', b: 'b', d: 'd', t: 't' };

export function encodeState(state) {
  const p = new URLSearchParams();
  if (state.nameA) p.set(KEYS.a, state.nameA);
  if (state.nameB) p.set(KEYS.b, state.nameB);
  if (state.date) p.set(KEYS.d, state.date);
  if (state.theme) p.set(KEYS.t, state.theme);
  return p.toString();
}

export function decodeState() {
  const hash = location.hash.replace(/^#/, '');
  if (!hash) return null;
  const p = new URLSearchParams(hash);
  if (!p.has(KEYS.a) && !p.has(KEYS.b)) return null;
  return {
    nameA: p.get(KEYS.a) || '',
    nameB: p.get(KEYS.b) || '',
    date: p.get(KEYS.d) || '',
    theme: p.get(KEYS.t) || '',
  };
}

export function updateUrl(state) {
  const q = encodeState(state);
  const url = `${location.pathname}#${q}`;
  history.replaceState(null, '', url);
}

export function shareUrl(state, siteUrl) {
  const base = siteUrl || (location.origin + location.pathname);
  return `${base.replace(/\/$/, '')}/#${encodeState(state)}`;
}
