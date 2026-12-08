// @ts-nocheck: modelled, skinned passengers. Built in Blender with MPFB (CC0 assets), see art/LICENSES.md.
// The jointed figure from people.ts stays as an invisible proxy: scene.ts poses it exactly as before, and every
// frame the model's bones copy the proxy's joint angles. Its joints are moved to the model's own hips, shoulders and
// limb lengths, so props held in a hand stay in that hand. A few built pieces stay on the model (long coat tails,
// long skirts, head scarves, the conductor's cap, props): people.ts marks them userData.prop. Add ?people=old to the
// URL to see the old figures.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const URLS = Object.fromEntries(['fouad', 'rushdi', 'hossam', 'salwa', 'laila', 'fawkia', 'sabry']
  .map(id => [id, new URL(`./art/${id}.glb`, import.meta.url).href]));
/** sRGB value the tintable textures are normalised to (their median); material colours are divided by it. */
const NEUTRAL = .8;
const GAIN = 1 / ((NEUTRAL + .055) / 1.055) ** 2.4;

const off = typeof location !== 'undefined' && new URLSearchParams(location.search).get('people') === 'old';
export const hasRig = id => !off && id in URLS;

const cache = new Map();
function load(id) {
  if (!cache.has(id)) {
    const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
    cache.set(id, l.loadAsync(URLS[id]));
  }
  return cache.get(id);
}

/** Swap the procedural body of `root` for the modelled one once it has loaded. */
export function upgradePerson(root, p, skinHex) {
  load(p.id).then(g => swap(root, p, g, skinHex)).catch(e => console.warn('rigged model failed, keeping the built figure', p.id, e));
}

const isProp = (o, root) => { for (let n = o; n && n !== root; n = n.parent) if (n.userData.prop || n.userData.coat) return true; return false; };
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();

function swap(root, p, gltf, skinHex) {
  const u = root.userData, j = u.j, fig = j.torso.parent;
  // a ghost already had its materials replaced; copy that look onto the model
  let ghost = null;
  root.traverse(o => { if (!ghost && o.isMesh && o.userData.ghostMat) ghost = o.userData.ghostMat; });

  const model = SkeletonUtils.clone(gltf.scene);
  const bone = n => model.getObjectByName(n);
  model.updateMatrixWorld(true);
  const restPos = new Map(); model.traverse(o => restPos.set(o.name, o.getWorldPosition(v())));
  const P = n => restPos.get(n).clone();                  // rest positions, model space (taken before the model is placed)
  const hipY = P('thigh_l').y, sole = 0;
  const s = (LEGLEN - .02) / (hipY - sole);              // thigh joint 2 cm under the fig origin, sole at -LEG
  model.scale.setScalar(s); model.position.y = -LEGLEN;
  fig.add(model);
  const F = w => w.clone().multiplyScalar(s).add(new THREE.Vector3(0, -LEGLEN, 0)); // model -> fig space

  // move the proxy joints onto the model's own pivots and lengths
  const side = ['r', 'l'];                                  // index 0 is at -x, the person's right
  for (const [i, leg] of j.legs.entries()) {
    const a = F(P('thigh_' + side[i])), b = F(P('calf_' + side[i]));
    leg.thigh.position.set(a.x, a.y, a.z);
    leg.shin.position.set(0, -a.distanceTo(b), 0);
  }
  for (const [i, arm] of j.arms.entries()) {
    const a = F(P('upperarm_' + side[i])), b = F(P('lowerarm_' + side[i])), c = F(P('hand_' + side[i]));
    arm.upper.position.copy(a);
    arm.fore.position.set(0, -a.distanceTo(b), 0);
    const end = arm.hand.parent; end.position.set(0, -b.distanceTo(c), 0); arm.hand.position.set(0, 0, 0);
  }
  j.head.position.copy(F(P('head')));

  // fit the built face group (scarf shell, cap, earrings) from the built head onto the model's head box
  const box = gltf.scene.userData.headBox;
  let oldHead = null; root.traverse(o => { if (o.userData.head) oldHead = o; });
  if (box && oldHead) {
    const face = oldHead.parent;
    oldHead.geometry.computeBoundingBox(); oldHead.updateMatrix();
    const ob = oldHead.geometry.boundingBox.clone().applyMatrix4(oldHead.matrix);       // face-group units
    const lo = F(new THREE.Vector3(box[0], box[1], box[2])).sub(j.head.position);
    const hi = F(new THREE.Vector3(box[3], box[4], box[5])).sub(j.head.position);
    const nb = new THREE.Box3(lo, hi), os = ob.getSize(v()), ns = nb.getSize(v());
    const sy = ns.y / os.y, sz = ns.z / os.z, sx = Math.min(ns.x / os.x, (sy + sz) / 2);   // the model's box includes the ears
    face.scale.set(sx, sy, sz);
    const oc = ob.getCenter(v()), nc = nb.getCenter(v());
    face.position.set(nc.x - sx * oc.x, nc.y - sy * oc.y, nc.z - sz * oc.z);
  }

  // rest orientation of every node, in fig space (fig's own rotation removed)
  fig.updateMatrixWorld(true);
  const figQi = fig.getWorldQuaternion(q()).invert();
  const rest = new Map();
  model.traverse(o => rest.set(o, figQi.clone().multiply(o.getWorldQuaternion(q()))));
  // limbs hang straight down on the proxy at zero angles: pre-swing each limb bone from its rest direction to -y
  const down = new THREE.Vector3(0, -1, 0);
  const hang = (n, child) => {
    const d = P(child).sub(P(n)).normalize();
    return new THREE.Quaternion().setFromUnitVectors(d, down).multiply(rest.get(bone(n)));
  };
  const drive = new Map();   // bone -> [proxy joint, base orientation]
  for (const [i, leg] of j.legs.entries()) {
    const sd = side[i];
    drive.set(bone('thigh_' + sd), [leg.thigh, hang('thigh_' + sd, 'calf_' + sd)]);
    drive.set(bone('calf_' + sd), [leg.shin, hang('calf_' + sd, 'foot_' + sd)]);
  }
  for (const [i, arm] of j.arms.entries()) {
    const sd = side[i];
    drive.set(bone('upperarm_' + sd), [arm.upper, hang('upperarm_' + sd, 'lowerarm_' + sd)]);
    drive.set(bone('lowerarm_' + sd), [arm.fore, hang('lowerarm_' + sd, 'hand_' + sd)]);
    drive.set(bone('hand_' + sd), [arm.hand, hang('lowerarm_' + sd, 'hand_' + sd).multiply(rest.get(bone('lowerarm_' + sd)).clone().invert()).multiply(rest.get(bone('hand_' + sd)))]);
  }
  drive.set(bone('spine_01'), [j.torso, rest.get(bone('spine_01'))]);
  drive.set(bone('head'), [j.head, rest.get(bone('head'))]);

  const bones = []; bone('Root').traverse(o => { if (o.isBone) bones.push(o); });
  const cur = new Map(), restLocal = new Map();
  for (const b of bones) restLocal.set(b, b.quaternion.clone());
  // relaxed hands: the model's fingers are modelled spread; curl them a little at every knuckle
  const curl = new THREE.Quaternion();
  for (const b of bones) {
    const m = /^(index|middle|ring|pinky|thumb)_0(\d)/.exec(b.name); if (!m) continue;
    curl.setFromAxisAngle(CURL_AXIS, m[1] === 'thumb' ? .15 : .28 + .1 * (+m[2] - 1));
    restLocal.get(b).multiply(curl);
  }
  const chain = (joint, out) => { out.identity(); for (let o = joint; o && o !== fig; o = o.parent) out.premultiply(o.quaternion); return out; };
  const tq = q(), pinv = q();
  u.sync = () => {
    for (const b of bones) {
      const parentQ = cur.get(b.parent) ?? rest.get(b.parent);
      const d = drive.get(b), c = cur.get(b) ?? q();
      if (d) c.copy(chain(d[0], tq)).multiply(d[1]);
      else c.copy(parentQ).multiply(restLocal.get(b));
      cur.set(b, c);
      b.quaternion.copy(pinv.copy(parentQ).invert().multiply(c));
    }
    // eyes: shut = the lid colour over the eyeball
    const shut = j.lids.length && j.lids[0].rotation.x > .2;
    if (eyes && eyes.material !== (shut ? lidMat : eyeMat)) eyes.material = shut ? lidMat : eyeMat;
  };

  // materials: tintable jacket, selection glow, ghost look
  let jacket = null, eyes = null, eyeMat = null, lidMat = null;
  const glowMats = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true;
    const m = o.material;
    if (m.name.endsWith('jacket')) { jacket = m; glowMats.push(m); m.emissive = new THREE.Color(0xffc070); m.emissiveIntensity = 0; }
    if (m.map && /hair|brows|lashes|moustache|glasses/.test(m.name + o.name)) { m.alphaTest = .5; m.transparent = false; m.depthWrite = true; m.side = THREE.DoubleSide; }
    if (/high-poly/.test(m.name)) { eyes = o; eyeMat = m; lidMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: .6 }); }
    if (/\.body$/.test(m.name)) { m.emissive = new THREE.Color(skinHex); m.emissiveIntensity = .08; o.castShadow = true; }
  });
  if (ghost) model.traverse(o => {
    if (!o.isMesh) return;
    const mm = o.material.clone(); mm.transparent = true; mm.opacity = ghost.opacity; mm.depthWrite = false; mm.alphaTest = 0;
    mm.emissive = ghost.emissive.clone(); mm.emissiveIntensity = ghost.emissiveIntensity; o.material = mm; o.castShadow = false; o.userData.ghostMat = mm;
    if (o === eyes) { eyeMat = mm; lidMat = mm; }
  });

  // hide the old body, keep only the props it carries
  const shown = new Set(); model.traverse(o => shown.add(o));
  root.traverse(o => { if (o.isMesh && !shown.has(o) && !isProp(o, root)) o.visible = false; });
  u.standOnly = u.standOnly.filter(o => isProp(o, root));
  u.sitOnly = u.sitOnly.filter(o => isProp(o, root));
  u.awakeOnly = u.awakeOnly.filter(o => isProp(o, root));
  // the long coat tails (standing only) stay from the built figure, in the model's own jacket cloth
  for (const o of u.standOnly) if (o.userData.coat && jacket) {
    o.material = ghost ? Object.assign(jacket.clone(), { transparent: true, opacity: ghost.opacity, depthWrite: false, emissive: ghost.emissive.clone(), emissiveIntensity: ghost.emissiveIntensity }) : jacket;
    if (!ghost) o.material.side = THREE.DoubleSide;
  }
  if (!ghost && jacket) {
    u.jacket = jacket;
    u.glow = x => { for (const m of glowMats) m.emissiveIntensity = x; };
    u.setJacket = col => { jacket.color.setHex(col).multiplyScalar(GAIN); };
  }
  u.rigged = model;
  u.sync();
  fitDrapes(root, model);
}

/** A head scarf's drape is sized for the built torso: widen it to the model's chest so a fuller body can't swallow it. */
function fitDrapes(root, model) {
  const drapes = []; root.traverse(o => { if (o.userData.drape) drapes.push(o); });
  // gltfpack renames meshes (mesh_0…): find the trunk layers by material name
  const layers = []; model.traverse(o => { if (o.isSkinnedMesh && /\.(body|jacket|shirt)$/.test(o.material.name)) layers.push(o); });
  if (!drapes.length || !layers.length) return;
  root.updateMatrixWorld(true);
  const w = v();
  for (const dr of drapes) {
    dr.geometry.computeBoundingBox();
    const db = dr.geometry.boundingBox, toLocal = dr.parent.matrixWorld.clone().invert();
    // the band where the drape lies on the shoulders and chest, in the drape's own frame
    const y0 = db.min.y, y1 = db.min.y + (db.max.y - db.min.y) * .55;
    const cb = new THREE.Box3();
    for (const m of layers) {
      m.skeleton.update();
      const bones = m.skeleton.bones, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, n = m.geometry.attributes.position.count;
      for (let i = 0; i < n; i++) {
        // trunk vertices only: the bone with the most weight is a spine, clavicle or neck bone (the chest is spine_03)
        let top = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, top)) top = k;
        if (!/spine|clavicle|neck/.test(bones[si.getComponent(i, top)].name)) continue;
        m.getVertexPosition(i, w).applyMatrix4(m.matrixWorld).applyMatrix4(toLocal);
        if (w.y >= y0 && w.y <= y1) cb.expandByPoint(w);
      }
    }
    if (cb.isEmpty()) continue;
    const fx = Math.max(1, (cb.max.x - cb.min.x) * 1.12 / (db.max.x - db.min.x));
    const fz = Math.max(1, (cb.max.z - cb.min.z) * 1.45 / (db.max.z - db.min.z));
    dr.scale.set(fx, 1, fz);
    dr.position.z = (cb.max.z + cb.min.z) / 2 - fz * (db.max.z + db.min.z) / 2;
  }
}

let LEGLEN = .925;
const CURL_AXIS = new THREE.Vector3(1, 0, 0);
/** people.ts passes its hip height so both figure kinds stand on the same floor. */
export const setLeg = x => { LEGLEN = x; };
