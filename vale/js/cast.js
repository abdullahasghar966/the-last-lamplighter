// The cast of Highmere: original characters, sculpted, rigged and animated entirely in code.
import * as THREE from 'three';
import { clamp, lerp, smooth, rng, noise3, fbm3, smin, smax, ellipsoid, capsule, roundBox, meshSDF, sheet, table, lock, merge, canvasTexture, normalMap, tileNoise, windy, windyDepth } from './sculpt.js';
import { real } from './real.js';
import { buildChains, driveChains } from './cloth.js';

const { sin, cos, PI, abs, hypot, max, min, exp } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

export const CAST = {
  toren: { id: 'toren', seed: 0, ivory: '#cfc3ac', coral: '#b8442f', ink: '#23263f', brass: 0xc99545, trim: '#c08a3a', trim2: '#e2b566', flame: 0x59ffe0, trousers: 0x4a4038, leather: 0x35211c, boots: 0x4a2c22, lining: 0x9c3730, sheen: 0xffe6c8, stain: '110,80,60',
    skin: [0.69, 0.43, 0.3], jaw: 0.044, hair: 'swept', hairInk: [0.026, 0.078, 0.092], streak: [0.5, 0.12, 0.07], hairSheen: 0x3f9aa0, brow: ['#1d4650', '#0c2027'], iris: ['#d9bf95', '#9c8292', '#6d5a88', '#372c50', '#15101f'], weapon: 'lantern', guard: -1, hem: () => 0.45, scarf: true },
  ilva: { id: 'ilva', seed: 4.2, ivory: '#40345a', coral: '#b8954e', ink: '#8f88a4', brass: 0xd8dce8, trim: '#e6cf94', trim2: '#fff0c4', flame: 0xa77bff, trousers: 0x2a2233, leather: 0x1f1a28, boots: 0x2a2233, lining: 0x6a3fc0, sheen: 0xb9a0ff, stain: '20,10,40',
    skin: [0.73, 0.5, 0.385], jaw: 0.038, hair: 'long', hairInk: [0.42, 0.39, 0.46], streak: [0.34, 0.16, 0.72], hairSheen: 0xe8dcff, brow: ['#8a7fa6', '#544a70'], iris: ['#e8cf94', '#c4954c', '#8a5c26', '#472a10', '#1d1007'], weapon: 'fork', guard: 1, hem: u => 0.45 + 0.34 * Math.pow(Math.abs(u - 0.5) * 2, 2.2) + 0.2 * Math.exp(-(((u - 0.5) / 0.035) ** 2)) + 0.1 * (u - 0.5), scarf: false }
};
let COL = CAST.toren, Q = 1; const inertiaRef = { value: null };
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k).clone(); };

// ---------- skeleton ----------
const S = 0.309, C = 0.951, UP = 0.27, FO = 0.24;
const BONES = [
  ['hips', -1, 0, 0.93, 0], ['spine', 0, 0, 1.05, 0], ['chest', 1, 0, 1.2, -0.005], ['neck', 2, 0, 1.4, -0.015], ['head', 3, 0, 1.455, -0.005],
  ['upR', 2, -0.158, 1.358, -0.01], ['foR', 5, -0.158 - S * UP, 1.358 - C * UP, -0.01], ['haR', 6, -0.158 - S * (UP + FO), 1.358 - C * (UP + FO), -0.01],
  ['upL', 2, 0.158, 1.358, -0.01], ['foL', 8, 0.158 + S * UP, 1.358 - C * UP, -0.01], ['haL', 9, 0.158 + S * (UP + FO), 1.358 - C * (UP + FO), -0.01],
  ['thR', 0, -0.088, 0.9, 0], ['shR', 11, -0.096, 0.49, 0.012], ['ftR', 12, -0.1, 0.09, -0.012],
  ['thL', 0, 0.088, 0.9, 0], ['shL', 14, 0.096, 0.49, 0.012], ['ftL', 15, 0.1, 0.09, -0.012]
];
const trunk = y => {
  const w = [0, 0, 0, 0], a = smooth(0.97, 1.09, y), b = smooth(1.1, 1.25, y), c = smooth(1.385, 1.43, y);
  w[0] = 1 - a; w[1] = a * (1 - b); w[2] = a * b * (1 - c); w[3] = a * b * c;
  return { skinIndex: [0, 1, 2, 3], skinWeight: w };
};
const two = (a, b, w) => ({ skinIndex: [a, b, 0, 0], skinWeight: [1 - w, w, 0, 0] });

// ---------- head ----------
export function headSDF(x, y, z) {
  const ax = abs(x);
  let d = ellipsoid(x, y, z, 0, 0.148, -0.008, 0.078, 0.088, 0.093);
  d = smin(d, ellipsoid(x, y, z, 0, 0.088, 0.02, 0.064, 0.075, 0.069), 0.03);
  d = smin(d, capsule(ax, y, z, [COL.jaw, 0.056, 0.008], [0, 0.012, 0.066], 0.022, 0.0135), 0.032);
  d = smin(d, ellipsoid(ax, y, z, 0.037, 0.072, 0.052, 0.022, 0.022, 0.02), 0.045);
  d = smax(d, -ellipsoid(ax, y, z, 0.033, 0.0955, 0.1065, 0.025, 0.0165, 0.0205), 0.015);
  d = smin(d, ellipsoid(ax, y, z, 0.031, 0.1205, 0.0705, 0.028, 0.0095, 0.0145), 0.016);
  d = smin(d, capsule(x, y, z, [0, 0.104, 0.0815], [0, 0.0625, 0.0985], 0.0046, 0.0063), 0.014);
  d = smin(d, ellipsoid(ax, y, z, 0.0078, 0.0598, 0.0895, 0.0055, 0.0044, 0.0068), 0.0055);
  d = smin(d, ellipsoid(ax, y, z, 0.005, 0.0425, 0.0815, 0.0145, 0.0043, 0.0068), 0.007);
  d = smin(d, ellipsoid(x, y, z, 0, 0.0328, 0.0798, 0.0155, 0.0052, 0.0072), 0.007);
  d = smax(d, -ellipsoid(x, y, z, 0, 0.0385, 0.092, 0.017, 0.001, 0.006), 0.004);
  let e = ellipsoid(ax - 0.079 - (0.09 - y) * -0.12, y, z + (y - 0.088) * 0.25, 0, 0.088, -0.008, 0.0075, 0.027, 0.0165);
  e = smax(e, -ellipsoid(ax - 0.088, y, z, 0, 0.092, -0.005, 0.006, 0.017, 0.009), 0.005);
  d = smin(d, e, 0.008);
  d = smin(d, capsule(x, y, z, [0, 0.05, -0.02], [0, -0.1, -0.024], 0.042, 0.047), 0.03);
  return d;
}
export const faceZ = (x, y) => { let z = 0.14; for (let i = 0; i < 48; i++) { const d = headSDF(x, y, z); if (d < 1e-5) break; z -= d * 0.8; } return z; };
const skinColour = (x, y, z) => {
  const ax = abs(x), g = (cx, cy, cz, r) => exp(-((ax - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r));
  const flush = 0.1 * g(0.043, 0.066, 0.07, 0.02) + 0.5 * g(0, 0.061, 0.1, 0.01) + 0.6 * g(0.084, 0.09, -0.01, 0.022) + 0.75 * g(0, 0.037, 0.087, 0.011) + 0.25 * g(0.033, 0.1, 0.075, 0.018);
  const occ = 1 - 0.55 * smooth(0.02, -0.05, y) - 0.12 * g(0.012, 0.09, 0.08, 0.012), n = 1 + 0.035 * fbm3(x * 260, y * 260, z * 260, 2);
  const S3 = COL.skin; return [S3[0] * occ * n, S3[1] * occ * n * (1 - 0.42 * flush), S3[2] * occ * n * (1 - 0.5 * flush)];
};

function facePatch(cx, cy, w, h, off, { mirror = false, lid = null, nu = 24, nv = 20 } = {}) {
  const at = squash => (u, v) => { const x = cx + (u - 0.5) * w; let y = cy + (v - 0.5) * h; if (squash != null) y = lid + (y - lid) * squash; return [x, y, faceZ(x, y) + off]; };
  const g = sheet(nu, nv, at(null));
  if (mirror) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  if (lid != null) g.morphAttributes.position = [new THREE.BufferAttribute(sheet(nu, nv, at(0.1)).attributes.position.array, 3)];
  return g;
}
const W = 640, H = 540;
const eyePath = g => { g.beginPath(); g.moveTo(92, 322); g.bezierCurveTo(150, 170, 270, 108, 390, 118); g.bezierCurveTo(490, 128, 548, 196, 560, 268); g.bezierCurveTo(520, 370, 440, 436, 330, 440); g.bezierCurveTo(220, 440, 140, 390, 92, 322); g.closePath(); };
const eyeTextures = () => ({
  mask: canvasTexture(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.filter = 'blur(2px)'; eyePath(g); g.fill(); }, { srgb: false }),
  white: canvasTexture(W, H, g => {
    const s = g.createLinearGradient(0, 100, 0, 440); s.addColorStop(0, '#75686c'); s.addColorStop(0.36, '#c9bdb8'); s.addColorStop(1, '#e6dcd4'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    for (const x of [90, 560]) { const r = g.createRadialGradient(x, 310, 0, x, 310, 90); r.addColorStop(0, 'rgba(214,110,100,.75)'); r.addColorStop(1, 'rgba(214,110,100,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  }),
  iris: canvasTexture(W, H, g => {
    const x = 332, y = 276, R = 132, r = rng(7);
    g.save(); g.translate(x, y); g.scale(0.9, 1.04);
    let a = g.createRadialGradient(0, 40, 10, 0, 0, R); a.addColorStop(0, COL.iris[0]); a.addColorStop(0.38, COL.iris[1]); a.addColorStop(0.7, COL.iris[2]); a.addColorStop(0.92, COL.iris[3]); a.addColorStop(1, COL.iris[4]);
    g.fillStyle = a; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.save(); g.clip();
    for (let i = 0; i < 620; i++) { const t = r() * PI * 2, q = 44 + r() * 26, e = 84 + r() * 44; g.strokeStyle = r() < 0.5 ? `rgba(255,214,170,${0.08 + r() * 0.2})` : `rgba(30,10,60,${0.1 + r() * 0.22})`; g.lineWidth = 0.6 + r() * 1.7; g.beginPath(); g.moveTo(cos(t) * q, sin(t) * q); g.lineTo(cos(t + 0.05) * e, sin(t + 0.05) * e); g.stroke(); }
    a = g.createLinearGradient(0, -R, 0, R * 0.3); a.addColorStop(0, 'rgba(12,4,28,.9)'); a.addColorStop(1, 'rgba(12,4,28,0)'); g.fillStyle = a; g.fillRect(-R, -R, 2 * R, 2 * R);
    a = g.createRadialGradient(0, 100, 0, 0, 100, 90); a.addColorStop(0, 'rgba(255,226,176,.34)'); a.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = a; g.fillRect(-R, -R, 2 * R, 2 * R);
    g.restore(); g.fillStyle = '#0d0619'; g.beginPath(); g.ellipse(0, 0, 41, 44, 0, 0, 7); g.fill(); g.lineWidth = 16; g.strokeStyle = 'rgba(12,8,16,.62)'; g.beginPath(); g.arc(0, 0, R - 7, 0, 7); g.stroke(); g.restore();
    g.fillStyle = '#fff'; g.filter = 'blur(1.5px)'; g.beginPath(); g.ellipse(292, 226, 20, 23, -0.4, 0, 7); g.fill(); g.globalAlpha = 0.8; g.beginPath(); g.ellipse(384, 330, 8, 9, 0, 0, 7); g.fill();
  }),
  lash: canvasTexture(W, H, g => {
    g.lineCap = 'round'; g.fillStyle = '#120d18'; g.beginPath(); g.moveTo(70, 336); g.bezierCurveTo(140, 168, 266, 94, 392, 98); g.bezierCurveTo(500, 104, 566, 170, 612, 196); g.bezierCurveTo(596, 224, 584, 232, 574, 240); g.bezierCurveTo(576, 262, 566, 284, 556, 300); g.bezierCurveTo(550, 220, 480, 146, 386, 140); g.bezierCurveTo(270, 134, 160, 196, 70, 336); g.fill();
    g.strokeStyle = '#120d18'; for (let i = 0; i < 9; i++) { const t = i / 8, x = lerp(150, 540, t), y = 98 + 4 * ((t - 0.55) * 11) ** 2 + (t < 0.3 ? 14 : 0); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + 14); g.quadraticCurveTo(x + (t - 0.4) * 16, y - 6, x + (t - 0.35) * 46, y - 20 - 10 * t); g.stroke(); }
    g.strokeStyle = 'rgba(96,42,40,.75)'; g.lineWidth = 7; g.beginPath(); g.moveTo(556, 290); g.bezierCurveTo(516, 380, 440, 442, 330, 446); g.stroke();
    g.strokeStyle = 'rgba(120,58,50,.55)'; g.lineWidth = 7; g.beginPath(); g.moveTo(160, 132); g.bezierCurveTo(250, 56, 400, 40, 520, 92); g.stroke();
  })
});

function buildHead(tex) {
  const G = new THREE.Group(), skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, sheen: 0.12, sheenRoughness: 0.45, sheenColor: 0xff7a5a, normalMap: tex.pores, normalScale: new THREE.Vector2(0.07, 0.07), clearcoat: 0.12, clearcoatRoughness: 0.5, emissive: new THREE.Color(...COL.skin).multiply(new THREE.Color(1, 0.5, 0.4)), emissiveIntensity: 0.03 }); real(skin, 'skin');
  const head = new THREE.Mesh(meshSDF(headSDF, [-0.105, -0.095, -0.115], [0.105, 0.245, 0.115], 0.0029 * Q, skinColour), skin);
  head.castShadow = head.receiveShadow = true; G.add(head);
  const T = eyeTextures(), base = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }, eyes = [];
  for (const s of [-1, 1]) {
    const mk = (off, mat, o) => { const m = new THREE.Mesh(facePatch(0.0338 * s, 0.0942, 0.0505, 0.0395, off, { mirror: s < 0, lid: 0.0865 }), mat); m.renderOrder = o; m.receiveShadow = true; G.add(m); return m; };
    const iris = T.iris.clone(); iris.needsUpdate = true;
    eyes.push({ iris, s, parts: [
      mk(0.0004, new THREE.MeshPhysicalMaterial({ ...base, map: T.white, alphaMap: T.mask, roughness: 0.25 }), 1),
      mk(0.0007, new THREE.MeshPhysicalMaterial({ ...base, map: iris, alphaMap: T.mask, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0xffffff, emissiveMap: iris, emissiveIntensity: 0.07 }), 2),
      mk(0.0012, new THREE.MeshStandardMaterial({ ...base, map: T.lash, roughness: 0.7 }), 3)] });
    const brow = new THREE.Mesh(facePatch(0.0352 * s, 0.1195, 0.0565, 0.0215, 0.0016, { mirror: s < 0 }), new THREE.MeshStandardMaterial({ ...base, roughness: 0.7, map: canvasTexture(512, 200, g => {
      const r = rng(3); g.lineCap = 'round';
      for (let i = 0; i < 190; i++) { const t = r(), x = 40 + t * 420, y = 142 - sin(t * 2.3) * 84 + t * 24, w = 21 * sin(PI * min(1, t * 0.75 + 0.22)), o = (r() - 0.5) * 2 * w; g.strokeStyle = r() < 0.3 ? COL.brow[0] : COL.brow[1]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + 30, y + o * 0.6 - 9 + t * 16); g.stroke(); }
    }) })); brow.renderOrder = 4; G.add(brow);
  }
  const mouth = new THREE.Mesh(facePatch(0, 0.038, 0.05, 0.024, 0.0006), new THREE.MeshStandardMaterial({ ...base, roughness: 0.45, map: canvasTexture(512, 246, g => {
    g.lineCap = 'round'; g.strokeStyle = '#5b1f1f'; g.lineWidth = 8; g.beginPath(); g.moveTo(112, 104); g.bezierCurveTo(190, 142, 330, 142, 412, 88); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(404, 78); g.quadraticCurveTo(420, 86, 418, 100); g.stroke();
    g.filter = 'blur(7px)'; g.fillStyle = 'rgba(190,70,66,.42)'; g.beginPath(); g.ellipse(262, 158, 82, 20, 0, 0, 7); g.fill();
  }) })); mouth.renderOrder = 1; G.add(mouth);
  const hair = buildHair(tex); G.add(hair);
  return { G, eyes, skin, hair };
}

// ---------- hair ----------
function buildHair(tex) {
  const r = rng(41), locks = [], tail = [], G = new THREE.Group(), c0 = [0, 0.145, -0.01], R = [0.083, 0.094, 0.1];
  const out = p => [p.x - c0[0], (p.y - c0[1]) * 0.8, p.z - c0[2]];
  const ink = COL.hairInk, streak = COL.streak, inertia = inertiaRef.value;
  // azimuth 0 = front, +90 = hero's left. phi = angle from crown.
  const add = (az, sweep, p0, p1, w, { lift = 0.05, flick = 0, drop = 0, tint = ink, sway = 0.12, thick = 0.38, seg = 18 } = {}) => {
    const v = 0.8 + r() * 0.45, t = tint.map(c => c * v);
    w *= 0.92; lift *= 1.02;
    const w0 = w * 0.78, az0 = az, p1b = p1; for (let twin = 0; twin < 5; twin++) { const mid = twin === 2; az = az0 + (twin - 2) * (3.4 + r() * 3.4); p1 = p1b + (mid ? 0 : (r() - 0.6) * 14); const vv = mid ? 1 : 0.84 + r() * 0.26; w = mid ? w0 : w0 * (0.5 + r() * 0.28); const tc = t.map((c, q) => (tint === ink || (twin & 1) === 0 ? c : lerp(c, ink[q] * v, 0.75)));
    locks.push(lock(u => {
      const a = (az + sweep * u * u) * PI / 180, f = (p0 + (p1 - p0) * u) * PI / 180, s = 1.02 + lift * sin(PI * min(1, u * 1.05)) + flick * u * u * u;
      return [c0[0] + 0.012 * (1 - u) + sin(f) * sin(a) * R[0] * s, c0[1] + cos(f) * R[1] * s - drop * u * u, c0[2] + sin(f) * cos(a) * R[2] * s];
    }, w, w * thick, out, { tint: tc.map(c => c * vv), sway: sway * 0.6, seg: mid ? seg : Math.ceil(seg * 0.6), sides: mid ? 8 : 5 })); }
  };

  if (COL.hair === 'long') {
    for (let i = 0; i < 22; i++) add(72 + i * 10.3 + r() * 6, (r() - 0.5) * 10, 14, 98 + r() * 8, 0.021 + r() * 0.006, { lift: 0.07, flick: 0.3 + r() * 0.16, drop: 0.3 + r() * 0.13, sway: 0.55, thick: 0.3, seg: 24, tint: i % 7 === 3 ? streak : ink });
    for (let i = 0; i < 18; i++) add(60 + i * 14 + r() * 10, 8 + r() * 14, 6, 84 + r() * 12, 0.022 + r() * 0.006, { lift: 0.12, flick: 0.12 + r() * 0.1, drop: 0.03, tint: ink });
    [[-62, -6, 108, 0.018], [-48, -8, 100, 0.018], [-34, -12, 92, 0.018], [-20, -16, 84, 0.017], [-7, -14, 78, 0.015], [8, 16, 78, 0.015], [21, 18, 85, 0.017], [35, 14, 93, 0.018], [49, 9, 101, 0.018], [62, 6, 109, 0.018]].forEach(([az, sw, p, w], i) => { add(az, sw, 12, p + 8, w, { lift: 0.16, flick: 0.04, sway: 0.05, tint: i === 2 ? streak : ink }); add(az + 5, sw, 8, p - 4, w, { lift: 0.21, flick: 0.06, sway: 0.05 }); });
    for (const s of [-1, 1]) { add(74 * s, -6 * s, 26, 112, 0.0145, { lift: 0.1, flick: 0.12, drop: 0.2, sway: 0.4, seg: 24 }); add(82 * s, -4 * s, 24, 110, 0.0125, { lift: 0.12, flick: 0.16, drop: 0.13, sway: 0.4, tint: streak }); }
    for (let i = 0; i < 15; i++) { const ox = (r() - 0.5) * 0.05, L = 0.46 + r() * 0.16, v = 0.85 + r() * 0.35; tail.push(lock(u => [ox + ox * 2.4 * u, 0.226 + 0.05 * sin(u * 3) - L * u * u, -0.075 - 0.2 * sin(u * 1.7) + 0.02 * sin(u * 6 + i)], 0.015 + r() * 0.005, 0.008, p => [ox * 14, 0.5, -1], { seg: 30, sway: 0.25, tint: (i % 4 === 1 ? streak : ink).map(c => c * v) })); }
  } else {
  for (let i = 0; i < 15; i++) add(75 + i * 15 + r() * 8, (r() - 0.5) * 24, 18, 122 + r() * 12, 0.023 + r() * 0.006, { lift: 0.05, flick: 0.16 + r() * 0.12, drop: 0.018 + r() * 0.02 });
  for (let i = 0; i < 17; i++) add(62 + i * 15 + r() * 10, 14 + r() * 16, 8, 92 + r() * 18, 0.021 + r() * 0.007, { lift: 0.13, flick: 0.22 + r() * 0.18 });
  for (let i = 0; i < 13; i++) add(40 + i * 24 + r() * 14, 30 + r() * 20, 2, 58 + r() * 22, 0.018 + r() * 0.007, { lift: 0.2 + r() * 0.06, flick: 0.2 + r() * 0.2 });
  // swept fringe: parted above the hero's right eye, falling toward the left
  [[-58, -14, 99, 0.017], [-44, -18, 88, 0.017], [-30, -20, 78, 0.015], [-20, 8, 84, 0.015], [-10, 20, 86, 0.017], [6, 28, 89, 0.019], [19, 26, 94, 0.02], [33, 22, 100, 0.019], [48, 16, 108, 0.018]]
    .forEach(([a, s, p, w], i) => { add(a, s, 14, p + 7, w * 1.1, { lift: 0.19, flick: 0.05, tint: i === 5 ? streak : ink, sway: 0.06 }); add(a + 6, s * 0.8, 10, p - 9, w, { lift: 0.26, flick: 0.1, sway: 0.06 }); });
  for (const s of [-1, 1]) { add(76 * s, -9 * s, 30, 128, 0.0135, { lift: 0.07, flick: 0.02, drop: 0.036, sway: 0.3 }); add(86 * s, -4 * s, 26, 116, 0.017, { lift: 0.09, flick: 0.05, drop: 0.02, sway: 0.2 }); }
  for (let i = 0; i < 12; i++) add(i * 30 + r() * 16, 18 + r() * 22, 6, 40 + r() * 34, 0.018, { lift: 0.2 + r() * 0.08, flick: 0.34 + r() * 0.22, sway: 0.2 });
  // wind-blown tail, tied at the nape
  for (let i = 0; i < 15; i++) {
    const ox = (r() - 0.5) * 0.034, oy = (r() - 0.5) * 0.024, L = 0.3 + r() * 0.12, v = 0.86 + r() * 0.28;
    tail.push(lock(u => [ox + 0.09 * u * u + ox * 2 * u, 0.075 + oy - L * (0.75 * u + 0.12 * u * u), -0.104 - 0.13 * sin(u * 2.1) + 0.02 * sin(u * 7 + i)], 0.0125 + r() * 0.005, 0.0075, p => [ox * 20, 0.2, -1], { seg: 26, sway: 0.25, tint: (i === 3 ? streak : ink).map(c => c * v) }));
  }
  }
  for (let i = 0; i < 46; i++) { const a0 = r() * 6.28, f0 = 0.15 + r() * 0.8, f1 = f0 + 0.5 + r() * 1.1, sp = (r() - 0.5) * 0.9, k = 1.1 + r() * 0.12, fl = r() * 0.24; if (Math.cos(a0) > 0.3 && f1 > 1.35) continue; locks.push(lock(u => { const a = a0 + sp * u * u, f = lerp(f0, f1, u), q = k + 0.05 * sin(u * 5 + i) + fl * u * u; return [c0[0] + sin(f) * sin(a) * R[0] * q, c0[1] + cos(f) * R[1] * q, c0[2] + sin(f) * cos(a) * R[2] * q]; }, 0.0015, 0.0012, out, { tint: ink.map(c => c * 1.15), sway: 0.5, seg: 9, sides: 3 })); }
  const cap = meshSDF((x, y, z) => smax(ellipsoid(x, y, z, 0, 0.147, -0.01, 0.0825, 0.0925, 0.098), -(y - 0.092 - max(0, z + 0.02) * 0.72 - smooth(0.02, -0.08, z) * -0.03), 0.012), [-0.1, 0.03, -0.12], [0.1, 0.25, 0.1], 0.0045, () => ink.map(c => c * 0.4));
  const mat = windy(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, map: tex.strands, normalMap: tex.strandsN, normalScale: new THREE.Vector2(0.8, 0.3), sheen: 0.4, sheenColor: COL.hairSheen, sheenRoughness: 0.4, specularIntensity: 0.4, envMapIntensity: 0.6 }), inertia); real(mat, 'hair');
  const m = new THREE.Mesh(merge(locks), mat); m.receiveShadow = true;
  const c = new THREE.Mesh(cap, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); c.receiveShadow = c.castShadow = true;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0065, 10, 24), new THREE.MeshStandardMaterial({ color: COL.coral, roughness: 0.4, metalness: COL.scarf ? 0 : 0.8 })); COL.hair === 'long' ? tie.position.set(0, 0.236, -0.085) : tie.position.set(0.004, 0.066, -0.115); tie.rotation.x = COL.hair === 'long' ? 0.6 : 1.1;
  G.add(m, c, tie); G.userData.tail = merge(tail); G.userData.mat = windy(mat.clone()); real(G.userData.mat, 'hair'); return G;
}

// ---------- hands ----------
export function handSDF(grip) {
  const f = [];
  for (let i = 0; i < 4; i++) {
    const z = 0.027 - i * 0.0178, len = [0.92, 1, 0.95, 0.8][i], r = [0.0088, 0.0092, 0.0087, 0.0078][i];
    if (grip) { const p = []; for (let k = 0; k <= 5; k++) { const a = -2.75 + k * 0.9 * len; p.push([0.027 + cos(a) * 0.0245, -0.077 + sin(a) * 0.0245, z]); } f.push([p, r]); }
    else { let x = -0.002, y = -0.084, a = 0.16 + i * 0.09; const p = [[x, y, z]]; for (const l of [0.034, 0.024, 0.019]) { x += sin(a) * l * len; y -= cos(a) * l * len; a += 0.24 + i * 0.06; p.push([x, y, z * (1.03 + 0.05 * p.length)]); } f.push([p, r]); }
  }
  const th = grip ? [[0.004, -0.028, 0.03], [0.012, -0.055, 0.047], [0.034, -0.072, 0.047], [0.05, -0.084, 0.04]] : [[0.004, -0.028, 0.028], [0.013, -0.056, 0.047], [0.02, -0.084, 0.053]];
  return (x, y, z) => {
    let d = roundBox(x, y, z, -0.001, -0.052, 0, 0.0135, 0.04, 0.0375, 0.013);
    d = smin(d, capsule(x, y, z, [0, 0.075, 0], [0, -0.02, 0], 0.036, 0.024), 0.02);
    for (const [p, r] of f) { let q = 1; for (let k = 0; k < p.length - 1; k++) q = min(q, capsule(x, y, z, p[k], p[k + 1], r)); d = smin(d, q, 0.006); }
    let t = 1; for (let k = 0; k < th.length - 1; k++) t = min(t, capsule(x, y, z, th[k], th[k + 1], 0.0115 - k * 0.0008));
    return smin(d, t, 0.012);
  };
}

// ---------- cloth ----------
const RING = (rows, wt, { nu = 72, nv = 60, fold = () => 0, uvScale = [1, 1] } = {}) => { const T = table(rows), y0 = rows[0][0], y1 = rows[rows.length - 1][0]; return sheet(nu, nv, (u, v) => { const y = lerp(y0, y1, v), [rx, rz, cx = 0, cz = 0] = T(y), a = u * 2 * PI, f = fold(a, y); return [cx + sin(a) * (rx + f), y, cz + cos(a) * (rz + f)]; }, { closed: true, uvScale, extra: (u, v) => wt(lerp(y0, y1, v)) }); };
const coatT = table([[0.45, 0.285, 0.25, -0.05, 1.12], [0.7, 0.228, 0.196, -0.024, 0.92], [0.9, 0.184, 0.145, -0.004, 0.64], [1.02, 0.151, 0.115, 0, 0.44], [1.15, 0.161, 0.121, 0, 0.36], [1.27, 0.177, 0.127, -0.002, 0.34], [1.345, 0.166, 0.112, -0.008, 0.34], [1.395, 0.111, 0.085, -0.014, 0.42], [1.43, 0.08, 0.072, -0.016, 0.52]]);
const coatPoint = (u, y, off = 0) => {
  const [rx, rz, cz, gap] = coatT(y), a = lerp(gap, 2 * PI - gap, u), k = smooth(1.0, 0.5, y), fo = k * (0.019 * sin(a * 8 + 1.2 * sin(a * 3)) + 0.008 * sin(a * 17 + y * 5)) + 0.006 * fbm3(sin(a) * 4, y * 13, cos(a) * 4, 3) * (1 - k * 0.5) + off;
  return [sin(a) * (rx + fo), y + k * 0.018 * sin(a * 4), cz + cos(a) * (rz + fo)];
};
const hemY = (u, v) => lerp(COL.hem(u), 1.43, v);
const coatExtra = y => ({ ...trunk(y), sway: 0.85 * smooth(0.92, 0.42, y) ** 1.4 });

function armSleeve(s, bu, bf) {
  const T = table([[-0.052, 0.002], [-0.046, 0.026], [-0.03, 0.046], [0, 0.058], [0.05, 0.061], [0.16, 0.056], [0.27, 0.05], [0.36, 0.049], [0.44, 0.052], [0.485, 0.056]]), B = BONES[bu];
  return sheet(48, 70, (u, v) => {
    const t = lerp(-0.052, 0.485, v), a = -s * u * 2 * PI * -1, bump = exp(-(((t - 0.27) / 0.06) ** 2)), [r0] = T(t), f = 0.0065 * bump * sin(t * 190 + 2 * sin(a)) + 0.006 * sin(t * 62 + a * 2 + 1.5 * sin(a * 2 + t * 20)) * smooth(0.02, 0.12, t) + 0.011 * fbm3(cos(a) * 2 + s * 5, t * 22, sin(a) * 2, 3), r = r0 + f;
    const lx = cos(-a) * r, lz = sin(-a) * r;
    return [B[2] + s * S * t + lx * C, B[3] - C * t + s * lx * S, B[4] + lz];
  }, { closed: true, uvScale: [1, 1], extra: (u, v) => two(bu, bf, smooth(0.23, 0.31, lerp(-0.052, 0.485, v))) });
}
function leg(b0, s) {
  const T = table([[0.36, 0.062, 0.064], [0.49, 0.068, 0.07], [0.6, 0.074, 0.078], [0.75, 0.086, 0.094], [0.88, 0.092, 0.104], [0.95, 0.088, 0.1]]);
  return sheet(40, 60, (u, v) => { const y = lerp(0.36, 0.95, v), a = u * 2 * PI, [rx, rz] = T(y), k = exp(-(((y - 0.47) / 0.09) ** 2)), f = 0.006 * k * sin(y * 150 + sin(a) * 2) + 0.005 * fbm3(sin(a) * 2 + s, y * 16, cos(a) * 2, 3); return [s * lerp(0.098, 0.085, v) + sin(a) * (rx + f), y, 0.008 + cos(a) * (rz + f)]; }, { closed: true, extra: (u, v) => { const y = lerp(0.36, 0.95, v), w = smooth(0.53, 0.45, y), h = smooth(0.86, 0.95, y) * 0.5; return { skinIndex: [b0, b0 + 1, 0, 0], skinWeight: [(1 - w) * (1 - h), w * (1 - h), h, 0] }; } });
}
export const bootSDF = (x, y, z) => {
  let d = roundBox(x, y, z, 0, -0.072, 0.045, 0.043, 0.02, 0.128, 0.02);
  d = smax(d, hypot(x * 1.25, (z - 0.045) * 0.62) - 0.083 + max(0, -z) * 0.05, 0.02);
  let u = smin(ellipsoid(x, y, z, 0, -0.045, 0.1, 0.04, 0.034, 0.066), capsule(x, y, z, [0, -0.03, -0.012], [0, 0.03, 0.002], 0.044, 0.05), 0.05);
  u = smin(u, capsule(x, y, z, [0, 0, 0.02], [0, -0.03, 0.08], 0.04, 0.036), 0.03);
  return smin(min(d, 1), u, 0.004);
};

function cloakEmblem(g, x, y, s) { // a lantern with six rays, the mark of Highmere
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle = COL.trim; g.lineWidth = 7; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-34, -40); g.lineTo(34, -40); g.lineTo(46, 40); g.lineTo(-46, 40); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-46, -40); g.lineTo(0, -82); g.lineTo(46, -40); g.stroke(); g.beginPath(); g.arc(0, -94, 12, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(26, 6, 0, 28); g.quadraticCurveTo(-26, 6, 0, -26); g.fill(); for (let i = 0; i < 9; i++) { const a = PI * (0.12 + 0.76 * i / 8), L = i % 2 ? 128 : 160; g.beginPath(); g.moveTo(cos(a) * 88, sin(a) * 88 - 4); g.lineTo(cos(a) * L, sin(a) * L - 4); g.stroke(); } g.restore();
}

export function heroTextures() {
  const weave = (n, k) => (u, v) => { const x = u * n, y = v * n, o = (Math.floor(x) + Math.floor(y)) % 2; return (o ? sin(PI * (x % 1)) : sin(PI * (y % 1))) * k + tileNoise(u, v, 8, 3) * 0.5; };
  const strandH = (u, v) => tileNoise(u, 0.5 + v * 0.02, 32, 3, 5);
  return {
    weave: normalMap(256, weave(64, 0.5), 1.3, [9, 9]), twill: normalMap(256, (u, v) => sin((u * 40 + v * 40) * 2 * PI) * 0.4 + tileNoise(u, v, 8, 3) * 0.4, 1, [5, 7]),
    leather: normalMap(256, (u, v) => { const n = tileNoise(u, v, 24, 3, 9); return -abs(n) * 1.6 + tileNoise(u, v, 6, 2, 3) * 0.5; }, 3, [1.6, 1.6]),
    pores: normalMap(256, (u, v) => tileNoise(u, v, 90, 2, 21), 1.2, [2, 2]), strandsN: normalMap(256, strandH, 5, [2, 1]),
    strands: canvasTexture(256, 256, g => { const r = rng(5); g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { const x = r() * 256; g.strokeStyle = r() < 0.55 ? `rgba(40,40,50,${r() * 0.4})` : `rgba(255,255,255,${r() * 0.5})`; g.lineWidth = 0.6 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 16, 256); g.stroke(); } }, { repeat: [2, 1] })
  };
}

// ---------- staff ----------
function buildStaff(tex) {
  const G = new THREE.Group(), brass = new THREE.MeshPhysicalMaterial({ color: COL.brass, metalness: 1, roughness: 0.27, clearcoat: 0.3, normalMap: tex.leather, normalScale: new THREE.Vector2(0.12, 0.12) }), wood = new THREE.MeshPhysicalMaterial({ color: 0x3b2320, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, normalMap: tex.strandsN, normalScale: new THREE.Vector2(0.5, 0.2) });
  const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  add(new THREE.CylinderGeometry(0.0135, 0.0145, 1.72, 20), wood, 0, 0.9);
  add(new THREE.LatheGeometry([[0, 0], [0.008, 0.005], [0.02, 0.06], [0.018, 0.1], [0.021, 0.11], [0.0165, 0.13]].map(p => new THREE.Vector2(...p)), 24), brass);
  for (const y of [0.88, 1.32, 1.68]) add(new THREE.LatheGeometry([[0.015, -0.03], [0.02, -0.024], [0.0175, -0.012], [0.024, 0], [0.0175, 0.012], [0.02, 0.024], [0.015, 0.03]].map(p => new THREE.Vector2(...p)), 24), brass, 0, y);
  const wrap = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => V(cos(i * 0.9) * 0.0155, 0.93 + i * 0.004, sin(i * 0.9) * 0.0155))); add(new THREE.TubeGeometry(wrap, 420, 0.0032, 6), new THREE.MeshStandardMaterial({ color: COL.coral, roughness: 0.75 }));
  const crook = [[0, 1.7, 0], [0, 1.85, -0.03], [0, 2.02, -0.05], [0, 2.16, 0.02], [0, 2.18, 0.14], [0, 2.09, 0.21], [0, 2.02, 0.17]].map(p => V(...p)), cv = new THREE.CatmullRomCurve3(crook);
  add(lock(u => cv.getPoint(u).toArray(), 0.017, 0.017, () => [1, 0, 0], { seg: 70, sides: 14, shape: u => 1 - 0.72 * u }), brass);
  for (let i = 0; i < 5; i++) { const p = cv.getPoint(0.2 + i * 0.1), q = cv.getTangent(0.2 + i * 0.1), n = V(0, q.z, -q.y).normalize(), L = 0.075 + 0.05 * sin(PI * (i + 0.6) / 5); add(lock(u => [0, p.y + n.y * L * u + 0.03 * u * u, p.z + n.z * L * u], 0.017, 0.0045, () => [1, 0, 0], { seg: 12 }), brass); }
  // the lantern swings from the crook
  const L = new THREE.Group(); L.position.set(0, 2.075, 0.145); G.add(L);
  const la = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = m === brass; L.add(o); return o; };
  la(new THREE.TorusGeometry(0.015, 0.0028, 8, 24), brass, -0.012);
  la(new THREE.LatheGeometry([[0, 0.055], [0.01, 0.05], [0.014, 0.036], [0.03, 0.022], [0.062, 0], [0.064, -0.006], [0.04, -0.008]].map(p => new THREE.Vector2(...p)), 6), brass, -0.08);
  la(new THREE.LatheGeometry([[0.04, 0.012], [0.057, 0.008], [0.06, 0], [0.045, -0.014], [0.02, -0.024], [0.008, -0.045], [0, -0.05]].map(p => new THREE.Vector2(...p)), 6), brass, -0.212);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 , o = la(new THREE.CylinderGeometry(0.003, 0.003, 0.125, 8), brass, -0.145); o.position.x = sin(a) * 0.052; o.position.z = cos(a) * 0.052; }
  la(new THREE.CylinderGeometry(0.047, 0.047, 0.12, 6, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xc8fff4, transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), -0.145);
  const flame = la(new THREE.LatheGeometry(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return new THREE.Vector2(0.023 * sin(PI * Math.pow(t, 0.62)) * (1 - t * 0.35), t * 0.092 - 0.046); }), 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.flame).multiplyScalar(3.2) }), -0.15);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: COL.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, map: canvasTexture(128, 128, g => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(0.25, 'rgba(255,255,255,.28)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }) })); halo.scale.setScalar(0.55); halo.position.y = -0.145; L.add(halo);
  const light = new THREE.PointLight(COL.flame, 1.4, 9, 1.8); light.position.y = -0.145; L.add(light);
  const w0 = V(0, 0, 0), hq = new THREE.Quaternion();
  return { G, L, flame, halo, light, tipY: 2.02, glowAt: o => flame.getWorldPosition(o), update(t, dt, st, D, glow) {
    st.glow += (glow - st.glow) * min(1, dt * 8); w0.set(0.05 * sin(t * 1.7), -1, 0.05 * sin(t * 1.3)).addScaledVector(D, min(2.4, st.tipV * 0.14)).normalize(); { const h = min(dt, 0.034), hv = st.hv ||= V(0, 0, 0), tv = st.tv ||= V(0, 0, 0), dv = st.dv ||= V(0, 0, 0); dv.copy(st.tipVel || w0.clone().set(0, 0, 0)).sub(tv); tv.add(dv); if (h > 0) { hv.addScaledVector(dv, -0.55).addScaledVector(w0.sub(st.hang), 62 * h); hv.multiplyScalar(Math.exp(-2.6 * h)); const s = hv.length(); if (s > 9) hv.multiplyScalar(9 / s); st.hang.addScaledVector(hv, h); if (st.hang.y > 0.25) st.hang.y = 0.25; st.hang.normalize(); } } // the lantern is a real pendulum L.quaternion.copy(hq.setFromUnitVectors(V(0, -1, 0), st.hang)).premultiply(G.quaternion.clone().invert());
    const fl = 1 + 0.1 * sin(t * 17) + 0.07 * sin(t * 29.3), g = st.glow; flame.scale.set(1 + 0.05 * sin(t * 13), fl * (1 + 0.35 * g), 1); light.intensity = (1 + 3 * g) * fl; halo.material.opacity = 0.42 + 0.45 * g; halo.scale.setScalar((0.5 + 1.1 * g) * (0.94 + 0.06 * fl)); } };
}

// Ilva's weapon: a tuning-fork glaive with a live charge between its tines.
function buildFork(tex) {
  const G = new THREE.Group(), steel = new THREE.MeshPhysicalMaterial({ color: 0xc9cfe6, metalness: 1, roughness: 0.2, clearcoat: 0.6 }), gold = new THREE.MeshPhysicalMaterial({ color: 0xd2ab58, metalness: 1, roughness: 0.3 }), shaft = new THREE.MeshPhysicalMaterial({ color: 0x1b1626, roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.25, normalMap: tex.strandsN, normalScale: new THREE.Vector2(0.3, 0.1) }), S1 = [], S2 = [];
  const lathe = (p, y, n = 24) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n).translate(0, y, 0), mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  mesh(new THREE.CylinderGeometry(0.0135, 0.0145, 1.46, 20).translate(0, 0.79, 0), shaft);
  S1.push(lathe([[0, -0.02], [0.006, 0], [0.02, 0.09], [0.014, 0.12], [0.022, 0.14], [0.0165, 0.17]], 0)); for (const y of [0.58, 1.2, 1.44]) S2.push(lathe([[0.015, -0.035], [0.021, -0.026], [0.017, -0.01], [0.025, 0], [0.017, 0.01], [0.021, 0.026], [0.015, 0.035]], y));
  S2.push(lathe([[0.015, 0], [0.036, 0.035], [0.04, 0.06], [0.026, 0.085], [0.016, 0.09]], 1.47, 8));
  for (const s of [-1, 1]) { S1.push(lock(u => { const a = min(1, u * 2.6), y = 1.54 + 0.62 * u; return [0, y, s * 0.066 * Math.sin(a * PI / 2) * (1 - 0.12 * u) + s * 0.02 * Math.pow(u, 6)]; }, 0.0115, 0.02, () => [1, 0, 0], { seg: 46, sides: 12, shape: u => (u < 0.9 ? 1 - 0.18 * u : Math.sqrt(max(0, 1 - ((u - 0.9) / 0.1) ** 2)) * 0.84) })); S1.push(lock(u => [0, 1.72 + 0.34 * u, s * (0.076 + 0.075 * sin(PI * min(1, u * 1.02)) * (1 - 0.3 * u))], 0.006, 0.03, () => [1, 0, 0], { seg: 26, sides: 8, shape: u => Math.pow(sin(PI * clamp(u, 0.01, 0.99)), 0.6) })); }
  mesh(merge(S1.map(g => (g.index ? g : g))), steel); mesh(merge(S2), gold);
  const wrap = new THREE.CatmullRomCurve3(Array.from({ length: 70 }, (_, i) => V(cos(i * 0.9) * 0.0155, 0.78 + i * 0.0045, sin(i * 0.9) * 0.0155))); mesh(new THREE.TubeGeometry(wrap, 300, 0.003, 6), new THREE.MeshStandardMaterial({ color: 0x7b57d6, roughness: 0.7 }));
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0).scale(0.8, 1.7, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.flame).multiplyScalar(2.6) })); core.position.y = 1.8; G.add(core);
  const arcs = [0, 1, 2].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(0xd9c4ff).multiplyScalar(2.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); l.frustumCulled = false; G.add(l); return l; });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: COL.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, map: canvasTexture(128, 128, g => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(0.25, 'rgba(255,255,255,.28)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }) })); halo.position.y = 1.8; G.add(halo);
  const light = new THREE.PointLight(COL.flame, 1.2, 8, 1.8); light.position.y = 1.85; G.add(light);
  return { G, light, halo, tipY: 2.08, glowAt: o => core.getWorldPosition(o), update(t, dt, st, D, glow) {
    st.glow += (glow - st.glow) * min(1, dt * 8); const g = st.glow, fl = 0.8 + 0.4 * Math.random(); core.rotation.y = t * 2.4; core.position.y = 1.8 + 0.015 * sin(t * 2.2); core.scale.setScalar(1 + 0.5 * g); light.intensity = (1 + 3.4 * g) * fl; halo.material.opacity = 0.35 + 0.5 * g; halo.scale.setScalar(0.42 + g);
    arcs.forEach((l, k) => { const p = l.geometry.attributes.position, y = 1.68 + 0.42 * ((k * 0.37 + t * 0.9) % 1); l.visible = Math.random() < 0.55 + g; for (let i = 0; i < 9; i++) { const u = i / 8, e = sin(PI * u); p.setXYZ(i, (Math.random() - 0.5) * 0.04 * e, y + (Math.random() - 0.5) * 0.06 * e, lerp(-0.06, 0.06, u)); } p.needsUpdate = true; }); } };
}

// ---------- assembly ----------
export async function buildCharacter(cfg, step, modest) {
  COL = cfg; Q = modest ? 1.3 : 1; const inertia = inertiaRef.value = { value: new THREE.Vector3() }, left = {};
  const root = new THREE.Group(), tex = buildCharacter.tex ||= heroTextures(), bones = [], b = {};
  for (const [name, p, x, y, z] of BONES) { const o = new THREE.Bone(); o.name = name; const q = p < 0 ? null : BONES[p]; o.position.set(x - (q ? q[2] : 0), y - (q ? q[3] : 0), z - (q ? q[4] : 0)); (q ? bones[p] : root).add(o); bones.push(o); b[name] = o; }
  const NC = 9, NS = 4, Y0 = 0.93, col = c => { const u = c / (NC - 1), lo = COL.hem(u) + 0.004; return Array.from({ length: NS + 1 }, (_, i) => coatPoint(u, lerp(Y0, lo, i / NS))); }, defs = Array.from({ length: NC }, (_, c) => ({ parent: 0, pts: col(c), stiff: 0.02, drag: 0.965, grav: 0.8, r: 0.022, wind: 1.1 })), TL = COL.scarf ? [[0.075, 0.66, 0], [0.03, 0.5, 2]] : [], tailAt = (x, L, ph, v) => [x + 0.07 * v * v * (x > 0.05 ? 1 : 0.4) + 0.012 * sin(v * 5 + ph), 1.474 - L * (0.66 * v + 0.2 * v * v), -0.1 - 0.075 * smooth(0, 0.14, v) - L * 0.36 * sin(v * 1.35)], TS = 6, long = COL.hair === 'long', HS2 = long ? 6 : 4, HO = [0, 1.461, 0.003], hairAt = v => (long ? [0, 0.226 + 0.05 * sin(v * 3) - 0.54 * v * v, -0.075 - 0.2 * sin(v * 1.7)] : [0.09 * v * v, 0.075 - 0.36 * (0.75 * v + 0.12 * v * v), -0.104 - 0.13 * sin(v * 2.1)]).map((q, i) => q + HO[i]);
  for (const [x, L, ph] of TL) defs.push({ parent: 2, pts: Array.from({ length: TS + 1 }, (_, i) => tailAt(x, L, ph, i / TS)), stiff: 0.008, drag: 0.968, grav: 0.95, r: 0.02, wind: 1.9 }); defs.push({ parent: 4, pts: Array.from({ length: HS2 + 1 }, (_, i) => hairAt(i / HS2)), stiff: 0.03, drag: 0.96, grav: 0.7, r: 0.02, wind: 1.6 });
  const chains = buildChains(bones, BONES.map(q => [q[2], q[3], q[4]]), defs), along = (ch, v) => { const n = ch.idx.length, q = clamp(v, 0, 0.9999) * n, i = Math.floor(q), f = q - i; return { skinIndex: [i ? ch.idx[i - 1] : ch.parent, ch.idx[i], 0, 0], skinWeight: [1 - f, f, 0, 0] }; };
  const skirt = (u, y) => { if (y >= Y0) return { ...trunk(y), sway: 0 }; const c = clamp(u, 0, 1) * (NC - 1), a = min(NC - 2, Math.floor(c)), f = c - a, v = (Y0 - y) / (Y0 - COL.hem(clamp(u, 0, 1)) - 0.004), A = along(chains[a], v), B = along(chains[a + 1], v); return { skinIndex: [A.skinIndex[0], A.skinIndex[1], B.skinIndex[0], B.skinIndex[1]], skinWeight: [A.skinWeight[0] * (1 - f), A.skinWeight[1] * (1 - f), B.skinWeight[0] * f, B.skinWeight[1] * f], sway: 0.08 * v * v }; };
  root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones);
  const skinned = (g, m, w) => { const o = new THREE.SkinnedMesh(g, m); root.add(o); o.bind(skeleton, new THREE.Matrix4()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (w) o.customDepthMaterial = windyDepth(inertia); return o; };
  const fixed = (g, m, bone) => { const o = new THREE.Mesh(g, m), i = BONES.findIndex(q => q[0] === bone), q = BONES[i]; o.position.set(-q[2], -q[3], -q[4]); o.castShadow = o.receiveShadow = true; b[bone].add(o); return o; };
  await step(cfg.id === 'toren' ? 'Waking Toren' : 'Calling the storm'); if (0) await step(`Sculpting ${cfg.id === 'toren' ? 'Toren' : 'Ilva'}`);
  const head = buildHead(tex); head.G.position.set(0, 0.006, 0.008); b.head.add(head.G);
  await step('Tailoring the coat');
  const nv = v => new THREE.Vector2(v, v), leather = new THREE.MeshPhysicalMaterial({ color: COL.leather, roughness: 0.5, normalMap: tex.leather, normalScale: nv(0.55), clearcoat: 0.18, clearcoatRoughness: 0.5 }); real(leather, 'leather');
  const cloth = (o, w) => { const m = new THREE.MeshPhysicalMaterial({ roughness: 0.86, normalMap: tex.weave, normalScale: nv(0.28), sheen: 0.35, sheenRoughness: 0.6, sheenColor: COL.sheen, side: THREE.DoubleSide, ...o }); return real(w ? windy(m, inertia) : m, 'cloth'); };
  const tunic = cloth({ color: COL.ink, normalMap: tex.twill, sheenColor: 0x9aa6e8 }), coral = cloth({ color: COL.coral, sheenColor: 0xff9a7a }), brass = new THREE.MeshPhysicalMaterial({ color: COL.brass, metalness: 1, roughness: 0.28, clearcoat: 0.3 });
  skinned(RING([[0.77, 0.158, 0.125], [0.88, 0.155, 0.118], [0.99, 0.133, 0.1], [1.05, 0.128, 0.096], [1.15, 0.141, 0.104], [1.26, 0.156, 0.109], [1.33, 0.146, 0.097], [1.38, 0.1, 0.075, 0, -0.01], [1.415, 0.066, 0.06, 0, -0.014]], trunk, { fold: (a, y) => 0.007 * fbm3(sin(a) * 3, y * 15, cos(a) * 3, 3) + smooth(0.95, 0.78, y) * 0.007 * sin(a * 12) }), tunic);
  const trousers = cloth({ color: COL.trousers, normalMap: tex.twill }); skinned(merge([leg(11, -1), leg(14, 1)]), trousers);
  const coatMap = canvasTexture(2048, 1400, (g, w, h) => {
    g.fillStyle = COL.ivory; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,96,70,.025)' : 'rgba(255,255,255,.04)'; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 6 + r() * 34, r() * 3, 0, 7); g.fill(); }
    const s = g.createLinearGradient(0, h - 420, 0, h); s.addColorStop(0, 'rgba(' + COL.stain + ',0)'); s.addColorStop(1, 'rgba(' + COL.stain + ',.3)'); g.fillStyle = s; g.fillRect(0, h - 420, w, 420);
    g.fillStyle = COL.coral; g.fillRect(0, h - 122, w, 84); g.fillStyle = COL.trim; g.fillRect(0, h - 134, w, 8); g.fillRect(0, h - 34, w, 8);
    for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 32, h - 114); g.lineTo(x + 54, h - 80); g.lineTo(x + 32, h - 46); g.lineTo(x + 10, h - 80); g.closePath(); g.lineWidth = 5; g.strokeStyle = COL.trim2; g.stroke(); g.beginPath(); g.arc(x + 32, h - 80, 6, 0, 7); g.fill(); }
    cloakEmblem(g, w / 2, h * 0.3, 1.25); g.lineCap = 'round';
    for (const x of [0.11, 0.89]) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(w * x - 92, h * 0.5 + 6, 184, 66); g.strokeStyle = COL.trim; g.lineWidth = 6; g.strokeRect(w * x - 96, h * 0.5, 192, 62); g.fillStyle = COL.trim; g.beginPath(); g.arc(w * x, h * 0.5 + 44, 9, 0, 7); g.fill(); }
    for (const x of [0.035, 0.965]) { g.strokeStyle = COL.trim; g.lineWidth = 5; g.beginPath(); for (let y = 0; y < h - 140; y += 8) g.lineTo(w * x + 9 * sin(y * 0.06), y); g.stroke(); g.fillStyle = COL.trim2; for (let y = 40; y < h - 160; y += 105) { g.beginPath(); g.moveTo(w * x, y - 14); g.lineTo(w * x + 11, y); g.lineTo(w * x, y + 14); g.lineTo(w * x - 11, y); g.fill(); } }
    g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 4; for (const x of [0.2, 0.42, 0.58, 0.8]) { g.beginPath(); g.moveTo(w * x, 0); g.bezierCurveTo(w * (x + 0.012), h * 0.3, w * (x - 0.012), h * 0.6, w * x, h - 140); g.stroke(); } g.strokeStyle = 'rgba(120,90,60,.5)'; g.lineWidth = 3; g.setLineDash([12, 8]); for (const x of [0.3, 0.7]) { g.beginPath(); g.moveTo(w * x, 40); g.lineTo(w * x, h - 140); g.stroke(); }
  });
  const coat = off => sheet(130, 80, (u, v) => coatPoint(u, hemY(u, v), off), { extra: (u, v) => skirt(u, hemY(u, v)) }), still0 = { value: new THREE.Vector3() }, clothW = o => real(windy(new THREE.MeshPhysicalMaterial({ roughness: 0.86, normalMap: tex.weave, normalScale: nv(0.28), sheen: 0.35, sheenRoughness: 0.6, sheenColor: COL.sheen, side: THREE.DoubleSide, ...o }), still0), 'cloth'), hung = (g, m) => { const o = skinned(g, m); o.customDepthMaterial = windyDepth(still0); return o; };
  hung(coat(0), clothW({ map: coatMap, side: THREE.FrontSide })); hung(coat(-0.006), clothW({ color: COL.lining, side: THREE.BackSide, sheenColor: 0xff8a6a }));
  const strip = (f, r, n, ex) => { const p = Array.from({ length: n + 1 }, (_, i) => V(...f(i / n))), cu = new THREE.CatmullRomCurve3(p); return sheet(8, n, (() => { let L = -1, P, N, B; return (u, v) => { if (v !== L) { L = v; P = cu.getPoint(v); const t = cu.getTangent(v); N = V(0.3, 0.2, 1).cross(t).normalize(); B = t.clone().cross(N); } const a = -u * 2 * PI; return P.clone().addScaledVector(N, cos(a) * r).addScaledVector(B, sin(a) * r).toArray(); }; })(), { closed: true, extra: (u, v) => ex(v) }); };
  hung(merge([...[0.0005, 0.9995].map(e => strip(t => coatPoint(e, hemY(e, t), -0.002), 0.0042, 100, v => skirt(e, hemY(e, v)))), strip(t => coatPoint(t, COL.hem(t), -0.002), 0.0042, 200, v => skirt(v, COL.hem(v)))]), windy(brass.clone(), still0));
  // collar, scarf and its two tails
  { const CP = table([[0, 0.085, 1.382], [0.25, 0.097, 1.418], [0.45, 0.106, 1.446], [0.55, 0.113, 1.45], [0.65, 0.12, 1.443], [0.85, 0.137, 1.412], [1, 0.15, 1.386]]), folded = off => sheet(72, 22, (u, v) => { const [r, y] = CP(v), g = lerp(0.5, 0.74, smooth(0.5, 1, v)), a = lerp(g, 2 * PI - g, u), k = 1 + 0.02 * sin(a * 5); return [sin(a) * (r + off) * k * 1.04, y - off * 0.6 - 0.012 * max(0, cos(a)) - 0.004 * v * sin(a * 3), -0.02 + cos(a) * (r + off) * 0.9]; }, { extra: (u, v) => two(2, 3, 0.3 * (1 - v)) }); skinned(folded(0), cloth({ color: COL.ivory })); const edge = t => { const [r, y] = CP(1), a = lerp(0.74, 2 * PI - 0.74, t), k = 1 + 0.02 * sin(a * 5); return [sin(a) * r * k * 1.04, y - 0.012 * max(0, cos(a)) - 0.004 * sin(a * 3), -0.02 + cos(a) * r * 0.9]; }; skinned(strip(edge, 0.0032, 90, () => two(2, 2, 0)), brass); }
  if (COL.scarf) skinned(sheet(96, 26, (u, v) => { const a = u * 2 * PI, q = v * 2 * PI, f = 0.0028 * sin(q * 5 + a * 2 + 1.6 * sin(a)) + 0.0022 * fbm3(sin(a) * 3, v * 7, cos(a) * 3, 2), R = 0.067, h = 0.031 + f, d = 0.0165 + f; return [sin(a) * (R + cos(q) * d), 1.436 + sin(q) * h - 0.02 * max(0, cos(a)) + 0.003 * sin(a * 3), -0.01 + cos(a) * (R * 0.98 + cos(q) * d)]; }, { closed: true, extra: () => two(2, 3, 0.6) }), coral);
  const tail = (T, n) => sheet(14, 60, (u, v) => { const w = lerp(0.034, 0.066, smooth(0, 0.7, v)), s = (u - 0.5) * 2, [x, y, z] = tailAt(...T, v); return [x + s * w * (1 + 0.04 * sin(v * 11 + n)), y - 0.012 * abs(s) * v, z + 0.011 * sin(s * 4 + v * 5 + n) * min(1, v * 4) + (n ? 0.012 : 0)]; }, { uvScale: [0.3, 2], extra: (u, v) => ({ ...along(chains[NC + n], v), sway: 0.05 * v * v }) });
  if (COL.scarf) hung(merge(TL.map(tail)), clothW({ color: COL.coral, sheenColor: 0xff9a7a }));
  { const g = head.hair.userData.tail.translate(...HO), p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), ch = chains[chains.length - 1], top = ch.pts[0], span = top[1] - ch.pts[HS2][1]; for (let k = 0; k < n; k++) { const y = p.getY(k), z = p.getZ(k); let best = 0, bd = 9; for (let q = 0; q <= 20; q++) { const h = hairAt(q / 20), d = (h[1] - y) ** 2 + (h[2] - z) ** 2; if (d < bd) { bd = d; best = q / 20; } } const A = along(ch, best); si.set(A.skinIndex, k * 4); sw.set(A.skinWeight, k * 4); } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); hung(g, head.hair.userData.mat); }
  const knot = fixed(new THREE.SphereGeometry(0.03, 20, 14), coral, 'chest'); knot.geometry.scale(1.35, 0.85, 0.7).translate(0.004, 1.418, -0.098);
  // sleeves with cuffs
  const sleeveM = cloth({ color: COL.ivory });
  if (!COL.scarf) skinned(sheet(72, 20, (u, v) => { const a = u * 2 * PI, y = lerp(1.38, 1.475, v), r = lerp(0.074, 0.058, smooth(0, 0.6, v)) + 0.003 * sin(v * 22); return [sin(a) * r, y, lerp(-0.014, -0.012, v) + cos(a) * r * 0.96]; }, { closed: true, extra: (u, v) => two(2, 3, 0.35 + 0.6 * v) }), tunic);
  await step('Fitting gloves and boots');
  const ends = [[-1, 5, 6, 'foR'], [1, 8, 9, 'foL']];
  skinned(merge(ends.map(e => armSleeve(e[0], e[1], e[2]))), sleeveM);
  for (const [s, bu, , fo] of ends) {
    const B = BONES[bu], at = (o, t) => { o.position.set(s * S * (t - UP), -C * (t - UP), 0); o.rotation.z = s * Math.asin(S); o.castShadow = o.receiveShadow = true; b[fo].add(o); return o; };
    at(new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0.036], [0.0595, 0.034], [0.0625, 0], [0.0655, -0.034], [0.06, -0.038], [0.045, -0.03]].map(p => new THREE.Vector2(...p)), 40), coral), 0.455);
    for (const y of [0.42, 0.49]) at(new THREE.Mesh(new THREE.TorusGeometry(y < 0.45 ? 0.06 : 0.0655, 0.0028, 8, 48).rotateX(PI / 2), brass), y);
  }
  const grip = once('grip', () => meshSDF(handSDF(true), [-0.03, -0.125, -0.055], [0.075, 0.12, 0.07], 0.0033 * Q)), open = once('open', () => meshSDF(handSDF(false), [-0.05, -0.185, -0.055], [0.075, 0.12, 0.075], 0.0033 * Q));
  const flip = g => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; return g; };
  for (const [g, h, s] of [[grip, 'haR', 1], [flip(open), 'haL', -1], [flip(grip.clone()), 'haL', -2]]) { const m = new THREE.Mesh(g, leather); m.castShadow = m.receiveShadow = true; b[h].add(m); if (s < 0) { m.userData.keep = true; left[s === -1 ? 'open' : 'fist'] = m; if (s === -2) continue; } const k = new THREE.Mesh(once('knuckle', () => meshSDF((x, y, z) => smax(ellipsoid(x, y, z, -0.013, -0.055, 0, 0.0075, 0.027, 0.03), -(abs(abs(z) - 0.011) - 0.0016), 0.003), [-0.03, -0.09, -0.04], [0.005, -0.02, 0.04], 0.0026)), brass); if (s < 0) flip(k.geometry); k.castShadow = true; b[h].add(k); }
  const boot = once('boot', () => meshSDF(bootSDF, [-0.075, -0.1, -0.09], [0.075, 0.09, 0.19], 0.0042 * Q)), sole = 0x1c1413; { const p = boot.attributes.position, c = boot.attributes.color; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.062) c.setXYZ(i, 0.35, 0.3, 0.3); }
  const bootM = real(new THREE.MeshPhysicalMaterial({ roughness: 0.52, normalMap: tex.leather, normalScale: nv(0.55), clearcoat: 0.15, clearcoatRoughness: 0.5 }), 'leather'); bootM.vertexColors = true; bootM.color.set(COL.boots);
  for (const [i, s, ft, sh] of [[11, -1, 'ftR', 'shR'], [14, 1, 'ftL', 'shL']]) {
    const m = new THREE.Mesh(boot, bootM); m.castShadow = m.receiveShadow = true; m.rotation.y = 0; b[ft].add(m);
    const col = BONES[i + 1], shaft = new THREE.Mesh(sheet(40, 30, (u, v) => { const y = lerp(0.1, 0.43, v), a = u * 2 * PI, r = table([[0.1, 0.051], [0.18, 0.054], [0.32, 0.068], [0.4, 0.076], [0.425, 0.08], [0.43, 0.077]])(y)[0] + 0.004 * sin(y * 75 + sin(a) * 2) * smooth(0.28, 0.15, y); return [s * lerp(0.1, 0.097, v) + sin(a) * r, y, lerp(-0.01, 0.01, v) + cos(a) * r]; }, { closed: true, uvScale: [2, 2] }), new THREE.MeshPhysicalMaterial({ color: COL.boots, roughness: 0.5, normalMap: tex.leather, normalScale: nv(0.5), clearcoat: 0.25, clearcoatRoughness: 0.4, side: THREE.DoubleSide })); shaft.position.set(-col[2], -col[3], -col[4]); shaft.castShadow = shaft.receiveShadow = true; b[sh].add(shaft);
    for (const [y, r] of [[0.16, 0.056], [0.27, 0.0655], [0.38, 0.0765]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.001, r, 0.02, 40, 1, true), leather); o.position.set(s * 0.099 - col[2], y - col[3], 0.0 - col[4]); o.castShadow = true; b[sh].add(o); const u = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0028, 8, 4, PI * 2).rotateZ(PI / 4), brass); u.position.set(s * 0.099 - col[2] + s * r * 0.72, y - col[3], r * 0.72 - col[4]); u.rotation.y = s * PI / 4; b[sh].add(u); }
  }
  // belt, buckle, satchel, shoulder guard
  const beltG = (y, rx, rz, h, tilt = 0) => sheet(80, 6, (u, v) => { const a = u * 2 * PI, k = sin(v * PI) * 0.0035; return [sin(a) * (rx + k), y + (v - 0.5) * h + tilt * sin(a), cos(a) * (rz + k)]; }, { closed: true, uvScale: [6, 0.4], extra: () => two(0, 1, 0.45) });
  skinned(merge([beltG(1.0, 0.1385, 0.106, 0.042), beltG(0.955, 0.157, 0.122, 0.028, -0.03)]), leather);
  const bits = [new THREE.TorusGeometry(0.026, 0.0055, 10, 6).scale(1.15, 1, 1).translate(0, 1.0, 0.112), new THREE.SphereGeometry(0.011, 16, 12).scale(1, 1, 0.5).translate(0, 1.0, 0.112)];
  fixed(merge(bits), brass, 'hips');
  const bag = fixed(once('bag', () => meshSDF((x, y, z) => min(roundBox(x, y, z, 0.2, 0.89, 0.045, 0.028, 0.056, 0.05, 0.016), roundBox(x, y, z, 0.206, 0.916, 0.045, 0.029, 0.035, 0.054, 0.014)), [0.15, 0.81, -0.03], [0.26, 0.97, 0.12], 0.0055)), leather, 'hips');
  fixed(new THREE.SphereGeometry(0.009, 14, 10).translate(0.237, 0.888, 0.045), brass, 'hips'); bag.name = 'satchel';
  const plate = k => { const s = COL.guard, B = BONES[s < 0 ? 5 : 8]; return sheet(40, 12, (u, v) => { const a = lerp(-1.2, 1.2, u) * (1 - 0.08 * k), t = lerp(-0.05, 0.036, v) + k * 0.046, r = (k ? 0.071 : lerp(0.03, 0.073, smooth(0, 0.62, v))) + 0.004 * (2 - k) + 0.006 * v + 0.003 * sin(v * PI), lx = s * cos(a) * r * 1.04, lz = sin(a) * r * 1.06; return [B[2] + s * S * t + lx * C, B[3] - C * t + s * lx * S + 0.006, B[4] + lz]; }); };
  const guard = brass.clone(); if (!COL.scarf) { guard.color.set(0x8f86b4); guard.roughness = 0.2; } guard.side = THREE.DoubleSide; guard.normalMap = tex.leather; guard.normalScale = nv(0.14);
  { const rim = k => { const g = plate(k), p = g.attributes.position, q = []; for (let i = 0; i <= 40; i++) q.push(V(p.getX(12 * 41 + i), p.getY(12 * 41 + i), p.getZ(12 * 41 + i))); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 60, 0.0026, 6); }; fixed(merge([0, 1, 2].map(plate).concat([0, 1, 2].map(rim))), guard, COL.guard < 0 ? 'upR' : 'upL'); }
  fixed(merge([[0.075, 1.35, 0.1], [0.082, 1.19, 0.116], [0.082, 1.12, 0.113], [-0.082, 1.19, 0.116], [-0.082, 1.12, 0.113]].map(p => new THREE.SphereGeometry(p[1] > 1.3 ? 0.016 : 0.0085, 18, 12).scale(1, 1, 0.55).translate(...p))), brass, 'chest');
  const staff = COL.weapon === 'fork' ? buildFork(tex) : buildStaff(tex); root.add(staff.G);

  bake(root, bones, skeleton);

  // ---------- motion: poses, clips, gait, limbs ----------
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = V(0, 0, 0), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0), m0 = new THREE.Matrix4(), rootQ = new THREE.Quaternion(), YY = V(0, 1, 0);
  const rel = (o, out) => { o.getWorldQuaternion(out); return out.premultiply(rootQ); }, local = o => root.worldToLocal(o.getWorldPosition(V(0, 0, 0)));
  const aim = (bone, from, dir) => { q1.setFromUnitVectors(from, dir); bone.quaternion.copy(rel(bone.parent, q0).invert().multiply(q1)); bone.updateMatrixWorld(true); };
  const ik = (up, lo, dU, dL, l1, l2, target, pole) => {
    const p = local(up), d = v0.subVectors(target, p), L = clamp(d.length(), 0.08, (l1 + l2) * 0.998); d.normalize();
    const a = Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)), side = v1.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), elbow = v2.copy(d).multiplyScalar(cos(a) * l1).addScaledVector(side, sin(a) * l1);
    aim(up, dU, elbow.clone().normalize()); aim(lo, dL, v3.copy(d).multiplyScalar(L).sub(elbow).normalize());
  };
  const AR = V(-S, -C, 0), AL = V(S, -C, 0), poleR = V(-0.75, -0.6, -0.5), poleL = V(0.6, -0.45, -0.7), dn = V(0, -1, 0), twL = new THREE.Quaternion().setFromUnitVectors(dn, AL);
  const legDir = i => [0, 1].map(k => V(...[2, 3, 4].map(c => BONES[i + k + 1][c] - BONES[i + k][c]))), LR = legDir(11), LL = legDir(14), len = [...LR, ...LL].map(v => { const l = v.length(); v.normalize(); return l; });
  const st = { pos: V(0, 0, 0), yaw: 0, vel: V(0, 0, 0), combat: 0, clip: null, ct: 0, from: null, cur: { ...IDLE }, phase: 0, amt: 0, hYaw: 0, hPit: 0, blink: 0, next: 2, hang: V(0, -1, 0), inert: V(0, 0, 0), lastTip: V(0, 0, 0), tipV: 0, glow: 0, lastYaw: 0, turn: 0, base: { ...IDLE }, slack: 0, run: 0, air: 0 };
  const staffQ = new THREE.Quaternion(), D = V(0, 1, 0), G3 = V(0, 0, 0), F = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), hq = new THREE.Quaternion(), tip = V(0, 0, 0), eu = new THREE.Euler();
  const handOn = (shoulder, grip, gx) => { F.subVectors(grip, shoulder); F.x *= 0.45; F.addScaledVector(D, -F.dot(D)); if (F.lengthSq() < 1e-4) F.set(0, 0, 1).addScaledVector(D, -D.z); F.normalize(); Y.copy(F).negate(); X.crossVectors(Y, D).normalize(); hq.setFromRotationMatrix(m0.makeBasis(X, Y, D)); return v3.set(gx, -0.077, 0).applyQuaternion(hq); };
  const drv = driveChains(chains, root, [[b.thR, b.shR, 0.1, 0.08], [b.shR, b.ftR, 0.08, 0.06], [b.thL, b.shL, 0.1, 0.08], [b.shL, b.ftL, 0.08, 0.06], [b.hips, b.chest, 0.115, 0.115], [b.chest, b.neck, 0.118, 0.122], [b.upL, b.foL, 0.06, 0.055], [b.upR, b.foR, 0.06, 0.055]], Array.from({ length: NC }, (_, i) => i));
  function play(name, o = {}) { st.clip = CLIPS[name]; st.name = name; st.ct = 0; st.rate = o.rate || 1; st.from = { ...st.cur }; }
  function stop() { if (st.clip) { st.cur.ry = ((st.cur.ry + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; if (abs(st.cur.ry) < 0.02) st.cur.ry = 0; } st.clip = null; }
  function update(t, dt, look) {
    // choose the pose
    for (const k in st.base) st.base[k] = lerp(lerp(lerp(IDLE[k], GUARD[k], st.combat), CARRY[k], st.run * (1 - 0.6 * st.combat)), AIR[k], st.air);
    const c = st.cur;
    if (st.clip) { st.ct += dt * st.rate; const s = sampleClip(st.clip, st.ct), w = smooth(0, 0.13, st.ct); for (const k in c) c[k] = lerp(st.from[k], s[k], w); if (st.ct >= st.clip.len) stop(); }
    else { const k = 1 - Math.exp(-dt * 9); for (const n in c) c[n] += (st.base[n] - c[n]) * k; }
    // body in the world
    const dy = ((st.yaw - st.lastYaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; st.lastYaw = st.yaw; st.turn += ((dt > 0 ? abs(dy) / dt : 0) - st.turn) * min(1, dt * 8);
    root.position.set(st.pos.x, st.pos.y + c.jy, st.pos.z); root.rotation.set(0, st.yaw + c.ry, 0); root.updateMatrixWorld(true); root.getWorldQuaternion(rootQ).invert();
    const sp = hypot(st.vel.x, st.vel.z), lx = st.vel.x * cos(st.yaw) - st.vel.z * sin(st.yaw), lz = st.vel.x * sin(st.yaw) + st.vel.z * cos(st.yaw), stride = lerp(0.42, 1.0, clamp(sp / 3.4)), duty = lerp(0.5, 0.27, smooth(2.2, 7, sp));
    st.phase = (st.phase + sp * dt * duty / stride * (1 - st.air) + min(st.turn, 4) * dt * 0.22 * (sp < 0.2 ? 1 : 0)) % 1; st.amt += (smooth(0.06, 0.4, sp) - st.amt) * min(1, dt * 9); const amt = st.amt * (c.jy > 0.05 ? 0.2 : 1) * (1 - st.air), ux = sp > 0.01 ? lx / sp : 0, uz = sp > 0.01 ? lz / sp : 0, w2 = st.phase * 2 * PI;
    const step = p => { p %= 1; if (p < duty) return [stride * (0.5 - p / duty), 0]; const q = (p - duty) / (1 - duty); return [stride * (-0.5 + smooth(0, 1, q)), sin(PI * Math.pow(q, 0.8))]; }, sr = step(st.phase), sl = step(st.phase + 0.5), hop = lerp(0.05, 0.14, clamp(sp / 3.4)) + 0.2 * smooth(3, 8, sp), tl = 0.035 * smooth(0.6, 2, st.turn) * (1 - amt);
    const feet = [[c.frx + ux * sr[0] * amt, c.frz + uz * sr[0] * amt, sr[1] * (hop * amt + tl), -0.32], [c.flx + ux * sl[0] * amt, c.flz + uz * sl[0] * amt, sl[1] * (hop * amt + tl), 0.3]];
    const br = sin(t * 1.55 + cfg.seed), slw = sin(t * 0.6 + cfg.seed); let hy = 0.912 - c.sq + 0.0025 * br - amt * (0.02 + 0.022 * cos(w2 * 2)) * (0.6 + sp * 0.25);
    feet.forEach((f, i) => { const h = hypot(f[0] - (i ? 0.088 : -0.088), f[1]); hy = min(hy, 0.124 + f[2] * 0.5 + Math.sqrt(max(0.05, 0.812 ** 2 - h * h))); });
    b.hips.position.set(0.012 * (1 - amt) + 0.005 * slw - 0.018 * amt * sin(w2), hy, c.hz); b.hips.rotation.set(c.hp + clamp(lz * 0.035, -0.12, 0.2) * (1 - st.air), c.hyaw + 0.1 * amt * sin(w2), c.hr - 0.035 * (1 - amt) - clamp(lx * 0.05, -0.15, 0.15) + 0.03 * amt * sin(w2), 'YXZ');
    b.spine.rotation.set(-0.015 + c.cp * 0.4, 0.05 + c.cy * 0.4 - 0.06 * amt * sin(w2), 0.03 + 0.006 * slw + c.cr * 0.4); b.chest.rotation.set(0.02 + 0.012 * br + c.cp * 0.6, 0.05 + c.cy * 0.6 - 0.1 * amt * sin(w2), 0.022 + c.cr * 0.6); b.chest.scale.set(1 + 0.004 * br, 1, 1 + 0.009 * br); root.updateMatrixWorld(true);
    // head and eyes
    v0.copy(look); root.worldToLocal(v0); v0.sub(v1.set(0, 1.55, 0)); const tyaw = b.hips.rotation.y + b.spine.rotation.y + b.chest.rotation.y, tp = b.hips.rotation.x + b.spine.rotation.x + b.chest.rotation.x; let yaw = Math.atan2(v0.x, v0.z), pit = Math.atan2(v0.y, hypot(v0.x, v0.z)); if (abs(yaw) > 2) { yaw = 0.3 * sin(t * 0.31 + cfg.seed); pit = 0; }
    st.hYaw += (clamp(yaw - tyaw, -1, 1) - st.hYaw) * min(1, dt * 7); st.hPit += (clamp(pit + tp, -0.5, 0.6) - st.hPit) * min(1, dt * 7);
    b.neck.rotation.set(-st.hPit * 0.4 + c.nod * 0.4, st.hYaw * 0.42, 0); b.head.rotation.set(-st.hPit * 0.5 + c.nod * 0.6, st.hYaw * 0.5, 0.03 * sin(t * 0.43 + cfg.seed) * (1 - st.combat));
    st.next -= dt; if (st.next < 0) { st.blink = 1; st.next = 1.8 + Math.random() * 3.6; } st.blink = max(0, st.blink - dt * 6.5); const bl = max(sin(PI * st.blink), c.shut), gx = clamp(st.hYaw * 0.1, -0.07, 0.07), gy = clamp(st.hPit * 0.08, -0.04, 0.04);
    for (const e of head.eyes) { e.iris.offset.set(-gx * e.s, -gy); for (const p of e.parts) p.morphTargetInfluences[0] = clamp(bl * 1.2 + 0.05 + 0.16 * st.combat); }
    // weapon, held by the right hand; it follows wherever the arm can actually reach
    const G = staff.G; D.set(c.dx, c.dy, c.dz).normalize(); staffQ.setFromUnitVectors(YY, D); G3.set(c.gx, c.gy + (st.clip ? 0 : 0.004 * br) - amt * 0.012 * cos(w2 * 2), c.gz + 0.03 * amt * sin(w2)); const planted = (1 - st.combat) * (st.clip ? 0 : 1) * (1 - amt); G3.y += 0.0;
    let sh = local(b.upR), off = handOn(sh, G3, 0.027).clone(); ik(b.upR, b.foR, AR, AR, UP, FO, v3.copy(G3).sub(off).clone(), poleR); b.haR.quaternion.copy(rel(b.foR, q0).invert().multiply(hq)); b.haR.updateMatrixWorld(true);
    G3.copy(local(b.haR)).add(off); G.quaternion.copy(staffQ); if (c.dy > 0.5) G.rotateY(-0.35 * (1 - st.combat)); G.position.copy(G3).addScaledVector(D, -c.gh); if (planted > 0.5 && !st.clip) G.position.y = max(0.004, G.position.y);
    // left arm: on the shaft, or free
    const swing = sin(w2) * amt * (0.17 + 0.12 * st.run) * (1 - c.l), free = v2.set(c.lx, c.ly + abs(swing) * 0.2, c.lz + swing + 0.03 * amt).clone(); sh = local(b.upL);
    const lg = v1.copy(G3).addScaledVector(D, c.lo).clone(), lof = handOn(sh, lg, -0.027).clone(), held = lg.sub(lof), hqL = hq.clone(); ik(b.upL, b.foL, AL, AL, UP, FO, free.lerp(held, c.l), poleL);
    const fq = rel(b.foL, new THREE.Quaternion()), loose = fq.clone().multiply(twL).multiply(q1.setFromEuler(eu.set(-0.12 + c.wx, c.wy, 0.1 + c.wz * sin(t * 9)))); b.haL.quaternion.copy(fq.invert().multiply(loose.slerp(hqL, c.l))); left.open.visible = c.l < 0.6; left.fist.visible = !left.open.visible;
    // legs
    [[b.thR, b.shR, b.ftR, LR, 0, -0.1], [b.thL, b.shL, b.ftL, LL, 2, 0.1]].forEach(([th, sn, ft, L, k, kx], i) => { const f = feet[i], air = c.jy * 0.35; ik(th, sn, L[0], L[1], len[k], len[k + 1], v3.set(f[0], 0.094 + f[2] + air + (i ? 0 : c.heel * 0.1), f[1]).clone(), v1.set(kx * 1.6, 0.1, 1).clone()); q1.setFromEuler(eu.set(clamp(f[2] * 3 + air + (i ? 0 : c.heel), 0, 1.1), f[3] * (1 - amt * 0.7), 0, 'YXZ')); eu.order = 'XYZ'; ft.quaternion.copy(rel(sn, q0).invert().multiply(q1)); });
    // cloth and hair drag behind movement
    root.updateMatrixWorld(true); staff.G.localToWorld(tip.set(0, staff.tipY, 0)); const tv = dt > 0 ? tip.distanceTo(st.lastTip) / dt : 0; st.tipV += (tv - st.tipV) * min(1, dt * 20); (st.tipVel ||= V(0, 0, 0)).subVectors(tip, st.lastTip).divideScalar(max(dt, 0.004)).clampLength(0, 14); st.lastTip.copy(tip);
    const drag = min(1, dt * 7); inertia.value.x += (clamp(-lx * 0.05 + st.turn * 0.02 * Math.sign(dy || 0), -0.24, 0.24) - inertia.value.x) * drag; inertia.value.z += (clamp(-lz * 0.055, -0.26, 0.2) - inertia.value.z) * drag; inertia.value.y += ((c.jy > st.slack ? -0.05 : c.jy > 0.02 ? 0.12 : 0) - inertia.value.y) * drag; st.slack = c.jy;
    staff.update(t, dt, st, D, c.glow); if (root.visible) drv.update(t, dt, st.pos.y);
  }
  return { cfg, root, st, chains, blast: (p, k) => drv.blast(p, k), resetCloth: () => drv.reset(), update, play, stop, staff, bones: b, head, tip: o => staff.G.localToWorld(o.set(0, staff.tipY, 0)), mid: o => staff.G.localToWorld(o.set(0, 1.5, 0)), chest: o => b.chest.getWorldPosition(o) };
}

// Merge every rigid piece into a few skinned meshes so each character costs little to draw.
function bake(root, bones, skeleton) {
  root.updateMatrixWorld(true); const groups = new Map();
  bones.forEach((bone, i) => bone.children.slice().forEach(o => {
    if (!o.isMesh || o.userData.keep) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let k = 0; k < n; k++) { si[k * 4] = i; sw[k * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); if (!groups.has(o.material)) groups.set(o.material, []); groups.get(o.material).push(g); bone.remove(o);
  }));
  for (const [m, list] of groups) { const o = new THREE.SkinnedMesh(merge(list), m); root.add(o); o.bind(skeleton, new THREE.Matrix4()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; }
}

// ---------- poses. Facing +z, right hand at -x. g = grip, d = weapon direction, l = left hand on shaft ----------
export const IDLE = { jy: 0, ry: 0, sq: 0, hz: 0, hp: 0, hyaw: -0.09, hr: 0, cp: 0, cy: 0, cr: 0, nod: 0, shut: 0, gx: -0.4, gy: 1.1, gz: 0.2, dx: -0.035, dy: 1, dz: 0.02, gh: 1.1, l: 0, lo: 0.36, lx: 0.29, ly: 0.905, lz: 0.05, wx: 0, wy: 0, wz: 0, frx: -0.112, frz: -0.035, flx: 0.128, flz: 0.06, heel: 0, glow: 0 };
export const GUARD = { ...IDLE, sq: 0.075, hp: 0.06, hyaw: -0.3, cp: 0.08, cy: -0.34, gx: -0.2, gy: 1.0, gz: 0.12, dx: 0.26, dy: 0.5, dz: 0.82, gh: 0.86, l: 1, lo: 0.32, frx: -0.17, frz: -0.24, flx: 0.12, flz: 0.25 };
export const CARRY = { ...IDLE, hp: 0.13, cp: 0.12, gx: -0.33, gy: 0.98, gz: -0.02, dx: -0.3, dy: 0.42, dz: -0.86, gh: 0.86, lx: 0.27, ly: 1.08, lz: 0.16, frx: -0.07, flx: 0.07, frz: 0, flz: 0 };
export const AIR = { ...IDLE, hp: 0.12, cp: 0.06, gx: -0.36, gy: 1.34, gz: 0.16, dx: -0.3, dy: 0.9, dz: 0.1, gh: 0.95, lx: 0.5, ly: 1.3, lz: 0.02, frx: -0.1, frz: -0.3, flx: 0.12, flz: 0.2, sq: 0.05 };
const clip = (base, ...keys) => { const k = keys.map(([t, o]) => [t, { ...base, ...o }]); return { keys: k, len: k[k.length - 1][0] }; };
function sampleClip(c, t) {
  const K = c.keys; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[max(0, i - 1)], p = K[i], q = K[i + 1], d = K[min(K.length - 1, i + 2)], h = q[0] - p[0], s = clamp((t - p[0]) / h), s2 = s * s, s3 = s2 * s, o = {};
  for (const n in p[1]) { const m0 = a === p ? 0 : (q[1][n] - a[1][n]) / (q[0] - a[0]) * h * 0.8, m1 = d === q ? 0 : (d[1][n] - p[1][n]) / (d[0] - p[0]) * h * 0.8; o[n] = (2 * s3 - 3 * s2 + 1) * p[1][n] + (s3 - 2 * s2 + s) * m0 + (3 * s2 - 2 * s3) * q[1][n] + (s3 - s2) * m1; }
  return o;
}
const T2 = 2 * PI;
export const CLIPS = {
  overhead: clip(GUARD, [0, {}], [0.27, { gx: -0.12, gy: 1.6, gz: 0, dx: -0.1, dy: 0.6, dz: -0.8, cp: -0.25, cy: 0.1, sq: 0.03, flz: 0.32 }], [0.36, { gx: -0.08, gy: 1.6, gz: 0.2, dx: 0, dy: 1, dz: 0.15, cp: -0.05, cy: 0, flz: 0.4 }], [0.46, { gx: -0.04, gy: 1.12, gz: 0.42, dx: 0.02, dy: -0.12, dz: 1, cp: 0.42, cy: -0.2, hp: 0.16, sq: 0.16, flz: 0.46, frz: -0.34 }], [0.66, { gx: -0.04, gy: 1.0, gz: 0.4, dx: 0.02, dy: -0.22, dz: 0.97, cp: 0.44, cy: -0.2, hp: 0.16, sq: 0.17, flz: 0.46, frz: -0.34 }], [1.0, {}]),
  sweep: clip(GUARD, [0, {}], [0.26, { gx: -0.38, gy: 1.18, gz: -0.06, dx: -0.88, dy: 0.22, dz: -0.4, cy: 0.65, hyaw: 0.1, lo: 0.24, sq: 0.1 }], [0.4, { gx: -0.18, gy: 1.14, gz: 0.4, dx: -0.3, dy: 0.02, dz: 0.95, cy: 0, hyaw: -0.2, lo: 0.24, cp: 0.12, sq: 0.13, flz: 0.38 }], [0.5, { gx: 0.12, gy: 1.12, gz: 0.38, dx: 0.8, dy: -0.02, dz: 0.55, cy: -0.6, hyaw: -0.4, lo: 0.2, cp: 0.12, sq: 0.13, flz: 0.38 }], [0.62, { gx: 0.16, gy: 1.14, gz: 0.3, dx: 0.96, dy: 0.05, dz: 0.1, cy: -0.75, hyaw: -0.45, lo: 0.2, sq: 0.1, flz: 0.38 }], [0.95, {}]),
  back: clip(GUARD, [0, { gx: 0.14, gz: 0.32, dx: 0.96, dy: 0.05, dz: 0.2, cy: -0.7, lo: 0.2 }], [0.16, { gx: 0.14, gy: 1.2, gz: 0.3, dx: 0.93, dy: 0.25, dz: -0.1, cy: -0.85, lo: 0.2, sq: 0.11 }], [0.3, { gx: 0, gy: 1.2, gz: 0.42, dx: 0.2, dy: 0.1, dz: 0.97, cy: -0.1, lo: 0.24, sq: 0.12, frz: 0.1, flz: 0.1 }], [0.4, { gx: -0.3, gy: 1.26, gz: 0.36, dx: -0.8, dy: 0.2, dz: 0.55, cy: 0.5, lo: 0.2, l: 0.6, frz: 0.2, flz: -0.05 }], [0.56, { gx: -0.42, gy: 1.34, gz: 0.14, dx: -0.94, dy: 0.34, dz: 0.05, cy: 0.75, l: 0, lx: 0.4, ly: 1.1, lz: 0.1, frz: 0.2, flz: -0.05 }], [0.95, {}]),
  thrust: clip(GUARD, [0, {}], [0.24, { gx: -0.3, gy: 1.14, gz: -0.24, dx: 0.12, dy: 0.04, dz: 1, cy: 0.25, lo: 0.44, sq: 0.13, hz: -0.06, frz: -0.3, flz: 0.2 }], [0.36, { gx: -0.12, gy: 1.24, gz: 0.44, dx: 0.02, dy: 0.02, dz: 1, cy: 0.05, cp: 0.18, lo: 0.1, l: 0.9, hp: 0.16, sq: 0.18, hz: 0.1, flz: 0.56, frz: -0.42 }], [0.52, { gx: -0.12, gy: 1.24, gz: 0.44, dx: 0.02, dy: 0.02, dz: 1, cy: 0.05, cp: 0.18, lo: 0.1, l: 0.9, hp: 0.16, sq: 0.18, hz: 0.1, flz: 0.56, frz: -0.42 }], [0.86, {}]),
  spin: clip(GUARD, [0, {}], [0.22, { gx: -0.36, gy: 1.16, gz: 0, dx: -0.92, dy: 0.1, dz: -0.3, cy: 0.5, l: 0.2, sq: 0.13, ry: 0.35 }], [0.42, { gx: -0.38, gy: 1.2, gz: 0.2, dx: -0.96, dy: 0.02, dz: 0.2, cy: 0.1, l: 0, lx: 0.45, ly: 1.2, lz: 0.05, jy: 0.1, ry: -2.2, frz: -0.05, flz: 0.08 }], [0.62, { gx: -0.38, gy: 1.2, gz: 0.24, dx: -0.96, dy: 0, dz: 0.25, cy: 0, l: 0, lx: 0.45, ly: 1.2, lz: 0.05, jy: 0.12, ry: -4.9, frz: -0.05, flz: 0.08 }], [0.78, { gx: -0.1, gy: 1.14, gz: 0.42, dx: 0.3, dy: -0.04, dz: 0.95, cy: -0.4, l: 0, lx: 0.4, ly: 1.1, lz: -0.1, sq: 0.16, ry: -T2, flz: 0.4 }], [0.94, { gx: 0.05, gy: 1.1, gz: 0.38, dx: 0.7, dy: 0, dz: 0.7, cy: -0.55, l: 0.2, sq: 0.16, ry: -T2, flz: 0.4 }], [1.25, { ry: -T2 }]),
  slam: clip(GUARD, [0, {}], [0.26, { sq: 0.26, cp: 0.35, gx: -0.25, gy: 0.95, gz: 0.1 }], [0.48, { jy: 0.75, gx: -0.1, gy: 1.62, gz: 0.05, dx: 0, dy: 0.8, dz: -0.6, cp: -0.3, cy: 0, frz: -0.3, flz: 0.1 }], [0.66, { jy: 0.95, gx: -0.1, gy: 1.66, gz: 0.1, dx: 0, dy: 0.95, dz: -0.3, cp: -0.35, cy: 0, frz: -0.35, flz: 0.15, glow: 1 }], [0.84, { jy: 0, gx: -0.04, gy: 1.0, gz: 0.42, dx: 0, dy: -0.3, dz: 0.95, cp: 0.55, cy: -0.1, hp: 0.2, sq: 0.27, flz: 0.42, frz: -0.32, glow: 1 }], [1.12, { gx: -0.04, gy: 0.94, gz: 0.4, dx: 0, dy: -0.32, dz: 0.95, cp: 0.55, cy: -0.1, hp: 0.2, sq: 0.27, flz: 0.42, frz: -0.32 }], [1.55, {}]),
  cast: clip(GUARD, [0, {}], [0.4, { gx: -0.36, gy: 1.36, gz: 0.18, dx: -0.12, dy: 0.98, dz: 0.1, l: 0, lx: 0.3, ly: 1.1, lz: 0.2, cp: -0.12, cy: 0.25, sq: 0.03, glow: 1 }], [0.95, { gx: -0.38, gy: 1.42, gz: 0.16, dx: -0.14, dy: 0.98, dz: 0.06, l: 0, lx: 0.28, ly: 1.15, lz: 0.16, cp: -0.16, cy: 0.35, sq: 0.03, glow: 1 }], [1.1, { gx: -0.2, gy: 1.3, gz: 0.42, dx: 0.02, dy: 0.45, dz: 0.9, l: 0, lx: 0.32, ly: 1.36, lz: 0.42, cp: 0.16, cy: -0.15, sq: 0.1, flz: 0.4, glow: 1 }], [1.45, { gx: -0.2, gy: 1.26, gz: 0.4, dx: 0.02, dy: 0.4, dz: 0.9, l: 0, lx: 0.32, ly: 1.36, lz: 0.42, cp: 0.16, cy: -0.15, sq: 0.1, flz: 0.4, glow: 0.4 }], [1.85, {}]),
  beam: clip(GUARD, [0, {}], [0.35, { gx: -0.3, gy: 1.2, gz: -0.16, dx: 0.08, dy: 0.12, dz: 1, cy: 0.2, sq: 0.15, glow: 1 }], [0.6, { gx: -0.14, gy: 1.2, gz: 0.32, dx: 0.04, dy: 0.04, dz: 1, cp: 0.2, cy: -0.05, lo: 0.2, hp: 0.14, sq: 0.18, flz: 0.44, frz: -0.42, glow: 1 }], [2.9, { gx: -0.14, gy: 1.2, gz: 0.3, dx: 0.04, dy: 0.05, dz: 1, cp: 0.26, cy: -0.05, lo: 0.2, hp: 0.2, sq: 0.21, flz: 0.48, frz: -0.46, glow: 1 }], [3.4, {}]),
  block: clip(GUARD, [0, {}], [0.14, { gx: -0.3, gy: 1.3, gz: 0.36, dx: 0.94, dy: 0.3, dz: 0.12, lo: 0.5, cy: 0, hyaw: -0.1, sq: 0.1, cp: -0.02, frz: -0.32 }], [0.34, { gx: -0.3, gy: 1.27, gz: 0.31, dx: 0.94, dy: 0.28, dz: 0.12, lo: 0.5, cy: 0, hyaw: -0.1, sq: 0.15, cp: -0.12, frz: -0.38 }], [0.62, {}]),
  parry: clip(GUARD, [0, {}], [0.13, { gx: -0.34, gy: 1.2, gz: 0.2, dx: -0.3, dy: 0.9, dz: 0.35, cy: 0.35, sq: 0.1 }], [0.27, { gx: 0.05, gy: 1.2, gz: 0.36, dx: 0.35, dy: 0.85, dz: 0.4, cy: -0.5, sq: 0.12 }], [0.6, {}]),
  hit: clip(GUARD, [0, {}], [0.1, { cp: -0.5, cr: 0.22, hp: -0.16, nod: -0.4, shut: 1, gx: -0.4, gy: 1.12, gz: 0.1, dx: -0.4, dy: 0.8, dz: 0.4, l: 0, lx: 0.45, ly: 1.2, lz: 0.2, sq: 0.08, frz: -0.42 }], [0.36, { cp: 0.38, cr: 0.1, hp: 0.12, shut: 0.7, gx: -0.36, gy: 1.0, gz: 0.2, dx: -0.2, dy: 0.95, dz: 0.2, l: 0, lx: 0.2, ly: 1.02, lz: 0.24, sq: 0.17, frz: -0.42 }], [0.85, {}]),
  dodge: clip(GUARD, [0, {}], [0.12, { sq: 0.2, hr: 0.12 }], [0.3, { jy: 0.24, hr: 0.42, cr: 0.2, sq: 0.08, gx: -0.35, gy: 1.1, gz: 0.1, dx: -0.5, dy: 0.5, dz: 0.7, l: 0.2 }], [0.46, { jy: 0, sq: 0.24, cp: 0.2, flx: 0.24, frx: -0.26 }], [0.75, {}]),
  leap: clip(GUARD, [0, {}], [0.13, { sq: 0.22, cp: 0.2 }], [0.36, { jy: 0.42, cp: 0.1, hp: 0.18, frz: 0.12, flz: 0.26, dx: -0.3, dy: 0.7, dz: 0.6 }], [0.58, { jy: 0, sq: 0.25, cp: 0.3, frz: -0.4 }], [0.9, {}]),
  kneel: clip(IDLE, [0, GUARD], [0.35, { sq: 0.2, cp: 0.4, shut: 0.8, l: 0, gx: -0.3, gy: 1.05, gz: 0.3, nod: 0.3 }], [0.75, { sq: 0.44, hz: -0.04, cp: 0.36, nod: 0.35, shut: 0.7, gx: -0.26, gy: 0.98, gz: 0.36, dx: 0, dz: 0, gh: 1, lx: 0.17, ly: 0.62, lz: 0.33, frz: -0.42, flz: 0.26, heel: 1 }], [3.2, { sq: 0.445, hz: -0.04, cp: 0.42, nod: 0.3, shut: 0.4, gx: -0.26, gy: 0.98, gz: 0.36, dx: 0, dz: 0, gh: 1, lx: 0.17, ly: 0.62, lz: 0.33, frz: -0.42, flz: 0.26, heel: 1 }], [4.1, {}]),
  victory: clip(IDLE, [0, GUARD], [0.5, { gx: -0.32, gy: 1.62, gz: 0.14, dx: -0.12, dz: 0.05, gh: 0.9, cp: -0.16, cy: 0.15, glow: 1, lx: 0.27, ly: 0.98, lz: 0.1 }], [2.4, { gx: -0.32, gy: 1.64, gz: 0.14, dx: -0.12, dz: 0.05, gh: 0.9, cp: -0.18, cy: 0.18, glow: 1, lx: 0.27, ly: 0.98, lz: 0.1 }], [3.2, {}]),
  bow: clip(IDLE, [0, {}], [0.6, { hp: 0.3, cp: 0.35, nod: 0.3, hz: -0.06, lx: 0.02, ly: 1.12, lz: 0.42, shut: 0.9 }], [1.4, { hp: 0.32, cp: 0.36, nod: 0.3, hz: -0.06, lx: 0.02, ly: 1.12, lz: 0.42, shut: 0.9 }], [2.1, {}]),
  wave: clip(IDLE, [0, {}], [0.45, { lx: 0.4, ly: 1.52, lz: 0.17, wy: 1.45, wz: 0.32, cr: -0.06 }], [2.3, { lx: 0.41, ly: 1.52, lz: 0.17, wy: 1.45, wz: 0.32, cr: -0.06 }], [2.9, {}]),
  bless: clip(IDLE, [0, {}], [0.7, { gx: -0.36, gy: 1.38, gz: 0.32, dx: -0.02, dz: 0.14, cp: -0.1, cy: -0.1, lx: 0.34, ly: 1.22, lz: 0.36, glow: 1 }], [3.4, { gx: -0.36, gy: 1.42, gz: 0.32, dx: -0.02, dz: 0.14, cp: -0.12, cy: -0.1, lx: 0.34, ly: 1.26, lz: 0.36, glow: 1 }], [4.4, {}]),
  glide: clip(AIR, [0, {}], [0.25, { gx: -0.12, gy: 1.72, gz: 0.1, dx: 0.1, dy: 1, dz: 0.12, gh: 0.7, l: 1, lo: 0.22, hp: 0.3, cp: -0.1, frz: -0.42, flz: -0.25 }], [9999, { gx: -0.12, gy: 1.72, gz: 0.1, dx: 0.1, dy: 1, dz: 0.12, gh: 0.7, l: 1, lo: 0.22, hp: 0.3, cp: -0.1, frz: -0.42, flz: -0.25 }]),
  think: clip(IDLE, [0, {}], [0.7, { lx: 0.03, ly: 1.3, lz: 0.2, nod: 0.1, cr: 0.05 }], [3, { lx: 0.03, ly: 1.31, lz: 0.2, nod: 0.05, cr: 0.06 }], [3.8, {}])
};
