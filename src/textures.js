// Prozedurale Holz- und Metalltexturen (Canvas) – für Realtime und Pathtracer gleich.
import * as THREE from 'three';
import { LITE } from './detail.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function noise2(seed) {
  const r = rng(seed), N = 256, p = new Float32Array(N * N); for (let i = 0; i < p.length; i++) p[i] = r() * 2 - 1;
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), v = s(y - yi); const g = (a, b) => p[((b % N + N) % N) * N + ((a % N + N) % N)];
    return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v; };
}
const lin = c => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

// u = Faserrichtung, v = quer; Kachel = size cm
export function woodTexture({ color, dark, seed = 1, size = 16, res = 1024, ring = 1.1, ringAmt = .5, fleck = .35, pore = .2, warp = .5 }) { if (LITE) res = Math.min(512, res >> 1);
  const n1 = noise2(seed), n2 = noise2(seed + 7), n3 = noise2(seed + 13), n4 = noise2(seed + 29);
  const C = document.createElement('canvas'); C.width = C.height = res; const B = document.createElement('canvas'); B.width = B.height = res;
  const x = C.getContext('2d'), b = B.getContext('2d'), I = x.createImageData(res, res), J = b.createImageData(res, res);
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const U = i / res * size, V = j / res * size;
    // Jahresringe: verzerrtes Querprofil, asymmetrisch (Spätholzlinie)
    const d = V / ring + warp * (n1(U * .16, V * .3) * 1.6 + n1(U * .5 + 40, V * .8) * .25) + .1 * n2(U * 1.1, V * 2);
    let f = d - Math.floor(d); const late = Math.pow(f, 7) * (1 - THREE.MathUtils.smoothstep(f, .97, 1)); const strength = .45 + .55 * (n2(Math.floor(d) * 7.7, U * .12) * .5 + .5);
    const fib = n3(U * 3.2, V * 42) * .6 + n4(U * 9, V * 95) * .4;                         // feine Fasern
    const fl = Math.max(0, n4(U * 8 + 91, V * 34) - .45) * 1.8;                            // Markstrahl-Flecken
    const cloud = n1(U * .35 + 9, V * .7 + 5);
    const po = Math.max(0, n2(U * 10, V * 60 + 50) - .62) * 2.2;
    const t = THREE.MathUtils.clamp(late * ringAmt * strength + fl * fleck * .5 + po * pore + fib * .022 + cloud * .05 + .03, 0, 1);
    const k = 4 * (j * res + i);
    for (let c = 0; c < 3; c++) I.data[k + c] = lin(THREE.MathUtils.clamp(color[c] * (1 - t) + dark[c] * t, 0, 1));
    I.data[k + 3] = 255;
    const h = 150 + fib * 50 - po * 90 - fl * 20; J.data[k] = J.data[k + 1] = J.data[k + 2] = h; J.data[k + 3] = 255;
  }
  x.putImageData(I, 0, 0); b.putImageData(J, 0, 0);
  return { map: tex(C, true), bump: tex(B, false), size };
}
export function speckTexture({ base, amt = .1, seed = 3, res = 512, fx = 60, fy = 60, size = 6 }) { if (LITE) res = 256;
  const n = noise2(seed), m = noise2(seed + 5); const C = document.createElement('canvas'); C.width = C.height = res; const x = C.getContext('2d'), I = x.createImageData(res, res);
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) { const t = 1 + amt * (n(i / res * fx, j / res * fy) * .6 + n(i / res * 7, j / res * 7) * .7 + m(i / res * 220, j / res * 220) * .5); const k = 4 * (j * res + i); for (let c = 0; c < 3; c++) I.data[k + c] = lin(THREE.MathUtils.clamp(base[c] * t, 0, 1)); I.data[k + 3] = 255; }
  x.putImageData(I, 0, 0); return { map: tex(C, true), size };
}
