import * as THREE from 'three';
import { buildPyramid } from './model.js';
import { V2, V3, extrude, boxUV, crease } from './geo.js';
import { LITE } from './detail.js';
import { woodTexture, speckTexture } from './textures.js';
const C = (r, g, b) => new THREE.Color(r, g, b);
export const TABLE = { x0: -80, x1: 40, z0: -80, z1: 30 };

export async function buildScene() {
  const scene = new THREE.Scene(); const pyramid = buildPyramid(); scene.add(pyramid);
  // Tisch
  const L = new THREE.TextureLoader(); const tt = await L.loadAsync(LITE ? './tex/table_s.jpg' : './tex/table.jpg'); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 16; tt.wrapS = tt.wrapT = THREE.MirroredRepeatWrapping;
  const mt = new THREE.MeshPhysicalMaterial({ map: tt, roughness: .5, specularIntensity: .45, ...(new URLSearchParams(location.search).get('white') ? { map: null, color: C(.2, .2, .2), specularIntensity: 0 } : {}) });
  try { const b = await L.loadAsync(LITE ? './tex/table_bump_s.jpg' : './tex/table_bump.jpg'); b.wrapS = b.wrapT = THREE.MirroredRepeatWrapping; mt.bumpMap = b; mt.bumpScale = .15; } catch { }
  const s = new THREE.Shape([V2(-160, -45), V2(23.3, -45), V2(23.5, 69), V2(-22, 73), V2(-160, 85)]); // y = -z
  const tg = extrude(s, 3.5, .35, 3); tg.rotateX(-Math.PI / 2); tg.translate(0, -1.75, 0); const p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - TABLE.x0) / (TABLE.x1 - TABLE.x0), 1 - (p.getZ(i) - TABLE.z0) / (TABLE.z1 - TABLE.z0));
  const table = new THREE.Mesh(tg, mt); table.name = 'Tisch'; table.castShadow = table.receiveShadow = true; scene.add(table);
  const room = new THREE.Group(); room.name = 'Raum'; scene.add(room);
  // Wand + Boden
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(700, 330), new THREE.MeshStandardMaterial({ color: C(.80, .755, .725), roughness: .95 })); wall.position.set(0, 90, -141); wall.receiveShadow = true; room.add(wall);
  const wl = wall.clone(); wl.rotation.y = Math.PI / 2; wl.position.set(-260, 90, 60); room.add(wl); const wr = wall.clone(); wr.rotation.y = -Math.PI / 2; wr.position.set(230, 90, 60); room.add(wr); const wb = wall.clone(); wb.rotation.y = Math.PI; wb.position.set(0, 90, 300); room.add(wb);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ color: C(.7, .68, .64) })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 175, 60); room.add(ceil);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ color: C(.16, .085, .04), roughness: .6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -75, 60); room.add(floor);
  // Bilderrahmen
  const fr = new THREE.Mesh(new THREE.BoxGeometry(150, 60, 3), new THREE.MeshStandardMaterial({ color: C(.40, .27, .11), roughness: .7 })); fr.position.set(-3, 78.4, -139); fr.rotation.z = -.006; room.add(fr);
  // Sofa: Mahagonirahmen als Röhre, Polster mit Streifen
  const zS = -88, spl = a => new THREE.CatmullRomCurve3(a.map(q => V3(q[0], q[1], zS)), false, 'centripetal');
  const out = [[-92, -4], [-78, -.6], [-69, 1.2], [-61.5, 4.2], [-53.7, 9.2], [-46.6, 12.7], [-37.1, 14.4], [-19.7, 15.1], [-3.4, 15.2], [9.1, 14.6], [18.3, 13.2], [25.1, 11.0], [31.6, 6.6], [35.5, 0], [37, -9], [37.5, -30]];
  const inn = [[-92, -12], [-78, -7], [-70, -4], [-61.9, -1.0], [-52.5, 5.9], [-44.6, 9.4], [-33.6, 11.0], [-19.6, 11.2], [-3, 10.9], [9.8, 10.1], [19.2, 8.4], [25.6, 6.1], [30, 1.8], [32.6, -3.5], [33.5, -12], [33.8, -30]];
  { const a = spl(out).getSpacedPoints(120), b = spl(inn).getSpacedPoints(120), pos = [], idx = [], uv = [], m = 14; for (let i = 0; i <= 120; i++) for (let j = 0; j <= m; j++) { const t = j / m, bul = Math.pow(Math.sin(Math.PI * t), .6) * 3.2; pos.push(a[i].x * (1 - t) + b[i].x * t, a[i].y * (1 - t) + b[i].y * t, zS + bul); uv.push(i / 9, t * .35); } for (let i = 0; i < 120; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; idx.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const w = woodTexture({ color: [.075, .014, .004], dark: [.010, .002, .001], seed: 5, ring: 1.2, ringAmt: .9, size: 8, res: 512 }); room.add(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: w.map, roughness: .6, specularIntensity: .05, clearcoat: .36, clearcoatRoughness: .10, side: 2 }))).name = 'Rahmen'; }
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 1024; i++) { const u = i / 1024 * 26, f = u - Math.floor(u); const k = THREE.MathUtils.smoothstep(Math.abs(f - .5), .08, .42); const a = [208, 158, 97], b = [178, 127, 72]; x.fillStyle = `rgb(${a.map((v, n) => v * (1 - k) + b[n] * k)})`; x.fillRect(i, 0, 1, 256); } const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.06, 'rgba(0,0,0,0)'); g.addColorStop(.35, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g2 = new THREE.ShapeGeometry(new THREE.Shape([...spl(inn.slice(3)).getSpacedPoints(80).map(p => V2(p.x, p.y)), V2(-62, -30)])), Q = g2.attributes.position, U = g2.attributes.uv; for (let i = 0; i < Q.count; i++) U.setXY(i, (Q.getX(i) + 74) / 108, (Q.getY(i) + 28.5) / 40); const f = new THREE.Mesh(g2, new THREE.MeshPhysicalMaterial({ map: t, roughness: .6, sheen: .3, sheenRoughness: .4, sheenColor: C(.9, .6, .3) })); f.position.set(0, 0, zS + .3); f.name = 'Polster'; room.add(f);
    const back = new THREE.Mesh(new THREE.BoxGeometry(92, 32, 3), new THREE.MeshStandardMaterial({ color: C(.05, .02, .01) })); back.position.set(-14, -20, zS - 4); room.add(back); }
  // Stuhl links
  { const w = woodTexture({ color: [.25, .105, .034], dark: [.09, .034, .012], seed: 15, size: 14, res: 512, ringAmt: .6 }); const m = new THREE.MeshPhysicalMaterial({ map: w.map, roughness: .45 }); const z = -120;
    const top = extrude(new THREE.Shape([V2(-125, 9.5), V2(-108, 9.2), V2(-101, 10.6), V2(-94, 9.2), V2(-85.6, 9.8), V2(-85.6, 13.6), V2(-89, 14.6), V2(-95, 14.4), V2(-101, 16.2), V2(-108, 14.6), V2(-125, 14.6)]), 2.5, .4, 2); top.translate(0, 0, z); room.add(new THREE.Mesh(boxUV(crease(top), 14, 0), m));
    const po = extrude([V2(-87, -40), V2(-82.8, -40), V2(-81.3, 14.4), V2(-82.5, 15.4), V2(-85, 15.2), V2(-85.6, 13.6)], 3, .5, 2); po.translate(0, 0, z); room.add(new THREE.Mesh(boxUV(crease(po), 14, 1), m)); const mid = extrude([V2(-125, -9), V2(-86.5, -9), V2(-86.5, -4.4), V2(-95, -4.8), V2(-101, -3.2), V2(-108, -4.4), V2(-125, -4.2)], 2.2, .4, 2); mid.translate(0, 0, z); room.add(new THREE.Mesh(boxUV(crease(mid), 14, 0), m)); }
  // Licht: Hängelampe, Deckenlicht, kühles Fensterlicht
  const lights = new THREE.Group(); scene.add(lights);
  const area = (name, col, I, w, h, pos, tgt, circ) => { const l = new THREE.RectAreaLight(col, I, w, h); l.isCircular = !!circ; l.visibleToCameraRays = false; l.position.set(...pos); l.lookAt(...tgt); l.name = name; lights.add(l); return l; };
  const P = new URLSearchParams(location.search); const lp = (P.get('lp') || '-20,94,16').split(',').map(Number);
  area('Lampe', C(1, .755, .48), +(P.get('lamp') || 530), 9, 9, lp, [0, 0, 0], true);
  area('Lampe 2', C(1, .755, .48), +(P.get('lamp2') || 200), 7, 7, (P.get('lp2') || '-35,88,22').split(',').map(Number), [0, 0, 0], true);
  area('Fenster', C(.66, .74, 1), +(P.get('fen') || 1.6), 120, 110, [212, 42, 120], [0, 5, 0]); area('Aufheller vorn', C(.66, .72, 1), +(P.get('fen2') || 3), 9, 7, [-1, 8, 36], [4, 2, 3]);
  area('Decke', C(1, .78, .56), +(P.get('dec') || .6), 260, 200, [0, 172, 20], [0, 0, 19]);
  area('Wandlicht', C(1, .84, .78), 4.6, 300, 30, [0, 165, -40], [0, 40, -141]);
  scene.background = C(.02, .015, .01);
  return { scene, pyramid, table, room, lights };
}
