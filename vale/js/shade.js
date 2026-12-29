// Sharp shadows near the player, at a fraction of the cost. Things that never move are drawn into the shadow map once and kept in a
// spare copy. After that, only the patches under moving things are wiped back to the copy and drawn again.
import * as THREE from 'three';
const T = 16, { floor, max, min } = Math; // the map is split into T x T patches
export function buildShade(renderer, sun) {
  const map = renderer.shadowMap, draw = map.render, dirty = new Float32Array(T * T), root = kids => ({ visible: true, layers: { test: () => false }, children: kids }), sp = new THREE.Sphere(), v = new THREE.Vector3(), M = new THREE.Matrix4();
  // one quad per patch. Clean patches shrink to nothing. The colour of the map is its depth, so one picture restores both
  const P = [], I = [], X = []; for (let i = 0; i < T * T; i++) { const x = i % T, y = floor(i / T), q = i * 4; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push((x + a) / T * 2 - 1, (y + b) / T * 2 - 1, 0); I.push(i); } X.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('id', new THREE.Float32BufferAttribute(I, 1)); geo.setIndex(X);
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, blending: THREE.NoBlending, depthFunc: THREE.AlwaysDepth, toneMapped: false, uniforms: { t: { value: blank }, on: { value: dirty } }, vertexShader: `in float id;uniform float on[${T * T}];void main(){gl_Position=on[int(id+.5)]>.5?vec4(position.xy,0.,1.):vec4(2.,2.,2.,1.);}`,
    fragmentShader: '#include <packing>\nuniform highp sampler2D t;layout(location=0) out highp vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);gl_FragDepth=min(1.,unpackRGBAToDepth(o));}' });
  const quad = new THREE.Mesh(geo, mat), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), warm = new THREE.WebGLRenderTarget(4, 4), own = new THREE.Scene(); quad.frustumCulled = false; own.add(quad); let keep = null, was = '', ready = false, still = [], moving = [];
  const copy = (from, to) => { mat.uniforms.t.value = from.texture; mat.uniformsNeedUpdate = true; renderer.setRenderTarget(to); renderer.state.viewport(v4.set(0, 0, to.width, to.height)); renderer.renderBufferDirect(flat, null, geo, mat, quad, null); }, v4 = new THREE.Vector4();
  // marks the patches a round thing touches. False if it is outside the map altogether
  const mark = (x, y, z, r, cam) => { v.set(x, y, z).applyMatrix4(M); const k = r / (cam.right - cam.left) * 2, a = floor((v.x - k + 1) / 2 * T), b = floor((v.x + k + 1) / 2 * T), c = floor((v.y - k + 1) / 2 * T), d = floor((v.y + k + 1) / 2 * T); if (b < 0 || d < 0 || a >= T || c >= T) return false; for (let j = max(0, c); j <= min(T - 1, d); j++) for (let i = max(0, a); i <= min(T - 1, b); i++) dirty[j * T + i] = 1; return true; };
  const touch = (o, cam) => {
    if (o.userData.reach) return mark(o.position.x, o.position.y + 1, o.position.z, o.userData.reach, cam); let hit = false;
    if (o.isInstancedMesh) { if (!o.castShadow) return false; const A = o.instanceMatrix.array, r = o.userData.A ? 1.4 : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius; for (let i = 0; i < o.count; i++) { const k = i * 16; if (mark(A[k + 12], A[k + 13] + (o.userData.A ? 0.9 : 0), A[k + 14], r, cam)) hit = true; } return hit; }
    if (o.isMesh && o.castShadow) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sp.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (mark(sp.center.x, sp.center.y, sp.center.z, sp.radius, cam)) hit = true; }
    for (const c of o.children) if (c.visible && touch(c, cam)) hit = true; return hit;
  };
  const S = { on: false, stale() { was = ''; },
    // sort the scene into things that never move and everything else
    sort(scene) { still = []; moving = []; for (const o of scene.children) if (!o.isLight && !o.isCamera && !o.isSprite && !o.isPoints) (o.userData.still ? still : moving).push(o); } };
  map.render = function (lights, scene, camera) {
    if (!S.on || !map.needsUpdate || !lights.includes(sun)) return draw.call(map, lights, scene, camera);
    if (!ready) { ready = true; const rt = renderer.getRenderTarget(); map.needsUpdate = false; renderer.setRenderTarget(warm); renderer.render(own, flat); renderer.setRenderTarget(rt); map.needsUpdate = true; } // uploads the quad
    S.sort(scene); const sh = sun.shadow, rt = renderer.getRenderTarget(), p = sun.target.position, q = sun.position, now = `${p.x},${p.y},${p.z},${q.x},${q.y},${q.z},${sh.mapSize.x}`, clear = renderer.clear;
    if (now !== was || !sh.map) { was = now; draw.call(map, lights, root(still), camera); if (!keep || keep.width !== sh.map.width) { keep?.dispose(); keep = new THREE.WebGLRenderTarget(sh.map.width, sh.map.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); } dirty.fill(1); copy(sh.map, keep); } else { copy(keep, sh.map); }
    dirty.fill(0); const cam = sh.camera; M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const near = moving.filter(o => o.visible && touch(o, cam));
    renderer.clear = () => {}; map.needsUpdate = true; draw.call(map, lights, root(near), camera); renderer.clear = clear; renderer.setRenderTarget(rt);
  };
  return S;
}
