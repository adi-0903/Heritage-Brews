/**
 * Normalizes legacy `/images/*.png` paths (e.g. from pre-existing DB rows)
 * to the compressed `.webp` assets in `public/images/`, while preserving
 * external URLs (Cloudinary, Google, etc.) and `Logo_new.png`.
 */
const LEGACY_ALIASES = {
  '/images/Royal Seal.png': '/images/royal_seal.webp',
  '/images/Royal%20Seal.png': '/images/royal_seal.webp',
  '/images/silver_brass_box.png': '/images/heritage_silver_box.webp',
  '/images/premium_seal.png': '/images/royal_seal.webp',
};

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://heritage-brews.onrender.com/api/'
  : 'http://127.0.0.1:8000/api/';
const RAW_API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;
const BACKEND_ORIGIN = RAW_API_URL ? RAW_API_URL.replace(/\/api\/?$/, '') : '';

export function resolveImageSrc(src, fallback = '/images/loose_tea_leaves.webp') {
  if (!src) return fallback;
  if (LEGACY_ALIASES[src]) return LEGACY_ALIASES[src];
  if (src.startsWith('/images/') && src.endsWith('.png') && src !== '/images/Logo_new.png') {
    return `${src.slice(0, -4)}.webp`;
  }
  if (src.startsWith('/media/') && BACKEND_ORIGIN) {
    return `${BACKEND_ORIGIN}${src}`;
  }
  return src;
}
