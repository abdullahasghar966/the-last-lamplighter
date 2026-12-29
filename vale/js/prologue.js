// CH0_FLOOD: Loose Water. Eight years ago, on the last night of the festival in Lower Lowhem.
// What Iori says while tying the cord is drowned out by the bells on purpose. Do not write the words here: they belong to Chapter 8.
import * as THREE from 'three';
import { POI } from './terrain.js';
import { at, along, deckY, FAR, ROOF } from './lower.js';
const { hypot, sin, cos, atan2, min, max, PI, abs } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => atan2(sin(a), cos(a));
const P = (u, v, y) => { const [x, z] = at(u, v); return V(x, y, z); }; // a point beside the causeway line

export function buildPrologue(W, { S, say, goal, use, save }) {
  const { me, town, people, sky, land, hash, cord, G, ui } = W, { kid, nagi, guard1, guard2, chief } = people.named, low = town.lower, fest = town.fest, snd = G.sound, cast = [kid, nagi, guard1, guard2, chief];
  let on = false, cine = false, level = 0, rise = 0, top = 0, bell = 0, bellT = 0, clock = 0, crowd = [], thread = null, glow = 0, want = null, follow = false;

  // ---------- moving people about ----------
  const put = (p, u, v, yaw = 0) => { [p.x, p.z] = at(u, v); p.y = hash.ground(p.x, p.z); p.yaw = p.base = yaw; p.home = [p.x, p.z]; };
  const step = (p, x, z, sp, dt) => { const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); if (d < 0.25) return 0; p.yaw += wrap(atan2(dx, dz) - p.yaw) * min(1, dt * 9); const k = min(d, sp * dt); p.x += dx / d * k; p.z += dz / d * k; return sp; };
  const turn = (p, x, z, dt) => { p.yaw += wrap(atan2(x - p.x, z - p.z) - p.yaw) * min(1, dt * 5); return 0; };
  const lead = p => { p.x = me.pos.x; p.y = me.pos.y; p.z = me.pos.z; p.yaw = me.yaw; return hypot(me.v.x, me.v.z); };
  const tag = (p, dt) => { if (want) { const sp = step(p, ...want, 4.6, dt); if (sp) return sp; want = null; } const d = hypot(me.pos.x - p.x, me.pos.z - p.z); if (follow && d > 1.7) return step(p, me.pos.x, me.pos.z, d > 3 ? 5.6 : 3.2, dt); return turn(p, me.pos.x, me.pos.z, dt); };
  const runners = list => list.forEach((p, i) => { put(p, 86 - i * 13, i % 2 ? 1 : -1.1); p.still = false; p.drive = (q, dt) => { const [u, v] = along(q.x, q.z); if (u < -30) return 0; return step(q, ...at(u - 3, v), 4.9, dt); }; });

  // ---------- setting the night up, and putting the world back ----------
  function begin() {
    on = true; S.past = true; ui.past(true); level = rise = bell = glow = clock = 0; thread = null; follow = false; want = null; G.beasts.clear(); G.sayo.mode = 'off';
    town.past = true; fest.show(true); fest.dim(1); land.slack(0); low.raise(0); low.sign(0); G.rain.set(1); snd.rain(1); sky.set('flood');
    kid.drive = lead; nagi.drive = tag; for (const p of [guard1, guard2, chief]) p.drive = (q, dt) => turn(q, ...at(20), dt);
    me.kid = true; me.c.root.visible = false; me.cam.want = 3.6; put(guard1, -9.5, 1.7); put(guard2, -9.5, -1.7); put(nagi, 131, 1.4); chief.air = true; [chief.x, chief.z] = at(-5, -4.6); chief.y = 18.6;
    crowd = people.list.filter(p => p.role === 'walk' && !p.name).slice(0, 15); crowd.forEach((p, i) => { p.was = { x: p.x, z: p.z, hub: p.hub }; const a = i * 2.4, R = 4 + (i % 4) * 2.1; put(p, 135 + sin(a) * R, cos(a) * R, a); p.hub = POI.hamlet; p.go = null; p.wait = 2 + i % 5; });
  }
  function end() {
    if (!on) return; on = cine = false; document.body.classList.remove('cine'); S.past = false; ui.past(false); ui.card(''); ui.fade(false, 0.6); me.shot = null; me.freeze = me.kid = false; me.c.root.visible = true; me.cam.want = 4.6; cord.hide(); G.rain.set(0); snd.rain(0);
    town.past = false; fest.show(false); land.slack(7.6); low.raise(1); low.sign(1); sky.set('dusk'); cast.forEach((p, i) => { p.x = 5000; p.z = i * 9; p.y = 0; p.sink = 0; p.still = false; p.drive = null; });
    for (const p of crowd) { p.still = false; p.drive = null; p.go = null; p.hub = p.was.hub; p.x = p.was.x; p.z = p.was.z; p.y = hash.ground(p.x, p.z); } crowd = [];
  }

  // runs every frame of the prologue
  const wrist = (p, h) => V(p.x + cos(p.yaw) * 0.2, p.y - (p.sink || 0) + h, p.z - sin(p.yaw) * 0.2);
  function update(dt) {
    if (!on) return; clock += dt; if (!!me.shot !== cine) document.body.classList.toggle('cine', cine = !!me.shot); if (rise && level < top) land.slack(level = min(top, level + rise * dt));
    for (const p of crowd) if (!p.still && level > p.y + 0.06) p.still = true;
    if (bell && (bellT -= dt) < 0) { bellT = 2.1; snd.play('bell', bell); }
    glow = max(0, glow - dt * 0.5);
    if (thread) { const L = thread[thread.length - 1]; if (hypot(me.pos.x - L.x, me.pos.z - L.z) > 0.7) thread.push(V(me.pos.x, me.pos.y + 0.05, me.pos.z)); cord.draw([wrist(nagi, 0.52), ...thread, wrist(kid, 0.62)], clock, glow); }
  }

  // ---------- directing ----------
  const shot = (p, l, dur, o = {}) => { me.shot = { p, l, dur, ...o }; return dur; };
  const where = p => { const a = wrap(atan2(p.x - me.pos.x, p.z - me.pos.z) - me.cam.yaw); return abs(a) < 0.8 ? 'ahead of you' : abs(a) > 2.3 ? 'behind you' : a > 0 ? 'to your left' : 'to your right'; };
  // hide and seek: she cannot stop giggling, so you can always find her
  function* seek(text, u, v, floor = -9) {
    ui.fade(true, 0.5); yield 0.7; put(nagi, u, v, PI); follow = false; yield 1.5; ui.fade(false, 0.7); goal(text, nagi.x, nagi.z); S.goal.free = true; let t = 0, g = 1.2;
    while (hypot(me.pos.x - nagi.x, me.pos.z - nagi.z) > 2 || me.pos.y < floor) { yield 0.1; t += 0.1; if ((g -= 0.1) < 0) { g = 4; const d = hypot(me.pos.x - nagi.x, me.pos.z - nagi.z); snd.play('giggle', max(0.25, 1.3 - d / 30)); ui.note(`Giggling, ${where(nagi)}`); } if (t > 35) S.goal.free = false; }
    goal(''); me.lookAt = V(nagi.x, nagi.y + 0.95, nagi.z);
  }

  function* play() {
    ui.fade(true, 0); yield 0.1; begin(); me.place(...at(133.4, 0.6), atan2(...at(131, 1.4).map((q, i) => q - at(133.4, 0.6)[i]))); yield 0.8;
    ui.card('Eight years ago'); yield 2.8; ui.card(''); yield 0.9; ui.fade(false, 2.2);
    yield shot(P(146, 9, 7.4), P(135, 0, 3), 5.5, { p2: P(141, 6, 4.4), l2: P(132, 1, 2.6), fov: 48 }); me.shot = null; ui.title('Lower Lowhem', 'The last night of the festival'); me.lookAt = V(nagi.x, nagi.y + 0.95, nagi.z);
    yield* say(['Nagi', 'One more game. Then home.'], ['Iori', 'You said that before the last game.'], ['Nagi', 'That was a different one more.'], ['Nagi', 'I hide, you look. No peeking!']); me.lookAt = null;
    ui.hint('Move with W A S D. Hold Shift to run. Look around with the mouse, and listen for the giggling.');
    yield* seek('Find Nagi', 124, -9.5);
    yield* say(['Nagi', 'How do you always find me?'], ['Iori', 'You giggle.'], ['Nagi', 'That was a cough.'], ['Nagi', 'Again! I know a really good one now.']); me.lookAt = null;
    yield* seek('Find Nagi again', 103.4, 3.5, ROOF - 0.6);
    yield* say(['Iori', 'You\'re not allowed on the roof.'], ['Nagi', 'It isn\'t a roof. It\'s stairs that stopped.'], ['Nagi', 'You can see all the lanterns from up here. They look like fish.'], ['Iori', 'It\'s raining. Come on. Home.'], ['Nagi', 'Carry me?'], ['Iori', 'You\'re six.'], ['Nagi', 'Six is small.']); me.lookAt = null;

    // the bells, and the water
    bell = 0.45; bellT = 0; level = 0.7; top = 3.1; rise = 0.07; me.freeze = true; follow = true; yield 1.6; me.lookAt = V(nagi.x, nagi.y + 0.95, nagi.z);
    yield* say(['Nagi', 'Is that for the festival?'], ['Iori', 'No.']); me.lookAt = null; me.freeze = true; level = 1.25;
    yield shot(P(99.5, 3.6, 9), P(128, 0, 2), 5, { p2: P(103, 3, 8.2), fov: 50 }); level = 1.74; rise = 0.075; yield shot(P(128.5, 5.5, 3.5), P(135, 0, 2.6), 6, { p2: P(130, 3.5, 3.9), fov: 44 }); rise = 0.12; me.shot = null; me.lookAt = V(nagi.x, nagi.y + 0.95, nagi.z);
    yield* say(['Nagi', 'Iori. That man stopped.'], ['Iori', 'Which man?'], ['Nagi', 'All of them.'], ['Iori', 'We\'re going. Now. Hold my hand.']); me.lookAt = null; me.freeze = true; follow = false; want = null;

    // the sign comes down
    put(nagi, 103.1, -0.7, atan2(...at(103.1, 4).map((q, i) => q - at(103.1, -0.7)[i]))); me.place(...at(101, 0.6), nagi.yaw); me.freeze = true; shot(P(99.4, 3.4, 7.3), P(103.2, -1.4, 6), 3.2, { fov: 46 }); yield 0.9; snd.play('charge');
    for (let k = 0; k < 1; k += 0.07) { low.sign(k * k); yield 0.03; } low.sign(1); nagi.sink = 0.3; snd.play('boom'); snd.play('thud'); G.shake(0.4); G.fx.dust(P(103.1, -1.4, ROOF), 16, 1.8); yield 1.5; me.shot = null; me.place(...at(103.1, 1.1), atan2(...at(103.1, -0.7).map((q, i) => q - at(103.1, 1.1)[i]))); me.lookAt = V(nagi.x, nagi.y + 0.7, nagi.z);
    yield* say(['Nagi', 'My foot! Iori, my foot!']); me.lookAt = null; const by = at(103.1, 0.4);
    for (const [n, text] of ['It moved. A little.', 'It slipped back.', 'It is too heavy.'].entries()) { yield* use('Lift the sign', 'Lift the sign', ...by, 2.8); me.freeze = true; snd.play('charge'); for (let k = 0; k < 1; k += 0.1) { low.sign(1 - sin(k * PI) * [0.05, 0.035, 0.012][n]); yield 0.06; } low.sign(1); snd.play('thud'); G.shake(0.08); ui.note(text); yield 0.5; me.freeze = false; }
    me.lookAt = V(nagi.x, nagi.y + 0.7, nagi.z); yield* say(['Iori', 'It won\'t move. Why won\'t it move?'], ['Nagi', 'You need somebody bigger.'], ['Iori', 'I\'m not leaving you here.'], ['Nagi', 'You\'re the fastest person I know. Go and get somebody big.']); me.lookAt = null;

    // the promise. The bells are louder than the words.
    yield* use('Tie the cord', 'Tie the cord round her wrist', ...by, 2.8); goal(''); me.place(...at(103.1, 0.35), nagi.yaw + PI); me.freeze = true; bell = 1; bellT = 0; kid.sink = 0.34; shot(P(100.9, 1.5, 6.2), P(103.1, -0.15, 5.55), 9, { p2: P(101.3, 1.2, 6), fov: 36 }); yield 1.2;
    thread = [V(...[me.pos.x, me.pos.y + 0.3, me.pos.z])]; glow = 2.2; snd.play('chime'); G.fx.burst(wrist(nagi, 0.55), '#ff3a40', 26, 1.4, { grav: -0.6, life: 1.2 }); yield 1.4;
    yield* say(['Iori', '[inaudible]'], ['Nagi', '[inaudible]']); kid.sink = 0; me.shot = null; bell = 0.7;

    // the run
    runners(crowd.filter(p => !p.used).slice(0, 3)); rise = 0; ui.hint('Hold Shift and run. Do not let the water touch you.'); let gap = 15, told = false;
    goal('Run for help across the bridge', ...at(-9)); me.cam.yaw = atan2(...at(60).map((q, i) => q - at(103)[i]));
    while (true) {
      const [u] = along(me.pos.x, me.pos.z), sp = hypot(me.v.x, me.v.z); gap = sp > 3.6 ? min(12, gap + dtOf() * 1.5) : gap - dtOf() * 2.4; level = min(8.5, max(level, u > FAR ? deckY(min(98, u) + gap) - 0.12 - max(0, u + gap - 98) * 0.06 : level + dtOf() * 0.2)); land.slack(level); fest.dim(max(0, min(1, (5.4 - level) / 1.2)));
      if (me.pos.y < level + 0.04 && u > FAR) { ui.fade(true, 0.35); me.freeze = true; yield 0.6; gap = 15; level = 3.3; thread.length = 1; me.place(...at(97), me.cam.yaw); land.slack(level); ui.fade(false, 0.5); me.freeze = false; ui.note('Keep running'); }
      if (!told && u < 14) { told = true; ui.toast('A voice above: "Raise it. Now."', 3); snd.play('clang'); }
      if (u < -3.4) break; yield 0;
    }
    goal(''); me.freeze = true; for (const p of crowd) if (p.drive) p.hub = POI.town; shot(P(-13, 1.5, 11.6), P(8, 0, 11), 6, { p2: P(-10.5, 0.8, 11.4), l2: P(6, 0, 15), fov: 56 }); snd.play('charge');
    for (let k = 0, n = 0; k < 1; k += 0.011) { low.raise(k * k * (3 - 2 * k)); if (n++ % 11 === 0) { snd.play('clang'); G.shake(0.05); } yield 0.04; } low.raise(1); snd.play('boom'); G.shake(0.3);
    top = 8.5; rise = 0.5; yield shot(P(48, 9, 15), P(80, 0, 6), 5.5, { p2: P(56, 7, 13), l2: P(96, 0, 5), fov: 46 }); me.shot = null;

    // shut out
    me.place(...at(-4.2), atan2(...at(10).map((q, i) => q - at(-4.2)[i]))); me.freeze = false; const gate = at(-3.4), pound = function* () { yield* use('Pound on the bridge', 'Pound on the bridge', ...gate, 3); for (let i = 0; i < 3; i++) { snd.play('thud'); G.shake(0.07); yield 0.22; } };
    yield* pound(); yield* say(['Iori', 'Put it down! My sister\'s over there!']); yield* pound(); yield* say(['A voice above', 'I\'m sorry.'], ['Iori', 'You have to put it down! I told her! I TOLD her!']); yield* pound();
    ui.fade(true, 0.06); goal(''); me.freeze = true; bell = 0; snd.rain(0.35); snd.play('boom'); yield 2.4;
    ui.card('People ask what the worst part of the job is.'); yield 4; ui.card(''); yield 1; ui.card('They expect me to say the monsters.'); yield 3.8; ui.card(''); yield 1.4; snd.rain(0); ui.card('UNKEPT', true); snd.play('bell', 0.5); yield 4.2; ui.card(''); yield 1.2;
    end(); ui.fade(true, 0); me.place(POI.overlook[0], POI.overlook[1], atan2(POI.town[0] - POI.overlook[0], POI.town[1] - POI.overlook[1])); S.ch = 1; save(); yield 0.6; ui.fade(false, 1.6);
  }
  let last = 0; const dtOf = () => last;
  return { play, end, update(dt) { last = dt; update(dt); } };
}
