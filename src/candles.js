// Kerzen zum Anzünden: Flamme, Lichtschein, flackerndes Licht – für Echtzeitbild und Fotomodus
import * as THREE from 'three';
const H = 2.15, PROF = [[0, 0], [.10, .05], [.165, .18], [.205, .36], [.205, .52], [.20, .75], [.165, 1.05], [.11, 1.42], [.05, 1.82], [0, H]];
const flameGeo = () => { const g = new THREE.LatheGeometry(new THREE.SplineCurve(PROF.map(p => new THREE.Vector2(...p))).getPoints(36).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), 24); const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / H, s = THREE.MathUtils.smoothstep, a = s(t, .04, .32), b = 1 - .55 * s(t, .72, 1); c[3 * i] = (.10 + .90 * a) * b; c[3 * i + 1] = (.13 + .60 * a) * b * (1 - .25 * s(t, .6, 1)); c[3 * i + 2] = (.42 - .16 * a) * b * (1 - .5 * s(t, .5, 1)); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,95,.55)'); g.addColorStop(.18, 'rgba(255,150,60,.22)'); g.addColorStop(.5, 'rgba(255,120,40,.05)'); g.addColorStop(1, 'rgba(255,110,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export function buildCandles(cups, { shadows = true } = {}) {
  const geo = flameGeo(), glow = glowTex(), list = cups.map((cup, i) => {
    const f = new THREE.Group(); f.position.copy(cup.userData.wick); f.visible = false; cup.add(f);
    const body = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .96, depthWrite: false, toneMapped: false }));
    const core = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, .32, .22), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); core.scale.set(.58, .66, .58); core.position.y = .26;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); halo.scale.setScalar(11); halo.position.y = 1; body.renderOrder = 2; core.renderOrder = 3; halo.renderOrder = 1;
    const photo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0, roughness: 1, emissive: new THREE.Color(1, .58, .17), emissiveIntensity: 62 })); photo.visible = false;
    f.add(body, core, halo, photo);
    // Licht bleibt immer in der Szene (Stärke 0 = aus), sonst müssten beim Anzünden alle Materialien neu übersetzt werden
    const light = new THREE.PointLight(new THREE.Color(1, .56, .22), 0, 0, 2); light.position.copy(f.position).add(new THREE.Vector3(0, 1.3, 0)); light.castShadow = shadows; light.shadow.mapSize.set(512, 512); light.shadow.camera.near = .25; light.shadow.camera.far = 160; light.shadow.radius = 4; light.shadow.bias = -.004; light.shadow.normalBias = .03; cup.add(light);
    // Wachs leuchtet um den Docht herum mit
    const wax = cup.getObjectByName('Wachs'); wax.material = wax.material.clone(); wax.material.emissive = new THREE.Color(1, .42, .12); wax.material.emissiveIntensity = 0; const waxColor = wax.material.color.clone();
    return { cup, f, body, core, halo, photo, light, wax, waxColor, on: false, k: 0, ph: i * 17.3 };
  });
  const noise = (t, p) => .5 * Math.sin(t * 2.1 + p) + .3 * Math.sin(t * 5.3 + p * 2.7) + .2 * Math.sin(t * 11.9 + p * 4.1);
  return {
    list, get lit() { return list.filter(c => c.on).length; },
    set(i, on) { list[i].on = on; }, toggle(i) { list[i].on = !list[i].on; }, all(on) { list.forEach(c => { c.on = on; }); },
    update(dt, t) { for (const c of list) { c.k += ((c.on ? 1 : 0) - c.k) * Math.min(1, dt * (c.on ? 3.2 : 9)); if (c.k < .004 && !c.on) c.k = 0; c.f.visible = c.k > 0; const n = noise(t, c.ph), m = noise(t * .7 + 9, c.ph * 1.7), gust = Math.max(0, noise(t * .23, c.ph * .6) - .55) * 1.6; const s = c.k;
      c.f.scale.set(s * (1 - .05 * n), s * (1 + .09 * n - .22 * gust), s * (1 - .05 * n)); c.f.rotation.set(.05 * m + .10 * gust, 0, .06 * n); c.light.intensity = 95 * s * (1 + .09 * n - .28 * gust); c.halo.material.opacity = s * (.85 + .12 * n); c.wax.material.emissiveIntensity = .10 * s * (1 + .08 * n); c.wax.material.color.copy(c.waxColor).multiplyScalar(1 - (c.pt ? .55 : .955) * s); } },
    photo(pt) { for (const c of list) { c.pt = pt; c.wax.material.color.copy(c.waxColor).multiplyScalar(1 - (pt ? .55 : .955) * c.k); c.body.visible = c.core.visible = c.halo.visible = !pt; c.photo.visible = pt; } },
  };
}
