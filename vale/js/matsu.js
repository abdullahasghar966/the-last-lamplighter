// Matsu, who follows Iori. Literal, curious, and brave for about four seconds at a time.
import * as THREE from 'three';
import { smooth } from './sculpt.js';
import { SLACK } from './terrain.js';
import { buildBody } from './matsubody.js';
const { sin, cos, atan2, hypot, min, max, abs, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => atan2(sin(a), cos(a));

export function buildMatsu({ scene, camera, hash, me, G }) {
  const b = buildBody(), { fx } = G, pos = V(), v = V(), look = V(), M = { pos, with: false, still: 0 }; scene.add(b.G); b.G.visible = false;
  let yaw = 0, ph = 0, hy = 0, hp = 0, vy = 0, hop = 0, stuck = 0, gone = 0, size = 0;
  const near = (x, z) => { for (let a = 0; a < 6.3; a += 0.7) { const p = { x: x + sin(a) * 1.4, y: me.pos.y, z: z + cos(a) * 1.4 }; hash.push(p, 0.25); const y = hash.ground(p.x, p.z, me.pos.y + 0.8); if (y > SLACK.value + 0.05 && abs(y - me.pos.y) < 1.2) return V(p.x, y, p.z); } return me.pos.clone(); };
  // unravel in one place and wind up again beside Iori
  const appear = () => { pos.copy(near(me.pos.x, me.pos.z)); vy = 0; stuck = gone = 0; size = 0; yaw = me.yaw; fx.burst(pos.clone().setY(pos.y + 0.5), '#e0303a', 22, 2, { grav: -0.6 }); };

  // ---------- following ----------
  function follow(dt) {
    const side = me.yaw + 2.5, tx = me.pos.x + sin(side) * 1.5, tz = me.pos.z + cos(side) * 1.5, dx = tx - pos.x, dz = tz - pos.z, d = hypot(dx, dz), far = hypot(me.pos.x - pos.x, me.pos.z - pos.z), run = hypot(me.v.x, me.v.z);
    let sp = d > 0.5 ? min(15, max(run > 1 ? run * 0.95 : 0, (d - 0.3) * 2.6)) : 0; if (far < 1.3 && run < 1) sp = 0; const dir = atan2(dx, dz), k = 1 - Math.exp(-dt * 9); v.x += (sin(dir) * sp - v.x) * k; v.z += (cos(dir) * sp - v.z) * k;
    const ox = pos.x, oz = pos.z, q = { x: pos.x + v.x * dt, y: pos.y, z: pos.z + v.z * dt }; hash.push(q, 0.22); let gy = hash.ground(q.x, q.z, pos.y + 0.9); if (gy > SLACK.value) { pos.x = q.x; pos.z = q.z; } else { v.set(0, 0, 0); gy = hash.ground(ox, oz, pos.y + 0.9); }
    // little legs: hops up steps, falls down them
    if (gy > pos.y + 0.25 && vy <= 0 && hop <= 0) { vy = 3.6; hop = 0.35; } hop -= dt; vy -= 16 * dt; pos.y += vy * dt; if (pos.y < gy) { pos.y = hop > 0 ? max(pos.y, gy - 0.3) : gy; vy = max(0, vy); }
    const moved = hypot(pos.x - ox, pos.z - oz) / max(dt, 1e-4); stuck = sp > 1.5 && moved < 0.5 ? stuck + dt : 0; gone = far > 26 ? gone + dt : 0; if ((stuck > 1.6 && far > 4) || gone > 0.4) if (me.grounded) appear();
    if (moved > 0.4) yaw += wrap(atan2(v.x, v.z) - yaw) * min(1, dt * 10); else if (far > 0.4) yaw += wrap(atan2(me.pos.x - pos.x, me.pos.z - pos.z) - yaw) * min(1, dt * 3); M.still = moved < 0.3 && run < 0.2 ? M.still + dt : 0; return moved;
  }

  function pose(t, dt, sp) {
    const go = smooth(0.2, 2.5, sp), fast = smooth(5, 10, sp), amp = 0.75 + 0.35 * fast; ph += dt * (3 + sp * 3.1 - fast * sp * 0.9); const w = sin(ph) * go;
    b.G.position.copy(pos); b.G.rotation.y = yaw; b.G.scale.setScalar(max(0.001, size)); b.B.position.y = abs(cos(ph)) * 0.035 * go + 0.006 * sin(t * 2.1); b.B.rotation.set(0.1 * go + 0.22 * fast, 0, 0.05 * w);
    b.legs[0].rotation.x = w * amp; b.legs[1].rotation.x = -w * amp; b.arms[1].rotation.set(w * amp * 0.9, 0, 0.12 + 0.35 * fast); b.arms[0].rotation.set(-0.75 - 0.12 * w, 0, -0.1); b.lamp.rotation.set(0.75 + 0.16 * sin(t * 2.3) - 0.3 * go * abs(w), 0, 0.12 * sin(t * 1.7) + 0.2 * w);
    look.set(me.pos.x, me.pos.y + 1.5, me.pos.z); const L = hypot(look.x - pos.x, look.z - pos.z), ty = go > 0.5 ? 0 : wrap(atan2(look.x - pos.x, look.z - pos.z) - yaw), tp = go > 0.5 ? 0 : -atan2(look.y - pos.y - 0.75, max(0.6, L)), k = min(1, dt * 5); hy += (max(-1, min(1, ty)) - hy) * k; hp += (max(-0.6, min(0.4, tp)) - hp) * k;
    b.head.rotation.set(hp, hy, 0.09 * sin(t * 0.7) * (1 - go)); b.strands.forEach((s, i) => { s.rotation.x = 0.15 + 0.9 * fast + 0.35 * go * abs(sin(ph + i)) + 0.05 * sin(t * 1.9 + i); });
  }

  // ---------- small talk ----------
  const LINES = ['Is soup always that hot? I put my hand in. I don\'t think you\'re meant to.', 'That cloud looks like a slightly different cloud.', 'You\'ve got very long legs. I\'ve noticed that about people.', 'People wave at me sometimes. Then they stop waving.', 'If I come undone, just put me in a pocket. It\'s happened before.', 'I count when I\'m frightened. It goes up to ninety-nine. That\'s where it stops.', 'Is it rude to look at people who are asleep? I wasn\'t. I\'m only asking.', 'Tome said I was underfoot. I checked. I was next to foot.']; let li = -1;
  return Object.assign(M, {
    join() { if (!M.with) { M.with = true; b.G.visible = true; appear(); } }, leave() { M.with = false; b.G.visible = false; },
    chat: () => LINES[li = (li + 1) % LINES.length], ready: () => M.with && M.still > 1.2 && hypot(me.pos.x - pos.x, me.pos.z - pos.z) < 2.2,
    update(t, dt) { if (!M.with) return; size = min(1, size + dt * 3); pose(t, dt, follow(dt)); }
  });
}
