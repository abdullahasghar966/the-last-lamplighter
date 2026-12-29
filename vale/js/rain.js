// Rain: thin streaks that wrap around the camera, drawn in one call. It makes no splash on the Slack, because nothing does.
import * as THREE from 'three';
import { wind } from './sculpt.js';
export function buildRain(scene) {
  const N = 1700, P = new Float32Array(N * 6), E = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const p = [Math.random(), Math.random(), Math.random()]; P.set([...p, ...p], i * 6); E[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1));
  const U = { uTime: wind.uTime, k: { value: 0 }, cam: { value: new THREE.Vector3() } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute float e;uniform float uTime;uniform vec3 cam;varying float a;void main(){vec3 B=vec3(26.,15.,26.),v=vec3(2.,-21.,.8);vec3 p=mod(position*B+v*uTime*(.85+.3*fract(position.x*77.))-cam,B)-B*.5+cam;p-=v*.026*e;float q=length(p.xz-cam.xz);a=(1.-e)*smoothstep(13.,6.,q)*smoothstep(.8,4.5,q);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float k;varying float a;void main(){gl_FragColor=vec4(.68,.76,.9,a*k*.34);}' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 3; m.userData.fx = true; scene.add(m);
  return { set(k) { U.k.value = k; m.visible = k > 0.01; }, update(p) { U.cam.value.copy(p); } };
}
