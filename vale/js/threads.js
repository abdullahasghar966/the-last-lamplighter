// Promises you can see: red threads strung between people and things, which Iori can cut.
import * as THREE from 'three';
import { buildCord } from './cord.js';
const { sin, min, max } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function buildThreads({ scene, camera, G }) {
  const live = new Map(), free = []; const get = p => (typeof p === 'function' ? p() : p);
  const line = (a, b, sag, t, n = 22, k0 = 0, k1 = 1) => Array.from({ length: n }, (_, i) => { const u = k0 + (k1 - k0) * i / (n - 1), p = V().lerpVectors(a, b, u); p.y -= sag * 4 * u * (1 - u); p.x += 0.05 * sin(t * 1.7 + u * 9) * 4 * u * (1 - u); return p; });
  const T = {
    // a and b are points, or functions that return a point. strands draws several side by side for a thick promise
    add(id, a, b, o = {}) { T.remove(id); const s = { a, b, sag: 0.35, strands: 1, glow: 0.1, cut: 0, t: Math.random() * 9, grow: o.grow ? 0 : 1, ...o, cords: [] }; for (let i = 0; i < s.strands * 2; i++) s.cords.push(free.pop() || buildCord(scene, camera)); live.set(id, s); return s; },
    remove(id) { const s = live.get(id); if (!s) return; for (const c of s.cords) { c.hide(); free.push(c); } live.delete(id); },
    clear() { for (const id of [...live.keys()]) T.remove(id); }, has: id => live.has(id) && !live.get(id).cut,
    // the two halves spring back to their ends and fade
    cut(id) { const s = live.get(id); if (!s || s.cut) return; s.cut = 0.001; const m = V().lerpVectors(get(s.a), get(s.b), 0.5); m.y -= s.sag; G.fx.burst(m, '#ff4a4a', 34, 3.4, { grav: 1.5, life: 0.9 }); G.fx.flash(m, '#ffffff', 1.1, 0.18); G.sound.play('clang'); },
    pluck(id) { const s = live.get(id); if (s) s.glow = 2; },
    update(dt) { for (const [id, s] of live) { s.t += dt; s.glow = max(0.1, s.glow - dt * 1.6); s.grow = min(1, s.grow + dt * 0.8); if (s.cut && (s.cut += dt * 1.5) >= 1) { T.remove(id); continue; } const a = get(s.a), b = get(s.b);
      for (let i = 0; i < s.strands; i++) { const o = (i - (s.strands - 1) / 2) * 0.05, A = V(a.x, a.y + o, a.z + o * 0.7), B = V(b.x, b.y + o, b.z - o * 0.7), k = s.cut ? 0.5 * (1 - s.cut) ** 2 : 0.5; s.cords[i * 2].draw(line(A, B, s.sag * (1 + s.cut), s.t + i, 22, 0, s.cut ? k : s.grow), s.t, s.glow); if (s.cut) s.cords[i * 2 + 1].draw(line(A, B, s.sag * (1 + s.cut), s.t + i, 22, 1 - k, 1), s.t, s.glow); else s.cords[i * 2 + 1].hide(); } } }
  };
  return T;
}
