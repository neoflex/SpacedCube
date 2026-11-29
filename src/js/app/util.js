// Small helpers shared by the views.

/** @param {string} sel @param {ParentNode} [el] @returns {HTMLElement & HTMLInputElement} the first match (the views query their own controls) */
export const $ = (sel, el = document) => /** @type {any} */ (el.querySelector(sel));
/** All matches, as HTML elements. @param {string} sel @param {ParentNode} [el] @returns {HTMLElement[]} */
export const $$ = (sel, el = document) => /** @type {HTMLElement[]} */ ([...el.querySelectorAll(sel)]);
/** An event's target as an element (null for text nodes and the like). @param {Event} e @returns {HTMLElement | null} */
export const target = (e) => (e.target instanceof Element ? /** @type {HTMLElement} */ (e.target) : null);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const pct = (cs) => (cs.n ? Math.round((100 * cs.ok) / cs.n) + '%' : '');
// Rejects with { code: 'timeout' } after ms. The losing side is settled quietly: a request that
// fails after its timeout (WebKit can hold an offline fetch longer than that) is not an
// unhandled rejection, and the timer stops once the request settles.
export function withTimeout(p, ms) {
  let timer;
  const late = new Promise((_, rej) => { timer = setTimeout(() => rej({ code: 'timeout' }), ms); });
  p.catch(() => {}).finally(() => clearTimeout(timer));
  late.catch(() => {});
  return Promise.race([p, late]);
}

// Local calendar day, used as the key of the daily log.
export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export const fmtDay = (k, long) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });
};

export const ICON = {
  check: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
const svg = (d, w = 2) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
ICON.eye = svg('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z');
ICON.bulb = svg('M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z');
ICON.list = svg('M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', 2.2);
ICON.x = svg('M6 6l12 12M18 6L6 18', 2.4);
ICON.ok = svg('M5 12.5l4.5 4.5L19 7.5', 2.6);
ICON.clock = svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5V12l3 2');
ICON.star = svg('M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.7l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z');
ICON.target = svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.5v1');
ICON.next = svg('M5 12h14M13 6l6 6-6 6', 2.4);
export const THRESH = { 3: 'Familiar', 5: 'Solid', 7: 'Mastered' };

// Screen-reader announcement through the page's single polite live region.
let clearTimer = null;
export function announce(text) {
  const el = document.getElementById('announcer');
  if (!el || !text) return;
  el.textContent = '';
  clearTimeout(clearTimer);
  // A short delay makes repeated identical messages be read again.
  setTimeout(() => { el.textContent = text; }, 50);
  clearTimer = setTimeout(() => { el.textContent = ''; }, 6000);
}

export const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
