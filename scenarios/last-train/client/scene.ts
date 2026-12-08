// @ts-nocheck: the 3D scene, ported from the prototype (scenario-proposals/prototype/train3d.html) as plain JavaScript.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** The sleeper-car scene: builds its HUD inside `root` and returns the API the case flow drives. */
export function createScene(root) {
root.innerHTML = `<canvas id="gl" aria-label="مشهد عربة النوم ثلاثي الأبعاد"></canvas>
<div class="vignette"></div>
<div class="hud">
  <div class="top">
    <div class="title"><p>قطار ٩٨١ · عربة النوم ٢ · ليلة ١١ مارس ١٩٩٨</p></div>
    <div class="clock"><div class="t" id="clock">21:00</div><div class="where" id="where">واقف في محطة رمسيس</div></div>
  </div>
  <div>
    <div class="bottom">
      <button id="play" type="button">تشغيل الليلة</button>
      <button id="step-back" type="button" class="step-btn" aria-label="ارجع دقيقة">−١ د</button>
      <button id="step-fwd" type="button" class="step-btn" aria-label="قدّم دقيقة">+١ د</button>
      <div class="track">
        <input id="time" type="range" min="0" max="715" step="1" value="0" aria-label="وقت الليلة" />
        <div class="marks" id="marks"></div>
      </div>
    </div>
    <p class="hint">اسحب الوقت. دوس على أي راكب علشان الكاميرا تروح له.</p>
  </div>
</div>
<div class="card" id="card" role="status"></div>
<aside class="case" id="case" aria-live="polite"></aside>
<div class="desk" id="desk" hidden></div>
<div class="caption" id="caption" hidden></div>
<div class="modal" id="modal" hidden></div>`;
const offs = [];
const on = (t, ev, fn) => { t.addEventListener(ev, fn); offs.push([t, ev, fn]); };


const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------- time & route ----------------
const m = (h, mm) => ((h < 21 ? h + 24 : h) - 21) * 60 + mm;
const fmt = t => { const x = (21 * 60 + Math.round(t)) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
const route = [[m(21,0),0],[m(21,22),10],[m(21,24),10],[m(22,49),120],[m(22,54),120],[m(0,21),245],[m(0,26),245],[m(2,8),375],[m(2,18),375],[m(3,42),468],[m(3,46),468],[m(4,5),495],[m(4,10),495],[m(6,2),610],[m(6,7),610],[m(6,54),670],[m(7,2),670],[m(8,50),880],[m(8,55),880]];
const stations = [[0,'رمسيس'],[10,'الجيزة'],[120,'بني سويف'],[245,'المنيا'],[375,'أسيوط'],[495,'سوهاج'],[610,'قنا'],[670,'الأقصر'],[880,'أسوان']];
const SIGNAL = 468;
const kmAt = t => { for (let i = 1; i < route.length; i++) { const [a, ka] = route[i - 1], [b, kb] = route[i]; if (t <= b) return ka + (kb - ka) * ((t - a) / (b - a || 1)); } return 880; };
const whereAt = t => { const k = kmAt(t); for (const [sk, n] of stations) if (Math.abs(k - sk) < .3) return ['واقف في محطة ' + n, false]; if (Math.abs(k - SIGNAL) < .3) return ['واقف في وسط الغيط، مفيش محطة', true]; let prev = '', next = ''; for (const [sk, n] of stations) { if (sk < k) prev = n; else { next = n; break; } } return ['بين ' + prev + ' و' + next, false]; };

// ---------------- renderer ----------------
const canvas = root.querySelector('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0a1222, 30, 90);
const camera = new THREE.PerspectiveCamera(34, 1, .1, 400);

// ---------------- procedural textures ----------------
const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const woodTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#4b2214'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x0 = rand() * w, amp = 4 + rand() * 14, f = .006 + rand() * .02, ph = rand() * 6;
    g.strokeStyle = rand() > .5 ? `rgba(26,8,3,${.12 + rand() * .25})` : `rgba(140,70,38,${.06 + rand() * .14})`;
    g.lineWidth = .6 + rand() * 2.2; g.beginPath();
    for (let y = 0; y <= h; y += 6) { const x = x0 + Math.sin(y * f + ph) * amp; y ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
}, [1, 1]);
const panelTex = canvasTex(512, 512, (g, w, h) => {
  g.drawImage(woodTex.image, 0, 0);
  g.strokeStyle = 'rgba(20,6,2,.75)'; g.lineWidth = 6;
  g.strokeRect(36, 290, 200, 190); g.strokeRect(276, 290, 200, 190);
  g.strokeStyle = 'rgba(160,90,50,.35)'; g.lineWidth = 2;
  g.strokeRect(42, 296, 188, 178); g.strokeRect(282, 296, 188, 178);
});
const velvetTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#244a36'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = rand() > .5 ? 'rgba(70,130,95,.18)' : 'rgba(8,24,16,.25)'; g.fillRect(rand() * w, rand() * h, 1.4, 1.4); }
  g.strokeStyle = 'rgba(10,28,18,.55)'; g.lineWidth = 3; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
}, [3, 1]);
const carpetTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5c1712'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(214,170,96,.55)'; g.lineWidth = 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = 64 + i * 128, cy = 64 + j * 128; g.beginPath(); g.moveTo(cx, cy - 44); g.lineTo(cx + 44, cy); g.lineTo(cx, cy + 44); g.lineTo(cx - 44, cy); g.closePath(); g.stroke(); g.fillStyle = 'rgba(214,170,96,.35)'; g.fillRect(cx - 5, cy - 5, 10, 10); }
  g.strokeStyle = 'rgba(20,5,3,.6)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
}, [12, 2]);
const linenTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e6dcc4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(120,100,70,.08)'; g.fillRect(0, y, w, 1); } }, [2, 1]);

// ---------------- materials ----------------
const M = {
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: .55, metalness: 0 }),
  panel: new THREE.MeshStandardMaterial({ map: panelTex, roughness: .5 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1b0c07, roughness: .7 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc89a52, metalness: 1, roughness: .32 }),
  velvet: new THREE.MeshStandardMaterial({ map: velvetTex, roughness: .95 }),
  carpet: new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 1 }),
  linen: new THREE.MeshStandardMaterial({ map: linenTex, roughness: .9 }),
  hull: new THREE.MeshStandardMaterial({ color: 0x1d3b2e, roughness: .45, metalness: .3 }),
  cream: new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: .5 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: .55, metalness: .8 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0xd9ccb0, roughness: .8 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x9fb4c8, roughness: .05, transmission: .9, transparent: true, opacity: .14, metalness: 0 }),
  mirror: new THREE.MeshStandardMaterial({ color: 0x8090a0, metalness: 1, roughness: .08 }),
};
const box = (w, h, d, mat, x, y, z, parent = scene, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b; };
const cyl = (r, l, mat, parent, axis = 'x') => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16), mat); if (axis === 'x') c.rotation.z = Math.PI / 2; if (axis === 'z') c.rotation.x = Math.PI / 2; parent.add(c); return c; };

// ---------------- the car ----------------
const N = 6, CW = 2.1, VEST = 1.3, X0 = -N * CW / 2;
const L = N * CW + VEST * 2, H = 2.45, ZB = -1.15, ZC = .35, ZF = 1.45;
const car = new THREE.Group(); scene.add(car);
const cx = i => X0 + CW / 2 + (i - 1) * CW;

// floor, carpet runner, ceiling
box(L, .12, ZF - ZB + .1, M.dark, 0, -.06, (ZB + ZF) / 2, car);
const runner = box(N * CW, .01, ZF - ZC - .2, M.carpet, 0, .006, (ZC + ZF) / 2, car, false);
box(L, .1, ZF - ZB + .1, M.ceiling, 0, H + .05, (ZB + ZF) / 2, car, false);
// roof cut-section (hull thickness, green with cream band) along the front cut
box(L + .2, .22, .14, M.hull, 0, H + .2, ZF + .02, car);
box(L + .2, .07, .15, M.cream, 0, H + .06, ZF + .03, car);
box(L + .2, .3, .14, M.hull, 0, -.2, ZF + .02, car);
// ends (vestibules) closed with hull
for (const s of [-1, 1]) {
  box(.14, H + .45, ZF - ZB + .2, M.hull, s * (L / 2 + .02), H / 2, (ZB + ZF) / 2, car);
  box(VEST, H, .1, M.wood, s * (L / 2 - VEST / 2), H / 2, ZB, car);
}
// rear door (right end, x > 0): a door in the vestibule with a small window
const door = new THREE.Group(); door.position.set(L / 2 - VEST / 2, 0, ZB + .06); car.add(door);
box(.8, 2.05, .06, M.hull, 0, 1.03, 0, door);
box(.36, .6, .02, M.glass, 0, 1.5, .04, door, false);
for (const [w, h, x, y] of [[.44, .05, 0, 1.82], [.44, .05, 0, 1.18], [.05, .64, -.2, 1.5], [.05, .64, .2, 1.5]]) box(w, h, .05, M.brass, x, y, .05, door, false);
cyl(.025, .2, M.brass, door).position.set(-.3, 1.0, .08);

// window opening dimensions
const WW = 1.05, WH = .78, WY = 1.42;
const comps = [];
for (let i = 1; i <= N; i++) {
  const g = new THREE.Group(); g.position.x = cx(i); car.add(g);
  // back wall with a window hole: four pieces
  const sideW = (CW - WW) / 2;
  box(sideW, H, .1, M.panel, -CW / 2 + sideW / 2, H / 2, ZB, g);
  box(sideW, H, .1, M.panel, CW / 2 - sideW / 2, H / 2, ZB, g);
  box(WW, WY - WH / 2, .1, M.panel, 0, (WY - WH / 2) / 2, ZB, g);
  box(WW, H - (WY + WH / 2), .1, M.wood, 0, (H + WY + WH / 2) / 2, ZB, g);
  // brass window frame, rounded
  const shape = new THREE.Shape(); const r = .1, w = WW + .08, h = WH + .08;
  shape.moveTo(-w / 2 + r, -h / 2); shape.lineTo(w / 2 - r, -h / 2); shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); shape.lineTo(w / 2, h / 2 - r); shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); shape.lineTo(-w / 2 + r, h / 2); shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); shape.lineTo(-w / 2, -h / 2 + r); shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const hole = new THREE.Path(); const hw = WW / 2 - .02, hh = WH / 2 - .02, rr = .08;
  hole.moveTo(-hw + rr, -hh); hole.lineTo(hw - rr, -hh); hole.quadraticCurveTo(hw, -hh, hw, -hh + rr); hole.lineTo(hw, hh - rr); hole.quadraticCurveTo(hw, hh, hw - rr, hh); hole.lineTo(-hw + rr, hh); hole.quadraticCurveTo(-hw, hh, -hw, hh - rr); hole.lineTo(-hw, -hh + rr); hole.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  shape.holes.push(hole);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), M.brass);
  frame.position.set(0, WY, ZB + .04); g.add(frame);
  box(WW, WH, .01, M.glass, 0, WY, ZB, g, false);
  // roller blind
  const blind = box(WW - .04, 1, .02, new THREE.MeshStandardMaterial({ color: 0xb3925c, roughness: .85 }), 0, WY + WH / 2, ZB + .09, g, false);
  blind.geometry.translate(0, -.5, 0); blind.scale.y = .001;
  // partitions
  box(.07, H, ZC - ZB, M.wood, CW / 2, H / 2, (ZB + ZC) / 2, g);
  if (i === 1) box(.07, H, ZC - ZB, M.wood, -CW / 2, H / 2, (ZB + ZC) / 2, g);
  // door posts towards the corridor (cut-away front)
  box(.12, H, .1, M.wood, CW / 2 - .06, H / 2, ZC, g);
  box(.12, H, .1, M.wood, -CW / 2 + .06, H / 2, ZC, g);
  box(CW, .18, .1, M.wood, 0, H - .09, ZC, g);
  // berth
  box(CW - .14, .42, .72, M.dark, 0, .21, ZB + .42, g);
  box(CW - .16, .14, .7, M.velvet, 0, .49, ZB + .43, g);
  box(CW - .16, .5, .14, M.velvet, 0, .82, ZB + .12, g);
  const pillow = box(.42, .1, .3, M.linen, -CW / 2 + .34, .61, ZB + .4, g);
  const blanket = box(CW - .7, .05, .62, M.linen, .22, .585, ZB + .44, g);
  blanket.material = blanket.material.clone(); blanket.material.color.set(0xcdbf9c);
  // luggage rack
  for (const z of [ZB + .1, ZB + .42]) cyl(.016, CW - .2, M.brass, g).position.set(0, 2.02, z);
  for (const x of [-.8, 0, .8]) box(.02, .02, .36, M.brass, x, 2.02, ZB + .26, g, false);
  // mirror + small shelf
  box(.36, .5, .02, M.mirror, CW / 2 - .36, 1.45, ZB + .06, g, false);
  box(.4, .03, .14, M.brass, CW / 2 - .36, 1.14, ZB + .12, g, false);
  // ceiling lamp
  const base = cyl(.09, .05, M.brass, g, 'y'); base.position.set(0, H - .03, -.3);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb050, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bulbMat); bulb.rotation.x = Math.PI; bulb.position.set(0, H - .05, -.3); g.add(bulb);
  const light = new THREE.PointLight(0xffb468, 0, 5.5, 1.6); light.position.set(0, H - .25, -.3); g.add(light);
  // number plate
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.26, .12), new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#1a0c07'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c89a52'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#e2bd78'; c.font = '600 40px "Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i === 1 ? '1' : String(i), w / 2, h / 2 + 2); }), metalness: .4, roughness: .4 }));
  plate.position.set(0, H - .09, ZC + .052); g.add(plate);
  comps[i] = { g, light, bulbMat, blind, level: 0, blindLevel: 0 };
}
// corridor wall lamps (night lights)
const corridorLights = [];
for (let k = 0; k < 3; k++) { const pl = new THREE.PointLight(0xc9d4ff, .6, 7, 1.6); pl.position.set(-4.2 + k * 4.2, 2.2, ZF - .2); car.add(pl); corridorLights.push(pl); }

// underframe, bogies, rails, ballast
box(L - .4, .22, 2.2, M.steel, 0, -.33, (ZB + ZF) / 2, car);
const wheels = [];
for (const bx of [-L / 2 + 2.2, L / 2 - 2.2]) {
  box(2.2, .3, 2.1, M.steel, bx, -.55, (ZB + ZF) / 2, car);
  for (const dx of [-.7, .7]) for (const z of [ZB + .05, ZF - .05]) { const w = cyl(.42, .12, new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: .85, roughness: .4 }), car, 'z'); w.position.set(bx + dx, -.72, z); wheels.push(w); }
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), new THREE.MeshStandardMaterial({ color: 0x0b0f0c, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -1.18, -40); ground.receiveShadow = true; scene.add(ground);
for (const z of [ZB + .05, ZF - .05]) { const rail = box(400, .08, .08, M.steel, 0, -1.12, z, scene, false); }
const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(.25, .06, 3.2), new THREE.MeshStandardMaterial({ color: 0x1e1712, roughness: 1 }), 220);
scene.add(sleepers);

// ---------------- outside world ----------------
// sky dome (gradient shader)
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x060c1e) }, bottom: { value: new THREE.Color(0x1b2b4c) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp((normalize(vP).y+.05)*2.2,0.,1.); gl_FragColor = vec4(mix(bottom, top, h),1.); }',
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), skyMat));
const starGeo = new THREE.BufferGeometry(); const sp = [];
for (let i = 0; i < 1400; i++) { const th = rand() * Math.PI - Math.PI, ph = .08 + rand() * 1.2; sp.push(Math.cos(ph) * Math.sin(th) * 140, Math.sin(ph) * 140, Math.cos(ph) * Math.cos(th) * 140 - 10); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: .55, sizeAttenuation: true, transparent: true, fog: false }));
scene.add(stars);
const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 16), new THREE.MeshBasicMaterial({ color: 0xf6eccf, fog: false }));
moon.position.set(-6, 44, -120); scene.add(moon);
const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,200,.5)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, fog: false }));
moonHalo.scale.set(26, 26, 1); moonHalo.position.copy(moon.position); scene.add(moonHalo);

// moonlight / sun
const hemi = new THREE.HemisphereLight(0x3a4a78, 0x0a0806, .35); scene.add(hemi);
const sky = new THREE.DirectionalLight(0x8aa4ff, .55); sky.position.set(-10, 14, -18); sky.castShadow = true;
sky.shadow.mapSize.set(2048, 2048); Object.assign(sky.shadow.camera, { left: -12, right: 12, top: 8, bottom: -4, near: 1, far: 60 }); sky.shadow.bias = -.0006; scene.add(sky);

// scenery: palms, houses, minarets, poles, in layers with parallax
const S = 40; // metres of scenery per km travelled
const silhouette = new THREE.MeshStandardMaterial({ color: 0x05080a, roughness: 1 });
const windowLit = new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffa94a, emissiveIntensity: 2.2 });
function palm() {
  const g = new THREE.Group(); const h = 4 + rand() * 4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.09, .16, h, 6), silhouette); trunk.position.y = h / 2; trunk.rotation.z = (rand() - .5) * .18; g.add(trunk);
  for (let k = 0; k < 8; k++) { const leaf = new THREE.Mesh(new THREE.ConeGeometry(.18, 2.6, 4), silhouette); leaf.position.set(0, h, 0); leaf.rotation.set(0, k / 8 * Math.PI * 2, 1.05 + rand() * .35); leaf.translateY(1.1); g.add(leaf); }
  return g;
}
function house() {
  const g = new THREE.Group(); const w = 2 + rand() * 3, h = 1.6 + rand() * 1.6;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.5), silhouette); b.position.y = h / 2; g.add(b);
  if (rand() > .35) { const win = new THREE.Mesh(new THREE.PlaneGeometry(.35, .35), windowLit); win.position.set((rand() - .5) * w * .6, h * .6, 1.26); g.add(win); }
  return g;
}
function minaret() {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, 9, 8), silhouette); t.position.y = 4.5; g.add(t);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .3, 8), silhouette); b.position.y = 7; g.add(b);
  const c = new THREE.Mesh(new THREE.ConeGeometry(.4, 1.4, 8), silhouette); c.position.y = 9.7; g.add(c);
  const l = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8dffa0 })); l.position.y = 7.3; g.add(l);
  return g;
}
function pole() {
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 6, 6), silhouette); p.position.y = 3; g.add(p);
  const a = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .08), silhouette); a.position.y = 5.6; g.add(a); return g;
}
// layers: [z, span(m), count, factory, parallax]
const layers = [];
function layer(z, span, count, make, par = 1) {
  const items = []; for (let i = 0; i < count; i++) { const o = make(); o.userData.base = rand() * span; o.position.z = z + (rand() - .5) * 6; o.rotation.y = rand() * 6; scene.add(o); items.push(o); }
  layers.push({ items, span, par });
}
layer(-7, 120, 10, pole, 1);
layer(-16, 160, 26, () => rand() > .3 ? palm() : house(), .85);
layer(-34, 220, 34, () => { const r = rand(); return r > .93 ? minaret() : r > .55 ? house() : palm(); }, .6);
layer(-60, 300, 30, palm, .4);

// station: a platform with lamps and two name boards (reused, moved to the nearest station)
const station = new THREE.Group(); scene.add(station);
box(70, .6, 3.6, new THREE.MeshStandardMaterial({ color: 0x3b342b, roughness: .9 }), 0, -.85, -3.4, station);
const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb050, emissiveIntensity: 3 });
const stationLights = [];
for (let k = -30; k <= 30; k += 10) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 4, 6), silhouette); p.position.set(k, 1.4, -4.3); station.add(p);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), lampMat); b.position.set(k, 3.4, -4.3); station.add(b);
  if (k % 20 === 0) { const l = new THREE.PointLight(0xffb066, 6, 14, 1.6); l.position.set(k, 3.2, -4); station.add(l); stationLights.push(l); }
}
const signCanvas = document.createElement('canvas'); signCanvas.width = 512; signCanvas.height = 128;
const signTex = new THREE.CanvasTexture(signCanvas); signTex.colorSpace = THREE.SRGBColorSpace;
const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: .6, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: .25 });
for (const x of [-12, 14]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), signMat); s.position.set(x, 2.6, -4.6); station.add(s); const legs = box(.05, 2.2, .05, silhouette, x - 1.4, 1.1, -4.65, station, false); box(.05, 2.2, .05, silhouette, x + 1.4, 1.1, -4.65, station, false); }
let signName = '';
function drawSign(name) {
  if (name === signName) return; signName = name;
  const g = signCanvas.getContext('2d'); g.fillStyle = '#ece4cf'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 116);
  g.fillStyle = '#141414'; g.font = '700 64px "Segoe UI","IBM Plex Sans Arabic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(name, 256, 68); signTex.needsUpdate = true;
}

// the signal at km 468 and Ragab's cabin
const signal = new THREE.Group(); scene.add(signal);
const sp1 = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 5.2, 8), M.steel); sp1.position.set(0, 1.5, 0); signal.add(sp1);
box(.55, 1.15, .35, new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: .6 }), 0, 4.3, 0, signal);
const redMat = new THREE.MeshStandardMaterial({ color: 0x3a0e0a, emissive: 0xff2b1a, emissiveIntensity: 0 });
const greenMat = new THREE.MeshStandardMaterial({ color: 0x0d2a16, emissive: 0x38ff7a, emissiveIntensity: 0 });
const red = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), redMat); red.position.set(0, 4.6, .18); signal.add(red);
const green = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), greenMat); green.position.set(0, 4.05, .18); signal.add(green);
const redLight = new THREE.PointLight(0xff3020, 0, 14, 1.8); redLight.position.set(0, 4.6, .8); signal.add(redLight);
const cabin = new THREE.Group(); cabin.position.set(5, 0, -3); signal.add(cabin);
box(3, 2.6, 2.6, silhouette, 0, .1, 0, cabin);
const cw = new THREE.Mesh(new THREE.PlaneGeometry(.8, .6), windowLit); cw.position.set(0, .6, 1.31); cabin.add(cw);
signal.position.z = -4.6;

// station clock (hangs over the platform; shows the true time: a puzzle clue)
const clockCanvas = document.createElement('canvas'); clockCanvas.width = clockCanvas.height = 256;
const clockTex = new THREE.CanvasTexture(clockCanvas); clockTex.colorSpace = THREE.SRGBColorSpace;
const stClock = new THREE.Mesh(new THREE.CircleGeometry(.55, 48), new THREE.MeshStandardMaterial({ map: clockTex, emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: .55, roughness: .4 }));
stClock.position.set(1.5, 2.9, -4.35); station.add(stClock);
const rim = new THREE.Mesh(new THREE.TorusGeometry(.56, .045, 10, 48), M.brass); rim.position.copy(stClock.position); station.add(rim);
box(.04, .9, .04, silhouette, 1.5, 3.8, -4.4, station, false);
let clockDrawn = -1;
function drawClock(t) {
  const mm = Math.round(t); if (mm === clockDrawn) return; clockDrawn = mm;
  const g = clockCanvas.getContext('2d'), c = 128, x = (21 * 60 + mm) % 720;
  g.fillStyle = '#f2ead6'; g.beginPath(); g.arc(c, c, 126, 0, 7); g.fill();
  g.strokeStyle = '#1a1612'; g.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 112 : 100; g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.lineTo(c + Math.sin(a) * 120, c - Math.cos(a) * 120); g.stroke(); }
  const hand = (a, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * len, c - Math.cos(a) * len); g.stroke(); };
  hand(x / 720 * Math.PI * 2, 62, 10); hand((x % 60) / 60 * Math.PI * 2, 96, 6);
  g.fillStyle = '#1a1612'; g.beginPath(); g.arc(c, c, 8, 0, 7); g.fill();
  clockTex.needsUpdate = true;
}

// kilometre posts beside the line (white concrete, black number): a puzzle clue
const kmPosts = [];
for (let i = 0; i < 7; i++) {
  const g = new THREE.Group(); scene.add(g);
  box(.16, 2.1, .16, new THREE.MeshStandardMaterial({ color: 0xd9d4c6, roughness: .9 }), 0, -.1, 0, g);
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.62, .39), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .35, roughness: .6 }));
  plate.position.set(0, 1.12, .09); g.add(plate);
  g.position.z = -3.0; kmPosts.push({ g, c, tex, k: null });
}
function updateKmPosts(km) {
  const base = Math.floor(km) - 3;
  kmPosts.forEach((p, i) => {
    const k = base + i; p.g.position.x = (k - km) * S - .6; p.g.visible = k >= 1 && k <= 879 && Math.abs(p.g.position.x) < 95;
    if (p.k === k) return; p.k = k;
    const g = p.c.getContext('2d'); g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 150);
    g.fillStyle = '#111'; g.font = '800 92px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(k), 128, 86); p.tex.needsUpdate = true;
  });
}

// ---------------- people ----------------
const P = [
  { id: 'fouad', name: 'فؤاد الشريف', role: 'كابينة ٤ · رجل أعمال، صاحب شركة مقاولات', note: 'حجز السريرين في الكابينة لنفسه. بدلة بني ومعطف بني.', coat: 0x6b4a2e, skin: 0xc39470, tall: 1,
    tl: [[m(21,0),'c4','sit'],[m(21,30),'k:.97'],[m(21,38),'c4','sit'],[m(22,10),'off'],[m(23,0),'c4','sit'],[m(0,38),'k:.25'],[m(0,41),'c4','sit'],[m(2,8),'off'],[m(2,16),'c4','sit'],[m(2,38),'k:.25'],[m(2,42),'c4','sit'],[m(3,30),'k:.97'],[m(3,43),'gone']] },
  { id: 'rushdi', name: 'رشدي عزمي', role: 'كابينة ٢ · كبير المحاسبين في شركة فؤاد', note: 'معطف رمادي، ودفتر أسود مابيسيبوش.', coat: 0x7e848c, skin: 0xc8976f, tall: .99,
    tl: [[m(21,0),'c2','sit'],[m(22,10),'off'],[m(23,0),'c2','sit'],[m(23,8),'k:.75'],[m(23,10),'c5','sit'],[m(23,16),'c2','sit'],[m(0,40),'k:.4'],[m(0,42),'c4','sit'],[m(1,40),'c4','sleep']] },
  { id: 'hossam', name: 'حسام الدين', role: 'كابينة ٢ · صحفي في الأهرام', note: 'كاميرته مابتفارقش رقبته.', coat: 0x3d4a3a, skin: 0xcf9f78, tall: 1.02,
    tl: [[m(21,0),'c2','sit'],[m(22,10),'off'],[m(23,0),'c2','sit'],[m(23,30),'c2','sleep'],[m(2,40),'c2','sit'],[m(2,45),'c2','sleep'],[m(7,0),'c2','sit']] },
  { id: 'salwa', name: 'د. سلوى حمدي', role: 'كابينة ٣ · دكتورة قلب', note: 'فؤاد دافع لها علشان تسافر معاه دكتورته الخاصة.', coat: 0x7a2633, skin: 0xc48d66, tall: .93,
    tl: [[m(21,0),'c3','sit'],[m(22,10),'off'],[m(23,0),'c3','sit'],[m(1,4),'k:.55'],[m(1,8),'c3','sit'],[m(1,20),'c3','sleep'],[m(5,8),'k:.6'],[m(5,22),'c3','sit']] },
  { id: 'laila', name: 'ليلى رشدي', role: 'كابينة ٥ · طالبة هندسة في أسوان', note: 'بنت رشدي. ماسكة كتاب ومابتسيبوش.', coat: 0x2b6a6e, skin: 0xd2a57d, tall: .9,
    tl: [[m(21,0),'c5','sit'],[m(23,20),'c5','sleep'],[m(3,41),'c5','sit'],[m(3,47),'c5','sleep'],[m(6,30),'c5','sit']] },
  { id: 'fawkia', name: 'الحاجة فوقية', role: 'كابينة ٦ · مدرّسة على المعاش', note: 'ساعتها قديمة وبتأخر، وهي ما بتظبطهاش.', coat: 0x1c1a1f, skin: 0x8a5a3c, scarf: 0xece6d6, tall: .86,
    tl: [[m(21,0),'c6','sit'],[m(22,0),'c6','sleep'],[m(2,38),'k:.86'],[m(2,43),'c6','sit'],[m(2,50),'c6','sleep'],[m(3,31),'c6','sit'],[m(3,36),'c6','sleep'],[m(6,30),'c6','sit']] },
  { id: 'sabry', name: 'صبري نور', role: 'كمساري عربة النوم', note: '٣١ سنة على الخط. هادي، رسمي، ومش بيحكي كل حاجة.', coat: 0x1d2b4a, skin: 0xb98763, cap: 1, tall: 1,
    tl: [[m(21,0),'k:.12'],[m(21,20),'c1','sit'],[m(21,29),'k:.95'],[m(21,38),'c1','sit'],[m(22,40),'k:.6'],[m(22,55),'c1','sit'],[m(0,0),'k:.75'],[m(0,15),'c1','sleep'],[m(3,14),'c1','sit'],[m(3,29),'k:.6'],[m(3,33),'k:.93'],[m(3,48),'c1','sit'],[m(5,8),'k:.58'],[m(5,25),'c1','sit'],[m(8,52),'k:.2']] },
];
const stateAt = (p, t) => { let s = p.tl[0]; for (const e of p.tl) if (t >= e[0]) s = e; return s; };
// Characters: jointed figures with faces, hair, clothes and props.
const LOOK = {
  fouad:  { hair: 0x9a9a98, hairStyle: 'short', jacket: 0x6b4a2e, coatLen: .5, pants: 0x3a2c20, shirt: 0xe9e3d3, tie: 0x1f2a44, glasses: 1, moustache: 0x8f8f8c, watch: 1, shoe: 0x2a1a10 },
  rushdi: { hair: 0x9a9a98, hairStyle: 'short', jacket: 0x7c828a, coatLen: .5, pants: 0x4a3a2c, shirt: 0xe9e3d3, tie: 0x6b1f1f, glasses: 1, moustache: 0x8f8f8c, prop: 'bag', shoe: 0x2a1a10 },
  hossam: { hair: 0x141210, hairStyle: 'slick', jacket: 0x3d4a3a, coatLen: .14, pants: 0x2e2a26, shirt: 0xf2eee4, stubble: 1, prop: 'camera', shoe: 0x3a2414 },
  salwa:  { hair: 0x2a1d18, hairStyle: 'bob', jacket: 0x7a2633, coatLen: .12, pants: 0x2a2328, skirt: 1, shirt: 0xeadfc8, earrings: 1, prop: 'docbag', female: 1, shoe: 0x1a1414 },
  laila:  { hijab: 0x2f7a78, jacket: 0x3e5f86, coatLen: .1, pants: 0x3d3530, skirt: 1, shirt: 0xd8cfc0, prop: 'book', female: 1, shoe: 0x3a2a22 },
  fawkia: { hijab: 0xeee8d8, jacket: 0x1c1a1f, coatLen: .9, pants: 0x1c1a1f, skirt: 1, shirt: 0x1c1a1f, watch: 1, prop: 'basket', female: 1, shoe: 0x241a14 },
  sabry:  { hair: 0x8d8b86, hairStyle: 'short', jacket: 0x1d2b4a, coatLen: .16, pants: 0x1a2440, shirt: 0xe8e2d2, tie: 0x10182c, moustache: 0x9a9690, cap: 1, buttons: 1, prop: 'punch', shoe: 0x0e0e10 },
};
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
const cloth = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .85, sheen: .3, sheenRoughness: .8, sheenColor: new THREE.Color(color), ...o });
const mesh = (geo, material, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
function limb(parent, r1, r2, len, material, x, y, z) {
  const joint = new THREE.Group(); joint.position.set(x, y, z); parent.add(joint);
  const seg = mesh(new THREE.CylinderGeometry(r1, r2, len, 14), material, joint, 0, -len / 2, 0);
  mesh(new THREE.SphereGeometry(r1, 14, 10), material, joint);
  const end = new THREE.Group(); end.position.y = -len; joint.add(end);
  return { joint, end };
}
function lathe(points, material, parent, y, sz = .72) {
  const g = new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 28);
  const o = mesh(g, material, parent, 0, y, 0); o.scale.z = sz; return o;
}

function buildPerson(p) {
  const L = LOOK[p.id], t = p.tall;
  const root = new THREE.Group(); root.userData.p = p;
  const skin = mat(p.skin, { roughness: .55 });
  const jacket = cloth(L.jacket, { emissive: 0xffc070, emissiveIntensity: 0 });
  const pants = cloth(L.pants), shirt = cloth(L.shirt), shoe = mat(L.shoe, { roughness: .4, metalness: .1 });
  const hairM = mat(L.hair ?? 0x111111, { roughness: .9 });
  const brass = M.brass;

  // ---- legs (hip joint at the root origin) ----
  const legR = L.skirt ? .1 : .085, legMat = L.skirt ? (p.id === 'fawkia' ? jacket : pants) : pants;
  const legs = [-1, 1].map(s => {
    const thigh = limb(root, legR * t, legR * .9 * t, .43 * t, legMat, s * .085 * t, 0, 0);
    const shin = limb(thigh.end, legR * .85 * t, legR * .7 * t, .42 * t, legMat, 0, 0, 0);
    const foot = mesh(new THREE.BoxGeometry(.085, .06, .22), shoe, shin.end, 0, -.03, .05); foot.geometry.translate(0, 0, 0);
    return { thigh: thigh.joint, shin: shin.joint };
  });

  // ---- torso ----
  const torso = new THREE.Group(); root.add(torso);
  const pelvis = mesh(new THREE.SphereGeometry(.17 * t, 20, 14), L.skirt ? legMat : pants, root, 0, .0, 0); pelvis.scale.set(1.02 * (L.female ? 1 : 1.04), .55, .72);
  const w = L.female ? 1 : 1.08;
  lathe([[0, -.02], [.17 * w, -.02], [.17 * w, .1], [.15 * w, .24], [.18 * w, .4], [.2 * w, .5], [.15, .57], [.06, .6], [0, .6]].map(([r, h]) => [r * t, h * t]), jacket, torso, 0);
  if (L.coatLen) lathe([[.18 * w * t, 0], [(.2 + L.coatLen * .12) * w * t, -L.coatLen * t]], jacket, torso, .02).material.side = THREE.DoubleSide;
  // shirt V + tie + lapels
  const vee = new THREE.Shape(); vee.moveTo(-.06, 0); vee.lineTo(.06, 0); vee.lineTo(0, -.2); vee.closePath();
  const chestZ = .148 * t;
  const v = mesh(new THREE.ShapeGeometry(vee), shirt, torso, 0, .57 * t, chestZ); v.rotation.x = -.12;
  if (L.tie) { const tie = mesh(new THREE.BoxGeometry(.035, .2, .012), mat(L.tie), torso, 0, .47 * t, chestZ + .012); tie.rotation.x = -.12; }
  for (const s of [-1, 1]) { const lap = mesh(new THREE.BoxGeometry(.05, .2, .015), jacket, torso, s * .055, .48 * t, chestZ + .006); lap.rotation.set(-.12, 0, s * -.32); }
  if (L.buttons) for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(.012, 8, 6), brass, torso, .035, (.42 - k * .1) * t, chestZ + .01 - k * .002);
  if (L.buttons) mesh(new THREE.BoxGeometry(.36 * t, .04, .32 * t), mat(0x0e1322), torso, 0, .12 * t, 0);

  // ---- arms ----
  const arms = [-1, 1].map(s => {
    const sh = mesh(new THREE.SphereGeometry(.075 * t, 18, 12), jacket, torso, s * .19 * t, .53 * t, 0); sh.scale.set(1, .7, .9);
    const upper = limb(torso, .068 * t, .06 * t, .29 * t, jacket, s * .225 * t, .52 * t, 0);
    const fore = limb(upper.end, .06 * t, .052 * t, .27 * t, jacket, 0, 0, 0);
    mesh(new THREE.CylinderGeometry(.055 * t, .055 * t, .03, 12), shirt, fore.end, 0, .01, 0); // cuff
    const hand = mesh(new THREE.SphereGeometry(.055 * t, 14, 10), skin, fore.end, 0, -.045, 0); hand.scale.set(.75, 1.15, .55);
    const thumb = mesh(new THREE.CapsuleGeometry(.012 * t, .03 * t, 4, 8), skin, fore.end, s * -.03 * t, -.035, .02); thumb.rotation.z = s * .5;
    if (L.watch && s === -1) { const wt = mesh(new THREE.TorusGeometry(.042 * t, .008, 6, 16), mat(0xd6b25e, { metalness: 1, roughness: .3 }), fore.end, 0, .03, 0); wt.rotation.x = Math.PI / 2; }
    return { upper: upper.joint, fore: fore.joint, hand: fore.end };
  });

  // ---- neck & head ----
  const neck = mesh(new THREE.CylinderGeometry(.045 * t, .05 * t, .08, 12), skin, torso, 0, .62 * t, 0);
  const head = new THREE.Group(); head.position.y = .7 * t; torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(.105, 32, 24), skin, head, 0, .06, 0); skull.scale.set(.9, 1.1, .98);
  const jaw = mesh(new THREE.SphereGeometry(.08, 24, 16), skin, head, 0, .0, .02); jaw.scale.set(.95, .8, .95);
  mesh(new THREE.ConeGeometry(.017, .05, 10), skin, head, 0, .05, .105).rotation.x = Math.PI / 2;
  const eyes = [];
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(.024, 10, 8), skin, head, s * .094, .055, 0); ear.scale.set(.45, 1, .75);
    const eye = new THREE.Group(); eye.position.set(s * .036, .078, .088); head.add(eye); eyes.push(eye);
    mesh(new THREE.SphereGeometry(.014, 12, 8), mat(0xf4efe4, { roughness: .3 }), eye);
    mesh(new THREE.SphereGeometry(.0075, 10, 8), mat(0x1c120c, { roughness: .2 }), eye, 0, 0, .012);
    const cheek = mesh(new THREE.SphereGeometry(.03, 12, 10), skin, head, s * .05, .03, .072); cheek.scale.set(1, .8, .6);
    const brow = mesh(new THREE.BoxGeometry(.04, .008, .01), hairM, head, s * .037, .104, .094); brow.rotation.z = s * (p.id === 'sabry' ? .18 : -.08);
    if (L.earrings) mesh(new THREE.SphereGeometry(.009, 8, 6), mat(0xf6f1e6, { roughness: .15, metalness: .2 }), head, s * .094, .02, .005);
  }
  const lips = mesh(new THREE.BoxGeometry(.04, .009, .01), mat(L.female ? 0x9a4a44 : 0x7a4a3c), head, 0, .012, .098);
  if (L.moustache) { const mo = mesh(new THREE.CapsuleGeometry(.009, .045, 4, 8), mat(L.moustache, { roughness: .95 }), head, 0, .03, .1); mo.rotation.z = Math.PI / 2; }
  if (L.stubble) { const st = mesh(new THREE.SphereGeometry(.083, 24, 16, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55), mat(0x1d1612, { transparent: true, opacity: .45 }), head, 0, .006, .021); st.scale.set(.97, .82, .97); }
  if (L.glasses) {
    const gm = mat(0xb9b9b9, { metalness: 1, roughness: .25 });
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.022, .0035, 6, 20), gm, head, s * .037, .078, .108);
    mesh(new THREE.BoxGeometry(.03, .004, .004), gm, head, 0, .084, .11);
  }
  // hair / headwear
  if (L.hairStyle) {
    const cap = mesh(new THREE.SphereGeometry(.112, 28, 16, 0, Math.PI * 2, 0, Math.PI * (L.hairStyle === 'bob' ? .5 : .48)), hairM, head, 0, .07, -.008); cap.scale.set(.93, 1.08, 1.02);
    if (L.hairStyle === 'bob') { const back = mesh(new THREE.CylinderGeometry(.11, .1, .12, 24, 1, true, Math.PI * .22, Math.PI * 1.56), hairM, head, 0, .02, -.01); back.material.side = THREE.DoubleSide; }
    if (L.hairStyle === 'slick') cap.scale.set(.95, 1.12, 1.05);
  }
  if (L.hijab) {
    const hm = mat(L.hijab, { roughness: .95, side: THREE.DoubleSide });
    const hood = mesh(new THREE.SphereGeometry(.125, 28, 20, Math.PI * .72, Math.PI * 1.56), hm, head, 0, .055, -.005); hood.scale.set(.95, 1.12, 1.02);
    const drape = mesh(new THREE.CylinderGeometry(.11, .2 * t, .2, 24, 1, true), hm, head, 0, -.08, -.005);
    
    
  }
  if (L.cap) {
    const cm = mat(0x141e36, { roughness: .6 });
    mesh(new THREE.CylinderGeometry(.115, .108, .07, 28), cm, head, 0, .155, 0);
    const visor = mesh(new THREE.CylinderGeometry(.11, .11, .01, 28, 1, false, -Math.PI * .5, Math.PI), mat(0x0a0a0c, { roughness: .3 }), head, 0, .125, .02); visor.scale.z = .9;
    mesh(new THREE.BoxGeometry(.2, .012, .012), brass, head, 0, .13, .1);
    mesh(new THREE.SphereGeometry(.017, 10, 8), brass, head, 0, .165, .11).scale.z = .4;
  }

  // ---- props ----
  const handR = arms[1].hand, handL = arms[0].hand;
  if (L.prop === 'bag') { const b = mesh(new THREE.BoxGeometry(.24, .17, .08), mat(0x5a3418, { roughness: .6 }), handR, 0, -.12, 0); mesh(new THREE.TorusGeometry(.04, .008, 6, 12, Math.PI), brass, b, 0, .09, 0); }
  if (L.prop === 'docbag') { const b = mesh(new THREE.BoxGeometry(.26, .16, .12), mat(0x111111, { roughness: .35 }), handR, 0, -.11, 0); mesh(new THREE.BoxGeometry(.26, .015, .125), brass, b, 0, .06, 0); }
  if (L.prop === 'book') mesh(new THREE.BoxGeometry(.16, .22, .03), mat(0x8a2e24), handL, 0, -.08, .03);
  if (L.prop === 'camera') { const cam = mesh(new THREE.BoxGeometry(.14 * t, .09 * t, .07), mat(0x151515, { roughness: .4 }), torso, 0, .36 * t, chestZ + .05); mesh(new THREE.CylinderGeometry(.03, .03, .05, 14), mat(0x2a2a2a, { roughness: .2, metalness: .6 }), cam, 0, 0, .05).rotation.x = Math.PI / 2; }
  if (L.prop === 'punch') mesh(new THREE.BoxGeometry(.03, .1, .02), M.steel, handR, 0, -.06, .02);
  if (L.prop === 'basket') { const bk = mesh(new THREE.CylinderGeometry(.13, .1, .16, 18), mat(0xa77d45, { roughness: 1 }), root, .45, -.36, .05); bk.userData.basket = true; root.userData.basket = bk; }

  root.userData.j = { legs, arms, head, torso, eyes };
  root.userData.jacket = jacket;
  root.userData.target = new THREE.Vector3(); root.userData.vis = 1;
  root.userData.pose = 'stand'; root.userData.walk = 0; root.userData.moving = 0; root.userData.blink = 2 + Math.random() * 3;
  root.userData.placed = false;
  return root;
}

// pose tables: joint angles (radians)
const POSES = {
  stand: { thigh: 0, shin: 0, up: -.05, upZ: .1, fore: -.18, head: 0, lie: 0 },
  sit:   { thigh: -Math.PI / 2, shin: Math.PI / 2 - .05, up: -.25, upZ: .12, fore: -1.05, head: .06, lie: 0 },
  sleep: { thigh: -.75, shin: 1.15, up: -.9, upZ: .05, fore: -1.3, head: -.25, lie: Math.PI / 2 },
};
const people = new THREE.Group(); car.add(people);
for (const p of P) { p.mesh = buildPerson(p); people.add(p.mesh); }

function placeFor(p, t) {
  const [, loc, pose] = stateAt(p, t);
  if (loc === 'off' || loc === 'gone') return null;
  const hipStand = (.85 + .03) * p.tall + .06;
  if (loc[0] === 'c') {
    const i = +loc.slice(1);
    const here = P.filter(q => stateAt(q, t)[1] === loc);
    const slot = here.length > 1 ? here.indexOf(p) : 0;
    if (pose === 'sleep') return { pos: new THREE.Vector3(cx(i) + .02, .69, ZB + .44), pose: 'sleep' };
    return { pos: new THREE.Vector3(cx(i) + (here.length > 1 ? (slot ? .45 : -.45) : -.2), .52, ZB + .4), pose: 'sit' };
  }
  const f = +loc.split(':')[1];
  return { pos: new THREE.Vector3(-L / 2 + VEST + f * (L - VEST * 2) + (f > .9 ? .6 : 0), hipStand, (ZC + ZF) / 2 + .1), pose: 'stand' };
}

// ---------------- testimonies (puzzle 1: ghosts) ----------------
// Each witness's account is drawn as translucent "ghosts": where they say they were, and who they say they saw.
// In the real game this data and the check live on the server; here they are inline for the prototype.
const byId = id => P.find(p => p.id === id);
const WITNESSES = [
  { id: 'hossam', name: 'حسام الدين', color: 0xe0a64a, quote: 'رشدي خرج من الكابينة الساعة ١٢:٤٠ وقال رايح للأستاذ فؤاد يتكلموا، ونمت. صحيت ٢:٤٠ على صوت الباب، لقيت الحاجة فوقية واقفة في الممر.' },
  { id: 'salwa', name: 'د. سلوى حمدي', color: 0xe8607e, quote: 'إديت الأستاذ فؤاد دواه بعد العشا، ونمت من ١١:٣٠ لحد ما صحّوني الساعة ٥ على الجثة.' },
  { id: 'laila', name: 'ليلى رشدي', color: 0x4fd1c5, quote: 'صحيت على صوت الفرملة. بصيت من الستارة: الكمساري عند الباب الورّاني ماسك كشاف، وراجل بمعطف رمادي نازل في الضلمة.' },
  { id: 'fawkia', name: 'الحاجة فوقية', color: 0xa58cff, quote: 'نمت من بدري ومصحيتش غير الصبح. أنا نومي تقيل يا ابني.' },
  { id: 'sabry', name: 'صبري نور', color: 0x6fa8ff, quote: 'الساعة ١:٠٥ وأنا بعدّي شفت الدكتورة بتخبط على كابينة ٤. نمت ١:٣٠، وصحيت الساعة ٥ لقيت الباب مقفول بالترباس من جوه.' },
];
const GHOSTS = [
  { witness: 'hossam', subject: 'hossam', tl: [[0, 'c2', 'sit'], [m(22, 10), 'off'], [m(23, 0), 'c2', 'sit'], [m(23, 30), 'c2', 'sleep'], [m(2, 40), 'c2', 'sit'], [m(2, 45), 'c2', 'sleep'], [m(7, 0), 'c2', 'sit']] },
  { witness: 'hossam', subject: 'rushdi', tl: [[0, 'off'], [m(0, 40), 'k:.3'], [m(0, 43), 'off']] },
  { witness: 'hossam', subject: 'fawkia', tl: [[0, 'off'], [m(2, 38), 'k:.86'], [m(2, 43), 'off']] },
  { witness: 'salwa', subject: 'salwa', tl: [[0, 'c3', 'sit'], [m(22, 10), 'off'], [m(23, 0), 'c3', 'sit'], [m(23, 30), 'c3', 'sleep'], [m(5, 8), 'k:.6'], [m(5, 22), 'c3', 'sit']] },
  { witness: 'laila', subject: 'laila', tl: [[0, 'c5', 'sit'], [m(23, 20), 'c5', 'sleep'], [m(3, 41), 'c5', 'sit'], [m(3, 47), 'c5', 'sleep'], [m(6, 30), 'c5', 'sit']] },
  { witness: 'laila', subject: 'sabry', unknown: 'الكمساري', tl: [[0, 'off'], [m(3, 40), 'k:.93'], [m(3, 44), 'off']] },
  // She only saw a grey coat; it looks like her father's.
  { witness: 'laila', subject: 'rushdi', unknown: 'راجل بمعطف رمادي', tl: [[0, 'off'], [m(3, 40), 'k:.97'], [m(3, 43), 'off']] },
  { witness: 'fawkia', subject: 'fawkia', tl: [[0, 'c6', 'sit'], [m(22, 0), 'c6', 'sleep'], [m(6, 30), 'c6', 'sit']] },
  { witness: 'sabry', subject: 'sabry', tl: [[0, 'k:.12'], [m(21, 20), 'c1', 'sit'], [m(1, 3), 'k:.5'], [m(1, 8), 'c1', 'sit'], [m(1, 30), 'c1', 'sleep'], [m(5, 8), 'k:.58'], [m(5, 25), 'c1', 'sit']] },
  { witness: 'sabry', subject: 'salwa', tl: [[0, 'off'], [m(1, 4), 'k:.55'], [m(1, 8), 'off']] },
];
const shown = new Set(WITNESSES.map(w => w.id));
function labelSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 96; const g = c.getContext('2d');
  g.font = '600 40px "Segoe UI","IBM Plex Sans Arabic",sans-serif'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(620, g.measureText(text).width + 48);
  g.fillStyle = 'rgba(5,7,10,.78)'; g.beginPath(); g.roundRect(320 - w / 2, 14, w, 68, 34); g.fill();
  g.strokeStyle = '#' + new THREE.Color(color).getHexString(); g.lineWidth = 4; g.stroke();
  g.fillStyle = '#f1e6cf'; g.fillText(text, 320, 50);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  s.scale.set(1.5, .225, 1); s.renderOrder = 10; return s;
}
for (const [n, gh] of GHOSTS.entries()) {
  const subj = byId(gh.subject), wit = WITNESSES.find(w => w.id === gh.witness);
  gh.subjectP = subj; gh.w = wit; gh.dx = (n % 3) * .06;
  gh.name = gh.unknown || subj.name;
  const root = buildPerson(subj);
  root.traverse(o => {
    if (!o.isMesh) return;
    const mm = o.material.clone(); mm.transparent = true; mm.opacity = .42; mm.depthWrite = false;
    mm.emissive = new THREE.Color(wit.color); mm.emissiveIntensity = .55; o.material = mm; o.castShadow = false;
    o.userData.ghostMat = mm;
  });
  root.userData.ghost = gh; root.userData.p = null; root.userData.jacket = null;
  const label = labelSprite(`${gh.name} · حسب ${wit.name}`, wit.color); people.add(label);
  gh.mesh = root; gh.label = label; people.add(root);
}
function ghostPlace(gh, t) {
  const [, loc, pose] = stateAt(gh, t);
  if (loc === 'off' || loc === 'gone') return null;
  if (loc[0] === 'c') {
    const i = +loc.slice(1);
    if (pose === 'sleep') return { pos: new THREE.Vector3(cx(i) + .02, .69, ZB + .44), pose: 'sleep' };
    return { pos: new THREE.Vector3(cx(i) - .2 + gh.dx, .52, ZB + .4), pose: 'sit' };
  }
  const f = +loc.split(':')[1];
  return { pos: new THREE.Vector3(-L / 2 + VEST + f * (L - VEST * 2) + (f > .9 ? .6 : 0), .88 * gh.subjectP.tall + .06, (ZC + ZF) / 2 + .1), pose: 'stand' };
}

let mode = 'investigate'; // 'investigate' shows testimonies only; 'truth' shows what really happened (designer view)
const lerpA = (a, b, k) => a + (b - a) * k;
let clockS = 0;
const AISLE_Z = (ZC + ZF) / 2 + .1, WALK = 1.5;
// People walk between places: out of the compartment to the aisle, along it, then in. Big jumps (scrubbing hours) cut instead.
function animateFigure(g, place, dt, seed) {
  const u = g.userData, j = u.j;
  if (!place) u.vis = lerpA(u.vis, 0, Math.min(1, dt * 8));
  else {
    u.vis = lerpA(u.vis, 1, Math.min(1, dt * 8)); u.target.copy(place.pos); u.goal = place.pose;
    if (!u.placed || u.vis < .05) { g.position.copy(u.target); u.pose = place.pose; u.placed = true; }
  }
  const p = g.position, q = u.target, standY = q.y > .8 ? q.y : .88 * (u.p?.tall ?? u.ghost?.subjectP.tall ?? 1) + .06;
  const dx = q.x - p.x, far = Math.hypot(dx, q.z - p.z);
  if (far > 5) { p.copy(q); u.pose = u.goal; }
  let step = new THREE.Vector3();
  if (far > .04 && place) {
    // waypoint: leave the compartment through the aisle when x has to change
    const wp = Math.abs(dx) > .08 && p.z < AISLE_Z - .08 ? new THREE.Vector3(p.x, standY, AISLE_Z) : Math.abs(dx) > .08 ? new THREE.Vector3(q.x, standY, AISLE_Z) : q.clone();
    if (wp !== q) wp.y = standY;
    const d = wp.clone().sub(p); d.y = 0;
    const len = d.length(), mv = Math.min(len, WALK * dt);
    if (len > 1e-4) { step = d.multiplyScalar(mv / len); p.add(step); }
    const atGoal = Math.hypot(q.x - p.x, q.z - p.z) < .05;
    u.pose = atGoal ? u.goal : 'stand';
    p.y = lerpA(p.y, atGoal ? q.y : standY, Math.min(1, dt * 6));
  } else { u.pose = u.goal || u.pose; p.y = lerpA(p.y, q.y, Math.min(1, dt * 6)); }
  const moving = step.lengthSq() > 1e-8 && u.pose === 'stand';
  u.moving = lerpA(u.moving, moving ? 1 : 0, Math.min(1, dt * 8));
  if (moving) { u.walk += step.length() * 7.5; g.rotation.y = lerpA(g.rotation.y, Math.atan2(step.x, step.z), Math.min(1, dt * 10)); }
  else g.rotation.y = lerpA(g.rotation.y, 0, Math.min(1, dt * 5));
  const k = Math.min(1, dt * 6), P0 = POSES[u.pose], w = u.moving, ph = u.walk;
  g.rotation.z = lerpA(g.rotation.z, P0.lie, k);
  for (const [i, leg] of j.legs.entries()) {
    const sw = Math.sin(ph + i * Math.PI) * .5 * w;
    leg.thigh.rotation.x = lerpA(leg.thigh.rotation.x, P0.thigh + sw + (u.pose === 'sit' ? (i ? .04 : -.04) : 0), k * 2);
    leg.shin.rotation.x = lerpA(leg.shin.rotation.x, P0.shin + Math.max(0, Math.sin(ph + i * Math.PI + 1.6)) * .75 * w, k * 2);
  }
  for (const [i, arm] of j.arms.entries()) {
    const s = i ? -1 : 1, sw = -Math.sin(ph + i * Math.PI) * .38 * w;
    arm.upper.rotation.x = lerpA(arm.upper.rotation.x, P0.up + sw, k * 2); arm.upper.rotation.z = lerpA(arm.upper.rotation.z, s * -P0.upZ, k); arm.fore.rotation.x = lerpA(arm.fore.rotation.x, P0.fore - .15 * w, k);
  }
  const breathe = reduced ? 0 : Math.sin(clockS * 1.6 + seed * 9) * .012;
  j.torso.scale.set(1 + breathe * .6, 1, 1 + breathe);
  j.torso.position.y = Math.abs(Math.sin(ph)) * .025 * w;
  j.torso.rotation.y = Math.sin(ph) * .08 * w;
  j.head.rotation.x = lerpA(j.head.rotation.x, P0.head, k);
  j.head.rotation.y = reduced || u.pose === 'sleep' || w > .3 ? 0 : Math.sin(clockS * .35 + seed * 20) * .18;
  // eyes: closed when asleep, a blink now and then
  u.blink -= dt; if (u.blink < 0) u.blink = 2.5 + Math.random() * 3.5;
  const open = u.pose === 'sleep' ? .1 : u.blink < .12 ? .15 : 1;
  for (const e of j.eyes) e.scale.y = lerpA(e.scale.y, open, Math.min(1, dt * 25));
  if (u.basket) u.basket.visible = u.pose === 'sit' && w < .1;
  g.scale.setScalar(Math.max(.001, u.vis)); g.visible = u.vis > .02;
}
function updatePeople(dt) {
  clockS += dt;
  // 2:42 Fouad puts on Rushdi's grey coat; by 3:00 Rushdi lies in Fouad's pyjamas.
  byId('fouad').mesh.userData.jacket.color.setHex(T >= m(2, 42) ? 0x7c828a : 0x6b4a2e);
  byId('rushdi').mesh.userData.jacket.color.setHex(T >= m(3, 0) ? 0x8a9bb0 : 0x7c828a);
  for (const p of P) {
    animateFigure(p.mesh, mode === 'truth' ? placeFor(p, T) : null, dt, p.tall);
    p.mesh.userData.jacket.emissiveIntensity = selected === p ? .04 : 0;
  }
  for (const [n, gh] of GHOSTS.entries()) {
    const on = mode === 'investigate' && shown.has(gh.witness);
    const place = on ? ghostPlace(gh, T) : null;
    animateFigure(gh.mesh, place, dt, n + 1);
    const pulse = selected === gh ? .95 : .55;
    gh.mesh.traverse(o => { if (o.userData.ghostMat) { o.userData.ghostMat.emissiveIntensity = pulse; o.userData.ghostMat.opacity = selected === gh ? .6 : .42; } });
    const g = gh.mesh, lying = g.userData.pose === 'sleep';
    gh.label.position.set(g.position.x + (lying ? -.3 : 0), g.position.y + (lying ? .45 : g.userData.pose === 'sit' ? .95 : 1.1) * gh.subjectP.tall, g.position.z + .1);
    gh.label.visible = g.visible && g.userData.vis > .6;
  }
  const placed = [];
  for (const gh of GHOSTS) {
    if (!gh.label.visible) continue;
    for (let k = 0; k < 4; k++) {
      lv.copy(gh.label.position).project(camera); lv2.copy(gh.label.position); lv2.y += .225; lv2.project(camera);
      const W = root.clientWidth, Hh = root.clientHeight; const x = lv.x * W / 2, y = lv.y * Hh / 2, hgt = Math.abs(lv2.y - lv.y) * Hh / 2, wid = hgt * 6.2;
      if (!placed.some(p => Math.abs(p.x - x) < (p.w + wid) / 2 && Math.abs(p.y - y) < (p.h + hgt) / 2)) { placed.push({ x, y, w: wid, h: hgt }); break; }
      gh.label.position.y += .26;
    }
  }
}
const lv = new THREE.Vector3(), lv2 = new THREE.Vector3();

// ---------------- post-processing ----------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .55, .6, .82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------- state & render ----------------
let T = 0, selected = null, last = performance.now();
const mouse = new THREE.Vector2(0, 0), parallax = new THREE.Vector2(0, 0);
const camTarget = new THREE.Vector3(-2.1, 1.2, -.3), camPos = new THREE.Vector3(0, 1.55, 11.6);
const camLook = camTarget.clone(), camNow = camPos.clone();
const lerp = (a, b, f) => a + (b - a) * f;
const cA = new THREE.Color(), cB = new THREE.Color();

let sheetPx = 0;
on(window, 'sheet', e => { sheetPx = e.detail; resize(); });
function resize() {
  const w = root.clientWidth || 1, h = root.clientHeight || 1; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h);
  camera.aspect = w / h;
  if (sheetPx > 0) camera.setViewOffset(w, h, 0, sheetPx / 2, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  camPos.z = Math.max(13.5, 14.2 * (1.78 / camera.aspect));
}
on(window, 'resize', resize); const ro = new ResizeObserver(resize); ro.observe(root); resize();

function updateWorld(dt) {
  const km = kmAt(T), off = km * S;
  const dawn = THREE.MathUtils.clamp((T - m(5, 40)) / 60, 0, 1), day = THREE.MathUtils.clamp((T - m(6, 40)) / 70, 0, 1);
  // sky & lights
  cA.set(0x060c1e).lerp(new THREE.Color(0x34507e), dawn).lerp(new THREE.Color(0x76a9d6), day);
  cB.set(0x1b2b4c).lerp(new THREE.Color(0xe09a6c), dawn).lerp(new THREE.Color(0xe9d7b2), day);
  skyMat.uniforms.top.value.copy(cA); skyMat.uniforms.bottom.value.copy(cB);
  scene.fog.color.copy(cB).multiplyScalar(.55);
  stars.material.opacity = 1 - dawn; moon.visible = moonHalo.visible = dawn < .9;
  hemi.intensity = lerp(.35, 1.6, day); hemi.color.set(day > 0 ? 0xbdd4ff : 0x3a4a78);
  sky.intensity = lerp(.55, 2.6, day); sky.color.set(day > .5 ? 0xffe4bf : 0x8aa4ff);
  silhouette.color.set(0x05080a).lerp(new THREE.Color(0x3a3a2c), day);
  renderer.toneMappingExposure = lerp(1.05, .9, day);
  // scenery layers move with the train (parallax by depth)
  for (const ly of layers) for (const o of ly.items) { let x = (o.userData.base - off * ly.par) % ly.span; if (x < 0) x += ly.span; o.position.x = x - ly.span / 2; }
  // sleepers under the track
  const tmp = new THREE.Object3D();
  for (let i = 0; i < 220; i++) { let x = (i * .9 - off) % 198; if (x < 0) x += 198; tmp.position.set(x - 99, -1.16, (ZB + ZF) / 2); tmp.updateMatrix(); sleepers.setMatrixAt(i, tmp.matrix); }
  sleepers.instanceMatrix.needsUpdate = true;
  // station
  let near = stations[0], best = 1e9; for (const s of stations) { const d = Math.abs(s[0] - km); if (d < best) { best = d; near = s; } }
  station.position.x = (near[0] - km) * S; station.visible = Math.abs(station.position.x) < 90; if (station.visible) drawSign(near[1]);
  if (station.visible) drawClock(T);
  updateKmPosts(km);
  // signal
  signal.position.x = (SIGNAL - km) * S + 1.6;
  signal.visible = Math.abs(signal.position.x) < 90;
  const isRed = false; // the stop at km 468 was the emergency brake, not the signal
  redMat.emissiveIntensity = isRed ? 6 : 0; greenMat.emissiveIntensity = isRed ? 0 : 3; redLight.intensity = isRed ? 9 : 0;
  // wheels roll with distance
  for (const w of wheels) w.rotation.y = -off / .42;
  // compartments
  for (let i = 1; i <= N; i++) {
    const c = comps[i]; const occ = P.filter(p => stateAt(p, T)[1] === 'c' + i);
    const awake = occ.some(p => stateAt(p, T)[2] === 'sit');
    c.level = lerp(c.level, awake ? 1 : 0, Math.min(1, dt * 6));
    c.light.intensity = c.level * 7; c.bulbMat.emissiveIntensity = c.level * 4;
    const down = !awake && occ.length > 0 && day < .5;
    c.blindLevel = lerp(c.blindLevel, down ? .62 : .001, Math.min(1, dt * 5)); c.blind.scale.y = Math.max(.001, c.blindLevel * WH);
  }
  for (const pl of corridorLights) pl.intensity = lerp(2.2, .2, day);
  updatePeople(dt);
}

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (playing) { T = Math.min(playEnd, T + dt * playSpeed); range.value = T; if (T >= playEnd) { stopPlay(); const d = playDone; playDone = null; playEnd = 715; playSpeed = 9; d && d(); } syncHud(); }
  updateWorld(dt);
  // camera: follow the selected person, with gentle pointer parallax
  if (!reduced) parallax.lerp(mouse, Math.min(1, dt * 3));
  const sel = selected && selected.mesh.visible ? selected.mesh.position : null;
  const tgt = sel ? new THREE.Vector3(sel.x, 1.0, sel.z - .4) : camTarget;
  const pos = sel ? new THREE.Vector3(sel.x + parallax.x * .6, 1.7 + parallax.y * .3, 5.6) : new THREE.Vector3(camTarget.x + parallax.x * 1.6, camPos.y + parallax.y * .5, camPos.z);
  camNow.lerp(pos, Math.min(1, dt * 2.2)); camLook.lerp(tgt, Math.min(1, dt * 2.6));
  camera.position.copy(camNow); camera.lookAt(camLook);
  composer.render();
  raf = requestAnimationFrame(frame);
}

// ---------------- HUD ----------------
const range = root.querySelector('#time'), clock = root.querySelector('#clock'), where = root.querySelector('#where'), card = root.querySelector('#card');
function syncHud() {
  clock.textContent = fmt(T); const [txt, alert] = whereAt(T); where.textContent = txt; where.classList.toggle('alert', alert);
  if (selected && selected.w) {
    const gh = selected;
    card.innerHTML = '<h3>' + gh.name + '</h3><div class="role">حسب شهادة ' + gh.w.name + '</div><p>' + gh.w.quote + '</p><p>الساعة ' + fmt(T) + '</p>' + (api.pinEnabled ? '<button type="button" class="pin" id="pin">ثبّت التناقض هنا</button><p class="msg" id="msg"></p>' : '');
    card.classList.add('on');
  } else if (selected) {
    const s = stateAt(selected, T); const place = s[1] === 'gone' ? 'مش موجود في القطر' : s[1] === 'off' ? 'برّه العربة (عربة الأكل أو الرصيف)' : s[1][0] === 'k' ? 'واقف في الممر' : s[2] === 'sleep' ? 'نايم في كابينته' : 'قاعد في كابينته';
    card.innerHTML = `<h3>${selected.name}</h3><div class="role">${selected.role}</div><p>${selected.note}</p><p>الساعة ${fmt(T)}: ${place}.</p>`; card.classList.add('on');
  } else card.classList.remove('on');
}
range.addEventListener('input', () => { T = +range.value; syncHud(); });
// Exact minutes are hard to hit by dragging on a tablet.
for (const [id, d] of [['step-back', -1], ['step-fwd', 1]]) root.querySelector('#' + id).addEventListener('click', () => { T = Math.max(0, Math.min(715, Math.round(T) + d)); range.value = T; syncHud(); });
const marks = root.querySelector('#marks');
const addMark = (t, label, cls = '') => { const d = document.createElement('div'); d.className = 'mark ' + cls; d.style.left = (t / 715 * 100) + '%'; d.textContent = label; marks.appendChild(d); };
[[0,'رمسيس'],[m(22,49),'بني سويف'],[m(0,21),'المنيا'],[m(2,8),'أسيوط'],[m(4,5),'سوهاج'],[m(6,2),'قنا'],[m(6,54),'الأقصر'],[m(8,50),'أسوان']].forEach(([t, l]) => addMark(t, l));

const playBtn = root.querySelector('#play'); let playing = false;
const stopPlay = () => { playing = false; playBtn.textContent = 'تشغيل الليلة'; };
playBtn.addEventListener('click', () => { if (playing) return stopPlay(); if (T >= 715) T = 0; playing = true; playBtn.textContent = 'إيقاف'; });

// picking
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
on(window, 'pointermove', e => { const r = root.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width - .5) * 2, -((e.clientY - r.top) / r.height - .5) * 2); });
canvas.addEventListener('click', e => {
  const r = root.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(people.children, true)[0];
  let g = hit?.object; while (g && !g.userData.p && !g.userData.ghost) g = g.parent;
  const pick = g ? (g.userData.ghost || g.userData.p) : null;
  selected = pick && selected !== pick ? pick : null; syncHud();
});
on(window, 'keydown', e => { if (e.key === 'Escape') { selected = null; syncHud(); } });

// ---------------- case API (used by case.js) ----------------
let playSpeed = 9, playEnd = 715, playDone = null;
const api = {
  m, fmt, WITNESSES, shown, P,
  get T() { return T; },
  setT(t) { T = t; range.value = t; syncHud(); },
  setMode(x) { mode = x; selected = null; syncHud(); },
  follow(id) { selected = id ? P.find(p => p.id === id) : null; syncHud(); },
  pinEnabled: false, onPin: null,
  play(from, to, speed, done) { T = from; playSpeed = speed; playEnd = to; playDone = done; playing = true; playBtn.textContent = 'إيقاف'; },
  refreshGhostList() { if (selected?.w && !shown.has(selected.w.id)) { selected = null; syncHud(); } },
};
const baseStop = stopPlay;
card.addEventListener('click', e => {
  if (e.target.id !== 'pin' || !selected?.w || !api.onPin) return;
  const msg = api.onPin(selected, T);
  const el = root.querySelector('#msg'); if (el && msg) el.textContent = msg;
});
window.__train = { api, set: t => api.setT(t), ghost: n => { selected = GHOSTS[n]; syncHud(); } };
syncHud();
let raf = requestAnimationFrame(frame);
return {
  api,
  dispose() {
    cancelAnimationFrame(raf); ro.disconnect();
    for (const [t, ev, fn] of offs) t.removeEventListener(ev, fn);
    composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss();
    delete window.__train;
  },
};
}
