// Every F2L algorithm is as short as possible without double turns: an exhaustive search over every
// sequence of R, R', F, F', U, U' and U2 finds nothing shorter. Exceptions are the user's choices of
// a longer but more comfortable algorithm. Changing an algorithm reruns this check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../../src/js/core/index.js';

const F = K.sets.F2L;
// Shorter solutions exist; the user chose the current algorithm (familiar triggers).
const KEPT = { 30: 9, 32: 6, 40: 9, 41: 9 };

// Fast model: 54 sticker slots, each move a permutation of the slots.
const key = (s) => s.p.join(',') + '/' + s.n.join(',');
const base = K.solvedCube();
const slotOf = new Map(base.map((s, i) => [key(s), i]));
const COL = { U: 0, D: 1, F: 2, B: 3, R: 4, L: 5 };
function permFor(mv) {
  const st = K.solvedCube().map((s, i) => ({ ...s, i }));
  K.applyMove(st, mv);
  const perm = new Int8Array(54);
  for (const s of st) perm[s.i] = slotOf.get(key(s));
  return perm;
}
const MOVES = [];
for (const f of ['R', 'U', 'F']) for (const a of [1, 2, 3]) if (f === 'U' || a !== 2) MOVES.push({ f, perm: permFor({ f, a }) });
const must = [];
base.forEach((s, i) => { if (s.p[1] !== 1) must.push([i, COL[K.faceOfN(s.n)]]); });
const apply = (c, perm) => { const out = new Int8Array(54); for (let i = 0; i < 54; i++) out[perm[i]] = c[i]; return out; };
const done = (c) => must.every(([i, col]) => c[i] === col);

function shortest(id, below) {
  const start = new Int8Array(54);
  for (const s of K.applyMoves(K.solvedCube(), K.invert(F.CASES[id].ft))) start[slotOf.get(key(s))] = COL[s.c];
  const dfs = (c, depth, last) => {
    if (depth === 0) return done(c);
    for (const m of MOVES) if (m.f !== last && dfs(apply(c, m.perm), depth - 1, m.f)) return true;
    return false;
  };
  for (let d = 1; d < below; d++) if (dfs(start, d, null)) return d;
  return null;
}

test('no F2L algorithm can be shortened without double turns (except the ones kept by choice)', () => {
  for (const id of F.CASE_IDS) {
    const cur = K.turnCount(F.CASES[id].alg);
    const best = shortest(id, cur);
    if (KEPT[id]) assert.equal(best, KEPT[id], `F2L ${id}: kept by choice, shortest ${KEPT[id]}`);
    else assert.equal(best, null, `F2L ${id}: a ${best}-move solution exists (current ${cur})`);
  }
});
