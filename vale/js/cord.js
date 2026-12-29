// The red cord: a promise made visible. A thin glowing ribbon through a list of points, always turned to the camera.
import * as THREE from 'three';
const { max, min, sin } = Math;
export function buildCord(scene, camera) {
  const N = 220, P = new Float32Array(N * 6), I = []; for (let i = 0; i < N - 1; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), m = new THREE.Mesh(g, mat), a = new THREE.Vector3(), b = new THREE.Vector3(), red = new THREE.Color('#ff0010');
  m.frustumCulled = false; m.visible = false; m.userData.fx = true; scene.add(m);
  return { hide() { m.visible = false; },
    // points: THREE.Vector3 list, at least two. glow brightens it
    draw(points, t, glow = 0) {
      const n = min(N, points.length); m.visible = n > 1; if (n < 2) return; const off = points.length - n;
      for (let i = 0; i < n; i++) { const p = points[off + i], q = points[off + min(n - 1, i + 1)], o = points[off + max(0, i - 1)]; a.subVectors(q, o); b.subVectors(camera.position, p); const w = max(0.012, b.length() * 0.0016); a.cross(b).normalize().multiplyScalar(w); P.set([p.x + a.x, p.y + a.y, p.z + a.z, p.x - a.x, p.y - a.y, p.z - a.z], i * 6); }
      g.setDrawRange(0, (n - 1) * 6); g.attributes.position.needsUpdate = true; mat.color.copy(red).multiplyScalar(0.42 + 0.05 * sin(t * 3) + glow * 0.3);
    } };
}
