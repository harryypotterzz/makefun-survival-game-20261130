// Emberfall Isle — keyboard input. Plain key state plus an edge-triggered
// "pressed this frame" set that the update step consumes.
const keysDown = {};
const keysPressed = {};

function inputInit() {
  window.addEventListener('keydown', function (e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!keysDown[k]) keysPressed[k] = true;
    keysDown[k] = true;
  });
  window.addEventListener('keyup', function (e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keysDown[k] = false;
  });
  window.addEventListener('blur', function () {
    for (const k in keysDown) keysDown[k] = false;
  });
}

function keyHeld() {
  for (let i = 0; i < arguments.length; i++) {
    if (keysDown[arguments[i]]) return true;
  }
  return false;
}

function keyHit() {
  for (let i = 0; i < arguments.length; i++) {
    if (keysPressed[arguments[i]]) return true;
  }
  return false;
}

function endFrameInput() {
  for (const k in keysPressed) delete keysPressed[k];
}
