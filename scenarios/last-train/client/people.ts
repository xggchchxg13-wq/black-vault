// @ts-nocheck: the passengers of the sleeper car, built from code (no model files).
// Each person is a jointed figure: sculpted head with a painted face, lofted torso in painted clothes,
// rounded limbs that meet cleanly at the joints, real hands and shoes, and hair or a head scarf.
// The joint names and the pose table match what scene.ts animates.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hasRig, upgradePerson, setLeg } from './rigged.ts';

/** Hip height when standing, per unit of p.tall. */
export const LEG = .925;

/** Joint angles (radians) per pose. lean tilts the torso back, wrist turns the palms down. */
export const POSES = {
  stand: { thigh: 0, shin: 0, up: -.04, upZ: .1, fore: -.16, head: 0, lie: 0, lean: 0, wrist: 0 },
  sit: { thigh: -1.47, shin: 1.4, up: -.3, upZ: -.12, fore: -.95, head: .05, lie: 0, lean: -.08, wrist: 1 },
  // on the side: the arm underneath tucks forward towards the pillow, the top arm rests along the body
  sleep: { thigh: -1.3, shin: 1.6, up: -1.2, upZ: .05, fore: -1.5, head: -.1, lie: Math.PI / 2, lean: .1, wrist: 0, arms: [{ up: -1.1, upZ: .2, fore: -2.1 }, { up: -.45, upZ: -.1, fore: -.7 }] },
};

// ---------------- who looks like what ----------------
// face: width, jaw (narrowing), nose, brow, cheek, lips, chin, age (0 young .. 1 old).
const LOOK = {
  fouad: {
    skin: 0xc39470, build: 1, face: { width: 1.03, jaw: .9, nose: 1.1, brow: 1.1, cheek: .9, lips: .9, chin: 1, age: .6 },
    hair: { style: 'short', color: 0x8e8c88, thin: .45, recede: .05 }, brows: 0x6e6a64, moustache: 0x8a8782, glasses: 0xb8b8b8,
    suit: { jacket: 0x6b4a2e, shirt: 0xe9e3d3, tie: 0x1f2a44, kind: 'suit' }, coat: .5, pants: 0x3a2c20, shoe: 0x2a1a10, watch: 0xd6b25e,
  },
  rushdi: {
    skin: 0xc8976f, build: .45, face: { width: 1, jaw: .86, nose: 1.05, brow: 1.05, cheek: .95, lips: .9, chin: .95, age: .55 },
    hair: { style: 'short', color: 0x96948f, thin: .3, recede: .04 }, brows: 0x75716b, moustache: 0x8f8c86, glasses: 0x2a2420,
    suit: { jacket: 0x7c828a, shirt: 0xe9e3d3, tie: 0x6b1f1f, kind: 'suit' }, coat: .5, pants: 0x4a3a2c, shoe: 0x2a1a10, prop: 'bag',
  },
  hossam: {
    skin: 0xcf9f78, build: 0, face: { width: .96, jaw: .9, nose: 1, brow: 1.15, cheek: 1, lips: 1, chin: 1.1, age: .05 },
    hair: { style: 'slick', color: 0x17120f }, brows: 0x1a1410, stubble: 1,
    suit: { jacket: 0x3d4a3a, shirt: 0xf2eee4, kind: 'open', strap: 1 }, coat: .14, pants: 0x2e2a26, shoe: 0x3a2414, prop: 'camera',
  },
  salwa: {
    skin: 0xc48d66, female: 1, build: .2, face: { width: .93, jaw: .8, nose: .85, brow: .8, cheek: 1.1, lips: 1.1, chin: .8, age: .35 },
    hair: { style: 'bob', color: 0x2a1d18 }, brows: 0x2a1d18, lip: 0x9a4a46, earrings: 1,
    suit: { jacket: 0x7a2633, shirt: 0xeadfc8, kind: 'blouse' }, skirt: { color: 0x5e1d28, len: .5 }, legs: 0xa77656, pants: 0x5e1d28, shoe: 0x1a1414, prop: 'docbag',
  },
  laila: {
    skin: 0xd2a57d, female: 1, build: 0, face: { width: .92, jaw: .8, nose: .8, brow: .8, cheek: 1.15, lips: 1, chin: .8, age: 0 },
    hijab: { color: 0x2f7a78, len: .25 }, brows: 0x2a1d16, lip: 0xa8645a,
    suit: { jacket: 0x3e5f86, shirt: 0xd8cfc0, kind: 'cardigan' }, skirt: { color: 0x3d3530, len: .9 }, pants: 0x3d3530, shoe: 0x3a2a22, prop: 'book',
  },
  fawkia: {
    skin: 0x8a5a3c, female: 1, build: .6, face: { width: 1, jaw: .84, nose: 1.05, brow: .95, cheek: .95, lips: .85, chin: .9, age: 1 },
    hijab: { color: 0xeee8d8, len: .55 }, brows: 0x5a5450, lip: 0x6e3f33,
    suit: { jacket: 0x1c1a1f, shirt: 0x1c1a1f, kind: 'galabeya' }, skirt: { color: 0x1c1a1f, len: .9 }, pants: 0x1c1a1f, shoe: 0x241a14, watch: 0xc9a85e, prop: 'basket',
  },
  sabry: {
    skin: 0xb98763, build: .7, face: { width: 1.04, jaw: .9, nose: 1.15, brow: 1.1, cheek: .9, lips: .9, chin: 1, age: .75 },
    hair: { style: 'short', color: 0x8d8b86, thin: .2, recede: .02 }, brows: 0x6c6862, moustache: 0x99958f, cap: 1,
    suit: { jacket: 0x1d2b4a, shirt: 0xe8e2d2, tie: 0x10182c, kind: 'uniform' }, coat: .16, pants: 0x1a2440, shoe: 0x0e0e10, prop: 'punch',
  },
};

// ---------------- small math ----------------
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const G = (dx, sx, dy, sy) => Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy));
const hex = c => '#' + new THREE.Color(c).getHexString();
const shade = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); return '#' + o.getHexString(); };
const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const seedOf = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// ---------------- shared textures ----------------
let clothNormal = null;
/** A fine woven-fabric normal map, shared by every garment. */
function fabricNormal() {
  if (clothNormal) return clothNormal;
  const n = 128, hgt = new Float32Array(n * n), r = rng(11);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const warp = Math.sin(x * Math.PI / 2) * .5 + .5, weft = Math.sin(y * Math.PI / 2) * .5 + .5;
    hgt[y * n + x] = ((x + y) % 4 < 2 ? warp : weft) * .6 + r() * .4;
  }
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const h = (xx, yy) => hgt[((yy + n) % n) * n + ((xx + n) % n)];
    const dx = (h(x + 1, y) - h(x - 1, y)) * 1.2, dy = (h(x, y + 1) - h(x, y - 1)) * 1.2;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * .5 + .5) * 255; img.data[i + 1] = (dy / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  clothNormal = new THREE.CanvasTexture(c); clothNormal.wrapS = clothNormal.wrapT = THREE.RepeatWrapping; clothNormal.repeat.set(10, 10);
  return clothNormal;
}
const canvasTexture = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const fabric = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, normalMap: fabricNormal(), normalScale: new THREE.Vector2(.35, .35), ...o });

// ---------------- geometry builders ----------------
/** A body shell from horizontal rings (half width w, front depth df, back depth db). u=0 is the back, u=.5 the front. */
function loft(rings, seg = 36, { capBottom = true, capTop = true, sq = 2.4 } = {}) {
  const pos = [], uv = [], idx = [], row = seg + 1;
  const y0 = rings[0].y, span = rings[rings.length - 1].y - y0 || 1;
  for (const r of rings) {
    const e = 2 / (r.sq ?? sq);
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, th = u * Math.PI * 2, s = Math.sin(th), c = -Math.cos(th);
      const x = r.w * Math.sign(s) * Math.abs(s) ** e, d = c > 0 ? r.df : r.db;
      pos.push(x + (r.x ?? 0), r.y, d * Math.sign(c) * Math.abs(c) ** e + (r.z ?? 0)); uv.push(u, (r.y - y0) / span);
    }
  }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * row + i, b = a + 1, c = a + row, d = c + 1; idx.push(a, c, b, b, c, d); }
  const cap = (k, top) => {
    const r = rings[k], ci = pos.length / 3; pos.push(r.x ?? 0, r.y, r.z ?? 0); uv.push(.5, top ? 1 : 0);
    for (let i = 0; i < seg; i++) { const a = k * row + i; top ? idx.push(ci, a + 1, a) : idx.push(ci, a, a + 1); }
  };
  if (capBottom) cap(0, false);
  if (capTop) cap(rings.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return outward(g, Math.floor(rings.length / 2) * row + Math.round(seg / 2), 2);
}
/** Make sure the normal at vertex `i` points along +axis (z=2): flips the winding if it doesn't. */
function outward(g, i, axis) {
  g.computeVertexNormals();
  if (g.attributes.normal.array[i * 3 + axis] < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
  return g;
}
/** A rounded limb hanging from its joint: radius r1 at the joint, r2 at the far end, length len, optional muscle bulge. */
function limbGeo(r1, r2, len, bulge = 0, at = .35, depth = 1) {
  const pts = [], n = 6;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r2 * Math.cos(a)), -len + r2 * Math.sin(a))); }
  for (let i = 1; i < 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(lerp(r2, r1, t) + bulge * Math.exp(-(((t - (1 - at)) / .22) ** 2)), -len * (1 - t))); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.cos(a)), r1 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(pts, 20); g.scale(1, 1, depth); return g;
}
/** A profile turned around Y between two angles; phi 0 is the front. */
const latheGeo = (pts, seg, phiStart = 0, phiLen = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLen);

// ---------------- the head ----------------
// Built in head units: a sphere of radius .5 (crown to chin about 1), face towards +z, then scaled down.
const HEAD = .225;
function deformHead(x, y, z, F, plain = false) {
  // A sphere's lower front recedes; a face doesn't. The front is pushed out along a face profile
  // (flat-ish from brow to chin), the back of the skull is fuller and tapers into the neck.
  let X = x * .72 * F.width, Y = y, Z = z * (z > 0 ? .88 : .9);
  if (z > 0) Z += .16 * Math.exp(-(((y + .42) / .09) ** 2) / 2) * ss(0, .12, z) * Math.exp(-(x * x) / (2 * .3 * .3)); // jaw and chin come forward
  if (z < 0) Z *= 1 + .1 * ss(-.2, .3, y);              // back of the skull
  const t = ss(.02, -.42, y);                           // jaw narrows towards the chin
  X *= lerp(1, F.jaw, t);
  if (z < 0) Z *= lerp(1, .6, t);
  if (plain) return [X, Y, Z];
  const wf = ss(.16, .42, z), ax = Math.abs(x);
  Z -= .034 * wf * G(ax - .165, .055, y - .04, .042);                       // eye sockets
  Z += .022 * wf * G(ax - .15, .1, y - .128, .03) * F.brow;                  // brow ridge
  const nb = y > -.135 ? .1 * Math.pow(ss(.08, -.135, y), 1.25) : .1 * Math.exp(-(((y + .135) / .034) ** 2));
  const nsx = .025 + .03 * ss(-.05, -.15, y);
  Z += wf * nb * F.nose * Math.exp(-(x * x) / (2 * nsx * nsx));              // nose
  Z += wf * .018 * G(ax - .048, .02, y + .15, .02) * F.nose;                 // nostril wings
  Z += .016 * wf * G(ax - .19, .06, y + .05, .05) * F.cheek;                 // cheekbones
  X += Math.sign(x) * .012 * G(ax - .36, .06, y + .02, .08) * F.cheek * ss(-.1, .2, z);
  Z += .019 * wf * G(x, .07, y + .232, .028) * F.lips;                       // lips
  Z -= .008 * wf * G(x, .062, y + .232, .006);                               // where the lips meet
  Z -= .005 * wf * G(x, .1, y + .3, .02);                                    // under the lower lip
  Z += .022 * wf * G(x, .075, y + .4, .05) * F.chin;                         // chin
  Z += .01 * wf * G(ax - .21, .06, y + .2, .06) * F.age;                     // cheeks sag a little with age
  return [X, Y, Z];
}
const geoCache = new Map();
function headGeo(id, F, plain = false, k = 1) {
  const key = id + (plain ? ':shell' + k : '');
  if (geoCache.has(key)) return geoCache.get(key);
  const g = new THREE.SphereGeometry(.5, plain ? 48 : 96, plain ? 36 : 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = deformHead(p.getX(i), p.getY(i), p.getZ(i), F, plain);
    const lift = plain ? k + .03 * Math.max(0, p.getY(i) / .5) : 1;
    p.setXYZ(i, x * lift, y * lift, z * lift);
  }
  g.computeVertexNormals(); geoCache.set(key, g); return g;
}
/** Where a point of the undeformed sphere (front side) ends up on the face. */
const surf = (x, y, F) => new THREE.Vector3(...deformHead(x, y, Math.sqrt(Math.max(0, .25 - x * x - y * y)), F));
/** Canvas position of an undeformed sphere point (x, y, z) on an equirectangular texture of size w×h. */
function uvOf(x, y, w, h, back = false) {
  const z = Math.sqrt(Math.max(0, .25 - x * x - y * y)) * (back ? -1 : 1);
  const th = Math.acos(Math.max(-1, Math.min(1, y / .5)));
  let phi = Math.atan2(z, -x); if (phi < 0) phi += Math.PI * 2;
  return [phi / (Math.PI * 2) * w, th / Math.PI * h];
}
/** The undeformed sphere direction for a texture pixel. */
function dirOf(px, py, w, h) {
  const phi = px / w * Math.PI * 2, th = py / h * Math.PI;
  return [-.5 * Math.cos(phi) * Math.sin(th), .5 * Math.cos(th), .5 * Math.sin(phi) * Math.sin(th)];
}

function paintFace(id, L) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), F = L.face, r = rng(seedOf(id)), at = (x, y) => uvOf(x, y, W, H);
  g.fillStyle = hex(L.skin); g.fillRect(0, 0, W, H);
  // mottled skin and warmth
  for (let k = 0; k < 2600; k++) { const x = r() * W, y = r() * H, s = 2 + r() * 9; g.fillStyle = `rgba(${r() > .5 ? '120,60,40' : '255,230,210'},${.025 + r() * .03})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  const blob = (x, y, rx, ry, color, a) => { const [px, py] = at(x, y); const gr = g.createRadialGradient(px, py, 0, px, py, rx); gr.addColorStop(0, `rgba(${color},${a})`); gr.addColorStop(1, `rgba(${color},0)`); g.save(); g.translate(px, py); g.scale(1, ry / rx); g.translate(-px, -py); g.fillStyle = gr; g.fillRect(px - rx, py - rx, rx * 2, rx * 2); g.restore(); };
  for (const s of [-1, 1]) {
    blob(s * .2, -.08, 46, 34, L.female ? '190,70,60' : '170,70,50', L.female ? .22 : .14);   // cheeks
    blob(s * .165, .04, 30, 14, '70,35,25', .1 + F.age * .08);                                 // around the eyes
    blob(s * .165, .08, 24, 6, '60,30,20', .12);
    blob(s * .045, -.06, 8, 34, '110,55,40', .16);                                           // sides of the nose
    blob(s * .028, -.158, 6, 4, '60,25,18', .25);                                            // nostrils
  }
  blob(0, -.06, 26, 40, '150,80,60', .06);
  blob(0, -.02, 6, 30, '255,225,200', .1);                                                     // light on the bridge                                                     // nose
  const line = (pts, width, color) => { g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = at(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); };
  // age lines
  if (F.age > .3) {
    const a = (F.age - .3) / .7;
    for (const s of [-1, 1]) {
      line([[s * .058, -.15], [s * .085, -.2], [s * .095, -.25]], 3, `rgba(80,40,28,${.18 + a * .25})`);                       // nose to mouth
      for (let k = 0; k < 3; k++) line([[s * .25, .06 - k * .025], [s * .29, .075 - k * .03]], 1.6, `rgba(80,40,28,${.1 + a * .18})`); // crow's feet
    }
    for (let k = 0; k < 3; k++) line([[-.12, .24 + k * .04], [0, .25 + k * .04], [.12, .24 + k * .04]], 1.6, `rgba(80,40,28,${.06 + a * .14})`); // forehead
  }
  // stubble and shaved beard shadow
  if (L.stubble) {
    const dens = L.stubble ? 1 : .25;
    for (let k = 0; k < 26000 * dens; k++) {
      const px = W * (.12 + r() * .26), py = H * (.55 + r() * .45), [x, y, z] = dirOf(px, py, W, H);
      if (z < .05 || r() > Math.sin(py / H * Math.PI)) continue;
      if (y > -.13 || (Math.abs(x) < .075 && y > -.215)) continue;                 // not on the nose or lip line
      if (x * x / .13 + (y + .22) ** 2 / .1 > 1) continue;
      g.fillStyle = `rgba(30,20,15,${.1 * r()})`; g.fillRect(px, py, 1.2, 1.2);
    }
  }
  // lips
  const lip = L.lip ?? shade(L.skin, .72);
  const lipShape = (y0, h, up) => { g.beginPath(); for (let k = 0; k <= 24; k++) { const x = -.066 + k / 24 * .132, bow = up ? .004 * Math.cos(x / .066 * Math.PI * 1.5) : 0, y = y0 + (up ? 1 : -1) * h * Math.sin(Math.PI * (k / 24)) + bow; const [px, py] = at(x, y); k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };
  g.fillStyle = typeof lip === 'string' ? lip : hex(lip);
  lipShape(-.232, .016, true); g.fill(); lipShape(-.232, .022, false); g.fill();
  line([[-.068, -.232], [-.03, -.234], [0, -.231], [.03, -.234], [.068, -.232]], 2.2, 'rgba(50,20,15,.55)');
  // eyebrows: many short hairs along an arch
  for (const s of [-1, 1]) for (let k = 0; k < 160; k++) {
    const t = r(), x = s * lerp(.07, .25, t), y = .135 + .028 * Math.sin(t * Math.PI * .9) - t * .01 + (r() - .5) * (.018 - t * .01) * (F.brow > 1 ? 1.3 : 1);
    const [px, py] = at(x, y); g.strokeStyle = hex(L.brows); g.globalAlpha = .55 + r() * .4; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * (3 + r() * 3) * -1, py - 2 - r() * 2); g.stroke();
  }
  g.globalAlpha = 1;
  if (L.moustache) for (let k = 0; k < 900; k++) { const x = (r() - .5) * .17, y = -.205 + (r() - .5) * .03 - Math.abs(x) * .15; const [px, py] = at(x, y); g.fillStyle = hex(L.moustache); g.globalAlpha = .5 + r() * .5; g.fillRect(px, py, 1.5, 3); }
  g.globalAlpha = 1;
  return canvasTexture(c);
}

function paintEye() {
  const W = 128, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#d9cdbd'; g.fillRect(0, 0, W, H);
  const cx = W * .25, cy = H * .5, R = 14;
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, '#080504'); gr.addColorStop(.36, '#080504'); gr.addColorStop(.42, '#5a3a20'); gr.addColorStop(.85, '#2e1b0e'); gr.addColorStop(.95, '#1a0f08'); gr.addColorStop(1, 'rgba(217,205,189,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(cx - 4, cy - 4, 2, 0, 7); g.fill();   // catch light
  const top = g.createLinearGradient(0, 0, 0, H * .5); top.addColorStop(0, 'rgba(60,30,20,.6)'); top.addColorStop(.7, 'rgba(60,30,20,.15)'); top.addColorStop(1, 'rgba(60,30,20,0)'); g.fillStyle = top; g.fillRect(0, 0, W, H * .5);
  return canvasTexture(c);
}
let eyeTex = null;

/** Hair, a head scarf or nothing, painted on a shell around the skull. Alpha cut = where there is hair. */
function paintShell(id, L) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const img = g.createImageData(W, H), r = rng(seedOf(id + 'hair')), hj = L.hijab, hs = L.hair;
  const base = new THREE.Color(hj ? hj.color : hs.color);
  const strand = new Float32Array(W); for (let i = 0; i < W; i++) strand[i] = r();
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const [x, y, z] = dirOf(px + .5, py + .5, W, H), a = Math.atan2(x, z), f = Math.cos(a), i = (py * W + px) * 4;
    let on = false, k = 1;
    if (hj) {
      on = !(z > 0 && (x / .3) ** 2 + ((y + .1) / .34) ** 2 < 1);
      k = .9 + .1 * Math.sin(a * 9 + y * 14) + (r() - .5) * .04;                    // soft folds
    } else {
      const aa = Math.abs(a);
      let line = f > 0 ? lerp(-.02, .29 + (hs.recede ?? 0), f ** 1.3) : lerp(-.02, -.27, (-f) ** .8);
      line += .05 * G(aa - .55, .15, 0, 1) * (hs.recede ? 1.6 : .6);                // temples
      if (hs.style === 'slick') line -= .015 * f;
      line += .14 * Math.exp(-(((aa - 1.62) / .2) ** 2));                            // up and over the ear
      line -= .2 * Math.exp(-(((aa - 1.3) / .09) ** 2));                             // sideburns
      on = y > line;
      if (hs.style === 'bob') { on = z < .3 ? y > -.36 : y > .2 - .12 * ss(-.2, .3, x) - .1 * ss(.25, .45, Math.abs(x)); if (z > 0 && Math.abs(x) < .28 && y < .1 && y > -.36 && z > .25) on = false; }
      if (on && hs.thin && y > .28 && f > -.3) on = r() > hs.thin * ss(.28, .42, y);
      if (hs.style === 'slick' && Math.abs(a + .45) < .025 && y > .25) k = .55;    // the parting
      const s = strand[Math.floor(px / (hs.style === 'slick' ? 1 : 2))];
      k *= .72 + .5 * s + (r() - .5) * .12;
      if (hs.thin !== undefined) k *= s > .82 ? 1.35 : 1;                            // grey has white strands
    }
    img.data[i] = Math.min(255, base.r * 255 * k * 1.0); img.data[i + 1] = Math.min(255, base.g * 255 * k); img.data[i + 2] = Math.min(255, base.b * 255 * k); img.data[i + 3] = on ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  const t = canvasTexture(c); t.colorSpace = THREE.LinearSRGBColorSpace; return t;
}

// ---------------- clothes painted on the torso ----------------
// Torso loft spans y from -.13 (hem) to .59 (neck); canvas x 256 is the chest centre.
const TY0 = -.13, TY1 = .59, cy = y => (1 - (y - TY0) / (TY1 - TY0)) * 256;
function paintTorso(L, jacketColor) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), s = L.suit, r = rng(7);
  g.fillStyle = hex(jacketColor); g.fillRect(0, 0, W, H);
  for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(${r() > .5 ? '0,0,0' : '255,255,255'},${.02 + r() * .025})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 4 + r() * 10); }
  const dark = shade(jacketColor, .62), mid = shade(jacketColor, .8);
  g.strokeStyle = dark; g.lineWidth = 2;
  for (const x of [128, 384]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }   // side seams
  const vee = (bottom, top, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(256 - top, cy(.6)); g.lineTo(256 + top, cy(.6)); g.lineTo(256, cy(bottom)); g.closePath(); g.fill(); };
  if (s.kind === 'suit' || s.kind === 'uniform') {
    vee(s.kind === 'uniform' ? .4 : .27, 34, hex(s.shirt));
    g.fillStyle = shade(s.shirt, .8); g.beginPath(); g.moveTo(256 - 34, cy(.6)); g.lineTo(256 - 4, cy(.49)); g.lineTo(256 - 20, cy(.6)); g.fill(); g.beginPath(); g.moveTo(256 + 34, cy(.6)); g.lineTo(256 + 4, cy(.49)); g.lineTo(256 + 20, cy(.6)); g.fill();
    if (s.tie) { g.fillStyle = hex(s.tie); g.beginPath(); g.moveTo(250, cy(.555)); g.lineTo(262, cy(.555)); g.lineTo(266, cy(.3)); g.lineTo(256, cy(.26)); g.lineTo(246, cy(.3)); g.closePath(); g.fill(); g.fillStyle = shade(s.tie, .7); g.fillRect(250, cy(.575), 12, cy(.555) - cy(.575)); }
    // lapels: darker edge with a notch
    g.strokeStyle = dark; g.lineWidth = 3;
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 34, cy(.6)); g.lineTo(256 + d * 2, cy(s.kind === 'uniform' ? .4 : .27)); g.stroke(); g.beginPath(); g.moveTo(256 + d * 30, cy(.53)); g.lineTo(256 + d * 46, cy(.5)); g.lineTo(256 + d * 6, cy(.33)); g.stroke(); }
    if (s.kind === 'suit') { g.fillStyle = dark; for (const y of [.2, .1]) { g.beginPath(); g.arc(256, cy(y), 4, 0, 7); g.fill(); } }
    g.fillStyle = mid; for (const d of [-1, 1]) g.fillRect(256 + d * 52 - 18, cy(.05), 36, 4);   // pocket flaps
    g.fillRect(256 - 64, cy(.37), 26, 3);                                                       // breast pocket
  } else if (s.kind === 'open') {
    vee(.32, 30, hex(s.shirt));
    g.fillStyle = shade(s.shirt, .82); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 30, cy(.6)); g.lineTo(256 + d * 8, cy(.47)); g.lineTo(256 + d * 14, cy(.6)); g.fill(); }
    g.fillStyle = shade(L.skin, .9); g.beginPath(); g.moveTo(250, cy(.6)); g.lineTo(262, cy(.6)); g.lineTo(256, cy(.5)); g.fill();
    g.strokeStyle = dark; g.lineWidth = 3; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 30, cy(.6)); g.lineTo(256 + d * 3, cy(.32)); g.stroke(); }
    g.fillStyle = mid; for (const d of [-1, 1]) g.fillRect(256 + d * 52 - 18, cy(.05), 36, 4);
    if (s.strap) { g.strokeStyle = '#151515'; g.lineWidth = 4; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 26, cy(.58)); g.lineTo(256 + d * 14, cy(.38)); g.stroke(); } }
  } else if (s.kind === 'blouse') {
    vee(.3, 30, hex(s.shirt));
    g.strokeStyle = dark; g.lineWidth = 3; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 30, cy(.6)); g.lineTo(256 + d * 2, cy(.3)); g.stroke(); }
    g.fillStyle = '#d9c27a'; g.beginPath(); g.arc(256 - 44, cy(.42), 4, 0, 7); g.fill();          // brooch
    g.fillStyle = dark; for (const y of [.22, .12]) { g.beginPath(); g.arc(256, cy(y), 3.5, 0, 7); g.fill(); }
  } else if (s.kind === 'cardigan') {
    vee(.15, 26, hex(s.shirt));
    g.fillStyle = shade(jacketColor, .75); for (const y of [.33, .23, .13, .03]) { g.beginPath(); g.arc(250, cy(y), 3, 0, 7); g.fill(); }
    for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, W, 1); }       // knit ribs
  } else if (s.kind === 'galabeya') {
    g.strokeStyle = 'rgba(180,150,90,.55)'; g.lineWidth = 2;                                           // embroidered neckline
    g.beginPath(); g.moveTo(256 - 20, cy(.58)); g.lineTo(256, cy(.44)); g.lineTo(256 + 20, cy(.58)); g.stroke();
  }
  // hem and shoulder shading
  const gr = g.createLinearGradient(0, H - 16, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(0, H - 16, W, 16);
  return canvasTexture(c);
}

// ---------------- assembling a person ----------------
const mesh = (geo, material, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
const faceTex = new Map(), shellTex = new Map();

/** Build one passenger. `deps` brings shared scene materials (brass, steel). */
export function buildPerson(p, deps) {
  const L = LOOK[p.id], F = L.face, fem = !!L.female, b = L.build ?? 0;
  const root = new THREE.Group(); root.userData.p = p;
  const fig = new THREE.Group(); fig.scale.setScalar(p.tall); root.add(fig);

  // skin gets a faint glow of its own colour: light scattering under the skin, so faces don't go muddy away from the lamp
  const skin = new THREE.MeshStandardMaterial({ color: L.skin, roughness: .6, emissive: L.skin, emissiveIntensity: .1 });
  const jacketCache = new Map();
  const torsoMap = col => { if (!jacketCache.has(col)) jacketCache.set(col, paintTorso(L, col)); return jacketCache.get(col); };
  const jacket = fabric(0xffffff, { map: torsoMap(L.suit.jacket), emissive: 0xffc070, emissiveIntensity: 0 });
  const sleeve = fabric(L.suit.jacket, { emissive: 0xffc070, emissiveIntensity: 0 });
  const pants = fabric(L.pants), shirt = fabric(L.suit.shirt);
  const shoe = new THREE.MeshStandardMaterial({ color: L.shoe, roughness: .32, metalness: .05 });
  const skirtM = L.skirt ? fabric(L.skirt.color) : null;
  const standOnly = [], sitOnly = [];

  // ---- torso: one lofted shell in the jacket ----
  const ring = (y, w, df, db) => ({ y, w, df, db });
  const R = fem ? [
    ring(-.13, .19, .12, .14), ring(-.02, .19, .12, .145), ring(.12, .145 + .02 * b, .11 + .03 * b, .11), ring(.24, .15 + .01 * b, .125, .1),
    ring(.34, .165, .145, .1), ring(.42, .18, .13, .1), ring(.48, .192, .1, .095), ring(.52, .185, .082, .082), ring(.55, .14, .07, .07), ring(.572, .09, .058, .058), ring(TY1, .058, .05, .05),
  ] : [
    ring(-.13, .18, .12, .13), ring(-.02, .18, .12 + .01 * b, .135), ring(.1, .165 + .012 * b, .115 + .035 * b, .115), ring(.22, .165 + .008 * b, .12 + .03 * b, .105),
    ring(.33, .18, .125 + .01 * b, .105), ring(.42, .205, .12, .11), ring(.49, .222, .105, .105), ring(.53, .215, .088, .088), ring(.555, .17, .075, .075), ring(.575, .1, .062, .062), ring(TY1, .065, .055, .055),
  ];
  const torso = new THREE.Group(); fig.add(torso);
  mesh(loft(R, 40, { capBottom: false }), jacket, torso).userData.keep = true;
  // hips/seat inside the jacket hem
  mesh(loft([ring(-.15, .15, .1, .12), ring(-.06, .17, .11, .135), ring(.06, .16, .11, .11)], 24), L.skirt ? skirtM : pants, fig);
  // shoulder caps so the sleeves grow out of the jacket
  for (const s of [-1, 1]) { const sh = mesh(new THREE.SphereGeometry(.062, 18, 12), sleeve, torso, s * (fem ? .17 : .19), .495, -.005); sh.scale.set(1, .7, .95); }
  if (L.suit.kind === 'uniform') {
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.011, 10, 8), deps.brass, torso, s * .045, .38 - k * .09, .132 + (k > 1 ? .02 * b : 0));
    mesh(loft([ring(.06, .172, .135 + .03 * b, .12), ring(.1, .172, .135 + .03 * b, .12)], 32), new THREE.MeshStandardMaterial({ color: 0x0e1322, roughness: .5 }), torso);
  }
  // shirt collar points stand off the chest a little
  if (['suit', 'uniform', 'open'].includes(L.suit.kind)) for (const s of [-1, 1]) {
    const cg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * .045, .012, 0), new THREE.Vector3(s * .012, -.06, .012)]); cg.setIndex(s > 0 ? [0, 1, 2] : [0, 2, 1]); cg.computeVertexNormals(); cg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    const cm = fabric(L.suit.shirt, { side: THREE.DoubleSide }); mesh(cg, cm, torso, s * .008, .575, .062);
  }
  // long coat tails (only when standing; when seated they are sat on)
  if (L.coat > .2) {
    const tail = mesh(latheGeo([[.19, -.1], [.2 + L.coat * .08, -.1 - L.coat * .7]], 32, Math.PI * .12, Math.PI * 1.76), fabric(L.suit.jacket, { side: THREE.DoubleSide }), torso); tail.scale.z = .75; tail.userData.keep = true; standOnly.push(tail);
    tail.userData.coat = true;
  }
  if (L.skirt) {
    const len = L.skirt.len, sk = mesh(latheGeo([[.168, .04], [.19, -.1], [.2 + len * .06, -.12 - len * .82], [.19 + len * .06, -.13 - len * .82]], 36), skirtM, fig);
    sk.scale.z = .78; sk.material.side = THREE.DoubleSide; sk.userData.keep = true; standOnly.push(sk);
    const longSkirt = len >= .7;   // a modelled passenger keeps the built long skirt (galabeya, long skirt)
    // seated: the skirt lies over the lap and falls from the knees
    const lap = mesh(new THREE.CapsuleGeometry(.1, .34, 6, 20), skirtM, fig, 0, -.012, .2); lap.rotation.x = Math.PI / 2; lap.scale.set(1.95, 1, .98); lap.userData.keep = true; sitOnly.push(lap);
    sk.userData.prop = lap.userData.prop = longSkirt;
    const drop = Math.min(len * .82, (.44 + .095 * p.tall) / p.tall - .1);
    const fall = mesh(new THREE.CylinderGeometry(.19, .2 + len * .03, drop, 24, 1, true, -Math.PI / 2, Math.PI), skirtM, fig, 0, -.03 - drop / 2, .44);
    fall.scale.z = .55; fall.userData.keep = true; fall.userData.prop = longSkirt; sitOnly.push(fall);
  }

  // ---- legs (hip joint at the root origin) ----
  const legM = L.skirt ? skirtM : pants, lower = L.skirt && L.skirt.len < .7 ? new THREE.MeshStandardMaterial({ color: L.legs, roughness: .5 }) : legM;
  const wide = L.skirt ? 1.12 : 1;
  const legs = [-1, 1].map(s => {
    const th = joint(fig, s * .088, -.02, .005);
    mesh(limbGeo(.084 * wide, .062 * wide, .44, .008), legM, th);
    const sh = joint(th, 0, -.44, 0);
    mesh(limbGeo(.062 * wide, .043, .42, .01, .25), lower, sh);
    if (!L.skirt || L.skirt.len < .7) mesh(new THREE.CylinderGeometry(.05, .052, .05, 16), pants === legM && !L.skirt ? pants : lower, sh, 0, -.39, 0);
    // shoe: rounded toe, flat sole, heel under the ankle
    const sg = new THREE.SphereGeometry(1, 20, 12), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { let x = sp.getX(i) * .048 * (fem ? .85 : 1), y = sp.getY(i) * .045, z = sp.getZ(i) * .135 * (fem ? .9 : 1); if (y < -.02) y = -.02 - (y + .02) * .15; if (z > .05) x *= 1 - (z - .05) * 2.2; sp.setXYZ(i, x, y, z); }
    sg.computeVertexNormals();
    mesh(sg, shoe, sh, 0, -.445, .045);
    mesh(new THREE.BoxGeometry(.085 * (fem ? .85 : 1), .012, .25 * (fem ? .9 : 1)), new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: .8 }), sh, 0, -.468, .04);
    return { thigh: th, shin: sh };
  });

  // ---- arms ----
  const arms = [-1, 1].map(s => {
    const up = joint(torso, s * (fem ? .185 : .205), .49, -.005);
    mesh(limbGeo(.056, .047, .29, .006), sleeve, up);
    const fo = joint(up, 0, -.29, 0);
    mesh(limbGeo(.047, .039, .25, .006, .2), sleeve, fo);
    const end = joint(fo, 0, -.25, 0);
    mesh(new THREE.CylinderGeometry(.04, .04, .025, 16), L.suit.kind === 'cardigan' || L.suit.kind === 'galabeya' ? sleeve : shirt, end, 0, .005, 0);
    const hand = joint(end, 0, -.012, 0);
    // palm faces the body (x), fingers point down, thumb forward
    const palm = mesh(new THREE.SphereGeometry(1, 16, 12), skin, hand, 0, -.05, 0); palm.scale.set(.019, .05, .037 * (fem ? .9 : 1));
    for (let k = 0; k < 4; k++) {
      const len = [.042, .048, .046, .036][k] * (fem ? .92 : 1), fz = (-.024 + k * .016) * (fem ? .9 : 1);
      const f = mesh(new THREE.CapsuleGeometry(.0085, len, 3, 8), skin, hand, -s * .004, -.098 - len / 2 + .01, -fz); f.rotation.x = .12 + k * .03; f.rotation.z = s * .1;
    }
    const thumb = mesh(new THREE.CapsuleGeometry(.0095, .035, 3, 8), skin, hand, -s * .012, -.04, .035); thumb.rotation.set(.6, 0, -s * .5);
    if (L.watch && s === -1) { const wt = mesh(new THREE.TorusGeometry(.04, .007, 8, 20), new THREE.MeshStandardMaterial({ color: L.watch, metalness: 1, roughness: .3 }), end, 0, .03, 0); wt.rotation.x = Math.PI / 2; const dial = mesh(new THREE.CylinderGeometry(.014, .014, .006, 16), new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: .3 }), end, s * -.04, .03, 0); dial.rotation.z = Math.PI / 2; wt.userData.prop = dial.userData.prop = true; }
    return { upper: up, fore: fo, hand };
  });

  // ---- neck & head ----
  mesh(limbGeo(.056, .062, .12), skin, torso, 0, .69, -.012);
  if (!L.hijab) mesh(latheGeo([[.058, .565], [.063, .6], [.06, .625]], 24), L.suit.kind === 'galabeya' || L.suit.kind === 'cardigan' ? sleeve : shirt, torso, 0, 0, -.006).material.side = THREE.DoubleSide;
  const head = joint(torso, 0, .645, -.005);
  const face = new THREE.Group(); face.position.set(0, .095, .012); face.scale.setScalar(HEAD); head.add(face);
  if (!faceTex.has(p.id)) faceTex.set(p.id, paintFace(p.id, L));
  const headMesh = mesh(headGeo(p.id, F), new THREE.MeshStandardMaterial({ map: faceTex.get(p.id), roughness: .62, emissive: 0xffffff, emissiveMap: faceTex.get(p.id), emissiveIntensity: .1 }), face);
  headMesh.userData.keep = true; headMesh.receiveShadow = false;   // shadow maps blotch a face at this size
  // ears
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.5, 14, 10), skin, face, s * .352 * F.width, -.03, -.04); e.scale.set(.07, .21, .13); e.rotation.y = s * -.35; }
  // eyes with lids that close
  if (!eyeTex) eyeTex = paintEye();
  const eyeM = new THREE.MeshStandardMaterial({ map: eyeTex, roughness: .12 });
  const lids = [];
  for (const s of [-1, 1]) {
    const sp = surf(s * .165, .045, F);
    const eye = joint(face, sp.x, sp.y, sp.z - .03);
    mesh(new THREE.SphereGeometry(.05, 20, 14), eyeM, eye).rotation.y = s * -.08;
    const lidM = skin;
    const lid = mesh(new THREE.SphereGeometry(.056, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidM, eye); lid.rotation.x = -.3; lids.push(lid);
    const low = mesh(new THREE.SphereGeometry(.054, 20, 8, 0, Math.PI * 2, Math.PI * .6, Math.PI * .4), lidM, eye); low.rotation.x = .04;
    for (const c of [-1, 1]) { const corner = mesh(new THREE.SphereGeometry(.03, 10, 8), lidM, eye, c * .046, -.004, .01); corner.scale.set(.6, 1, 1); }
    lid.userData.keep = true;
  }
  if (L.moustache) {
    const my = x => -.172 - x * x * 3;
    const pts = [-.11, -.07, -.03, 0, .03, .07, .11].map(x => { const v = surf(x, my(x), F); v.z += .006; return v; });
    const mo = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .026, 8), new THREE.MeshStandardMaterial({ color: L.moustache, roughness: .9 }), face);
    const mp = mo.geometry.attributes.position, mid = new THREE.Vector3();   // taper the ends
    for (let i = 0; i < mp.count; i++) { const x = mp.getX(i), k = 1 - Math.min(1, Math.abs(x) / .12) ** 2 * .7; const c = surf(Math.max(-.11, Math.min(.11, x)), my(x), F); mid.set(x, c.y, c.z + .006); mp.setXYZ(i, x, mid.y + (mp.getY(i) - mid.y) * k * .8, mid.z + (mp.getZ(i) - mid.z) * k * .7); }
    mo.geometry.computeVertexNormals();
  }
  if (L.glasses) {
    const gm = new THREE.MeshStandardMaterial({ color: L.glasses, metalness: L.glasses > 0x800000 ? 1 : .2, roughness: .3 });
    const lensM = new THREE.MeshStandardMaterial({ color: 0xcfe0ea, transparent: true, opacity: .12, roughness: .05, metalness: .3 });
    for (const s of [-1, 1]) {
      const e = surf(s * .165, .045, F);
      const rim = mesh(new THREE.TorusGeometry(.078, .008, 6, 28), gm, face, e.x, e.y + .005, e.z + .04); rim.scale.set(1.1, .8, 1);
      mesh(new THREE.CircleGeometry(.078, 24), lensM, face, e.x, e.y + .005, e.z + .038).scale.set(1.1, .8, 1);
      const A = new THREE.Vector3(e.x + s * .085, e.y + .015, e.z + .03), B = new THREE.Vector3(s * .36 * F.width, e.y + .02, -.06);
      const arm = mesh(new THREE.BoxGeometry(.01, .01, A.distanceTo(B)), gm, face, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().sub(A).normalize());
    }
    const br = surf(0, .06, F); mesh(new THREE.BoxGeometry(.06, .008, .008), gm, face, 0, br.y, br.z + .02);
  }
  if (L.earrings) for (const s of [-1, 1]) Object.assign(mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: .15, metalness: .2 }), face, s * .355 * F.width, -.15, -.03).userData, { keep: true, prop: true });
  // hair or scarf on a shell
  if (L.hair || L.hijab) {
    if (!shellTex.has(p.id)) shellTex.set(p.id, paintShell(p.id, L));
    const hm = new THREE.MeshStandardMaterial({ map: shellTex.get(p.id), alphaTest: .5, side: THREE.DoubleSide, roughness: L.hijab ? .95 : .7, normalMap: L.hijab ? fabricNormal() : null, normalScale: new THREE.Vector2(.3, .3) });
    const shell = mesh(headGeo(p.id, F, true, L.hijab ? 1.1 : L.hair.style === 'bob' ? 1.07 : 1.045), hm, face); shell.userData.keep = true;
    shell.userData.prop = !!L.hijab;   // a modelled passenger keeps the head scarf, not the painted hair
    if (L.hair?.style === 'bob') {
      const bob = mesh(latheGeo([[.47, .12], [.5, -.05], [.47, -.27], [.42, -.34], [.4, -.31]], 36, .95, Math.PI * 2 - 1.9), new THREE.MeshStandardMaterial({ color: L.hair.color, roughness: .7, side: THREE.DoubleSide }), face);
      bob.scale.set(.82 * F.width, 1, .95);
    }
  }
  if (L.hijab) {
    // the scarf wraps under the chin and falls over the shoulders
    const hy = .645 + .095, len = L.hijab.len;
    const drape = loft([ring(.46 - len * .3, .2, .155, .13), ring(.46, .212, .15, .125), ring(.52, .2, .125, .11), ring(.56, .15, .11, .1), ring(hy - .15, .105, .1, .1), ring(hy - .09, .1, .108, .108)], 40, { capBottom: false, capTop: false, sq: 2 });
    const dr = mesh(drape, fabric(L.hijab.color, { side: THREE.DoubleSide }), torso); dr.userData.keep = dr.userData.prop = dr.userData.drape = true;
  }
  if (L.cap) {
    const capG = new THREE.Group(); face.add(capG); capG.userData.prop = capG.userData.keep = true;
    const cm = new THREE.MeshStandardMaterial({ color: 0x141e36, roughness: .55 });
    const crown = mesh(latheGeo([[.47, .15], [.48, .17], [.5, .36], [.57, .52], [.52, .58], [0, .6]], 32), cm, capG); crown.scale.set(F.width * .8, 1, 1);
    const visor = mesh(new THREE.CylinderGeometry(.46, .48, .025, 32, 1, false, -Math.PI * .42, Math.PI * .84), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .45 }), capG, 0, .16, .12); visor.rotation.x = .2; visor.scale.set(F.width * .8, 1, 1);
    mesh(new THREE.BoxGeometry(.78 * F.width, .04, .05), deps.brass, capG, 0, .22, .485);
    mesh(new THREE.SphereGeometry(.06, 12, 8), deps.brass, capG, 0, .33, .49).scale.z = .4;
  }

  // ---- things they carry ----
  const handR = arms[1].hand, handL = arms[0].hand;
  const bag = (make, h) => {
    const held = make(); handR.add(held); held.position.set(0, -.08 - h / 2, 0); held.userData.keep = held.userData.prop = true; standOnly.push(held);
    const down = make(); root.add(down); down.position.set(.3, -(.44 + .095 * p.tall) + h / 2, .3); down.rotation.y = -.3; down.userData.prop = true; sitOnly.push(down);
  };
  const handle = (bg, h) => { const t = new THREE.Mesh(new THREE.TorusGeometry(.045, .008, 6, 12, Math.PI), deps.brass); t.position.y = h / 2; t.rotation.y = Math.PI / 2; bg.add(t); };
  if (L.prop === 'bag') { const m = new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: .5 }); bag(() => { const b = new THREE.Mesh(new THREE.BoxGeometry(.09, .2, .3), m); b.castShadow = true; handle(b, .2); return b; }, .2); }
  if (L.prop === 'docbag') { const m = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .35 }); bag(() => { const b = new THREE.Mesh(new THREE.BoxGeometry(.12, .17, .27), m); b.castShadow = true; const c = new THREE.Mesh(new THREE.BoxGeometry(.125, .015, .275), deps.brass); c.position.y = .07; b.add(c); handle(b, .17); return b; }, .17); }
  const awakeOnly = [];
  if (L.prop === 'book') { const bk = mesh(new THREE.BoxGeometry(.03, .22, .16), new THREE.MeshStandardMaterial({ color: 0x8a2e24, roughness: .7 }), handL, .02, -.1, 0); bk.userData.keep = bk.userData.prop = true; awakeOnly.push(bk); }
  if (L.prop === 'camera') {
    const cam = mesh(new THREE.BoxGeometry(.13, .085, .065), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .4 }), torso, 0, .3, .165); cam.rotation.x = .12; cam.userData.prop = cam.userData.keep = true;
    mesh(new THREE.CylinderGeometry(.032, .032, .06, 16), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .2, metalness: .6 }), cam, 0, 0, .06).rotation.x = Math.PI / 2;
    mesh(new THREE.BoxGeometry(.03, .015, .03), new THREE.MeshStandardMaterial({ color: 0xb0b0b0, metalness: .9, roughness: .3 }), cam, -.04, .052, 0);
  }
  if (L.prop === 'punch') Object.assign(mesh(new THREE.BoxGeometry(.02, .1, .03), deps.steel, handR, 0, -.1, .02).userData, { keep: true, prop: true });
  if (L.prop === 'basket') {
    const bk = new THREE.Group(); root.add(bk); bk.position.set(.42, -.085, .02); bk.userData.prop = true;
    mesh(new THREE.CylinderGeometry(.14, .11, .16, 18), new THREE.MeshStandardMaterial({ color: 0xa77d45, roughness: 1, normalMap: fabricNormal() }), bk, 0, .08, 0);
    mesh(new THREE.TorusGeometry(.12, .01, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a6232, roughness: 1 }), bk, 0, .16, 0);
    root.userData.basket = bk;
  }

  face.traverse(o => { if (o.isMesh) { o.receiveShadow = false; o.castShadow = o === headMesh; } });   // shadow maps blotch a face at this size
  headMesh.userData.head = true;   // rigged.ts fits the kept head pieces (scarf, cap) from this head to the model's
  for (const a of arms) a.hand.traverse(o => { if (o.isMesh) o.castShadow = false; });   // finger shadows cost more than they show
  bake(fig);
  root.userData.j = { legs, arms, head, torso, lids };
  root.userData.jacket = jacket;
  /** Selection glow on the whole coat (body and sleeves). */
  root.userData.glow = v => { jacket.emissiveIntensity = v; sleeve.emissiveIntensity = v; };
  root.userData.standOnly = standOnly; root.userData.sitOnly = sitOnly; root.userData.awakeOnly = awakeOnly;
  root.userData.setJacket = col => { jacket.map = torsoMap(col); jacket.needsUpdate = true; sleeve.color.setHex(col); for (const o of standOnly) if (o.userData.coat) o.material.color.setHex(col); };
  root.userData.target = new THREE.Vector3(); root.userData.vis = 1;
  root.userData.pose = 'stand'; root.userData.walk = 0; root.userData.moving = 0; root.userData.blink = 2 + Math.random() * 3;
  root.userData.placed = false;
  if (hasRig(p.id)) { setLeg(LEG); upgradePerson(root, p, L.skin); }
  return root;
}

/** Merge the plain meshes under each joint by material, so a person is a few dozen draw calls, not hundreds. */
function bake(node) {
  for (const child of [...node.children]) if (child.children.length) bake(child);
  const groups = new Map();
  for (const o of node.children) if (o.isMesh && !o.children.length && !o.userData.keep) { const k = o.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.clone() : o.geometry.clone(); g.applyMatrix4(o.matrix); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g.index ? g : g; });
    const allIndexed = geos.every(g => g.index);
    const merged = mergeGeometries(allIndexed ? geos : geos.map(g => g.index ? g.toNonIndexed() : g));
    if (!merged) continue;
    for (const o of list) node.remove(o);
    const m = new THREE.Mesh(merged, list[0].material); m.castShadow = m.receiveShadow = true; node.add(m);
  }
}
