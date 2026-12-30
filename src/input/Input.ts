export interface InputState {
  forward: boolean; back: boolean; left: boolean; right: boolean;
  run: boolean; jump: boolean; crouch: boolean;
  collect: boolean; operate: boolean; interact: boolean;
  pause: boolean; vacuumToggle: boolean;
}

export class Input {
  state: InputState = { forward: false, back: false, left: false, right: false, run: false, jump: false, crouch: false, collect: false, operate: false, interact: false, pause: false, vacuumToggle: false };
  private keys = new Set<string>();
  onPause: (() => void) | null = null;
  onInteract: (() => void) | null = null;
  onVacuumToggle: (() => void) | null = null;
  pointerLocked = false;
  /**
   * Vertical mouse travel accumulated while the left button is held. The manual press is worked by
   * *dragging the lever down* rather than by holding a key, so the look handler has to hand that
   * distance to the game instead of only steering the camera.
   */
  dragDY = 0;

  constructor(private el: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.sync();
      if (e.code === 'Escape') this.onPause?.();
      if (e.code === 'KeyE') this.onInteract?.();
      if (e.code === 'KeyV') this.onVacuumToggle?.();
      if (e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); this.sync(); });
    window.addEventListener('blur', () => { this.keys.clear(); this.sync(); });
    el.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.state.operate = true; }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.state.operate = false; });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === el;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked || !this.onLook) return;
      this.onLook(e.movementX, e.movementY);
      if (this.state.operate) this.dragDY += Math.max(0, e.movementY);
    });
  }
  onLook: ((dx: number, dy: number) => void) | null = null;
  /** Read and clear the accumulated drag (pixels of downward travel since the last call). */
  consumeDrag(): number { const d = this.dragDY; this.dragDY = 0; return d; }

  private sync(): void {
    const k = this.keys;
    this.state.forward = k.has('KeyW') || k.has('ArrowUp');
    this.state.back = k.has('KeyS') || k.has('ArrowDown');
    this.state.left = k.has('KeyA') || k.has('ArrowLeft');
    this.state.right = k.has('KeyD') || k.has('ArrowRight');
    this.state.run = k.has('ShiftLeft') || k.has('ShiftRight');
    this.state.jump = k.has('Space');
    this.state.crouch = k.has('ControlLeft') || k.has('KeyC');
    this.state.collect = k.has('KeyE');
  }
  requestLock(): void {
    if (!this.pointerLocked && this.el.requestPointerLock) {
      try { this.el.requestPointerLock(); } catch { /* touch devices skip */ }
    }
  }
}
