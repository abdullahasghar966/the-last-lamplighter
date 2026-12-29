// Camera, controls, post-processing, VR.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { StereoEffect } from 'three/addons/effects/StereoEffect.js';
import { buildCharacter, CAST } from './cast.js';
import { buildCity } from './city.js';
import { buildDuel } from './duel.js';
import { buildControls } from './controls.js';
import { buildFX, buildSound } from './vfx.js';
import { buildWorld, groundY } from './world.js';
import { clamp, wind } from './sculpt.js';
import { loadPack, freePack } from './pack.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = $('view');
let done = 0; const STEPS = 15;
const step = async msg => { $('stage').textContent = msg; $('bar').style.width = `${Math.round(++done / STEPS * 100)}%`; await new Promise(r => setTimeout(r, 25)); };

async function start() {
  await loadPack(globalThis.PACK_URL);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = /[?&]debug/.test(location.search); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.xr.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.03, 900), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', modest = /Intel|Mali|Adreno|PowerVR|SwiftShader|Basic Render/i.test(gpu) || matchMedia('(pointer: coarse)').matches;
  const world = await buildWorld(scene, renderer, step, modest), city = await buildCity(scene, step, world, modest), toren = await buildCharacter(CAST.toren, step, modest), ilva = await buildCharacter(CAST.ilva, step, modest); scene.add(toren.root, ilva.root);
  const sound = buildSound(), fx = buildFX(scene, sound), duel = buildDuel(toren, ilva, fx, { hp: (a, b) => { $('hpa').style.width = `${a}%`; $('hpb').style.width = `${b}%`; }, say: t => { $('say').textContent = t; $('say').classList.toggle('on', !!t); }, pulse: () => world.pulse(), wins: w => { document.querySelectorAll('#bars em').forEach((e, i) => { e.textContent = duel?.state.mode === 'play' ? '●'.repeat(w[i]) + '○'.repeat(Math.max(0, 2 - w[i])) : ''; }); }, note: t => { const n = $('tip'); n.textContent = t; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); }, end: (won, p) => showPanel(won ? 'You win the match' : 'Ilva wins this time', `Hits landed: ${p.stats.hits}. Perfect parries: ${p.stats.parries}. Dodges: ${p.stats.dodges}.`, 'Fight again'), bless: f => { if (f.c === toren) setTimeout(() => world.pulse(), 700); } });
  let mood = 'dusk'; const setMood = n => { mood = n; world.setMood(n); city.setMood(n); }; setMood(mood);

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: modest ? 0 : 4 }), composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.6, 1.0);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); if (modest) composer.addPass(new FXAAPass());
  const stereo = new StereoEffect(renderer); stereo.setEyeSeparation(0.062);
  if (modest) world.light(false); renderer.shadowMap.autoUpdate = false;
  let ratio = Math.min(devicePixelRatio, modest ? 1 : 1.75), split = false, tick = 0, high = false;
  let sw = 0, sh = 0; const size = () => { const w = sw = innerWidth, h = sh = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); if (split) stereo.setSize(w, h); else { renderer.setSize(w, h, false); composer.setSize(w, h); } };
  size();

  // ---------- desktop and touch ----------
  const orb = { yaw: 0.6, pitch: 0.06, dist: 2.6, y: 1.1 }, cur = { ...orb }, user = { yaw: 0, pitch: 0, zoom: 1 }, walk = { on: false, yaw: 0, pitch: 0, pos: new THREE.Vector3(0.9, 0, 3.4) }, keys = {}, ptr = new Map(); let idle = 99, pinch = 0, stick = [0, 0];
  let view = 'duel'; const setView = v => { view = v; setWalk(false); idle = 0; user.yaw = user.pitch = 0; user.zoom = 1; const c = v === 'toren' ? toren : ilva; if (v !== 'duel') { orb.yaw = 0.35; orb.pitch = 0.05; orb.dist = innerWidth < innerHeight ? 3.1 : 2.3; orb.y = 1.22; } document.querySelectorAll('[data-view]').forEach(x => x.setAttribute('aria-pressed', x.dataset.view === v)); };
  canvas.addEventListener('pointerdown', e => { if (playing()) return; canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY]); idle = 0; });
  canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; idle = 0;
    if (ptr.size > 1) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { orb.dist = clamp(orb.dist * pinch / d, 0.6, 9); user.zoom = clamp(user.zoom * pinch / d, 0.35, 2); } pinch = d; return; }
    if (walk.on || split) { walk.yaw += dx * 0.0042; walk.pitch = clamp(walk.pitch + dy * 0.0042, -1.3, 1.3); } else if (view === 'duel') { user.yaw -= dx * 0.0065; user.pitch = clamp(user.pitch + dy * 0.004, -0.2, 1.1); } else { orb.yaw -= dx * 0.0065; orb.pitch = clamp(orb.pitch + dy * 0.005, -0.28, 1.2); } });
  const lift = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (p && e.type === 'pointerup' && Math.hypot(p[0] - p[2], p[1] - p[3]) < 5) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); for (const c of [toren, ilva]) if (ray.ray.intersectsBox(box.setFromCenterAndSize(c.chest(new THREE.Vector3()).setY(0.95), new THREE.Vector3(0.8, 1.9, 0.8)))) { setView(c.cfg.id); break; } } };
  const ray = new THREE.Raycaster(), box = new THREE.Box3(); canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing()) return; const z = Math.exp(e.deltaY * 0.001); user.zoom = clamp(user.zoom * z, 0.35, 2); orb.dist = clamp(orb.dist * z, 0.6, 9); orb.y = orb.dist < 1.5 ? 1.55 : orb.dist > 2.8 ? 1.0 : 1.22; idle = 0; }, { passive: false });
  const playing = () => duel.state.mode === 'play';
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  addEventListener('keydown', e => { if (playing() || !$('panel').hidden) return; if (e.ctrlKey || e.metaKey || e.altKey) return; if (MOVE.includes(e.code)) { keys[e.code] = 1; if (!walk.on) setWalk(true); e.preventDefault(); } if (e.target === document.body && e.code === 'Space') { cast(); e.preventDefault(); } if (e.code === 'Escape' && split) setSplit(false); }); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

  const cast = () => duel.clash();
  const mark = (id, on) => $(id).setAttribute('aria-pressed', on);
  function setWalk(on) { if (on && !walk.on) { const p = camera.getWorldPosition(new THREE.Vector3()), R = Math.hypot(p.x, p.z), k = Math.min(1, 14 / R) * Math.max(1, 1.1 / R); walk.pos.set(p.x * k, 0, p.z * k); walk.yaw = Math.atan2(p.x, p.z) * -1; walk.pitch = 0.02; } walk.on = on; mark('walk', on); $('pad').hidden = !(on && matchMedia('(pointer: coarse)').matches); }
  function setSplit(on) { split = on; document.body.classList.toggle('split', on); mark('split', on); if (on && !walk.on) setWalk(true); camera.fov = on ? 78 : 38; if (!on) { renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); } size(); if (on) askMotion(); }
  $('cast').onclick = cast; $('mode').onclick = () => { const d = duel.state.mode === 'duel'; duel.setMode(d ? 'wander' : 'duel'); $('mode').textContent = d ? 'Duel' : 'Wander'; $('bars').hidden = d; }; $('sound').onclick = () => { const on = sound.toggle(); mark('sound', on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; }; $('high').onclick = () => { high = !high; mark('high', high); ratio = high ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, modest ? 1 : 1.75); world.light(high || !modest); size(); }; $('walk').onclick = () => setWalk(!walk.on); $('split').onclick = () => setSplit(!split); $('leave').onclick = () => setSplit(false);
  document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => setView(b.dataset.view); });
  $('mood').onclick = () => { setMood(mood === 'dusk' ? 'night' : 'dusk'); $('mood').textContent = mood === 'dusk' ? 'Night' : 'Sunset'; };
  { const p = $('pad'), mv = e => { const b = p.getBoundingClientRect(), x = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1), y = clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1); stick = [x, y]; ctl.stick(x, y); p.firstElementChild.style.transform = `translate(${x * 32}px,${y * 32}px)`; }, up = () => { stick = [0, 0]; ctl.stick(0, 0); p.firstElementChild.style.transform = ''; }; p.onpointerdown = e => { p.setPointerCapture(e.pointerId); mv(e); }; p.onpointermove = e => { if (p.hasPointerCapture(e.pointerId)) mv(e); }; p.onpointerup = p.onpointercancel = up; }
  // ---------- playing as Toren ----------
  let paused = false, resume = false; const coarse = matchMedia('(pointer: coarse)').matches, ctl = buildControls(duel.play, canvas, $, () => (paused ? hidePanel() : showPanel('Paused', '', 'Continue', true)));
  function showPanel(title, text, go, canResume = false) { resume = canResume; paused = canResume; ctl.live = false; $('ptitle').textContent = title; $('ptext').textContent = text; $('ptext').hidden = !text; $('go').textContent = go; $('panel').hidden = false; $('panel').querySelector('fieldset').hidden = canResume; $('go').focus(); }
  function hidePanel() { $('panel').hidden = true; paused = false; if (playing()) { ctl.live = true; document.activeElement?.blur(); } }
  function leavePlay() { if (!playing()) return; ctl.live = false; paused = false; duel.setMode('duel'); document.body.classList.remove('play'); $('pad').hidden = true; $('mode').textContent = 'Wander'; $('bars').hidden = false; document.querySelectorAll('#bars em').forEach(e => { e.textContent = ''; }); setView('duel'); }
  $('play').onclick = () => showPanel('Fight as Toren', 'Face Ilva in a best of three. Block just before a hit lands to parry it. Red flashes break your guard, so dodge those.', 'Start the fight');
  $('go').onclick = () => { if (resume) return hidePanel(); const lv = document.querySelector('[name=level]:checked').value; setSplit(false); setView('duel'); duel.setMode('play', lv); document.body.classList.add('play'); $('bars').hidden = false; $('pad').hidden = !coarse; hidePanel(); };
  $('watch').onclick = () => { leavePlay(); hidePanel(); }; $('quit').onclick = () => showPanel('Paused', '', 'Continue', true); addEventListener('blur', () => { if (playing() && ctl.live && duel.play.phase === 'fight') showPanel('Paused', '', 'Continue', true); });
  // phone-in-a-viewer head tracking
  const dev = { q: null, e: new THREE.Euler(), z: new THREE.Vector3(0, 0, 1), s: new THREE.Quaternion(), r: new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2) }; let listening = false;
  async function askMotion() { if (listening || !('DeviceOrientationEvent' in window)) return; try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return; } catch { return; } listening = true; addEventListener('deviceorientation', e => { if (e.alpha == null) return; const d = Math.PI / 180; dev.e.set(e.beta * d, e.alpha * d, -e.gamma * d, 'YXZ'); (dev.q ||= new THREE.Quaternion()).setFromEuler(dev.e).multiply(dev.r).multiply(dev.s.setFromAxisAngle(dev.z, -(screen.orientation?.angle || 0) * d)); }); }

  // ---------- headset ----------
  const vr = $('vr'), note = t => { $('note').textContent = t; $('note').hidden = !t; }; let vrOK = false;
  try { vrOK = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch { /* blocked by the host page */ }
  vr.onclick = async () => { if (!vrOK) { note(self !== top ? 'This viewer blocks headsets. Run the local copy in a VR browser, or use Split view with a phone viewer.' : 'No VR headset found. Connect one and reload, or use Split view with a phone viewer.'); setTimeout(() => note(''), 7000); return; }
    try { if (renderer.xr.isPresenting) return renderer.xr.getSession().end(); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); setSplit(false); await renderer.xr.setSession(s); } catch (e) { note(`The headset did not start: ${e.message}`); setTimeout(() => note(''), 7000); } };
  renderer.xr.addEventListener('sessionstart', () => { leavePlay(); hidePanel(); camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); rig.position.set(0, 0, 6.2); rig.rotation.set(0, 0, 0); world.light(false); }); renderer.xr.addEventListener('sessionend', () => { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); world.light(!modest); size(); });
  const wandM = new THREE.MeshStandardMaterial({ color: 0xc08a3e, metalness: 1, roughness: 0.3 }), orbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x59ffe0).multiplyScalar(1.6) }); for (const i of [0, 1]) { const c = renderer.xr.getController(i), w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.17, 12).rotateX(-Math.PI / 2).translate(0, 0, -0.03), wandM), g = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), orbM); g.position.z = -0.13; c.add(w, g); c.addEventListener('selectstart', cast); c.addEventListener('squeezestart', () => $('mode').click()); rig.add(c); }
  let snap = true; const head = new THREE.Vector3(), eul = new THREE.Euler();
  const keep = p => { const R = Math.hypot(p.x, p.z); if (R > 15.5) { p.x *= 15.5 / R; p.z *= 15.5 / R; }  for (const c of [toren, ilva]) { const q = c.st.pos, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 0.7) { p.x = q.x + dx * 0.7 / (d || 1); p.z = q.z + dz * 0.7 / (d || 1); } } };
  function vrMove(dt) { const s = renderer.xr.getSession(); if (!s) return; for (const src of s.inputSources) { const a = src.gamepad?.axes; if (!a) continue; const x = a[2] ?? a[0] ?? 0, y = a[3] ?? a[1] ?? 0;
    if (src.handedness === 'left' && Math.hypot(x, y) > 0.15) { eul.setFromQuaternion(renderer.xr.getCamera().getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); const c = Math.cos(eul.y), n = Math.sin(eul.y); rig.position.x += (x * c + y * n) * dt * 1.7; rig.position.z += (-x * n + y * c) * dt * 1.7; keep(rig.position); rig.position.y = groundY(rig.position.x, rig.position.z); }
    if (src.handedness === 'right') { if (Math.abs(x) > 0.7 && snap) { snap = false; renderer.xr.getCamera().getWorldPosition(head); const t = -Math.sign(x) * Math.PI / 6; rig.position.sub(head).applyAxisAngle(new THREE.Vector3(0, 1, 0), t).add(head); rig.rotation.y += t; } if (Math.abs(x) < 0.3) snap = true; } } }

  // ---------- frame loop ----------
  const clock = new THREE.Clock(), eye = new THREE.Vector3(), lamp = new THREE.Vector3(); const follow = new THREE.Vector3(); let fy = 0, T = 0, frames = 0, spent = 0, manual = false;
  function frame(dt) {
    if (paused) dt = 0; if (playing()) { ctl.poll(); $('ma').style.width = `${duel.play.me.meter}%`; $('mb').style.width = `${duel.play.foe.meter}%`; $('ma').classList.toggle('full', duel.play.me.meter >= 100); }
    if (!renderer.xr.isPresenting && (sw !== innerWidth || sh !== innerHeight)) size();
    T += dt; wind.uTime.value = T;
    if (renderer.xr.isPresenting) { vrMove(dt); renderer.xr.getCamera().getWorldPosition(eye); }
    else if (walk.on) { const f = (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0) - stick[1], s = (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0) + stick[0], c = Math.cos(walk.yaw), n = Math.sin(walk.yaw), v = dt * 2.1; walk.pos.x += (f * n + s * c) * v; walk.pos.z += (-f * c + s * n) * v; keep(walk.pos);
      camera.position.set(walk.pos.x, groundY(walk.pos.x, walk.pos.z) + 1.62 + (f || s ? 0.018 * Math.sin(T * 9) : 0), walk.pos.z); if (split && dev.q) camera.quaternion.copy(dev.q); else camera.rotation.set(-walk.pitch, -walk.yaw, 0, 'YXZ'); }
    else if (view === 'duel') { if (playing()) duel.play.shot(camera, dt); else { idle += dt; if (idle > 5) { const k = 1 - Math.exp(-dt * 0.8); user.yaw -= user.yaw * k; user.pitch -= user.pitch * k; } duel.shot(camera, dt, user); } if (!calm && duel.state.shake > 0.002) { const s = duel.state.shake; camera.position.x += Math.sin(T * 71) * s * 0.35; camera.position.y += Math.sin(T * 83 + 1) * s * 0.35; camera.rotation.z += Math.sin(T * 67) * s * 0.06; } }
    else { const c = view === 'toren' ? toren : ilva, p = c.st.pos, k = 1 - Math.exp(-dt * 6); for (const q in cur) cur[q] += (orb[q] - cur[q]) * k; follow.lerp(p, 1 - Math.exp(-dt * 8)); const y = cur.yaw + (fy += (((c.st.yaw - fy + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI) * (1 - Math.exp(-dt * 1.6))), n = Math.cos(cur.pitch); camera.position.set(follow.x + Math.sin(y) * n * cur.dist, Math.max(0.12, cur.y + Math.sin(cur.pitch) * cur.dist), follow.z + Math.cos(y) * n * cur.dist); camera.lookAt(follow.x, cur.y, follow.z); }
    if (!renderer.xr.isPresenting && !split && (walk.on || view !== 'duel')) { const f = walk.on ? 55 : 38; if (Math.abs(camera.fov - f) > 0.05) { camera.fov += (f - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); } if (!walk.on) { const R = Math.hypot(camera.position.x, camera.position.z); if (R > 6.5) { camera.position.x *= 6.5 / R; camera.position.z *= 6.5 / R; camera.lookAt(follow.x, cur.y, follow.z); } } }
    if (!renderer.xr.isPresenting) { camera.updateMatrixWorld(); camera.getWorldPosition(eye); }
    const fd = duel.update(T, dt, eye); toren.staff.glowAt(lamp); world.update(T, dt, toren.st.glow, lamp, eye); city.update(T, eye); fx.update(fd, innerHeight * ratio * 0.9);
    renderer.shadowMap.needsUpdate = tick++ % (modest && !high ? 2 : 1) === 0;
    if (renderer.xr.isPresenting) renderer.render(scene, camera); else if (split) stereo.render(scene, camera); else composer.render(dt);
  }
  freePack(); $('stage').textContent = 'Lighting the lanterns'; $('bar').style.width = '96%'; setView('duel'); renderer.setRenderTarget(composer.renderTarget1); await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 45000))]); renderer.setRenderTarget(null); frame(1 / 60); // compile and draw once behind the loading screen
  renderer.setAnimationLoop(() => { const raw = clock.getDelta(), dt = Math.min(raw, 0.05); if (manual) return; frame(dt); if (!renderer.xr.isPresenting && T > 5 && raw < 0.25) { frames++; spent += raw; if (spent > 2) { const fps = frames / spent; if (!high && fps < 28 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.88); size(); if (fps < 22) world.light(false); } frames = spent = 0; } } });
  $('bar').style.width = '100%'; document.body.classList.add('ready'); $('load').inert = true;
  setView('duel');
  // handle for checking still frames
  window.highmere = { composer, bloom, modest, scene, camera, toren, ilva, duel, fx, world, city, renderer, orb, cur, user, walk, setView, setMood, ctl, showPanel, still(n = 1, dt = 1 / 30) { manual = true; for (let i = 0; i < n; i++) frame(dt); Object.assign(cur, orb); frame(0.001); }, play() { manual = false; } };
}
start().catch(e => { console.error(e); $('stage').textContent = 'The scene could not start. It needs a browser with WebGL 2 and hardware acceleration switched on.'; $('bar').parentElement.hidden = true; });
