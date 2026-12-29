// Matsu's body: a child-sized figure wound out of one long red cord, behind a cracked white fox mask.
import * as THREE from 'three';
import { smooth, rng, smin, ellipsoid, capsule, meshSDF, merge, canvasTexture } from './sculpt.js';
const { sin, cos, PI, abs, min, max } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// rope: slanted strands that repeat along the length of every tube
const ropeMap = () => canvasTexture(64, 64, g => { g.fillStyle = '#b5121b'; g.fillRect(0, 0, 64, 64); for (let i = -64; i < 128; i += 21.33) { g.lineWidth = 9; g.strokeStyle = '#d52a30'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#5c060c'; g.beginPath(); g.moveTo(i + 10, 0); g.lineTo(i + 74, 64); g.stroke(); } }, { repeat: [1, 1] });
export const rope = (pts, r, seg = pts.length * 4, sides = 7) => { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, r, sides), uv = g.attributes.uv, k = Math.round(c.getLength() / (r * 7)); for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k); return g; };

// the mask: a smooth white fox face. The markings, eyes and crack are painted on from the front
function maskGeo() {
  const g = meshSDF((x, y, z) => { const a = abs(x); let d = ellipsoid(x, y, z, 0, 0, 0, 0.142, 0.138, 0.088); d = smin(d, ellipsoid(a, y, z, 0.075, -0.035, 0.02, 0.07, 0.06, 0.06), 0.05); d = smin(d, capsule(x, y, z, [0, -0.045, 0.05], [0, -0.082, 0.15], 0.05, 0.02), 0.045); return min(d, smin(d, capsule(a, y, z, [0.08, 0.09, -0.01], [0.128, 0.245, -0.03], 0.044, 0.007), 0.02)); }, [-0.2, -0.18, -0.12], [0.2, 0.28, 0.2], 0.011);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.4 + 0.5, (p.getY(i) + 0.17) / 0.44); return g;
}
const maskMap = () => canvasTexture(512, 512, g => {
  const X = x => (x / 0.4 + 0.5) * 512, Y = y => (1 - (y + 0.17) / 0.44) * 512, r = rng(17); g.fillStyle = '#f0ede4'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,112,96,.04)' : 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 40, 4 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (const s of [-1, 1]) { g.save(); g.translate(256, 0); g.scale(s, 1); g.translate(-256, 0);
    g.fillStyle = '#b5121b'; g.beginPath(); g.moveTo(X(0.098), Y(0.12)); g.quadraticCurveTo(X(0.12), Y(0.18), X(0.126), Y(0.23)); g.quadraticCurveTo(X(0.1), Y(0.19), X(0.082), Y(0.125)); g.fill(); // inside the ear
    g.fillStyle = '#17131a'; g.beginPath(); g.moveTo(X(0.024), Y(0.0)); g.quadraticCurveTo(X(0.05), Y(0.046), X(0.102), Y(0.046)); g.quadraticCurveTo(X(0.074), Y(-0.004), X(0.024), Y(0.0)); g.fill(); // eye
    g.strokeStyle = '#b5121b'; g.lineWidth = 7; g.lineCap = 'round'; for (const [y0, y1] of [[-0.035, -0.02], [-0.058, -0.052]]) { g.beginPath(); g.moveTo(X(0.062), Y(y0)); g.quadraticCurveTo(X(0.09), Y(y0 - 0.004), X(0.122), Y(y1)); g.stroke(); } g.restore(); }
  g.fillStyle = '#b5121b'; g.beginPath(); g.ellipse(X(0), Y(0.078), 7, 17, 0, 0, 7); g.fill(); g.fillStyle = '#17131a'; g.beginPath(); g.ellipse(X(0), Y(-0.078), 11, 8, 0, 0, 7); g.fill();
  const crack = (P, w) => { g.strokeStyle = '#2a2329'; g.lineJoin = 'bevel'; g.lineWidth = w; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); }; crack([[-0.052, 0.15], [-0.04, 0.105], [-0.056, 0.078], [-0.036, 0.05], [-0.047, 0.012], [-0.028, -0.02], [-0.04, -0.05], [-0.024, -0.09]], 5); crack([[-0.056, 0.078], [-0.085, 0.062], [-0.098, 0.07]], 3.4); crack([[-0.028, -0.02], [-0.006, -0.032]], 3); // the crack
});

export function buildBody() {
  const map = ropeMap(), cord = new THREE.MeshStandardMaterial({ map, roughness: 0.82, color: 0xd8c4c4, emissive: 0x6a0408, emissiveIntensity: 0.16 }), shell = new THREE.MeshPhysicalMaterial({ map: maskMap(), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 }), eye = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.4) });
  const G = new THREE.Group(), B = new THREE.Group(), mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m !== eye; p.add(o); return o; }, joint = (x, y, z, p) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; }; G.add(B);
  // torso: wound like thread on a spool, a little untidy
  const wind = (y0, y1, R, turns, r, sd) => { const n = turns * 14, q = rng(sd); return rope(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = i / 14 * 2 * PI, k = R(u) * (1 + (q() - 0.5) * 0.07); return V(sin(a) * k, y0 + (y1 - y0) * u + (q() - 0.5) * 0.006, cos(a) * k * 0.86); }), r, n * 2, 6); };
  mesh(merge([wind(0.29, 0.6, u => 0.115 + 0.03 * sin(u * PI) - 0.035 * u * u, 11, 0.0175, 3), wind(0.36, 0.56, u => 0.125 + 0.03 * sin(u * PI), 3, 0.014, 8), rope([V(-0.12, 0.5, 0.06), V(-0.02, 0.44, 0.135), V(0.1, 0.36, 0.09), V(0.13, 0.32, -0.02)], 0.013, 24)]), cord, B);
  // limbs: doubled cord with a knot at each end
  const limb = (L, r) => { const T = s => rope(Array.from({ length: 9 }, (_, i) => { const u = i / 8, a = u * 9 + (s > 0 ? 0 : PI); return V(cos(a) * r * 0.62, -L * u, sin(a) * r * 0.62); }), r * 0.72, 40, 6); return merge([T(1), T(-1), new THREE.TorusKnotGeometry(r * 1.15, r * 0.62, 40, 6, 2, 3).translate(0, -L, 0)]); }, armG = limb(0.25, 0.021), legG = limb(0.265, 0.025);
  const legs = [-1, 1].map(s => { const j = joint(s * 0.06, 0.3, 0, B); mesh(legG, cord, j); return j; }), arms = [-1, 1].map(s => { const j = joint(s * 0.118, 0.555, 0, B); mesh(armG, cord, j); return j; });
  // head: a ball of cord with the mask tied in front and loose ends behind
  const head = joint(0, 0.62, 0, B); mesh(merge([wind(0.03, 0.225, u => 0.045 + 0.075 * sin(PI * (0.12 + 0.8 * u)), 7, 0.0165, 12)]), cord, head).position.z = -0.02; const mask = mesh(maskGeo(), shell, head); mask.position.set(0, 0.135, 0.062); mask.scale.setScalar(1.08);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.0085, 10, 8), eye, head); e.position.set(s * 0.066, 0.158, 0.158); }
  const strands = Array.from({ length: 6 }, (_, i) => { const j = joint((i - 2.5) * 0.026, 0.2 - abs(i - 2.5) * 0.012, -0.11, head), L = 0.2 + (i * 7 % 5) * 0.03; mesh(rope([V(), V(0.004 * i, -L * 0.35, -0.035), V((i - 2.5) * 0.012, -L * 0.75, -0.03), V((i - 2.5) * 0.02, -L, -0.012)], 0.0085, 18, 5), cord, j); return j; });
  // a paper lantern on a short stick, in the right hand
  const hold = joint(0, -0.25, 0, arms[0]), paper = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdca8') }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2724, roughness: 0.7 }), stick = mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.34, 6).rotateX(PI / 2 - 0.35).translate(0, 0.05, 0.13), dark, hold), lamp = joint(0, 0.1, 0.285, hold); stick.name = 'stick';
  mesh(new THREE.LatheGeometry([[0.022, -0.06], [0.044, -0.04], [0.05, 0], [0.044, 0.04], [0.022, 0.06]].map(p => new THREE.Vector2(...p)), 12).translate(0, -0.1, 0), paper, lamp); for (const y of [-0.165, -0.037]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 10).translate(0, y, 0), dark, lamp);
  // the kite: Matsu unwound into a frame of cord, with the mask on top looking back at Iori
  const K = new THREE.Group(), out = [[0, -0.86], [0.62, -0.42], [1.42, 0.02], [0.72, 0.2], [0, 0.86], [-0.72, 0.2], [-1.42, 0.02], [-0.62, -0.42]].map(([x, z]) => V(x, -0.16 * abs(x) ** 1.4, z)), P2 = [], W = 14;
  P2.push(rope([...out, out[0]], 0.024, 110, 6), rope([V(0, 0.02, -0.86), V(0, 0.05, 0), V(0, 0.02, 0.86)], 0.022, 30, 6), rope([V(-1.42, -0.26, 0.02), V(0, 0.05, -0.08), V(1.42, -0.26, 0.02)], 0.022, 44, 6));
  const inside = (x, z) => { let c = false; for (let i = 0, j = out.length - 1; i < out.length; j = i++) { const a = out[i], q = out[j]; if ((a.z > z) !== (q.z > z) && x < (q.x - a.x) * (z - a.z) / (q.z - a.z) + a.x) c = !c; } return c; };
  for (const s of [-1, 1]) for (let k = -W; k <= W; k++) { let run = []; const flush = () => { if (run.length > 2) P2.push(rope([run[0], run[run.length >> 1], run[run.length - 1]], 0.0065, 8, 4)); run = []; }; for (let i = -24; i <= 24; i++) { const x = i * 0.06, z = s * x * 0.62 + k * 0.125; if (inside(x, z)) run.push(V(x, -0.16 * abs(x) ** 1.4 - 0.012 + 0.012 * s, z)); else flush(); } flush(); }
  mesh(merge(P2), cord, K); const face = mesh(mask.geometry, shell, K); face.scale.setScalar(1.15); face.position.set(0, 0.14, 0.2); face.rotation.set(-0.75, 0, 0);
  const tails = [-0.5, 0, 0.5].map((x, i) => { const segs = []; let p = joint(x, -0.03, 0.42 + (i === 1 ? 0.42 : -0.1), K); for (let k = 0; k < 6; k++) { mesh(rope([V(), V(0, 0, 0.12), V(0, 0, 0.25)], 0.016 - k * 0.0018, 6, 5), cord, p); segs.push(p); p = joint(0, 0, 0.245, p); } return segs; }); K.visible = false;
  return { K, tails, G, B, legs, arms, head, strands, lamp, paper, cord, shell, maskG: mask.geometry };
}
