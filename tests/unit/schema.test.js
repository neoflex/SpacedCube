import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, isNewer, SCHEMA_VERSION, NewerStateError, sets } from '../../src/js/core/index.js';

test('a state without a version is read as version 1 and upgraded', () => {
  const s = migrate({ rep: 3 });
  assert.equal(s.v, SCHEMA_VERSION);
  assert.equal(s.rep, 3);
});

test('migrate does not change its input', () => {
  const raw = { rep: 1 };
  migrate(raw);
  assert.deepEqual(raw, { rep: 1 });
});

test('a state from a newer app is refused, not silently downgraded', () => {
  const newer = { v: SCHEMA_VERSION + 1, cases: {} };
  assert.ok(isNewer(newer));
  assert.throws(() => migrate(newer), NewerStateError);
  assert.throws(() => sets.OLL.normalize(newer), NewerStateError);
});

test('normalize fills a partial state and keeps known values', () => {
  const s = sets.PLL.normalize({ cases: { T: { active: true, level: 4 } }, settings: { pool: 5 } });
  assert.equal(s.v, SCHEMA_VERSION);
  assert.equal(s.cases.T.level, 4);
  assert.equal(s.cases.Ua.level, 0);
  assert.equal(s.settings.pool, 5);
  assert.equal(s.settings.autoIntro, true);
});

test('a case counts as learned at Solid by default; a saved choice is kept', () => {
  assert.equal(sets.OLL.freshState().settings.introLevel, 5);
  assert.equal(sets.OLL.normalize({ cases: {}, settings: { introLevel: 3 } }).settings.introLevel, 3);
});

test('version 2 states keep their history and times through the upgrades (3 adds "longer" results)', () => {
  const v2 = { v: 2, rep: 12, speedOpen: true, cases: { T: { active: true, level: 6, hist: '1101', times: [[1500, 14]] } } };
  const s = migrate(v2);
  assert.equal(s.v, SCHEMA_VERSION);
  assert.equal(s.cases.T.hist, '1101');
  assert.deepEqual(s.cases.T.times, [[1500, 14]]);
  assert.equal(s.speedOpen, true);
});

test('an F2L pair solved with more moves counts as a miss, marked apart in the history', () => {
  const C = sets.F2L, s = C.freshState(), t = Date.UTC(2026, 0, 1);
  C.introduce(s, '5', 4);
  s.cases['5'].lastTs = t - 5 * 86400000;
  C.grade(s, '5', false, t, true);
  assert.equal(s.cases['5'].hist, '2');
  assert.equal(s.cases['5'].level, 2, 'dropped like any miss');
  assert.equal(s.cases['5'].ok, 0);
  assert.equal(C.lastMissRep(s.cases['5']), s.rep);
  C.grade(s, '5', false, t + 1000);
  assert.equal(s.cases['5'].hist, '20');
});

test('version 3 states get a speed history started from the times they keep', () => {
  const v3 = { v: 3, cases: { T: { active: true, level: 8, times: [[1800, 14], [1500, 14], [1700, 14]] }, H: { active: true } } };
  const s = migrate(v3);
  assert.equal(s.v, SCHEMA_VERSION);
  assert.deepEqual(s.cases.T.th, []);
  assert.equal(s.cases.T.tn, 3);
  assert.equal(s.cases.T.pb, 1500);
  assert.equal(s.cases.H.tn, 0);
  assert.equal(s.cases.H.pb, 0);
});

test('version 4 states upgrade to 5 unchanged (5 adds sums to new history days)', () => {
  const v4 = { v: 4, cases: { T: { th: [['2026-12-01', 2, 900, 2100]], tn: 2, pb: 2100 } } };
  const s = migrate(v4);
  assert.equal(s.v, 5);
  assert.deepEqual(s.cases.T.th, [['2026-12-01', 2, 900, 2100]]);
});
