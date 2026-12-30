export class InputHandler {
  constructor() {
    this.keys = new Set();
    this.jumpQueued = false;
    this.pauseCallback = null;
    this.startCallback = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  onPause(cb) {
    this.pauseCallback = cb;
  }

  onStart(cb) {
    this.startCallback = cb;
  }

  handleKeyDown(e) {
    const code = e.code;

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.repeat && (code === 'Space' || code === 'KeyP' || code === 'Escape')) {
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (this.pauseCallback) this.pauseCallback();
      return;
    }

    if (code === 'Enter' || code === 'Space') {
      if (this.startCallback && this.startCallback(code)) {
        return;
      }
    }

    if (code === 'Space') {
      this.jumpQueued = true;
    }

    this.keys.add(code);
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handleBlur() {
    this.keys.clear();
    this.jumpQueued = false;
  }

  get left() {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA');
  }

  get right() {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  get up() {
    return this.keys.has('ArrowUp') || this.keys.has('KeyW');
  }

  get down() {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS');
  }

  consumeJump() {
    if (this.jumpQueued) {
      this.jumpQueued = false;
      return true;
    }
    return false;
  }

  clearJump() {
    this.jumpQueued = false;
  }

  destroy() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
