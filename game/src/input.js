// Keyboard and mouse input. Keys are read as a plain state object each frame;
// a mouse click sets a navigation target in world coordinates.
export function createInput(canvas, toWorld) {
  const keys = {
    thrust: false,
    left: false,
    right: false,
    brake: false,
    hardBrake: false,
    scan: false,
  };
  const input = {
    keys,
    navTarget: null,
    pressed: new Set(),
    consume(key) {
      const had = input.pressed.has(key);
      if (had) input.pressed.delete(key);
      return had;
    },
  };

  const down = (event) => {
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp': keys.thrust = true; break;
      case 'KeyA':
      case 'ArrowLeft': keys.left = true; break;
      case 'KeyD':
      case 'ArrowRight': keys.right = true; break;
      case 'KeyS':
      case 'ArrowDown': keys.brake = true; break;
      case 'Space': keys.hardBrake = true; event.preventDefault(); break;
      case 'KeyE': keys.scan = true; break;
      default: break;
    }
    if (['KeyM', 'KeyP', 'Enter', 'KeyR'].includes(event.code)) input.pressed.add(event.code);
  };
  const up = (event) => {
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp': keys.thrust = false; break;
      case 'KeyA':
      case 'ArrowLeft': keys.left = false; break;
      case 'KeyD':
      case 'ArrowRight': keys.right = false; break;
      case 'KeyS':
      case 'ArrowDown': keys.brake = false; break;
      case 'Space': keys.hardBrake = false; break;
      case 'KeyE': keys.scan = false; break;
      default: break;
    }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const screenX = (event.clientX - rect.left) * scaleX;
    const screenY = (event.clientY - rect.top) * scaleY;
    input.navTarget = toWorld(screenX, screenY);
  });
  return input;
}
