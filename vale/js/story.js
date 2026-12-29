// UNKEPT: what happens, in order. The full story is in UNKEPT-story-bible.md.
// The prologue is in prologue.js. evening() is a stand-in for Chapter 1, followed by free roaming.
import * as THREE from 'three';
import { POI, SLACK } from './terrain.js';
import { buildPrologue } from './prologue.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { hypot, sin, cos } = Math;
const SAVE = 'unkept-save', ROAM = 2;

export function buildStory(W) {
  const { threads, knots, cast, me, matsu, sayo, beasts, town, people, sky, hash, G, ui } = W, N = people.named, T = POI.town, RING = [T[0] - 5, T[1] + 11]; // where Sayo waits
  const S = { ch: 0, lit: [], goal: null, talk: null, use: null, busy: false, kills: 0, spar: false };
  let gen = null, wait = 0, roam = 40, script = 0;
  const y = (x, z) => hash.ground(x, z), d2 = (x, z) => hypot(me.pos.x - x, me.pos.z - z), face = p => V(p.x, p.y + 1.5, p.z);

  // ---------- tools for writing scenes ----------
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ v: 2, ch: S.ch, lit: S.lit, x: me.pos.x, z: me.pos.z, kills: S.kills, tales: W.quests.save() })); } catch { /* private mode */ } };
  const goal = (text, x, z) => { S.goal = text ? { text, x, z } : null; ui.goal(text); };
  function* say(...L) { S.busy = me.freeze = true; for (const [who, line] of L) { ui.say(who, line); people.speaker = Object.values(N).find(p => p.name === who) || null; S.next = false; while (!S.next) yield 0; } ui.say(); people.speaker = null; me.freeze = false; S.busy = false; yield 0.15; }
  // a decision: yields until the player picks, then returns which one
  function* choose(title, text, opts) { let pick = null; S.busy = me.freeze = true; ui.choose(title, text, opts, i => { pick = i; }); while (pick === null) yield 0; me.freeze = false; S.busy = false; yield 0.1; return pick; }
  function* reach(text, x, z, r) { goal(text, x, z); while (d2(x, z) > r) yield 0; }
  function* talkTo(p, text) { goal(text, p.x, p.z); S.talk = p; S.spoke = false; while (!S.spoke) yield 0; S.talk = null; me.lookAt = face(p); }
  function* use(label, text, x, z, r) { goal(text, x, z); S.use = { x, z, r, label }; S.used = false; while (!S.used) yield 0; S.use = null; }
  function* fight(text, list, x, z) { goal(text, x, z); const id = `f${++script}`; list.forEach(([k, dx, dz]) => beasts.spawn(k, x + dx, z + dz, { awake: true, id })); while (beasts.list.some(e => e.id === id)) yield 0; }
  const ringOf = (k, n, R) => Array.from({ length: n }, (_, i) => [k, sin(i / n * 6.28 + 0.4) * R, cos(i / n * 6.28 + 0.4) * R]);

  // ---------- lamps: every save point is one ----------
  const lamps = town.beacons, home = town.home;
  const light = id => { if (!S.lit.includes(id)) S.lit.push(id); lamps[id].light(); };
  const rest = id => { const b = lamps[id]; light(id); me.c.play('bless'); me.hp = me.max; me.light = 100; G.sound.play('chime'); G.fx.burst(b.pos.clone(), '#ffd9a0', 36, 2.4, { grav: -1 }); save(); ui.toast('Your progress is saved'); };

  // ---------- an ordinary evening ----------
  function* evening() {
    sky.set('dusk'); ui.title('Lowhem', 'An ordinary evening'); yield 2.4;
    yield* say(['Iori', 'Four funerals this week, and it is only Wednesday.'], ['Iori', 'I should get home. Tome will say I\'m late.']);
    ui.hint('Move with W A S D. Hold Shift to run. Space jumps. Keep out of the grey water.');
    yield* reach('Go down to Lowhem', T[0], T[1], 34);
    yield* talkTo(N.tome, 'Find Tome outside her house');
    yield* say(['Tome', 'You\'re late.'], ['Iori', 'I\'m early.'], ['Tome', 'Then you\'re late for being early. There are Slips in the square. People told a lot of small lies at market today.'], ['Iori', 'How many?'], ['Tome', 'Enough to trip over. Go and cut them, before somebody does.']); me.lookAt = null;
    W.scared = true; ui.hint('Attack with left click or J. Right click or K slams. Q dodges. Hold C to block. E throws the cord.');
    yield* reach('Go to the square', T[0], T[1], 15); G.sound.play('charge');
    yield* fight('Cut the Slips', ringOf('hound', 4, 15), ...T); yield 0.8;
    yield* fight('More are coming', [...ringOf('hound', 3, 16), ['wisp', 0, 17]], ...T); W.scared = false; yield 0.8;
    yield* talkTo(N.tome, 'Go back to Tome');
    yield* say(['Tome', 'Well? What were they?'], ['Iori', '"Back in five minutes." "I\'ll return the ladder." "I\'ll write to you."'], ['Tome', 'It\'s always the letters that throw things.'], ['Tome', 'Go on. It\'s getting dark, and you\'ll want to see to your lamp.']); me.lookAt = null;
    yield* use('Light the lamp', 'Light the lamp in the window', home.at[0], home.at[1], 2.6); rest('home'); yield 1.6;
    yield* say(['Tome', 'Every night. The oil this house goes through.'], ['Iori', 'It\'s just for the light.'], ['Tome', 'Mm.']);
    S.ch = ROAM; save();
  }

  // ---------- free roaming ----------
  function* freeRoam() {
    sky.set('dusk'); for (const id of S.lit) light(id); me.base = 130; me.max = me.base + me.bonus.hp; me.hp = me.max;
    matsu.join(); sayo.pos.set(RING[0], y(...RING), RING[1]); sayo.mode = 'stand'; ui.title('Lowhem', 'The evening is yours');
    ui.hint('Press M for the map. Press R for Matsu\'s lantern, which stops Unkept for a moment. Jump, then hold Space, and Matsu will carry you. Lamps save your progress.');
    while (true) {
      goal('Explore, or practise with Sayo in the square', 0, 0); S.goal.free = true; S.spar = false;
      while (!S.spar) yield 0;
      yield* bout();
    }
  }
  function* bout() {
    me.lookAt = V(sayo.pos.x, sayo.pos.y + 1.6, sayo.pos.z);
    yield* say(['Sayo', 'You drop your left shoulder before you strike. I thought you should know.'], ['Iori', 'Is that advice or a threat?'], ['Sayo', 'It is an observation. Shall we begin?']); me.lookAt = null;
    sayo.hp = sayo.max = 420; sayo.cd = 1; sayo.mode = 'rival'; goal('Win the practice bout', sayo.pos.x, sayo.pos.z); ui.boss(sayo);
    while (sayo.mode === 'rival') { S.goal.x = sayo.pos.x; S.goal.z = sayo.pos.z; yield 0; }
    ui.boss(null); yield 2; sayo.c.stop(); sayo.mode = 'stand'; me.lookAt = V(sayo.pos.x, sayo.pos.y + 1.4, sayo.pos.z);
    yield* say(['Sayo', 'Good. Again, whenever you like. I would prefer to be certain.']); me.lookAt = null; me.hp = me.max;
  }

  const past = buildPrologue(W, { S, say, goal, use, save, choose });
  const CH = [past.play, evening, freeRoam];
  function* main() { while (true) { const k = S.ch; yield* CH[k](); if (S.ch === k) return; } }

  // roaming Unkept, away from the town
  const EV = [['Slips are hunting nearby', () => ringOf('hound', 4, 7)], ['Dead Letters are drifting nearby', () => [...ringOf('wisp', 3, 6), ['hound', 0, 4]]], ['A Stand-By is on guard nearby', () => [['warden', 0, 0], ['hound', 5, 3], ['hound', -5, 3]]]];
  function threats(dt) {
    if (S.busy || W.quests.Q.active || me.dead || S.ch < ROAM || sayo.mode === 'rival' || beasts.list.some(e => e.awake)) return;
    roam -= dt; if (roam > 0) return; roam = 35 + Math.random() * 45; if (d2(...T) < 135) return;
    for (let i = 0; i < 12; i++) { const a = me.yaw + (Math.random() - 0.5) * 1.8, R = 38 + Math.random() * 20, x = me.pos.x + sin(a) * R, z = me.pos.z + cos(a) * R; if (y(x, z) < SLACK.value + 0.6 || Math.abs(y(x, z) - me.pos.y) > 14 || hypot(x - T[0], z - T[1]) < 120 || Math.abs(x) > 560 || Math.abs(z) > 560) continue; const E = EV[(Math.random() * EV.length) | 0]; if (matsu.with) matsu.count(); else ui.toast(E[0]); E[1]().forEach(([k, p, q]) => beasts.spawn(k, x + p, z + q)); S.threat = { x, z, t: 60 }; return; }
  }

  // what people say when you stop to talk
  const LINES = ['The water was at the third step yesterday. It is at the fourth today.', 'Mind your promises. My mother always said that, and she never kept one.', 'My cousin works for the Registry. She says the ropes will hold.', 'Are those shears heavy? They look heavy.', 'Tome shouted at me this morning. I feel much better.', 'They say the Slack has no bottom. They say a lot of things.', 'Kanemori still has not finished that bell.', 'I said I would be five minutes. Something followed me home.'];
  const OWN = { Tome: ['You\'re thin. Eat something.', 'Don\'t stand there looking thoughtful. It makes the place untidy.', 'Four thousand threads I\'ve cut, and not one of them said thank you.'], Tarou: ['Do you ever use those to cut paper?', 'I can hold my breath for a really long time. Do you want to see?', 'You walk very quietly. It\'s a bit creepy. In a good way.'] };
  const chat = p => { const L = OWN[p.name] || LINES; S.li = (S.li || 0) + 1; ui.toast(`${p.name || 'Villager'}: "${L[(OWN[p.name] ? S.li : p.i * 3 + S.li) % L.length]}"`, 4.5); };

  const reset = () => { beasts.clear(); matsu.leave(); threads.clear(); knots.clear(); cast.leave(); sayo.mode = 'off'; ui.boss(null); ui.unchoose(); ui.say(); me.freeze = false; S.busy = S.spar = false; S.talk = S.use = S.threat = null; W.scared = false; people.speaker = null; me.lookAt = null; };
  return { S, save, say, choose,
    start(from) {
      // saves from before the prologue have no version
      past.end(); W.quests.load(from?.tales); S.ch = !from ? 0 : from.v ? Math.min(from.ch, ROAM) : from.ch ? ROAM : 0; S.lit = from?.lit?.slice() ?? []; S.kills = from?.kills ?? 0; reset();
      me.base = 110; me.max = me.base + me.bonus.hp; me.hp = me.max; me.power = 1.1; for (const id in lamps) S.lit.includes(id) ? lamps[id].light() : lamps[id].dark();
      if (from?.x != null && y(from.x, from.z) > SLACK.value) me.place(from.x, from.z, Math.PI * 0.75); else me.place(POI.overlook[0], POI.overlook[1], Math.atan2(T[0] - POI.overlook[0], T[1] - POI.overlook[1]));
      gen = main(); wait = 0;
    },
    retry() { me.dead = false; me.stun = 0; me.light = 100; me.c.stop(); this.start({ v: 2, ch: S.ch, lit: S.lit, kills: S.kills, tales: W.quests.save(), x: home.at[0], z: home.at[1] }); me.c.st.combat = 0; },
    prompt() {
      if (S.busy || me.dead) return null;
      if (S.use && d2(S.use.x, S.use.z) < S.use.r) return { label: S.use.label, go: () => { S.used = true; } };
      if (S.talk && d2(S.talk.x, S.talk.z) < 3.8) return { label: `Talk to ${S.talk.name}`, go: () => { S.spoke = true; } };
      if (S.ch === 0) return null; const kn = knots.prompt(); if (kn) return kn;
      const q = W.quests.prompt(); if (q) return q; if (sayo.mode === 'rival' || beasts.list.some(e => e.awake)) return null;
      if (S.ch >= ROAM) { for (const id in lamps) { const b = lamps[id], [x, z] = b.at || [b.x, b.z]; if (d2(x, z) < (b.reach || 5.2)) return { label: lamps[id].lit ? 'Rest by the lamp' : 'Light the lamp', go: () => rest(id) }; } if (sayo.mode === 'stand' && d2(sayo.pos.x, sayo.pos.z) < 3.4) return { label: 'Practise with Sayo', go: () => { S.spar = true; } }; }
      let best = null, bd = 3.2; for (const p of people.list) { const d = d2(p.x, p.z); if (d < bd) { bd = d; best = p; } } if (!best && matsu.ready()) return { label: 'Talk to Matsu', go: () => ui.toast(`Matsu: "${matsu.chat()}"`, 5) }; return best && { label: `Talk to ${best.name || 'villager'}`, p: best, go: () => chat(best) };
    },
    next() { S.next = true; }, roaming: () => S.ch >= ROAM,
    skip() { if (S.ch === 0) { past.end(); this.start({ v: 2, ch: 1, lit: [] }); save(); } },
    update(dt) { past.update(dt); wait -= dt; let n = 0; while (gen && wait <= 0 && n++ < 3) { const r = gen.next(); if (r.done) { gen = null; break; } if (!r.value) { wait = 0; break; } wait += r.value; } if (S.threat && ((S.threat.t -= dt) < 0 || !beasts.list.length)) S.threat = null; threats(dt); } };
}
