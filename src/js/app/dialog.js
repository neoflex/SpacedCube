// Case dialog: algorithm, custom algorithm, record, speed, add/remove/reset.
import * as K from '../core/index.js';
import { S, save, render } from './state.js';
import { $, esc, pct, announce, fmtDay } from './util.js';
import { diagram, chip, algFor, label, nextLevelText } from './diagrams.js';
import { setActive, practiseNow } from './practice.js';
import { onAction } from './actions.js';
import { modalOpened, modalClosed } from './modal.js';
import { fmtSec } from './timer.js';

export function renderDialog() {
  const { C, state } = S;
  const box = document.getElementById('dlg');
  if (S.dialogId == null) { box.innerHTML = ''; return; }
  const id = S.dialogId, c = C.CASES[id], cs = state.cases[id];
  // '2': an F2L pair solved with more moves than the algorithm.
  const HIST = { 1: 'Got it', 0: 'Missed', 2: 'Longer' };
  const hist = cs.hist ? cs.hist.split('').map((h) => `<i class="h${h}" title="${HIST[h]}"></i>`).join('') : '';
  const histText = cs.hist ? cs.hist.split('').map((h) => HIST[h].toLowerCase()).join(', ') : '';
  const custom = state.custom[id] || '';
  const inputVal = S.algDraft != null ? S.algDraft : custom;
  const msg = S.algMsg;
  const wasInside = box.contains(document.activeElement) ? /** @type {HTMLElement} */ (document.activeElement) : null;
  const focusKey = wasInside && (wasInside.id || wasInside.dataset.action);
  box.innerHTML = `<div class="overlay" data-action="close-bg"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
    <button type="button" class="x" data-action="close" aria-label="Close">×</button>
    <div class="dlg-head">${diagram(id, 132)}<div>
      <h2 id="dlg-title">${esc(C.label(id))}${c.nick ? ` <span>${esc(c.nick)}</span>` : ''}</h2>
      <p class="muted">${esc(c.group)}</p>${chip(id)}</div></div>
    <section class="sec" aria-labelledby="dlg-alg"><h3 id="dlg-alg">Algorithm</h3>
      <code class="alg">${esc(algFor(id))}</code>
      ${custom ? `<span class="alg-note">Your algorithm; the diagram shows the case from its angle. Standard: ${esc(c.alg)}</span>` : ''}
      <button type="button" class="btn small v-open" data-action="watch-case" data-id="${id}">Watch it in 3D</button>
      <label for="custom-alg" style="font-size:13px;margin-top:6px">Your own algorithm (optional, shown instead of the one above)</label>
      <div class="field"><input id="custom-alg" value="${esc(inputVal)}" placeholder="${esc(c.alg)}" spellcheck="false" autocomplete="off" autocapitalize="off"
          aria-describedby="custom-alg-msg" ${msg && !msg.ok ? 'aria-invalid="true"' : ''}>
        <button type="button" class="btn small" data-action="save-alg">Check and save</button>
        ${custom ? '<button type="button" class="btn small" data-action="clear-alg">Use the standard one</button>' : ''}</div>
      <p class="msg ${msg ? (msg.ok ? 'ok' : 'err') : ''}" id="custom-alg-msg">${msg ? esc(msg.text) : ''}</p>
    </section>
    <section class="sec" aria-labelledby="dlg-rec"><h3 id="dlg-rec">Your record</h3>
      <ul class="kv" role="list">
        <li><b>${cs.n}</b><span>attempts</span></li>
        <li><b>${cs.ok}</b><span>correct</span></li>
        <li><b>${cs.n ? pct(cs) : '–'}</b><span>success</span></li>
        <li><b>${cs.active ? cs.level : '–'}</b><span>level</span></li>
      </ul>
      ${hist ? `<div class="hist"><span>Recent, oldest first:</span><span aria-hidden="true">${hist}</span><span class="sr-only">${histText}</span></div>` : ''}
      ${cs.active && cs.level < C.MAX_LEVEL ? `<p class="muted" style="margin:0;font-size:13px">${nextLevelText(cs)}</p>` : ''}
    </section>
    ${speedSection(id)}
    <div class="actions">
      <button type="button" class="btn small primary" data-action="practise-now">Practise it now</button>
      ${cs.active ? '<button type="button" class="btn small" data-action="dlg-toggle" data-on="0">Remove from practice</button>' : '<button type="button" class="btn small" data-action="dlg-toggle" data-on="1">Add to practice</button>'}
      ${cs.level < 5 ? '<button type="button" class="btn small" data-action="known">I know this one well</button>' : ''}
      ${cs.n || cs.level ? '<button type="button" class="btn small danger" data-action="reset-case">Reset this case</button>' : ''}
    </div>
  </div></div>`;
  modalOpened('dlg');
  // Keep focus where it was (the same control after a re-render), else start on the close button.
  const again = focusKey && /** @type {HTMLElement | null} */ (document.getElementById(focusKey) || box.querySelector(`[data-action="${focusKey}"]`));
  /** @type {HTMLElement} */ (again || box.querySelector('.x')).focus();
}

// The case's speed over its practice days: average turns per second each day (last 60 practice days).
// Drawn as a small line; the text alternative lists the first, best and last day.
function historyChart(cs) {
  const th = cs.th || [];
  if (th.length < 2) return '';
  const oh = S.C.overhead(S.state);
  const pts = th.map((e) => ({ day: e[0], v: K.dayTps(e, oh) }));
  const W = 300, H = 72, P = 6;
  const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
  const span = Math.max(0.5, hi - lo);
  const x = (i) => P + ((W - 2 * P) * i) / (pts.length - 1);
  const y = (v) => H - P - ((H - 2 * P) * (v - lo + span * 0.1)) / (span * 1.2);
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const best = pts.reduce((a, p) => (p.v > a.v ? p : a));
  const f = (p) => `${p.v.toFixed(1)} on ${fmtDay(p.day)}`;
  const label = `Average turns per second by practice day: ${f(pts[0])} at first, best ${f(best)}, latest ${f(pts[pts.length - 1])}.`;
  return `<figure class="spark"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" preserveAspectRatio="none">
      <polyline points="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg><figcaption>Turns per second, ${pts.length} practice days, from ${pts[0].v.toFixed(1)} to ${pts[pts.length - 1].v.toFixed(1)}</figcaption></figure>`;
}

// Timed solves of the case, once Speed is open for the set (or the case has times).
function speedSection(id) {
  const { C, state } = S;
  const cs = state.cases[id];
  if (!C.speedReady(state) && !cs.times.length) return '';
  const sp = C.speedFor(state, id);
  const turns = K.turnCount(algFor(id));
  const times = cs.times.map(([ms]) => fmtSec(ms)).join(', ');
  const notes = [`${turns} turns in your algorithm.${cs.tn ? ` ${cs.tn} timed solve${cs.tn === 1 ? '' : 's'} in all.` : ''}`];
  notes.push(times ? `Times in seconds, oldest first: ${times}.` : 'No timed solves yet.');
  if (!sp) notes.push(`A speed level comes after ${K.RATED_AFTER} timed solves: the turns per second of your last ${K.MEDIAN_OF}, rounded down.`);
  if (C.speedReady(state) && !C.isMastered(state, id)) notes.push('It comes back to Speed practice once it is Mastered again.');
  return `<section class="sec" aria-labelledby="dlg-speed"><h3 id="dlg-speed">Speed</h3>
      <ul class="kv" role="list">
        <li><b>${sp ? sp.level : '–'}</b><span>speed level</span></li>
        <li><b>${sp ? sp.tps.toFixed(1) : '–'}</b><span>turns per second</span></li>
        <li><b>${sp ? fmtSec(sp.ms) + ' s' : '–'}</b><span>median time</span></li>
        <li><b>${K.bestMs(cs) ? fmtSec(K.bestMs(cs)) + ' s' : '–'}</b><span>best ever</span></li>
      </ul>
      ${historyChart(cs)}
      <p class="muted" style="margin:0;font-size:13px">${notes.join(' ')}</p>
    </section>`;
}

export function closeDialog() {
  if (S.dialogId == null) return;
  S.dialogId = null;
  renderDialog();
  modalClosed('dlg', () => document.getElementById('view-title'));
}

onAction({
  'practise-now': () => {
    const id = S.dialogId;
    closeDialog();
    practiseNow(id);
  },
  open: (el) => { S.dialogId = el.dataset.id; S.algMsg = null; renderDialog(); },
  close: () => closeDialog(),
  'close-bg': (el, e) => { if (e.target === el) closeDialog(); },
  'dlg-toggle': (el) => {
    const on = el.dataset.on === '1';
    setActive(S.dialogId, on); render();
    announce(`${label(S.dialogId)} ${on ? 'added to' : 'removed from'} practice.`);
  },
  known: () => {
    const { C, state } = S;
    C.introduce(state, S.dialogId, 5);
    state.cases[S.dialogId].level = Math.max(state.cases[S.dialogId].level, 5);
    save(); render();
    announce(`${label(S.dialogId)} set to Solid.`);
  },
  'reset-case': () => {
    Object.assign(S.state.cases[S.dialogId], { level: 0, n: 0, ok: 0, last: -1, lastTs: 0, hist: '', lastMiss: -1, times: [] });
    save(); render();
    announce(`${label(S.dialogId)} reset.`);
  },
  'save-alg': () => {
    const { C, state } = S;
    const v = $('#custom-alg').value.trim();
    if (!v) { delete state.custom[S.dialogId]; S.algMsg = { ok: true, text: 'Using the standard algorithm.' }; save(); render(); return; }
    const r = C.checkAlg(S.dialogId, v);
    if (r.ok) {
      state.custom[S.dialogId] = v;
      const turned = r.auf || C.stripLead(v) !== v;
      S.algMsg = { ok: true, text: turned ? 'Saved. It starts from a different angle, so the diagram is turned to match.' : 'Saved. It solves this case.' };
      save(); render();
    } else {
      S.algMsg = { ok: false, text: r.error }; S.algDraft = v; renderDialog(); S.algDraft = null;
      document.getElementById('custom-alg').focus();
    }
    announce(S.algMsg.text);
  },
  'clear-alg': () => {
    delete S.state.custom[S.dialogId];
    S.algMsg = { ok: true, text: 'Back to the standard algorithm.' };
    save(); render(); announce(S.algMsg.text);
  },
});
