// Keyboard + pointer-lock mouse. Look deltas accumulate between frames and are consumed once
// per tick, so frame rate never changes mouse feel.

export function createInput(canvas) {
  const keys = new Set();
  let dx = 0;
  let dy = 0;
  let locked = false;

  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('click', () => {
    if (!locked) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
  });
  window.addEventListener('mousemove', (e) => {
    if (!locked) return;
    dx += e.movementX;
    dy += e.movementY;
  });

  return {
    isDown: (code) => keys.has(code),
    get locked() {
      return locked;
    },
    consumeLook() {
      const out = { dx, dy };
      dx = 0;
      dy = 0;
      return out;
    },
  };
}
