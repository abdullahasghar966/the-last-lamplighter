// The last night of the festival in Lower Lowhem: strings of paper lanterns, seen only in the prologue.
import * as THREE from 'three';
import { POI, height } from './terrain.js';
const { sin, cos, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function buildFestival(scene, halo) {
  const G = new THREE.Group(), [hx, hz] = POI.hamlet, n = 9, tops = [], dark = new THREE.MeshLambertMaterial({ color: 0x3a3732 }), lit = []; G.visible = false; scene.add(G);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + 0.2, x = hx + sin(a) * 11.5, z = hz + cos(a) * 11.5, y = height(x, z), p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 7).translate(0, 2.2, 0), dark); p.position.set(x, y, z); p.castShadow = true; G.add(p); tops.push(V(x, y + 4.3, z)); }
  const mid = V(hx, height(hx, hz) + 5.6, hz), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.7, 8).translate(0, 2.85, 0), dark); pole.position.set(hx, height(hx, hz), hz); G.add(pole);
  const string = (a, b, sag, k) => { const P = u => a.clone().lerp(b, u).add(V(0, -sag * 4 * u * (1 - u), 0)), L = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 13 }, (_, i) => P(i / 12))); G.add(new THREE.Line(L, new THREE.LineBasicMaterial({ color: 0x25272c }))); for (let i = 1; i < k; i++) lit.push(P(i / k).add(V(0, -0.24, 0))); };
  for (let i = 0; i < n; i++) { string(tops[i], tops[(i + 1) % n], 0.7, 5); if (i % 2 === 0) string(tops[i], mid, 0.6, 5); }
  const paper = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 9).scale(1, 1.25, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), lit.length), M4 = new THREE.Matrix4(), C = ['#ffd9a0', '#ffe9c8', '#f4d08a', '#e8ecf4'].map(c => new THREE.Color(c).multiplyScalar(1.35)); lit.forEach((p, i) => { paper.setMatrixAt(i, M4.makeTranslation(p.x, p.y, p.z)); paper.setColorAt(i, C[i % 4]); }); G.add(paper);
  const glow = lit.map((p, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: C[i % 4], transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.setScalar(1.7); G.add(s); return s; });
  // lights: where the moving town lights may settle. k fades the whole festival out as the water takes it
  return { G, lights: tops.concat(mid), show(on) { G.visible = on; }, dim(k) { paper.material.color.setScalar(0.12 + 0.88 * k); for (const s of glow) s.material.opacity = 0.32 * k; } };
}
