// A glowing, flapping butterfly with a particle trail. Draws in screen space.
// It represents causality: it moves through the graph, and reacts when the
// future is rewritten.

interface TrailParticle {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

export class Butterfly {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  targetX = 0;
  targetY = 0;
  angle = 0;
  flap = Math.random() * Math.PI * 2;
  hue = 152;
  scale = 1;
  visible = true;
  trailOn = true;
  private trail: TrailParticle[] = [];
  private emitAcc = 0;

  private beatT = 0;

  setTarget(x: number, y: number) {
    this.targetX = x;
    this.targetY = y;
  }

  // A sharp wingbeat — the flap that starts everything. Pops scale + sheds trail.
  beat() {
    this.beatT = 1;
    for (let i = 0; i < 14; i++) {
      this.trail.push({
        x: this.x, y: this.y, life: 0,
        maxLife: 0.5 + Math.random() * 0.7,
        size: 1.5 + Math.random() * 3,
        hue: this.hue + (Math.random() - 0.5) * 40,
      });
    }
  }

  teleport(x: number, y: number) {
    this.x = this.targetX = x;
    this.y = this.targetY = y;
    this.vx = this.vy = 0;
  }

  get arrived(): boolean {
    return Math.hypot(this.targetX - this.x, this.targetY - this.y) < 6;
  }

  update(dt: number) {
    const dtc = Math.min(dt, 1 / 30);
    // Spring toward target with gentle damping — organic, not mechanical.
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(dist, 620) * 2.4;
    const desiredVx = (dx / dist) * speed;
    const desiredVy = (dy / dist) * speed;
    this.vx += (desiredVx - this.vx) * Math.min(1, dtc * 4);
    this.vy += (desiredVy - this.vy) * Math.min(1, dtc * 4);
    // Idle wander so it never feels static.
    const t = performance.now() / 1000;
    this.vx += Math.cos(t * 1.3) * 6;
    this.vy += Math.sin(t * 1.7) * 6;
    this.x += this.vx * dtc;
    this.y += this.vy * dtc;

    const moving = Math.hypot(this.vx, this.vy);
    if (moving > 12) this.angle += (Math.atan2(this.vy, this.vx) - this.angle) * Math.min(1, dtc * 5);
    // A wingbeat impulse quickens the flap for a moment.
    this.beatT = Math.max(0, this.beatT - dtc * 3.2);
    this.flap += dtc * (6 + Math.min(moving, 400) * 0.02 + this.beatT * 40);

    // Emit trail.
    if (this.trailOn && moving > 20) {
      this.emitAcc += dtc;
      const step = 0.012;
      while (this.emitAcc > step) {
        this.emitAcc -= step;
        this.trail.push({
          x: this.x + (Math.random() - 0.5) * 6,
          y: this.y + (Math.random() - 0.5) * 6,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.6,
          size: 1.2 + Math.random() * 2.4,
          hue: this.hue + (Math.random() - 0.5) * 24,
        });
      }
    }
    for (const p of this.trail) p.life += dtc;
    this.trail = this.trail.filter((p) => p.life < p.maxLife);
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Trail first, behind the wings.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of this.trail) {
      const k = 1 - p.life / p.maxLife;
      const r = p.size * (0.6 + k);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      g.addColorStop(0, `hsla(${p.hue}, 90%, 70%, ${0.5 * k})`);
      g.addColorStop(1, `hsla(${p.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (!this.visible) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle + Math.PI / 2);
    ctx.scale(this.scale, this.scale);
    ctx.globalCompositeOperation = "lighter";

    const open = 0.35 + Math.abs(Math.sin(this.flap)) * 0.65; // wing spread

    // Soft glow halo.
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
    halo.addColorStop(0, `hsla(${this.hue}, 95%, 72%, 0.30)`);
    halo.addColorStop(1, `hsla(${this.hue}, 95%, 60%, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    this.drawWing(ctx, 1, open, true);
    this.drawWing(ctx, -1, open, true);
    this.drawWing(ctx, 1, open, false);
    this.drawWing(ctx, -1, open, false);

    // Body.
    ctx.fillStyle = `hsla(${this.hue}, 30%, 92%, 0.9)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.6, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawWing(ctx: CanvasRenderingContext2D, side: number, open: number, upper: boolean) {
    ctx.save();
    ctx.scale(side * open, 1);
    const g = ctx.createRadialGradient(4, upper ? -4 : 6, 0, 6, upper ? -6 : 8, upper ? 15 : 12);
    g.addColorStop(0, `hsla(${this.hue}, 95%, 78%, 0.85)`);
    g.addColorStop(0.6, `hsla(${this.hue + 12}, 90%, 62%, 0.55)`);
    g.addColorStop(1, `hsla(${this.hue + 24}, 85%, 50%, 0.05)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    if (upper) {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(4, -14, 16, -16, 15, -6);
      ctx.bezierCurveTo(15, 0, 8, 1, 0, 0);
    } else {
      ctx.moveTo(0, 1);
      ctx.bezierCurveTo(5, 6, 12, 10, 9, 15);
      ctx.bezierCurveTo(5, 18, 1, 8, 0, 1);
    }
    ctx.fill();
    ctx.restore();
  }
}
