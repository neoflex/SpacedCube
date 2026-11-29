// Case diagrams (SVG, computed from the algorithms) and the small labels around them.
import { S } from './state.js';
import { esc } from './util.js';

import { FACE_HEX, FACE_NAMES } from './colors.js';

const FACE_COLORS = { ...FACE_HEX, U: 'var(--sticker-on)' };

// What to show for a case: the user's algorithm (if any) and the case as seen from its angle.
const viewCache = new Map();
export function view4(id) {
  const { C, state } = S;
  const custom = state.custom[id];
  if (!custom) return C.CASES[id];
  const key = C.name + '|' + id + '|' + custom;
  if (!viewCache.has(key)) viewCache.set(key, C.viewFor(custom));
  return viewCache.get(key);
}
export const algFor = (id) => view4(id).alg;
export const label = (id) => (S.C.CASES[id].nick ? `${S.C.label(id)} ${S.C.CASES[id].nick}` : S.C.label(id));

// Text alternative for a diagram: which stickers are yellow (OLL), how pieces move (PLL), or where
// the pair is and how it is turned (F2L).
const TOWARD = { U: 'up', D: 'down', F: 'to the front', B: 'to the back', R: 'to the right', L: 'to the left' };
function describe(id) {
  const c = view4(id);
  if (S.C.kind === 'f2l') {
    const { corner, edge } = c.view;
    const cw = corner.at === 'slot' ? 'Corner in the slot' : `Corner in the top layer, ${corner.at}`;
    const ew = edge.at === 'slot' ? `edge in the slot, ${FACE_NAMES[edge.front]} at the front` : `edge in the top layer, ${edge.at}, ${FACE_NAMES[edge.top]} on top`;
    return `${S.C.label(id)}: ${cw}, white facing ${TOWARD[corner.white]}; ${ew}.`;
  }
  if (S.C.kind === 'pll') {
    const n = c.arrows.length;
    return `${S.C.label(id)}: ${n} piece${n === 1 ? '' : 's'} move. Front side colours ${c.sides.front.map((x) => FACE_NAMES[x]).join(', ')}.`;
  }
  const g = c.pattern;
  const top = g.top.flat().filter(Boolean).length;
  const sides = ['back', 'front', 'left', 'right'].reduce((a, k) => a + g[k].filter(Boolean).length, 0);
  return `${S.C.label(id)}: ${top} of 9 top stickers yellow, ${sides} yellow stickers on the sides.`;
}

const frame = (id, size, decorative) => {
  const a11y = decorative ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${esc(describe(id))}"`;
  return `<svg class="dg" viewBox="0 0 100 100" width="${size}" height="${size}" ${a11y}><rect x="0.5" y="0.5" width="99" height="99" rx="11" fill="var(--cube-body)"/>`;
};
const CELL = 24, GAP = 2.5, START = 50 - (3 * CELL + 2 * GAP) / 2, T = 7, O = 2.8; // T: side bars, thick enough to judge their colour

function pllDiagram(id, size, decorative) {
  const c = view4(id);
  const ctr = (i) => START + i * (CELL + GAP) + CELL / 2;
  let r = frame(id, size, decorative);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    r += `<rect x="${START + col * (CELL + GAP)}" y="${START + row * (CELL + GAP)}" width="${CELL}" height="${CELL}" rx="3.5" fill="var(--sticker-on)"/>`;
  }
  const sd = c.sides;
  for (let i = 0; i < 3; i++) {
    const p = START + i * (CELL + GAP) + 2, len = CELL - 4;
    r += `<rect x="${p}" y="${O}" width="${len}" height="${T}" rx="2" fill="${FACE_COLORS[sd.back[i]]}"/>`;
    r += `<rect x="${p}" y="${100 - O - T}" width="${len}" height="${T}" rx="2" fill="${FACE_COLORS[sd.front[i]]}"/>`;
    r += `<rect x="${O}" y="${p}" width="${T}" height="${len}" rx="2" fill="${FACE_COLORS[sd.left[i]]}"/>`;
    r += `<rect x="${100 - O - T}" y="${p}" width="${T}" height="${len}" rx="2" fill="${FACE_COLORS[sd.right[i]]}"/>`;
  }
  const head = (x, y, ux, uy) => {
    const w = 3.6, l = 6;
    return `<polygon points="${x},${y} ${x - ux * l - uy * w},${y - uy * l + ux * w} ${x - ux * l + uy * w},${y - uy * l - ux * w}" fill="#14171c"/>`;
  };
  for (const a of c.arrows) {
    let x1 = ctr(a.from[0]), y1 = ctr(a.from[1]), x2 = ctr(a.to[0]), y2 = ctr(a.to[1]);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, trim = 5;
    x1 += ux * trim; y1 += uy * trim; x2 -= ux * trim; y2 -= uy * trim;
    const sx = a.both ? x1 + ux * 5 : x1, sy = a.both ? y1 + uy * 5 : y1;
    r += `<line x1="${sx}" y1="${sy}" x2="${x2 - ux * 5}" y2="${y2 - uy * 5}" stroke="#14171c" stroke-width="2.4" stroke-linecap="round"/>`;
    r += head(x2, y2, ux, uy);
    if (a.both) r += head(x1, y1, -ux, -uy);
  }
  return r + '</svg>';
}

// decorative: the diagram sits inside a control that already names the case.
// F2L: the cube seen from the front right and above, so the slot shows. Top, front and right faces;
// the pair and the centres in colour, every other sticker grey. Same tile as the other diagrams.
const ISO_C = Math.cos(Math.PI / 6), ISO_S = 14.6;
const iso = (x, y, z) => [50 + (x - z) * ISO_C * ISO_S, 50 + ((x + z) / 2 - y) * ISO_S];
const F2L_GREY = '#5b6371';
function f2lDiagram(id, size, decorative) {
  const g = view4(id).view.faces;
  const inset = 0.07, H = 1.5;
  // Each face: grid cell (row, col) -> the 4 corners in cube coordinates.
  const cell = {
    U: (r, c) => { const x0 = c - H, z0 = r - H; return [[x0, H, z0], [x0 + 1, H, z0], [x0 + 1, H, z0 + 1], [x0, H, z0 + 1]]; },
    F: (r, c) => { const x0 = c - H, y0 = H - r; return [[x0, y0, H], [x0 + 1, y0, H], [x0 + 1, y0 - 1, H], [x0, y0 - 1, H]]; },
    R: (r, c) => { const z0 = H - c, y0 = H - r; return [[H, y0, z0], [H, y0, z0 - 1], [H, y0 - 1, z0 - 1], [H, y0 - 1, z0]]; },
  };
  let out = frame(id, size, decorative);
  for (const f of ['U', 'F', 'R']) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const q = cell[f](r, c);
    const mid = [0, 1, 2].map((i) => q.reduce((a, v) => a + v[i], 0) / 4);
    const pts = q.map((v) => iso(...v.map((x, i) => x + (mid[i] - x) * inset * 2))).map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');
    const col = g[f][r][c] ? FACE_COLORS[g[f][r][c]] : F2L_GREY;
    out += `<polygon points="${pts}" fill="${col}" stroke="${col}" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  return out + '</svg>';
}

export function diagram(id, size, decorative = false) {
  if (S.C.kind === 'pll') return pllDiagram(id, size, decorative);
  if (S.C.kind === 'f2l') return f2lDiagram(id, size, decorative);
  const g = view4(id).pattern;
  const on = 'var(--sticker-on)', off = 'var(--sticker-off)';
  let r = frame(id, size, decorative);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    r += `<rect x="${START + col * (CELL + GAP)}" y="${START + row * (CELL + GAP)}" width="${CELL}" height="${CELL}" rx="3.5" fill="${g.top[row][col] ? on : off}"/>`;
  }
  for (let i = 0; i < 3; i++) {
    const p = START + i * (CELL + GAP) + 2, len = CELL - 4;
    if (g.back[i]) r += `<rect x="${p}" y="${O}" width="${len}" height="${T}" rx="2" fill="${on}"/>`;
    if (g.front[i]) r += `<rect x="${p}" y="${100 - O - T}" width="${len}" height="${T}" rx="2" fill="${on}"/>`;
    if (g.left[i]) r += `<rect x="${O}" y="${p}" width="${T}" height="${len}" rx="2" fill="${on}"/>`;
    if (g.right[i]) r += `<rect x="${100 - O - T}" y="${p}" width="${T}" height="${len}" rx="2" fill="${on}"/>`;
  }
  return r + '</svg>';
}

export function chip(id) {
  const { C, state } = S;
  const cs = state.cases[id];
  if (!cs.active) return '<span class="chip off"><i aria-hidden="true"></i>Not started</span>';
  const b = C.bucketOf(cs.level);
  return `<span class="chip" title="Level ${cs.level} of ${C.MAX_LEVEL}"><i class="b${b}" aria-hidden="true"></i>${C.BUCKETS[b]}<span class="sr-only">, level ${cs.level} of ${C.MAX_LEVEL}</span></span>`;
}
export function missAgo(cs) {
  const k = S.state.rep - S.C.lastMissRep(cs);
  return k <= 1 ? 'last attempt' : k + ' attempts ago';
}
export function nextLevelText(cs) {
  const at = S.C.nextLevelAt(cs), wait = at - Date.now();
  if (!cs.lastTs || wait <= 0) return 'Its next correct answer raises its level.';
  const h = wait / 3600000;
  const t = h < 1 ? Math.ceil(wait / 60000) + ' min' : h < 36 ? Math.round(h) + ' h' : Math.round(h / 24) + ' days';
  return `A correct answer raises its level from ${t} from now.`;
}
