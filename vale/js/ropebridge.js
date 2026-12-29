// The great rope bridge north of Lowhem: the first link in the chain that ties the islands together.
// Laid out along one line. u runs from the Lowhem end (0) to the far shore (LEN), v is sideways.
import * as THREE from 'three';
import { height } from './terrain.js';
const { sin, cos, abs, min, max, atan, atan2, hypot, PI, round } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const A = [114, 8], B = [215, -75], TH = atan2(B[1] - A[1], B[0] - A[0]), C = cos(TH), S = sin(TH), SAG = 2.6;
export const LEN = hypot(B[0] - A[0], B[1] - A[1]), WIDE = 3.6;
export const span = (u, v = 0) => [A[0] + u * C - v * S, A[1] + u * S + v * C]; // line to world
export const alongSpan = (x, z) => [(x - A[0]) * C + (z - A[1]) * S, -(x - A[0]) * S + (z - A[1]) * C]; // world to line
export const onSpan = (x, z, pad = 9) => { const [u, v] = alongSpan(x, z); return abs(v) < pad && u > -16 && u < LEN + 16; };
export function buildRopeBridge({ hash, placer, box, lampP }) {
  const put = placer(A[0], 0, A[1], -TH), ya = height(...A) + 1.3, yb = height(...B) + 1.3, deckY = u => { const t = min(1, max(0, u / LEN)); return ya + (yb - ya) * t - 4 * SAG * t * (1 - t); };
  const n = round(LEN / 0.82), w = LEN / n, WOOD = ['#7b6c56', '#6c5f4c', '#857660', '#74654f'], ROPE = ['#a8966f', '#9a8963', '#b3a27c'];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * w, a = atan((deckY(u + 0.4) - deckY(u - 0.4)) / 0.8); put('wood', box(w - 0.05, 0.13, WIDE * 2 + 0.3 * ((i * 7) % 5) / 5, u, deckY(u) - 0.065, 0.06 * ((i * 3) % 5 - 2), 0, a), WOOD[(i * 5) % 4]); }
  // a rope of three strands laid round each other
  const tube = (f, r, seg, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: seg + 1 }, (_, i) => f(i / seg))), seg, r, sides), lay = (f, R, len) => { for (let k = 0; k < 3; k++) put('wood', tube(t => { const p = f(t), a = t * len / 3.4 * 2 * PI + k * 2.094; return p.add(V(0, sin(a) * R * 0.52, cos(a) * R * 0.52)); }, R * 0.62, round(len / 1.1)), ROPE[k]); };
  const T0 = 3, T1 = LEN - 3, top = u => (u < LEN / 2 ? ya : yb) + 11.4, hang = u => { const t = (u - T0) / (T1 - T0), a = top(0), b = top(LEN), mid = deckY(LEN / 2) + 2.2, dip = (a + b) / 2 - mid; return a + (b - a) * t - 4 * dip * t * (1 - t); };
  for (const s of [-1, 1]) {
    lay(t => { const u = T0 + (T1 - T0) * t; return V(u, hang(u), s * (WIDE + 0.75)); }, 0.62, LEN); lay(t => V(-1 + (LEN + 2) * t, deckY(-1 + (LEN + 2) * t) - 0.42, s * 2.3), 0.4, LEN);
    for (const [u0, u1] of [[T0, -12], [T1, LEN + 12]]) { const [x, z] = span(u1, s * (WIDE + 2.2)), g = height(x, z); lay(t => V(u0 + (u1 - u0) * t, top(u0) + (g + 0.2 - top(u0)) * t, s * (WIDE + 0.75 + 1.45 * t)), 0.62, 19); put('stone', box(2.6, 2.4, 2.4, u1, g + 0.5, s * (WIDE + 2.2)), '#a8a59e'); hash.box(x, z, 1.3, 1.2, -TH, g + 1.8); }
    for (let u = 6; u < LEN - 5; u += 3.4) { const y0 = deckY(u), y1 = hang(u); if (y1 - y0 > 1.3) put('wood', new THREE.CylinderGeometry(0.045, 0.045, y1 - y0, 5).translate(u, (y0 + y1) / 2, s * (WIDE + 0.55)), '#b3a27c'); }
    for (let i = 0; i <= 26; i++) { const u = LEN * i / 26; put('wood', box(0.14, 1.25, 0.14, u, deckY(u) + 0.5, s * (WIDE + 0.05)), '#4f463b'); } for (const h of [0.55, 1.08]) put('wood', tube(t => V(LEN * t, deckY(LEN * t) + h - 0.09 * abs(sin(t * 26 * PI)), s * (WIDE + 0.05)), 0.045, 104, 5), '#a8966f');
    for (let i = 0; i < 12; i++) { const u = LEN * (i + 0.5) / 12, [x, z] = span(u, s * (WIDE + 0.12)); hash.box(x, z, LEN / 24 + 0.1, 0.16, -TH, max(deckY(u - 4.2), deckY(u + 4.2)) + 1.1); }
    for (const [u0, y] of [[T0, ya], [T1, yb]]) { const v = s * (WIDE + 0.95), [x, z] = span(u0, v), g = height(x, z) - 2; put('stone', box(1.9, y + 11 - g, 1.7, u0, (y + 11 + g) / 2, v), '#bdbab2'); for (const h of [0.4, 6.5, 11]) put('stone', box(2.2, 0.4, 2, u0, y + h, v), '#96938c'); hash.box(x, z, 0.95, 0.85, -TH, y + 11); const f = u0 < 9 ? -1 : 1; put('paint', box(0.05, 4.2, 1.1, u0 + f * 0.98, y + 8.3, v), '#e4e4e0'); put('paint', box(0.06, 4.2, 0.24, u0 + f * 0.98, y + 8.3, v), '#26365e'); }
  }
  for (const [u0, y] of [[T0, ya], [T1, yb]]) { put('wood', box(1, 0.8, WIDE * 2 + 3.2, u0, y + 11.5, 0), '#453c33'); put('wood', box(0.6, 0.45, WIDE * 2 + 1.6, u0, y + 9.6, 0), '#453c33'); }
  for (const [u0, u1] of [[-4.6, 0.2], [LEN - 0.2, LEN + 4.6]]) { const u = (u0 + u1) / 2, y = deckY(u), [x, z] = span(u), g = min(height(...span(u0, 3)), height(...span(u1, -3)), height(...span(u0, -3)), height(...span(u1, 3))) - 1.5; put('stone', box(u1 - u0, y - g, WIDE * 2 + 2.6, u, (y + g) / 2 - 0.02, 0), '#b4b1a9'); hash.deck(x, z, (u1 - u0) / 2, WIDE + 1.3, -TH, y); // a step down on to the grass
    const e = u0 < 0 ? u0 - 0.5 : u1 + 0.5; put('stone', box(1, 1.4, 5, e, y - 1.35, 0), '#a8a59e'); const [ex, ez] = span(e); hash.deck(ex, ez, 0.5, 2.5, -TH, y - 0.65); }
  for (let i = 0; i < 6; i++) { const u = LEN * (i + 0.5) / 6, s = i % 2 ? 1 : -1, [x, z] = span(u, s * WIDE), y = deckY(u); put('wood', new THREE.CylinderGeometry(0.05, 0.07, 2.6, 7).translate(u, y + 1.3, s * WIDE), '#25303a'); put('wood', new THREE.ConeGeometry(0.24, 0.2, 6).translate(u, y + 2.96, s * WIDE), '#25303a'); put('glow', new THREE.SphereGeometry(0.14, 10, 8).scale(1, 1.3, 1).translate(u, y + 2.68, s * WIDE)); lampP.push(V(x, y + 2.68, z)); }
  { const [x, z] = span(LEN / 2); hash.deck(x, z, LEN / 2 + 0.4, WIDE + 0.1, -TH, u => deckY(u + LEN / 2)); }
  return { deckY, yaw: atan2(C, S) }; // yaw: facing the far shore
}
