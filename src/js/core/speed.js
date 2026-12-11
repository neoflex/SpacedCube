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

// ---------- Overhead ----------
// Every timed solve also holds a fixed cost: hands from the screen to the cube and back, and the U turn
// before the algorithm. About the same whatever the algorithm, so it lowers the turns per second of
// short algorithms most. Estimated from your own times: a straight line through each case's median
// time against its number of turns; where it meets zero turns is the overhead. Needs 3 cases with a
// speed level, at least 5 turns apart from shortest to longest; 0 until then, at most 2.5 s.
export const OVERHEAD_MAX = 2500, OVERHEAD_MIN_CASES = 3, OVERHEAD_MIN_SPREAD = 5;
export function overheadOf(caseList) {
  const pts = caseList.filter((cs) => (cs.times || []).length >= RATED_AFTER).map((cs) => {
    const last = cs.times.slice(-MEDIAN_OF);
    return [median(last.map((t) => t[1])), median(last.map((t) => t[0]))];
  });
  if (pts.length < OVERHEAD_MIN_CASES) return 0;
  const xs = pts.map((p) => p[0]);
  if (Math.max(...xs) - Math.min(...xs) < OVERHEAD_MIN_SPREAD) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) * (x - mx); }
  const slope = sxy / sxx;
  if (!(slope > 0)) return 0;
  return Math.round(Math.min(OVERHEAD_MAX, Math.max(0, my - slope * mx)));
}
// Turns per second of the execution: the time without the overhead (at least 30% of it is kept, so
// one fast solve or a large estimate cannot give absurd numbers).
export const execTps = (ms, turns, oh = 0) => (turns * 1000) / Math.max(ms - oh, ms * 0.3);

/**
 * Speed of a case from its saved times ([ms, turns] pairs, oldest first).
 * The speed level is the median turns per second of the last solves, rounded down:
 * level 4 means at least 4 turns per second. null until RATED_AFTER solves are timed.
 */
export function speedOf(cs, oh = 0) {
  const times = cs.times || [];
  if (times.length < RATED_AFTER) return null;
  const last = times.slice(-MEDIAN_OF);
  const tps = median(last.map(([ms, n]) => execTps(ms, n, oh)));
  return { tps, level: Math.min(MAX_SPEED, Math.floor(tps)), ms: median(last.map(([ms]) => ms)) };
}

// Best time ever (pb, kept since version 4), else the best of the times still kept.
export const bestMs = (cs) => cs.pb || ((cs.times || []).length ? Math.min(...cs.times.map(([ms]) => ms)) : 0);

// ---------- History ----------
// The last 12 times only give the speed level; progress needs a history. Kept compact, since each
// set's progress syncs as one row: per case a summary per practice day ([day, solves, sum of turns
// per second x100, fastest ms, sum of ms, sum of turns]) for the last HISTORY_DAYS practice days (the
// sums, since version 5, let the day's speed be recomputed with the current overhead), its best time ever (pb)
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
  if (last && last[0] === day && last.length >= 6) { last[1] += 1; last[2] += t; last[3] = Math.min(last[3], m); last[4] += m; last[5] += turns; }
  else if (last && last[0] === day) { last[1] += 1; last[2] += t; last[3] = Math.min(last[3], m); }
  else th.push([day, 1, t, m, m, turns]);
  if (th.length > HISTORY_DAYS) th.splice(0, th.length - HISTORY_DAYS);
  cs.tn = (cs.tn || 0) + 1;
  cs.pb = cs.pb ? Math.min(cs.pb, m) : m;
}

// A history day's turns per second without the overhead (days saved before version 5: as recorded).
export const dayTps = (e, oh = 0) => (e.length >= 6 ? (e[5] * 1000) / Math.max(e[4] - e[1] * oh, e[4] * 0.3) : e[2] / e[1] / 100);

/** Adds a timed solve; keeps the last TIMES_KEPT. */
export function addTime(cs, ms, turns) {
  cs.times = (cs.times || []).concat([[Math.round(ms), turns]]).slice(-TIMES_KEPT);
}
