// The little 3D studio that makes the newer pictures (it_*, mo_*, sh_*). It runs in a browser, see render.mjs. The game itself never loads this.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const COL = { R: '#E5382E', Y: '#F2AE22', B: '#2F6BDD', N: '#1A2042', W: '#D9DCE8', G: '#3DAE2B', T: '#169A84', P: '#EC5F96', V: '#7B4AD0', O: '#EF7A1F', K: '#7E431D', A: '#8E92A8', S: '#4FBCEE', C: '#F9E3A8', D: '#1F7A33', L: '#B9E04A', H: '#C98A45', M: '#F08FB4' };
let G;
const mats = new Map();
const mat = (c, rough = 0.42) => { const k = c + rough; if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: COL[c] || c, roughness: rough, clearcoat: 0.18, clearcoatRoughness: 0.4, envMapIntensity: 0.26 })); return mats.get(k); };
function add(geo, c, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat(c)); m.position.set(...pos); m.rotation.set(...rot.map((d) => (d * Math.PI) / 180)); m.castShadow = m.receiveShadow = true; G.add(m); return m;
}
export const S = (c, r, pos, rot) => { const m = add(new THREE.SphereGeometry(1, 56, 40), c, pos, rot); m.scale.set(...(Array.isArray(r) ? r : [r, r, r])); return m; };
export const B = (c, size, pos, rot, r = 0.08) => add(new RoundedBoxGeometry(...size, 6, Math.min(r, ...size.map((v) => v / 2.01))), c, pos, rot);
export const L = (c, prof, pos, rot, smooth = true) => { const p = prof.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)); return add(new THREE.LatheGeometry(smooth ? new THREE.SplineCurve(p).getPoints(60).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)) : p, 64), c, pos, rot); };
export const C = (c, top, bottom, h, pos, rot, b = 0.04) => { // a cylinder with soft edges
  const p = [[0, -h / 2]]; b = Math.min(b, h / 2.1, Math.max(top, bottom) / 2);
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push([Math.max(0, bottom - b + b * Math.sin(a)), -h / 2 + b - b * Math.cos(a)]); }
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push([Math.max(0, top - b + b * Math.cos(a)), h / 2 - b + b * Math.sin(a)]); }
  p.push([0, h / 2]); return L(c, p, pos, rot, false);
};
export const T = (c, R, r, pos, rot, arc = 360) => add(new THREE.TorusGeometry(R, r, 20, 72, (arc * Math.PI) / 180), c, pos, rot);
export const W = (c, r, pts, closed = false) => { const v = pts.map((p) => new THREE.Vector3(...p)); const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, closed), 90, r, 14, closed), c); if (!closed) { S(c, r, pts[0]); S(c, r, pts.at(-1)); } return m; };
// A flat shape with soft edges, from an svg path in units of 1/50 (y down).
export const X = (c, path, depth = 0.2, pos = [0, 0, 0], rot, bevel = 0.05) => {
  const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: Math.max(0.01, depth) * 50, bevelEnabled: bevel > 0, bevelSize: bevel * 50, bevelThickness: bevel * 50, bevelSegments: 5, curveSegments: 24 });
  geo.scale(0.02, -0.02, 0.02); geo.translate(0, 0, -depth / 2);
  const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); } else for (const at of Object.values(geo.attributes)) for (let i = 0; i < at.count; i += 3) for (let k = 0; k < at.itemSize; k++) { const a = at.array[i * at.itemSize + k], j = (i + 2) * at.itemSize + k; at.array[i * at.itemSize + k] = at.array[j]; at.array[j] = a; }
  geo.computeVertexNormals();
  return add(geo, c, pos, rot);
};
export const starPath = (r, inner = 0.5) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, k = (i % 2 ? r * inner : r) * 50; return `${(Math.sin(a) * k).toFixed(2)} ${(-Math.cos(a) * k).toFixed(2)}`; }).join('L') + 'Z';
export const Eye = (x, y, z, r = 0.16, look = [0, 0]) => { S('W', r, [x, y, z]); S('N', [r * 0.62, r * 0.62, r * 0.3], [x + look[0] * r, y + look[1] * r, z + r * 0.82]); S('W', r * 0.2, [x + look[0] * r + r * 0.2, y + look[1] * r + r * 0.24, z + r * 1.08]); };
export const Dot = (x, y, z, r = 0.07) => { S('N', r, [x, y, z]); S('W', r * 0.35, [x + r * 0.3, y + r * 0.4, z + r * 0.8]); }; // a simple small eye
export const Smile = (x, y, z, w = 0.16, r = 0.025) => W('N', r, [[x - w, y, z - 0.02], [x - w * 0.5, y - w * 0.45, z + 0.01], [x, y - w * 0.6, z + 0.02], [x + w * 0.5, y - w * 0.45, z + 0.01], [x + w, y, z - 0.02]]);
export const Wheel = (x, y, z, r = 0.26, d = 0.2) => { C('N', r, r, d, [x, y, z], [90, 0, 0], 0.06); C('A', r * 0.5, r * 0.5, d + 0.05, [x, y, z], [90, 0, 0]); };
export const tint = (m, o) => { m.material = m.material.clone(); Object.assign(m.material, o); return m; };
export const group = (f, pos = [0, 0, 0], rot = [0, 0, 0], k = 1) => { const old = G, g = new THREE.Group(); G = g; f(); G = old; g.position.set(...pos); g.rotation.set(...rot.map((d) => (d * Math.PI) / 180)); g.scale.setScalar(k); G.add(g); return g; };

const px = 640, renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(px, px); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; document.body.append(renderer.domElement);
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

// turn: [up/down, left/right] in degrees. fixed: keep the size and the place (for layers), otherwise the picture is cut to fit.
export function shoot(make, { turn = [14, -18], fixed = 0 } = {}) {
  const scene = new THREE.Scene(); scene.environment = env;
  const root = new THREE.Group(); G = root; make(); scene.add(root);
  root.rotation.set((turn[0] * Math.PI) / 180, (turn[1] * Math.PI) / 180, 0); root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  if (!fixed) root.position.sub(mid);
  const r = fixed || Math.max(size.x, size.y) / 2 * 1.08, cam = new THREE.PerspectiveCamera(16, 1, 0.1, 100);
  cam.position.set(0, 0, r / Math.tan((8 * Math.PI) / 180) + (fixed ? 0 : size.z / 2)); cam.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a90c4', 0.5));
  const key = new THREE.DirectionalLight('#fff4e6', 1.32); key.position.set(-3 * r, 5 * r, 6 * r); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 20; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -1.6 * r, right: 1.6 * r, top: 1.6 * r, bottom: -1.6 * r, near: 0.1, far: 20 * r }); scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe0ff', 0.5); rim.position.set(4 * r, 2 * r, -3 * r); scene.add(rim);
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
}
