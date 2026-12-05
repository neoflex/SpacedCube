// SpacedCube core. No DOM: runs in the browser and in Node (tests).
// Speed practice: execution times per case and the speed level they give. See README, Speed.
import { parse } from './notation.js';

export const TIMES_KEPT = 12;   // timed solves kept per case
export const MEDIAN_OF = 5;     // the speed level uses the median of the last 5
export const RATED_AFTER = 3;   // timed solves before a case has a speed level
export const MAX_SPEED = 10;

// Turns in an algorithm as written: every face, wide or slice move counts one, a half turn too;
// cube rotations (x, y, z) do not.
export const turnCount = (alg) => parse(alg).filter((m) => !'xyz'.includes(m.f)).length;

export function median(xs) {
  if (!xs.length) return 0;
  const s = xs.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Speed of a case from its saved times ([ms, turns] pairs, oldest first).
 * The speed level is the median turns per second of the last solves, rounded down:
 * level 4 means at least 4 turns per second. null until RATED_AFTER solves are timed.
 */
export function speedOf(cs) {
  const times = cs.times || [];
  if (times.length < RATED_AFTER) return null;
  const last = times.slice(-MEDIAN_OF);
  const tps = median(last.map(([ms, n]) => (n * 1000) / ms));
  return { tps, level: Math.min(MAX_SPEED, Math.floor(tps)), ms: median(last.map(([ms]) => ms)) };
}

// Best time ever (pb, kept since version 4), else the best of the times still kept.
export const bestMs = (cs) => cs.pb || ((cs.times || []).length ? Math.min(...cs.times.map(([ms]) => ms)) : 0);

// ---------- History ----------
// The last 12 times only give the speed level; progress needs a history. Kept compact, since each
// set's progress syncs as one row: per case a summary per practice day ([day, solves, sum of turns
// per second x100, fastest ms]) for the last HISTORY_DAYS practice days, its best time ever (pb)
// and its number of timed solves (tn). Per day for the whole set, see the daily log (app).
export const HISTORY_DAYS = 60;
// Local calendar day, as the app's daily log uses.
export const localDay = (t) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export const tps100 = (ms, turns) => Math.round((turns * 100000) / ms);
export function addHistory(cs, ms, turns, now) {
  const day = localDay(now), t = tps100(ms, turns), m = Math.round(ms);
  const th = cs.th || (cs.th = []);
  const last = th[th.length - 1];
  if (last && last[0] === day) { last[1] += 1; last[2] += t; last[3] = Math.min(last[3], m); }
  else th.push([day, 1, t, m]);
  if (th.length > HISTORY_DAYS) th.splice(0, th.length - HISTORY_DAYS);
  cs.tn = (cs.tn || 0) + 1;
  cs.pb = cs.pb ? Math.min(cs.pb, m) : m;
}

/** Adds a timed solve; keeps the last TIMES_KEPT. */
export function addTime(cs, ms, turns) {
  cs.times = (cs.times || []).concat([[Math.round(ms), turns]]).slice(-TIMES_KEPT);
}
