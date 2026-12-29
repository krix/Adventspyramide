import * as THREE from 'three/webgpu';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { buildScene } from './scene.js';
import { develop } from './develop.js';
import CAM from './cameras.json';
const P = new URLSearchParams(location.search), v = P.get('view') || '1963', W = +(P.get('w') || 830), H = Math.round(W * 4 / 3), spp = +(P.get('spp') || 64);
const LOOK = { 1967: '1.46,1.34,1.17' }; // Belichtung/Weißabgleich des jeweiligen Fotos
export function photoCamera(v, C = PhysicalCamera) { const q = CAM[v], c = new C(2 * Math.atan(1106 / q.f) * 180 / Math.PI, 3 / 4, 1, 900), R = q.R; c.matrixAutoUpdate = true; const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...R[0]), new THREE.Vector3(...R[1]).negate(), new THREE.Vector3(...R[2]).negate()); c.quaternion.setFromRotationMatrix(m); c.position.set(...q.pos); c.updateMatrixWorld(); return c; }
try {
  const S = await buildScene(); if (P.get('rot')) S.pyramid.userData.blades.rotation.y = +P.get('rot') * Math.PI / 180;
  const cam = photoCamera(v); const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); const foc = new THREE.Vector3(...(P.get('focus') || '0,6,3').split(',').map(Number)); cam.focusDistance = foc.sub(cam.position).dot(fwd); cam.bokehSize = +(P.get('bokeh') || 385); if (P.get('crop')) { const [x0, y0, x1] = P.get('crop').split(',').map(Number), k = W / (x1 - x0); cam.setViewOffset(1659 * k, 2212 * k, x0 * k, y0 * k, W, H); cam.updateProjectionMatrix(); } // Ausschnitt in Fotokoordinaten (3:4)

  if (P.get('mask')) { S.table.visible = false; S.room.visible = false; S.scene.remove(S.lights); }
  const r = new THREE.WebGPURenderer({ antialias: true }); r.setPixelRatio(1); r.setSize(W, H); document.body.appendChild(r.domElement); await r.init();
  if (P.get('mask')) { const m = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, side: 2 }); S.scene.overrideMaterial = m; S.scene.background = new THREE.Color(0); r.toneMapping = THREE.NoToneMapping; await r.compileAsync(S.scene, cam); r.render(S.scene, cam); requestAnimationFrame(() => { r.render(S.scene, cam); window.DONE = true; }); }
  else {
    r.toneMapping = THREE[P.get('tm') || 'NeutralToneMapping']; r.toneMappingExposure = +(P.get('exp') || 1);
    const pt = new WebGPUPathTracer(r); pt.maxBounces = 6; pt.clampIndirect = 4; pt.filterGlossyFactor = .3; pt.maxSamples = spp; pt.frameBudget = 3e6; pt.renderDelay = 0; pt.renderToCanvas = false; pt.addEventListener('complete', async () => { try { await finish(); window.DONE = true; } catch (e) { window.ERR = e.stack; } }); pt.addEventListener('progress', e => window.PROG = e.stage + ' ' + JSON.stringify(e.samples || e.progress));
    const finish = async () => { const rt = new THREE.RenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }); pt.renderTo(rt); const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, W, H); const c = develop(px, W, H, { exposure: +(P.get('exp') || 1), raw: !!P.get('raw'), look: +(P.get('look') || 1), wb: P.get('raw') ? [1, 1, 1] : (P.get('wb') || LOOK[v] || '1,1,1').split(',').map(Number) }); r.domElement.remove(); document.body.prepend(c); };
    pt.setScene(S.scene, cam); window.pt = pt; const loop = () => { pt.renderSample(); if (!window.DONE) requestAnimationFrame(loop); }; loop();
  }
} catch (e) { window.ERR = e.stack || String(e); console.error(e); }
