// The director: decides who attacks, how the other answers, and what the two do between bouts.
import * as THREE from 'three';
import { clamp, lerp } from './sculpt.js';
import { buildPlay } from './play.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const IMPACT = { overhead: 0.45, sweep: 0.43, back: 0.32, thrust: 0.35, spin: 0.77, slam: 0.83 }, REACH = { overhead: 1.75, sweep: 1.7, back: 1.65, thrust: 1.95, spin: 1.7, slam: 1.7 }, ARENA = 5.5;

export function buildDuel(A, B, fx, hooks) {
  const F = [A, B].map((c, i) => ({ c, hp: 100, push: V(), goal: null, speed: 0, face: null, look: null, colour: i ? '#a77bff' : '#59ffe0', trail: fx.trail(i ? '#8f5cff' : '#3dffd8'), blob: fx.blob(), stepped: 0, combat: 0, inner: V(), outer: V(), guardUp: false }));
  F[0].foe = F[1]; F[1].foe = F[0]; const [a, b] = F; a.c.st.pos.set(-2.1, 0, 0); b.c.st.pos.set(2.1, 0, 0); a.c.st.yaw = Math.PI / 2; b.c.st.yaw = -Math.PI / 2;
  const S = { mode: 'duel', slow: 1, slowT: 0, shake: 0, shot: 'side', shotT: 0, clash: 0, clashK: 0.5, wantClash: false, wins: [0, 0], line: '' }, bA = fx.beam('#3dffd8'), bB = fx.beam('#9a5cff'); let now = 0, dtNow = 0, script = null, wait = 0, solo = [], soloW = [0, 0];
  const p1 = V(), p2 = V(), p3 = V(), dist = () => a.c.st.pos.distanceTo(b.c.st.pos), dir = f => p3.subVectors(f.foe.c.st.pos, f.c.st.pos).setY(0).normalize();
  const say = t => { S.line = t; hooks.say?.(t); };
  const slow = (k, t) => { S.slow = k; S.slowT = t; }, shake = k => { S.shake = Math.max(S.shake, k); };
  function* until(f, max = 2) { let t = 0; while (!f() && t < max) { t += dtNow; yield 0; } }
  const hurt = (f, n) => { f.hp = Math.max(0, f.hp - n); hooks.hp?.(a.hp, b.hp); };
  const toward = (f, d) => { const k = dir(f); f.goal = V().copy(f.foe.c.st.pos).addScaledVector(k, -d); };
  const contact = (att, def, high) => { att.c.tip(p1); att.c.mid(p2); def.c.chest(p3); return p1.lerp(p2, 0.4).lerp(p3, high ? 0.35 : 0.55).clone(); };

  // one strike, and the defender's answer to it
  function* strike(att, def, name, answer, rate = 1) {
    att.face = def; def.face = att; def.speed = 0; const need = REACH[name] + (name === 'slam' ? 1.4 : 0.35); if (dist() > need) { toward(att, need - 0.1); att.speed = 4.4; yield* until(() => dist() <= need, 1.3); } att.goal = null;
    att.c.play(name, { rate }); const hitAt = IMPACT[name] / rate, lead = { block: 0.16, parry: 0.17, dodge: 0.24, hit: 0, shield: 0.3 }[answer], push = dist() - REACH[name];
    yield Math.max(0.02, hitAt * 0.45); att.push.addScaledVector(dir(att), clamp(push, -0.4, 2) * (name === 'slam' ? 5.2 : 6.5)); fx.sound.play('whoosh');
    yield Math.max(0.01, hitAt * 0.55 - lead);
    if (answer === 'block' || answer === 'parry') def.c.play(answer); else if (answer === 'dodge') { def.c.play('dodge', { rate: 1.15 }); const d = dir(def).clone(), s = Math.random() < 0.5 ? 1 : -1; def.push.add(V(d.z * s, 0, -d.x * s).multiplyScalar(5.2)).addScaledVector(d, -1.5); } else if (answer === 'shield') fx.shield(def.c.chest(V()), def.c.st.yaw, def.colour);
    yield lead; const at = contact(att, def, name === 'overhead' || name === 'slam'), away = dir(att).clone();
    if (name === 'slam') { p1.copy(att.c.st.pos).addScaledVector(away, 1.3).setY(0.04); fx.ring(p1, att.colour, 3.6); fx.ring(p1, '#ffffff', 2.1); fx.scorch(p1, att.colour); fx.dust(p1, 12, 1.4); shake(0.16); fx.sound.play('boom'); }
    if (answer === 'dodge') { fx.dust(def.c.st.pos, 4); return; }
    if (answer === 'hit') { def.c.play('hit'); hurt(def, name === 'slam' || name === 'spin' ? 17 : 11); def.push.addScaledVector(away, name === 'slam' ? 7.5 : 4.6); fx.flash(at, att.colour, 1.5); fx.burst(at, att.colour, 60, 5.5, { dir: away }); fx.ring(at, att.colour, 0.9, away); slow(0.07, 0.085); shake(0.1); fx.sound.play('thud'); }
    else { fx.flash(at, '#fff2cf', 1.1, 0.16); fx.burst(at, '#ffc874', 46, 6, { dir: V(0, 0.4, 0) }); fx.burst(at, att.colour, 18, 4); def.push.addScaledVector(away, 2.3); att.push.addScaledVector(away, -0.7); slow(0.1, 0.055); shake(0.055); fx.sound.play('clang'); }
  }
  function* circle(t) { const s = Math.random() < 0.5 ? 1 : -1; let k = 0; a.face = b; b.face = a; while (k < t) { k += dtNow; for (const f of F) { const m = p1.addVectors(a.c.st.pos, b.c.st.pos).multiplyScalar(0.5).multiplyScalar(0.9), d = p2.subVectors(f.c.st.pos, m).setY(0).normalize(), c = Math.cos(0.42 * s), n = Math.sin(0.42 * s); f.goal = V(m.x + (d.x * c - d.z * n) * 1.55, 0, m.z + (d.x * n + d.z * c) * 1.55); f.speed = 1.25; } yield 0; } a.goal = b.goal = null; }
  function* flurry() { let att = pick(F), def = att.foe; const n = 2 + Math.floor(Math.random() * 3); let last = ''; for (let i = 0; i < n; i++) { const name = last === 'sweep' ? 'back' : pick(['overhead', 'sweep', 'thrust', 'spin'].filter(x => x !== last)); const end = i === n - 1, ans = end ? pick(['hit', 'hit', 'parry', 'dodge']) : pick(['block', 'block', 'parry', 'dodge']); yield* strike(att, def, name, ans, 1.08); last = name; if (ans === 'parry') { yield 0.2; [att, def] = [def, att]; yield* strike(att, def, pick(['thrust', 'back', 'overhead']), pick(['hit', 'block']), 1.15); yield 0.5; return; } yield ans === 'hit' ? 0.55 : 0.32; } }
  function* leapSlam() { const att = pick(F), def = att.foe; att.c.play('leap'); att.push.addScaledVector(dir(att), -5.5); yield 0.85; yield* strike(att, def, 'slam', pick(['dodge', 'shield', 'hit', 'dodge'])); yield 0.5; }
  function* ranged() {
    const att = pick(F), def = att.foe; S.shot = 'wide'; if (dist() < 3.6) { att.c.play('leap'); att.push.addScaledVector(dir(att), -8); yield 0.8; } att.c.play('cast'); fx.sound.play('charge'); yield 1.02; const n = 4, ans = pick(['shield', 'shield', 'hit', 'dodge']);
    if (att === a) { for (let i = 0; i < n; i++) { att.c.staff.glowAt(p1); const to = def.c.chest(V()).add(V(rnd(-0.2, 0.2), rnd(-0.15, 0.2), rnd(-0.2, 0.2))); fx.sound.play('chime'); if (i === 1 && ans === 'shield') fx.shield(def.c.chest(V()), def.c.st.yaw, def.colour); if (i === 1 && ans === 'dodge') { def.c.play('dodge'); const d = dir(def); def.push.set(d.z, 0, -d.x).multiplyScalar(6); } const k = i; fx.orb(p1, to, att.colour, 0.42, p => { fx.flash(p, att.colour, 0.9); fx.burst(p, att.colour, 20, 3.5); if (ans === 'hit' && k === n - 1) { def.c.play('hit'); hurt(def, 13); def.push.addScaledVector(dir(att), 5); shake(0.09); fx.sound.play('thud'); } }, rnd(0.1, 0.6)); yield 0.13; } yield 0.8; }
    else { const target = def.c.chest(V()); if (ans === 'shield') fx.shield(target, def.c.st.yaw, def.colour); if (ans === 'dodge') { def.c.play('dodge'); const d = dir(def); def.push.set(d.z, 0, -d.x).multiplyScalar(6.5); } for (let i = 0; i < 4; i++) { att.c.staff.glowAt(p1); const e = target.clone().add(V(rnd(-0.25, 0.25), rnd(-0.3, 0.3), rnd(-0.25, 0.25))); if (ans === 'dodge') e.y = 0.05; fx.bolt(p1, e, '#b58cff', 0.3, 0.07); fx.flash(e, '#c9a8ff', 0.9); fx.burst(e, '#b58cff', 16, 4); fx.sound.play('zap'); if (i === 1 && ans === 'hit') { def.c.play('hit'); hurt(def, 13); def.push.addScaledVector(dir(att), 5.5); shake(0.1); } yield 0.1; } if (ans === 'dodge') fx.scorch(target, '#9a5cff'); yield 0.7; }
  }
  function* clash() {
    S.wantClash = false; S.shot = 'clash'; say('Lanternlight against storm'); a.face = b; b.face = a; for (const f of F) { const d = dir(f).clone().multiplyScalar(-1); f.c.play('leap'); f.push.addScaledVector(d, Math.max(0, 6.7 - dist()) * 2.6); } yield 0.95; a.c.play('beam'); b.c.play('beam'); fx.sound.play('charge'); yield 0.62; const win = pick(F); let t = 0; fx.sound.play('boom');
    while (t < 2.2) { t += dtNow; const e = Math.min(1, t * 5), k = 0.5 + 0.11 * Math.sin(t * 5) + 0.05 * Math.sin(t * 13) + (win === a ? 1 : -1) * 0.36 * Math.max(0, (t - 1.5) / 0.7) ** 2; a.c.tip(p1); b.c.tip(p2); const m = V().lerpVectors(p1, p2, clamp(k, 0.1, 0.9)), w = 0.13 + 0.03 * Math.sin(t * 40); bA.set(p1, m, e, now, w); bB.set(p2, m, e, now, w); fx.burst(m, Math.random() < 0.5 ? '#59ffe0' : '#a77bff', 4, 4.5, { size: 0.07 }); if (Math.random() < 0.3) fx.flash(m, Math.random() < 0.5 ? '#8ffff0' : '#c4a4ff', 1.6, 0.14); if (Math.random() < 0.12) fx.bolt(m, V(m.x + rnd(-2, 2), 0.05, m.z + rnd(-2, 2)), '#b58cff', 0.2, 0.04); shake(0.045); S.mid = m; yield 0; }
    say(''); bA.off(); bB.off(); const m = S.mid.clone(); fx.flash(m, '#ffffff', 5, 0.45); fx.ring(m.clone().setY(0.04), '#59ffe0', 6); fx.ring(m.clone().setY(0.05), '#a77bff', 4.2); fx.ring(m, '#ffffff', 2.4, V(0.3, 0.2, 1)); fx.burst(m, '#59ffe0', 90, 8); fx.burst(m, '#a77bff', 90, 8); fx.dust(m, 16, 2.2); fx.scorch(m, win.colour); fx.sound.play('boom'); shake(0.24); slow(0.16, 0.32); hooks.pulse?.();
    const l = win.foe; l.c.play('hit'); l.push.addScaledVector(dir(win), 9); hurt(l, 24); win.push.addScaledVector(dir(win), -2.5); win.c.play('block'); yield 1.3; S.shot = 'side';
  }
  function* finish() {
    const l = a.hp <= 0 ? a : b, w = l.foe; S.wins[w === a ? 0 : 1]++; S.shot = 'winner'; S.hero = w; slow(0.3, 0.5); yield 0.5; l.combat = w.combat = 0; l.c.play('kneel'); say(`${w === a ? 'Toren' : 'Ilva'} takes the bout`); yield 0.9; w.c.play('victory'); fx.sound.play('chime'); hooks.pulse?.(); yield 2.9; say('');
    toward(w, 1.5); w.speed = 1.3; S.shot = 'side'; yield 1.6; w.goal = null; a.c.play('bow'); b.c.play('bow'); yield 2.4; a.hp = b.hp = 100; hooks.hp?.(100, 100);
  }
  function* bout() {
    a.face = b; b.face = a; a.combat = b.combat = 0; S.shot = 'intro'; a.goal = V(-1.9, 0, 0); b.goal = V(1.9, 0, 0); a.speed = b.speed = 1.6; yield* until(() => a.c.st.pos.distanceTo(a.goal) < 0.25 && b.c.st.pos.distanceTo(b.goal) < 0.25, 6); a.goal = b.goal = null; yield 0.4; a.c.play('bow'); b.c.play('bow'); yield 2; a.combat = b.combat = 1; say('Begin'); yield 0.8; say(''); S.shot = 'side'; let n = 0;
    while (a.hp > 0 && b.hp > 0) { n++; if (S.wantClash || n % 5 === 0) yield* clash(); else { const m = Math.random(); yield* (m < 0.6 ? flurry() : m < 0.8 ? leapSlam() : ranged()); } a.speed = b.speed = 0; if (a.hp <= 0 || b.hp <= 0) break; S.shot = pick(['side', 'side', 'low', 'wide']); yield* circle(rnd(0.7, 1.7)); }
    yield 0.35; yield* finish(); yield* breather();
  }
  function* breather() { const g = [amble(a, 3), amble(b, 3)], w = [0, 0.7]; S.shot = 'wide'; let t = 0; while (t < 11) { t += dtNow; F.forEach((f, i) => { if (!g[i]) return; if (w[i] > 0) { w[i] -= dtNow; return; } const r = g[i].next(); if (r.done) g[i] = null; else w[i] = r.value; }); yield 0; } }
  // unscripted wandering
  function* amble(f, n = 1e9) {
    f.combat = 0; f.face = null; while (n-- > 0) { let q, tries = 0; do { const t = rnd(0, 6.28), R = rnd(1.4, 5.2); q = V(Math.sin(t) * R, 0, Math.cos(t) * R); } while (++tries < 12 && (q.distanceTo(f.foe.c.st.pos) < 1.7 || q.distanceTo(f.c.st.pos) < 1.8)); f.goal = q; f.speed = rnd(1.05, 1.5); f.look = null; yield* until(() => f.c.st.pos.distanceTo(q) < 0.25, 7); f.goal = null; yield 0.4; const act = pick(['wave', 'bless', 'think', 'look', 'greet']); if (act === 'wave') { f.face = 'viewer'; f.look = 'viewer'; yield 0.7; f.c.play('wave'); yield 3; } else if (act === 'greet') { f.face = f.foe; f.look = f.foe; yield 0.6; f.c.play('bow'); yield 2.2; } else if (act === 'look') { f.face = V(f.c.st.pos.x * 4, 0, f.c.st.pos.z * 4); yield rnd(2, 3.4); } else { if (act === 'bless') { fx.sound.play('chime'); hooks.bless?.(f); } f.c.play(act); yield act === 'bless' ? 4.6 : 4; } f.face = null; }
  }
  const forever = function* () { while (true) yield* bout(); };
  function setMode(m, level) { if (S.mode === 'play' && play.phase !== 'off') play.quit(); S.mode = m; S.slow = 1; S.slowT = 0; for (const f of F) { f.push.set(0, 0, 0); f.look = null; f.meter = 0; } bA.off(); bB.off(); wait = 0; a.goal = b.goal = null; a.combat = b.combat = 0; say(''); if (m === 'play') { script = null; solo = []; play.start(level); } else if (m === 'duel') { a.hp = b.hp = 100; hooks.hp?.(100, 100); script = forever(); } else { script = null; solo = [amble(a), amble(b)]; soloW = [0.2, 1.2]; S.shot = 'wide'; } }
  const play = buildPlay(F, fx, S, { dir, contact, slow, shake, say, beams: [bA, bB], hp: () => { hooks.hp?.(a.hp, b.hp); hooks.wins?.(play.wins); }, note: t => hooks.note?.(t), pulse: () => hooks.pulse?.(), end: (won, p) => hooks.end?.(won, p) });
  setMode('duel');

  function update(t, real, viewer) {
    if (S.slowT > 0) { S.slowT -= real; if (S.slowT <= 0) S.slow = 1; } const dt = real * S.slow; dtNow = dt; now = t; S.shake = Math.max(0, S.shake - real * 0.42); S.shotT += real;
    if (S.mode === 'play') play.tick(dt); else if (script) { wait -= dt; let guard = 0; while (wait <= 0 && guard++ < 4) { const r = script.next(); if (r.done) break; if (!r.value) { wait = 0; break; } wait += r.value; } } else solo.forEach((g, i) => { soloW[i] -= dt; if (soloW[i] <= 0) soloW[i] = g.next().value || 0; });
    for (const f of F) {
      const s = f.c.st; s.combat += (f.combat - s.combat) * Math.min(1, dt * 5); p1.set(0, 0, 0); if (f.goal) { p1.subVectors(f.goal, s.pos).setY(0); const d = p1.length(); if (d > 0.05) p1.multiplyScalar(Math.min(f.speed, d * 3.5) / d); else p1.set(0, 0, 0); } const k = Math.min(1, dt * 8); f.v ||= V(); f.v.lerp(p1, k); f.push.multiplyScalar(Math.exp(-dt * 5.2)); s.vel.copy(f.v); if (!s.clip) s.vel.addScaledVector(f.push, 0.6); s.pos.addScaledVector(f.v, dt).addScaledVector(f.push, dt); const R = Math.hypot(s.pos.x, s.pos.z); const lim = S.mode === 'play' ? 4.9 : ARENA; if (R > lim) s.pos.multiplyScalar(lim / R).setY(0);
      let y = s.yaw; if (f.face === 'viewer') y = Math.atan2(viewer.x - s.pos.x, viewer.z - s.pos.z); else if (f.face) { const q = f.face.c ? f.face.c.st.pos : f.face; y = Math.atan2(q.x - s.pos.x, q.z - s.pos.z); } else if (f.v.lengthSq() > 0.04) y = Math.atan2(f.v.x, f.v.z); const dy = ((y - s.yaw + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; s.yaw += dy * (1 - Math.exp(-dt * (f.combat ? 11 : 5)));
    }
    const sep = p1.subVectors(b.c.st.pos, a.c.st.pos).setY(0), d = sep.length(); if (d < 1.05) { sep.multiplyScalar((1.05 - d) / 2 / (d || 1)); a.c.st.pos.sub(sep); b.c.st.pos.add(sep); }
    for (const f of F) {
      const s = f.c.st, look = f.look === 'viewer' || (!f.look && !f.combat && !(f.face && f.face.c) && viewer.distanceTo(s.pos) < 5.5) ? viewer : f.combat || (f.face && f.face.c) || f.look ? f.foe.c.head.G.getWorldPosition(p2).add(p3.set(0, 0.1, 0)) : p2.set(s.pos.x + Math.sin(s.yaw) * 6, 1.6, s.pos.z + Math.cos(s.yaw) * 6);
      f.c.update(t, dt, look); f.c.mid(f.inner); f.c.tip(f.outer); f.trail.step(f.inner, f.outer, s.tipV, dt); f.blob.position.set(s.pos.x, 0.012, s.pos.z); f.blob.material.opacity = 0.5 * (1 - Math.min(0.8, s.cur.jy)); const h = Math.floor(s.phase * 2); if (h !== f.stepped && s.amt > 0.4) { f.stepped = h; fx.sound.play('step'); }
    }
    return dt;
  }
  // cinematic camera
  const cam = { yaw: 0.3, d: 5, y: 1.1, side: 1, c: V(0, 1, 0) };
  function shot(camera, dt, user) {
    const m = p1.addVectors(a.c.st.pos, b.c.st.pos).multiplyScalar(0.5), ax = Math.atan2(b.c.st.pos.x - a.c.st.pos.x, b.c.st.pos.z - a.c.st.pos.z), sp = dist(), need = (sp / 2 + 1.15) / (0.344 * camera.aspect); let y0 = ax + Math.PI / 2; const turn = q => ((q + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; if (Math.abs(turn(y0 - cam.yaw)) > Math.PI / 2) y0 += Math.PI; let D = Math.max(3.7, need), H = 1.35, look = 1.02, off = 0.12 * Math.sin(now * 0.21);
    if (S.shot === 'low') { H = 0.42; look = 1.12; off += 0.35; } else if (S.shot === 'wide') { D *= 1.12; H = 2.1; } else if (S.shot === 'intro') { D *= 1.05; H = 1.2; } else if (S.shot === 'clash') { D *= 1.04; H = 0.95; off = 0.42 * Math.sin(now * 0.5); } else if (S.shot === 'winner' && S.hero) { m.lerp(S.hero.c.st.pos, 0.12); D *= 1.06; H = 0.8; look = 1.18; }
    const k = 1 - Math.exp(-dt * 2.1); cam.yaw += turn(y0 + off - cam.yaw) * k * 0.8; cam.d += (D - cam.d) * k; cam.y += (H - cam.y) * k; cam.c.lerp(p2.set(m.x, look, m.z), 1 - Math.exp(-dt * 4.5)); const Y = cam.yaw + user.yaw, r = clamp(cam.d * user.zoom, 1.2, 14), P = clamp(user.pitch, -0.2, 1.1);
    camera.position.set(cam.c.x + Math.sin(Y) * r * Math.cos(P), Math.max(0.15, cam.y + Math.sin(P) * r), cam.c.z + Math.cos(Y) * r * Math.cos(P)); const R = Math.hypot(camera.position.x, camera.position.z); if (R > 6.35) { camera.position.x *= 6.35 / R; camera.position.z *= 6.35 / R; } camera.lookAt(cam.c);
    // stay inside the ring of lamps; open the lens instead of backing into them
    const have = camera.position.distanceTo(cam.c), f = clamp(2 * Math.atan(0.344 * Math.max(1, r / have)) * 57.3, 38, 74); camera.fov += (f - camera.fov) * k; camera.updateProjectionMatrix();
  }
  return { play, update, shot, setMode, state: S, fighters: F, clash() { if (S.mode !== 'duel') setMode('duel'); S.wantClash = true; } };
}
