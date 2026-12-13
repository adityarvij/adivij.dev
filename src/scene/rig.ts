import * as THREE from 'three';
import type { View } from './build';

export const WIDE_VIEW: View = {
  position: new THREE.Vector3(0.044, 1.255, 1.24),
  target: new THREE.Vector3(0, 0.92, -0.08),
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Tweens the camera between views; adds a gentle mouse parallax on the wide shot. */
export class CameraRig {
  private pos = WIDE_VIEW.position.clone();
  private target = WIDE_VIEW.target.clone();
  private fromPos = new THREE.Vector3();
  private fromTarget = new THREE.Vector3();
  private toPos = new THREE.Vector3();
  private toTarget = new THREE.Vector3();
  private t = 1;
  private duration = 1.1;
  private parallax = new THREE.Vector2();
  private parallaxWeight = 1;
  isWide = true;

  constructor(private camera: THREE.PerspectiveCamera, private reduceMotion: boolean) {}

  goTo(view: View, wide = false) {
    this.isWide = wide;
    if (this.reduceMotion) {
      this.pos.copy(view.position);
      this.target.copy(view.target);
      this.t = 1;
      return;
    }
    this.fromPos.copy(this.pos);
    this.fromTarget.copy(this.target);
    this.toPos.copy(view.position);
    this.toTarget.copy(view.target);
    this.t = 0;
  }

  get moving() {
    return this.t < 1;
  }

  update(dt: number, pointer: THREE.Vector2) {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.duration);
      const k = ease(this.t);
      this.pos.lerpVectors(this.fromPos, this.toPos, k);
      this.target.lerpVectors(this.fromTarget, this.toTarget, k);
    }
    // parallax fades out when zoomed in
    const goal = this.isWide && !this.reduceMotion ? 1 : 0;
    this.parallaxWeight += (goal - this.parallaxWeight) * Math.min(1, dt * 4);
    this.parallax.lerp(pointer, Math.min(1, dt * 3));

    this.camera.position.copy(this.pos);
    this.camera.position.x += this.parallax.x * 0.08 * this.parallaxWeight;
    this.camera.position.y += this.parallax.y * 0.04 * this.parallaxWeight;
    this.camera.lookAt(this.target);
  }
}
