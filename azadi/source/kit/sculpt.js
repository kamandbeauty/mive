// SCULPT: any smooth solid from a distance function. sdf(x,y,z) < 0 is inside, in metres.
import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, len = Math.hypot;
export const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k); // soft join, soft cut: smax(body, -tool, k)
export const rbox = (x, y, z, a, b, c, r) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; }; // half sizes a b c, corner radius r
export const caps = (x, y, z, A, B, ra, rb) => { const X = B[0] - A[0], Y = B[1] - A[1], Z = B[2] - A[2], p = x - A[0], q = y - A[1], s = z - A[2], h = clamp((p * X + q * Y + s * Z) / (X * X + Y * Y + Z * Z)); return len(p - X * h, q - Y * h, s - Z * h) - mix(ra, rb, h); }; // limb from A to B
export const ell = (x, y, z, a, b, c) => { const k = len(x / a, y / b, z / c), g = len(x / a / a, y / b / b, z / c / c); return g < 1e-9 ? -Math.min(a, b, c) : k * (k - 1) / g; };
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440670441) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), L = (c) => mix(mix(h3(i, j, c), h3(i + 1, j, c), u), mix(h3(i, j + 1, c), h3(i + 1, j + 1, c), u), v); return mix(L(k), L(k + 1), w); }; // 0..1
export function sculpt(sdf, lo, hi, cell) { // cell = detail in metres: 0.015 person, 0.025 car, 0.1 rock. Closed surface, normals from the shape itself
const n = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / cell) + 1), [X, Y, Z] = n, V = new Float32Array(X * Y * Z), at = (i, j, k) => i + X * (j + Y * k);
const B = 6, R = B * cell * 1.5; // blocks far from the surface are skipped, that makes it about ten times faster
for (let K = 0; K < Z; K += B) for (let Q = 0; Q < Y; Q += B) for (let U = 0; U < X; U += B) {
const m = sdf(lo[0] + (U + B / 2) * cell, lo[1] + (Q + B / 2) * cell, lo[2] + (K + B / 2) * cell), far = Math.abs(m) > R;
for (let k = K; k < Math.min(K + B, Z); k++) for (let j = Q; j < Math.min(Q + B, Y); j++) for (let i = U; i < Math.min(U + B, X); i++) V[at(i, j, k)] = far ? m : sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
}
const id = new Int32Array(X * Y * Z).fill(-1), P = [], I = [];
for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
const o = at(i, j, k), q0 = V[o] < 0; if (q0 === V[o + 1] < 0 && q0 === V[o + X] < 0 && q0 === V[o + X + 1] < 0 && q0 === V[o + X * Y] < 0 && q0 === V[o + X * Y + 1] < 0 && q0 === V[o + X * Y + X] < 0 && q0 === V[o + X * Y + X + 1] < 0) continue;
let c = 0, x = 0, y = 0, z = 0; const v = (a, b, d) => V[at(i + a, j + b, k + d)];
for (const [a, b] of EDGES) { const p = v(...a), q = v(...b); if (p < 0 !== q < 0) { const t = p / (p - q); x += mix(a[0], b[0], t); y += mix(a[1], b[1], t); z += mix(a[2], b[2], t); c++; } }
if (c) { id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell); }
}
const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
const s = V[at(i, j, k)] < 0;
if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
}
const N = new Float32Array(P.length), e = cell * .35;
for (let q = 0; q < P.length; q += 3) for (let r = 0; r < 3; r++) { // two steps onto the true surface, then the normal
const [x, y, z] = [P[q], P[q + 1], P[q + 2]]; let a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e); const l = len(a, b, c) || 1; a /= l; b /= l; c /= l;
if (r < 2) { const d = clamp(sdf(x, y, z), -cell * .5, cell * .5); P[q] -= a * d; P[q + 1] -= b * d; P[q + 2] -= c * d; } else N.set([a, b, c], q);
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const EDGES = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) EDGES.push([[a & 1, a >> 1 & 1, a >> 2], [(a | b) & 1, (a | b) >> 1 & 1, (a | b) >> 2]]);
