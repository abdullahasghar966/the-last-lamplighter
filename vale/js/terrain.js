// The drowned valley of Tsuzuri: height field, roads, ground shading, and the Slack.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise3, fbm3, rng, canvasTexture, normalMap, tileNoise } from './sculpt.js';
import { ENV, FOG } from './sky.js';
const { sin, cos, abs, hypot, max, min } = Math;
export const HALF = 600, CELL = 2, N = 601;
export const SLACK = { value: 7.6 }; // height of the Slack's surface. Shared by the shaders, movement and the map: change it with land.slack(y)
export const POI = { town: [0, 120], overlook: [-92, 214], forest: [-290, -70], lake: [250, 50], lakeBeacon: [141, 2], tower: [-235, 300], farm: [130, -150], spire: [10, -425], hamlet: [285, 262], bridge: [178, 233] };
export const ROADS = [[[0, 120], [50, 84], [96, 40], [141, 2]], [[0, 120], [-70, 88], [-150, 40], [-215, -20], [-290, -70]], [[0, 120], [-62, 178], [-120, 236], [-180, 276], [-235, 300]], [[0, 120], [22, 40], [60, -40], [104, -98], [130, -150]], [[130, -150], [84, -214], [118, -282], [52, -322], [6, -362], [10, -425]], [[0, 120], [84, 188], [140, 226], [178, 233], [232, 246], [285, 262]]];
const LOWER = [[204, 240], [285, 262]]; // the low ground from the river to Lower Lowhem
const RIVER = [[230, 120], [186, 176], [177, 233], [190, 340], [226, 480]];
const segD = (x, z, P) => { let b = 1e9; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); b = min(b, hypot(x - ax - dx * t, z - az - dz * t)); } return b; };
const ridge = (x, z, f, o = 5) => { let a = 0.5, s = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - abs(noise3(x * f, i * 7.3, z * f)); n *= n; s += n * a * w; w = clamp(n * 1.6); f *= 2.07; a *= 0.5; } return s; };
const at = (x, z, p) => hypot(x - p[0], z - p[1]);
export const H = new Float32Array(N * N), CTRL = new Uint8Array(N * N * 4);
const id = (i, j) => j * N + i;

export function height(x, z) { // bilinear, matches the finest mesh closely
  const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = id(i, j);
  return a + b < 1 ? H[k] + a * (H[k + 1] - H[k]) + b * (H[k + N] - H[k]) : H[k + N + 1] + (1 - a) * (H[k + N] - H[k + N + 1]) + (1 - b) * (H[k + 1] - H[k + N + 1]);
}
export const slope = (x, z) => { const e = 1.5, dx = (height(x + e, z) - height(x - e, z)) / (2 * e), dz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = 1 / hypot(dx, 1, dz); return { y: l, x: -dx * l, z: -dz * l }; };
export const ctrl = (x, z, c) => CTRL[id(clamp(Math.round((x + HALF) / CELL), 0, N - 1), clamp(Math.round((z + HALF) / CELL), 0, N - 1)) * 4 + c] / 255;
export const roadD = (x, z) => min(...ROADS.map(r => segD(x, z, r)));

function raw(x, z) {
  let h = 15 + 19 * fbm3(x * 0.0042, 1, z * 0.0042, 4) + 4.5 * fbm3(x * 0.017, 5, z * 0.017, 3) + 0.7 * noise3(x * 0.07, 2, z * 0.07);
  const mN = smooth(-210, -520, z + 40 * noise3(x * 0.008, 9, 1)), mR = smooth(395, 585, max(abs(x), -z) + 34 * noise3(x * 0.01, 4, z * 0.01)) * smooth(430, 300, z);
  h += max(mN * 0.8, mR) * (28 + 175 * ridge(x + 90, z, 0.0052)); h = lerp(h, -16, smooth(392, 500, z + 34 * noise3(x * 0.011, 3, 2)));
  const dl = at(x, z, POI.lake) / (112 + 22 * noise3(x * 0.013, 6, z * 0.013)); h = lerp(-10, h, smooth(0.7, 1.3, dl)); h = lerp(-2.8, h, smooth(8, 46, segD(x, z, RIVER) + 3 * noise3(x * 0.05, 1, z * 0.05)));
  h = lerp(9, h, smooth(74, 132, at(x, z, POI.town))); h = lerp(17, h, smooth(52, 105, at(x, z, POI.farm))); h = lerp(20, h, smooth(17, 50, at(x, z, POI.forest))); h = lerp(43, h, smooth(15, 78, at(x, z, POI.tower))); h = lerp(98, h, smooth(50, 128, at(x, z, POI.spire))); h = lerp(5, h, smooth(13, 38, at(x, z, POI.lakeBeacon))); h = lerp(1.8, h, smooth(34, 72, at(x, z, POI.hamlet))); h = lerp(1.8, h, smooth(12, 34, segD(x, z, LOWER))); h = lerp(29, h, smooth(8, 60, at(x, z, POI.overlook)));
  return h;
}
export function shapeLand() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[id(i, j)] = raw(i * CELL - HALF, j * CELL - HALF);
  // roads: smooth the height along each path, then press it into the land
  for (const R of ROADS) {
    const P = []; for (let k = 0; k < R.length - 1; k++) { const n = Math.ceil(hypot(R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1]) / 3); for (let s = 0; s < n; s++) P.push([lerp(R[k][0], R[k + 1][0], s / n), lerp(R[k][1], R[k + 1][1], s / n)]); } P.push(R[R.length - 1]);
    let Y = P.map(p => max(1.6, height(...p))); for (let it = 0; it < 14; it++) Y = Y.map((y, k) => (k && k < Y.length - 1 ? (Y[k - 1] + y * 2 + Y[k + 1]) / 4 : y)); for (let it = 0; it < 3; it++) Y = Y.map((_, k) => { let s = 0, n = 0; for (let q = max(0, k - 6); q <= min(Y.length - 1, k + 6); q++) { s += Y[q]; n++; } return s / n; });
    const W = new Map(); P.forEach(([x, z], k) => { const R0 = 13, a = Math.round((x + HALF) / CELL), b = Math.round((z + HALF) / CELL), r = Math.ceil(R0 / CELL); for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const d = hypot(i * CELL - HALF - x, j * CELL - HALF - z), w = smooth(R0, 3.4, d); if (w <= 0) continue; const e = W.get(id(i, j)); if (!e) W.set(id(i, j), [w, Y[k] * w, w]); else { e[0] = max(e[0], w); e[1] += Y[k] * w; e[2] += w; } } });
    for (const [k, e] of W) { const riverbed = H[k] < 0.4 && e[0] < 2; H[k] = riverbed ? H[k] : lerp(H[k], e[1] / e[2], e[0]); }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, k = id(i, j), n = slope(x, z), rd = roadD(x, z) + 1.1 * noise3(x * 0.22, 3, z * 0.22), plaza = smooth(30, 22, at(x, z, POI.town)), f = smooth(-0.18, 0.2, fbm3(x * 0.011, 8, z * 0.011, 3) + 0.42 * smooth(210, 60, at(x, z, [-300, -90])) - 0.5 * smooth(110, 70, at(x, z, POI.town)) - 0.4 * smooth(85, 60, at(x, z, POI.farm)));
    CTRL[k * 4] = 255 * max(smooth(3.6, 1.7, rd), plaza, smooth(18, 13, at(x, z, POI.forest)), smooth(15, 11, at(x, z, POI.tower)), smooth(40, 30, at(x, z, POI.spire)), smooth(12, 9, at(x, z, POI.lakeBeacon))); CTRL[k * 4 + 1] = 255 * smooth(0.86, 0.66, n.y + 0.06 * noise3(x * 0.09, 5, z * 0.09)); CTRL[k * 4 + 2] = 255 * f; CTRL[k * 4 + 3] = 255;
  }
}
export function shadeSpot(x, z, r, k) { const a = Math.round((x + HALF) / CELL), b = Math.round((z + HALF) / CELL), q = Math.ceil(r / CELL); for (let j = b - q; j <= b + q; j++) for (let i = a - q; i <= a + q; i++) if (i >= 0 && j >= 0 && i < N && j < N) { const o = id(i, j) * 4 + 3; CTRL[o] *= 1 - k * smooth(r, r * 0.25, hypot(i * CELL - HALF - x, j * CELL - HALF - z)); } }

export function buildTerrain(scene) {
  const noisy = (c0, c1, c2, f, sp, seed) => canvasTexture(512, 512, g => { const im = g.createImageData(512, 512), h = s => { const c = new THREE.Color(s); return [c.r, c.g, c.b].map(v => Math.pow(v, 1 / 2.2) * 255); }, A = h(c0), B = h(c1), C = h(c2); for (let k = 0; k < 262144; k++) { const u = (k % 512) / 512, v = (k >> 9) / 512, a = smooth(-0.35, 0.35, tileNoise(u, v, f, 5, seed)), b = smooth(0.08, 0.4, tileNoise(u, v, f * 3, 4, seed + 5)), s = (tileNoise(u, v, 96, 2, seed + 9)) * sp; for (let q = 0; q < 3; q++) im.data[k * 4 + q] = lerp(lerp(A[q], B[q], a), C[q], b * 0.6) + s; im.data[k * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, { repeat: [1, 1] });
  const paint = (base, f, S = 1024) => canvasTexture(S, S, g => { const q = rng(S + base.length); g.fillStyle = base; g.fillRect(0, 0, S, S); const wrapped = (x, y, d) => { for (const a of [0, x < 70 ? S : x > S - 70 ? -S : 0]) for (const b of [0, y < 70 ? S : y > S - 70 ? -S : 0]) { if ((a || b) || (a === 0 && b === 0)) { g.save(); g.translate(x + a, y + b); d(); g.restore(); } if (!b && (y < 70 || y > S - 70)) continue; } }; f(g, q, wrapped, S); }, { repeat: [1, 1], bake: 'ground' + base });
  // turf seen from above: thousands of fine blades over soil; soil with real pebbles; stone with strata and cracks
  const grass = paint('#39401f', (g, q, W, S) => { for (let i = 0; i < 26000; i++) { const x = q() * S, y = q() * S, k = tileNoise(x / S, y / S, 5, 3, 4), dry = q() < 0.16 + k * 0.5, a = q() * 6.3, l = 7 + q() * 17, v = 24 + q() * 22 + (i / 26000) * 11; const c = dry ? `hsla(${44 + q() * 14} ${26 + q() * 18}% ${v + 9}% / .8)` : `hsla(${72 + q() * 26} ${27 + q() * 17}% ${v}% / .85)`; W(x, y, () => { g.strokeStyle = c; g.lineWidth = 0.9 + q() * 1.3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.6, Math.cos(a + 0.4) * l, Math.sin(a + 0.4) * l); g.stroke(); }); } }),
    dirt = paint('#7a634a', (g, q, W, S) => { for (let i = 0; i < 9000; i++) { const x = q() * S, y = q() * S, R = 1 + q() * q() * 9, v = 30 + q() * 22; W(x, y, () => { g.fillStyle = `hsla(${26 + q() * 12} ${14 + q() * 16}% ${v}% / .3)`; g.beginPath(); g.ellipse(0, 0, R * 1.7, R, q() * 3, 0, 7); g.fill(); }); } for (let i = 0; i < 1500; i++) { const x = q() * S, y = q() * S, R = 1.4 + Math.pow(q(), 3) * 10, v = 38 + q() * 26, h = 24 + q() * 20, s = 6 + q() * 12, t = q() * 3; W(x, y, () => { g.fillStyle = 'rgba(30,20,12,.5)'; g.beginPath(); g.ellipse(R * 0.22, R * 0.3, R * 1.12, R * 0.92, t, 0, 7); g.fill(); g.fillStyle = `hsl(${h} ${s}% ${v}%)`; g.beginPath(); g.ellipse(0, 0, R, R * 0.8, t, 0, 7); g.fill(); g.fillStyle = `hsla(${h} ${s}% ${v + 18}% / .55)`; g.beginPath(); g.ellipse(-R * 0.24, -R * 0.26, R * 0.5, R * 0.34, t, 0, 7); g.fill(); }); } }),
    rock = canvasTexture(1024, 1024, g => { const S = 1024, im = g.createImageData(S, S); for (let k = 0; k < S * S; k++) { const u = (k % S) / S, v = (k >> 10) / S, w = tileNoise(u, v, 5, 4, 40), st = Math.sin((v * 34 + w * 5.5) * 6.283) * 0.5 + 0.5, c = Math.min(1, Math.abs(tileNoise(u, v, 7, 4, 61)) * 9), f = tileNoise(u, v, 60, 3, 71), li = smooth(0.12, 0.34, tileNoise(u, v, 9, 4, 83)), l = (96 + w * 66 + st * 20 + f * 52) * (0.5 + 0.5 * c); im.data[k * 4] = l * lerp(1, 0.86, li); im.data[k * 4 + 1] = l * lerp(0.965, 0.9, li); im.data[k * 4 + 2] = l * lerp(0.92, 0.66, li); im.data[k * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, { repeat: [1, 1], bake: 'rock' }), nrm = normalMap(512, (u, v) => tileNoise(u, v, 8, 6, 60) * 1.4 + tileNoise(u, v, 48, 2, 66) * 0.35, 5, [1, 1], 'rockN');
  const cT = new THREE.DataTexture(CTRL, N, N, THREE.RGBAFormat); cT.magFilter = cT.minFilter = THREE.LinearFilter; cT.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ map: grass, normalMap: nrm, normalScale: new THREE.Vector2(0.75, 0.75) });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { level: SLACK, tD: { value: dirt }, tR: { value: rock }, tC: { value: cT } });
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vW;uniform float level;uniform sampler2D tD,tR,tC;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec4 ct=texture2D(tC,(vW.xz+${HALF}.)/${CELL}./${N}.+.5/${N}.); vec2 q=vW.xz; float mac=texture2D(map,q*.0061).g,mid=texture2D(map,q*.047+.3).g;
      vec3 gA=mix(texture2D(map,q*.23,3.5).rgb,texture2D(map,q*.23).rgb,.62),gB=texture2D(map,q.yx*.61+.37).rgb;vec3 gr=mix(gA,gB,smoothstep(34.,4.,length(vViewPosition))*.6)*(.7+3.1*mid)*(.72+2.4*mac); gr*=1.12;gr=mix(gr,gr*vec3(1.28,1.07,.72),smoothstep(.055,.1,mac)*.55); gr=mix(gr,gr*vec3(.62,.72,.55),ct.b*.65);
      vec3 di=mix(texture2D(tD,q*.19).rgb,texture2D(tD,q.yx*.071+.2).rgb,.38)*(.9+2.2*mid),roA=texture2D(tR,q*.07).rgb,roB=mix(texture2D(tR,vec2(q.x+q.y,vW.y*1.7)*.055,1.5).rgb,texture2D(tR,vec2(q.x+q.y,vW.y*1.7)*.013).rgb,smoothstep(40.,260.,length(vViewPosition))*.75); vec3 ro=mix(roA,roB,.65)*(.82+2.2*mid);
      float hb=texture2D(tD,q*.31).g; float rk=smoothstep(.25,.7,ct.g+(hb-.3)*.5),rd=smoothstep(.3,.62,ct.r+(hb-.28)*.7);
      vec3 c=mix(gr,ro,rk);c=mix(c,di,rd*(1.-rk*.6)); float up=vW.y-level; c=mix(vec3(.4,.4,.41)*(.6+.8*hb),c,smoothstep(.1,1.1,up+hb*.7)); c=mix(c*.4,c,smoothstep(-.7,.3,up));
      float sn=smoothstep(88.,122.,vW.y+hb*26.)*(1.-smoothstep(.45,.8,ct.g)); c=mix(c,vec3(.86,.9,.97),sn); float nr=smoothstep(26.,3.,length(vViewPosition));float dA=texture2D(normalMap,q*.83).x+texture2D(normalMap,q*2.1+.4).y-1.;c*=1.+nr*dA*.6;diffuseColor.rgb=c*mix(.34,1.,ct.a);`)
      .replace('#include <normal_fragment_maps>', `vec3 dn=texture2D(normalMap,vW.xz*.16).xyz*2.-1.;vec3 dn2=texture2D(normalMap,vW.xz*.023).xyz*2.-1.; vec3 wn=vec3((dn.x*normalScale.x+dn2.x*.55)*(.55+.9*rk),0.,-(dn.y*normalScale.y+dn2.y*.55)*(.55+.9*rk)); vec3 d3=texture2D(normalMap,vW.xz*.8).xyz*2.-1.;wn+=vec3(d3.x,0.,-d3.y)*.5*smoothstep(26.,3.,length(vViewPosition));normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz*.55);`);
  };
  // tangent-free normal mapping: three still needs vNormalMapUv, so uv is kept
  const C = 12, W = 100, lods = [50, 25, 10], G = new THREE.Group(); scene.add(G); const chunks = [];
  const geo = (cx, cz, n) => { const p = [], nr = [], uv = [], ix = [], st = W / n; for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const sk = i < 0 || j < 0 || i > n || j > n, x = clamp(cx + clamp(i, 0, n) * st, -HALF, HALF), z = clamp(cz + clamp(j, 0, n) * st, -HALF, HALF), s = slope(x, z); p.push(x, height(x, z) - (sk ? 5 : 0), z); nr.push(s.x, s.y, s.z); uv.push(x * 0.2, z * 0.2); } const w = n + 3; for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  for (let a = 0; a < C; a++) for (let b = 0; b < C; b++) { const cx = a * W - HALF, cz = b * W - HALF, ms = lods.map((n, k) => { const m = new THREE.Mesh(geo(cx, cz, n), mat); m.receiveShadow = true; m.visible = k === 2; m.renderOrder = 0.5; G.add(m); /* the ground is the dearest thing to paint, so it goes last, once houses and trees have covered most of it */ return m; }); chunks.push({ x: cx + W / 2, z: cz + W / 2, ms, l: 2 }); }
  // outer ranges beyond the playable land
  { const r = rng(4), p = [], ix = [], nA = 160, nR = 9; for (let i = 0; i <= nA; i++) for (let j = 0; j <= nR; j++) { const a = i / nA * Math.PI * 2, R = 590 + j * 75, x = sin(a) * R, z = cos(a) * R, sea = smooth(0.35, 0.62, cos(a)); p.push(x, lerp((j === 0 ? 25 : 60 + 190 * ridge(x, z, 0.0034, 4) * sin(Math.min(1, j / 5) * 1.57)), -30, sea), z); if (i < nA && j < nR) { const q = i * (nR + 1) + j; ix.push(q, q + 1, q + nR + 1, q + 1, q + nR + 2, q + nR + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x75808c, side: THREE.DoubleSide }))); }
  // ---------- water ----------
  const hT = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); hT.needsUpdate = true;
  const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...ENV, hT: { value: hT }, nT: { value: nrm } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform highp sampler2D hT;uniform sampler2D nT;uniform samplerCube sky;uniform float uTime;${FOG}
    float hh(vec2 p){vec2 u=clamp((p+${HALF}.)/${CELL}.,vec2(0.),vec2(${N - 2}.));ivec2 i=ivec2(u);vec2 f=u-vec2(i);return mix(mix(texelFetch(hT,i,0).r,texelFetch(hT,i+ivec2(1,0),0).r,f.x),mix(texelFetch(hT,i+ivec2(0,1),0).r,texelFetch(hT,i+ivec2(1,1),0).r,f.x),f.y);}
    void main(){vec3 v=normalize(w-cameraPosition);float D=length(w-cameraPosition),dp=abs(w.x)>598.||abs(w.z)>598.?20.:max(0.,w.y-hh(w.xz)); vec2 q=w.xz; vec2 n1=texture2D(nT,q*.045+uTime*vec2(.0014,.001)).xy-.5,n2=texture2D(nT,q*.13-uTime*vec2(.002,-.0024)).xy-.5,n3=texture2D(nT,q*.011+uTime*.0005).xy-.5;
      float fl=1./(1.+D*.012);vec3 n=normalize(vec3((n1+n2*.4+n3*.6)*.16*fl,1.).xzy);float fr=.03+.97*pow(1.-max(dot(-v,n),0.),5.); vec3 r=reflect(v,n);r.y=abs(r.y);vec3 rc=textureCube(sky,vec3(-r.x,r.yz)).rgb;rc=mix(vec3(dot(rc,vec3(.3,.5,.2))),rc,.22)*.86;
      vec3 deep=vec3(.13,.134,.145),shal=vec3(.27,.275,.285);vec3 c=mix(shal,deep,1.-exp(-dp*.38))*(skyCol*.9+sunCol*max(sunDir.y,0.)*.22); c=mix(c,rc,fr); float sp=pow(max(dot(r,sunDir),0.),260.);c+=sunCol*sp*.8;
      float fm=smoothstep(.4,.0,dp)*.5;c=mix(c,(sunCol*.2+skyCol)*.62,fm); gl_FragColor=vec4(haze(c,w),clamp(dp*1.5+fm*.6+fr*.4,0.,.97));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const wg = new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), wtr = new THREE.Mesh(wg, wm); wtr.renderOrder = 1; wtr.position.y = SLACK.value; scene.add(wtr);
  return { group: G, water: wtr, hT, cT, grass, nrm, slack(y) { SLACK.value = wtr.position.y = y; }, bake(on) { for (const c of chunks) c.ms.forEach((m, k) => { m.visible = on ? k === 1 : k === c.l; }); }, update(p, far = 1) { for (const c of chunks) { const d = max(abs(p.x - c.x), abs(p.z - c.z)) - W / 2, l = d < 62 * far ? 0 : d < 200 * far ? 1 : 2; if (l !== c.l) { c.ms[c.l].visible = false; c.ms[l].visible = true; c.l = l; } } } };
}
