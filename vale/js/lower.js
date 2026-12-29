// The way down to Lower Lowhem: a gatehouse and drawbridge on the Lowhem side, and a causeway sloping to the drowned village.
// Everything is laid out along one line. u runs from the gate (0) out to the village (about 135), v is sideways.
import * as THREE from 'three';
import { height } from './terrain.js';
import { canvasTexture } from './sculpt.js';
const { sin, cos, abs, min, max, tan, PI, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const OX = 154, OZ = 228.6, TH = 0.21, C = cos(TH), S = sin(TH);
export const DECK = 9.5, HINGE = -2, LEAF = 24, FAR = HINGE + LEAF, END = 98, ROOF = 5;
export const at = (u, v = 0) => [OX + u * C - v * S, OZ + u * S + v * C];            // line to world
export const along = (x, z) => [(x - OX) * C + (z - OZ) * S, -(x - OX) * S + (z - OZ) * C]; // world to line
export const deckY = u => (u < FAR ? DECK : DECK + (ROOF - DECK) * min(1, (u - FAR) / (END - FAR))); // height of the walkway

export function buildLower({ scene, hash, placer, box, tint, M, low }) {
  const put = placer(OX, 0, OZ, -TH), post = (u, v, hw, hd, top) => { const [x, z] = at(u, v); return hash.box(x, z, hw, hd, -TH, top); };

  // ---------- causeway ----------
  const slope = Math.atan((ROOF - DECK) / (END - FAR)), n = 38, step = (END - FAR) / n;
  for (let i = 0; i < n; i++) {
    const u = FAR + (i + 0.5) * step, y = deckY(u); put('stone', box(step + 0.06, 0.8, 5.2, u, y - 0.4, 0, 0, slope), i % 2 ? '#c9c5bc' : '#bcb8b0');
    for (const s of [-1, 1]) put('stone', box(step + 0.06, i % 4 ? 0.7 : 1, 0.45, u, y + (i % 4 ? 0.32 : 0.46), s * 2.6, 0, slope), '#aeaba4');
    if (i % 4 === 1) { const g = height(...at(u)), h = y - g + 1.5; put('stone', box(1.9, h, 4.5, u, y - 0.7 - h / 2, 0), '#a09d97'); put('stone', box(2.5, 0.5, 5, u, y - 1, 0), '#aeaba4'); }
    if (i % 4 === 0) for (const s of [-1, 1]) post(u + step * 1.5, s * 2.6, step * 2, 0.25, y + 0.9);
  }
  { const [x, z] = at((FAR + END) / 2); hash.deck(x, z, (END - FAR) / 2 + 0.3, 2.5, -TH, u => deckY(u + (FAR + END) / 2)); }
  put('stone', box(3.4, DECK + 4.5, 6.4, FAR + 1.6, (DECK - 4.5) / 2 - 0.6, 0), '#a09d97'); // the pier the drawbridge rests on

  // ---------- the net shop at the end of the causeway: its flat roof is a public stair-head ----------
  const MID = 102.5, HALF = 4.5; low(() => {
    for (let s = 0; s < 4; s++) for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(3, 3.2), uv = g.attributes.uv, c = s === 0 ? [1, 0, 2][i] : s === 2 ? [2, 1, 3][i] : 3; for (let q = 0; q < 4; q++) uv.setXY(q, (c + 0.004 + uv.getX(q) * 0.992) / 4, 1 - (1 - uv.getY(q)) / 4); put('wall', g.translate(-3 + i * 3, 3.2, HALF).rotateY(s * PI / 2).translate(MID, 0, 0)); }
  });
  put('stone', box(9.4, 1.4, 9.4, MID, 1.1, 0), '#a09d97'); put('stone', box(9.7, 0.34, 9.7, MID, ROOF - 0.17, 0), '#b4b1a9');
  const edge = (u, v, w, d) => { put('stone', box(w, 0.5, d, u, ROOF + 0.25, v), '#aeaba4'); post(u, v, w / 2, d / 2, ROOF + 0.6); };
  for (const s of [-1, 1]) { edge(MID, s * 4.65, 9.7, 0.3); edge(MID - 4.65, s * 3.75, 0.3, 1.9); edge(MID + 4.65, s * 3.2, 0.3, 2.9); }
  { const [x, z] = at(MID); hash.deck(x, z, HALF + 0.35, HALF + 0.35, -TH, ROOF); hash.box(x, z, HALF, HALF, -TH, ROOF - 0.5); }
  { const u0 = MID + HALF + 0.2, n = 12, run = 7.6, g = 1.8, rise = ROOF - g; for (let i = 0; i < n; i++) { const y = ROOF - rise * (i + 1) / n; put('stone', box(run / n + 0.02, y - 0.6, 3.2, u0 + (i + 0.5) * run / n, (y + 0.6) / 2, 0), i % 2 ? '#bcb8b0' : '#c9c5bc'); } const [x, z] = at(u0 + run / 2); hash.deck(x, z, run / 2 + 0.2, 1.6, -TH, u => ROOF - rise * min(1, max(0, (u + run / 2) / run))); }
  for (const [u, v, s, y] of [[105.9, 3.5, 0.8, 0], [105, 3.7, 0.66, 0], [105.8, 3.5, 0.6, 0.8]]) put('paint', box(s, s, s, u, ROOF + y + s / 2, v), '#8d7e66'); post(105.5, 3.55, 0.9, 0.45, ROOF + 1);
  // the shop sign, on two posts. It comes down on the night of the flood and is still there.
  const sign = new THREE.Group(), base = new THREE.Group(); { const [x, z] = at(MID + 0.6, -3.6); base.position.set(x, ROOF, z); base.rotation.y = -TH; base.add(sign); scene.add(base); const w = (g, c) => { const q = new THREE.Mesh(tint(g, c), M.wood); q.castShadow = q.receiveShadow = true; sign.add(q); }; for (const s of [-1, 1]) w(box(0.16, 2.9, 0.16, s * 1.7, 1.45, 0), '#453c33'); w(box(4.4, 0.12, 0.2, 0, 2.86, 0.06), '#453c33'); w(box(4.4, 0.12, 0.2, 0, 1.02, 0.06), '#453c33');
    const t = canvasTexture(512, 208, g => { g.fillStyle = '#d6d0be'; g.fillRect(0, 0, 512, 208); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,74,60,${0.03 + (i % 5) * 0.012})`; g.fillRect(0, i * 5.3, 512, 1.6); } g.strokeStyle = '#2c3a56'; g.lineWidth = 7; g.strokeRect(12, 12, 488, 184); g.fillStyle = '#2c3a56'; g.font = '800 74px Alegreya, Georgia, serif'; g.textAlign = 'center'; g.fillText('NETS & LINE', 256, 96); g.lineWidth = 6; g.beginPath(); g.ellipse(250, 150, 62, 20, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(312, 150); g.lineTo(344, 130); g.lineTo(344, 170); g.closePath(); g.stroke(); g.beginPath(); g.arc(210, 145, 4, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.75, 0.09).translate(0, 1.94, 0.09), new THREE.MeshLambertMaterial({ map: t })); board.castShadow = board.receiveShadow = true; sign.add(board); }

  // ---------- gatehouse and winch ----------
  const gy = height(...at(-5)); put('stone', box(8, DECK - 3, 6.2, -5.6, (DECK + 3) / 2 - 0.02, 0), '#a8a59e');
  { const [x, z] = at(-6.6); hash.deck(x, z, 5.4, 2.6, -TH, DECK); }
  for (const s of [-1, 1]) {
    const w = s < 0 ? 5 : 3.8, v = s * (2.7 + w / 2), base = min(gy, height(...at(-5, v))) - 2, top = DECK + (s < 0 ? 9 : 7.4);
    put('stone', box(5.4, top - base, w, -5, (top + base) / 2, v), '#bdbab2'); for (const y of [DECK + 3.6, top]) put('stone', box(5.9, 0.45, w + 0.5, -5, y, v), '#96938c');
    put('roof', new THREE.ConeGeometry(hypot(3, w / 2 + 0.6), 3.6, 4).rotateY(PI / 4).scale(1, 1, (w + 1.2) / 6.6).translate(-5, top + 2, v), '#4a566c'); post(-5, v, 2.7, w / 2, top);
    put('glow', box(0.06, 1, 0.6, -7.74, DECK + 2, v)); put('wood', box(0.1, 1.2, 0.1, -7.78, DECK + 2, v), '#3e372f');
  }
  put('stone', box(1.6, 1.5, 5.6, -4.2, DECK + 5.6, 0), '#aeaba4'); put('wood', new THREE.CylinderGeometry(0.42, 0.42, 5, 14).rotateX(PI / 2).translate(-3, DECK + 5.7, 0), '#5c5042'); // winch drum over the gate

  // ---------- the drawbridge ----------
  const pivot = new THREE.Group(), leaf = new THREE.Group(), P = [], wood = (g, c) => P.push(tint(g, c)); pivot.position.set(...[at(HINGE)[0], DECK, at(HINGE)[1]]); pivot.rotation.y = -TH; pivot.add(leaf); scene.add(pivot);
  for (let i = 0; i < 40; i++) wood(box(LEAF / 40 - 0.03, 0.14, 4.7, (i + 0.5) * LEAF / 40, -0.08, 0), ['#6b5e4c', '#75675a', '#62574a'][i % 3]);
  for (const s of [-1, 0, 1]) wood(box(LEAF, 0.42, 0.34, LEAF / 2, -0.36, s * 1.9), '#453c33');
  for (const s of [-1, 1]) { wood(box(LEAF, 0.12, 0.12, LEAF / 2, 0.92, s * 2.3), '#4f463b'); for (let i = 0; i <= 12; i++) wood(box(0.13, 0.95, 0.13, 0.15 + i * (LEAF - 0.3) / 12, 0.46, s * 2.3), '#4f463b'); }
  { let m = null; for (const g of P) m = m ? m.concat(g) : [g]; for (const g of m) { const q = new THREE.Mesh(g, M.wood); q.castShadow = q.receiveShadow = true; leaf.add(q); } }
  const chainG = new THREE.CylinderGeometry(0.07, 0.07, 1, 6), chainM = new THREE.MeshLambertMaterial({ color: 0x3c4048 }), chains = [-1, 1].map(s => { const c = new THREE.Mesh(chainG, chainM); c.castShadow = true; pivot.add(c); return { c, s }; });
  const rails = [-1, 1].map(s => post(HINGE + LEAF / 2, s * 2.35, LEAF / 2, 0.1, DECK + 0.9)), wall = post(HINGE + 0.4, 0, 0.35, 2.7, -1e9);
  let up = 0; const a = V(), b = V(), UP = V(0, 1, 0);
  { const [x, z] = at(HINGE + LEAF / 2); hash.deck(x, z, LEAF / 2 + 0.2, 2.3, -TH, u => (up < 0.02 ? DECK : up < 0.5 ? DECK + (u + LEAF / 2) * tan(up) : -99)); }

  const L = {
    leaf, get up() { return up; },
    sign(k) { sign.rotation.x = k * 1.5; }, // 0 stands, 1 has fallen
    // 0 is down, 1 is fully raised
    raise(k) { up = k * 1.36; leaf.rotation.z = up; wall.top = up > 0.05 ? DECK + 14 : -1e9; for (const r of rails) r.top = up < 0.02 ? DECK + 0.9 : -1e9; for (const { c, s } of chains) { a.set(-0.6, 5.6, s * 2.2); b.set(cos(up) * LEAF * 0.86, sin(up) * LEAF * 0.86, s * 2.2); c.position.lerpVectors(a, b, 0.5); b.sub(a); c.scale.y = b.length(); c.quaternion.setFromUnitVectors(UP, b.normalize()); } },
    cutOff: (x, z) => { const [u, v] = along(x, z); return up > 0.05 && u > HINGE && u < END + 12 && abs(v) < 7; } // nowhere to walk back from
  };
  L.raise(1); L.sign(1); return L;
}
