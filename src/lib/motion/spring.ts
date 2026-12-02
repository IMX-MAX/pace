/* Interruptible, velocity-carrying spring (apple-design §3–§6). Re-targeting
   mid-flight keeps the current value and velocity, so reversals never snap. */

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type SpringOptions = {
  stiffness?: number;
  damping?: number;
  mass?: number;
  onUpdate?: (value: number) => void;
  onRest?: (value: number) => void;
};

export class Spring {
  value: number;
  target: number;
  velocity = 0;
  onUpdate?: (value: number) => void;
  onRest?: (value: number) => void;
  private k: number;
  private c: number;
  private m: number;
  private raf = 0;
  private last = 0;

  constructor(value: number, { stiffness = 420, damping = 34, mass = 0.9, onUpdate, onRest }: SpringOptions = {}) {
    this.value = this.target = value;
    this.k = stiffness;
    this.c = damping;
    this.m = mass;
    this.onUpdate = onUpdate;
    this.onRest = onRest;
  }

  set(value: number) {
    this.stop();
    this.value = this.target = value;
    this.velocity = 0;
    this.onUpdate?.(value);
  }

  to(target: number, velocity?: number) {
    this.target = target;
    if (velocity !== undefined) this.velocity = velocity;
    if (prefersReducedMotion()) {
      this.set(target);
      this.onRest?.(target);
      return this;
    }
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
    return this;
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private tick = (now: number) => {
    let dt = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    dt /= steps;
    for (let i = 0; i < steps; i++) {
      const force = -this.k * (this.value - this.target) - this.c * this.velocity;
      this.velocity += (force / this.m) * dt;
      this.value += this.velocity * dt;
    }
    if (Math.abs(this.velocity) < 0.01 && Math.abs(this.value - this.target) < 0.01) {
      this.value = this.target;
      this.velocity = 0;
      this.raf = 0;
      this.onUpdate?.(this.value);
      this.onRest?.(this.value);
      return;
    }
    this.onUpdate?.(this.value);
    this.raf = requestAnimationFrame(this.tick);
  };
}
