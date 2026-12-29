// Rehe als Volumen "geschnitzt": gesägtes Profil (aus IMG_1967/1968 abgenommen) minus Fasen, Beinschlitz und Messerschnitte.
import * as THREE from 'three';
import { LITE } from './detail.js';
import { rng } from './textures.js';
const G = { // äsend
  body: [[2.57, 2.16], [2.43, 2.36], [2.27, 2.61], [2.18, 2.84], [1.92, 3.03], [1.66, 3.22], [1.31, 3.37], [.97, 3.42], [.57, 3.38], [.22, 3.27], [-.1, 3.11], [-.24, 2.97], [-.31, 2.82], [-.13, 2.31], [.0, 2.1], [.23, 1.86], [-.34, 1.62], [-.35, 1.05], [-.38, .38], [-.36, 0], [0, 0], [.06, .93], [.41, 1.3], [.70, 1.76], [.92, 1.9], [1.16, 1.71], [1.47, 1.81], [1.54, 1.61], [1.71, 1.2], [1.92, .61], [2.16, 0], [2.42, 0], [2.25, .84], [2.22, 1.33], [2.42, 1.07], [2.61, .85], [2.79, .66], [2.93, .55], [3.11, .52], [3.19, .6], [3.18, 1.05], [3.18, 1.45], [3.13, 1.75], [3.02, 2.1], [2.8, 2.2]],
  ear: [[2.67, 2.25], [2.76, 2.58], [2.86, 2.94], [2.91, 3.12], [2.98, 2.89], [3.07, 2.49], [3.14, 2.15], [3.12, 1.8], [2.85, 1.72]],
  hw: (x, y) => { const head = x > 2.27 + Math.max(0, 1.2 - y) * .27 || y > 1.25 ? THREE.MathUtils.smoothstep(x, 1.7, 2.6) : 0; return .375 - .065 * head - .15 * head * THREE.MathUtils.smoothstep(1.5 - y, 0, 1); }, eye: [3.135, .98], fx: .19, hx: .16, ez: .19, lean: .10 };
const S = { // stehend
  body: [[1.64, 3.18], [1.79, 3.43], [1.93, 3.76], [2.0, 4.05], [1.98, 4.3], [2.08, 4.46], [2.24, 4.54], [2.55, 4.47], [2.66, 4.3], [2.99, 3.88], [3.04, 3.72], [2.98, 3.57], [2.48, 3.52], [2.40, 3.18], [2.30, 2.88], [2.22, 2.46], [2.13, 1.95], [2.2, 1.29], [2.42, .42], [2.51, 0], [2.24, 0], [2.14, .24], [1.85, .85], [1.67, 1.52], [1.53, 1.93], [1.17, 1.98], [.8, 2.1], [.68, 1.78], [.49, 1.66], [.3, 1.41], [.17, 1.03], [.1, .36], [.13, 0], [-.13, 0], [-.17, .52], [-.19, 1.19], [-.25, 1.71], [-.14, 2.1], [.02, 2.3], [-.04, 2.55], [-.14, 3.04], [-.09, 3.16], [.04, 3.32], [.42, 3.44], [.85, 3.42], [1.27, 3.3]],
  ear: [[2.08, 4.40], [1.98, 4.64], [1.76, 5.11], [1.61, 5.19], [1.52, 5.02], [1.52, 4.62], [1.62, 4.36], [1.9, 4.14], [2.05, 4.2]],
  hw: (x, y) => y > 3.45 ? .32 - .17 * THREE.MathUtils.smoothstep(x, 2.45, 3.0) : .375 - .05 * THREE.MathUtils.smoothstep(y, 2.6, 3.4), eye: [2.56, 4.08], nose: [3.0, 3.72], fx: .10, hx: .10, ez: .17, lean: .16 };
function sd(P, x, y) { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = x - P[i][0], wy = y - P[i][1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const a = y >= P[i][1], b = y < P[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * Math.sqrt(d); }
const ss = THREE.MathUtils.smoothstep;
export function carveDeer(grazing, seed) {
  const D = grazing ? G : S, R = rng(seed), cuts = [];
  const base = (x, y, z) => { // Körper mit Beinen; abgewandte Seite leicht versetzt
    const a = Math.abs(z), low = 1 - ss(y, 1.2, 2.0), xs = z < 0 ? x - (x > 1.2 ? D.fx : D.hx) * low : x;
    const d = sd(D.body, xs, y), hw = D.hw(x, y), ch = low > .5 ? .07 : y > 2.4 && x < 2.1 ? .085 : .12, yc = grazing ? 2.72 - .75 * Math.max(0, x - 1.1) - .25 * Math.max(0, .5 - x) : 2.72 + 3 * Math.max(0, x - 1.55), hc = hw - .34 * Math.max(0, y - yc) * (grazing ? 1 - ss(x, 1.5, 2.3) : 1);
    let f = Math.max(d, a - hw, (a - hc) * .947, (d + a - hw) * .7071 + ch * .7071); const slot = .028 + .05 * Math.max(0, 1.75 - y); return Math.max(f, Math.min(slot - a, (grazing && x < .45 ? 1.5 : 1.74) - y, grazing ? 2.27 + (1.2 - y) * .27 - x : 9)); };
  const ear = (x, y, z) => { const z0 = D.ez + D.lean * Math.max(0, y - (grazing ? 2 : 4.3)), a = Math.abs(Math.abs(z) - z0), d = sd(D.ear, x, y), t = .115 - .03 * Math.max(0, y - (grazing ? 2.2 : 4.5)); let f = Math.max(d, a - t, (d + a - t) * .7071 + .03); // Ohrmuschel ausgekehlt
    const q = Math.abs(z) - z0 - .20, gx = d + .30; f = Math.max(f, .16 - Math.hypot(q, Math.max(0, gx) * .55)); return f; };
  const field0 = (x, y, z) => Math.min(base(x, y, z), ear(x, y, z));
  // Messerschnitte: flache Kehlen
  for (let n = 0; n < 6000 && cuts.length < 95; n++) { const x = -.4 + R() * 3.7, y = .15 + R() * 4.6, z = (R() - .5) * 1.0; const f = base(x, y, z); if (Math.abs(f) > .10 || (y < 1.95 && Math.abs(z) < .16)) continue; const e = .03, g = [base(x + e, y, z) - base(x - e, y, z), base(x, y + e, z) - base(x, y - e, z), base(x, y, z + e) - base(x, y, z - e)], l = Math.hypot(...g); if (l < 1e-6) continue; const head = grazing ? x > 2.35 : y > 3.4, thin = y < 1.95 && !(grazing && x > 2.4), r = thin ? .5 + R() * .5 : .9 + R() * 2.6, dep = thin ? .006 + R() * .008 : head ? .006 + R() * .008 : .014 + R() * .020, nn = g.map((v, i) => v / l + (R() - .5) * .22), k = Math.hypot(...nn), off = r - dep - f; cuts.push([x + nn[0] / k * off, y + nn[1] / k * off, z + nn[2] / k * off, r, x, y, z, thin ? 2 * r * dep * 2 : Math.min(.36, 2 * r * dep * 4)]); }
  // Feste Hauptfacetten der Schauseite (Ebenen: Punkt, Normale), wie am Original geschnitzt
  const pl = (grazing ? [[1.0, 2.55, .375, .05, .52, .85], [1.55, 2.2, .36, .42, .22, .88], [.05, 2.6, .36, -.42, .12, .9], [.55, 1.95, .35, .05, -.42, .9], [-.02, 1.3, .33, -.36, .0, .93], [2.75, 1.35, .25, .28, -.12, .95]] : [[.7, 2.85, .375, 0, .5, .86], [.05, 2.6, .36, -.42, .1, .9], [1.6, 2.6, .36, .40, .1, .9], [.75, 2.25, .36, 0, -.42, .9], [2.0, 3.4, .33, .34, 0, .94], [2.6, 4.0, .24, .3, .16, .94]]).map(p => { const l = Math.hypot(p[3], p[4], p[5]); return [p[0], p[1], p[2], p[3] / l, p[4] / l, p[5] / l]; });
  const planes = (x, y, z, f) => { const a = Math.abs(z), w = z < 0 ? .03 : 0; const f0 = f; for (const p of pl) { const rx = x - p[0], ry = y - p[1]; const rr = Math.hypot(rx, ry); if (rr > 1.1) continue; f = Math.max(f, Math.min(rx * p[3] + ry * p[4] + (a - p[2] - w) * p[5], f0 + .085 * (1 - ss(rr, .55, 1.1)))); } return f; };
  const field = (x, y, z) => { let f = planes(x, y, z, base(x, y, z)); const q0 = ear(x, y, z); if (f > .2) return Math.min(f, q0); for (const c of cuts) { const ex = x - c[4], ey = y - c[5], ez = z - c[6]; if (ex * ex + ey * ey + ez * ez > c[7]) continue; const dx = x - c[0], dy = y - c[1], dz = z - c[2], q = dx * dx + dy * dy + dz * dz; if (q < c[3] * c[3]) f = Math.max(f, c[3] - Math.sqrt(q)); } return Math.min(f, q0); };
  // Surface Nets
  const h = LITE ? .062 : .036, x0 = -.5, y0 = -.02, z0 = -.62, nx = Math.ceil(3.85 / h), ny = Math.ceil((grazing ? 3.6 : 5.35) / h), nz = Math.ceil(1.24 / h), F = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), id = (i, j, k) => (k * (ny + 1) + j) * (nx + 1) + i;
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) F[id(i, j, k)] = Math.max(field(x0 + i * h, y0 + j * h, z0 + k * h), -(y0 + j * h));
  const V = new Int32Array(F.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let sx = 0, sy = 0, sz = 0, n = 0; const v = (a, b, c) => F[id(i + a, j + b, k + c)]; const E = (a, b, c, d, e, f) => { const p = v(a, b, c), q = v(d, e, f); if ((p < 0) !== (q < 0)) { const t = p / (p - q); sx += a + (d - a) * t; sy += b + (e - b) * t; sz += c + (f - c) * t; n++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { E(0, a, b, 1, a, b); E(a, 0, b, a, 1, b); E(a, b, 0, a, b, 1); } if (n) { V[id(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h); } }
  const quad = (a, b, c, d, fl) => fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const s = F[id(i, j, k)] < 0;
    if (s !== (F[id(i + 1, j, k)] < 0)) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], s);
    if (s !== (F[id(i, j + 1, k)] < 0)) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], s);
    if (s !== (F[id(i, j, k + 1)] < 0)) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], s); }
  // Normalen aus dem Feld (gibt klare Schnittkanten)
  const nor = [], e = .03; for (let q = 0; q < pos.length; q += 3) { const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]], a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e), l = Math.hypot(a, b, c) || 1; nor.push(a / l, b / l, c / l); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  return { geo, D };
}
