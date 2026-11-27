// input.js — keyboard and mouse, and nothing else. The game asks this
// module what the player did; it never touches the DOM itself.
export function createInput() {
  return {
    queue: [], // actions waiting to be consumed: 'up','down','jump','duck','pause','confirm'
    duckHeld: false,
    pointer: { x: 0, y: 0, clicked: false },
    anyKey: false,
  };
}

// Wire the listeners. `onFirstGesture` fires once, the first time the
// player presses a key or clicks, so audio can start (browsers demand a
// gesture before sound).
export function bindInput(input, canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) {
      gestured = true;
      onFirstGesture();
    }
  };

  window.addEventListener('keydown', (event) => {
    gesture();
    input.anyKey = true;
    const key = event.key;
    if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      input.queue.push('up');
      event.preventDefault();
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      input.queue.push('down');
      event.preventDefault();
    } else if (key === ' ') {
      input.queue.push('jump');
      event.preventDefault();
    } else if (key === 'Shift' || key === 'x' || key === 'X') {
      input.duckHeld = true;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      input.queue.push('pause');
    } else if (key === 'r' || key === 'R' || key === 'Enter') {
      input.queue.push('confirm');
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'Shift' || event.key === 'x' || event.key === 'X') {
      input.duckHeld = false;
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.pointer.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.pointer.clicked = true;
    input.queue.push('click');
  });

  // Keep the game honest when the tab loses focus: no stuck duck.
  window.addEventListener('blur', () => {
    input.duckHeld = false;
  });
}

// Take and clear the queued actions for this frame.
export function drainInput(input) {
  const actions = input.queue;
  input.queue = [];
  const click = input.pointer.clicked;
  input.pointer.clicked = false;
  return { actions, click, pointer: { x: input.pointer.x, y: input.pointer.y } };
}
