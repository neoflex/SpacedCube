// Every case and scramble checked in the cube simulator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../../src/js/core/index.js';

const P = K.sets.PLL, O = K.sets.OLL;
let seed = 3;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('every PLL is a PLL: F2L and top face intact, and its algorithm solves it', () => {
  for (const id of P.CASE_IDS) {
    const c = P.CASES[id];
    const st = K.applyMoves(K.solvedCube(), c.ft);
    assert.ok(K.f2lIntact(st) && K.llOriented(st), `${id} is not a PLL`);
    const back = K.applyMoves(K.solvedCube(), K.invert(c.ft));
    K.applyMoves(back, c.moves);
    assert.ok(K.solvedUpToRotation(back), `${id}: face-turn translation does not match the algorithm`);
  }
});

test('no two PLLs share a recognition key', () => {
  for (const a of P.CASE_IDS) for (const b of P.CASE_IDS) {
    if (a !== b) assert.ok(![...P.CASES[a].keys].some((k) => P.CASES[b].keys.has(k)), `${a} and ${b} overlap`);
  }
});

test('mirrored PLL algorithms land on their mirror case', () => {
  const mirror = (alg) => K.parse(alg).map((m) => {
    const sw = { R: 'L', L: 'R', r: 'l', l: 'r' };
    if (sw[m.f]) return { f: sw[m.f], a: (4 - m.a) % 4 };
    if (m.f === 'M' || m.f === 'x') return m;
    return { f: m.f, a: (4 - m.a) % 4 };
  });
  const pairs = { Aa: 'Ab', Ja: 'Jb', Ra: 'Rb', Na: 'Nb', Ua: 'Ub', Ga: 'Gc', Gb: 'Gd', T: 'T', F: 'F', Y: 'Y', V: 'V', E: 'E', H: 'H', Z: 'Z' };
  for (const [a, b] of Object.entries(pairs)) {
    const st = K.applyMoves(K.solvedCube(), K.invert(K.toFaceTurns(mirror(P.CASES[a].alg))));
    assert.ok(P.CASES[b].keys.has(K.llSideKey(st)), `mirror of ${a} is not ${b}`);
  }
});

test('disguised PLL scrambles land on their case and do not simply undo the algorithm', () => {
  for (const id of P.CASE_IDS) for (let i = 0; i < 20; i++) {
    const s = P.makeScramble(id, rng, { randomPLL: true });
    assert.ok(P.matches(id, s), `${id}: scramble ${K.fmt(s)} does not land on the case`);
    assert.notEqual(K.fmt(s), K.fmt(K.simplify(K.invert(P.CASES[id].ft))), `${id}: scramble is the plain inverse`);
  }
});

test('OLL scrambles land on their case, plain and disguised', () => {
  for (const id of O.CASE_IDS) for (let i = 0; i < 10; i++) {
    const s = O.makeScramble(id, rng, { randomPLL: i % 2 === 0 });
    assert.ok(O.matches(id, s), `OLL ${id}: scramble ${K.fmt(s)} does not land on the case`);
  }
});

test('custom algorithms are checked against the case', () => {
  assert.deepEqual(P.checkAlg('T', P.CASES.T.alg), { ok: true, auf: 0 });
  assert.equal(P.checkAlg('T', "R U R' F' R U R' U' R' F R2 U' R'").ok, false, 'a Jb does not solve a T');
  assert.equal(P.checkAlg('Ua', "M2 U M U2 M' U M2").ok, true, 'an alternative Ua algorithm');
  assert.equal(O.checkAlg('27', "R U R' U R U2 R'").ok, true, 'Sune solves OLL 27');
  assert.equal(O.checkAlg('27', "R U R'").ok, false);
  assert.equal(O.checkAlg('27', 'Q').ok, false, 'unknown notation is refused');
});

// ---------- F2L ----------
const F = K.sets.F2L;

test('the 41 F2L rows are the 41 cases: every position of the front-right pair, each once', () => {
  assert.equal(F.CASE_IDS.length, 41);
  const seen = new Set();
  const groups = {};
  for (const id of F.CASE_IDS) {
    const c = F.CASES[id];
    const st = K.applyMoves(K.solvedCube(), K.invert(c.ft));
    assert.ok(K.f2lOthersIntact(st), `${id}: the algorithm breaks the cross or another slot`);
    assert.ok(!K.f2lIntact(st), `${id}: the pair is already solved`);
    K.applyMoves(st, c.ft);
    assert.ok(K.f2lIntact(st), `${id}: the algorithm does not solve the pair`);
    const key = [...c.keys].sort()[0];
    assert.ok(!seen.has(key), `${id}: same case as another row`);
    seen.add(key);
    // Groups follow where the pieces are.
    const { corner, edge } = c.view;
    const where = `${corner.at === 'slot' ? 'slot' : 'top'}/${edge.at === 'slot' ? 'slot' : 'top'}`;
    (groups[c.group] = groups[c.group] || new Set()).add(where + (where === 'top/top' && c.group !== 'Basic inserts' ? (corner.white === 'U' ? ' white up' : ' white side') : ''));
  }
  assert.deepEqual(Object.fromEntries(Object.entries(groups).map(([g, s]) => [g, [...s]])), {
    'Basic inserts': ['top/top'],
    'Both in the top layer, white on the side': ['top/top white side'],
    'Both in the top layer, white on top': ['top/top white up'],
    'Corner in the top layer, edge in the slot': ['top/slot'],
    'Corner in the slot, edge in the top layer': ['slot/top'],
    'Both in the slot': ['slot/slot'],
  });
});

test('F2L scrambles land on their case, with and without a scrambled top layer', () => {
  for (const id of F.CASE_IDS) for (let i = 0; i < 8; i++) {
    for (const randomPLL of [true, false]) {
      const sc = F.makeScramble(id, rng, { randomPLL });
      assert.ok(F.matches(id, sc), `${id}: scramble ${K.fmt(sc)} does not give the case`);
      const st = K.applyMoves(K.solvedCube(), sc);
      assert.ok(K.f2lOthersIntact(st), `${id}: scramble breaks the cross or another slot`);
      // Exactly as in the diagram: no U turn left to line the pair up.
      const drawn = K.applyMoves(K.solvedCube(), K.invert(F.CASES[id].ft));
      assert.equal(K.pairKey(st), K.pairKey(drawn), `${id}: the pair is not where the diagram shows it`);
    }
  }
  // Disguised: the top layer is usually scrambled, so the scramble is longer than undoing the algorithm.
  const long = F.CASE_IDS.filter((id) => F.makeScramble(id, rng, { randomPLL: true }).length > F.CASES[id].ft.length + 4);
  assert.ok(long.length > 35, `${long.length} of 41 disguised`);
});

test('F2L custom algorithms: another solution of the pair is accepted, a wrong one refused', () => {
  assert.equal(F.checkAlg('2', "R U R'").ok, true);
  assert.equal(F.checkAlg('2', "U' F' U F").ok, false);
  assert.equal(F.checkAlg('1', "y' R' U' R").ok, true, 'the same insert with a cube rotation');
  assert.equal(F.checkAlg('17', "U R U2 R' U R U' R'").ok, false);
  assert.equal(F.checkAlg('3', "R U R' U' R U R'").ok, false, 'breaks nothing but leaves the pair unsolved');
});
