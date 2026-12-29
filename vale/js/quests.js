// Side promises. This is the machinery that runs them; the promises themselves are listed in UNKEPT-story-bible.md, section 9.
// To add one, push { id, name, who, gift, apply, offer: [[speaker, line]...], *run() {...} } into LIST. run() may return a string to fail.
import * as THREE from 'three';
import { canvasTexture, clamp } from './sculpt.js';
const { sin, hypot, PI, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function buildQuests(W, scene) {
  const { me, beasts, people, G, ui, story } = W, fx = G.fx, snd = G.sound, D = (x, z) => hypot(me.pos.x - x, me.pos.z - z);
  const Q = { done: {}, active: null, goal: null, use: null, timer: null }, props = new Set();
  let gen = null, wait = 0;

  // ---------- helpers for the promises ----------
  const put = o => { scene.add(o); props.add(o); return o; };
  const goal = (text, x, z) => { Q.goal = text ? { text, x, z } : null; ui.side(text ? `${Q.active.name}: ${text}` : ''); };
  function* say(p, ...L) { me.lookAt = p && D(p.x, p.z) < 9 ? V(p.x, p.y + 1.5 * p.s, p.z) : null; yield* story.say(...L); me.lookAt = null; }
  function* go(text, x, z, r) { goal(text, x, z); while (D(x, z) > r) yield 0; }
  function* back(p, text) { goal(text, p.x, p.z); Q.turnIn = p; Q.spoke = false; while (!Q.spoke) yield 0; Q.turnIn = null; }
  function* fight(text, list, x, z) { goal(text, x, z); const id = `q${random()}`; list.forEach(([k, a, b]) => beasts.spawn(k, x + a, z + b, { awake: true, id })); while (beasts.list.some(e => e.id === id)) yield 0; }
  function* use(label, x, z, r) { Q.use = { label, x, z, r }; Q.used = false; while (!Q.used) yield 0; Q.use = null; }
  const H = { put, goal, say, go, back, fight, use, get props() { return props; } };

  // ---------- the promises ----------
  const LIST = [];

  for (const q of LIST) Q.done[q.id] = false;
  const open = q => !Q.done[q.id] && Q.active !== q && (!q.after || Q.done[q.after]), ready = q => open(q) && (!q.need || q.need()), can = () => story.S.ch >= 1 && !W.scared;
  // markers above people with something to say
  const tex = canvasTexture(128, 128, g => { g.translate(64, 64); g.rotate(PI / 4); g.fillStyle = '#12293b'; g.fillRect(-42, -42, 84, 84); g.fillStyle = '#ffd25e'; g.fillRect(-35, -35, 70, 70); g.rotate(-PI / 4); g.fillStyle = '#12293b'; g.font = '800 62px Alegreya, Georgia, serif'; g.textAlign = 'center'; g.fillText('!', 0, 21); });
  const marks = [...new Set(LIST.map(q => q.who))].map(p => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(0.55); s.visible = false; scene.add(s); return { p, s }; });
  const clear = () => { gen = null; Q.active = Q.goal = Q.use = Q.turnIn = Q.timer = null; ui.side(''); for (const o of props) scene.remove(o); props.clear(); };
  function* tell(q) {
    Q.active = q; yield* say(q.who, ...q.offer); ui.toast(`New promise: ${q.name}`); snd.play('chime');
    const fail = yield* q.run(H); if (fail) { ui.toast(`${fail} Speak to ${q.who.name} to try again.`, 4.5); clear(); return; }
    Q.done[q.id] = true; q.apply(); me.max = me.base + me.bonus.hp; me.hp = me.max; clear(); ui.reward(q.name, q.gift); snd.play('chime'); fx.burst(me.pos.clone().setY(me.pos.y + 1), '#ffd25e', 90, 6, { grav: -1 }); story.save();
  }
  return { Q, LIST, open, ready,
    prompt() {
      if (story.S.busy || me.dead || beasts.list.some(e => e.awake && e.pos.distanceTo(me.pos) < 40)) return null;
      if (Q.use && D(Q.use.x, Q.use.z) < Q.use.r) return { label: Q.use.label, go: () => { Q.used = true; } };
      if (Q.turnIn && D(Q.turnIn.x, Q.turnIn.z) < 3.8) return { label: `Talk to ${Q.turnIn.name}`, go: () => { Q.spoke = true; } };
      if (can()) for (const q of LIST) if (D(q.who.x, q.who.z) < 3.4 && open(q)) return { label: `Talk to ${q.who.name}`, go: () => { if (q.need && !q.need()) ui.toast(`${q.who.name}: "${q.wants}"`, 5); else if (Q.active) ui.toast(`Finish "${Q.active.name}" first, or set it aside from the map screen.`, 4.5); else { gen = tell(q); wait = 0; } } };
      return null;
    },
    drop() { const n = Q.active?.name; if (story.S.busy) return; for (const e of beasts.list) if (`${e.id}`[0] === 'q') e.hurt(1e5, V(), me); clear(); if (n) ui.toast(`Set aside: ${n}`); },
    reset: clear, save: () => Object.keys(Q.done).filter(k => Q.done[k]),
    load(ids = []) { clear(); me.bonus = { hp: 0, pow: 0, light: 0, guard: 0, slam: 0, bolts: 0, glide: 0, heal: 0 }; for (const q of LIST) { Q.done[q.id] = ids.includes(q.id); if (Q.done[q.id]) q.apply(); } },
    markers: () => (can() && !Q.active ? LIST.filter(ready).map(q => q.who) : []),
    update(t, dt) {
      wait -= dt; let n = 0; while (gen && wait <= 0 && n++ < 3) { const g = gen, r = g.next(); if (gen !== g) break; if (r.done) { gen = null; break; } if (!r.value) { wait = 0; break; } wait += r.value; }
      const live = this.markers(); for (const { p, s } of marks) { s.visible = live.includes(p); if (!s.visible) continue; const cd = G.camera.position.distanceTo(s.position); s.scale.setScalar(clamp(cd * 0.042, 0.1, 0.62)); s.material.opacity = clamp((cd - 1.6) / 1.6, 0, 1); s.position.set(p.x, p.y + 2.18 * p.s + (p.child ? 0.15 : 0) + 0.06 * sin(t * 2.4), p.z); }
    } };
}
