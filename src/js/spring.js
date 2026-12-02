/* Interruptible, velocity-carrying spring (apple-design §3–§6).
   Configure it the way motion.ts does (stiffness/damping/mass) or the way
   Apple does (response + dampingRatio) — both resolve to the same physics.
   Re-targeting mid-flight keeps the current value AND velocity, so a
   reversal never hits a "brick wall". */
(function () {
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function fromApple(response, dampingRatio = 1, mass = 1) {
    const stiffness = Math.pow((2 * Math.PI) / response, 2) * mass;
    const damping = 4 * Math.PI * dampingRatio * mass / response;
    return { stiffness, damping, mass };
  }

  class Spring {
    constructor(value, { stiffness = 420, damping = 34, mass = 0.9, onUpdate, onRest } = {}) {
      this.value = value; this.target = value; this.velocity = 0;
      this.k = stiffness; this.c = damping; this.m = mass;
      this.onUpdate = onUpdate; this.onRest = onRest;
      this.raf = 0; this.last = 0;
    }
    config(cfg) { if (cfg.stiffness) this.k = cfg.stiffness; if (cfg.damping) this.c = cfg.damping; if (cfg.mass) this.m = cfg.mass; return this; }
    set(v) { this.stop(); this.value = this.target = v; this.velocity = 0; this.onUpdate?.(v); }
    to(target, velocity) {
      this.target = target;
      if (velocity !== undefined) this.velocity = velocity;
      if (reduced()) { this.set(target); this.onRest?.(target); return this; }
      if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }
      return this;
    }
    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
    tick = (now) => {
      let dt = Math.min((now - this.last) / 1000, 1 / 30);
      this.last = now;
      const steps = Math.ceil(dt / (1 / 240)); dt /= steps;
      for (let i = 0; i < steps; i++) {
        const f = -this.k * (this.value - this.target) - this.c * this.velocity;
        this.velocity += (f / this.m) * dt;
        this.value += this.velocity * dt;
      }
      if (Math.abs(this.velocity) < 0.01 && Math.abs(this.value - this.target) < 0.01) {
        this.value = this.target; this.velocity = 0; this.raf = 0;
        this.onUpdate?.(this.value); this.onRest?.(this.value); return;
      }
      this.onUpdate?.(this.value);
      this.raf = requestAnimationFrame(this.tick);
    };
  }

  /* Track the last ~100ms of pointer samples so release velocity is real. */
  class VelocityTracker {
    constructor() { this.s = []; }
    add(v) { const t = performance.now(); this.s.push([t, v]); while (this.s.length > 2 && t - this.s[0][0] > 100) this.s.shift(); }
    get() { if (this.s.length < 2) return 0; const [t0, v0] = this.s[0], [t1, v1] = this.s[this.s.length - 1]; return t1 === t0 ? 0 : ((v1 - v0) / (t1 - t0)) * 1000; }
    reset() { this.s = []; }
  }

  /* Apple's momentum projection (UIScrollView decelerationRate .998). */
  const project = (velocity, rate = 0.998) => (velocity / 1000) * rate / (1 - rate);
  /* Progressive resistance past a boundary. */
  const rubberband = (overshoot, dimension, c = 0.55) =>
    (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));

  window.WhirlMotion = { Spring, VelocityTracker, project, rubberband, fromApple, reduced };
})();
