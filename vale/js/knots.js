// Memory knots: small things somebody kept, each with a promise tied round it. Find all of a chapter's knots and you learn what was promised.
import * as THREE from 'three';
import { canvasTexture, merge } from './sculpt.js';
import { rope } from './matsubody.js';
const { sin, hypot, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// what each one looks like
const paper = draw => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34, 6, 4), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: canvasTexture(256, 192, g => { g.fillStyle = '#e9e2cd'; g.fillRect(0, 0, 256, 192); g.fillStyle = 'rgba(120,100,60,.08)'; for (let i = 0; i < 9; i++) g.fillRect(0, i * 22, 256, 9); g.strokeStyle = g.fillStyle = '#2c3a56'; g.lineCap = 'round'; draw(g); }) })), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * sin(p.getX(i) * 9)); m.rotation.x = -0.5; return m; };
const LOOK = {
  rod: () => { const G = new THREE.Group(), w = new THREE.MeshLambertMaterial({ color: 0x8a7350 }), d = new THREE.MeshLambertMaterial({ color: 0x2b2f38 }); G.add(new THREE.Mesh(merge([new THREE.CylinderGeometry(0.006, 0.014, 1.15, 7).translate(0, 0.35, 0)]), w), new THREE.Mesh(merge([new THREE.CylinderGeometry(0.02, 0.02, 0.22, 9).translate(0, -0.16, 0), new THREE.TorusGeometry(0.036, 0.011, 7, 16).translate(0, 0.0, 0.035)]), d)); G.rotation.z = 0.5; return G; },
  chart: () => paper(g => { g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = 14; x < 244; x += 4) g.lineTo(x, 44 + k * 36 + 11 * sin(x * 0.05 + k)); g.stroke(); } g.lineWidth = 5; g.strokeStyle = '#1b2740'; g.beginPath(); g.ellipse(176, 80, 25, 20, 0.2, 0, 7); g.stroke(); }),
  note: () => paper(g => { g.font = 'italic 500 25px Alegreya, Georgia, serif'; g.fillText('past the', 34, 66); g.fillText('breakwater,', 34, 98); g.fillText('just us two', 34, 130); })
};

export function buildKnots({ scene, me, matsu, G, threads, ui }) {
  const L = new Map(), red = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff0a14').multiplyScalar(0.62) }), loop = merge([new THREE.TorusKnotGeometry(0.052, 0.012, 60, 6, 2, 3), rope([V(0, -0.04, 0), V(0.03, -0.12, 0), V(0.01, -0.2, 0.01)], 0.007, 12, 5)]); let clock = 0, nag = 0;
  const K = {
    // hidden knots cannot be seen until Matsu's lantern shines near them
    add({ id, x, y, z, look, title, text, hidden = false }) { K.remove(id); const g = new THREE.Group(), item = LOOK[look](), tie = new THREE.Mesh(loop, red); g.add(item, tie); tie.position.set(0, 0.02, 0.07); g.position.set(x, y + 0.95, z); g.visible = !hidden; scene.add(g); L.set(id, { id, g, tie, x, y, z, title, text, hidden }); },
    remove(id) { const k = L.get(id); if (k) { scene.remove(k.g); L.delete(id); threads.remove(`k-${id}`); } }, clear() { for (const id of [...L.keys()]) K.remove(id); },
    onFind: null, left: () => L.size, hiddenNear: R => [...L.values()].some(k => k.hidden && hypot(k.x - me.pos.x, k.z - me.pos.z) < R),
    prompt() { for (const k of L.values()) if (!k.hidden && hypot(k.x - me.pos.x, k.z - me.pos.z) < 1.9 && Math.abs(k.y - me.pos.y) < 1.6) return { label: `Look at ${k.title}`, go: () => { G.sound.play('chime'); G.fx.burst(k.g.position.clone(), '#ff4a4a', 30, 2.2, { grav: -0.8, life: 1 }); K.remove(k.id); K.onFind?.(k); } }; return null; },
    update(dt) { clock += dt; nag -= dt; for (const k of L.values()) { k.g.position.y = k.y + 0.95 + 0.05 * sin(clock * 1.8 + k.x); k.g.rotation.y = clock * 0.5 + k.x; k.tie.scale.setScalar(1 + 0.12 * sin(clock * 3.2)); }
      if (nag < 0 && matsu.with && matsu.charge >= 1 && K.hiddenNear(11) && !G.beasts.list.some(e => e.awake)) { nag = 16; matsu.say('There\'s a thread here. Shall I light it?', 3.4); } }
  };
  matsu.onPulse.push(p => { for (const k of L.values()) if (k.hidden && hypot(k.x - p.x, k.z - p.z) < 14 && Math.abs(k.y - p.y) < 7) { k.hidden = false; k.g.visible = true; const from = p.clone(); threads.add(`k-${k.id}`, from, () => k.g.position, { grow: true, sag: 0.5, glow: 1.6 }); G.after(9, () => threads.remove(`k-${k.id}`)); G.fx.flash(k.g.position.clone(), '#ff8a86', 1.6, 0.5); } });
  return K;
}
