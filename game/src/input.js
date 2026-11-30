// input.js — keyboard and mouse, translated into one small state object.
// One job: tell the game what the player is doing right now.

export class InputState {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered: consumed once by the game loop
    this.mouseX = null; // canvas x of the pointer, null until it moves
    this.mouseActive = false;
    this.clicked = false; // edge-triggered click flag

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
        event.preventDefault(); // stop the page scrolling under the game
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      this.mouseX = (event.clientX - rect.left) * scale;
      this.mouseActive = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) this.clicked = true;
    });
  }

  /** -1 left, +1 right, 0 idle (arrows or A/D). */
  steerDirection() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  /** True once for the frame the key went down; then cleared. */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** True once for the frame the mouse button went down; then cleared. */
  wasClicked() {
    return this.clicked;
  }

  /** Edge flags live for exactly one game frame. */
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
