// License / "Print Pass" unlock. No backend: we either accept a local dev
// code, or verify a real key against the provider's public verify endpoint.
// Unlock state is cached in localStorage so buyers stay unlocked.

import { CONFIG } from './config.js';

const STORAGE_KEY = 'entwine.unlock.v1';

export function isUnlocked() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function persistUnlock() {
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    /* private mode — unlock holds for the session only */
  }
}

export function lock() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

// Returns { ok: boolean, message: string }.
export async function redeem(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) return { ok: false, message: 'Enter your Print Pass key.' };

  // 1) Dev/offline code.
  if (CONFIG.DEV_UNLOCK_CODE && key === CONFIG.DEV_UNLOCK_CODE) {
    persistUnlock();
    return { ok: true, message: 'Unlocked. Enjoy your prints.' };
  }

  // 2) Real provider verification.
  try {
    if (CONFIG.LICENSE_PROVIDER === 'gumroad') {
      const ok = await verifyGumroad(key);
      if (ok) {
        persistUnlock();
        return { ok: true, message: 'Verified. Print Pass unlocked.' };
      }
      return { ok: false, message: 'That key could not be verified.' };
    }
    if (CONFIG.LICENSE_PROVIDER === 'lemonsqueezy') {
      const ok = await verifyLemonSqueezy(key);
      if (ok) {
        persistUnlock();
        return { ok: true, message: 'Verified. Print Pass unlocked.' };
      }
      return { ok: false, message: 'That key could not be verified.' };
    }
  } catch (err) {
    return { ok: false, message: 'Verification failed (network?). Try again.' };
  }

  return { ok: false, message: 'Invalid key.' };
}

// Gumroad public license verify — no auth/secret required.
// https://app.gumroad.com/api#license
async function verifyGumroad(key) {
  const body = new URLSearchParams({
    license_key: key,
    increment_uses_count: 'false',
  });
  // Either identifier works; send whichever is configured.
  if (CONFIG.GUMROAD_PERMALINK && CONFIG.GUMROAD_PERMALINK !== 'REPLACE_ME') {
    body.set('product_permalink', CONFIG.GUMROAD_PERMALINK);
  }
  if (CONFIG.GUMROAD_PRODUCT_ID) {
    body.set('product_id', CONFIG.GUMROAD_PRODUCT_ID);
  }
  const res = await fetch('https://api.gumroad.com/v2/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.success && data.purchase && !data.purchase.refunded);
}

// Lemon Squeezy license validate — public endpoint.
async function verifyLemonSqueezy(key) {
  const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ license_key: key }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.valid);
}
