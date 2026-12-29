// Adventspyramide – alle Maße in cm, aus 6 Fotos rekonstruiert. Ursprung: Tischebene unter der Drehachse.
import * as THREE from 'three';
import { V2, V3, boxUV, crease, extrude, lathe, ribbon, mergeGeometries } from './geo.js';
import { LITE } from './detail.js';
import { carveDeer } from './deer.js';
import { woodTexture, speckTexture, rng } from './textures.js';
const TAU = Math.PI * 2, D2R = Math.PI / 180;

export function makeMaterials() {
  const maple = o => { const t = woodTexture({ color: [.80, .565, .36], dark: [.48, .27, .13], ...o }); const m = new THREE.MeshPhysicalMaterial({ map: t.map, bumpMap: t.bump, bumpScale: .02, roughness: .55, specularIntensity: .55 }); m.userData.size = t.size; return m; };
  const M = {
    arch: maple({ color: [.55, .39, .285], dark: [.32, .18, .10], seed: 11, ring: .62, ringAmt: .38, size: 14, warp: .55, fleck: .3 }),
    base: maple({ seed: 23, ring: 1.5, ringAmt: .35, size: 16, color: [.79, .55, .375] }),
    disc: maple({ seed: 37, ring: 1.9, ringAmt: .28, size: 14, fleck: .5, color: [.84, .60, .425] }),
    cup: maple({ seed: 41, ring: .75, ringAmt: .42, size: 12, warp: .8, fleck: .5, color: [.66, .46, .335], dark: [.38, .21, .115] }),
    turned: maple({ seed: 53, ring: .8, ringAmt: .18, size: 10, color: [.60, .41, .29] }),
    chip: maple({ seed: 61, ring: .5, ringAmt: .14, size: 6, fleck: .30, pore: .05, color: [.61, .395, .225], dark: [.42, .25, .14] }),
    blades: [0, 1, 2].map(i => maple({ seed: 71 + i * 9, ring: 1.7, ringAmt: .33, size: 15, warp: 1.1, fleck: .25, color: [.82, .61, .455] })),
    deer: maple({ seed: 91, ring: .45, ringAmt: .25, size: 5, fleck: .5, color: [.50, .235, .112], dark: [.25, .10, .042] }),
  };
  M.cup.bumpScale = .006; M.turned.bumpScale = .008; M.disc.roughness = .40; M.disc.specularIntensity = .8; M.chip.roughness = .40; M.chip.side = THREE.DoubleSide; M.chip.specularIntensity = .8; M.chip.bumpScale = .002; M.chip.emissive = new THREE.Color(.036, .0185, .0080); // Durchscheinen der dünnen Späne
  const br = speckTexture({ base: [.265, .145, .044], amt: .16, seed: 5 }); M.shield = new THREE.MeshPhysicalMaterial({ map: br.map, roughness: .36, metalness: .55 }); M.shield.userData.size = br.size;
  const bs = speckTexture({ base: [.62, .46, .25], amt: .42, seed: 9, fx: 30, fy: 30 }); M.brass = new THREE.MeshStandardMaterial({ map: bs.map, bumpMap: bs.map, bumpScale: .012, roughness: .46, metalness: .8, side: THREE.DoubleSide }); M.brass.userData.size = bs.size; M.brassIn = new THREE.MeshStandardMaterial({ color: new THREE.Color(.16, .125, .075), roughness: .5, metalness: .6, side: THREE.DoubleSide });
  const waxTex = (f) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), I = x.createImageData(512, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const v = f((255 - j) / 255, i / 512 * TAU), k = 4 * (j * 512 + i); for (let q = 0; q < 3; q++) I.data[k + q] = 255 * Math.pow(Math.min(1, v[q]), 1 / 2.2); I.data[k + 3] = 255; } x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; };
  M.alu = new THREE.MeshStandardMaterial({ color: new THREE.Color(.62, .60, .575), roughness: .42, metalness: .72, side: THREE.DoubleSide });
  M.drip = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(.62, .42, .29), roughness: .25 });
  M.steel = new THREE.MeshStandardMaterial({ color: new THREE.Color(.62, .61, .60), roughness: .22, metalness: 1 });
  M.wax = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(.80, .73, .59), roughness: .2, specularIntensity: 1, sheen: 0 });
  M.waxDark = new THREE.MeshPhysicalMaterial({ map: waxTex((r, a) => { const e = .38 + .07 * Math.sin(a - .8), k = .40 + .60 * THREE.MathUtils.smoothstep(r, e - .22, e + .20), g = k * (1 + .06 * Math.sin(2 * a + 5 * r)); return [.68 * g, .625 * g, .58 * g]; }), roughness: .16, specularIntensity: 1 });
  M.waxLight = new THREE.MeshPhysicalMaterial({ map: waxTex((r, a) => { const x = r * Math.cos(a), z = r * Math.sin(a), q = .5 + .5 * Math.sin(5 * x + 2 * Math.sin(3 * z)) * Math.sin(4 * z + x), e = Math.exp(-((x + .1) ** 2 + (z - .1) ** 2) * 22), w = Math.pow(.5 + .5 * Math.sin(9 * Math.hypot(x + .25, z - .05) + 1.5 * a + 1.2 * Math.sin(4 * x)), 3) * (1 - r), g = .80 + .16 * q + .10 * w - .10 * e; return [.68 * g, (.625 - .04 * e) * g, (.48 + .07 * q - .13 * e) * g]; }), roughness: .13, specularIntensity: 1 });
  M.black = new THREE.MeshStandardMaterial({ color: new THREE.Color(.012, .011, .010), roughness: .8 });
  M.speck = new THREE.MeshStandardMaterial({ color: new THREE.Color(.13, .06, .03), roughness: .7 });
  M.white = new THREE.MeshStandardMaterial({ color: new THREE.Color(.85, .80, .72), roughness: .6 });
  return M;
}

const add = (g, geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (name) m.name = name; g.add(m); return m; };
const wood = (geo, mat, grain, off) => boxUV(crease(geo), mat.userData.size, grain, off);

/* ---------- Bogen in Tannenform ---------- */
const T = .68;
function archShape() {
  const s = new THREE.Shape();
  // rechte Hälfte (x>0) von oben nach unten: [x,y] ; 'c' = weicher Bogen durch Punkte
  const seg = [
    ['l', [[0, 20.1], [.36, 20.1]]], ['s', [[.36, 20.1], [.52, 19.55], [.96, 18.9], [1.52, 17.98], [2.02, 17.4], [2.50, 16.88]]], ['r', [2.58, 16.76], [2.46, 16.62]],
    ['s', [[2.46, 16.62], [2.22, 16.42], [1.80, 16.19]]], ['s', [[1.80, 16.19], [2.09, 15.76], [2.47, 15.26], [2.98, 14.76], [3.64, 14.2], [4.13, 13.84]]], ['r', [4.24, 13.72], [4.12, 13.58]],
    ['l', [[4.12, 13.58], [3.47, 12.87]]], ['s', [[3.47, 12.87], [3.78, 12.12], [4.31, 11.32], [4.91, 10.58], [5.55, 9.86], [6.39, 9.2], [7.14, 8.76]]], ['r', [7.27, 8.64], [7.16, 8.48]],
    ['s', [[7.16, 8.48], [6.82, 8.08], [6.34, 7.73], [5.94, 7.47]]], ['s', [[5.94, 7.47], [6.08, 6.82], [6.54, 6.17], [7.14, 5.45], [7.8, 4.77], [8.74, 3.92], [9.73, 3.27], [10.18, 3.0]]], ['r', [10.28, 2.92], [10.2, 2.78]],
    ['s', [[10.2, 2.78], [9.8, 2.22], [9.2, 1.62], [8.6, 1.22], [8.0, .92], [7.55, .82]]], ['l', [[7.55, .82], [7.0, .82], [7.0, 1.885], [5.44, 1.885]]],
    ['s', [[5.44, 1.885], [5.14, 3.8], [4.83, 5.35], [4.55, 6.72], [4.23, 8.04], [3.93, 9.2], [3.55, 10.45], [3.18, 11.35], [2.94, 11.95], [2.55, 12.7], [2.32, 13.12], [1.93, 13.66], [1.58, 14.14], [1.18, 14.6], [.7, 15.02], [.32, 15.25], [0, 15.32]]]
  ];
  const P = [];
  for (const [k, a, b] of seg) {
    if (k === 'l') for (const p of a) P.push(V2(...p));
    if (k === 's') for (const p of new THREE.SplineCurve(a.map(p => V2(...p))).getPoints(a.length * 7)) P.push(p);
    if (k === 'r') { const l = P[P.length - 1].clone(); for (const p of new THREE.QuadraticBezierCurve(l, V2(...a), V2(...b)).getPoints(5)) P.push(p); }
  }
  const Q = [P[0]]; for (const p of P) if (p.distanceTo(Q[Q.length - 1]) > .012) Q.push(p);
  const L = Q.slice(1, -1).reverse().map(p => V2(-p.x, p.y));
  return new THREE.Shape([...Q, ...L]);
}
function shieldShape() {
  const h = [[0, 20.2], [.24, 20.17], [.36, 20.05], [.52, 19.7], [1.05, 18.2], [1.60, 16.72], [1.64, 16.52], [1.55, 16.38], [1.28, 16.16], [.74, 15.93], [.35, 15.86], [0, 15.84]];
  const c = new THREE.CatmullRomCurve3(h.map(p => V3(p[0], p[1], 0)), false, 'centripetal').getPoints(70).map(p => V2(p.x, p.y));
  return new THREE.Shape([...c, ...c.slice(1, -1).reverse().map(p => V2(-p.x, p.y))]);
}
function buildFrame(M) {
  const g = new THREE.Group(); g.name = 'Gestell';
  add(g, wood(extrude(archShape(), T, .025, 2), M.arch, 1, [3, 1]), M.arch, 'Bogen');
  for (const s of [1, -1]) {
    let d = extrude(shieldShape(), .34, .035, 2); d.translate(0, 0, s * (T / 2 + .17)); add(g, boxUV(crease(d), M.arch.userData.size, 1, [5, 2]), M.arch, 'Dach-Kern');
    // dunkel gebeizte Deckfläche, leicht gewölbt
    const f = extrude(shieldShape(), .03, .012, 1); f.translate(0, 0, s * (T / 2 + .34 + .012)); add(g, boxUV(crease(f), 6, 1), M.shield, 'Dach');
    const c = new THREE.CylinderGeometry(.575, .575, .3, 72); c.rotateX(Math.PI / 2); c.translate(0, 15.4, s * (T / 2 + .15)); add(g, boxUV(crease(c), 6, 1), M.arch, 'Knopf-Kern');
    const c2 = new THREE.CylinderGeometry(.56, .575, .03, 72); c2.rotateX(s * Math.PI / 2); c2.translate(0, 15.4, s * (T / 2 + .312)); add(g, boxUV(crease(c2), 6, 1), M.shield, 'Knopf');
  }
  // Sockelblock mit gefasten Ecken + X-Leisten
  const a = 6.98, b = 2.22, c = .42, bs = extrude([V2(-a + c, -b), V2(a - c, -b), V2(a, -b + c), V2(a, b - c), V2(a - c, b), V2(-a + c, b), V2(-a, b - c), V2(-a, -b + c)], 1.03, .025, 1); bs.rotateX(-Math.PI / 2); bs.translate(0, .85 + .515, 0);
  add(g, wood(bs, M.base, 0), M.base, 'Sockel');
  for (const s of [1, -1]) { const bx = extrude([V2(-8.85, -1.08), V2(8.85, -1.08), V2(8.85, 1.08), V2(-8.85, 1.08)], s > 0 ? .85 : .846, .02, 1); bx.rotateX(-Math.PI / 2); bx.translate(0, .425, 0); const w = wood(bx, M.base, 0, [s * 4, s * 3]); w.rotateY(s * Math.atan2(4.79, 6.18)); add(g, w, M.base, 'Leiste'); }
  add(g, lathe([[0, 1.88], [.9, 1.88], [.9, 2.12], [0, 2.12]], 48), M.turned);
  return g;
}

/* ---------- Kerzenhalter + Teelichter ---------- */
const CUPS = [
  { x: -6.29, z: 4.69, rim: 3.02, wax: 2.86, off: [.13, .05], tilt: [.0, .0], wick: [[0, 0], [.02, .05], [-.12, .11], [-.34, .12], [-.42, .06]], wickAt: [-.42, .18], rot: 0 },
  { x: 6.28, z: 4.85, rim: 3.05, wax: 2.18, off: [-.04, .08], tilt: [0, 0], wick: [[0, 0], [.02, .22], [.10, .42], [.24, .50], [.36, .47]], wickAt: [0.02, .0], rot: .1, dark: true },
  { x: -6.07, z: -4.83, rim: 3.05, wax: 1.75, off: [.1, .1], crumple: .10, wickAt: [-.1, .1], wick: [[0, 0], [.02, .05], [.05, .08]], rot: 0 },
  { x: 6.06, z: -4.78, rim: 3.0, wax: 2.2, off: [.0, .1], crumple: .02, wick: [[0, 0], [-.02, .22], [-.10, .44], [-.24, .5]], wickAt: [0, 0], rot: 0 },
];
function buildCup(M, c, i) {
  const g = new THREE.Group(); g.position.set(c.x, 0, c.z);
  const R = 2.55, y0 = .85, y1 = 2.61, r = .07;
  const prof = [[0, y0], [R - r, y0], [R - .02, y0 + .02], [R, y0 + r], [R, y1 - r], [R - .02, y1 - .02], [R - r, y1], [2.40, y1], [2.385, y1 - .02], [2.38, y1 - .3]];
  let geo = lathe(prof, 128); geo = crease(geo, 40); const p = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getY(k) + i * 3) / 12, uv.getX(k) * TAU * R / 12 + (Math.hypot(p.getX(k), p.getZ(k)) < 2.5 ? Math.hypot(p.getX(k), p.getZ(k)) / 12 : 0)); add(g, geo, M.cup, 'Kerzenhalter');
  let ins = lathe([[2.385, y1 - .03], [2.36, y1 + .008], [2.31, y1 + .012], [2.20, y1 - .03], [2.13, y1 - .12], [2.09, y1 - .25]], 128); for (let k = 0; k < ins.attributes.uv.count; k++) ins.attributes.uv.setXY(k, ins.attributes.uv.getX(k) * 4, ins.attributes.uv.getY(k)); add(g, ins, M.brass, 'Messing'); add(g, lathe([[2.09, y1 - .25], [2.075, y1 - .4], [2.06, 1.28], [2.0, 1.2], [0, 1.2]], 96), M.brassIn, 'Messing innen');
  // Wachstropfen am Holzbecher
  const drips = [[[1.75, 2.35, .10, .30], [2.35, 1.35, .07, .10], [.9, 1.15, .10, .09]], [[2.62, 1.75, .16, .62], [.55, 1.05, .20, .14]], [], []][i].map(([a, y, w, h]) => { const e = new THREE.SphereGeometry(1, 16, 12); e.scale(.045, h, w); e.translate(R - .005, y, 0); e.rotateY(-a); return e; }); if (drips.length) add(g, mergeGeometries(drips), M.drip, 'Wachstropfen');
  // Teelicht
  const t = new THREE.Group(); t.position.set(c.off[0], c.rim, c.off[1]); g.add(t); if (c.tilt) t.rotation.set(c.tilt[0], 0, c.tilt[1]);
  const rr = 1.92, H = 1.62, rand = rng(5 + i), ph = [rand() * 6, rand() * 6, rand() * 6];
  const rad = (a, y) => { const k = (c.crumple || .006) * Math.pow(Math.max(0, 1 + y / 1.1), 1.4); return k * (Math.sin(3 * a + ph[0]) * .8 + .5 * Math.sin(5 * a + ph[1]) + .25 * Math.sin(9 * a + ph[2])); };
  const al = lathe([[0, -H], [1.75, -H], [1.84, -H + .05], [1.87, -H + .13], [1.895, -.9], [1.905, -.5], [rr - .005, -.06], [rr + .012, -.02], [rr + .012, 0], [rr - .012, .004], [rr - .02, -.03], [1.885, -.5], [1.875, -.9], [1.85, -1.5]], 160);
  const q = al.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), a = Math.atan2(z, x), rl = Math.hypot(x, z); if (rl < 1.5) continue; const f = 1 + rad(a, y) / rl; q.setXYZ(k, x * f, y + (c.crumple || 0) * 1.0 * Math.max(0, 1 + y / .6) * (Math.sin(3 * a + ph[1]) + .5 * Math.sin(5 * a)), z * f); } al.computeVertexNormals(); add(t, al, M.alu, 'Alu');
  // Wachs mit Mulde + Kapillarrand
  const wy = c.wax - c.rim, n = LITE ? 40 : 110, wp = [], dish = c.dark ? .10 : .05; for (let k = 0; k <= n; k++) { const s = k / n, r_ = s * 1.872; wp.push([r_, wy - dish * Math.exp(-r_ * r_ * 1.6) + .07 * Math.pow(s, 24) + .006 * Math.sin(r_ * 5)]); }
  const wg = lathe(wp, 220), wq = wg.attributes.position; for (let k = 0; k < wq.count; k++) { const x = wq.getX(k), z = wq.getZ(k), rl = Math.hypot(x, z), a = Math.atan2(z, x); const f = rl > 1.5 ? 1 + rad(a, wy) / rl : 1; const fade = 1 - THREE.MathUtils.smoothstep(rl, 1.45, 1.86), rg = (t) => Math.pow(1 - Math.abs(Math.sin(t)), 3); // erstarrte Wülste
    const ro = Math.hypot(x + .15, (z - .1) * 1.15), win = THREE.MathUtils.smoothstep(ro, .22, .5) * (1 - THREE.MathUtils.smoothstep(ro, 1.0, 1.5)); const bumpy = i === 0 ? fade * (.022 * Math.sin(x * 2.1 + z * 1.3) * Math.sin(z * 2.6 - x) + .034 * win * rg(4.6 * ro + .55 * a + .35 * Math.sin(3 * x + z)) * (.25 + .75 * Math.sin(a * .5 + .3) ** 4) + .012 * Math.sin(x * 9 + 2 * Math.sin(z * 6)) * Math.sin(z * 8) + .006 * Math.sin(x * 21 + z * 5) * Math.sin(z * 19) * (z < 0 ? 1.6 : .5)) : fade * (.010 * Math.sin(x * 3 + i) * Math.sin(z * 2.4) + .004 * Math.sin(x * 9) * Math.sin(z * 8 + x)); wq.setXYZ(k, x * f, wq.getY(k) + bumpy, z * f); }
  wg.computeVertexNormals(); wg.setIndex([...wg.index.array].reverse()); wg.computeVertexNormals(); { const nn = wg.attributes.normal; if (nn.getY(200) < 0) { wg.setIndex([...wg.index.array].reverse()); wg.computeVertexNormals(); } } const wm = (c.dark ? M.waxDark : i === 0 ? M.waxLight : M.wax); add(t, wg, wm, 'Wachs');
  const cv = new THREE.CatmullRomCurve3(c.wick.map(p => V3(p[0], p[1] - .02, 0))); const w = new THREE.TubeGeometry(cv, 24, .05, 8); { const P = w.attributes.position; for (let k = 0; k < P.count; k++) P.setXYZ(k, P.getX(k) + (rand() - .5) * .018, P.getY(k) + (rand() - .5) * .018, P.getZ(k) + (rand() - .5) * .018); w.computeVertexNormals(); } w.translate(c.wickAt[0], wy - dish + .02, c.wickAt[1]); add(t, w, M.black, 'Docht'); { const e = c.wick[c.wick.length - 1]; g.userData.wick = V3(c.off[0] + c.wickAt[0] + e[0], c.rim + wy - dish + e[1] - .06, c.off[1] + c.wickAt[1]); }
  return g;
}

/* ---------- Spanbaum ---------- */
export const TREE_ROT = 5.5 * D2R;
function buildTree(M) {
  const g = new THREE.Group(); g.name = 'Spanbaum';
  let tr = lathe([[0, 2.49], [.73, 2.49], [.735, 2.55], [.735, 3.78], [.70, 3.84], [.5, 3.95], [.41, 5], [.41, 8], [.41, 11.2], [.415, 12.3], [.33, 13.1], [.215, 13.92], [.19, 13.97], [0, 13.97]], 64); tr = crease(tr, 40); add(g, boxUV(tr, 10, 1), M.turned, 'Stamm');
  const R = [[12.33, .70, .13], [12.05, .86, .19], [11.55, 1.10, .28], [10.92, 1.33, .34], [10.22, 1.51, .365], [9.52, 1.66, .375], [8.80, 1.79, .385], [8.05, 1.97, .405], [7.25, 2.13, .42], [6.45, 2.17, .425], [5.70, 2.08, .40], [5.10, 1.92, .35], [4.65, 1.70, .28], [4.34, 1.47, .22], [4.12, 1.26, .17]];
  const rand = rng(77), geos = [];
  for (let k = 0; k < 6; k++) { const row = (rand() - .5) * .3; for (let i = 0; i < R.length; i++) {
    let [y, Ro, rho] = R[i]; const j = () => rand() - .5; y += j() * .11 + row * Math.min(1, i / 3) * (i > 10 ? .4 : 1); Ro += j() * .16; rho *= 1 + j() * .15;
    const w = [.26, .32, .40, .49, .56, .61, .65, .68, .70, .71, .72, .71, .69, .65, .58][i], P = [];
    const cx = Ro - rho, up = Math.min(y + 2.1, 12.42), rt = up > 12 ? .345 : .40, yb = y - rho;
    // vom Stamm herab, breit gefächert nach außen unten, dann Locke mit kleinem Häkchen (Klothoide)
    const b = new THREE.CubicBezierCurve(V2(rt, up), V2(rt + .10, up - (up - yb) * .50), V2(rt + (cx - rt) * .34, yb), V2(cx, yb)); P.push(...b.getPoints(LITE ? 9 : 24));
    const small = i < 3, A = (small ? .95 : 1.15 + j() * .2) * Math.PI, B = A + (small ? .8 : 1.0 + j() * .25) * Math.PI, C = B + .55 * Math.PI, end = C + (small ? 1.2 : -.05 + rand() * .55) * Math.PI, rm = .74 + j() * .10, re = small ? .22 : .13 + rand() * .06, ss = THREE.MathUtils.smoothstep; let th = 0, px = cx, py = yb;
    while (th < end) { const r = rho * (1 + (rm - 1) * ss(th, A, B) + (re - rm) * ss(th, B, C)), st = LITE ? .24 : .09, h = r * st; th += st; px += Math.cos(th) * h; py += Math.sin(th) * h; P.push(V2(px, py)); }
    const e = ribbon(P, t => w * Math.min(1, .72 + t * .9) * (t > .70 ? 1 - .62 * THREE.MathUtils.smoothstep(t, .70, .92) : 1), .026, -.03, 6);
    const uv = e.attributes.uv; const o1 = rand() * 5, o2 = rand() * 5; for (let q = 0; q < uv.count; q++) uv.setXY(q, (uv.getX(q) + o1) / 6, (uv.getY(q) + o2) / 6);
    const pp = e.attributes.position, tw = j() * .22; for (let q = 0; q < pp.count; q++) pp.setZ(q, pp.getZ(q) + tw * (pp.getX(q) - .4));
    e.computeVertexNormals(); const m = new THREE.Matrix4().makeRotationY(-(60 * k) * D2R + j() * .10); e.applyMatrix4(m); geos.push(e);
  } }
  add(g, mergeGeometries(geos), M.chip, 'Locken'); g.rotation.y = TREE_ROT; return g;
}

/* ---------- Rehe (Volumen siehe deer.js) ---------- */
function buildDeer(M, grazing, seed) {
  const g = new THREE.Group(), r = rng(seed), { geo, D } = carveDeer(grazing, seed);
  add(g, boxUV(geo, 5, 1, [seed % 7, seed % 5]), M.deer, 'Reh');
  // Hufe: schwarzer Lack, unregelmäßig getaucht
  const H = [], hoof = (x, z) => { const h = new THREE.CylinderGeometry(.5, .54, 1, 28, 3); const p = h.attributes.position, ph = r() * 6; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + .07 * Math.sin(3 * a + ph) + .05 * Math.sin(7 * a); p.setXYZ(i, p.getX(i) * q * .37, (p.getY(i) + .5) * (.075 + .025 * Math.sin(2 * a + ph)), p.getZ(i) * q * .33); } h.translate(x, 0, z); h.computeVertexNormals(); H.push(h); };
  const fx = grazing ? 2.27 : 2.37, hx = grazing ? -.18 : 0; hoof(fx, .235); hoof(fx + D.fx, -.235); hoof(hx, .235); hoof(hx + D.hx, -.235); add(g, mergeGeometries(H), M.black, 'Hufe');
  const ray = new THREE.Raycaster(), mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: 2 })); const dot = (x, y, d, side, flat = .3) => { ray.set(V3(x, y, side * 3), V3(0, 0, -side)); const h = ray.intersectObject(mesh)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.z * side < 0) n.negate(); const s = new THREE.SphereGeometry(d, 16, 10); s.scale(1 + (r() - .5) * .25, 1 + (r() - .5) * .25, flat); s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n)); s.translate(h.point.x, h.point.y, h.point.z); return s; };
  const E = [1, -1].map(k => dot(...D.eye, .058, k, .4)).filter(Boolean); if (D.nose) { const s = new THREE.SphereGeometry(.125, 14, 10); s.scale(.62, .95, 1.15); s.rotateZ(.5); s.translate(...D.nose, 0); E.push(s); } add(g, mergeGeometries(E), M.black, 'Augen');
  const sp = grazing ? [[1.66, 3.13, .055], [1.03, 3.33, .058], [.33, 3.22, .045], [1.36, 2.96, .055], [.80, 2.86, .072], [1.70, 2.66, .064]] : [[1.35, 3.17, .055], [.72, 3.33, .055], [.16, 3.24, .05], [.52, 3.0, .06], [.22, 2.86, .055], [1.05, 2.86, .06]];
  add(g, mergeGeometries([1, -1].flatMap(k => sp.map(([x, y, d]) => dot(x + (k < 0 ? r() * .1 : 0), y, d, k))).filter(Boolean)), M.white, 'Tupfen'); return g;
}
export const DEER = [ // hinten -> vorn (Weltkoordinaten x,z), aus den Fotos
  { r: [1.55, 2.33], f: [-.72, 2.80], graze: true }, { r: [.62, -2.88], f: [2.47, -1.33] }, { r: [-3.15, .65], f: [-2.65, -1.75] }];
function buildCarousel(M) {
  const g = new THREE.Group(); g.name = 'Karussell';
  const y = 2.49, R = 5; let d = lathe([[0, 2.12], [4.72, 2.12], [4.86, 2.15], [4.95, 2.22], [5, 2.32], [4.985, 2.41], [4.93, 2.465], [4.85, y], [3, y], [0, y]], 160); add(g, boxUV(crease(d, 50), M.disc.userData.size, 0, [1, 5]), M.disc, 'Teller');
  g.add(buildTree(M));
  // kleine dunkle Flecken auf dem Teller wie am Original
  add(g, mergeGeometries([[2.37, .65, .05], [1.43, -1.13, .035], [-2.7, 2.6, .02], [3.2, 2.1, .018], [.9, 3.9, .016], [-3.6, .7, .02]].map(([x, z, r]) => { const e = new THREE.SphereGeometry(r, 12, 6); e.scale(1.25, .12, .9); e.translate(x, y, z); return e; })), M.speck, 'Flecken');
  DEER.forEach((c, i) => { const m = buildDeer(M, !!c.graze, 100 + i * 17), a = Math.atan2(-(c.f[1] - c.r[1]), c.f[0] - c.r[0]); m.rotation.y = a; m.position.set(c.r[0], y, c.r[1]); g.add(m); });
  return g;
}

/* ---------- Flügelrad ---------- */
export const BLADE_PHASES = [-50.1, -85.3, -127.9, 190.3, 151.7, 116.9, 69.6, 29.7, -8.2];
const PITCH = [31.2, 25.2, 28.9, 26.8, 25.0, 37.9, 30.7, 30.0, 31.2];
function buildRotor(M) {
  const g = new THREE.Group(); g.name = 'Fluegelrad'; const rand = rng(9);
  add(g, boxUV(crease(lathe([[0, 20.95], [.26, 20.95], [.30, 20.99], [.315, 21.05], [.435, 24.1], [.435, 24.2], [0, 24.2]], 64), 45), 10, 1), M.turned, 'Kegel');
  add(g, boxUV(crease(lathe([[0, 24.02], [.95, 24.02], [1.06, 24.08], [1.1, 24.22], [1.1, 24.98], [1.07, 25.02], [1.03, 25.03], [1.03, 25.06], [1.08, 25.08], [1.1, 25.14], [1.06, 25.23], [.9, 25.3], [.5, 25.34], [0, 25.35]], 96), 30), 10, 0), M.turned, 'Nabe');
  BLADE_PHASES.forEach((ph, i) => {
    const W = 1.99, rs = 6.32, rt = 11.06, c = .44, w0 = .42, j = () => (rand() - .5) * .08;
    const s = [V2(.75, -w0), V2(rs + j(), -W), V2(rt - c + j(), -W), V2(rt, -W + c + j()), V2(rt, W - c + j()), V2(rt - c + j(), W), V2(rs + j(), W), V2(.75, w0)];
    let b = extrude(s, .12, .018, 1); const m = M.blades[i % 3]; b = boxUV(crease(b), m.userData.size, 0, [i * 3.1, i * 2.3 + 2]);
    // lokal: x radial, y quer, z Normale -> liegend, um Radius gekippt
    b.rotateX(-Math.PI / 2 + PITCH[i] * D2R); b.rotateY(ph * D2R); b.rotateZ(.018); b.translate(0, 24.69, 0); add(g, b, m, 'Fluegel');
  });
  return g;
}

export function buildPyramid(M = makeMaterials()) {
  const root = new THREE.Group(); root.name = 'Adventspyramide'; root.add(buildFrame(M)); const cups = CUPS.map((c, i) => buildCup(M, c, i)); root.add(...cups);
  const rotor = new THREE.Group(); rotor.name = 'Drehteil'; const car = buildCarousel(M), fl = buildRotor(M); rotor.add(car, fl);
  const rod = new THREE.CylinderGeometry(.118, .118, 7.2, 32); rod.translate(0, 17.5, 0); add(rotor, rod, M.steel, 'Welle'); root.add(rotor);
  root.userData = { rotor, carousel: car, blades: fl, materials: M, cups }; fl.rotation.y = -2.5 * D2R; return root;
}
