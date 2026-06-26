// ── Entwine configuration ──────────────────────────────────────────────
// Everything a human needs to flip this from "demo" to "live and selling."
// See README.md "Human checklist". No secrets live here — license
// verification uses the provider's PUBLIC verify endpoint.

export const CONFIG = {
  // Public product name + price shown in the paywall.
  productName: 'Entwine Print Pass',
  price: '$14',

  // Where "Get the Print Pass" sends buyers. While this contains REPLACE_ME the
  // site degrades gracefully (button shows "opening soon"), so it is safe to
  // deploy the free experience before payments are wired. Replace with your
  // Gumroad / Lemon Squeezy product URL to go live.
  BUY_URL: 'https://gumroad.com/l/REPLACE_ME',

  // License verification provider: 'gumroad' | 'lemonsqueezy' | 'none'.
  LICENSE_PROVIDER: 'gumroad',

  // Gumroad: the EASY one to find — the slug after /l/ in your product URL
  // (gumroad.com/l/THIS_PART). Verification works with just this.
  GUMROAD_PERMALINK: 'REPLACE_ME',
  // Optional: the numeric/long product_id (Settings → Advanced). Leave as-is if
  // you only have the permalink — either one is enough.
  GUMROAD_PRODUCT_ID: '',

  // Lemon Squeezy: only needs the key at verify time (left here if you switch).
  LEMONSQUEEZY_STORE_ID: '',

  // Local/dev unlock for testing the paid experience offline.
  // Cleared for the public deploy (correct production posture). To demo the
  // unlocked export locally again, set this to any string temporarily.
  DEV_UNLOCK_CODE: '',

  // Canonical site URL (used for share links + OG). Live GitHub Pages URL;
  // change to your custom domain (e.g. https://entwine.art) when you add one.
  SITE_URL: 'https://fvmishb.github.io/entwine',
};
