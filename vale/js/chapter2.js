// CH2_INSPECT: Inspection. The Registry comes to the door, Sayo tests Iori on the great rope bridge, and Tome packs for two.
import * as THREE from 'three';
import { span, alongSpan, LEN, WIDE } from './ropebridge.js';
import { SLACK } from './terrain.js';
const { hypot, sin, cos, atan2, min, max, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => atan2(sin(a), cos(a));
export const TEST = 120; // seconds Iori has to stay standing

export function buildChapter2(W, { S, say, ask, goal, reach, use, fight, choose, save, ferry }) {
  const { me, matsu, sayo, people, town, sky, hash, beasts, G, ui, scene } = W, N = people.named, home = town.home, room = town.inside, deck = town.span, snd = G.sound; let away = [], props = [], clock = 0;
  const shot = (p, l, dur, o = {}) => { me.shot = { p, l, dur, ...o }; return dur; }, look = (p, h = 1.45) => { me.lookAt = p && V(p.x, p.y + h, p.z); }, atSayo = () => look(sayo.pos, 1.55), D = (u, v = 0, h = 0) => { const [x, z] = span(u, v); return V(x, deck.deckY(u) + h, z); };
  const put = o => { scene.add(o); props.push(o); return o; }, fadeOut = function* (s = 0.8) { ui.fade(true, s); yield s + 0.3; };

  // ---------- people ----------
  const stand = (p, x, z, y, tx, tz) => { if (!p.was2) { p.was2 = { x: p.x, z: p.z, y: p.y, hub: p.hub, home: p.home, fixed: p.fixed, yaw: p.yaw, name: p.name, cA: p.cA, cB: p.cB }; away.push(p); } Object.assign(p, { x, z, y: hash.ground(x, z, y + 1), go: null, tx, tz, yaw: atan2(tx - x, tz - z), drive: (q, dt) => { q.yaw += wrap(atan2(q.tx - q.x, q.tz - q.z) - q.yaw) * min(1, dt * 3); return 0; } }); return p; };
  const everyoneHome = () => { for (const p of away) { Object.assign(p, p.was2); p.drive = null; delete p.was2; } away = []; }, blue = [0.022, 0.036, 0.125], white = [0.68, 0.7, 0.74], walkers = people.list.filter(p => p.role === 'walk' && !p.name);
  const cutter = (i, x, z, y, tx, tz) => { const p = stand(walkers[walkers.length - 1 - i], x, z, y, tx, tz); p.cA = i % 3 ? blue : white; p.cB = i % 3 ? white : blue; p.name = 'Cutter'; return p; };
  const place = (u, v = 0, yaw = deck.yaw) => { const p = D(u, v); me.place(p.x, p.z, yaw, p.y + 1); }, sayoAt = (x, z, y, mode = 'act') => { sayo.pos.set(x, y, z); sayo.v.set(0, 0, 0); sayo.push.set(0, 0, 0); sayo.atk = null; sayo.stag = 0; sayo.c.stop(); sayo.to = null; sayo.mode = mode; sayo.settle(); }, sayoOn = (u, v, mode) => { const p = D(u, v); sayoAt(p.x, p.z, p.y, mode); sayo.look = [me.pos.x, me.pos.z]; };
  function tidy() { everyoneHome(); for (const o of props) o.removeFromParent(); props = [];  me.shot = null; me.lookAt = null; me.freeze = false; beasts.clear(); if (me.roof) W.indoors(false); room.parcels(false); room.open(0); room.lamp(true); sayo.mode = 'off'; sayo.oath.clear(); sayo.floor = sayo.ease = 0; sayo.might = 1; sayo.drawn = true; sayo.to = sayo.look = null; ui.foeVows([]); ui.boss(null); ui.side(''); W.quests.Q.timer = null; S.idle = false; goal(''); }
  const enter = (x, z, yaw) => { W.indoors(true); const p = room.at(x, z); me.place(p[0], p[1], yaw, room.Y + 1); }, inRoom = (p, x, z, tx, tz) => stand(p, ...room.at(x, z), room.Y, ...room.at(tx, tz));

  // ---------- before anything happens: an evening of your own ----------
  function* breather() {
    tidy(); sky.set('dusk'); matsu.join(); ferry.show(!!S.flags.keep_ch1); S.idle = true; S.sail = false; for (const id of S.lit) town.beacons[id].light(); yield 6;
    ui.hint(S.flags.keep_ch1 ? 'Go home when you are ready for the next chapter. Until then, Lowhem is yours. Tarou\'s boat is at the harbour.' : 'Go home when you are ready for the next chapter. Until then, Lowhem is yours.');
    goal('Go home when you are ready', ...home.at); S.use = { x: home.at[0], z: home.at[1], r: 1.7, label: 'Go in and sleep' }; S.used = false; while (!S.used) { if (S.sail) { S.use = null; if (yield* ferry.travel(choose)) save(); S.sail = false; goal('Go home when you are ready', ...home.at); S.use = { x: home.at[0], z: home.at[1], r: 1.7, label: 'Go in and sleep' }; } yield 0; } S.use = null; S.idle = false; goal(''); yield* fadeOut(1);
  }

  // ---------- 1. the inspection ----------
  let doubt = 0; const tell = () => ui.side(doubt ? `Sayo's doubt: ${doubt} of 3` : '');
  // a noise from the cupboard, and a moment in which to cover it
  function* noise(what, label, after) {
    me.freeze = true; room.knock(1); snd.play('thud'); ui.toast(what, 2.6); yield 0.35; S.use = { x: me.pos.x, z: me.pos.z, r: 9, label }; S.used = false; let t = 0; while (t < 3.4 && !S.used) { t += 0.05; if (t > 1.6 && t < 1.66) room.knock(0.6); yield 0.05; } S.use = null; const ok = S.used;
    if (ok) { snd.play(after[0]); G.shake(0.05); yield 0.5; } else { doubt++; tell(); sayo.look = room.at(...room.cupboard); yield 1.1; sayo.look = [me.pos.x, me.pos.z]; } me.freeze = false; atSayo(); yield* say(...(ok ? after[1] : after[2]));
  }
  function* question(line, opts) { atSayo(); const i = yield* ask('Sayo', line, opts.map(o => o.t)), o = opts[i]; if (o.bad) { doubt++; tell(); } atSayo(); yield* say(['Iori', o.t], ...o.then); }
  function* inspect() {
    const parts = [knock, search, lampAndOrder]; while (S.sub < parts.length) { yield* parts[S.sub](); S.sub++; save(); } S.sub = 0;
  }
  const setRoom = () => { tidy(); sky.set('day'); matsu.leave(); inRoom(N.tome, -2.1, 0.55, 1, 0.8); };
  function* knock() {
    setRoom(); enter(0.95, 1.1, -PI / 2); matsu.join(); matsu.show(true); yield 0.7; ui.fade(false, 1.2); ui.title('Chapter 2', 'Inspection'); yield 2.2; look(N.tome);
    yield* say(['Tome', 'Somebody\'s polished their boots.'], ['Iori', 'Where?'], ['Tome', 'Coming up the lane. Four of them. In step.']); for (let i = 0; i < 3; i++) { snd.play('thud'); G.shake(0.03); yield 0.32; }
    yield* say(['A voice outside', 'Registry. Open the door, please.']); look(matsu.pos, 0.7); yield* say(['Matsu', 'Is that for me?'], ['Iori', 'Cupboard.'], ['Matsu', 'Is it a nice cupboard?']); look();
    yield* use('Hide Matsu', 'Hide Matsu in the cupboard', ...room.at(...room.cupboard), 1.1); goal(''); me.freeze = true; for (let k = 0; k < 1; k += 0.1) { room.open(k); yield 0.03; } matsu.leave(); G.fx.burst(room.p(0.55, 0.6, -2.7), '#e0303a', 22, 1.4, { grav: -0.4 }); look({ x: room.at(0.55, 0)[0], y: room.Y, z: room.at(0, -2.75)[1] }, 0.7); yield 0.5; me.freeze = false;
    yield* say(['Matsu', 'It smells of onions.'], ['Iori', 'Don\'t make a sound.'], ['Matsu', 'What if one comes out by itself?'], ['Iori', 'Keep it in.']); look(); for (let k = 1; k > 0; k -= 0.12) { room.open(k); yield 0.03; } room.open(0);
    yield* use('Open the door', 'Open the door', ...room.at(...room.door), 1.2); yield* fadeOut(0.5);
  }
  const visitor = (x, z) => { const p = room.at(x, z); sayoAt(p[0], p[1], room.Y); sayo.pace = 1.3; sayo.look = [me.pos.x, me.pos.z]; }, stroll = function* (x, z) { sayo.look = null; sayo.to = room.at(x, z); for (let t = 0; t < 6 && sayo.to; t += 0.05) { atSayo(); yield 0.05; } sayo.look = [me.pos.x, me.pos.z]; yield 0.4; };
  function* caught() { me.freeze = true; sayo.to = room.at(0.75, -1.75); for (let t = 0; t < 2.6; t += 0.05) { atSayo(); yield 0.05; } yield* say(['Sayo', 'I am sorry. I am going to have to open this.']); ui.fade(true, 0.4); yield 0.8; ui.card('She opened the cupboard. That is not how it went.'); yield 3.2; ui.card(''); yield 0.8; yield* search(); }
  function* search() {
    setRoom(); enter(0.95, -0.2, 0.3); visitor(1.9, 2.3); doubt = 0; tell(); me.freeze = true; atSayo(); yield 0.6; ui.fade(false, 0.8); yield 0.8;
    yield* say(['Sayo', 'Good morning. Sayo Kurogane, of the Registry. I will be as quick as I can.'], ['Tome', 'You\'ll be as quick as you like. Mind the rug.'], ['Sayo', 'I have taken off my outdoor shoes.'], ['Tome', 'Oh. Well. Come in, then.']);
    me.freeze = true; yield* stroll(1.75, 0.75); ui.hint('Answer Sayo\'s questions. When Matsu makes a noise, cover it before she looks. If she doubts you three times, she will open the cupboard.');
    yield* question(S.flags.keep_ch1 ? 'The harbour Unkept is gone, and nobody saw it cut. What became of it?' : 'The harbour Unkept was cut. Cleanly. Was that you?', S.flags.keep_ch1 ? [{ t: 'It went out to sea.', then: [['Sayo', 'They do not usually leave.'], ['Iori', 'This one had somewhere to be.']] }, { t: 'It finished what it came for.', bad: 1, then: [['Sayo', 'That is not something they do.'], ['Sayo', 'I will write it down anyway.']] }, { t: 'I was asleep.', bad: 1, then: [['Sayo', 'Eleven people saw you on the wharf.'], ['Iori', 'I sleep lightly.']] }] : [{ t: 'Yes.', then: [['Sayo', 'It was good work.'], ['Iori', 'It was work.']] }, { t: 'It was mostly me.', bad: 1, then: [['Sayo', 'Mostly.'], ['Iori', 'I had shears.']] }, { t: 'Is there a prize?', then: [['Sayo', 'No.'], ['Iori', 'Then yes, it was me.']] }]); if (doubt >= 3) return yield* caught();
    yield* noise('A thump from the cupboard', 'Stamp your foot', ['thud', [['Iori', 'Sorry. My leg\'s gone to sleep.'], ['Sayo', 'Take your time.']], [['Sayo', 'What was that?'], ['Tome', 'The house. It\'s old. It complains.']]]); if (doubt >= 3) return yield* caught();
    me.freeze = true; yield* stroll(1.3, 1.65); yield* question('A neighbour heard a child\'s voice on these steps last night. No child is registered at this address.', [{ t: 'That was Tome.', bad: 1, then: [['Tome', 'I\'m seventy-one.'], ['Sayo', 'It is a very young voice for seventy-one.']] }, { t: 'Tarou comes by. Kihei\'s boy.', then: [['Sayo', 'I see. How is he?'], ['Iori', 'He likes boats.']] }, { t: 'I talk to myself.', then: [['Sayo', 'In a high voice.'], ['Iori', 'It helps to have somebody to disagree with.']] }]); if (doubt >= 3) return yield* caught();
    yield* noise('Something small rolls across the cupboard floor', 'Drop a bowl', ['clang', [['Tome', 'That was my good bowl.'], ['Iori', 'You hate that bowl.'], ['Tome', 'I was getting used to it.']], [['Sayo', 'Something is loose in there.'], ['Tome', 'Onions. They get restless.']]]); if (doubt >= 3) return yield* caught();
    me.freeze = true; yield* stroll(0.95, 1.35); yield* question('Two people live here. There are three bowls on the table.', [{ t: 'One is for the cat.', bad: 1, then: [['Sayo', 'You do not have a cat.'], ['Iori', 'We\'re hoping.']] }, { t: 'Tome eats like a horse.', then: [['Tome', 'I do.'], ['Sayo', 'That is good to hear, at your age.'], ['Tome', 'I beg your pardon?']] }, { t: 'We were expecting you.', then: [['Sayo', 'I do not eat on duty.'], ['Sayo', 'But thank you. People do not usually lay a place.']] }]); if (doubt >= 3) return yield* caught();
    yield* noise('"I dropped an onion," whispers the cupboard', 'Cough', ['step', [['Sayo', 'You should see somebody about that cough.'], ['Iori', 'It comes and goes.']], [['Sayo', 'Did somebody speak?'], ['Tome', 'I did. I said you\'re letting the heat out.']]]); if (doubt >= 3) return yield* caught();
    // nothing covers this one
    me.freeze = true; sayo.look = room.at(...room.cupboard); yield* stroll(1.0, -1.1); sayo.look = room.at(...room.cupboard); look({ x: room.at(0.55, 0)[0], y: room.Y, z: room.at(0, -2.75)[1] }, 1); yield 1; ui.side(''); ui.toast('"...ninety-seven, ninety-eight, ninety-nine."', 4.4); for (const i of [4, 5, 6]) { snd.play('count', i); yield 1; } yield 1.9; atSayo(); yield 1.3; me.freeze = false;
    look(N.tome); yield* say(['Tome', 'Sit down, girl. You look as if you\'ve not eaten since Tuesday.']); atSayo(); yield* say(['Sayo', 'Wednesday.'], ['Sayo', 'Your bottom step is loose. Somebody could fall. I will have it seen to.'], ['Tome', 'It\'s been loose nine years.'], ['Sayo', 'Then it is overdue.']);
  }
  function* lampAndOrder() {
    if (!room.G.visible) { setRoom(); enter(0.2, 0.75, 0); visitor(0.9, 0.6); ui.fade(false, 0.8); } ui.side(''); me.freeze = true; yield* stroll(-0.95, 1.95); sayo.look = room.at(-1.4, 3); yield 1.3; sayo.look = [me.pos.x, me.pos.z]; atSayo();
    yield* say(['Sayo', 'Oil is expensive in Lowhem. Who are you expecting?'], ['Iori', 'No one.'], ['Sayo', 'Then it\'s a waste of oil.']); yield 0.5; me.freeze = true; yield* stroll(1.2, 1.5);
    yield* say(['Sayo', 'There is one more thing. Unkept are multiplying, on every island.'], ['Sayo', 'By order of the Registrar, every licensed cutter is drafted. You will travel the chain and clear it.'], ['Iori', 'I\'ve got a funeral on Thursday.'], ['Sayo', 'Then I hope it is a short one. The great rope bridge, at noon. Bring your shears.']);
    me.freeze = true; yield* stroll(1.9, 2.4); yield* say(['Sayo', 'Thank you for the bowl.']); me.freeze = true; ui.fade(true, 0.5); yield 0.7; snd.play('thud'); sayo.mode = 'off'; matsu.join(); matsu.show(true); yield 0.6; ui.fade(false, 0.7); look(matsu.pos, 0.7); yield 0.8;
    yield* say(['Matsu', 'Was I good?'], ['Iori', 'You counted.'], ['Matsu', 'I was frightened.'], ['Iori', 'Why ninety-nine?'], ['Matsu', 'That\'s where it stops.']); look(N.tome); yield* say(['Tome', 'She\'s got lovely manners, that girl.'], ['Iori', 'She was going to cut Matsu in half.'], ['Tome', 'I didn\'t say she was finished.']); look();
    yield* use('Go outside', 'Leave for the rope bridge', ...room.at(...room.door), 1.3); yield* fadeOut(0.6);
  }

  // ---------- 2. the road ----------
  function* road() {
    if (S.sub === 0 || !matsu.with || me.roof) { tidy(); sky.set('day'); const at = [[home.at[0] + sin(home.yaw) * 2, home.at[1] + cos(home.yaw) * 2], [78, 60], [100, 30]][min(2, S.sub)]; matsu.leave(); me.place(at[0], at[1], atan2(114 - at[0], 8 - at[1])); matsu.join(); yield 0.6; ui.fade(false, 0.9); }
    if (S.sub === 0) { goal('Go to the great rope bridge', 78, 60); while (hypot(me.pos.x - 78, me.pos.z - 60) > 9) yield 0; matsu.count(); yield 1; yield* fight('Cut the Slips on the road', [['hound', 5, 4], ['hound', -4, 7], ['hound', 6, -3], ['hound', -5, -5]], 78, 60); S.sub = 1; save(); yield 0.8; look(matsu.pos, 0.7); if (!matsu.hidden) yield* say(['Matsu', 'There are more than yesterday.'], ['Iori', 'There are more every day.'], ['Matsu', 'Are people breaking more promises?'], ['Iori', 'Or making worse ones.']); look(); }
    if (S.sub === 1) { goal('Go to the great rope bridge', 101, 28); while (hypot(me.pos.x - 101, me.pos.z - 28) > 9) yield 0; yield* fight('Clear the way to the bridge', [['wisp', 6, -5], ['wisp', -7, -3], ['hound', 3, 6], ['hound', -4, 5], ['hound', 0, -7]], 101, 28); S.sub = 2; save(); }
    muster(true); yield* reach('Report to the rope bridge', ...span(-6), 4); S.sub = 0;
  }
  // the drafted cutters, on the bank by the bridge
  const muster = watching => { const T = watching ? span(20) : span(-1.5); [[-9.5, -3.4], [-10.2, 2.6], [-8.8, 4.6], [-12, -0.8], [-12.6, 3.4], [-12.4, -4], [-7.6, -5.4], [-7.4, 6]].forEach(([u, v], i) => cutter(i, ...span(u, v), 40, ...T)); };

  // ---------- 3. the test ----------
  let tries = 0; // she goes a little easier on you each time you fall
  function* test() {
    const again = S.met === 2; if (again || !away.length) { tidy(); sky.set('day'); matsu.leave(); muster(true); place(again ? 36 : -3); matsu.join(); } sayoOn(44, 0); sayo.look = span(20); yield 0.4; ui.fade(false, 0.8);
    if (!again) {
      goal('Meet Sayo on the bridge', ...span(44)); while (sayo.pos.distanceTo(me.pos) > 4.2) { yield 0; sayo.look = [me.pos.x, me.pos.z]; } goal(''); atSayo(); yield* say(['Sayo', 'You are early.'], ['Iori', 'I walked fast. There were things on the road.'], ['Sayo', 'There were. I left them for you.'], ['Iori', 'Kind of you.'], ['Sayo', 'Everybody I send across this bridge, I test first. I do not like losing people to things I could have measured.'], ['Iori', 'What\'s the test?'], ['Sayo', 'Stay standing for two minutes. You will not win. Please do not take it personally.']); S.met = 2; save();
    }
    look(); me.freeze = true; atSayo(); yield* say(['Sayo', 'I won\'t strike first.'], ['Sayo', 'This ends quickly.']); look(); snd.play('charge'); G.fx.burst(sayo.c.chest(V()), '#ff3a40', 50, 2.6, { grav: -0.6, life: 1.2 }); G.fx.ring(sayo.pos.clone().setY(sayo.pos.y + 0.1), '#ff4a4a', 2.4); yield 1;
    const Q = W.quests.Q, SAY = (id, t) => ui.toast(`Sayo: "${t}"`, 3.6), show = () => ui.foeVows([...sayo.oath].map(k => ({ vow_nofirst: 'I won\'t strike first.', vow_quick: 'This ends quickly.', vow_onehand: 'One blade is enough.', vow_stand: 'I won\'t step back.' })[k])); sayo.oath.clear(); for (const k of ['vow_nofirst', 'vow_quick']) sayo.oath.add(k); show();
    sayo.hp = sayo.max = 600; sayo.floor = 200; sayo.ease = 1.15; sayo.might = 0.35 * 0.8 ** min(4, tries); sayo.drawn = false; sayo.cd = 1.2; sayo.mode = 'rival'; me.hp = me.max; me.light = 100; ui.boss(sayo); goal('Strike when you are ready'); ui.hint('Sayo has sworn two Vows, and they make her stronger. Hit her and she will strike back twice as hard, so be ready to dodge, or block just in time.');
    let t = 0, told = 0; const tick = () => { const [u, v] = alongSpan(me.pos.x, me.pos.z), k = min(76, max(16, u)); if (k !== u) { const p = D(k, max(-WIDE + 0.5, min(WIDE - 0.5, v))); me.pos.x = p.x; me.pos.z = p.z; } };
    while (!sayo.drawn) { tick(); yield 0; if (me.dead) { tries++; return; } } goal(`Stay standing for two minutes`); let last = clock;
    while (t < TEST) {
      yield 0; if (me.dead) { tries++; return; } t += clock - last; last = clock; tick(); Q.timer = TEST - t;
      if (told === 0 && t > 22) { told = 1; SAY('', 'A Vow takes something from me. Look at what it gives back.'); }
      if (told === 1 && t > 45) { told = 2; sayo.oath.add('vow_onehand'); show(); snd.play('charge'); G.fx.burst(sayo.c.chest(V()), '#ff3a40', 40, 2.4, { grav: -0.6 }); SAY('', 'One blade is enough.'); G.note('She is faster'); }
      if (told === 2 && t > 90) { // ninety seconds are up, and she has not finished it
        told = 3; sayo.oath.delete('vow_quick'); show(); G.note('Her Vow broke'); snd.play('zap'); snd.play('clang'); const p = sayo.pos.clone().lerp(me.pos, -0.6), e = beasts.spawn('hound', p.x, p.z, { awake: true, id: 'hers', y: p.y + 1 }); SAY('', 'I said it would end quickly. It did not. So now there is that.'); G.after(2.6, () => { if (!e.dead && e.root.visible) { G.fx.flash(e.pos.clone().setY(e.pos.y + 0.7), '#dfe8ff', 2.6, 0.25); snd.play('clang'); e.hurt(1e5, V(), sayo); } });
      }
    }
    tries = 0; Q.timer = null; goal(''); ui.boss(null); ui.foeVows([]); beasts.clear(); sayo.oath.clear(); sayo.mode = 'act'; sayo.atk = null; sayo.c.stop(); sayo.to = null; sayo.look = [me.pos.x, me.pos.z]; me.hp = me.max; W.vows.clear(); snd.play('chime'); ui.note('Two minutes'); yield 1.6; const [mu] = alongSpan(me.pos.x, me.pos.z); sayo.to = span(mu + 2.6, 0); for (let k = 0; k < 4 && sayo.to; k += 0.05) yield 0.05; atSayo();
    yield* say(['Sayo', 'Two minutes. You are still standing.'], ['Iori', 'Am I?'], ['Sayo', 'It counts.'], ['Iori', 'You said something, before you moved. And you got stronger.'], ['Sayo', 'A Vow. A promise you make to yourself, for the length of one fight. You give something up, and you are given something back.'], ['Iori', 'And the one you broke?'], ['Sayo', 'It got up and tried to bite you. They all do. Do not swear what you will not keep.'], ['Iori', 'I don\'t make promises.'], ['Sayo', 'Not to other people. I had noticed.'], ['Sayo', 'This one is only to you.']); look();
    S.flags.vows = true; ui.reward('Vows', 'Press V before or during a fight', 'You learned'); S.met = 0; save(); yield 3.4;
  }

  // ---------- 4. what climbed the bridge ----------
  const shoes = () => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x9fb4cf }), s = new THREE.MeshLambertMaterial({ color: 0xe7dcc0 }); for (const k of [-1, 1]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(0.8, 0.62, 1.55), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.165), s), c = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 6, 14).rotateX(PI / 2), s); a.position.set(k * 0.055, 0.035, 0); b.position.set(k * 0.055, 0.004, 0); c.position.set(k * 0.055, 0.062, -0.03); g.add(a, b, c); } g.traverse(o => { o.castShadow = true; }); return g; };
  function* climbers() {
    if (S.sub === 0) {
      if (!away.length) { tidy(); sky.set('day'); matsu.leave(); muster(true); place(38); matsu.join(); } sayoOn(alongSpan(me.pos.x, me.pos.z)[0] + 3, 0.6, 'act'); yield 0.3; ui.fade(false, 0.8); snd.play('bell', 0.7); G.shake(0.12); yield 1.2; atSayo(); yield* say(['Sayo', 'Something is on the ropes.'], ['Iori', 'How many?'], ['Sayo', 'Enough to practise on.']); look(); sayo.mode = 'ally';
      const u = max(30, min(LEN - 30, alongSpan(me.pos.x, me.pos.z)[0])), put2 = (k, a, v) => { const p = D(u + a, v); beasts.spawn(k, p.x, p.z, { awake: true, id: 'ropes', y: p.y + 1 }); G.fx.dust(p, 5, 1); }; goal('Clear the bridge', ...span(u + 9)); ui.hint('Press V to swear a Vow, up to three at once. It makes you stronger until the fight is over, as long as you keep it.');
      for (const [k, a, v] of [['hound', 9, -2], ['hound', 10, 2], ['hound', 13, 0], ['wisp', 15, 1.5]]) put2(k, a, v); while (beasts.list.some(e => e.id === 'ropes')) { yield 0; if (me.dead) return; } yield 0.6; for (const [k, a, v] of [['hound', 8, 2], ['hound', -8, -2], ['hound', -9, 1.6], ['wisp', 14, -1.5], ['hound', 12, 0]]) put2(k, a, v); while (beasts.list.some(e => e.id === 'ropes')) { yield 0; if (me.dead) return; }
      goal(''); S.sub = 1; save(); yield 2.2;
    } else { tidy(); sky.set('day'); muster(true); place(38); matsu.join(); yield 0.3; ui.fade(false, 0.8); }
    // one great Unkept, one stroke, and something small
    const u = max(26, min(LEN - 40, alongSpan(me.pos.x, me.pos.z)[0])); ui.fade(true, 0.35); yield 0.5; W.vows.clear(); beasts.clear(); place(u, 1.2); sayoOn(u + 3, -0.4); const spot = D(u + 12, 0), e = beasts.spawn('warden', spot.x, spot.z, { awake: true, id: 'shoes', y: spot.y + 1 }), pair = put(shoes()), hand = V(); pair.scale.setScalar(2.1); pair.visible = false; let rise = 0, reachK = 0; e.big = 2.2; e.born = 0; e.yaw = deck.yaw + PI; sayo.look = [spot.x, spot.z];
    e.puppet = (q, dt) => { const P = q.p, k = 1 - rise; q.pos.set(spot.x + sin(deck.yaw + PI / 2) * k * 5.2, spot.y - 9.5 * k * k, spot.z + cos(deck.yaw + PI / 2) * k * 5.2); q.root.position.copy(q.pos); q.t2 = (q.t2 || 0) + dt; P.body.rotation.set(0.12 + 0.05 * sin(q.t2 * 1.4), 0, 0); P.body.position.y = 1.95; P.head.rotation.set(0.28 * reachK, 0, 0.1 * sin(q.t2 * 0.8)); P.legs.forEach((l, i) => { l.rotation.x = rise < 1 ? 0.5 * sin(q.t2 * 5 + i * PI) : 0; }); P.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(rise < 1 ? -2.6 + 0.4 * sin(q.t2 * 5 + i * PI) : -0.2 - (i ? 1.25 : 0.1) * reachK, 0, s * (0.16 - (i ? 0.3 : 0) * reachK)); }); q.root.updateMatrixWorld(true); P.arms[1].localToWorld(hand.set(0, -1.62, 0.14)); hand.y += 0.35 * q.root.scale.x; pair.position.copy(hand); // resting on its open hand
      pair.rotation.y = q.yaw; const f = q.flash = max(0, q.flash - dt * 4); q.m.userData.fl.value.setScalar(f * 0.4); };
    me.freeze = true; shot(D(u - 2.5, -2.7, 2.6), D(u + 12, 4.5, 0.6), 4.6, { p2: D(u - 1, -2.7, 2), l2: D(u + 12, 0.4, 4), fov: 50 }); yield 0.3; ui.fade(false, 0.6); snd.play('boom'); G.shake(0.25); for (; rise < 1; rise = min(1, rise + 0.012)) { if (Math.random() < 0.06) { snd.play('thud'); G.shake(0.08); } yield 0.03; } rise = 1; snd.play('boom'); G.shake(0.3); G.fx.dust(spot, 14, 2.4); yield 1;
    shot(D(u + 0.4, 1.9, 1.9), D(u + 12, 0, 4.6), 3, { fov: 46 }); yield 1.4; pair.visible = true; for (; reachK < 1; reachK = min(1, reachK + 0.03)) yield 0.03; yield 0.4;
    { const c = hand.clone(), f = V(sin(deck.yaw + PI), 0, cos(deck.yaw + PI)), a = c.clone().addScaledVector(f, 2.3).add(V(0, 0.75, 0)); a.x += cos(deck.yaw) * 0.9; a.z -= sin(deck.yaw) * 0.9; shot(a, c.clone().add(V(0, 0.08, 0)), 3.4, { p2: a.clone().addScaledVector(f, -0.5), fov: 30 }); } yield 3; // a pair of small shoes, held out
    shot(D(u + 3.6, 2.9, 1.7), D(u + 10.6, -0.7, 3), 1.6, { fov: 60 }); sayo.pace = 13; sayo.to = span(u + 9.6, -0.3); yield 0.3; sayo.c.play('sweep', { rate: 1.5 }); snd.play('whoosh'); yield 0.3; G.slow(0.16, 0.5); snd.play('clang'); G.shake(0.3); { const p = D(u + 11.4, 0, 3.4); G.fx.flash(p, '#ffffff', 7, 0.3); G.fx.burst(p, '#ff4a4a', 140, 9, { grav: 1, life: 1.3 }); G.fx.ring(p, '#e4eeff', 6, V(sin(deck.yaw), 0, cos(deck.yaw))); } e.flash = 1; yield 0.25; e.puppet = null; e.hurt(1e5, V(), sayo); G.fx.burst(pair.position.clone(), '#ffd9d0', 26, 1.2, { grav: -0.5, life: 1.6 }); pair.visible = false; yield 1.9;
    sayo.pace = 1.5; sayo.look = [me.pos.x, me.pos.z]; sayo.to = span(u + 3, 0); me.shot = null; ui.fade(true, 0.3); yield 0.5; sayoOn(u + 2.6, 0); sayo.look = [me.pos.x, me.pos.z]; place(u, 0); ui.fade(false, 0.5); me.freeze = true; atSayo(); yield 1; yield* say(['Iori', 'Did you see what it was holding?'], ['Sayo', 'No.'], ['Iori', 'You were right in front of it.'], ['Sayo', 'I do not look. It makes the cut untidy.'], ['Iori', '...'], ['Sayo', 'Come. He is waiting, and he does not like to keep people.']); look(); yield* fadeOut(0.6);
  }

  // ---------- 5. the Registrar ----------
  function* registrar() {
    tidy(); sky.set('day'); matsu.leave(); muster(false); const o = span(-1.4, 0), O = N.ougai; stand(O, ...o, 40, ...span(-10)); sayoAt(...((p) => [p[0], p[1]])(span(-0.6, 2.4)), deck.deckY(0)); sayo.look = span(-10); me.place(...span(-9.6, 0.4), deck.yaw, 40); matsu.join(); yield 0.5; ui.fade(false, 1); const over = (u, v, h) => { const [x, z] = span(u, v); return V(x, max(hash.ground(x, z, 60), O.y) + h, z); }; me.freeze = true; yield shot(over(-16, 3.5, 3), V(O.x, O.y + 0.8, O.z), 4.6, { p2: over(-13.6, 1.6, 2.5), fov: 40 }); const listen = o => shot(D(-4.5, 1.25, 1.75), V(O.x, O.y + 1.42, O.z), 12, { p2: D(-4.1, 1.1, 1.65), fov: 38, ...o }); listen(); yield 0.4;
    yield* say(['Ougai', 'Good afternoon. My name is Ougai Teshima. I am the Registrar.'], ['Ougai', 'Thank you for coming. I know that most of you were not asked politely.'], ['Ougai', 'Mr. Hane, how is your mother\'s hip? Good. I am glad.']); me.freeze = true; const w = SLACK.value;
    shot(D(16, 9, 2.2), V(...(([x, z]) => [x, w, z])(span(34, 2))), 7, { p2: D(15, 8, 0.4), fov: 48 }); yield 1.2; yield* say(['Ougai', 'I will not ask you to swear anything to me. I have never found that it helps.']); listen({ fov: 30 }); yield* say(['Ougai', 'I will only ask you to look at how high the water is, and then go to work.']);
    yield 1.4; yield* say(['Ougai', 'That is all. Please be careful.']); yield 0.5; me.shot = null; const by = span(-7.8, 0.2); O.drive = (q, dt) => { const dx = by[0] - q.x, dz = by[1] - q.z, d = hypot(dx, dz); if (d < 0.2) { q.yaw += wrap(atan2(me.pos.x - q.x, me.pos.z - q.z) - q.yaw) * min(1, dt * 4); return 0; } q.yaw += wrap(atan2(dx, dz) - q.yaw) * min(1, dt * 5); q.x += dx / d * min(d, dt * 1.3); q.z += dz / d * min(d, dt * 1.3); return 1.3; }; me.freeze = true; for (let t = 0; t < 7; t += 0.05) { look(O, 1.5); if (hypot(by[0] - O.x, by[1] - O.z) < 0.22) break; yield 0.05; } yield 0.4; look(O, 1.5);
    yield* say(['Ougai', 'You are Tome\'s apprentice. Iori Hasami.'], ['Iori', 'Yes, sir.'], ['Ougai', 'Is she well?'], ['Iori', 'She\'s loud.'], ['Ougai', 'Good. Please tell her I asked.']); look(); yield 0.6; yield* fadeOut(0.9);
  }

  // ---------- 6. two portions ----------
  function* portions() {
    tidy(); sky.set('dusk'); inRoom(N.tome, -0.55, 0.45, -0.5, -0.6); enter(1.7, 1.9, PI * 1.15); matsu.join(); matsu.show(true); room.parcels(true); room.lamp(false); yield 0.7; ui.fade(false, 1.2); yield 1.2; yield* reach('Talk to Tome', ...room.at(-0.4, 0.8), 1.7); N.tome.tx = me.pos.x; N.tome.tz = me.pos.z; look(N.tome); yield 0.5;
    yield* say(['Iori', 'I\'ve been drafted.'], ['Tome', 'I know. I packed.'], ['Tome', 'Rice, pickles, a bit of fish. Don\'t eat the pickles first.'], ['Iori', 'The Registrar asked after you.'], ['Tome', 'Did he. He was always polite.']); me.freeze = true; yield shot(room.p(0.75, 1.42, 0.35), room.p(-0.42, 0.88, -0.46), 3.4, { p2: room.p(0.4, 1.3, 0.12), fov: 34 }); me.shot = null; look(N.tome);
    yield* say(['Iori', 'There are two.'], ['Tome', 'Are there.'], ['Iori', 'It can\'t eat, Tome.'], ['Tome', 'I know it can\'t eat. I\'ve got manners.']); look(matsu.pos, 0.7); yield* say(['Matsu', 'Which one is mine?']); look(N.tome); yield* say(['Tome', 'The little one.'], ['Matsu', 'I\'m going to carry it all the way.']); look(); room.parcels(false); snd.play('chime');
    yield* use('Light the lamp', 'Light the lamp in the window', ...room.at(...room.window), 1.4); S.lit.includes('home') || S.lit.push('home'); me.c.play('bless'); room.lamp(true); snd.play('chime'); G.fx.burst(room.p(-1.4, 1.1, 2.85), '#ffd9a0', 26, 1.2, { grav: -0.8 }); yield 1.8; N.tome.tx = me.pos.x; N.tome.tz = me.pos.z; look(N.tome); yield 0.5; yield* say(['Tome', 'I\'ll see to that while you\'re gone.'], ['Iori', 'It\'s just for the light.'], ['Tome', 'I know what it\'s for. Go to bed.']); look(); yield 0.4; yield* fadeOut(1.2);
  }

  const scenes = [inspect, road, test, climbers, registrar, portions];
  function* play() {
    if (S.step === 0 && S.sub === 0) yield* breather(); ui.fade(true, 0); me.base = 120; me.max = me.base + me.bonus.hp; me.hp = me.max; yield 0.1;
    for (let i = min(S.step, scenes.length - 1); i < scenes.length; i++) { S.step = i; save(); yield* scenes[i](); if (me.dead) return; S.sub = 0; }
    tidy(); S.step = S.sub = S.met = 0; S.ch = 3; me.place(...home.at, home.yaw); save(); ui.reward('Inspection', 'You can swear Vows, and the road to every island is open', 'Chapter 2 complete'); ui.fade(false, 1.4); yield 3;
  }
  return { play, tidy, update(dt) { clock += dt; } };
}
