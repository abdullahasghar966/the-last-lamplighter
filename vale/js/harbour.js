// Lowhem harbour: a boardwalk along the shore, three net lofts joined by catwalks, and a jetty out to the old wharf.
// Straight lines here run along x (out to the water) and z (along the shore).
import * as THREE from 'three';
import { height } from './terrain.js';
import { sheet, merge, rng, canvasTexture } from './sculpt.js';
const { sin, cos, abs, min, max, PI, floor, round, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Y1 = 8.7, Y2 = 12.6, Y3 = 16.5, Y4 = 20.4; // boardwalk, then the loft floors
export const WHARF = { x0: 178, x1: 206, z0: 32, z1: 54, nx: 7, nz: 5, y: Y1 }, JETTY = 43, BOAT = [138.4, 79], GAP = [234, 44];
const WOOD = ['#6e6353', '#776b5b', '#655b4d', '#7d7161'], DARK = '#463e35';

// a small open boat, pointing along +z
export function makeBoat(M, tint, hull = '#6b7484') {
  const G = new THREE.Group(), P = [], L = 2.5, W = 0.78, shell = off => sheet(18, 22, (u, v) => { const t = v * 2 - 1, k = Math.pow(max(0, 1 - abs(t) ** 2.6), 0.5), a = (u - 0.5) * PI, w = (W - off) * k; return [sin(a) * w, 0.52 - (0.6 - off) * cos(a) * (0.45 + 0.55 * k) + 0.2 * abs(t) ** 3, t * (L - off)]; }, {});
  P.push(tint(shell(0), hull), tint(shell(0.05), '#8a7f6c')); const b = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z); for (const z of [-1.2, 0.1, 1.3]) P.push(tint(b(1.36 - abs(z) * 0.16, 0.05, 0.26, 0, 0.38, z), '#8d7e66')); P.push(tint(b(0.9, 0.03, 3.4, 0, 0.06, 0), '#776b5b'));
  { const m = new THREE.Mesh(merge(P), M.wood); m.castShadow = m.receiveShadow = true; G.add(m); }
  const oars = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.74, 0.58, 0.1); const m = new THREE.Mesh(merge([new THREE.CylinderGeometry(0.022, 0.026, 2.3, 7).rotateZ(PI / 2).translate(s * 0.55, 0, 0), new THREE.BoxGeometry(0.55, 0.02, 0.15).translate(s * 1.8, 0, 0)]), new THREE.MeshLambertMaterial({ color: 0x8d7e66 })); m.castShadow = true; o.rotation.z = -s * 0.24; o.add(m); G.add(o); return o; });
  return { G, oars };
}

export function buildHarbour({ scene, hash, placer, box, tint, M, lampP }) {
  const put = placer(0, 0, 0, 0), r = rng(77), pick = a => a[floor(r() * a.length)], cyl = (x, z, y0, y1, R = 0.16) => put('wood', new THREE.CylinderGeometry(R, R * 1.1, y1 - y0, 8).translate(x, (y0 + y1) / 2, z), DARK);
  // a deck of boards. The boards run across the longer side
  const deck = (x0, x1, z0, z1, y, o = {}) => {
    const w = x1 - x0, d = z1 - z0, long = o.along ? o.along === 'x' : w > d, n = round((long ? w : d) / 0.58); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, j = (r() - 0.5) * 0.08; put('wood', long ? box(w / n - 0.035, 0.09, d + j, x0 + w * k, y - 0.05 + (r() - 0.5) * 0.016, (z0 + z1) / 2) : box(w + j, 0.09, d / n - 0.035, (x0 + x1) / 2, y - 0.05 + (r() - 0.5) * 0.016, z0 + d * k), pick(WOOD)); }
    for (const s of [0.08, 0.92]) put('wood', long ? box(w, 0.24, 0.2, (x0 + x1) / 2, y - 0.21, z0 + d * s) : box(0.2, 0.24, d, x0 + w * s, y - 0.21, (z0 + z1) / 2), DARK);
    if (o.legs !== false) for (let x = x0 + 0.5; x <= x1; x += max(3.6, (w - 1) / round(max(1, (w - 1) / 5)))) for (const z of long ? [z0 + 0.35, z1 - 0.35] : Array.from({ length: round(d / 5) + 1 }, (_, i) => z0 + 0.4 + i * (d - 0.8) / round(d / 5))) { const g = height(x, z); if (g < y - 0.5) cyl(x, z, max(2, g - 0.6), y - 0.1); }
    hash.deck((x0 + x1) / 2, (z0 + z1) / 2, w / 2 + 0.12, d / 2 + 0.12, 0, y);
  };
  // stairs along z, climbing from (za, ya) to (zb, yb)
  const stairs = (x, za, ya, zb, yb, w = 1.9) => { const n = 14, dz = zb - za, dy = yb - ya; for (let i = 0; i < n; i++) put('wood', box(w, 0.08, abs(dz) / n + 0.07, x, ya + dy * (i + 1) / n - 0.05, za + dz * (i + 0.5) / n), pick(WOOD)); const a = Math.atan2(dy, abs(dz)), L = hypot(dz, dy); for (const s of [-1, 1]) { put('wood', box(0.1, 0.3, L, x + s * w / 2, (ya + yb) / 2 - 0.14, (za + zb) / 2, -Math.sign(dz) * a), DARK); put('wood', box(0.07, 0.07, L, x + s * w / 2, (ya + yb) / 2 + 0.95, (za + zb) / 2, -Math.sign(dz) * a), DARK); } hash.deck(x, (za + zb) / 2, w / 2 + 0.05, abs(dz) / 2 + 0.25, 0, (u, v) => ya + dy * min(1, max(0, ((v + (za + zb) / 2) - za) / dz))); };
  const rail = (x0, z0, x1, z1, y) => { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 2)), al = abs(x1 - x0) > abs(z1 - z0); for (const h of [0.55, 1]) put('wood', al ? box(L, 0.07, 0.07, (x0 + x1) / 2, y + h, z0) : box(0.07, 0.07, L, x0, y + h, (z0 + z1) / 2), DARK); for (let i = 0; i <= n; i++) put('wood', box(0.1, 1.05, 0.1, x0 + (x1 - x0) * i / n, y + 0.5, z0 + (z1 - z0) * i / n), DARK); };
  const lamp = (x, y, z) => { put('wood', new THREE.CylinderGeometry(0.05, 0.07, 2.6, 7).translate(x, y + 1.3, z), '#25303a'); put('wood', new THREE.ConeGeometry(0.24, 0.2, 6).translate(x, y + 2.96, z), '#25303a'); put('glow', new THREE.SphereGeometry(0.14, 10, 8).scale(1, 1.3, 1).translate(x, y + 2.68, z)); lampP.push(V(x, y + 2.68, z)); };

  // ---------- boardwalk and jetty ----------
  deck(125, 135, 18, 86, Y1); for (const z of [22, 58, 85]) lamp(125.6, Y1, z); lamp(134.4, Y1, 40.4); lamp(134.4, Y1, 46); lamp(156, Y1, 41.2);
  deck(135, 178, JETTY - 2, JETTY + 2, Y1); rail(135.4, JETTY + 1.95, 176, JETTY + 1.95, Y1);

  // ---------- the lofts ----------
  const nets = [], net = (a, b, y0, y1, sag = 0.5) => { const w = hypot(b[0] - a[0], b[1] - a[1]); nets.push(sheet(10, 8, (u, v) => { const q = 4 * u * (1 - u); return [a[0] + (b[0] - a[0]) * u, y1 + (y0 - y1) * v - sag * q * (1 - v * 0.4), a[1] + (b[1] - a[1]) * u + 0.12 * sin(v * 5 + u * 7)]; }, { uvScale: [w * 1.6, (y1 - y0) * 1.6] })); };
  function loft(zc, floors, top, roof) {
    const x0 = 134, x1 = 145, z0 = zc - 5, z1 = zc + 5; for (const x of [x0 + 0.15, 139.5, x1 - 0.15]) for (const z of [z0 + 0.15, z1 - 0.15]) { cyl(x, z, 2, top + 3.1, 0.15); hash.circle(x, z, 0.2, 1e9); }
    for (const y of floors) deck(x0, x1, z0, z1, y, { legs: y === Y1, along: 'z' }); for (const x of [x0 + 0.15, x1 - 0.15]) put('wood', box(0.22, 0.26, 10, x, top + 3.1, zc), DARK); for (const z of [z0 + 0.15, z1 - 0.15]) put('wood', box(11, 0.26, 0.22, 139.5, top + 3.1, z), DARK);
    for (const s of [-1, 1]) put('roof', new THREE.BoxGeometry(13, 0.16, 6.3).rotateX(s * 0.5).translate(139.5, top + 4.55, zc + s * 2.72), roof); for (const x of [x0 + 0.1, x1 - 0.1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, top + 3.1, z0, x, top + 3.1, z1, x, top + 5.75, zc], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); put('wood', g, '#5c5347'); }
    for (const y of floors) { for (let i = 0; i < 18; i++) if (r() < 0.93) put('wood', box(0.56, 1.1 + r() * 0.1, 0.05, x0 + 0.5 + i * 0.6, y + 0.55, z1 - 0.1), pick(WOOD)); net([x1 - 0.1, z0 + 0.4], [x1 - 0.1, z1 - 0.4], y + 0.5, y + 2.9); if (y !== Y1) rail(x1 - 0.12, z0, x1 - 0.12, z1, y); }
  }
  loft(34, [Y1, Y2], Y2, '#566379'); loft(52, [Y1, Y2, Y3], Y3, '#4a566c'); loft(70, [Y1, Y2, Y3, Y4], Y4, '#5c6b70');
  stairs(132.95, 41, Y1, 33, Y2); deck(136, 138.4, 39, 47, Y2, { legs: false }); rail(136.05, 39.2, 136.05, 46.8, Y2); rail(138.35, 39.2, 138.35, 46.8, Y2);
  stairs(132.95, 56, Y2, 48, Y3); deck(140, 142.4, 57, 65, Y3, { legs: false }); rail(140.05, 57.2, 140.05, 64.8, Y3); rail(142.35, 57.2, 142.35, 64.8, Y3);
  stairs(132.95, 74, Y3, 66, Y4); for (const [z, y] of [[33, Y2], [48.4, Y3], [66.4, Y4]]) for (const k of [0, 8]) cyl(132.1, z + k, 2, y - 0.1 - k * 0.4, 0.1);

  // ---------- things lying about ----------
  const crate = (x, y, z, s = 0.75) => { put('wood', box(s, s, s, x, y + s / 2, z), '#85765f'); for (const k of [-1, 1]) put('wood', box(s + 0.03, 0.09, s + 0.03, x, y + s / 2 + k * s * 0.42, z), '#5f5548'); if (y === Y1) hash.box(x, z, s / 2, s / 2, 0, y + s); }, barrel = (x, y, z) => { put('wood', new THREE.LatheGeometry([[0.001, 0], [0.24, 0], [0.3, 0.42], [0.24, 0.84], [0.001, 0.84]].map(p => new THREE.Vector2(...p)), 12).translate(x, y, z), '#6f6250'); if (y === Y1) hash.circle(x, z, 0.32, y + 0.84); }, coil = (x, y, z) => { for (let i = 0; i < 4; i++) put('wood', new THREE.TorusGeometry(0.34 - i * 0.02, 0.05, 6, 20).rotateX(PI / 2).translate(x, y + 0.05 + i * 0.085, z), '#a39a83'); };
  for (const [x, z] of [[137, 30.4], [137.9, 30.6], [143, 37], [136, 49], [143.5, 55], [137, 67], [142, 73], [126.2, 50], [126.3, 51]]) crate(x, Y1, z, 0.65 + r() * 0.3); for (const [x, z] of [[143.8, 30.4], [138, 56], [136, 73.4], [126.1, 30], [126.2, 72]]) barrel(x, Y1, z); for (const [x, y, z] of [[141, Y2, 31], [142.6, Y2, 50], [137, Y3, 55], [143, Y3, 67.4], [136.6, Y4, 74], [130, Y1, 60], [177, Y1, 41.8]]) coil(x, y, z); for (const [x, y, z] of [[143.8, Y2, 37.6], [136, Y2, 54.8], [143.6, Y3, 49], [142.4, Y2, 72], [143.5, Y4, 73.6]]) crate(x, y, z, 0.7);
  for (const [a, b, y0, y1] of [[[136, 36], [142, 36], Y2 + 0.7, Y2 + 2.9], [[136.5, 51], [143.5, 51], Y1 + 0.6, Y1 + 3.3], [[137, 53.5], [143, 53.5], Y3 + 0.8, Y3 + 2.9], [[136, 68], [143, 68], Y3 + 0.7, Y3 + 3.2], [[126, 62], [126, 70], Y1 + 0.3, Y1 + 2]]) net(a, b, y0, y1, 0.35); for (const z of [62, 70]) cyl(126, z, Y1, Y1 + 2.1, 0.07);
  const netM = new THREE.MeshLambertMaterial({ color: 0xb9b49f, side: THREE.DoubleSide, alphaTest: 0.35, map: canvasTexture(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#ded8c2'; g.lineWidth = 3.4; g.beginPath(); for (const [a, b, c, d] of [[0, 0, 64, 64], [64, 0, 0, 64]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); }, { repeat: [1, 1] }) }), netMesh = new THREE.Mesh(merge(nets), netM); netMesh.castShadow = true; scene.add(netMesh);

  // ---------- boats and the breakwater ----------
  for (const [x, z, a, c] of [[139, 25.5, 0.1, '#7a7f6c'], [150, 38.6, 1.5, '#86796a'], [163, 47.6, 1.62, '#5f6f74']]) { const b = makeBoat(M, tint, c); b.G.position.set(x, 7.52, z); b.G.rotation.y = a; scene.add(b.G); }
  const boat = makeBoat(M, tint, '#3f6ea0'); boat.G.position.set(BOAT[0], 7.52, BOAT[1]); scene.add(boat.G); // Kihei's boat
  const rock = new THREE.IcosahedronGeometry(1, 1); for (const [a, b] of [[[226, -14], [GAP[0], GAP[1] - 9]], [[GAP[0], GAP[1] + 9], [224, 100]]]) { const n = 17; for (let i = 0; i < n; i++) { const k = i / (n - 1), s = 1.7 + r() * 1.5; put('stone', rock.clone().rotateY(r() * 6).scale(s, s * 0.8, s).translate(a[0] + (b[0] - a[0]) * k + (r() - 0.5) * 2, 7.1 + r() * 0.7, a[1] + (b[1] - a[1]) * k), pick(['#8d9096', '#7d8086', '#9a9ca0'])); } }
  for (const s of [-1, 1]) { cyl(GAP[0], GAP[1] + s * 8, 5, 11.6, 0.2); put('glow', new THREE.SphereGeometry(0.24, 10, 8).translate(GAP[0], 11.9, GAP[1] + s * 8)); }

  // ---------- the old wharf: a floor that can be broken up ----------
  const W = WHARF, pw = (W.x1 - W.x0) / W.nx, pd = (W.z1 - W.z0) / W.nz, B = []; for (let i = 0; i < 8; i++) B.push(tint(box(pw / 8 - 0.04, 0.1, pd - 0.05, -pw / 2 + (i + 0.5) * pw / 8, -0.05 + (i % 3) * 0.008, 0), WOOD[i % 4])); for (const s of [-1, 1]) B.push(tint(box(pw, 0.22, 0.22, 0, -0.22, s * pd * 0.36), DARK));
  const floorM = new THREE.InstancedMesh(merge(B), M.wood, W.nx * W.nz), O = new THREE.Object3D(), whole = new Uint8Array(W.nx * W.nz).fill(1), mid = i => [W.x0 + (i % W.nx + 0.5) * pw, W.z0 + (floor(i / W.nx) + 0.5) * pd], lay = i => { const [x, z] = mid(i); O.position.set(x, W.y, z); O.rotation.set(0, i % 2 ? PI : 0, 0); O.scale.setScalar(whole[i] ? 1 : 0.0001); O.updateMatrix(); floorM.setMatrixAt(i, O.matrix); floorM.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < whole.length; i++) lay(i); floorM.castShadow = floorM.receiveShadow = floorM.userData.loose = true; floorM.frustumCulled = false; scene.add(floorM); const cellAt = (x, z) => { const a = floor((x - W.x0) / pw), b = floor((z - W.z0) / pd); return a < 0 || b < 0 || a >= W.nx || b >= W.nz ? -1 : b * W.nx + a; };
  const cx = (W.x0 + W.x1) / 2, cz = (W.z0 + W.z1) / 2; hash.deck(cx, cz, (W.x1 - W.x0) / 2 + 0.1, (W.z1 - W.z0) / 2, 0, (u, v) => { const i = cellAt(min(W.x1 - 0.01, max(W.x0, cx + u)), cz + v); return i < 0 || whole[i] ? W.y : -99; });
  for (let i = 0; i <= W.nx; i++) for (const z of [W.z0, cz - pd / 2, cz + pd / 2, W.z1]) cyl(W.x0 + i * pw, z, 2, i % 2 ? W.y - 0.1 : z === W.z0 || z === W.z1 ? W.y + 1.1 : W.y - 0.1, 0.17); lamp(W.x0 + 0.5, W.y, W.z0 + 0.5); lamp(W.x0 + 0.5, W.y, W.z1 - 0.5);

  // ---------- nets that something has tied across the way: 'in' shuts the jetty, 'out' shuts the wharf ----------
  const tangles = {}; for (const [k, x] of [['in', 137.4], ['out', 177.2]]) { const g = new THREE.Group(), T = []; for (let i = 0; i < 3; i++) T.push(sheet(10, 9, (u, v) => [x + (i - 1) * 0.3 + 0.2 * sin(v * 6 + u * 4 + i), Y1 + 3.7 * (1 - v) - 0.5 * 4 * u * (1 - u) * (1 - v), JETTY - 2.3 + 4.6 * u], { uvScale: [6, 5] })); const m = new THREE.Mesh(merge(T), netM); m.castShadow = true; g.add(m); for (let i = 0; i < 6; i++) { const a = V(x, Y1 + r() * 3.6, JETTY - 2.3), b = V(x, Y1 + r() * 3.6, JETTY + 2.3), c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b), 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())), M.gild); c.material = new THREE.MeshLambertMaterial({ color: 0x4a4238 }); c.position.lerpVectors(a, b, 0.5); g.add(c); } g.visible = false; scene.add(g); tangles[k] = { g, wall: hash.box(x, JETTY, 0.4, 2.6, 0, -1e9) }; }
  const tangle = (k, on) => { tangles[k].g.visible = on; tangles[k].wall.top = on ? Y1 + 6 : -1e9; };

  return { boat, tangle, makeBoat: c => makeBoat(M, tint, c), lofts: { a: [139, 34], b: [139, 52], c: [139, 70] },
    wharf: { mid, cellAt, whole: i => !!whole[i], count: whole.length, break(i) { if (!whole[i]) return false; whole[i] = 0; lay(i); return true; }, mend() { whole.fill(1); for (let i = 0; i < whole.length; i++) lay(i); }, nearest(x, z) { let b = 0, bd = 1e9; for (let i = 0; i < whole.length; i++) if (whole[i]) { const [a, c] = mid(i), d = hypot(a - x, c - z); if (d < bd) { bd = d; b = i; } } return mid(b); } } };
}
