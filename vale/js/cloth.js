// Cloth and hair physics: chains of weighted points (Verlet integration) that hang from the body, are pulled by gravity
// and wind, and collide with legs, torso and ground. They steer extra bones, so skinned cloth follows them exactly.
import * as THREE from 'three';
import { clamp, wind } from './sculpt.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { min, max, sin } = Math;

// defs: [{ parent, pts: [[x,y,z]...] in the character's rest pose, stiff, drag, grav, r, wind }]; adds bones to `bones`.
export function buildChains(bones, rest, defs) {
  const chains = defs.map(d => { const P = d.pts.map(p => V(...p)), par = bones[d.parent], idx = []; let up = par, upPos = V(...rest[d.parent]); const list = [];
    for (let i = 0; i < P.length - 1; i++) { const b = new THREE.Bone(); b.position.copy(P[i]).sub(upPos); up.add(b); idx.push(bones.length); bones.push(b); list.push(b); up = b; upPos = P[i]; }
    return { ...d, par, idx, list, rest: P.map((p, i) => (i ? p.clone().sub(P[i - 1]) : p.clone().sub(V(...rest[d.parent])))), len: P.map((p, i) => (i ? p.distanceTo(P[i - 1]) : 0)), p: P.map(() => V()), o: P.map(() => V()), t: P.map(() => V()) }; });
  return chains;
}
export function driveChains(chains, root, caps, sheetIds) {
  // caps: [boneA, boneB, radiusA, radiusB] (bones) ; sheetIds: chains that form one sheet, side by side
  const q = new THREE.Quaternion(), pq = new THREE.Quaternion(), rq = new THREE.Quaternion(), a = V(), b = V(), c = V(), d = V(), w = V(), last = V(1e9), C = caps.map(() => ({ a: V(), b: V() })), qs = new THREE.Quaternion(); let acc = 0, live = false; const H = 1 / 90;
  const targets = () => { for (const k of chains) { k.par.getWorldQuaternion(pq); k.par.getWorldPosition(a); k.t[0].copy(k.rest[0]).applyQuaternion(pq).add(a); for (let i = 1; i < k.t.length; i++) k.t[i].copy(k.rest[i]).applyQuaternion(pq).add(k.t[i - 1]); k.q = (k.q || new THREE.Quaternion()).copy(pq); } };
  const collide = (p, r) => { for (let i = 0; i < caps.length; i++) { const k = C[i], [, , ra, rb] = caps[i]; c.subVectors(k.b, k.a); const L = c.lengthSq() || 1, u = clamp(d.subVectors(p, k.a).dot(c) / L); c.multiplyScalar(u).add(k.a); d.subVectors(p, c); const R = ra + (rb - ra) * u + r, n = d.length(); if (n < R && n > 1e-5) p.addScaledVector(d, (R - n) / n); } };
  return { reset() { live = false; }, blast(at, power) { for (const k of chains) for (let i = 1; i < k.p.length; i++) { d.subVectors(k.p[i], at); const n = d.length(); if (n < 5) k.o[i].addScaledVector(d, -power * H / (n + 0.4)); } }, update(t, dt, ground) {
    root.getWorldPosition(a); if (a.distanceTo(last) > 1.6) live = false; last.copy(a); targets(); caps.forEach(([x, y], i) => { x.getWorldPosition(C[i].a); y.getWorldPosition(C[i].b); });
    if (!live) { live = true; acc = 0; for (const k of chains) k.t.forEach((p, i) => { k.p[i].copy(p); k.o[i].copy(p); }); }
    acc = min(acc + dt, 0.05); const n = Math.floor(acc / H); acc -= n * H; for (const k of chains) k.from = (k.from || V()).copy(k.p[0]);
    for (let s = 1; s <= n; s++) { const f = s / n, gu = 0.6 + 0.4 * sin(t * 1.3) + 0.35 * sin(t * 3.1 + 1); w.set(1.5, 0.1, 0.8).multiplyScalar(gu * wind.uGust.value);
      chains.forEach((k, ci) => { const P = k.p, O = k.o; P[0].lerpVectors(k.from, k.t[0], f); O[0].copy(P[0]);
        for (let i = 1; i < P.length; i++) { const p = P[i], o = O[i]; a.subVectors(p, o).multiplyScalar(k.drag); const v = a.length(); if (v > 0.16) a.multiplyScalar(0.16 / v); o.copy(p); p.add(a); p.y -= 9.8 * k.grav * H * H; const e = k.wind * (i / P.length) * H * H * (1 + 0.5 * sin(t * 5 + ci * 1.1 + i)); p.addScaledVector(w, e); d.copy(k.rest[i]).applyQuaternion(k.q).add(P[i - 1]); p.lerp(d, k.stiff * (1 - 0.5 * i / P.length)); } });
      for (let it = 0; it < 3; it++) { if (sheetIds) for (let j = 0; j < sheetIds.length - 1; j++) { const A = chains[sheetIds[j]], B = chains[sheetIds[j + 1]]; for (let i = 1; i < A.p.length; i++) { A.side ||= []; const L = A.side[i] ??= A.pts[i].reduce((m, v, z) => m + (v - B.pts[i][z]) ** 2, 0) ** 0.5; d.subVectors(B.p[i], A.p[i]); const n2 = d.length() || 1e-4, g = clamp(n2, L * 0.55, L * 1.2); if (g !== n2) { d.multiplyScalar((n2 - g) / n2 * 0.5); A.p[i].add(d); B.p[i].sub(d); } } }
        for (const k of chains) for (let i = 1; i < k.p.length; i++) { const p = k.p[i]; if (k.r) collide(p, k.r); if (p.y < ground + 0.03) p.y = ground + 0.03; d.subVectors(p, k.p[i - 1]); const L = d.length() || 1e-4; p.copy(k.p[i - 1]).addScaledVector(d, k.len[i] / L); } } }
    if (!n) for (const k of chains) { d.subVectors(k.t[0], k.p[0]); k.p.forEach((p, i) => { p.add(d); k.o[i].add(d); }); }
    for (const k of chains) { pq.copy(k.q); for (let i = 0; i < k.list.length; i++) { a.copy(k.rest[i + 1]).applyQuaternion(pq).normalize(); b.subVectors(k.p[i + 1], k.p[i]).normalize(); qs.setFromUnitVectors(a, b); rq.copy(qs).multiply(pq); k.list[i].quaternion.copy(q.copy(pq).invert().multiply(rq)); pq.copy(rq); } }
  } };
}

// A free cloth sheet (market canopies): points pinned along its frame, everything else sags, billows and can be hit.
export function buildSheet(nu, nv, at, pinned, mat, rimUV) {
  const W = nu + 1, N = W * (nv + 1), P = new Float32Array(N * 3), O = new Float32Array(N * 3), R = new Float32Array(N * 3), pin = new Uint8Array(N), links = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * W + i; at(i / nu, j / nv).toArray(R, k * 3); pin[k] = pinned(i, j) ? 1 : 0; uv.push(i / nu, j / nv); if (i < nu && j < nv) ix.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  P.set(R); O.set(R); const link = (a, b, s = 1) => { links.push([a, b, Math.hypot(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1], R[a * 3 + 2] - R[b * 3 + 2]) * 1.012, s]); };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * W + i; if (i < nu) link(k, k + 1); if (j < nv) link(k, k + W); if (i < nu && j < nv) { link(k, k + W + 1, 0.4); link(k + 1, k + W, 0.4); } if (i < nu - 1) link(k, k + 2, 0.15); if (j < nv - 1) link(k, k + 2 * W, 0.15); }
  const LN = links.length, LA = new Uint16Array(LN), LB = new Uint16Array(LN), LL = new Float32Array(LN), LS = new Float32Array(LN); links.forEach(([a, b, l, q], i) => { LA[i] = a * 3; LB[i] = b * 3; LL[i] = l; LS[i] = q; });
  const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3); pa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 0.6; const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; let acc = 0; const H = 1 / 45;
  return { mesh: m, center: g.boundingSphere.center.clone(), blast(p, power) { for (let k = 0; k < N; k++) if (!pin[k]) { const x = P[k * 3] - p.x, y = P[k * 3 + 1] - p.y, z = P[k * 3 + 2] - p.z, d = Math.hypot(x, y, z) + 0.5, f = power * H / (d * d); O[k * 3] -= x * f; O[k * 3 + 1] -= y * f; O[k * 3 + 2] -= z * f; } }, update(t, dt) {
    acc = min(acc + dt, 0.05); let any = false; while (acc >= H) { acc -= H; any = true; const n = g.attributes.normal.array, gu = 2.2 + 1.6 * sin(t * 0.9) + 1.1 * sin(t * 2.3 + 2);
      for (let k = 0; k < N; k++) { if (pin[k]) continue; const q = k * 3, wn = (n[q] * 0.75 + n[q + 1] * 0.25 + n[q + 2] * 0.6) * gu * (1 + 0.6 * sin(t * 4 + R[q] * 1.7 + R[q + 2] * 2.3)); for (let c = 0; c < 3; c++) { let v = (P[q + c] - O[q + c]) * 0.98; if (v > 0.14) v = 0.14; else if (v < -0.14) v = -0.14; O[q + c] = P[q + c]; P[q + c] += v + ((c === 1 ? -7 : 0) + n[q + c] * wn) * H * H; } }
      for (let it = 0; it < 3; it++) for (let i = 0; i < LN; i++) { const p = LA[i], q = LB[i], pa0 = pin[p / 3], pb = pin[q / 3]; if (pa0 && pb) continue; const x = P[q] - P[p], y = P[q + 1] - P[p + 1], z = P[q + 2] - P[p + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-4, L = LL[i], st = LS[i]; if (st < 0.3 && d > L) continue; const f = (d - L) / d * st * (pa0 || pb ? 1 : 0.5); if (!pa0) { P[p] += x * f; P[p + 1] += y * f; P[p + 2] += z * f; } if (!pb) { P[q] -= x * f; P[q + 1] -= y * f; P[q + 2] -= z * f; } } }
    if (any) { pa.needsUpdate = true; g.computeVertexNormals(); } } };
}
