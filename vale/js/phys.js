// Tiny collision world: circles and turned boxes in a spatial hash, plus walkable decks.
import { height, HALF } from './terrain.js';
import { clamp } from './sculpt.js';
export function buildHash() {
  const M = new Map(), C = 12, key = (a, b) => a * 4096 + b, cell = v => Math.floor((v + 2000) / C), add = (o, x, z, R) => { for (let a = cell(x - R); a <= cell(x + R); a++) for (let b = cell(z - R); b <= cell(z + R); b++) { const k = key(a, b); (M.get(k) || M.set(k, []).get(k)).push(o); } }, decks = [];
  const H = {
    decks, circle(x, z, r, top = 1e9) { add({ x, z, r, top }, x, z, r + 1); }, box(x, z, hw, hd, ry, top = 1e9, tall = false) { const o = { x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry), top, tall }; add(o, x, z, Math.hypot(hw, hd) + 1); return o; },
    deck(x, z, hw, hd, ry, y) { decks.push({ x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry), y, far: Math.hypot(hw, hd) }); },
    disc(x, z, r, y) { decks.push({ x, z, r, y }); },
    extra: null, ground(x, z, y = 1e9, self) { let g = height(x, z); if (H.extra) g = Math.max(g, H.extra(x, z, y, self)); for (const d of decks) { const dx = x - d.x, dz = z - d.z; if (Math.abs(dx) > (d.far || 40) || Math.abs(dz) > (d.far || 40)) continue; if (d.r) { if (dx * dx + dz * dz < d.r * d.r && y > d.y - 0.9) g = Math.max(g, d.y); continue; } const u = dx * d.c - dz * d.s, v = dx * d.s + dz * d.c, dy = typeof d.y === 'function' ? d.y(u, v) : d.y; if (Math.abs(u) < d.hw && Math.abs(v) < d.hd && y > dy - 0.9) g = Math.max(g, dy); } return g; },
    push(p, r) { const L = M.get(key(cell(p.x), cell(p.z))); if (L) for (const o of L) { if (p.y > o.top) continue; const dx = p.x - o.x, dz = p.z - o.z; if (o.r) { const d = Math.hypot(dx, dz), R = o.r + r; if (d < R) { const k = R / (d || 1e-3); p.x = o.x + dx * k; p.z = o.z + dz * k; } } else { const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = clamp(u, -o.hw, o.hw), cv = clamp(v, -o.hd, o.hd); let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv); if (d >= r) continue; let a, b; if (d < 1e-4) { if (o.hw - Math.abs(u) < o.hd - Math.abs(v)) { a = Math.sign(u || 1) * (o.hw + r); b = v; } else { a = u; b = Math.sign(v || 1) * (o.hd + r); } } else { a = cu + nu / d * r; b = cv + nv / d * r; } p.x = o.x + a * o.c + b * o.s; p.z = o.z - a * o.s + b * o.c; } } const E = HALF - 14; p.x = clamp(p.x, -E, E); p.z = clamp(p.z, -E, E); return p; },
    blocked(x, y, z) { const L = M.get(key(cell(x), cell(z))); if (!L) return false; for (const o of L) { if (o.r || y > o.top) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.hw + 0.2 && Math.abs(dx * o.s + dz * o.c) < o.hd + 0.2) return true; } return false; }
  }; return H;
}
