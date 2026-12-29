// "Entwickeln": lineares HDR-Bild -> Telefonkamera-Look (weiche Lichter, leichte Schärfung, Vignette, Rauschen)
import { DataUtils } from 'three';
import { rng } from './textures.js';
export const shoulder = x => x < .55 ? x : .55 + .45 * (1 - Math.exp(-(x - .55) / .45));
export const HUE = .6;
export const TOE = 1.75, SMIX = .55;
const enc = x => x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055;
export function develop(px, W, H, { exposure = 1, raw = false, look = 1, wb = [1, 1, 1] } = {}) {
  const stride = px.length / H / 4, half = px instanceof Uint16Array, g = k => half ? DataUtils.fromHalfFloat(px[k]) : px[k];
  const a = new Float32Array(W * H * 3); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) a[3 * (j * W + i) + c] = Math.max(0, g(4 * (j * stride + i) + c)) * exposure;
  const o = new Float32Array(a.length); const R = rng(4), s = W / 1659;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i / W - .5) * 1.5, y = (j / H - .5) * 2, v = raw ? 1 : 1 - .10 * look * (x * x + y * y); const k0 = 3 * (j * W + i), mx = Math.max(a[k0], a[k0 + 1], a[k0 + 2]) * v, hs = mx > 1e-6 ? shoulder(mx) / mx : 1; const t = [0, 1, 2].map(c => { const q = a[k0 + c] * v * wb[c]; return enc(raw ? Math.min(1, q) : HUE * q * hs + (1 - HUE) * shoulder(q)); });
    if (!raw && look) { const S = q => .055 * look * Math.sin((q - .5) * 2 * Math.PI) * (q < .5 ? TOE : .35), m = Math.max(t[0], t[1], t[2], 1e-4), g = Math.max(0, m + S(m)) / m; for (let c = 0; c < 3; c++) t[c] = SMIX * t[c] * g + (1 - SMIX) * Math.max(0, t[c] + S(t[c])); }
    for (let c = 0; c < 3; c++) o[k0 + c] = t[c]; }
  if (!raw && look) { // lokaler Kontrast wie im Telefonbild: Luminanz minus Umgebung
    const rad = Math.max(1, Math.round(5 * s)), l = new Float32Array(W * H), tmp = new Float32Array(W * H); for (let k = 0; k < W * H; k++) l[k] = .3 * o[3 * k] + .59 * o[3 * k + 1] + .11 * o[3 * k + 2]; let b = l.slice();
    for (let n = 0; n < 3; n++) { for (let j = 0; j < H; j++) { let q = 0; for (let i = -rad; i <= rad; i++) q += b[j * W + Math.min(W - 1, Math.max(0, i))]; for (let i = 0; i < W; i++) { tmp[j * W + i] = q / (2 * rad + 1); q += b[j * W + Math.min(W - 1, i + rad + 1)] - b[j * W + Math.max(0, i - rad)]; } } for (let i = 0; i < W; i++) { let q = 0; for (let j = -rad; j <= rad; j++) q += tmp[Math.min(H - 1, Math.max(0, j)) * W + i]; for (let j = 0; j < H; j++) { b[j * W + i] = q / (2 * rad + 1); q += tmp[Math.min(H - 1, j + rad + 1) * W + i] - tmp[Math.max(0, j - rad) * W + i]; } } }
    for (let k = 0; k < W * H; k++) { const d = (l[k] - b[k]) * .28, g = Math.max(.6, Math.min(1.5, 1 + Math.max(-.09, Math.min(.09, d)) / Math.max(.08, l[k]))); for (let c = 0; c < 3; c++) o[3 * k + c] *= g; } }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), I = x.createImageData(W, H);
  const at = (i, j, c) => o[3 * (Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) + c];
  let n0 = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; const l = (R() + R() - 1) * .012 * look; n0 = n0 * .3 + l; for (let c = 0; c < 3; c++) { let q = o[3 * k + c]; if (!raw && look) { const b = (at(i - 1, j, c) + at(i + 1, j, c) + at(i, j - 1, c) + at(i, j + 1, c)) / 4; q += Math.max(-.05, Math.min(.05, (q - b) * .3 * look)) + n0 + (R() - .5) * .006; } I.data[4 * k + c] = q * 255; } I.data[4 * k + 3] = 255; }
  x.putImageData(I, 0, 0); return cv;
}
