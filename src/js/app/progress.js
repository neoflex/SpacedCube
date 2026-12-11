// Progress: totals, charts and the same numbers as a table.
import * as K from '../core/index.js';
import { S, snapshotToday, render } from './state.js';
import { esc, dayKey, fmtDay } from './util.js';
import { buildDays, setData } from './charts.js';
import { onAction } from './actions.js';

const ORDER = [4, 3, 2, 1, 0];

export function progressView() {
  const { C, state } = S;
  snapshotToday();
  const days = buildDays(state, S.range);
  setData(days);
  const N = C.CASE_IDS.length;
  const daily = state.daily || {};
  const tk = dayKey();
  const today = daily[tk] || { n: 0, ok: 0 };
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 6);
  const wk = dayKey(weekAgo.getTime());
  let wn = 0, wok = 0;
  for (const k in daily) if (k >= wk) { wn += daily[k].n; wok += daily[k].ok; }
  const mastered = C.activeIds(state).filter((id) => C.bucketOf(state.cases[id].level) === 4).length;
  const prev = Object.keys(daily).sort().filter((k) => k < wk).pop();
  const mDelta = prev && daily[prev].b ? mastered - daily[prev].b[4] : null;
  const chipR = (v, t) => `<button type="button" class="fchip" data-action="range" data-r="${v}" aria-pressed="${S.range === v}">${t}</button>`;
  const title = `<h1 class="view-title sr-only" id="view-title" tabindex="-1">${C.name} progress</h1>`;
  const tiles = `<ul class="tiles" role="list">
    <li class="card tile"><span>Today</span><b>${today.n}</b><small>${today.n ? Math.round((100 * today.ok) / today.n) + '% correct' : 'no attempts yet'}</small></li>
    <li class="card tile"><span>Last 7 days</span><b>${wn}</b><small>${wn ? Math.round((100 * wok) / wn) + '% correct' : 'no attempts'}</small></li>
    <li class="card tile"><span>Mastered</span><b>${mastered}<em>/${N}</em></b><small>${mDelta == null ? 'cases at level 7 or more' : (mDelta >= 0 ? '+' : '') + mDelta + ' in the last 7 days'}</small></li>
  </ul>`;
  if (!days.length) {
    return `${title}<section class="progress">${tiles}<div class="card empty"><h2>No history yet</h2><p class="muted">Charts start with your next practice attempt in ${C.name}. Earlier practice was not logged by day.</p></div></section>`;
  }
  // Speed: once the set's Speed practice is open, or once anything was timed.
  const hasSpeed = C.speedReady(state) || days.some((d) => d.sp);
  const legend = ORDER.map((b) => `<span><i style="background:var(--m${b})" aria-hidden="true"></i>${C.BUCKETS[b]}</span>`).join('');
  const spCells = (d) => (hasSpeed ? `<td>${d.sp ? d.sp.n : 0}</td><td>${d.sp ? d.sp.avg.toFixed(1) : '–'}</td>` : '');
  const rows = days.slice().reverse().filter((d) => d.n || d.k === tk).map((d) => `<tr><th scope="row">${esc(fmtDay(d.k, true))}</th><td>${d.n}</td><td>${d.n ? Math.round((100 * d.ok) / d.n) + '%' : '–'}</td>${ORDER.map((b) => `<td>${d.b[b]}</td>`).join('')}${spCells(d)}</tr>`).join('');
  const card = (kind, h, sub, extra = '') => `<section class="card chartcard" aria-labelledby="ch-${kind}"><h2 id="ch-${kind}">${h}</h2><p class="sub">${sub}</p>${extra}<div class="chartwrap" data-chart="${kind}"><div class="tip" hidden></div></div></section>`;
  return `${title}<section class="progress">
    ${tiles}
    <div class="toolbar"><div class="row" role="group" aria-label="Period">${chipR(14, '14 days')}${chipR(30, '30 days')}${chipR(90, '90 days')}${chipR(0, 'All')}</div>
      ${days.length < 3 ? '<span class="muted" style="font-size:13px">History starts on your first logged day and fills in as you practise.</span>' : ''}</div>
    ${card('lv', 'Cases by level', `${C.name} cases in practice at the end of each day`, `<div class="legend" aria-hidden="true">${legend}</div>`)}
    <div class="charts2">
      ${card('at', 'Attempts per day', 'Every graded scramble, including misses')}
      ${card('sr', 'Success rate', 'Share of attempts marked Got it, without help')}
    </div>
    ${hasSpeed ? speedPart(state, days, card) : ''}
    <details class="card"><summary>Show as a table</summary><div class="tablewrap" tabindex="0" role="region" aria-label="Daily progress table"><table>
      <caption class="sr-only">Daily attempts, success rate and cases by level${hasSpeed ? ', timed solves and their average turns per second' : ''}, most recent first</caption>
      <thead><tr><th scope="col">Day</th><th scope="col">Attempts</th><th scope="col">Success</th>${ORDER.map((b) => `<th scope="col">${C.BUCKETS[b]}</th>`).join('')}${hasSpeed ? '<th scope="col">Timed</th><th scope="col">Turns/s</th>' : ''}</tr></thead>
      <tbody>${rows}</tbody></table></div></details>
  </section>`;
}

// Speed tiles and chart: typical speed now (and its change over 7 days), timed solves today, the
// fastest solve of the last 7 days.
function speedPart(state, days, card) {
  const { C } = S;
  const daily = state.daily || {};
  const now = C.typicalSpeed(state);
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const prevKey = Object.keys(daily).sort().filter((k) => k <= dayKey(weekAgo.getTime()) && daily[k].ty).pop();
  const delta = now != null && prevKey ? now - daily[prevKey].ty / 100 : null;
  const today = days.length ? days[days.length - 1] : null;
  const week = days.slice(-7).filter((d) => d.sp);
  const best = week.length ? Math.max(...week.map((d) => d.sp.best)) : null;
  const tps = (v) => `${v.toFixed(1)}<em>/s</em>`;
  return `<h2 class="sec-h">Speed</h2>
    <ul class="tiles" role="list">
      <li class="card tile"><span>Typical speed</span><b>${now != null ? tps(now) : '–'}</b><small>${now == null ? `a case gets a speed level after ${K.RATED_AFTER} timed solves` : delta == null ? 'turns per second, across your cases' : `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} in the last 7 days`}</small></li>
      <li class="card tile"><span>Timed today</span><b>${today && today.sp ? today.sp.n : 0}</b><small>${today && today.sp ? `average ${today.sp.avg.toFixed(1)} turns per second` : 'no timed solves yet'}</small></li>
      <li class="card tile"><span>Fastest, 7 days</span><b>${best != null ? tps(best) : '–'}</b><small>${best != null ? 'turns per second, one solve' : 'no timed solves'}</small></li>
    </ul>
    <p class="muted oh-note">${overheadText(state)}</p>
    ${card('sp', 'Speed per day', 'Dots: average turns per second of the day\'s timed solves. Line: your typical speed across cases.')}`;
}

// What the turns per second leave out: the measured time to start and stop the timer.
function overheadText(state) {
  const oh = S.C.overhead(state);
  if (oh > 0) return `Starting and stopping the timer takes you about ${(oh / 1000).toFixed(1)} s on every solve. Turns per second leave it out, so short and long algorithms compare fairly. Your times are shown as measured.`;
  return `Turns per second still include starting and stopping the timer. Once ${K.OVERHEAD_MIN_CASES} cases of clearly different lengths have a speed level, that time is measured and left out.`;
}

onAction({
  range: (el) => { S.range = Number(el.dataset.r); render(); },
});
