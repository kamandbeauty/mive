import * as THREE from 'three';
import { EYE_HEIGHT, LOT_W, LOT_D } from '../core/Config';
import type { InputState } from '../input/Input';

export class PlayerController {
  position = new THREE.Vector3(4, EYE_HEIGHT, 4);
  yaw = Math.PI; // facing shed/mountain initially? shed at -11, so face -z
  pitch = 0;
  velocity = new THREE.Vector3();
  grounded = true;
  private bobPhase = 0;
  private stepAcc = 0;
  onStep: ((surface: 'grass' | 'concrete' | 'asphalt' | 'cans') => void) | null = null;
  headBob = 0.6; sensitivity = 1; fov = 75; shake = 0.5;

  constructor(private camera: THREE.PerspectiveCamera) {
    this.yaw = 0.47; // look toward the can mountain / shed
  }

  update(dt: number, input: InputState, mountainHeightAt: (x: number, z: number) => number): void {
    const run = input.run;
    const speed = run ? 7.5 : 3.6;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = new THREE.Vector3();
    if (input.forward) wish.add(fwd);
    if (input.back) wish.sub(fwd);
    if (input.right) wish.add(right);
    if (input.left) wish.sub(right);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);
    // smooth accel/decel
    this.velocity.x += (wish.x - this.velocity.x) * Math.min(1, dt * 10);
    this.velocity.z += (wish.z - this.velocity.z) * Math.min(1, dt * 10);
    // gravity + jump
    this.velocity.y -= 22 * dt;
    if (input.jump && this.grounded) { this.velocity.y = 7.2; this.grounded = false; }
    this.position.addScaledVector(this.velocity, dt);
    // ground: terrain + mountain surface (walk on cans)
    const groundY = Math.max(0, mountainHeightAt(this.position.x, this.position.z) * 0.96);
    const eyeGround = groundY + EYE_HEIGHT;
    if (this.position.y <= eyeGround) {
      this.position.y = eyeGround;
      if (!this.grounded && this.velocity.y < -3) this.onStep?.(groundY > 0.5 ? 'cans' : this.surfaceAt());
      this.velocity.y = 0; this.grounded = true;
    } else this.grounded = false;
    // crouch
    const eye = input.crouch ? EYE_HEIGHT - 0.45 : EYE_HEIGHT;
    // boundaries: player lot + sidewalk + street strip in front
    this.position.x = THREE.MathUtils.clamp(this.position.x, -LOT_W / 2 + 0.4, LOT_W / 2 - 0.4);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -LOT_D / 2 + 0.4, LOT_D / 2 + 9.5);
    // shed walls collision (simple AABB push-out, shed interior open front)
    this.collideShed();
    // head bob + sway
    const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (hSpeed > 0.5 && this.grounded) {
      this.bobPhase += dt * hSpeed * 1.6;
      this.stepAcc += dt * hSpeed;
      if (this.stepAcc > 2.2) { this.stepAcc = 0; this.onStep?.(this.surfaceAt()); }
    }
    const bobY = Math.sin(this.bobPhase * 2) * 0.035 * this.headBob * Math.min(1, hSpeed / 4);
    const bobX = Math.cos(this.bobPhase) * 0.02 * this.headBob * Math.min(1, hSpeed / 4);
    const shakeAmt = this.shake * 0.004;
    const shX = (Math.random() - 0.5) * shakeAmt, shY = (Math.random() - 0.5) * shakeAmt;
    this.camera.position.set(this.position.x + bobX, this.position.y - (EYE_HEIGHT - eye) + bobY, this.position.z);
    this.camera.rotation.set(0, 0, 0);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw + shX;
    this.camera.rotation.x = this.pitch + shY;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  private surfaceAt(): 'grass' | 'concrete' | 'asphalt' {
    if (this.position.z > LOT_D / 2 + 2) return 'asphalt';
    if (Math.abs(this.position.x) < 2.2 && this.position.z > -8) return 'concrete';
    if (Math.abs(this.position.x - 4.5) < 1.8 && this.position.z > 7) return 'concrete';
    return 'grass';
  }

  private collideShed(): void {
    // Shed at (0, -11), 4x5. Open front (z > -8.5). Collide back + sides.
    const x = this.position.x, z = this.position.z;
    if (z < -8.5 && z > -13.5 && Math.abs(x) < 2.4) {
      // inside shed footprint: push out through front unless entering via front
      if (z < -9.2) { // too deep: push toward front opening
        this.position.z = Math.max(this.position.z, -13.2);
      }
      // side walls
      if (Math.abs(x) > 1.7 && Math.abs(x) < 2.4 && z < -9.0) {
        this.position.x = Math.sign(x) * 1.7;
      }
    }
  }

  /** Safe recovery if physics goes wrong — never touches can inventory. */
  recover(): void {
    if (!isFinite(this.position.x) || !isFinite(this.position.y) || !isFinite(this.position.z) || this.position.y < -1) {
      this.position.set(4, EYE_HEIGHT, 4);
      this.velocity.set(0, 0, 0);
    }
  }
  look(dx: number, dy: number): void {
    this.yaw -= dx * 0.0022 * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0022 * this.sensitivity, -1.45, 1.45);
  }
}
