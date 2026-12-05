// Keyboard: dialogs and the 3D viewer first, then the single-key practice shortcuts
// (which can be turned off in Options, as WCAG 2.1.4 asks).
import { S } from './state.js';
import { target } from './util.js';
import { viewerKey } from './viewer3d.js';
import { closeDialog } from './dialog.js';
import { askReveal, confirmReveal, askHint, showCaseOnly, cancelAsk, gradeCurrent, doUndo, nextScramble, solved, cancelCompare, sameAgain } from './practice.js';
import { watchCurrent } from './viewer3d.js';
import { settingChanged } from './options.js';
import { viewerSpeed } from './viewer3d.js';
import { render } from './state.js';
import { timerPhase, startTimer, stopTimer } from './timer.js';

const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'];

export function listenKeys() {
  document.addEventListener('keydown', (e) => {
    if (viewerKey(e)) return;
    // Speed timer running: any key stops it (with shortcuts off, Enter or Space on the focused stop button).
    if (timerPhase() === 'running') {
      if (S.shortcuts && !e.repeat && !MODIFIERS.includes(e.key)) { e.preventDefault(); stopTimer(); }
      return;
    }
    if (S.dialogId != null) {
      if (e.key === 'Escape') closeDialog();
      return;
    }
    const c = S.current;
    if (S.view !== 'practice' || !c) return;
    const t = target(e);
    if (!t || t.closest('input, textarea, select, [contenteditable]')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); return; }
    if (e.key === 'Escape' && (c.hintAsk || c.revealAsk)) { cancelAsk(); return; }
    if (e.key === 'Escape' && c.compare) { cancelCompare(); return; }
    if (!S.shortcuts || e.metaKey || e.ctrlKey || e.altKey) return;
    // Space and arrows keep their usual meaning on buttons and links.
    const onControl = t.closest('button, a, summary');
    // After a grade, every grading key moves on to the next scramble instead of grading it unseen.
    if (S.paused) {
      if ((e.key === 'a' || e.key === 'A') && S.lastResult && S.lastResult.speed) { e.preventDefault(); sameAgain(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'n' || e.key === 'N' || (e.key === ' ' && !onControl)) { e.preventDefault(); nextScramble(); }
      return;
    }
    // Speed, before the solve: Space starts the timer; Got it needs a time, Missed is possible.
    if (c.speed && c.timer.phase === 'ready') {
      if (e.key === ' ' && !onControl && !c.revealAsk && !c.hintAsk) { e.preventDefault(); startTimer(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); return; }
    }
    // F2L comparison step: right arrow for Yes, left for Longer; nothing else applies.
    if (c.compare) {
      if (e.key === 'ArrowRight') { e.preventDefault(); gradeCurrent(true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); gradeCurrent(false, true); }
      return;
    }
    if (e.key === ' ' && !onControl) { e.preventDefault(); if (c.revealAsk) confirmReveal(); else askReveal(); }
    else if ((e.key === 'c' || e.key === 'C') && !c.revealed) { e.preventDefault(); showCaseOnly(); }
    else if ((e.key === 'w' || e.key === 'W') && c.revealed) { e.preventDefault(); watchCurrent(); }
    else if (e.key === 'h' || e.key === 'H') { e.preventDefault(); askHint(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); solved(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); gradeCurrent(false); }
  });

  document.addEventListener('change', (e) => {
    const el = /** @type {HTMLInputElement | null} */ (target(e));
    if (!el) return;
    if (el.dataset.vspeed) { viewerSpeed(el); return; }
    if (el.dataset.sort) { S.sortBy = el.value; render(); return; }
    if (el.dataset.setting) settingChanged(el);
  });
}
