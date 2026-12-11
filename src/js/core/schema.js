// SpacedCube core. No DOM: runs in the browser and in Node (tests).
// Version of the saved state (local storage, sync rows, backup codes) and the steps that upgrade it.
//
// To change the format: bump SCHEMA_VERSION and add STEPS[old] that turns a version-old state
// into a version-old+1 state. Never edit a step once released: old backups still go through it.

export const SCHEMA_VERSION = 5;

/** @type {Record<number, (s: any) => any>} */
const STEPS = {
  // 2: speed practice. Each case keeps its timed solves; a set remembers that Speed was opened.
  1: (s) => ({
    ...s,
    speedOpen: false,
    cases: Object.fromEntries(Object.entries(s.cases || {}).map(([id, cs]) => [id, { ...cs, times: [] }])),
  }),
  // 3: the result history (`hist`) may hold '2': an F2L pair solved with more moves than the algorithm.
  // Nothing to convert; the version stops an older app from reading a history it does not know.
  2: (s) => ({ ...s }),
  // 4: speed history. Each case gets a daily summary of its timed solves (th), its best time ever (pb)
  // and its number of timed solves (tn), started from the times kept so far (they carry no date).
  3: (s) => ({
    ...s,
    cases: Object.fromEntries(Object.entries(s.cases || {}).map(([id, cs]) => {
      const ms = (Array.isArray(cs.times) ? cs.times : []).map((t) => t[0]).filter((x) => x > 0);
      return [id, { ...cs, th: [], tn: ms.length, pb: ms.length ? Math.min(...ms) : 0 }];
    })),
  }),
  // 5: speed history days also hold the sum of times and of turns ([day, solves, tps x100, best ms,
  // sum ms, sum turns]), so turns per second can leave out the measured overhead. Older days keep 4.
  4: (s) => ({ ...s }),
};

/** A state written by a newer version of the app: this version must not read or overwrite it. */
export class NewerStateError extends Error {
  /** @param {number} version */
  constructor(version) {
    super(`Saved by a newer version of SpacedCube (format ${version}, this app reads up to ${SCHEMA_VERSION}).`);
    this.name = 'NewerStateError';
    this.version = version;
  }
}

/** @param {any} raw */
export const isNewer = (raw) => !!raw && typeof raw === 'object' && Number(raw.v) > SCHEMA_VERSION;

/**
 * Upgrades a saved state to SCHEMA_VERSION. States without a version are version 1.
 * @param {any} raw
 */
export function migrate(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  let v = Number(raw.v) || 1;
  if (v > SCHEMA_VERSION) throw new NewerStateError(v);
  let s = { ...raw };
  while (v < SCHEMA_VERSION) {
    s = STEPS[v](s);
    v += 1;
  }
  s.v = SCHEMA_VERSION;
  return s;
}
