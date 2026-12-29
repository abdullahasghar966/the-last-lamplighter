// Playable bout: you are Toren, Ilva is the computer. Both obey the same rules.
import * as THREE from 'three';
import { clamp } from './sculpt.js';
import { CLIPS } from './cast.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const MOVES = { sweep: { at: 0.43, reach: 1.7, dmg: 6 }, back: { at: 0.32, reach: 1.65, dmg: 6 }, thrust: { at: 0.35, reach: 1.95, dmg: 8 }, overhead: { at: 0.45, reach: 1.75, dmg: 10 }, spin: { at: 0.77, reach: 1.8, dmg: 12 }, slam: { at: 0.83, reach: 1.8, dmg: 17, breaks: true } };
const CHAIN = ['sweep', 'back', 'thrust', 'overhead'];
export const LEVELS = {
  easy: { name: 'Easy', guard: 0.22, evade: 0.08, parry: 0, wait: [1.3, 2.3], chain: 1, rate: 0.82, dmg: 0.6, push: 0.06, learn: 0.02 },
  normal: { name: 'Normal', guard: 0.48, evade: 0.18, parry: 0.1, wait: [0.3, 0.75], chain: 3, rate: 1.02, dmg: 1.45, push: 0.1, learn: 0.09 },
  hard: { name: 'Hard', guard: 0.52, evade: 0.24, parry: 0.17, wait: [0.22, 0.6], chain: 3, rate: 1.08, dmg: 1.6, push: 0.115, learn: 0.11 }
};

export function buildPlay(F, fx, S, api) {
  const [me, foe] = F, input = { x: 0, y: 0, block: false }, P = { level: 'normal', wins: [0, 0], phase: 'off', t: 0, input, stats: { hits: 0, parries: 0, dodges: 0 } }, p1 = V(), p2 = V();
  let seq = null, wait = 0, dtNow = 0, clock = 0, ai = {}, mash = 0; const later = [];
  const L = () => LEVELS[P.level], dist = () => me.c.st.pos.distanceTo(foe.c.st.pos), after = (s, f) => later.push({ t: s, f });
  const ground = f => V(f.c.st.pos.x, 0.04, f.c.st.pos.z), busy = f => f.stun > 0 || f.dodge > 0 || f.casting > 0 || (f.atk && f.atk.t < f.atk.free);
  const gain = (f, n) => { f.meter = clamp(f.meter + n, 0, 100); };
  function reset(x) { later.length = 0; F.forEach((f, i) => { Object.assign(f, { hp: 100, atk: null, stun: 0, dodge: 0, inv: 0, casting: 0, blocking: false, blockT: 9, chain: 0, chainT: 0, taken: 0, takenT: 0, buf: null, bufT: 0, goal: null, look: null, face: f.foe, combat: 1, plan: null }); if (x) f.meter = 0; f.push.set(0, 0, 0); f.c.stop(); f.c.st.pos.set(i ? 1.7 : -1.7, 0, 0); f.c.st.yaw = i ? -Math.PI / 2 : Math.PI / 2; }); ai = { wait: 1.2, side: 1, sideT: 1, left: 0, saw: null }; api.hp(); }

  function attack(f, name, rate = 1) {
    if (busy(f)) return false; const m = MOVES[name]; f.blocking = false; f.goal = null; f.c.play(name, { rate });
    f.atk = { name, m, t: 0, at: m.at / rate, free: Math.min(CLIPS[name].len / rate, m.at / rate + (name === 'slam' ? 0.5 : 0.2)), lunged: false, done: false };
    if (f === foe) { f.c.staff.glowAt(p1); fx.flash(p1, m.breaks ? '#ff4a3a' : '#d9c4ff', m.breaks ? 1.7 : 0.8, 0.28); } return true;
  }
  function doDodge(f, x, z) { if (f.stun > 0 || f.dodge > 0 || f.casting > 0 || (f.atk && f.atk.t < f.atk.at + 0.1 && f.atk.t > f.atk.at * 0.6)) return false; const d = api.dir(f).clone(); p1.set(x, 0, z); if (p1.lengthSq() < 0.05) p1.copy(d).negate(); p1.normalize(); f.atk = null; f.blocking = false; f.goal = null; f.c.play('dodge', { rate: 1.3 }); f.push.copy(p1).multiplyScalar(8.6); f.dodge = 0.44; f.inv = 0.36; fx.dust(f.c.st.pos, 4); fx.sound.play('whoosh'); return true; }
  function wound(def, att, n, o = {}) {
    // three hits in a row and the defender breaks free
    def.taken = def.takenT > 0 ? def.taken + 1 : 1; def.takenT = 1.3; const free = def.taken >= 3; if (free) def.taken = 0;
    const away = api.dir(att).clone(); def.hp = Math.max(0, def.hp - n); def.stun = o.stun ?? 0.42; def.atk = null; def.casting = 0; def.blocking = false; def.dodge = 0; def.goal = null; def.chain = 0; def.c.play('hit', { rate: o.stun > 0.6 ? 0.9 : 1.35 }); def.push.copy(away).multiplyScalar(o.push ?? 3.6);
    const at = o.at || def.c.chest(V()); fx.flash(at, att.colour, 1.4); fx.burst(at, att.colour, 46, 5.5, { dir: away }); fx.ring(at, att.colour, 0.85, away); api.slow(0.07, n > 11 ? 0.1 : 0.06); api.shake(n > 11 ? 0.13 : 0.075); fx.sound.play('thud'); gain(att, 7 + n * 0.5); gain(def, 4); if (free) { def.inv = def.stun + 0.5; if (def === foe) { ai.wait = def.stun + 0.05; ai.close = 1; } } if (att === me) P.stats.hits++; api.hp(); if (def.hp <= 0 && P.phase === 'fight') finish(att);
  }
  function resolve(att, def) {
    const { name, m } = att.atk, away = api.dir(att).clone(), d = dist(); if (name === 'slam') { p1.copy(att.c.st.pos).addScaledVector(away, 1.3).setY(0.04); fx.ring(p1, att.colour, 3.4); fx.ring(p1, '#ffffff', 2); fx.scorch(p1, att.colour); fx.dust(p1, 10, 1.3); api.shake(0.15); fx.sound.play('boom'); }
    if (d > m.reach + 0.45) return; if (def.inv > 0) { gain(def, 14); if (def === me) { P.stats.dodges++; api.note('Dodged'); api.slow(0.35, 0.14); } return; }
    const at = api.contact(att, def, name === 'overhead' || name === 'slam'), n = m.dmg * (att === foe ? L().dmg : 1);
    if (def.blocking && def.blockT < 0.2) { def.c.play('parry', { rate: 1.3 }); def.held = 0.35; fx.shield(def.c.chest(V()), def.c.st.yaw, def.colour); fx.flash(at, '#ffffff', 1.9); fx.burst(at, '#ffe2a0', 60, 7); fx.sound.play('clang'); fx.sound.play('chime'); api.slow(0.12, 0.16); api.shake(0.08); att.atk = null; att.stun = 1.05; att.goal = null; att.c.play('hit', { rate: 0.8 }); att.push.copy(away).multiplyScalar(-4); gain(def, 24); if (def === me) { P.stats.parries++; api.note('Perfect parry'); } return; }
    if (def.blocking && !m.breaks) { def.hp = Math.max(1, def.hp - n * 0.12); def.c.st.ct = 0.14; def.push.copy(away).multiplyScalar(2.6); att.push.copy(away).multiplyScalar(-0.8); fx.flash(at, '#fff2cf', 1, 0.16); fx.burst(at, '#ffc874', 36, 6, { dir: V(0, 0.4, 0) }); api.slow(0.1, 0.045); api.shake(0.045); fx.sound.play('clang'); gain(def, 5); gain(att, 3); api.hp(); if (att.atk) att.atk.free += 0.16; if (def === foe) { foe.hold = Math.min(foe.hold, 0.12); ai.wait = Math.min(ai.wait, 0.14); } return; }
    if (def.blocking && m.breaks) api.note(def === me ? 'Guard broken' : 'You broke her guard'); wound(def, att, n, { at, push: name === 'slam' ? 7.5 : name === 'thrust' ? 4.6 : 3.4, stun: name === 'slam' ? 0.75 : 0.42 });
  }
  function spell(f) {
    if (busy(f) || f.meter < 35) return false; f.meter -= 35; f.blocking = false; f.goal = null; const rate = f === me ? 1.6 : 1.15 * L().rate, lead = 1.05 / rate; f.casting = lead + 0.5; f.c.play('cast', { rate }); fx.sound.play('charge'); const id = f.castId = (f.castId || 0) + 1, ok = () => f.casting > 0 && f.castId === id && P.phase === 'fight';
    if (f === me) for (let i = 0; i < 4; i++) after(lead + i * 0.09, () => { if (!ok()) return; f.c.staff.glowAt(p1); fx.sound.play('chime'); const to = foe.c.chest(V()).add(V(rnd(-0.15, 0.15), rnd(-0.1, 0.15), rnd(-0.15, 0.15))); fx.orb(p1, to, me.colour, 0.36, p => { fx.flash(p, me.colour, 0.9); fx.burst(p, me.colour, 18, 3.5); if (P.phase !== 'fight' || foe.inv > 0 || foe.c.chest(p2).distanceTo(p) > 0.95) return; foe.blocking ? (fx.shield(foe.c.chest(V()), foe.c.st.yaw, foe.colour), foe.hp = Math.max(1, foe.hp - 1), api.hp()) : wound(foe, me, 5, { push: 2.2, stun: 0.3 }); }, rnd(0.05, 0.5)); });
    else for (let i = 0; i < 3; i++) after(lead - 0.62 + i * 0.3, () => { if (!ok()) return; const g = ground(me); fx.ring(g, '#ff6a8a', 1.05); fx.flash(g, '#a77bff', 0.7, 0.5); after(0.5, () => { if (P.phase !== 'fight') return; f.c.staff.glowAt(p1); fx.bolt(V(g.x, 9, g.z), g, '#c9a8ff', 0.32, 0.1); fx.bolt(p1, V(g.x, 3, g.z), '#b58cff', 0.25, 0.04); fx.flash(g, '#d9c4ff', 1.9); fx.burst(g, '#b58cff', 30, 5); fx.scorch(g, '#9a5cff'); fx.sound.play('zap'); api.shake(0.07); if (Math.hypot(me.c.st.pos.x - g.x, me.c.st.pos.z - g.z) < 0.8 && me.inv <= 0) { if (me.blocking) { me.hp = Math.max(1, me.hp - 2); fx.shield(me.c.chest(V()), me.c.st.yaw, me.colour); api.hp(); } else wound(me, foe, 9 * L().dmg, { push: 2.5 }); } }); });
    return true;
  }
  function* clash(starter) {
    P.phase = 'clash'; mash = 0; starter.meter = 0; for (const f of F) { f.stun = f.dodge = f.casting = 0; f.atk = null; f.blocking = false; f.goal = null; f.c.play('leap'); f.push.copy(api.dir(f)).multiplyScalar(-Math.max(0, 6.2 - dist()) * 2.6); } api.say('Tap attack to push!'); yield 0.95; me.c.play('beam'); foe.c.play('beam'); fx.sound.play('charge'); yield 0.6; fx.sound.play('boom'); let t = 0, k = 0.5; mash = 0;
    while (t < 5 && k > 0.12 && k < 0.88) { t += dtNow; k += mash * 0.03 - L().push * dtNow * (1 + t * 0.12); mash = 0; for (const f of F) f.c.st.ct = Math.min(f.c.st.ct, 1.6); me.c.tip(p1); foe.c.tip(p2); const m = V().lerpVectors(p1, p2, clamp(k, 0.05, 0.95)), w = 0.14 + 0.03 * Math.sin(t * 40); api.beams[0].set(p1, m, Math.min(1, t * 5), clock, w); api.beams[1].set(p2, m, Math.min(1, t * 5), clock, w); fx.burst(m, Math.random() < 0.5 ? '#59ffe0' : '#a77bff', 3, 4.5, { size: 0.07 }); if (Math.random() < 0.25) fx.flash(m, Math.random() < 0.5 ? '#8ffff0' : '#c4a4ff', 1.5, 0.14); api.shake(0.04); P.k = k; S.mid = m; yield 0; }
    api.beams.forEach(b => b.off()); api.say(''); const w = k > 0.5 ? me : foe, m = S.mid; P.phase = 'fight'; fx.flash(m, '#ffffff', 4.6, 0.4); fx.ring(m.clone().setY(0.04), w.colour, 6); fx.burst(m, w.colour, 110, 8); fx.dust(m, 14, 2); fx.sound.play('boom'); api.shake(0.22); api.pulse(); w.c.stop(); wound(w.foe, w, 18, { push: 7, stun: 1.1 }); api.slow(0.18, 0.28); yield 0.4;
  }
  function finish(w) {
    const l = w.foe; P.phase = 'over'; P.wins[w === me ? 0 : 1]++; for (const f of F) { f.goal = null; f.blocking = false; } api.slow(0.25, 0.6); api.beams.forEach(b => b.off()); api.hp();
    seq = (function* () { yield 0.55; l.combat = w.combat = 0; l.c.play('kneel'); yield 0.8; w.c.play('victory'); fx.sound.play('chime'); api.pulse(); const end = Math.max(...P.wins) >= 2; api.say(end ? (w === me ? 'You win the match' : 'Ilva wins the match') : w === me ? 'You take the round' : 'Ilva takes the round'); yield 3; api.say(''); if (end) { P.phase = 'end'; api.end(w === me, P); } else { reset(false); yield* intro(); } })(); wait = 0;
  }
  function* intro() { P.phase = 'intro'; api.say(P.wins[0] + P.wins[1] === 0 ? 'First to two rounds' : `Round ${P.wins[0] + P.wins[1] + 1}`); yield 1.2; api.say('Fight'); P.phase = 'fight'; yield 0.7; api.say(''); }

  // ---------- Ilva's decisions ----------
  function think(dt) {
    const q = L(), d = dist(), D = api.dir(foe).clone(), side = V(D.z, 0, -D.x); ai.sideT -= dt; if (ai.sideT < 0) { ai.side = pick([-1, 1, 1, -1, 0]); ai.sideT = rnd(0.7, 1.7); }
    // read the player's swing once, and answer near the moment it lands
    if (me.atk && me.atk !== ai.saw && d < me.atk.m.reach + 1.3) { ai.saw = me.atk; ai.spam = Math.min(5, (ai.spam || 0) + 1); const r = Math.random(), heavy = me.atk.m.breaks, lead = me.atk.at - me.atk.t; let g = (heavy ? q.guard * 0.25 : q.guard) + ai.spam * q.learn, e = heavy ? q.evade + 0.3 : q.evade; foe.plan = r < q.parry ? { k: 'parry', t: Math.max(0, lead - 0.12) } : r < q.parry + g ? { k: 'block', t: Math.max(0, lead - 0.3) } : r < q.parry + g + e ? { k: 'dodge', t: Math.max(0, lead - 0.2) } : null; }
    if (me.casting > 0 && ai.sawCast !== me.castId) { ai.sawCast = me.castId; const r = Math.random(); foe.plan = r < q.guard ? { k: 'long', t: 0.6 } : r < q.guard + q.evade ? { k: 'dodge', t: 0.85 } : null; }
    if (foe.plan) { foe.plan.t -= dt; if (foe.plan.t <= 0) { const k = foe.plan.k; foe.plan = null; if (!busy(foe) || (foe.atk && k === 'dodge')) { if (k === 'dodge') { const s = pick([-1, 1]); doDodge(foe, side.x * s - D.x * 0.5, side.z * s - D.z * 0.5); } else { foe.blocking = true; foe.blockT = k === 'parry' ? 0 : 0.5; foe.hold = k === 'long' ? 1.1 : 0.5; foe.goal = null; foe.c.play('block'); } } } }
    if (foe.blocking) { foe.hold -= dt; if (foe.hold <= 0) { foe.blocking = false; ai.wait = Math.min(ai.wait, 0.25); } return; } if (busy(foe)) return;
    if (ai.left > 0 && d < 2.6) { const name = foe.atk?.name === 'sweep' ? 'back' : pick(['thrust', 'overhead', 'sweep', 'spin']); if (attack(foe, name, q.rate)) { ai.left--; return; } }
    ai.left = 0; ai.wait -= dt; if (ai.wait <= 0) { const r = Math.random(); ai.wait = rnd(...q.wait); if (foe.meter >= 100 && r < 0.5) { seq = clash(foe); wait = 0; return; } if (foe.meter >= 35 && d > 2.3 && r < 0.5) { spell(foe); return; } if (d < 2.3) { if (r < 0.14) attack(foe, 'slam', q.rate); else { ai.left = Math.floor(Math.random() * q.chain); attack(foe, pick(['sweep', 'thrust', 'overhead', 'sweep']), q.rate); } return; } if (d < 3.5 && r < 0.45) { attack(foe, r < 0.2 ? 'slam' : 'thrust', q.rate); return; } ai.wait = 0.25; ai.close = 0.8; }
    ai.close = Math.max(0, (ai.close || 0) - dt); ai.spam = Math.max(0, (ai.spam || 0) - dt * 0.9); const want = ai.close > 0 ? 1.8 : 2.5; foe.goal = foe.c.st.pos.clone().addScaledVector(D, clamp((d - want) * 1.2, -1.5, 1.8)).addScaledVector(side, ai.side * 1.1); foe.speed = d > 3.4 ? 3 : 1.9;
  }

  // ---------- the player ----------
  function press(k) { if (P.phase === 'clash') { if (k === 'light' || k === 'heavy') mash++; return; } if (P.phase !== 'fight') return; me.buf = k; me.bufT = 0.28; }
  function player(dt) {
    const D = api.dir(me).clone(), side = V(-D.z, 0, D.x), mx = D.x * input.y + side.x * input.x, mz = D.z * input.y + side.z * input.x, mag = Math.min(1, Math.hypot(input.x, input.y)); me.bufT -= dt; me.chainT -= dt; if (me.chainT <= 0 && !me.atk) me.chain = 0;
    if (me.buf && me.bufT > 0) { let ok = false; const k = me.buf; if (k === 'light') { ok = attack(me, CHAIN[me.chain], 1.25); if (ok) { me.chain = (me.chain + 1) % 4; me.chainT = 1.05; } } else if (k === 'heavy') ok = attack(me, 'slam', 1.2); else if (k === 'dodge') ok = doDodge(me, mx, mz); else if (k === 'spell') { if (me.meter < 35) { api.note('Not enough light'); ok = true; } else ok = spell(me); } else if (k === 'clash') { ok = true; if (me.meter < 100) api.note('Fill the light meter first'); else { seq = clash(me); wait = 0; return; } } if (ok) me.buf = null; } else me.buf = null;
    if (busy(me)) { me.goal = null; if (!input.block) me.blocking = false; return; }
    if (input.block && !me.blocking) { me.blocking = true; me.blockT = 0; me.c.play('block'); } else if (!input.block) me.blocking = false;
    if (mag > 0.12) { me.goal = me.c.st.pos.clone().add(V(mx, 0, mz).normalize().multiplyScalar(1.6)); me.speed = (me.blocking ? 1.2 : 3.3) * mag; } else me.goal = null;
  }
  function tick(dt) {
    dtNow = dt; clock += dt; for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const f = later[i].f; later.splice(i, 1); f(); } }
    if (seq) { wait -= dt; let n = 0; while (seq && wait <= 0 && n++ < 4) { const s = seq, r = s.next(); if (seq !== s) break; if (r.done) { seq = null; break; } if (!r.value) { wait = 0; break; } wait += r.value; } }
    for (const f of F) { f.stun = Math.max(0, f.stun - dt); f.dodge = Math.max(0, f.dodge - dt); f.inv = Math.max(0, f.inv - dt); f.casting = Math.max(0, f.casting - dt); f.blockT += dt; f.takenT = Math.max(0, f.takenT - dt); f.held = Math.max(0, (f.held || 0) - dt); }
    if (P.phase === 'fight') { player(dt); if (P.phase === 'fight') think(dt); for (const f of F) gain(f, 2.2 * dt); }
    for (const f of F) {
      if (f.atk) { const a = f.atk; a.t += dt; const d = dist(); if (!a.lunged && a.t > a.at * 0.42) { a.lunged = true; f.push.addScaledVector(api.dir(f), clamp(d - a.m.reach + 0.1, -0.2, a.name === 'slam' ? 2.1 : a.name === 'thrust' ? 1.7 : 1.05) * 6.2); fx.sound.play('whoosh'); } if (!a.done && a.t >= a.at) { a.done = true; if (P.phase === 'fight') resolve(f, f.foe); } if (f.atk === a && a.t > CLIPS[a.name].len) f.atk = null; }
      if (f.blocking && f.held <= 0) { if (!f.c.st.clip || f.c.st.name !== 'block') f.c.play('block'); f.c.st.ct = Math.min(f.c.st.ct, 0.26); }
    }
  }
  // over-the-shoulder camera, always keeping Ilva in view
  const cam = { yaw: null, p: V(), l: V() };
  function shot(camera, dt) {
    const a = me.c.st.pos, b = foe.c.st.pos, d = Math.max(0.8, dist()), yaw = Math.atan2(b.x - a.x, b.z - a.z), turn = q => ((q + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI, narrow = Math.max(1, 1.15 / camera.aspect); if (cam.yaw === null) { cam.yaw = yaw; cam.p.copy(a); } cam.yaw += turn(yaw - cam.yaw) * (1 - Math.exp(-dt * 5)); cam.p.lerp(a, 1 - Math.exp(-dt * 9));
    const wide = P.phase === 'clash' || P.phase === 'over' || P.phase === 'end', Y = cam.yaw + (wide ? 1.4 : 0), back = (wide ? 5.4 : 3.1) * narrow, ctr = wide ? 0.5 : 0; p1.lerpVectors(cam.p, b, ctr); const sx = -Math.cos(Y), sz = Math.sin(Y), off = wide ? 0 : 1.05; camera.userData.t ||= V(); const t = camera.userData.t.set(p1.x - Math.sin(Y) * back + sx * off, wide ? 1.5 : 1.85, p1.z - Math.cos(Y) * back + sz * off), R = Math.hypot(t.x, t.z); if (R > 6.4) { t.x *= 6.4 / R; t.z *= 6.4 / R; } const have = Math.hypot(t.x - p1.x, t.z - p1.z); t.y += clamp(back - have, 0, 2.2) * 0.55;
    camera.position.lerp(t, cam.live ? 1 - Math.exp(-dt * 7) : 1); cam.l.lerp(p2.lerpVectors(a, b, wide ? 0.5 : clamp(0.62 - d * 0.02, 0.45, 0.62)).setY(wide ? 1 : 1.05), cam.live ? 1 - Math.exp(-dt * 9) : 1); cam.live = true; camera.lookAt(cam.l); const f = wide ? clamp(2 * Math.atan((d / 2 + 1.5) / (Math.max(2, have) * camera.aspect)) * 57.3, 46, 84) : 50 + clamp(back - have, 0, 2) * 6; camera.fov += (f - camera.fov) * (1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix();
  }
  return Object.assign(P, { me, foe, tick, shot, press, busy, start(level) { P.level = level || P.level; P.wins = [0, 0]; P.stats = { hits: 0, parries: 0, dodges: 0 }; reset(true); cam.yaw = null; cam.live = false; seq = intro(); wait = 0.3; }, quit() { P.phase = 'off'; seq = null; later.length = 0; input.x = input.y = 0; input.block = false; for (const f of F) { f.blocking = false; f.atk = null; f.stun = f.dodge = f.casting = 0; f.c.stop(); } } });
}
