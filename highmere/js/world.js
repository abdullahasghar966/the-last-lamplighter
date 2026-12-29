// Highmere: a lamplit terrace on a floating island above the clouds.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, smooth, rng, noise3, fbm3, sheet, lock, merge, canvasTexture, normalMap, tileNoise, windy, windyDepth, wind } from './sculpt.js';

const { sin, cos, PI, abs, hypot, max, min } = Math;
export const MOODS = {
  dusk: { sun: [-0.62, 0.2, -0.62], sunCol: '#ffb070', sunI: 5.2, top: '#2b4f8f', mid: '#e58f86', low: '#ffd0a0', cloudL: '#ffd9b8', cloudD: '#8a6a9a', hemi: ['#a9b9ea', '#8a5b4a', 0.75], env: 0.62, stars: 0.12, fog: '#dc9c96', exp: 0.82, fill: 1.15 },
  night: { sun: [0.5, 0.55, -0.55], sunCol: '#a9c4ff', sunI: 2.1, top: '#071028', mid: '#1f3a68', low: '#4a6a9a', cloudL: '#7f9ccf', cloudD: '#14203f', hemi: ['#5f7fc0', '#1a1c30', 0.55], env: 0.5, stars: 1, fog: '#2a4572', exp: 1.15, fill: 0.7 }
};
const GLSL = `
  float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export const groundY = (x, z) => { const r = hypot(x, z); return r < 7.3 ? 0 : -0.12 * smooth(7.3, 7.7, r) + smooth(7.7, 15, r) * (0.45 * fbm3(x * 0.16, 3, z * 0.16, 3) + 0.05); };
const edgeR = a => 19 + 2.6 * noise3(cos(a) * 1.6, 5, sin(a) * 1.6) + 0.8 * noise3(cos(a) * 6, 2, sin(a) * 6);

export async function buildWorld(scene, renderer, step, modest) {
  const r = rng(77), U = { sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, cd: { value: new THREE.Color() }, stars: { value: 0 }, uTime: wind.uTime, cast: { value: 0 } };
  await step('Painting the sky');
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sunDir,sunCol,top,mid,low,cl,cd;uniform float stars,uTime;${GLSL}
    void main(){ vec3 v=normalize(d);float y=v.y,s=max(dot(v,sunDir),0.);
      vec3 c=mix(low,mid,smoothstep(-.02,.2,y));c=mix(c,top,smoothstep(.1,.75,y));
      vec3 cell=floor(v*210.);float st=step(.9965,h31(cell))*h31(cell+4.);c+=stars*st*(.6+.4*sin(uTime*2.+h31(cell+9.)*40.))*smoothstep(.02,.35,y)*1.6;
      // ringed moon
      vec3 mc=normalize(vec3(.72,.4,-.6)),mx=normalize(cross(vec3(0,1,0),mc)),my=cross(mc,mx);vec2 q=vec2(dot(v,mx),dot(v,my))/.15;float f=step(0.,dot(v,mc)),R=length(q);
      vec2 rq=mat2(.94,-.34,.34,.94)*q;float rr=length(rq*vec2(1.,4.2)),ring=smoothstep(1.35,1.42,rr)*smoothstep(2.15,2.05,rr)*(.55+.45*sin(rr*46.))*f;
      float nz=sqrt(max(0.,1.-R*R)),lit=clamp(dot(vec3(q,nz),normalize(vec3(-.75,.3,.45))),0.,1.);vec3 mcol=mix(cl,vec3(1.),.4)*(.72+.4*fbm(vec3(q*3.5,2.)));
      float disc=smoothstep(1.,.985,R)*f,front=step(rq.y,0.);
      c=mix(c,c+mcol*.42,ring*(1.-disc));c=mix(c,mix(c*1.02,mcol,lit*.9),disc*.92);c=mix(c,c+mcol*.4,ring*disc*front);
      // high clouds
      vec3 p=v/max(y+.16,.05);float n=fbm(vec3(p.xz*1.25+uTime*.006,uTime*.01)),w=fbm(vec3(p.xz*vec2(.6,3.4)+4.,1.));float k=smoothstep(.5,.78,n*.72+w*.33)*smoothstep(.0,.16,y);
      c=mix(c,mix(cd,cl,smoothstep(.45,.85,n+.22*s))+sunCol*pow(s,9.)*.55,k*.72);
      c+=sunCol*(pow(s,900.)*14.+pow(s,60.)*.42+pow(s,7.)*.24);
      gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), skyMat); const skyScene = new THREE.Scene(); skyScene.add(sky); const cubeRT = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: false }), cube = new THREE.CubeCamera(1, 1000, cubeRT); scene.background = cubeRT.texture;

  const nT = canvasTexture(512, 512, g => { const im = g.createImageData(512, 512); for (let i = 0; i < 262144; i++) { const u = (i % 512) / 512, v = Math.floor(i / 512) / 512, n = 128 + 150 * tileNoise(u, v, 6, 6, 12); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = n; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, { srgb: false, repeat: [1, 1] }); U.nT = { value: nT };
  const HG = 'uniform sampler2D nT;float H(vec2 p){return texture2D(nT,p*.0052+uTime*.0011).r*.72+texture2D(nT,p*.017-uTime*.0016).r*.28;}';
  const seaMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, vertexShader: `varying vec3 w;varying float h;uniform float uTime;${HG}
    void main(){vec4 p=modelMatrix*vec4(position,1.);h=H(p.xz);p.y+=h*20.-12.;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;varying float h;uniform vec3 sunDir,sunCol,cl,cd,low;uniform float uTime;${HG}
    void main(){float e=1.4,b=H(w.xz);vec3 n=normalize(vec3(b-H(w.xz+vec2(e,0)),.075,b-H(w.xz+vec2(0,e))));float D=length(w.xz),l=clamp(dot(n,normalize(sunDir+vec3(0,.25,0)))*.75+.25,0.,1.);
      vec3 v=normalize(w-cameraPosition);vec3 c=mix(cd,cl,smoothstep(.1,.85,l*.75+b*.5))+sunCol*pow(max(dot(v,sunDir),0.),5.)*.4*b;c=mix(c,low,smoothstep(60.,310.,D));gl_FragColor=vec4(c,smoothstep(360.,250.,D));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const seaG = new THREE.RingGeometry(2, 365, 130, 70); { const p = seaG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), R = hypot(x, y), k = (R / 365) ** 0.9; p.setXY(i, x * k, y * k); } } seaG.rotateX(-PI / 2);
  const sea = new THREE.Mesh(seaG, seaMat); sea.position.y = -17; sea.frustumCulled = false; scene.add(sea);

  const sun = new THREE.DirectionalLight(0xffffff, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1), fill = new THREE.DirectionalLight(0xffe2cc, 1); fill.position.set(2.5, 3.2, 6); scene.add(hemi, fill);

  // ---------- stone ----------
  await step('Laying the terrace stone by stone');
  const stoneH = (u, v) => { const c = tileNoise(u, v, 5, 5, 31); return c * 1.1 - Math.pow(max(0, 1 - abs(tileNoise(u, v, 4, 3, 77)) * 14), 2) * 0.35 - max(0, tileNoise(u, v, 40, 2, 5) - 0.32) * 1.8; };
  const stoneN = normalMap(512, stoneH, 4.5), stoneMap = canvasTexture(512, 512, g => { const im = g.createImageData(512, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const u = x / 512, v = y / 512, h = stoneH(u, v), m = smooth(0.05, 0.42, tileNoise(u, v, 3, 5, 51)), l = 172 + h * 95, o = (y * 512 + x) * 4; im.data[o] = lerp(l, l * 0.62, m * 0.5); im.data[o + 1] = lerp(l * 0.96, l * 0.72, m * 0.5); im.data[o + 2] = lerp(l * 0.9, l * 0.44, m * 0.5); im.data[o + 3] = 255; } g.putImageData(im, 0, 0); });
  for (const t of [stoneN, stoneMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); }
  const stone = new THREE.MeshStandardMaterial({ map: stoneMap, normalMap: stoneN, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.84, vertexColors: true });
  const world = new THREE.Group(); scene.add(world);
  const put = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; world.add(o); return o; };
  const finish = (g, tint, k = 0.42) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3), o = r() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = abs(n.getX(i)), ay = abs(n.getY(i)), az = abs(n.getZ(i)); u.set(ay > ax && ay > az ? [x * k + o, z * k] : ax > az ? [z * k + o, y * k] : [x * k + o, y * k], i * 2); c.set(tint, i * 3); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const shade = () => { const v = 0.72 + r() * 0.36, w = (r() - 0.5) * 0.08; return [v + w, v, v - w]; };
  const slabs = [], rings = [[1.62, 2.5, 14], [2.5, 3.5, 20], [3.5, 4.6, 26], [4.6, 5.8, 30], [5.8, 6.75, 36], [6.75, 7.35, 44]];
  for (const [r0, r1, n] of rings) { const off = r() * 3; for (let i = 0; i < n; i++) {
    const a0 = off + i * 2 * PI / n, a1 = off + (i + 1) * 2 * PI / n, g = 0.014, b = 0.018, s = new THREE.Shape(), A = r0 + g + b, Z = r1 - g - b, da = (g + b) / A, db = (g + b) / Z;
    s.absarc(0, 0, Z, a0 + db, a1 - db, false); s.absarc(0, 0, A, a1 - da, a0 + da, true); s.closePath();
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 }); e.rotateX(-PI / 2); e.rotateZ((r() - 0.5) * 0.004); e.translate(0, -0.218 + (r() - 0.5) * 0.012 + (r0 > 6.7 ? 0.05 : 0), 0); slabs.push(finish(e, shade()));
  } }
  put(merge(slabs), stone);
  const bed = put(new THREE.CircleGeometry(7.6, 64).rotateX(-PI / 2).translate(0, -0.06, 0), new THREE.MeshStandardMaterial({ color: 0x3a352e, roughness: 1 }), false); bed.name = 'mortar';
  put(finish(new THREE.CylinderGeometry(1.6, 1.62, 0.2, 96).translate(0, -0.1, 0), [0.62, 0.64, 0.7]), stone);
  // the sigil set into the centre stone
  const sig = (fg, glow) => canvasTexture(1024, 1024, g => { g.translate(512, 512); g.strokeStyle = g.fillStyle = fg; if (glow) { g.shadowColor = fg; g.shadowBlur = 16; } for (const [R, w] of [[490, 12], [452, 4], [330, 8], [150, 6]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); }
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); g.lineWidth = 7; g.beginPath(); g.moveTo(0, -165); g.lineTo(26, -250); g.lineTo(0, -318); g.lineTo(-26, -250); g.closePath(); i % 2 ? g.stroke() : g.fill(); g.beginPath(); g.arc(0, -391, i % 2 ? 26 : 38, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, -412); g.quadraticCurveTo(15, -388, 0, -372); g.quadraticCurveTo(-15, -388, 0, -412); g.fill(); g.rotate(PI / 12); for (let k = 0; k < 3; k++) { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 368 + k * 26, -PI / 2 - 0.09 + k * 0.02, -PI / 2 + 0.09 - k * 0.02); g.stroke(); } g.restore(); }
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); g.beginPath(); g.moveTo(0, -140); g.quadraticCurveTo(38, -70, 0, -26); g.quadraticCurveTo(-38, -70, 0, -140); g.fill(); g.restore(); } });
  const disc = (m, y, s = 1.52) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2 * s, 2 * s).rotateX(-PI / 2), m); o.position.y = y; world.add(o); return o; };
  const inlay = disc(new THREE.MeshStandardMaterial({ map: sig('#c99545'), transparent: true, metalness: 1, roughness: 0.32, depthWrite: false }), 0.004); inlay.receiveShadow = true;
  const glowT = sig('#ffffff', true), glow = disc(new THREE.MeshBasicMaterial({ map: glowT, color: 0x59ffe0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 0.008);
  const wave = disc(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 2 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t;${GLSL} void main(){float r=length(u),w=smoothstep(.09,0.,abs(r-t));w*=.5+.8*vn(vec3(normalize(u)*9.,t*6.));gl_FragColor=vec4(vec3(.25,1.,.85)*w*1.5*smoothstep(1.,.45,t),1.);}` }), 0.03, 7.2);

  // ---------- arches, tower, lamps ----------
  await step('Raising the arches and bell tower');
  const blocks = [], box = (w, h, d, x, y, z, ry = 0, rz = 0, px = 0, pz = 0, pa = 0, tint) => { const g = new RoundedBoxGeometry(w, h, d, 2, min(w, h, d) * 0.12); const f = finish(g, tint || shade()); f.rotateZ(rz); f.rotateY(ry); f.translate(x, y, z); f.rotateY(pa); f.translate(px, 0, pz); blocks.push(f); };
  const arch = (R, a, W, HH, ruined) => { const px = sin(a) * R, pz = cos(a) * R; for (const s of [-1, 1]) { box(1.0, 0.35, 1.05, s * W, 0.1, 0, 0, 0, px, pz, a); for (let i = 0; i < Math.round(HH / 0.42); i++) box(0.68 + (r() - 0.5) * 0.04, 0.4, 0.72 + (r() - 0.5) * 0.04, s * W, 0.48 + i * 0.42, 0, (r() - 0.5) * 0.03, 0, px, pz, a); box(0.92, 0.2, 0.94, s * W, 0.38 + HH, 0, 0, 0, px, pz, a); }
    const n = 15; for (let i = 0; i < n; i++) { if (ruined && i > 5 && i < 12) continue; const t = PI * (i + 0.5) / n, y0 = HH + 0.48; box(0.62, W * PI / n * 1.13, 0.7, cos(t) * W * 1.02, y0 + sin(t) * W * 1.02, 0, 0, t, px, pz, a, i === 7 ? [1.05, 0.95, 0.8] : null); } };
  arch(9.4, PI, 1.75, 3.3, false); arch(9.6, PI + 0.62, 1.5, 2.8, true); arch(9.6, PI - 0.62, 1.5, 2.8, false); arch(9.8, -1.32, 1.5, 2.6, true);
  const tx = -10.8, tz = -9.6, tw = 1.75; for (let y = 0; y < 23; y++) { const n = 5, s = tw * (1 - y * 0.008); for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) { if (y > 16 && y < 22 && i > 0 && i < n - 1) continue; const L = 2 * s / n; box(L * 0.99, 0.485, 0.42, -s + L * (i + 0.5) + (y % 2 ? L * 0.08 : -L * 0.08), 0.24 + y * 0.49, s, 0, 0, 0, 0, f * PI / 2); const g = blocks[blocks.length - 1]; g.rotateY(0.6); g.translate(tx, -0.2, tz); } }
  for (let i = 0; i < 26; i++) { const a = 1.0 + r() * 4.4, R = 8.1 + r() * 7, s = 0.18 + r() * 0.42; box(s * 1.6, s, s * 1.2, sin(a) * R, groundY(sin(a) * R, cos(a) * R) + s * 0.3, cos(a) * R, r() * 6, (r() - 0.5) * 0.7); }
  put(merge(blocks), stone);
  const slate = new THREE.MeshStandardMaterial({ color: 0x35506a, roughness: 0.55, metalness: 0.15, normalMap: normalMap(256, (u, v) => { const row = Math.floor(v * 12), x = (u * 16 + (row % 2) * 0.5) % 1, y = (v * 12) % 1; return y * 0.8 - (x < 0.06 ? 0.6 : 0) + tileNoise(u, v, 12, 3) * 0.3; }, 3, [3, 2]) });
  const roof = put(new THREE.LatheGeometry([[2.75, 0], [2.4, 0.18], [1.6, 0.95], [0.85, 2.2], [0.3, 3.7], [0.05, 4.7], [0, 4.75]].map(p => new THREE.Vector2(...p)), 4), slate); roof.position.set(tx, 11.0, tz); roof.rotation.y = 0.6 + PI / 4;
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc08a3e, metalness: 1, roughness: 0.34 }), bell = put(new THREE.LatheGeometry([[0, 0.9], [0.18, 0.88], [0.36, 0.72], [0.42, 0.4], [0.5, 0.15], [0.66, 0], [0.6, 0], [0.45, 0.2], [0, 0.75]].map(p => new THREE.Vector2(...p)), 40), brass); bell.position.set(tx, 9.0, tz);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1e2830, metalness: 0.85, roughness: 0.5 }), lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb35c').multiplyScalar(2.6) }), lampG = [], glassG = [], lamps = [];
  for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4, x = sin(a) * 6.95, z = cos(a) * 6.95, T = (g, y) => lampG.push((g.index ? g.toNonIndexed() : g).translate(x, y, z));
    T(new THREE.CylinderGeometry(0.17, 0.23, 0.28, 8), 0.14); T(new THREE.LatheGeometry([[0.09, 0], [0.06, 0.12], [0.042, 0.4], [0.036, 1.9], [0.06, 1.95], [0.035, 2.02], [0.12, 2.12], [0.13, 2.15]].map(p => new THREE.Vector2(...p)), 14), 0.25); T(new THREE.LatheGeometry([[0.2, 0], [0.17, 0.03], [0.07, 0.17], [0.03, 0.2], [0.035, 0.25], [0, 0.3]].map(p => new THREE.Vector2(...p)), 6), 2.72);
    for (let k = 0; k < 6; k++) T(new THREE.BoxGeometry(0.014, 0.34, 0.014).translate(sin(k * PI / 3) * 0.135, 0, cos(k * PI / 3) * 0.135), 2.56); glassG.push(new THREE.SphereGeometry(0.075, 16, 12).scale(1, 1.35, 1).translate(x, 2.54, z)); lamps.push([x, 2.54, z]); }
  put(merge(lampG), iron); const bulbs = new THREE.Mesh(merge(glassG), lampGlow); world.add(bulbs);
  const lampLights = [3, 4].map(i => { const l = new THREE.PointLight('#ff9d4a', 6, 8, 1.9); l.position.set(...lamps[i]); world.add(l); return l; });
  const haloT = canvasTexture(128, 128, g => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,.8)'); a.addColorStop(0.3, 'rgba(255,255,255,.2)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }), haloM = new THREE.SpriteMaterial({ map: haloT, color: '#ff9b45', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 });
  for (const p of lamps) { const s = new THREE.Sprite(haloM); s.position.set(...p); s.scale.setScalar(1.05); world.add(s); }

  // ---------- islands, grass, tree ----------
  await step('Growing grass and the coral tree');
  const turfT = canvasTexture(512, 512, g => { const im = g.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const u = (i % 512) / 512, v = Math.floor(i / 512) / 512, n = tileNoise(u, v, 8, 5, 3), m = smooth(-0.1, 0.4, tileNoise(u, v, 4, 3, 8)); im.data[i * 4] = lerp(66, 118, m) + n * 60; im.data[i * 4 + 1] = lerp(82, 104, m) + n * 60; im.data[i * 4 + 2] = lerp(40, 58, m) + n * 36; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, { repeat: [1, 1] });
  put(sheet(180, 60, (u, v) => { const a = -u * 2 * PI, R = lerp(7.2, edgeR(a), v), x = sin(a) * R, z = cos(a) * R; return [x, groundY(x, z) - 0.35 * smooth(0.93, 1, v), z]; }, { closed: true, uvScale: [24, 5] }), new THREE.MeshLambertMaterial({ color: new THREE.Color(2, 1.9, 1.8), map: turfT, side: THREE.DoubleSide }), false);
  const rockC = [0.62, 0.55, 0.52], rock = (rad, depth, seed, rf) => { const g = sheet(rf ? 110 : modest ? 56 : 90, rf ? 50 : modest ? 28 : 48, (u, v) => { const a = u * 2 * PI, t = 1 - v, prof = Math.pow(1 - t, 0.62) * (1 - 0.12 * sin(t * 9)), R = (rf ? rf(a) : rad * (1 + 0.16 * noise3(cos(a) * 1.7, seed, sin(a) * 1.7))) * max(0.015, prof), k = 1 + 0.42 * fbm3(sin(a) * 2.3 + seed, t * 5, cos(a) * 2.3, 4) * min(1, t * 6); return [sin(a) * R * k, -t * depth - abs(fbm3(sin(a) * 4, seed, cos(a) * 4, 2)) * depth * 0.4 * t, cos(a) * R * k]; }, { closed: true, uvScale: [rad * 0.6, depth * 0.28] }); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => rockC[i % 3]), 3)); return g; };
  const base = put(rock(19, 17, 3, edgeR), stone, false); base.position.y = -0.3; base.material = stone.clone(); base.material.side = THREE.DoubleSide;
  const turf = new THREE.MeshLambertMaterial({ color: new THREE.Color(1.8, 1.7, 1.6), map: turfT }), isles = [], isleSize = [];
  const fallM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: wind.uTime, cl: U.cl }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float uTime;uniform vec3 cl;${GLSL} void main(){float n=fbm(vec3(u.x*14.,u.y*7.+uTime*1.1,uTime*.15)),e=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x);gl_FragColor=vec4(mix(cl,vec3(1.),.45),e*smoothstep(.25,.75,n+.25*u.y)*smoothstep(0.,.5,u.y)*.85);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  for (const [x, y, z, s, d] of [[-46, 5, -62, 11, 17], [38, -3, -58, 14, 20], [72, 12, -95, 17, 27], [-88, -2, -40, 15, 22], [-20, 15, -112, 13, 23], [60, 1, 14, 9, 14], [-52, 8, 38, 10, 16], [16, 3, 74, 13, 20]]) {
    const g = new THREE.Group(), seed = r() * 40, b = new THREE.Mesh(rock(s, d, seed), stone); g.add(b); g.add(new THREE.Mesh(sheet(60, 14, (u, v) => { const a = u * 2 * PI, R = (1 - v) * s * (1 + 0.16 * noise3(cos(a) * 1.7, seed, sin(a) * 1.7)) * 1.015; return [sin(a) * R, 0.05 + smooth(0, 0.7, v) * s * 0.13 + 0.3 * fbm3(sin(a) * R * 0.3, seed, cos(a) * R * 0.3, 2), cos(a) * R]; }, { closed: true, uvScale: [9, 3] }), turf));
    const sp = new THREE.Mesh(merge([0, 1, 2].map(i => { const h = s * (0.55 + 0.3 * r()), w = s * 0.075, a = i * 2.1 + seed; return merge([finish(new THREE.CylinderGeometry(w, w * 1.15, h, 10), [0.95, 0.9, 0.85]), finish(new THREE.ConeGeometry(w * 1.5, h * 0.55, 10).translate(0, h * 0.77, 0), [0.4, 0.55, 0.75])]).translate(sin(a) * s * 0.3, h * 0.55, cos(a) * s * 0.3); })), stone); g.add(sp);
    if (s > 10.5) { const f = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.24, d * 1.25, 1, 8), fallM), a = Math.atan2(-x, -z); f.position.set(sin(a) * s * 1.05, -d * 0.61, cos(a) * s * 1.05); f.rotation.y = a; g.add(f); }
    g.position.set(x, y, z); g.userData = { y, p: r() * 6 }; scene.add(g); isles.push(g); isleSize.push([s, d]);
  }
  const blade = new THREE.BufferGeometry(); { const p = [], n = [], s = [], c = [], ix = []; for (let i = 0; i <= 4; i++) { const t = i / 4, w = 0.011 * (1 - t * t * 0.94); for (const q of [-1, 1]) { p.push(q * w, t * 0.3, 0.075 * t * t); n.push(q * 0.4, 0.85, 0.35); s.push(t * t * 0.9); const k = 0.28 + 0.72 * t; c.push(k * 0.92, k, k * 0.6); } if (i < 4) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); blade.setAttribute('sway', new THREE.Float32BufferAttribute(s, 1)); blade.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); blade.setIndex(ix); }
  const N = 42000, grass = new THREE.InstancedMesh(blade, windy(new THREE.MeshLambertMaterial({ color: new THREE.Color(2.1, 2, 1.9), side: THREE.DoubleSide, vertexColors: true })), N), o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) { const a = r() * 2 * PI, R = 7.45 + (edgeR(a) - 7.8) * Math.pow(r(), 1.25), x = sin(a) * R, z = cos(a) * R, d = noise3(x * 0.55, 1, z * 0.55); o.position.set(x, groundY(x, z) - 0.02, z); o.rotation.set((r() - 0.5) * 0.4, r() * 7, (r() - 0.5) * 0.4); o.scale.setScalar((0.55 + r() * 0.7) * (0.85 + 0.45 * d)); o.updateMatrix(); grass.setMatrixAt(i, o.matrix); grass.setColorAt(i, col.setHSL(0.2 + d * 0.045 + r() * 0.03, 0.42, 0.33 + r() * 0.12)); }
  grass.receiveShadow = true; grass.frustumCulled = false; world.add(grass);
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 7, 5).scale(1, 0.6, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 700); for (let i = 0; i < 700; i++) { const a = r() * 7, R = 7.8 + r() * 9, x = sin(a) * R, z = cos(a) * R; o.position.set(x, groundY(x, z) + 0.16 + r() * 0.13, z); o.rotation.set(0, 0, 0); o.scale.setScalar(0.7 + r() * 0.8); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); fl.setColorAt(i, col.set(r() < 0.6 ? '#fff0d8' : r() < 0.5 ? '#ff8a76' : '#9fb4ff')); } world.add(fl);
  // tree
  const wood = [], tips = [], grow = (p, d, L, w, k) => { const e = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L], m = [lerp(p[0], e[0], 0.5) + (r() - 0.5) * L * 0.25, lerp(p[1], e[1], 0.5), lerp(p[2], e[2], 0.5) + (r() - 0.5) * L * 0.25], f = u => [0, 1, 2].map(i => (1 - u) * (1 - u) * p[i] + 2 * u * (1 - u) * m[i] + u * u * e[i]); wood.push(lock(f, w, w, () => [0.3, 0.2, 1], { seg: 10, sides: 12, shape: u => 1 - 0.36 * u + (k === 5 ? 0.5 * Math.pow(1 - u, 6) : 0) })); if (k < 3) tips.push(e, f(0.6)); if (k) for (let i = 0; i < (k > 3 ? 3 : 2 + (r() < 0.5)); i++) { const a = r() * 7, s = 0.55 + r() * 0.35, q = [d[0] + sin(a) * s, d[1] * 0.85 + 0.22, d[2] + cos(a) * s], l = hypot(...q); grow(e, q.map(c => c / l), L * (0.68 + r() * 0.12), w * 0.62, k - 1); } };
  const tp = [8.6, -0.15, -5.4]; grow(tp, [-0.18, 0.97, 0.12], 2.0, 0.3, 5);
  put(merge(wood), new THREE.MeshStandardMaterial({ color: 0x8a6a58, roughness: 0.92, normalMap: normalMap(256, (u, v) => tileNoise(u, v * 0.99, 20, 3, 5) + tileNoise(u, v, 6, 3, 9), 3.4, [2, 2]) }));
  const leafS = new THREE.Shape(); leafS.moveTo(0, 0); leafS.quadraticCurveTo(0.055, 0.05, 0, 0.13); leafS.quadraticCurveTo(-0.055, 0.05, 0, 0); const lg = new THREE.ShapeGeometry(leafS, 4); lg.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(lg.attributes.position.count).fill(0.45), 1));
  const LN = 15000, leaves = new THREE.InstancedMesh(lg, windy(new THREE.MeshLambertMaterial({ color: new THREE.Color(1.5, 1.4, 1.4), side: THREE.DoubleSide })), LN); for (let i = 0; i < LN; i++) { const p = tips[Math.floor(r() * tips.length)], s = 0.42; o.position.set(p[0] + (r() + r() - 1) * s, p[1] + (r() + r() - 1) * s, p[2] + (r() + r() - 1) * s); o.rotation.set(r() * 7, r() * 7, r() * 7); o.scale.setScalar(0.7 + r() * 0.8); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); leaves.setColorAt(i, col.setHSL(0.99 + r() * 0.055, 0.68, 0.45 + r() * 0.2)); } leaves.castShadow = !modest; leaves.customDepthMaterial = windyDepth(); leaves.frustumCulled = false; world.add(leaves);

  // ---------- light moths, petals ----------
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0,0,.3, 1,0,.95, .72,0,.12, .1,0,0, .66,0,-.6, .3,0,-.95, 0,0,-.3, 0,0,.3, -1,0,.95, -.72,0,.12, -.1,0,0, -.66,0,-.6, -.3,0,-.95, 0,0,-.3], 3)); wing.setIndex([0,1,2, 0,2,3, 3,4,5, 3,5,6, 7,9,8, 7,10,9, 10,12,11, 10,13,12]);
  const M = 170, mothM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: wind.uTime, k: { value: 1 } }, vertexShader: 'varying float a;attribute float ph;uniform float uTime;void main(){vec3 p=position;float f=sin(uTime*17.+ph*40.)*.95;p.y=abs(p.x)*sin(f);p.x*=cos(f);a=1.15-abs(position.x)*.85;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;uniform float k;void main(){gl_FragColor=vec4(vec3(.3,1.,.86)*a*k*1.7,1.);}' });
  wing.setAttribute('ph', new THREE.InstancedBufferAttribute(new Float32Array(M).map(() => r()), 1)); const moths = new THREE.InstancedMesh(wing, mothM, M); moths.frustumCulled = false; world.add(moths);
  const ms = Array.from({ length: M }, () => ({ a: r() * 7, R: 1.5 + r() * 9, h: 0.5 + r() * 3.6, s: 0.12 + r() * 0.24, p: r() * 40, z: 0.016 + r() * 0.016, l: new THREE.Vector3() })), mv = new THREE.Vector3(), mt = new THREE.Vector3();
  const petals = new THREE.InstancedMesh(lg.clone().scale(0.6, 0.45, 0.6), new THREE.MeshStandardMaterial({ color: 0xf0705e, side: THREE.DoubleSide, roughness: 0.6 }), 90), ps = Array.from({ length: 90 }, () => [r() * 22 - 11, r() * 6, r() * 22 - 11, r() * 7]); petals.frustumCulled = false; world.add(petals);

  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), es = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat); envScene.add(es); const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 32).rotateX(-PI / 2).translate(0, -6, 0), new THREE.MeshBasicMaterial()); envScene.add(floor);
  let env = null; scene.fog = new THREE.FogExp2(0xffffff, 0.0048);
  function setMood(name) {
    const m = MOODS[name]; U.sunDir.value.set(...m.sun).normalize(); U.sunCol.value.set(m.sunCol); for (const k of ['top', 'mid', 'low']) U[k].value.set(m[k]); U.cl.value.set(m.cloudL); U.cd.value.set(m.cloudD); U.stars.value = m.stars;
    sun.position.copy(U.sunDir.value).multiplyScalar(34); sun.color.set(m.sunCol); sun.intensity = m.sunI; hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2]; fill.intensity = m.fill; fill.color.set(name === 'night' ? '#9fc0ff' : '#ffd9c0'); scene.fog.color.set(m.fog); renderer.toneMappingExposure = m.exp; floor.material.color.set(m.cloudD).multiplyScalar(0.7);
    cube.update(renderer, skyScene); lampLights.forEach(l => { l.userData.i = name === 'night' ? 11 : 5; }); const old = env; env = pm.fromScene(envScene, 0.02, 0.1, 100); scene.environment = env.texture; scene.environmentIntensity = m.env; old?.dispose();
  }
  let wt = 2;
  function update(t, dt, cast, lamp, eye) {
    for (const g of isles) g.position.y = g.userData.y + 0.5 * sin(t * 0.22 + g.userData.p); lampLights.forEach((l, i) => { l.intensity = l.userData.i * (1 + 0.08 * sin(t * 11 + i * 3) + 0.05 * sin(t * 23 + i)); });
    glow.material.opacity = 0.12 + 0.05 * sin(t * 1.3) + 1.1 * cast; glow.rotation.y = t * 0.12; inlay.rotation.y = t * 0.12; wt += dt * 0.62; wave.material.uniforms.t.value = wt; wave.visible = wt < 1; mothM.uniforms.k.value = 0.8 + cast * 1.1; wind.uGust.value = 1 + cast * 1.5;
    ms.forEach((m, i) => { const w = t * m.s + m.p; mt.set(sin(m.a + w * 0.5) * (m.R + sin(w * 1.7)), m.h + 0.35 * sin(w * 2.3), cos(m.a + w * 0.5) * (m.R + cos(w * 1.3))); if (cast > 0.01) { const q = t * 1.5 + i * 2.4, R = 0.35 + (i % 13) * 0.11; mv.set(lamp.x + sin(q) * R, lamp.y + ((i * 0.37) % 1 - 0.5) * 1.5 + 0.2 * sin(q * 1.3), lamp.z + cos(q) * R); mt.lerp(mv, cast * 0.94); } o.position.copy(m.l.lengthSq() ? m.l.lerp(mt, min(1, dt * 3.5)) : m.l.copy(mt)); mv.copy(mt).sub(m.l); o.rotation.set(-0.35, Math.atan2(cos(m.a + w * 0.5), -sin(m.a + w * 0.5)), 0.2 * sin(w * 5)); o.scale.setScalar(m.z * smooth(0.7, 1.9, m.l.distanceTo(eye))); o.updateMatrix(); moths.setMatrixAt(i, o.matrix); }); moths.instanceMatrix.needsUpdate = true;
    ps.forEach((p, i) => { const y = ((p[1] - t * 0.32) % 6 + 6) % 6, x = ((p[0] + t * 0.55 + 11) % 22 + 22) % 22 - 11; o.position.set(x + 0.4 * sin(t + p[3]), y, p[2] + 0.5 * cos(t * 0.8 + p[3])); o.rotation.set(t * 1.3 + p[3], t + p[3], t * 0.7); o.scale.setScalar(1); o.updateMatrix(); petals.setMatrixAt(i, o.matrix); }); petals.instanceMatrix.needsUpdate = true;
  }
  return { stone, isles, isleSize, setMood, update, pulse() { wt = 0; }, grass, leaves, sun, light(q) { grass.count = q ? N : 21000; leaves.count = q ? LN : 8000; } };
}
