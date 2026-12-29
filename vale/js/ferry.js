// Tarou's boat: a reward for keeping his father's promise. It travels between landings round the shore of the Slack.
import { height, SLACK } from './terrain.js';
import { BOAT, Y1 } from './harbour.js';
const { sin, cos, atan2, hypot, PI } = Math;
// the nearest dry spot to (x, z) with open water beside it
function shore(x, z) {
  const L = SLACK.value; for (let r = 0; r < 140; r += 2) for (let a = 0; a < 2 * PI; a += 0.2) { const px = x + sin(a) * r, pz = z + cos(a) * r, h = height(px, pz) - L; if (h < 0.35 || h > 1.3) continue; for (let b = 0; b < 2 * PI; b += 0.4) if (height(px + sin(b) * 5, pz + cos(b) * 5) < L - 0.7 && height(px + sin(b) * 8, pz + cos(b) * 8) < L - 1) return { x: px, z: pz, bx: px + sin(b) * 4.6, bz: pz + cos(b) * 4.6, yaw: b + PI / 2 }; } return null;
}
export function buildFerry({ scene, me, matsu, town, ui, hash }) {
  const STOPS = [{ name: 'Lowhem harbour', text: 'Home, and the net lofts.', x: 133, z: BOAT[1], y: Y1 }];
  for (const [name, text, x, z] of [['North shore', 'The path up to Kanemori.', 150, -40], ['The broken bridge', 'The gate, and the road to Lowhem.', 150, 205], ['South beach', 'Below the cliffs of Yoimachi.', -170, 410]]) { const s = shore(x, z); if (s) STOPS.push({ name, text, ...s }); }
  for (const s of STOPS) if (s.bx != null) { const b = town.harbour.makeBoat('#3f6ea0'); b.G.position.set(s.bx, 7.5, s.bz); b.G.rotation.y = s.yaw; b.G.visible = false; scene.add(b.G); s.boat = b.G; }
  const here = () => STOPS.find(s => hypot(me.pos.x - s.x, me.pos.z - s.z) < 3.4);
  return { STOPS, show(on) { for (const s of STOPS) if (s.boat) s.boat.visible = on; }, near: here,
    *travel(choose) {
      const from = here(), to = STOPS.filter(s => s !== from), pick = yield* choose('Tarou\'s boat', 'Where to?', [...to.map(s => ({ label: s.name, text: s.text })), { label: 'Stay here', text: 'Another time.' }]); const s = to[pick]; if (!s) return false;
      ui.fade(true, 0.7); me.freeze = true; yield 1.1; me.place(s.x, s.z, s.bx != null ? atan2(s.x - s.bx, s.z - s.bz) : -PI / 2, s.y ? s.y + 1 : undefined); if (matsu.with) { matsu.leave(); matsu.join(); } yield 0.5; me.freeze = false; ui.fade(false, 0.9); ui.title('', s.name); return true;
    } };
}
