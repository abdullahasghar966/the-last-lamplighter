// Realism helpers: surface detail for skin, cloth, leather and hair, valley-wide shadows,
// screen-space contact shading and conversation depth of field.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// One small 3D texture holds smooth noise (alpha) and its exact slope (rgb). Because it has mipmaps, detail fades out
// by itself when it becomes finer than a pixel, so surfaces never sparkle, and slopes need no pixel differences.
const NZ = (() => { const N = 64, C = 4, P = N / C, r = new Float32Array(P * P * P); let s = 1234567; for (let i = 0; i < r.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; r[i] = ((s ^ (s >>> 15)) >>> 0) / 4294967296; }
  const at = (x, y, z) => r[((z % P) * P + (y % P)) * P + (x % P)], D = new Uint8Array(N * N * N * 4), e = t => t * t * t * (t * (t * 6 - 15) + 10), de = t => 30 * t * t * (t - 1) * (t - 1), L = (a, b, t) => a + (b - a) * t; let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i / C) | 0, y = (j / C) | 0, z = (k / C) | 0, fx = i / C - x, fy = j / C - y, fz = k / C - z, u = e(fx), v = e(fy), w = e(fz), c = [0, 1, 2, 3, 4, 5, 6, 7].map(q => at(x + (q & 1), y + ((q >> 1) & 1), z + (q >> 2))), x0 = L(c[0], c[1], u), x1 = L(c[2], c[3], u), x2 = L(c[4], c[5], u), x3 = L(c[6], c[7], u), gx = L(L(c[1] - c[0], c[3] - c[2], v), L(c[5] - c[4], c[7] - c[6], v), w) * de(fx), gy = L(x1 - x0, x3 - x2, w) * de(fy), gz = (L(x2, x3, v) - L(x0, x1, v)) * de(fz); for (const g of [gx, gy, gz]) D[o++] = Math.max(0, Math.min(255, (g / 4 + 0.5) * 255)); D[o++] = L(L(x0, x1, v), L(x2, x3, v), w) * 255; }
  const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return { value: t }; })();
export const DETAIL = NZ;
const NOISE = `varying vec3 vOb;uniform highp sampler3D nzT;
  vec4 nz(vec3 p){vec4 t=texture(nzT,(p+.125)/16.);return vec4(t.rgb*4.-2.,t.a);}float rn(vec3 p){return texture(nzT,(p+.125)/16.).a;}
  vec3 slope1(vec3 q,vec3 f,float h){return nz(q*f).xyz*f*h;}
  vec3 crease(vec3 q,vec3 f,float h){vec4 n=nz(q*f);float t=clamp(abs(n.w-.5)*2.,0.,1.);return n.xyz*f*h*12.*t*(1.-t)*sign(n.w-.5);}
  vec3 bumpN(vec3 N,vec3 P,vec3 G){vec3 a=dFdx(P),b=dFdy(P),r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dot(G,dFdx(vOb))*r1+dot(G,dFdy(vOb))*r2);return normalize(abs(d)*N-g);}`;
// colour variation, surface slope (from height in metres) and roughness change for each kind of surface
const KIND = {
  cloth: { a: 'diffuseColor.rgb*=.9+.2*rn(vOb*17.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.56,.46),smoothstep(.75,.25,vOb.y)*smoothstep(.4,.8,rn(vOb*9.))*.5);', h: 'return crease(q,vec3(13.,7.,13.),.0052)+slope1(q,vec3(37.,21.,37.),.0011);', r: '+.1*(rn(vOb*40.)-.5)' },
  leather: { a: 'diffuseColor.rgb*=.8+.4*rn(vOb*26.);', h: 'return slope1(q,vec3(210.),.0004)+slope1(q,vec3(40.),.002);', r: '+.3*(rn(vOb*48.)-.45)' },
  hide: { a: 'diffuseColor.rgb*=.55+.7*rn(vOb*7.)*(.6+.8*rn(vOb*23.));', h: 'return crease(q,vec3(6.5),.024)+slope1(q,vec3(19.),.012)+slope1(q,vec3(70.),.002);', r: '+.35*(rn(vOb*15.)-.4)' },
  skin: { a: 'diffuseColor.rgb*=vec3(1.)-vec3(.03,.08,.09)*smoothstep(.35,.85,rn(vOb*48.));', h: 'return slope1(q,vec3(900.),.00004)+slope1(q,vec3(240.),.0001);', r: '+.12*(rn(vOb*90.)-.5)', sss: 1 },
  hair: { a: 'diffuseColor.rgb*=.66+.68*rn(vec3(vOb.x*330.,vOb.y*14.,vOb.z*330.));', h: 'return slope1(q,vec3(330.,14.,330.),.00055);', r: '', kk: 1 }
};
const SSS = `#if NUM_DIR_LIGHTS>0
  {float nl=dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.5,.12,.06)*directionalLights[0].color*exp(-nl*nl*8.)*.075;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.5,.13,.08)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.)*.2;}
  #endif`;
const KK = `#if NUM_DIR_LIGHTS>0
  {vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,T=up-normal*dot(up,normal);T=normalize(T+vec3(1e-4));vec3 L=directionalLights[0].direction,H=normalize(L+normalize(vViewPosition));float s=(rn(vOb*vec3(210.,9.,210.))-.5)*.7,t1=dot(normalize(T+normal*(.1+s*.25)),H),t2=dot(normalize(T-normal*(.08+s*.3)),H),k=max(dot(normal,L)*.6+.4,0.);outgoingLight+=directionalLights[0].color*k*(pow(max(0.,1.-t1*t1),60.)*.02+diffuseColor.rgb*pow(max(0.,1.-t2*t2),14.)*.13);}
  #endif\n`;
export function real(mat, kind, uvName = 'vMapUv') {
  const K = KIND[kind], old = mat.onBeforeCompile, key = mat.customProgramCacheKey; // keeps wind and other hooks
  mat.onBeforeCompile = function (s, r) {
    old.call(mat, s, r); s.uniforms.nzT = NZ; s.vertexShader = 'varying vec3 vOb;\n' + s.vertexShader.replace('#include <project_vertex>', 'vOb=position;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + `vec3 relief(vec3 q){${K.h}}\n`).replace('#include <color_fragment>', '#include <color_fragment>\n{' + K.a + '}').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=bumpN(normal,-vViewPosition,relief(vOb));`);
    if (K.r) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor${K.r},.08,1.);`);
    if (K.sss) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SSS); if (K.kk) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', KK.replaceAll('HUV', uvName) + '#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => key.call(mat) + '|real-' + kind; return mat;
}
// villagers mix every surface in one mesh, chosen by the slot varying
export const CROWD = { head: NOISE + '\nvarying float vSl;', body: `{float sk=step(3.5,vSl),ha=step(2.5,vSl)*(1.-sk),cl=1.-sk-ha;diffuseColor.rgb*=mix(1.,.9+.2*rn(vOb*17.),cl)*mix(1.,.68+.64*rn(vec3(vOb.x*300.,vOb.y*14.,vOb.z*300.)),ha);diffuseColor.rgb*=vec3(1.)-sk*vec3(.03,.08,.09)*smoothstep(.35,.85,rn(vOb*48.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,.55,.46),cl*smoothstep(.55,.1,vOb.y)*smoothstep(.4,.8,rn(vOb*9.))*.5);}`, normal: `if(vSl<2.5)normal=bumpN(normal,-vViewPosition,crease(vOb,vec3(14.,7.,14.),.0062)+slope1(vOb,vec3(38.,22.,38.),.0012));else if(vSl<3.5)normal=bumpN(normal,-vViewPosition,slope1(vOb,vec3(300.,14.,300.),.0005));`, sss: SSS.replace('{float nl', '{if(vSl>3.5){float nl').replace(/\}\s*#endif$/, '}}\n#endif') };

// ---------- shadows for the whole valley, drawn once for each time of day ----------
export const FAR = { tex: null, m: new Float32Array(16), on: new Float32Array([0]) };
{ const t = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); t.minFilter = t.magFilter = THREE.NearestFilter; Object.defineProperty(t, 'isTexture', { value: false, writable: true }); FAR.tex = t; // shared by reference across every material
  for (const k of ['lambert', 'phong', 'standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, { farT: { value: t }, farM: { value: FAR.m } });
  const S = THREE.ShaderChunk, a = 'return mix( 1.0, shadow, shadowIntensity );', c = S.shadowmap_pars_fragment, i = c.indexOf(a); if (i < 0) throw new Error('shadow chunk changed');
  const look = `float farLight(vec3 p){if(p.x<.002||p.y<.002||p.x>.998||p.y>.998)return 1.;vec2 px=1./vec2(textureSize(farT,0)),f=fract(p.xy/px-.5),b=(floor(p.xy/px-.5)+.5)*px;vec4 d=vec4(texture2D(farT,b).r,texture2D(farT,b+vec2(px.x,0.)).r,texture2D(farT,b+vec2(0.,px.y)).r,texture2D(farT,b+px).r);vec4 s=step(vec4(p.z-.0011),d);return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);}\n`; FAR.glsl = 'uniform highp sampler2D farT;uniform mat4 farM;\n' + look;
  const g = c.indexOf('float getShadow('); S.shadowmap_pars_fragment = c.slice(0, g) + FAR.glsl + c.slice(g, i) + '{vec2 q=abs(shadowCoord.xy-.5);float e=smoothstep(.4,.49,max(q.x,q.y));if(e>0.)shadow=mix(shadow,farLight((farM*vec4(shadowCoord.xyz,1.)).xyz),e);}\n' + c.slice(i); }
export function buildFar(renderer, scene, size) {
  const cam = new THREE.OrthographicCamera(-720, 720, 720, -720, 1, 2600), work = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType), generateMipmaps: false }), rt = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: FAR.tex, generateMipmaps: false }), copy = new FullScreenQuad(new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, uniforms: { t: { value: work.depthTexture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform highp sampler2D t;void main(){gl_FragDepth=texture2D(t,u).r;gl_FragColor=vec4(1.);}' })), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), VP = new THREE.Matrix4(), M = new THREE.Matrix4(), plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false }), leafy = new Map(), px = new Uint8Array(4); plain.toneMapped = false;
  const simple = m => { if (!m.alphaTest) return plain; if (!leafy.has(m)) leafy.set(m, new THREE.MeshBasicMaterial({ map: m.map, alphaTest: m.alphaTest, side: THREE.DoubleSide, colorWrite: false, fog: false })); return leafy.get(m); };
  return { world: VP, bake(dir, prepare) { cam.position.copy(dir).multiplyScalar(1300); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); VP.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const undo = prepare(), bg = scene.background, fog = scene.fog, au = renderer.shadowMap.enabled; scene.background = null; const old = FAR.m.slice(); const swap = []; scene.traverseVisible(o => { if (o.isMesh && !Array.isArray(o.material)) { swap.push([o, o.material]); o.material = simple(o.material); } }); renderer.setRenderTarget(work); renderer.clear(); renderer.shadowMap.needsUpdate = false; FAR.m.fill(0); FAR.m[15] = 1; FAR.m[12] = -1; renderer.render(scene, cam); for (const [o, m] of swap) o.material = m; renderer.readRenderTargetPixels(work, 0, 0, 1, 1, px); renderer.setRenderTarget(rt); copy.render(renderer); renderer.setRenderTarget(null); FAR.m.set(old); scene.background = bg; undo(); },
    sync(sun) { M.copy(sun.shadow.matrix).invert().premultiply(VP); FAR.m.set(M.elements); } };
}
