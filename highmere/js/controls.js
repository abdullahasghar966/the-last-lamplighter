// Player input: keyboard, mouse, touch buttons and gamepad, all feeding play.press() and play.input.
const KEYS = { KeyJ: 'light', KeyK: 'heavy', Space: 'dodge', KeyE: 'spell', KeyQ: 'clash' }, BLOCK = ['KeyL', 'ShiftLeft', 'ShiftRight'];
const DIR = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
export function buildControls(play, canvas, $, onPause) {
  const held = new Set(), touch = { x: 0, y: 0, block: false }; let padWas = {}, padBlock = false, padX = 0, padY = 0, live = false;
  addEventListener('keydown', e => {
    if (!live || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { onPause(); return; }
    if (KEYS[e.code]) { if (!e.repeat) play.press(KEYS[e.code]); e.preventDefault(); } else if (DIR[e.code] || BLOCK.includes(e.code)) { held.add(e.code); e.preventDefault(); }
  }); addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => { held.clear(); touch.block = false; });
  canvas.addEventListener('pointerdown', e => { if (live && e.pointerType === 'mouse') play.press(e.button === 2 ? 'heavy' : 'light'); }); canvas.addEventListener('contextmenu', e => { if (live) e.preventDefault(); });
  document.querySelectorAll('#moves button').forEach(b => { const k = b.dataset.move; b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'block') { touch.block = true; b.setPointerCapture(e.pointerId); } else play.press(k); }); const up = () => { if (k === 'block') touch.block = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('keydown', e => { if (e.code === 'Enter' && k !== 'block') play.press(k); }); });
  return {
    set live(v) { live = v; held.clear(); touch.x = touch.y = 0; touch.block = false; }, get live() { return live; }, stick(x, y) { touch.x = x; touch.y = -y; },
    poll() {
      const p = [...(navigator.getGamepads?.() || [])].find(Boolean); padX = padY = 0; padBlock = false;
      if (p) { const dz = v => (Math.abs(v) > 0.18 ? v : 0), on = i => !!p.buttons[i]?.pressed, map = { 2: 'light', 3: 'heavy', 0: 'dodge', 1: 'dodge', 7: 'spell', 6: 'clash' }; padX = dz(p.axes[0]) + on(15) - on(14); padY = -dz(p.axes[1]) + on(12) - on(13); padBlock = on(5) || on(4); for (const i in map) { if (on(i) && !padWas[i]) play.press(map[i]); padWas[i] = on(i); } if (on(9) && !padWas[9]) onPause(); padWas[9] = on(9); }
      let x = touch.x + padX, y = touch.y + padY; for (const k of held) if (DIR[k]) { x += DIR[k][0]; y += DIR[k][1]; } const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } play.input.x = x; play.input.y = y; play.input.block = touch.block || padBlock || BLOCK.some(k => held.has(k));
    }
  };
}
