// Interaktive Ansicht: Echtzeitbild beim Bewegen, "Fotomodus" rechnet das Standbild mit Pathtracing.
import * as THREE from 'three/webgpu';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildScene } from './scene.js';
import { buildCandles } from './candles.js';
import { LITE } from './detail.js';
import { develop } from './develop.js';
import CAM from './cameras.json';
const $ = s => document.querySelector(s), msg = t => { $('#msg').textContent = t; };
const FOC = new THREE.Vector3(0, 9, 0);
try {
  const S = await buildScene(), rotor = S.pyramid.userData.rotor;
  const r = new THREE.WebGPURenderer({ antialias: true }); let q = Math.min(devicePixelRatio, 1.5), fAcc = 0, fN = 0; r.setPixelRatio(q); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92;
  document.body.prepend(r.domElement); await r.init(); const gpu = !!r.backend.isWebGPUBackend; if (!gpu) { $('#photo').disabled = true; $('#photo').title = 'Der Fotomodus braucht einen Browser mit WebGPU'; }
  const cam = new PhysicalCamera(66, 1, 1, 900); cam.bokehSize = 385;
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.minDistance = 12; ctl.maxDistance = 75; ctl.maxPolarAngle = 1.52;
  const preset = v => { const q = CAM[v], d = new THREE.Vector3(...q.R[2]); cam.position.set(...q.pos); const t = Math.max(8, -d.x * q.pos[0] - d.y * (q.pos[1] - 9) - d.z * q.pos[2]); ctl.target.copy(cam.position).addScaledVector(d, t); baseF = 1106 / q.f; fit(); ctl.update(); };
  let baseF = 1106 / CAM['1963'].f;
  // Bildausschnitt so wählen, dass das 3:4-Foto immer ganz hineinpasst
  const fit = () => { const a = innerWidth / innerHeight; cam.aspect = a; cam.fov = 2 * Math.atan(baseF * Math.max(1, .75 / a)) * 180 / Math.PI; cam.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight); };
  // Echtzeitlicht (Schattenkarten) – die Flächenlichter sind nur für den Pathtracer da
  const live = new THREE.Group(); S.scene.add(live);
  const lamp = (p, I) => { const l = new THREE.SpotLight(new THREE.Color(1, .755, .48), I, 0, .5, .6, 2); l.position.set(...p); l.target.position.set(0, 0, 0); l.castShadow = true; l.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048); l.shadow.camera.near = 40; l.shadow.camera.far = 220; l.shadow.radius = 14; l.shadow.bias = -.0004; l.shadow.normalBias = .03; live.add(l, l.target); };
  lamp([-20, 94, 16], 32500); lamp([-35, 88, 22], 9500); live.add(new THREE.HemisphereLight(new THREE.Color(1, .80, .64), new THREE.Color(.66, .36, .19), .9));
  let bAcc = 0, bN = 0, tune = 0; // Rechenlast je Bild in wenigen Schritten anpassen: jede Änderung legt neue Puffer an
  let on = false, tr = null, last = 0, busy = false, run = 0, cnt = 0; const cv = $('#pt');
  // Stufe 0: PC, 1: Handy, 2: Handy sehr sparsam, 3: Gerät schafft es nicht. Stürzt der Browser beim Rechnen ab, startet der nächste Versuch eine Stufe tiefer.
  const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
  let level = Math.max(LITE ? 1 : 0, +(mem.get('foto-stufe') || 0)); if (mem.get('foto-laeuft')) { mem.set('foto-laeuft', null); level = Math.min(3, level + 1); mem.set('foto-stufe', level); }
  const L = [{ px: 1.25, bounces: 6, budget: 250000, cap: 0, max: 1500, every: [900, 3500] }, { px: 1.25, bounces: 4, budget: 24000, cap: 110000, max: 500, every: [2000, 7000] }, { px: .8, bounces: 3, budget: 10000, cap: 30000, max: 400, every: [3000, 9000] }][Math.min(2, level)], MAX = L.max;
  addEventListener('pagehide', () => mem.set('foto-laeuft', null)); document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); mem.set('foto-laeuft', null); } });
  const lost0 = r.onDeviceLost; r.onDeviceLost = i => { lost0.call(r, i); if (on) location.reload(); else msg('Die Grafik wurde beendet. Bitte die Seite neu laden.'); };
  // Kerzen: Klick auf ein Teelicht oder Schalter für alle
  const candles = buildCandles(S.pyramid.userData.cups, { shadows: !LITE }), base = [...live.children, ...S.lights.children].filter(l => l.isLight).map(l => [l, l.intensity]), room = $('#room');
  let roomNow = 1, roomTouched = false; const setRoom = v => { roomNow = v; base.forEach(([l, i]) => { l.intensity = i * v; }); S.scene.environmentIntensity = .16 * v; };
  const candleUi = () => { const n = candles.lit, b = $('#candles'); b.setAttribute('aria-pressed', String(n > 0)); b.textContent = n === 4 ? 'Kerzen löschen' : 'Kerzen anzünden'; if (!roomTouched) room.value = n ? 22 : 100; };
  $('#candles').onclick = () => { const p = on; stop(); candles.all(candles.lit < 4); candleUi(); if (p) start(); }; room.oninput = () => { roomTouched = true; stop(); };
  const ray = new THREE.Raycaster(), hit = e => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const h = ray.intersectObject(S.pyramid, true).find(q => !q.object.isSprite); if (!h) return -1; let o = h.object; while (o) { const i = S.pyramid.userData.cups.indexOf(o); if (i >= 0) return i; o = o.parent; } return -1; };
  let down = null; r.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; }); r.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const i = hit(e); if (i >= 0) { candles.toggle(i); candleUi(); } });
  let hov = 0; r.domElement.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch' || performance.now() - hov < 80) return; hov = performance.now(); r.domElement.style.cursor = hit(e) >= 0 ? 'pointer' : ''; });
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .04).texture; S.scene.environment = env; S.scene.environmentIntensity = .16;
  const mode = pt => { live.visible = !pt; S.lights.visible = pt; S.scene.environment = pt ? null : env; if (pt) { S.scene.remove(live); S.scene.add(S.lights); candles.photo(true); candles.list.forEach(c => { c.light.visible = false; }); } else { S.scene.add(live); S.scene.remove(S.lights); candles.photo(false); candles.list.forEach(c => { c.light.visible = true; }); } };
  mode(false); addEventListener('resize', () => { stop(); fit(); }); preset('1963'); msg('');
  // Fotomodus
  const stop = () => { if (!on) return; on = false; document.body.classList.remove('foto'); mem.set('foto-laeuft', null); run++; cv.style.display = 'none'; r.setPixelRatio(q); fit(); mode(false); msg(''); $('#photo').setAttribute('aria-pressed', 'false'); };
  const start = async () => {
    if (on || !gpu) return; if (level > 2) { mem.set('foto-stufe', 2); msg('Der Fotomodus braucht mehr Grafikspeicher, als dieses Gerät hat.'); setTimeout(() => { if (!on) msg(''); }, 5000); return; } setRoom(room.value / 100); on = true; document.body.classList.add('foto'); mem.set('foto-laeuft', '1'); const id = ++run; $('#photo').setAttribute('aria-pressed', 'true'); msg('Fotomodus wird vorbereitet …'); await new Promise(q => setTimeout(q, 60)); if (id !== run) return;
    mode(true); r.setPixelRatio(Math.min(L.px, devicePixelRatio)); fit(); cam.focusDistance = Math.max(5, cam.position.distanceTo(new THREE.Vector3(0, 7, 2.5))); cam.updateMatrixWorld(); S.scene.updateMatrixWorld(true);
    if (!tr) { tr = new WebGPUPathTracer(r); tr.maxBounces = L.bounces; tr.frameBudget = L.budget; tr.adaptiveFrameBudget = !L.cap; tr.clampIndirect = 4; tr.maxSamples = MAX; tr.renderDelay = 0; tr.renderToCanvas = false; tr.addEventListener('progress', e => { if (e.stage === 'rendering' && e.samples) cnt = e.samples.min || Math.floor(e.samples.avg); }); tr.addEventListener('complete', () => { cnt = MAX; }); } cnt = 0; last = 0; await tr.setScene(S.scene, cam); };
  const show = async id => { busy = true; const v = r.getDrawingBufferSize(new THREE.Vector2()), W = v.x, H = v.y, rt = new THREE.RenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }); try { tr.renderTo(rt); const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, W, H); if (id === run && on) { const c = develop(px, W, H, {}); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(c, 0, 0); cv.style.cssText = 'display:block;width:100vw;height:100vh'; } } finally { rt.dispose(); busy = false; } };
  window.V = { candles, start, stop, get samples() { return cnt; }, cam, ctl, rotor, S, r };
  addEventListener('vergleich', stop); $('#photo').onclick = start; $('#exit').onclick = stop; addEventListener('keydown', e => { if (e.key === 'Escape') stop(); }); document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const p = on; stop(); preset(b.dataset.v); if (p) start(); }); ctl.addEventListener('start', stop);
  let t0 = performance.now(), err = 0; r.setAnimationLoop(() => { const t = performance.now(), dt = Math.min(.1, (t - t0) / 1000); t0 = t;
    if (on && tr) { try { const n = cnt; if (n < MAX) { tr.renderSample(); if (L.cap && n > 1 && tune < 4) { bAcc += dt; if (++bN === 45) { const m = bAcc / bN; bAcc = bN = 0; const b = tr.frameBudget; if (m < .022 && b < L.cap) { tr.frameBudget = Math.min(L.cap, b * 2); tune++; } else if (m > .07 && b > 6000) { tr.frameBudget = b / 2; tune = 4; } } } } if (n >= 2 && !busy && t - last > (n < 60 ? L.every[0] : L.every[1]) && last < 1e15) { last = n >= MAX ? 1e16 : t; show(run); if (n >= MAX) { mem.set('foto-laeuft', null); msg(''); } else msg(`${Math.round(100 * n / MAX)} %`); } } catch (e) { if (!err++) console.error(e); } return; }
    if (on || document.body.classList.contains('cmp')) return;
    if (dt < .1) { fAcc += dt; if (++fN === 40) { const f = fN / fAcc; fAcc = fN = 0; if (f < 38 && q > .7) { q = Math.max(.7, q * .85); r.setPixelRatio(q); fit(); } } } // Auflösung an die Grafikkarte anpassen
    { const w = room.value / 100; setRoom(Math.abs(w - roomNow) < .003 ? w : roomNow + (w - roomNow) * Math.min(1, dt * 2.5)); candles.update(dt, t / 1000); } rotor.rotation.y -= dt * (+$('#speed').value) * Math.PI / 180; ctl.update(); r.render(S.scene, cam); });
  window.READY = true;
} catch (e) { console.error(e); msg('Fehler beim Start: ' + e.message); window.ERR = e.stack; }
