// Vows: promises Iori makes to themself for the length of one fight. Each gives strength and takes something away.
// Keep one and it turns gold. Break one and the strength goes, and the broken promise gets up and attacks you.
import * as THREE from 'three';
const { sin, cos, atan2, abs, max, min, PI, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => atan2(sin(a), cos(a));
export const MOST = 3, QUICK = 90;
export const VOWS = [
  { id: 'vow_noheal', say: 'I won\'t tend my wounds.', cost: 'No healing', gift: '+40% damage' },
  { id: 'vow_nofirst', say: 'I won\'t strike first.', cost: 'Attack only after an enemy attacks', gift: 'Counters deal double' },
  { id: 'vow_stand', say: 'I won\'t step back.', cost: 'No dodging', gift: 'Take half damage' },
  { id: 'vow_onehand', say: 'One blade is enough.', cost: 'No slams', gift: '+30% speed' },
  { id: 'vow_shield', say: 'Nobody here gets hurt.', cost: 'No ally may be knocked down', gift: 'Allies recover health slowly' },
  { id: 'vow_quick', say: 'This ends quickly.', cost: `Win within ${QUICK} seconds`, gift: 'Double upgrade thread' },
  { id: 'vow_dark', say: 'Matsu, stay back.', cost: 'No lantern', gift: 'The cord costs nothing' },
  { id: 'vow_spare', say: 'I won\'t cut you.', cost: 'Do not choose Cut', gift: 'Great Unkept show a weak point' }
];
const THREAD = { hound: 0.02, wisp: 0.03, warden: 0.1, cinder: 0.4 }; // upgrade thread left by ordinary Unkept, in spools

export function buildVows({ scene, me, matsu, sayo, cast, beasts, G, ui, flags, power }) {
  const on = new Map(), { fx } = G; let fight = false, clock = 0, quiet = 0, answered = 999, struck = false, earned = 0, dead = 0, turn = 0;
  // a gold knot on the back of a great Unkept, seen only by someone who has sworn to spare it
  const weak = new THREE.Mesh(new THREE.TorusKnotGeometry(0.34, 0.075, 70, 7, 2, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(1.5) })); weak.visible = false; weak.userData.fx = true; scene.add(weak);
  const great = () => (cast.on && !['fallen', 'off'].includes(cast.state) ? cast : beasts.list.find(e => !e.dead && e.awake && (e.K.boss || e.kind === 'cinder'))) || null, foes = () => G.foes().filter(e => e === cast || e === sayo || e.awake), name = id => VOWS.find(v => v.id === id);
  const behind = (e, dx, dz) => abs(wrap(atan2(dx, dz) - e.yaw)) < 1.15; // the blow travels the way the enemy is facing
  const list = () => ui.vows([...on].map(([id, v]) => ({ id, say: name(id).say, left: id === 'vow_quick' && fight ? max(0, QUICK - clock) : null, state: v.state })));
  const drop = (id, state) => { const v = on.get(id); if (!v || v.state) return false; v.state = state; list(); G.after(1.6, () => { if (on.get(id) === v) on.delete(id); list(); }); return true; };
  const live = id => on.has(id) && !on.get(id).state;

  const O = {
    has: live, any: () => [...on.values()].some(v => !v.state), get ready() { return !!flags().vows; }, get fighting() { return fight; },
    // why a Vow cannot be sworn right now, or null
    barred(id) { return live(id) ? 'Sworn' : id === 'vow_shield' ? 'You have no ally to protect' : id === 'vow_dark' && !matsu.with ? 'Matsu is not here' : id === 'vow_spare' && !great() ? 'Only when facing a great Unkept' : id === 'vow_nofirst' && fight && struck ? 'Too late. You have already attacked' : null; },
    swear(ids) { let n = [...on.values()].filter(v => !v.state).length, any = false; for (const id of ids) { if (n >= MOST || O.barred(id)) continue; on.set(id, { state: '' }); n++; any = true; if (id === 'vow_quick') clock = 0; } if (any) { const p = me.c.chest(V()); fx.burst(p, '#ff3a40', 44, 2.6, { grav: -0.6, life: 1.1 }); fx.ring(me.pos.clone().setY(me.pos.y + 0.1), '#ff4a4a', 2.2); fx.sound.play('charge'); fx.sound.play('chime'); } list(); return any; },
    broke(id) {
      if (!drop(id, 'broken')) return; G.note('Vow broken'); fx.sound.play('zap'); fx.sound.play('clang'); G.shake(0.12); fx.burst(me.c.chest(V()), '#c8202a', 50, 5, { grav: 2 });
      const a = me.yaw + PI + 0.7, at = { x: me.pos.x + sin(a) * 2.6, y: me.pos.y, z: me.pos.z + cos(a) * 2.6 }; G.hash.push(at, 0.6); const now = turn; G.after(0.7, () => { if (!me.dead && now === turn) beasts.spawn('hound', at.x, at.z, { awake: true, id: 'vow', y: me.pos.y + 1 }); });
    },
    clear() { turn++; on.clear(); fight = struck = false; clock = quiet = earned = 0; answered = 999; weak.visible = false; list(); },
    // ---------- what the rest of the game asks ----------
    get hit() { return live('vow_noheal') ? 1.4 : 1; }, get fast() { return live('vow_onehand') ? 1.3 : 1; }, get soft() { return live('vow_stand') ? 0.5 : 1; }, get free() { return live('vow_dark'); },
    // damage for a blow about to land on e
    blow(e, dx, dz) { let k = O.hit; if (live('vow_nofirst')) { if (!struck && answered > 900) { O.broke('vow_nofirst'); } else if (answered < 1.5) { k *= 2; G.note('Counter'); } } struck = true; if (live('vow_spare') && e === great() && behind(e, dx, dz)) { k *= 1.6; fx.burst(weak.position.clone(), '#ffd27a', 22, 4); } return k; },
    attacked() { answered = 0; }, dodge() { O.broke('vow_stand'); }, slam() { O.broke('vow_onehand'); }, lantern() { O.broke('vow_dark'); }, heal() { O.broke('vow_noheal'); }, cut() { O.broke('vow_spare'); },
    // thread from great Unkept, doubled if it was quick
    thread: n => (live('vow_quick') && clock <= QUICK ? n * 2 : n),
    kill(e) { if (e.id !== 'vow') earned += THREAD[e.kind] || 0; },
    update(dt) {
      const near = foes(); if (me.dead) { if (!dead) { dead = 1; O.clear(); } return; } dead = 0; answered += dt;
      if (near.length) { if (!fight) { fight = true; clock = 0; struck = false; answered = 999; earned = earned || 0; } quiet = 0; clock += dt; for (const e of near) if (e.state === 'act' || (e === sayo && e.atk?.done)) if (answered > 900) answered = 8; if (live('vow_quick') && clock > QUICK) O.broke('vow_quick'); }
      else if (fight && (quiet += dt) > 1.6) { // the fight is over: every Vow still standing was kept
        const kept = [...on.keys()].filter(live), gain = O.thread(earned); fight = false; for (const id of kept) drop(id, 'kept'); struck = false; answered = 999; if (gain && flags().vows) { flags().thread = (flags().thread || 0) + gain; power(); } earned = 0;
        if (kept.length) { me.light = 100; G.note(kept.length > 1 ? 'Vows kept' : 'Vow kept'); fx.sound.play('chime'); fx.burst(me.c.chest(V()), '#ffd27a', 80, 3, { grav: -1, life: 1.4 }); }
      }
      if (fight && live('vow_quick')) list(); const g = live('vow_spare') && great(); weak.visible = !!g; if (g) { weak.position.set(g.pos.x - sin(g.yaw) * g.r * 0.95, g.pos.y + min(3.2, g.h * 0.5), g.pos.z - cos(g.yaw) * g.r * 0.95); weak.rotation.y += dt * 1.5; }
    }
  };
  return O;
}
