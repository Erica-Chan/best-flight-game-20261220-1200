// Emberline Rescue — keyboard and mouse flight controls.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false };
  const pressed = new Set();

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (event.clientY / window.innerHeight - 0.5) * 2;
    mouse.active = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.active = false; });

  return {
    // Held-state flight input for the sim, mouse blended over keys.
    flight() {
      const has = (...names) => names.some((n) => keys.has(n));
      let bank = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0);
      let pitch = (has('arrowup') ? 1 : 0) - (has('arrowdown') ? 1 : 0);
      if (mouse.active && bank === 0) bank = Math.max(-1, Math.min(1, mouse.x * 1.5));
      if (mouse.active && pitch === 0) pitch = Math.max(-1, Math.min(1, -mouse.y * 1.4));
      return {
        throttle: (has('w') ? 1 : 0) - (has('s') ? 1 : 0),
        pitch,
        bank,
        drop: has(' ', 'f'),
        brake: has('shift'),
      };
    },
    // One-shot key presses since the last frame (menus, pause, restart).
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
  };
}
