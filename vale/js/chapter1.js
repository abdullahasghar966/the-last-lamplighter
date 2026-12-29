// CH1_LOWHEM: Funeral Work. A funeral, a night hunt through the net lofts, a small red stranger, and a father who cannot stop looking at the sea.
import * as THREE from 'three';
import { Y1, Y2, Y3, Y4, BOAT, JETTY, GAP } from './harbour.js';
const { hypot, sin, cos, atan2, min, max, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => atan2(sin(a), cos(a));
export const KNOTS = 3;

export function buildChapter1(W, { S, say, goal, reach, use, talkTo, fight, choose, save, rest, power }) {
  const { me, matsu, cast, threads, knots, town, people, sky, hash, beasts, G, ui, scene } = W, N = people.named, port = town.harbour, home = town.home, snd = G.sound, boat = port.boat.G; let crowd = [], away = [], clock = 0, row = null, props = [];
  const shot = (p, l, dur, o = {}) => { me.shot = { p, l, dur, ...o }; return dur; }, look = (p, h = 1.45) => { me.lookAt = p && V(p.x, p.y + h, p.z); }, face = (x, z) => atan2(x - me.pos.x, z - me.pos.z), mine = () => S.knots.length;
  const put = o => { scene.add(o); props.push(o); return o; }, chest = (p, h = 1.15) => () => V(p.x, p.y + h * p.s, p.z);

  // ---------- people ----------
  const stand = (p, x, z, y, tx, tz) => { if (!p.was1) { p.was1 = { x: p.x, z: p.z, y: p.y, hub: p.hub, home: p.home, fixed: p.fixed, name: p.name, yaw: p.yaw }; away.push(p); } p.x = x; p.z = z; p.y = y; p.go = null; p.tx = tx; p.tz = tz; p.yaw = atan2(tx - x, tz - z); p.drive = (q, dt) => { const d = hypot(me.pos.x - q.x, me.pos.z - q.z), near = q.heed && d < 5; q.yaw += wrap(atan2((near ? me.pos.x : q.tx) - q.x, (near ? me.pos.z : q.tz) - q.z) - q.yaw) * min(1, dt * 3); return 0; }; return p; };
  const send = p => { if (!p.was1) return; Object.assign(p, p.was1); p.drive = null; p.heed = p.air = false; p.sink = 0; delete p.was1; }, everyoneHome = () => { for (const p of away) send(p); away = []; crowd = []; };
  const walkers = people.list.filter(p => p.role === 'walk' && !p.name), someone = (i, ...a) => stand(walkers[i], ...a);
  function tidy() { everyoneHome(); for (const o of props) { o.removeFromParent(); } props = []; threads.clear(); knots.clear(); beasts.clear(); cast.leave(); port.tangle('in', false); port.tangle('out', false); me.shot = null; if (me.seat) { me.seat = null; me.c.stop(); } me.freeze = false; me.lookAt = null; row = null; boat.position.set(BOAT[0], 7.52, BOAT[1]); boat.rotation.y = 0; boat.visible = true; W.scared = false; ui.boss(null); ui.side(''); }
  const cutAnim = function* (id, big) { me.freeze = true; me.c.play(big ? 'slam' : 'sweep', { rate: 1.2 }); snd.play('whoosh'); yield big ? 0.62 : 0.36; if (id) threads.cut(id); yield 0.5; me.freeze = false; };
  const fadeTo = function* (fn, hold = 0.6) { ui.fade(true, 0.7); yield 0.9; fn(); yield hold; ui.fade(false, 0.9); yield 0.3; };

  // memory knots, in the order you are likely to meet them
  const KEEP = [
    { id: 'rod', look: 'rod', x: 142.4, y: Y2, z: 31.6, title: 'the small fishing rod', text: 'A child\'s rod. Never used. The price is still tied to it.' },
    { id: 'chart', look: 'chart', x: 142.2, y: Y1, z: 53.2, hidden: true, title: 'the tide chart', text: 'One day is circled twice. Beside it, in careful letters: "T. is eleven."' },
    { id: 'note', look: 'note', x: 132.6, y: Y1, z: 82.6, hidden: true, title: 'the folded note', text: '"Past the breakwater, just us two."' }];
  const layKnots = () => { for (const k of KEEP) if (!S.knots.includes(k.id)) knots.add(k); }, tally = () => ui.side(mine() ? `Memory knots: ${mine()} of ${KNOTS}` : '');
  knots.onFind = k => { if (!S.knots.includes(k.id)) S.knots.push(k.id); ui.reward(k.title.replace('the ', 'The '), k.text, `Memory knot ${mine()} of ${KNOTS}`); tally(); save(); };

  // ---------- 1. the funeral ----------
  function* funeral() {
    sky.set('dusk'); matsu.leave(); me.place(130.4, 58, 0, Y1 + 1);
    const M1 = someone(0, 130.6, 77.4, Y1, ...BOAT), M2 = someone(1, 131.4, 82.8, Y1, ...BOAT); crowd = [[129.6, 79.4], [129.2, 81.6], [131.2, 84.4], [129.4, 75.6]].map(([x, z], i) => someone(i + 2, x, z, Y1, ...BOAT)); const T = stand(N.tarou, 133.6, 80.4, Y1, ...BOAT);
    { const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 1.9, 6, 1, 10), new THREE.MeshLambertMaterial({ color: 0xe6e3da })), p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.11 + 0.07 * sin(p.getZ(i) * 4) + 0.05 * cos(p.getX(i) * 7)); cloth.geometry.computeVertexNormals(); cloth.position.y = 0.42; boat.add(cloth); props.push(cloth); const f = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 0), new THREE.MeshLambertMaterial({ color: 0xf6f1e2 }), 46), m = new THREE.Matrix4(); for (let i = 0; i < 46; i++) f.setMatrixAt(i, m.makeTranslation(sin(i * 2.4) * (0.2 + 0.4 * ((i * 7) % 10) / 10), 0.56 + 0.03 * (i % 3), -1.1 + 2.2 * ((i * 13) % 46) / 46)); boat.add(f); props.push(f); }
    { const g = new THREE.Group(), w = new THREE.MeshLambertMaterial({ color: 0x8d7e66 }), b = (a, c, d, x, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, c, d), w); o.position.set(x, y, 0); o.castShadow = true; g.add(o); }; for (const s of [-1, 1]) b(0.06, 2.6, 0.06, s * 0.24, 1.3); for (let i = 0; i < 7; i++) b(0.48, 0.05, 0.05, 0, 0.25 + i * 0.36); g.position.set(134.05, Y1, 76.1); g.rotation.set(0.16, 0.5, 0); put(g); }
    const from = V(BOAT[0] - 0.2, 8.35, BOAT[1]); threads.add('debt', from, chest(M1)); threads.add('ladder', from, V(134, Y1 + 1.4, 76.2), { sag: 0.25 }); threads.add('big', from, chest(T, 1), { strands: 4, sag: 0.3 });
    yield 0.5; ui.fade(false, 1.4); yield shot(V(121, 13.5, 66), V(136, 9.4, 79), 5.5, { p2: V(124.5, 11.5, 70), fov: 42 }); me.shot = null; ui.title('Chapter 1', 'Funeral Work');
    yield* reach('Go to the funeral by the boats', 130.4, 74, 2.6); look(M1);
    yield* say(['Neighbour', 'You\'re the cutter.'], ['Iori', 'Iori Hasami. I\'m sorry about Kihei. This won\'t take long, and nobody will feel anything.'], ['Neighbour', 'What do you do with them? The promises?'], ['Iori', 'Nothing. They just stop.']); look();
    ui.hint('The dead leave promises behind. They look like red thread. Go to a thread and press F to cut it.');
    yield* use('Cut the thread', 'Cut the small threads', 133.2, 77.9, 2.1); yield* cutAnim('debt'); look(M1); yield* say(['Neighbour', 'Funny. There was something I was going to ask him for.'], ['Neighbour', 'It\'s gone.']); look();
    yield* use('Cut the thread', 'Cut the other small thread', 134, 77.4, 2.1); yield* cutAnim('ladder'); look(M2); yield* say(['Old man', 'Is that my ladder? I was wondering where I\'d left it.']); look();
    yield* use('Cut the thread', 'Cut the last thread', 134.2, 79.7, 2.2); me.freeze = true; me.c.play('slam', { rate: 1.1 }); snd.play('whoosh'); yield 0.7; snd.play('clang'); snd.play('thud'); threads.pluck('big'); G.shake(0.14); G.fx.burst(V(135.6, 9.1, 79.6), '#fff0d0', 40, 5); ui.note('It won\'t cut'); yield 1.5; me.freeze = false;
    T.heed = true; look(T, 1); yield* say(['Tarou', 'Did Dad leave anything? For me?'], ['Iori', 'No.'], ['Iori', 'I\'m sorry.'], ['Tarou', 'That\'s all right. He was always just about to.']); look();
    yield* reach('Go home to Tome', ...home.at, 3.2); look(N.tome); yield* say(['Tome', 'You\'re late.'], ['Iori', 'I\'m early.'], ['Tome', 'Then you\'re late for being early. How was it?'], ['Iori', 'Two small ones. A debt and a ladder.'], ['Tome', 'And?'], ['Iori', 'That was all.'], ['Tome', 'Mm. Eat something.']); look();
    ui.fade(true, 0.8); yield 1.1;
  }

  // ---------- 2. the night ----------
  function harbourAtNight(open) { sky.set('night'); cast.rise({ x: 199, z: 43 }); port.tangle('in', !open); if (!open) threads.add('anchor', V(136.1, Y4 + 1.5, 72.6), V(137.4, Y1 + 3.2, JETTY + 2), { strands: 3, sag: 3.2 }); layKnots(); tally(); }
  function* night() {
    ui.fade(true, 0); ui.card('That night'); harbourAtNight(false); me.place(...home.at, home.yaw + PI); matsu.leave(); yield 2.4; ui.card(''); snd.play('boom'); snd.play('bell', 0.25); G.shake(0.3); yield 1; ui.fade(false, 0.8); look(N.tome);
    yield* say(['Tome', 'That came from the harbour.'], ['Iori', 'It\'s Kihei\'s. I left one.'], ['Tome', 'You left one.'], ['Iori', 'It was too thick to cut.'], ['Tome', 'Then it\'ll be thick enough to hurt somebody. Go.']); look();
    yield* reach('Go down to the harbour', 129, 44, 5); me.freeze = true; yield shot(V(147, 11.6, 48.5), V(198, 13.5, 43), 5.5, { p2: V(160, 11, 47), fov: 36 }); me.shot = null; me.freeze = false;
    yield* say(['Iori', 'It isn\'t looking for anybody. It\'s looking at the sea.'], ['Iori', 'It has tied the jetty shut. That line runs up to the top of the lofts.']);
  }

  // ---------- 3. the hunt through the lofts ----------
  function* climb(text, x, z, r, y) { goal(text, x, z); while (hypot(me.pos.x - x, me.pos.z - z) > r || me.pos.y < y - 0.6) yield 0; }
  const A = [134.8, 144.2, 29.8, 38.2], B = [134.8, 144.2, 47.8, 56.2], C = [134.8, 144.2, 65.8, 74.2], pack = (L, y, box) => L.map(([k, x, z]) => [k, x, z, { y: y + 1, box }]);
  function* room(text, list) { const id = 'loft' + clock; for (const [k, x, z, o] of list) beasts.spawn(k, x, z, { awake: true, id, ...o }); goal(text, list[0][1], list[0][2]); while (beasts.list.some(e => e.id === id)) yield 0; yield 0.4; }
  function* hunt() {
    const START = [[129, 44, Y1], [129, 44, Y1], [130, 40, Y1], [137.2, 45, Y2], [133, 50, Y3], [141.2, 60, Y3]]; if (!cast.on) { const [x, z, y] = START[S.sub]; harbourAtNight(false); me.place(x, z, S.sub < 2 ? 1.57 : 0, y + 1); ui.fade(false, 0.8); } matsu.leave(); W.scared = true; snd.play('charge');
    const floors = [firstSlips, moreSlips, loftOne, loftTwo, nextFloor, tallest]; while (S.sub < floors.length) { yield* floors[S.sub](); if (me.dead) return; S.sub++; save(); } S.sub = 0; W.scared = false;
  }
  function* firstSlips() {
    ui.hint('Attack with left click or J. Right click or K slams. Small lies make Slips. They come in packs.');
    yield* room('Cut the Slips', pack([['hound', 130, 36], ['hound', 132, 50], ['hound', 128, 52]], Y1));
  }
  function* moreSlips() {
    ui.hint('Q dodges. Hold C to block, or tap it just before a blow lands to throw it back. E throws the cord at several at once.');
    yield* room('More are coming off the boats', pack([['hound', 133, 30], ['hound', 127, 34], ['hound', 131, 56], ['hound', 133, 60]], Y1));
  }
  function* loftOne() {
    yield* climb('Climb the first net loft', 137, 34, 2.6, Y2); yield* room('Clear the loft', pack([['hound', 142, 31], ['hound', 143, 36], ['hound', 139, 32]], Y2, A));
    if (!S.knots.includes('rod')) ui.hint('Something small is tied with red thread. Look at it with F. Memory knots tell you what was promised.');
  }
  function* loftTwo() {
    yield* climb('Cross to the second loft', 138, 50, 2.8, Y2); ui.hint('Dead Letters are promises to write. They keep their distance and throw. Use the cord, or close in fast.'); yield* room('Cut the Dead Letter', pack([['wisp', 142, 54], ['hound', 141, 49]], Y2, B));
  }
  function* nextFloor() {
    yield* climb('Go up to the next floor', 137, 50, 2.8, Y3); yield* room('Clear the floor', pack([['wisp', 143, 49], ['wisp', 138, 55], ['hound', 141, 52]], Y3, B));
  }
  function* tallest() {
    yield* climb('Cross to the tallest loft', 140, 68, 2.8, Y3); ui.hint('A Stand-By is a promise to protect somebody. It is slow, and its slam cannot be blocked. Jump or dodge the ring.'); yield* room('Defeat the Stand-By', pack([['warden', 140, 71]], Y3, C));
  }

  // ---------- 4. the highest loft ----------
  function* loft() {
    if (!cast.on) { harbourAtNight(false); me.place(138, 68, 0, Y3 + 1); ui.fade(false, 0.8); } matsu.leave(); matsu.perch(142.6, Y4, 72.4, -2.2); const by = V(142.6, Y4, 72.4);
    yield* climb('Climb to the top', 136.4, 68, 2.6, Y4); me.freeze = true; snd.play('charge'); yield shot(V(136.6, Y4 + 2, 67.4), V(142.6, Y4 + 0.5, 72.4), 4, { p2: V(138.4, Y4 + 1.4, 69), fov: 38 }); me.shot = null; me.freeze = false;
    yield* reach('Go closer', 141.4, 70.8, 1.6); me.freeze = true; yield shot(V(140.7, Y4 + 1.15, 73.8), V(142.5, Y4 + 0.62, 72.3), 3.4, { fov: 34 }); me.shot = null; me.lookAt = V(by.x, by.y + 0.7, by.z);
    yield* say(['Iori', '...You\'re meant to attack me.'], ['Matsu', 'Oh. Sorry. Do you want me to?'], ['Iori', 'No.'], ['Matsu', 'Good. I don\'t think I\'d be any good at it.']);
    yield* use('Raise the shears', 'Do your job', 141.4, 70.8, 3); me.freeze = true; me.yaw = face(by.x, by.z); me.c.play('overhead', { rate: 0.32 }); yield 1; me.lookAt = V(by.x, by.y + 0.7, by.z); yield 0.9; me.c.stop(); me.freeze = false; ui.note('You can\'t do it'); yield 1.4;
    yield* say(['Matsu', 'Are those for me?'], ['Iori', '...No. They\'re for the nets.'], ['Matsu', 'They\'re very big.'], ['Iori', 'Go home.'], ['Matsu', 'All right.']); me.lookAt = null; matsu.join(); yield 0.6;
    yield* use('Cut the line', 'Cut the line holding the nets', 136.4, 72.4, 2.4); yield* cutAnim('anchor', true); port.tangle('in', false); snd.play('boom'); G.shake(0.2); yield 0.8; look(matsu.pos, 0.7);
    yield* say(['Iori', 'You\'re still here.'], ['Matsu', 'I\'m going the same way.'], ['Iori', 'You don\'t know which way I\'m going.'], ['Matsu', 'No. But I\'m going the same way.'], ['Matsu', 'There are more threads down there. Little ones, tied to things.'], ['Iori', 'I can\'t see any.'], ['Matsu', 'I\'ve got a lantern.']); me.lookAt = null;
  }

  // ---------- 5. the wharf ----------
  function* wharf() {
    const again = !cast.on; if (again) { harbourAtNight(true); me.place(S.met ? 168 : 138, S.met ? 43 : 68, S.met ? 1.57 : 0, S.met ? Y1 + 1 : Y3 + 1); ui.fade(false, 0.8); } matsu.join(); if (!S.met) ui.hint('Press R for Matsu\'s lantern. It lights hidden threads and stops Unkept for a moment. To get down fast, jump, hold Space, and Matsu will carry you.');
    goal('Go out along the jetty', 172, JETTY); while (hypot(me.pos.x - 172, me.pos.z - JETTY) > 3 || me.pos.y > Y1 + 1) yield 0;
    if (!S.met) { S.met = 1; save(); look(matsu.pos, 0.7); yield* say(...(mine() < KNOTS ? [['Matsu', 'There were more things tied up back there.'], ['Iori', 'Does it matter?'], ['Matsu', 'I don\'t know. I\'d want somebody to look.']] : [['Matsu', 'That\'s everything he left.'], ['Iori', 'A rod, a date and a note.'], ['Matsu', 'It\'s quite a lot, if you add it up.']])); me.lookAt = null; }
    yield* use('Step onto the wharf', mine() < KNOTS ? 'Face it, or go back and look for more memory knots' : 'Face The Long Cast', 175.6, JETTY, 2.2); ui.side('');
    me.place(183, JETTY, 1.57); port.tangle('out', true); snd.play('clang'); cast.rise({ x: 198, z: 43 }); me.freeze = true; yield shot(V(183.4, 10, 47.5), V(198, 13, 43), 4.4, { p2: V(188, 9.6, 48.4), l2: V(198, 14.6, 43), fov: 50 }); cast.face(1.2); snd.play('bell', 0.6); yield 1; me.shot = null; me.freeze = false; me.hp = me.max;
    ui.boss(cast); goal(''); let down = false; cast.onFall = () => { down = true; }; cast.begin(); ui.hint('Watch what it does with its hands. When it turns to the sea, it forgets about you.'); while (!down) { yield 0; if (me.dead) return; } ui.boss(null); for (const e of beasts.list) e.hurt(1e5, V(), me); yield 2.2;
    look(cast.pos, 3); const all = mine() >= KNOTS; yield 0.6;
    shot(V(cast.pos.x - 8.5, 11.4, cast.pos.z + 6), V(cast.pos.x, 10.8, cast.pos.z), 2, { p2: V(cast.pos.x - 8, 10.9, cast.pos.z + 5.4), fov: 48 });
    const pick = yield* choose('The Long Cast', all ? 'He promised to take Tarou fishing, past the breakwater. Just the two of them.' : 'It was a promise. You don\'t know what it said.', [{ label: 'Cut', text: 'End it here. You take the strength of its thread.' }, { label: 'Keep', text: all ? 'Do what he said he would.' : `You would need to know what he promised. Memory knots: ${mine()} of ${KNOTS}.`, off: !all }]); me.shot = null;
    const spun = me.oath.thread(pick === 0 ? 3 : 1); if (pick === 0) { me.oath.cut(); yield* cutAnim(null, true); snd.play('clang'); snd.play('boom'); G.shake(0.3); G.fx.burst(V(cast.pos.x, 11, cast.pos.z), '#ff4a4a', 160, 9, { grav: 1, life: 1.4 }); G.fx.flash(V(cast.pos.x, 11, cast.pos.z), '#ffffff', 8, 0.4); for (let k = 1; k > 0; k -= 0.05) { cast.R.scale.setScalar(max(0.01, k)); yield 0.03; } cast.leave(); S.flags.keep_ch1 = false; S.flags.thread = (S.flags.thread || 0) + spun; me.lookAt = null; ui.reward('Three spools of thread', 'Your attacks are stronger', 'Promise cut'); }
    else { S.flags.keep_ch1 = true; S.flags.thread = (S.flags.thread || 0) + spun; yield* say(['Iori', 'Past the breakwater. Just the two of you.'], ['Iori', 'I\'ll wake him before it gets light.']); me.lookAt = null; cast.stand(); cast.face(1.57); yield 2; }
    power(); port.tangle('out', false); yield 2.4; ui.fade(true, 0.9); yield 1.2;
  }

  // ---------- 6. home ----------
  function* tomeAtHome() {
    tidy(); sky.set('night'); if (S.flags.keep_ch1) cast.rise({ x: 199, z: 43 }); me.place(home.at[0] + sin(home.yaw) * 2.6, home.at[1] + cos(home.yaw) * 2.6, home.yaw + PI); matsu.join(); yield 0.8; ui.fade(false, 1); matsu.show(true); yield* reach('Go home to Tome', ...home.at, 2.4); look(N.tome);
    yield* say(['Iori', 'It\'s done.'], ['Matsu', 'Hello.']); me.freeze = true; const T = N.tome; yield shot(V(T.x + sin(home.yaw + 0.5) * 1.7, T.y + 1.45, T.z + cos(home.yaw + 0.5) * 1.7), V(T.x, T.y + 1.32, T.z), 4.2, { fov: 30 }); me.shot = null; look(T);
    yield* say(['Tome', 'Does it want soup?'], ['Matsu', 'Yes, please.'], ['Iori', 'Tome. It\'s an Unkept.'], ['Tome', 'I can see what it is.'], ['Tome', 'Sit down, the pair of you. You\'re letting the cold in.']); look();
    yield* use('Light the lamp', 'Light the lamp in the window', ...home.at, 2.6); rest('home'); yield 1.8; look(matsu.pos, 0.7); yield* say(['Matsu', 'Who\'s that for?'], ['Iori', 'Nobody. It\'s just for the light.']); look(); yield 0.6; ui.fade(true, 1.2); yield 1.6; matsu.show(false);
  }

  // ---------- 7. the morning ----------
  function* morning() { tidy(); if (S.flags.keep_ch1) yield* dawn(); else yield* sold(); tidy(); }
  function* sold() {
    sky.set('day'); matsu.join(); me.place(128, 62, 0, Y1 + 1); const T = stand(N.tarou, 132.8, 77.6, Y1, 130, 72), B = someone(0, 134, 79.4, Y1, ...BOAT); T.heed = true; yield 0.8; ui.fade(false, 1); ui.title('The next morning', 'Lowhem harbour'); yield* reach('Go down to the boats', 131.6, 75.6, 2.6); look(T, 1);
    yield* say(['Tarou', 'Good morning! I\'m selling the boat.'], ['Iori', 'Your dad\'s boat?'], ['Tarou', 'He\'s giving me a bag of plums for it.'], ['Iori', 'It\'s worth more than plums.'], ['Tarou', 'Is it? I can\'t think why I kept it.']); look(T, 1); yield 0.8; yield* say(['Tarou', 'Have a nice day.']); look(); yield* reach('Walk away', 128, 56, 4);
    yield* say(['Matsu', 'He seemed fine.'], ['Iori', 'He is fine.'], ['Matsu', 'Oh.']); ui.fade(true, 1); yield 1.4;
  }
  function* dawn() {
    sky.set('dawn'); matsu.leave(); const T = N.tarou, seat = { p: V(), yaw: 0 }, path = new THREE.CatmullRomCurve3([[BOAT[0], BOAT[1]], [150, 76], [178, 71], [212, 62], [GAP[0], GAP[1]], [262, 41], [276, 41]].map(([x, z]) => V(x, 0, z))), len = path.getLength(); let d = 0, sp = 0, sway = 0; stand(T, 0, 0, 0, 0, 0); T.air = true; T.sink = 0.34;
    cast.rise({ x: 156, z: 66 }); cast.wade = true;
    row = dt => { sp += ((me.input.y > 0.2 && row.go ? 4.6 : 0) - sp) * min(1, dt * 1.2); d = min(len - 0.5, d + sp * dt); sway += dt; const u = d / len, p = path.getPointAt(u), t = path.getTangentAt(u), yaw = atan2(t.x, t.z), y = 7.52 + 0.025 * sin(sway * 1.1); boat.position.set(p.x, y, p.z); boat.rotation.set(0.012 * sin(sway * 0.9), yaw, 0.02 * sin(sway * 1.3)); port.boat.oars.forEach((o, i) => { const s = i ? 1 : -1, w = row.t += dt * sp * 0.24; o.rotation.set(0, s * 0.5 * sin(w) * min(1, sp / 2), -s * (0.24 + 0.2 * cos(w) * min(1, sp / 2))); });
      const at = (f, s) => [p.x + sin(yaw) * f + cos(yaw) * s, p.z + cos(yaw) * f - sin(yaw) * s]; { const [x, z] = at(-0.1, 0); seat.p.set(x, y + 0.02, z); seat.yaw = yaw; me.seat = seat; } { const [x, z] = at(1.2, 0); T.x = x; T.z = z; T.y = y + 0.08; T.tx = x + sin(yaw + (row.turn || 0)) * 9; T.tz = z + cos(yaw + (row.turn || 0)) * 9; } { const [x, z] = at(-1.35, 0.05); matsu.perch(x, y + 0.36, z, yaw, true); } { const [x, z] = at(5, -7.5), k = min(1, dt * 0.8); cast.pos.x += (x - cast.pos.x) * k; cast.pos.z += (z - cast.pos.z) * k; cast.pos.y = 5.2; cast.face(yaw); } }; row.t = 0; row(0.016); cast.pos.set(boat.position.x + 9, 5.2, boat.position.z - 8); me.cam.yaw = me.yaw = 1.2; me.cam.pitch = 0.2; me.cam.want = 6.4;
    yield 0.8; ui.fade(false, 1.6); ui.title('Before sunrise', 'Past the breakwater'); yield* say(['Tarou', 'Why are we going out so early?'], ['Iori', 'It was the time he wrote down.'], ['Tarou', 'Who?']); row.go = true; ui.hint('Hold W to row.'); goal('Row out past the breakwater', GAP[0], GAP[1]);
    while (d < 46) yield 0; row.turn = -1; yield* say(['Tarou', 'There\'s something in the water. Walking.'], ['Iori', 'It won\'t hurt you.'], ['Tarou', 'It\'s got his hat.']); while (d < len - 1) { yield 0; if (d > 98) row.turn = 0; } row.go = false; goal(''); yield 1.2;
    yield* say(['Iori', 'Here. This is yours.'], ['Tarou', 'It\'s still got the price on.']); const float = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 9), new THREE.MeshLambertMaterial({ color: 0xf2ead2 })); float.position.set(boat.position.x + 2.6, 7.62, boat.position.z + 1.6); put(float); threads.add('line', () => V(T.x, T.y + 0.9, T.z), () => float.position, { sag: 0.2, glow: 0.2 });
    let got = false; while (!got) { goal('Wait for a bite'); S.goal.free = true; const w = 2 + Math.random() * 2.4; for (let t = 0; t < w; t += 0.05) { float.position.y = 7.62 + 0.02 * sin(t * 5); yield 0.05; } snd.play('step'); ui.note('Now!'); S.use = { x: me.pos.x, z: me.pos.z, r: 9, label: 'Pull!' }; S.used = false; for (let t = 0; t < 1.7 && !S.used; t += 0.03) { float.position.y = 7.5 - 0.08 * sin(t * 22); yield 0.03; } S.use = null; got = S.used; if (!got) { ui.note('It got away'); yield 1; } }
    goal(''); snd.play('chime'); threads.remove('line'); float.visible = false; const fish = new THREE.Group(), fm = new THREE.MeshPhysicalMaterial({ color: 0xc8d4dc, metalness: 0.7, roughness: 0.25 }), body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8).scale(0.45, 0.8, 1.9), fm), tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 4).scale(0.3, 1, 1).rotateX(-PI / 2).translate(0, 0, -0.12), fm); fish.add(body, tail); put(fish); const flop = t => { fish.position.set(T.x + 0.16, T.y + 0.72, T.z); fish.rotation.set(0, 1 + 0.5 * sin(t * 19), 0.3 * sin(t * 23)); };
    for (let t = 0; t < 1.6; t += 0.03) { flop(t); yield 0.03; } yield* say(['Tarou', 'I got one!'], ['Tarou', 'It\'s tiny.'], ['Iori', 'It is quite small.'], ['Tarou', 'It\'s the best one.']); fish.visible = false;
    me.freeze = true; const c = cast.pos; yield shot(V(boat.position.x - 6, 10.4, boat.position.z + 7), V(c.x, 11, c.z), 3, { p2: V(boat.position.x - 5, 10, boat.position.z + 6), fov: 46 }); snd.play('bell', 0.35); for (let k = 0; k < 1; k += 0.02) { cast.gild(k); if (Math.random() < 0.5) G.fx.burst(V(c.x + (Math.random() - 0.5) * 3, 8 + Math.random() * 5, c.z + (Math.random() - 0.5) * 2), '#ffd27a', 5, 1, { grav: -1.2, life: 1.8, size: 0.09 }); yield 0.06; } snd.play('chime');
    G.fx.burst(V(c.x, 10.5, c.z), '#ffd98c', 200, 5, { grav: -1.4, life: 2.4, size: 0.1 }); G.fx.flash(V(c.x, 10.5, c.z), '#ffe9b8', 10, 1.2); for (let k = 1; k > 0; k -= 0.04) { cast.R.scale.set(k, 1 + (1 - k) * 0.3, k); yield 0.04; } cast.wade = null; cast.leave(); yield 1.6; me.shot = null; me.freeze = false;
    yield* say(['Tarou', 'He came.'], ['Iori', 'He was always just about to.'], ['Tarou', 'Can we stay a bit longer?'], ['Iori', 'Yes.']); yield 1.4; ui.fade(true, 1.8); yield 2.2; me.seat = null; me.c.stop(); me.cam.want = 4.6;
  }

  const scenes = [funeral, night, hunt, loft, wharf, tomeAtHome, morning];
  function* play() {
    ui.fade(true, 0); yield 0.1; tidy(); for (let i = min(S.step, scenes.length - 1); i < scenes.length; i++) { S.step = i; save(); yield* scenes[i](); if (me.dead) return; }
    S.step = 0; S.ch = 2; boat.visible = S.flags.keep_ch1 !== false; me.place(...home.at, home.yaw); ui.reward(...(S.flags.keep_ch1 ? ['Past the breakwater', 'Tarou lends you his boat. Use it at the harbour to travel.'] : ['Funeral Work', 'The harbour is quiet']), 'Chapter 1 complete'); save(); ui.fade(false, 1.4);
  }
  return { play, tidy, update(dt) { clock += dt; if (row) row(dt); } };
}
