// Ready-made shapes and textures. The build records what the sculpting code makes and ships it as one file, so visitors
// download the result instead of computing it. Anything missing from the file is simply made on the spot.
import * as THREE from 'three';
export const PACK = { mesh: {}, img: {}, seen: new Map(), rec: globalThis.__record || null };
export async function loadPack(url) {
  if (PACK.rec || !url) return;
  try {
    const res = await fetch(url); if (!res.ok) return;
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new Uint32Array(buf, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n + (4 - n % 4) % 4;
    for (const k in head.mesh) PACK.mesh[k] = { ...head.mesh[k], buf, at };
    await Promise.all(Object.entries(head.img).map(async ([k, [o, len]]) => { PACK.img[k] = await createImageBitmap(new Blob([new Uint8Array(buf, at + o, len)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }));
  } catch (e) { console.warn('Ready-made shapes unavailable, building them instead', e); PACK.mesh = {}; PACK.img = {}; }
}
export const meshKey = (min, max, h) => { const k = [...min, ...max, h].map(v => +v.toFixed(6)).join(','), i = PACK.seen.get(k) || 0; PACK.seen.set(k, i + 1); return `${k}#${i}`; };
export const freePack = () => { for (const k in PACK.img) PACK.img[k].close(); PACK.mesh = {}; PACK.img = {}; };
const undo = (buf, o, n, s) => { const b = new Uint8Array(buf, o, n * 2), a = new Int16Array(n); for (let i = 0; i < n; i++) { const z = b[i] | b[n + i] << 8; a[i] = ((z >>> 1) ^ -(z & 1)) + (i >= s ? a[i - s] : 0); } return a; };
export function unpackMesh(k) {
  const m = PACK.mesh[k]; if (!m) return null; const { v, i, lo, hi, col, buf, at } = m, P = new Uint16Array(undo(buf, at + m.p, v * 3, 3).buffer), Q = undo(buf, at + m.n, v * 3, 3), pos = new Float32Array(v * 3), nor = new Float32Array(v * 3), uv = new Float32Array(v * 2), c = new Float32Array(v * 3).fill(1);
  for (let j = 0; j < v * 3; j++) { const a = j % 3; pos[j] = lo[a] + P[j] / 65535 * (hi[a] - lo[a]); nor[j] = Q[j] / 1023; }
  if (col) { const C = undo(buf, at + m.c, v * 3, 3); for (let j = 0; j < v * 3; j++) c[j] = C[j] / 1023 * col; }
  for (let j = 0; j < v; j++) { const x = pos[j * 3], y = pos[j * 3 + 1], z = pos[j * 3 + 2], gx = Math.abs(nor[j * 3]), gy = Math.abs(nor[j * 3 + 1]), gz = Math.abs(nor[j * 3 + 2]); uv[j * 2] = (gy > 0.7 ? x : gx > gz ? z : x) * 6; uv[j * 2 + 1] = (gy > 0.7 ? z : y) * 6; }
  const idx = new Uint16Array(undo(buf, at + m.d, i, 1).buffer);
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(n, new THREE.BufferAttribute(a, s)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
