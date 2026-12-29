import * as THREE from 'three';
import { LITE, seg } from './detail.js';
import { mergeVertices, mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
export { mergeGeometries, mergeVertices };
export const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// Box-Projektion der UVs in cm. grain: Achse der Faser (0,1,2)
export function boxUV(g, size, grain = 0, off = [0, 0]) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = V3(), b = V3(), c = V3(), n = V3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)); const N = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)]; const m = N[0] > N[1] && N[0] > N[2] ? 0 : N[1] > N[2] ? 1 : 2;
    const ax = [0, 1, 2].filter(k => k !== m); let u = ax[0], v = ax[1]; if (v === grain) [u, v] = [v, u];
    [a, b, c].forEach((q, k) => { const w = q.toArray(); uv[2 * (i + k)] = (w[u] + off[0]) / size; uv[2 * (i + k) + 1] = (w[v] + off[1] + (m === 2 ? 0 : w[m] * .37)) / size; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('uv1'); return g;
}
export const crease = (g, deg = 35) => toCreasedNormals(g, deg * Math.PI / 180);
export function extrude(pts, depth, bevel = .03, bseg = 2, curveSegments = 16) {
  const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: LITE ? 1 : bseg, curveSegments });
  g.translate(0, 0, -(depth - 2 * bevel) / 2); return g;
}
export function lathe(pts, n = 96) { return new THREE.LatheGeometry(pts.map(p => V2(p[0], p[1])), seg(n)); }
// Band entlang 2D-Pfad (r,y) mit Breite w (z), Dicke t und Querwölbung
export function ribbon(path, w, t, cup = 0, cross = 6) { if (LITE) cross = 3;
  const n = path.length, pos = [], uv = [], idx = []; const rows = cross + 1; let L = 0; const len = [0]; for (let i = 1; i < n; i++) len.push(L += path[i].distanceTo(path[i - 1]));
  for (let side = 0; side < 2; side++) for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], T = b.clone().sub(a).normalize(), N = V2(-T.y, T.x);
    const e = Math.min(1, i / 5), W = (typeof w === 'function' ? w(i / (n - 1)) : w), th = t * (side ? -.5 : .5) * (1 - .6 * i / n);
    for (let j = 0; j < rows; j++) { const s = j / cross * 2 - 1, c = cup * (1 - s * s) * e; pos.push(path[i].x + N.x * (th + c), path[i].y + N.y * (th + c), s * W / 2); uv.push(len[i], s * W / 2); }
  }
  const id = (s, i, j) => (s * n + i) * rows + j;
  for (let i = 0; i < n - 1; i++) { for (let j = 0; j < cross; j++) { const q = (s, f) => { const a = id(s, i, j), b = id(s, i + 1, j), c = id(s, i + 1, j + 1), d = id(s, i, j + 1); f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); }; q(0, 1); q(1, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // Kanten (eigene Vertices)
  const p2 = [], u2 = [], i2 = []; const P = g.attributes.position; const quad = (a, b, c, d) => { const k = p2.length / 3; for (const v of [a, b, c, d]) { p2.push(P.getX(v), P.getY(v), P.getZ(v)); u2.push(len[Math.floor(v / rows) % n], .1 + P.getZ(v)); } i2.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < n - 1; i++) { quad(id(0, i, 0), id(1, i, 0), id(1, i + 1, 0), id(0, i + 1, 0)); quad(id(0, i, cross), id(0, i + 1, cross), id(1, i + 1, cross), id(1, i, cross)); }
  for (let j = 0; j < cross; j++) quad(id(0, n - 1, j), id(1, n - 1, j), id(1, n - 1, j + 1), id(0, n - 1, j + 1));
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); e.setIndex(i2); e.computeVertexNormals();
  return mergeGeometries([g.toNonIndexed(), e.toNonIndexed()]);
}
