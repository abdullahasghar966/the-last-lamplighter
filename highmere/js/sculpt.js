// Sculpting toolkit: noise, signed-distance shapes, surface meshing, lofts, hair locks, textures.
import * as THREE from 'three';
import { PACK, meshKey, unpackMesh } from './pack.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const h = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
export const fbm3 = (x, y, z, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };

// ---------- signed distance shapes ----------
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ellipsoid = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
export const capsule = (x, y, z, a, b, ra, rb = ra) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(ra, rb, t);
};
export const roundBox = (x, y, z, cx, cy, cz, hx, hy, hz, r) => {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};

// Naive surface nets with vertices snapped to the true surface.
export function meshSDF(sdf, min, max, h, colour) {
  const key = meshKey(min, max, h), made = unpackMesh(key); if (made) return made;
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), B = 5;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = sdf(min[0] + (i + B / 2) * h, min[1] + (j + B / 2) * h, min[2] + (k + B / 2) * h), far = Math.abs(c) > B * h * 1.7;
    for (let c2 = k; c2 < Math.min(k + B, nz); c2++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++)
      val[id(a, b, c2)] = far ? c : sdf(min[0] + a * h, min[1] + b * h, min[2] + c2 * h);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let q = 0; q < 8; q++) { c[q] = val[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, s = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) {
      const t = c[a] / (c[a] - c[b]);
      x += lerp(a & 1, b & 1, t); y += lerp((a >> 1) & 1, (b >> 1) & 1, t); z += lerp(a >> 2, b >> 2, t); s++;
    }
    vid[id(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + x / s) * h, min[1] + (j + y / s) * h, min[2] + (k + z / s) * h);
  }
  const quad = (a, b, c2, d, flip) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; flip ? idx.push(a, c2, b, a, d, c2) : idx.push(a, b, c2, a, c2, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[id(i, j, k)] < 0;
    if (s !== val[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s);
    if (s !== val[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s);
    if (s !== val[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Float32Array(N * 3).fill(1), e = h * 0.6;
  for (let v = 0; v < N; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx, gy, gz;
    for (let it = 0; it < 2; it++) {
      gx = sdf(x + e, y, z) - sdf(x - e, y, z); gy = sdf(x, y + e, z) - sdf(x, y - e, z); gz = sdf(x, y, z + e) - sdf(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (!it) { const d = clamp(sdf(x, y, z), -h, h); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    nor.set([gx, gy, gz], v * 3);
    uv.set(Math.abs(gy) > 0.7 ? [x * 6, z * 6] : Math.abs(gx) > Math.abs(gz) ? [z * 6, y * 6] : [x * 6, y * 6], v * 2);
    if (colour) col.set(colour(x, y, z, gx, gy, gz), v * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx); PACK.rec?.mesh(key, g, !!colour);
  return g;
}

// Parametric sheet. f(u, v) -> [x, y, z]; closed joins the u edges smoothly.
export function sheet(nu, nv, f, { closed = false, uvScale = [1, 1], extra } = {}) {
  const pos = [], uv = [], idx = [], ex = {};
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    pos.push(...f(closed && i === nu ? 0 : u, v)); uv.push(u * uvScale[0], v * uvScale[1]);
    if (extra) for (const [k, val] of Object.entries(extra(u, v))) (ex[k] ||= []).push(...(Array.isArray(val) ? val : [val]));
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  for (const k in ex) g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(ex[k], 4) : new THREE.Float32BufferAttribute(ex[k], ex[k].length / (pos.length / 3)));
  g.setIndex(idx); g.computeVertexNormals();
  if (closed) {
    const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) { const p = j * (nu + 1), q = p + nu; a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z); }
  }
  return g;
}

// Smooth interpolation in a table of rows whose first column is the key.
export function table(rows) {
  const wide = Math.max(...rows.map(r => r.length)); rows = rows.map(r => [...r, ...Array(wide - r.length).fill(0)]);
  return t => {
    let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], s = clamp((t - b[0]) / (c[0] - b[0]));
    return b.slice(1).map((_, k) => { k++; const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * (c[0] - b[0]), s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * b[k] + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * c[k] + (s3 - s2) * m1; });
  };
}

// Tapered lock or tube along a path; outward(p) orients the flat side.
export function lock(path, width, thick, outward, { seg = 18, sides = 10, sway = 0, shape, tint = [1, 1, 1] } = {}) {
  const T = new THREE.Vector3(), N = new THREE.Vector3(), Bn = new THREE.Vector3(), P = [];
  for (let i = 0; i <= seg; i++) P.push(new THREE.Vector3(...path(i / seg)));
  const prof = shape || (u => Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.8) * (0.55 + 0.45 * smooth(0, 0.3, u)));
  return sheet(sides, seg, (() => {
    let last = -1;
    return (u, v) => {
      const i = Math.round(v * seg), p = P[i];
      if (i !== last) { last = i; T.subVectors(P[Math.min(seg, i + 1)], P[Math.max(0, i - 1)]).normalize(); N.set(...outward(p)).addScaledVector(T, -N.dot(T)).normalize(); Bn.crossVectors(T, N); }
      const a = -u * Math.PI * 2, w = Math.max(0.0002, width * prof(v)), t = Math.max(0.0002, thick * prof(v)), ridge = 1 + 0.16 * Math.cos(a * 3);
      const c = Math.cos(a) * w * ridge, s = Math.sin(a) * t * ridge - Math.abs(Math.cos(a)) * t * 0.5;
      return [p.x + Bn.x * c + N.x * s, p.y + Bn.y * c + N.y * s, p.z + Bn.z * c + N.z * s];
    };
  })(), { closed: true, uvScale: [1, 1], extra: (u, v) => { const k = (0.46 + 0.54 * smooth(0, 0.55, v)) * (1 + 0.75 * Math.exp(-(((v - 0.36 - 0.03 * Math.sin(u * 12)) / 0.07) ** 2))); return { sway: sway * v * v, color: tint.map(c => c * k) }; } });
}

export function merge(list) {
  const names = ['position', 'normal', 'uv', ...['color', 'sway', 'skinIndex', 'skinWeight'].filter(n => list.every(g => g.attributes[n]))], out = new THREE.BufferGeometry(), idx = [];
  let base = 0;
  for (const n of names) {
    const s = list[0].attributes[n].itemSize, tot = list.reduce((a, g) => a + g.attributes[n].count, 0), A = n === 'skinIndex' ? new Uint16Array(tot * s) : new Float32Array(tot * s);
    let o = 0; for (const g of list) { A.set(g.attributes[n].array, o); o += g.attributes[n].count * s; }
    out.setAttribute(n, new THREE.BufferAttribute(A, s));
  }
  for (const g of list) { const c = g.attributes.position.count; if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < c; i++) idx.push(i + base); base += c; }
  out.setIndex(idx); return out;
}

// ---------- procedural textures ----------
export function canvasTexture(w, h, draw, { srgb = true, repeat, bake } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; if (bake && PACK.img[bake]) c.getContext('2d').drawImage(PACK.img[bake], 0, 0); else { draw(c.getContext('2d'), w, h); if (bake) PACK.rec?.img(bake, c, srgb); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
// Height function (tileable by torus mapping if needed) -> normal map.
export function normalMap(size, height, strength, repeat = [1, 1], bake) {
  const H = new Float32Array(size * size);
  if (!(bake && PACK.img[bake])) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = height(x / size, y / size);
  return canvasTexture(size, size, g => {
    const im = g.createImageData(size, size), at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = 1 / Math.hypot(dx, dy, 1), o = (y * size + x) * 4;
      im.data[o] = (dx * l * 0.5 + 0.5) * 255; im.data[o + 1] = (dy * l * 0.5 + 0.5) * 255; im.data[o + 2] = (l * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { srgb: false, repeat, bake });
}
// Seamless fbm on the unit square.
export function tileNoise(u, v, f, o = 4, seed = 0) {
  let s = 0, a = 0.5;
  for (let i = 0; i < o; i++) {
    const x = u * f, y = v * f, xi = Math.floor(x), yi = Math.floor(y); let p = x - xi, q = y - yi; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q);
    const h = (m, n) => hash3((xi + m) % f, (yi + n) % f, seed + i * 17);
    s += a * (lerp(lerp(h(0, 0), h(1, 0), p), lerp(h(0, 1), h(1, 1), p), q) * 2 - 1); f *= 2; a *= 0.5;
  }
  return s;
}

// ---------- shared wind ----------
export const wind = { uTime: { value: 0 }, uGust: { value: 1 } };
const windCode = `
  #include <begin_vertex>
  { float s = sway; vec3 q = position;
    float a = uTime * 2.3 + q.y * 5.0 + q.x * 3.0, b = uTime * 3.7 - q.y * 7.0 + q.z * 4.0;
    transformed += s * uDrag;
    transformed += s * uGust * vec3(sin(a) * .055 + sin(b) * .02 + .05, cos(b) * .018, sin(a * .8 + 1.3) * .05 - .035); }`;
const still = { value: new THREE.Vector3() };
export function windy(mat, drag = still) {
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = wind.uTime; s.uniforms.uGust = wind.uGust; s.uniforms.uDrag = drag;
    s.vertexShader = 'attribute float sway; uniform float uTime, uGust; uniform vec3 uDrag;\n' + s.vertexShader.replace('#include <begin_vertex>', windCode);
  };
  mat.customProgramCacheKey = () => 'windy';
  return mat;
}
export const windyDepth = drag => windy(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), drag);
