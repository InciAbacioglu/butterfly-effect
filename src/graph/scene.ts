import type { EventNode, FutureSample, Simulation } from "../sim/types";
import { COL_GAP, computeLayout, type Point } from "./layout";
import { Butterfly } from "./butterfly";

interface VNode {
  x: number; y: number;      // current (animated) world position
  tx: number; ty: number;    // target world position
  reveal: number;            // 0..1 animated appearance
  revealTarget: number;
  delay: number;             // seconds before this node starts revealing
  seed: number;              // for organic drift
}

interface FieldPoint { x: number; y: number; r: number; hue: number; a: number; twk: number; title: string; weight: number; }
interface Shock { x: number; y: number; life: number; maxLife: number; maxR: number; hue: number; }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; hue: number; }

const EASE = (t: number) => 1 - Math.pow(1 - t, 3);

export class GraphScene {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private dpr = 1;
  private W = 0;
  private H = 0;
  private last = performance.now();

  private sim: Simulation | null = null;
  private layout = new Map<string, Point>();
  private v = new Map<string, VNode>();

  private cam = { x: 0, y: 0, zoom: 0.8 };
  private camT = { x: 0, y: 0, zoom: 0.8 };
  private fitted = false;

  private mouse = { x: 0, y: 0, active: false };
  private hovered: string | null = null;
  private selected: string | null = null;
  private focusTl: string | null = null;
  private maxDepth = Infinity;

  private butterfly = new Butterfly();
  private flyTarget: string | null = null;

  private futures: FutureSample[] | null = null;
  private field: FieldPoint[] = [];
  private fieldFade = 0;

  private shocks: Shock[] = [];
  private sparks: Spark[] = [];
  private reduceMotion = typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

  onSelect: (id: string | null) => void = () => {};
  onHoverChange: (id: string | null) => void = () => {};
  onFuturePick: (picks: { title: string; weight: number; hue: number }[]) => void = () => {};

  hereLabel = "YOU ARE HERE";
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.resize();
    this.bind();
    this.loop();
  }

  // ---- lifecycle ----------------------------------------------------------
  private bind() {
    window.addEventListener("resize", this.resize);
    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("pointermove", this.onMove);
    window.addEventListener("pointerup", this.onUp);
    this.canvas.addEventListener("wheel", this.onWheel, { passive: false });
    this.canvas.addEventListener("pointerleave", this.onLeave);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("wheel", this.onWheel);
    this.canvas.removeEventListener("pointerleave", this.onLeave);
  }

  private resize = () => {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = rect.width;
    this.H = rect.height;
    this.canvas.width = Math.floor(rect.width * this.dpr);
    this.canvas.height = Math.floor(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  // ---- data ---------------------------------------------------------------
  setSim(sim: Simulation) {
    const prev = this.sim;
    this.sim = sim;
    this.layout = computeLayout(sim);

    let newCount = 0;
    for (const id of sim.order) {
      const p = this.layout.get(id);
      if (!p) continue;
      const existing = this.v.get(id);
      if (existing) {
        existing.tx = p.x;
        existing.ty = p.y;
      } else {
        const node = sim.nodes[id];
        const parent = node.parents[0] ? this.v.get(node.parents[0]) : null;
        this.v.set(id, {
          x: parent ? parent.x : p.x,
          y: parent ? parent.y : p.y,
          tx: p.x, ty: p.y,
          reveal: 0, revealTarget: 1,
          delay: prev ? Math.min(newCount * 0.09, 0.7) : node.depth * 0.28 + newCount * 0.015,
          seed: (id.length * 97 + id.charCodeAt(id.length - 1) * 13) % 1000,
        });
        newCount += 1;
      }
    }
    // Drop nodes that no longer exist.
    for (const id of [...this.v.keys()]) if (!sim.nodes[id]) this.v.delete(id);
    this.applyVisibility();

    if (!this.fitted) {
      this.fitted = true;
      const cur = sim.order.find((id) => sim.nodes[id].current) ?? sim.rootId;
      this.focusOn(cur, 0.82);
      this.cam = { ...this.camT };
    }
    this.recomputePath(this.selected);
  }

  private applyVisibility() {
    if (!this.sim) return;
    for (const id of this.sim.order) {
      const node = this.sim.nodes[id];
      const vn = this.v.get(id);
      if (!vn) continue;
      const visibleTl = !this.focusTl || node.timelineId === this.focusTl || node.timelineId === "A";
      vn.revealTarget = node.depth <= this.maxDepth && visibleTl ? 1 : 0;
    }
  }

  private pathSet = new Set<string>();

  setSelected(id: string | null) { this.selected = id; this.recomputePath(id); }

  private recomputePath(id: string | null) {
    this.pathSet.clear();
    if (!this.sim || !id) return;
    let cur: EventNode | undefined = this.sim.nodes[id];
    const guard = new Set<string>();
    while (cur && !guard.has(cur.id)) {
      guard.add(cur.id);
      this.pathSet.add(cur.id);
      cur = cur.parents[0] ? this.sim.nodes[cur.parents[0]] : undefined;
    }
  }
  setFocusTimeline(id: string | null) { this.focusTl = id; this.applyVisibility(); }
  setMaxDepth(n: number) { this.maxDepth = n; this.applyVisibility(); }

  flyButterflyTo(id: string | null) { this.flyTarget = id; }

  // A wingbeat that ripples through the graph: shock ring + spark burst at the
  // node, and a beat of the butterfly's wings. This is the butterfly effect made
  // physical — a small flap, and the system visibly shifts.
  pulseAt(id: string | null, strength = 1) {
    const vn = id ? this.v.get(id) : null;
    const node = id && this.sim ? this.sim.nodes[id] : null;
    if (!vn || !node) return;
    const hue = this.sim!.timelines[node.timelineId]?.hue ?? 152;
    this.shocks.push({ x: vn.x, y: vn.y, life: 0, maxLife: 0.9, maxR: (this.reduceMotion ? 55 : 120) * strength, hue });
    if (this.reduceMotion) return; // ring only — no spark burst / wingbeat
    const count = Math.round(16 * strength);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const sp = (60 + Math.random() * 160) * strength;
      this.sparks.push({
        x: vn.x, y: vn.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, maxLife: 0.6 + Math.random() * 0.7,
        size: 1 + Math.random() * 2.4, hue: hue + (Math.random() - 0.5) * 40,
      });
    }
    this.butterfly.beat();
  }

  focusNode(id: string) {
    const p = this.layout.get(id);
    if (!p) return;
    this.camT.x = p.x;
    this.camT.y = p.y;
    this.camT.zoom = Math.max(this.camT.zoom, 0.95);
  }

  // Centre on a node at a comfortable, label-readable zoom. Biases slightly right
  // of the node so its unfolding children (which grow rightward) stay in view.
  focusOn(id: string | null, zoom = 0.82) {
    const p = id ? this.layout.get(id) : null;
    if (!p) return;
    this.camT.x = p.x + COL_GAP * 0.55;
    this.camT.y = p.y;
    this.camT.zoom = zoom;
  }

  setFutures(samples: FutureSample[] | null) {
    this.futures = samples;
    if (samples) this.buildField(samples);
  }

  private buildField(samples: FutureSample[]) {
    if (!this.sim) return;
    const root = this.layout.get(this.sim.rootId) ?? { x: 0, y: 0 };
    this.field = samples.map((s, i) => {
      const a = i / samples.length;
      const angle = (a - 0.5) * Math.PI * 0.9 + (Math.sin(i * 12.9) * 0.15);
      const dist = 500 + (i % 37) * 26 + s.weight * 260;
      return {
        x: root.x + Math.cos(angle) * dist + 500,
        y: root.y + Math.sin(angle) * dist * 0.85,
        r: 1 + s.weight * 3.4,
        hue: s.hue,
        a: 0.15 + s.weight * 0.7,
        twk: Math.random() * Math.PI * 2,
        title: s.title,
        weight: s.weight,
      };
    });
  }

  recenter(instant = false) {
    if (!this.sim) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    this.layout.forEach((p, id) => {
      const node = this.sim!.nodes[id];
      if (node.depth > this.maxDepth) return;
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    });
    if (!isFinite(minX)) return;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const spanX = Math.max(maxX - minX + 400, 600);
    const spanY = Math.max(maxY - minY + 300, 400);
    const zoom = Math.min(this.W / spanX, this.H / spanY, 1.1);
    this.camT = { x: cx, y: cy, zoom: Math.max(zoom, 0.35) };
    if (instant) this.cam = { ...this.camT };
  }

  // ---- interaction --------------------------------------------------------
  private dragging = false;
  private dragMoved = false;
  private lastPtr = { x: 0, y: 0 };

  private onDown = (e: PointerEvent) => {
    this.dragging = true;
    this.dragMoved = false;
    this.lastPtr = { x: e.clientX, y: e.clientY };
  };

  private onMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
    if (this.dragging) {
      const dx = e.clientX - this.lastPtr.x;
      const dy = e.clientY - this.lastPtr.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;
      this.camT.x -= dx / this.camT.zoom;
      this.camT.y -= dy / this.camT.zoom;
      this.cam.x -= dx / this.cam.zoom;
      this.cam.y -= dy / this.cam.zoom;
      this.lastPtr = { x: e.clientX, y: e.clientY };
    } else {
      const id = this.hitTest(this.mouse.x, this.mouse.y);
      if (id !== this.hovered) {
        this.hovered = id;
        this.canvas.style.cursor = id ? "pointer" : "grab";
        this.onHoverChange(id);
      }
    }
  };

  private onUp = (e: PointerEvent) => {
    if (this.dragging && !this.dragMoved) {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      if (this.fieldFade > 0.5) this.onFuturePick(this.fieldPickAt(mx, my));
      else this.onSelect(this.hitTest(mx, my));
    }
    this.dragging = false;
  };

  // Click a region of the 1,000-futures cloud -> the nearest distinct outcomes.
  private fieldPickAt(sx: number, sy: number): { title: string; weight: number; hue: number }[] {
    const near = this.field
      .map((f) => {
        const p = this.worldToScreen(f.x, f.y);
        return { f, d: Math.hypot(p.x - sx, p.y - sy) };
      })
      .filter((o) => o.d < 130)
      .sort((a, b) => a.d - b.d);
    const seen = new Set<string>();
    const out: { title: string; weight: number; hue: number }[] = [];
    for (const o of near) {
      if (seen.has(o.f.title)) continue;
      seen.add(o.f.title);
      out.push({ title: o.f.title, weight: o.f.weight, hue: o.f.hue });
      if (out.length >= 5) break;
    }
    return out;
  }

  private onLeave = () => {
    this.mouse.active = false;
    this.hovered = null;
    this.onHoverChange(null);
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const before = this.screenToWorld(mx, my);
    const factor = Math.exp(-e.deltaY * 0.0016);
    this.camT.zoom = Math.max(0.18, Math.min(2.6, this.camT.zoom * factor));
    // Keep the point under the cursor stable.
    const k = this.camT.zoom;
    this.camT.x = before.x - (mx - this.W / 2) / k;
    this.camT.y = before.y - (my - this.H / 2) / k;
  };

  private screenToWorld(sx: number, sy: number): Point {
    return {
      x: (sx - this.W / 2) / this.cam.zoom + this.cam.x,
      y: (sy - this.H / 2) / this.cam.zoom + this.cam.y,
    };
  }
  private worldToScreen(wx: number, wy: number): Point {
    return {
      x: (wx - this.cam.x) * this.cam.zoom + this.W / 2,
      y: (wy - this.cam.y) * this.cam.zoom + this.H / 2,
    };
  }

  private hitTest(sx: number, sy: number): string | null {
    if (!this.sim) return null;
    let best: string | null = null;
    let bestD = Infinity;
    for (const id of this.sim.order) {
      const vn = this.v.get(id);
      if (!vn || vn.reveal < 0.35) continue;
      const s = this.worldToScreen(vn.x, vn.y);
      const r = (this.nodeRadius(this.sim.nodes[id]) + 8) * this.cam.zoom;
      const d = Math.hypot(s.x - sx, s.y - sy);
      if (d < r && d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  private nodeRadius(node: EventNode): number {
    if (node.type === "root") return 22;
    const base = node.influence === "high" ? 13 : node.influence === "medium" ? 10 : 7.5;
    return base * (0.75 + node.weight * 0.5);
  }

  // ---- render loop --------------------------------------------------------
  private loop = () => {
    const now = performance.now();
    const dt = (now - this.last) / 1000;
    this.last = now;
    this.step(Math.min(dt, 0.05));
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  private step(dt: number) {
    // Camera smoothing.
    const cs = Math.min(1, dt * 5);
    this.cam.x += (this.camT.x - this.cam.x) * cs;
    this.cam.y += (this.camT.y - this.cam.y) * cs;
    this.cam.zoom += (this.camT.zoom - this.cam.zoom) * cs;

    // Node position + reveal easing.
    for (const vn of this.v.values()) {
      vn.x += (vn.tx - vn.x) * Math.min(1, dt * 3.2);
      vn.y += (vn.ty - vn.y) * Math.min(1, dt * 3.2);
      if (vn.delay > 0) { vn.delay -= dt; continue; }
      vn.reveal += (vn.revealTarget - vn.reveal) * Math.min(1, dt * (vn.revealTarget > vn.reveal ? 2.6 : 5));
    }

    // Field fade.
    const fTarget = this.futures ? 1 : 0;
    this.fieldFade += (fTarget - this.fieldFade) * Math.min(1, dt * 3);
    for (const f of this.field) f.twk += dt * 1.5;

    // Shockwaves + sparks.
    for (const s of this.shocks) s.life += dt;
    this.shocks = this.shocks.filter((s) => s.life < s.maxLife);
    for (const sp of this.sparks) {
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 1 - dt * 2.2;
      sp.vy *= 1 - dt * 2.2;
    }
    this.sparks = this.sparks.filter((sp) => sp.life < sp.maxLife);

    // Butterfly follows its target node (screen space).
    this.butterfly.update(dt);
    if (this.flyTarget) {
      const vn = this.v.get(this.flyTarget);
      const node = this.sim?.nodes[this.flyTarget];
      if (vn) {
        const s = this.worldToScreen(vn.x, vn.y);
        this.butterfly.setTarget(s.x, s.y - 4);
        if (node) this.butterfly.hue = this.sim!.timelines[node.timelineId]?.hue ?? 152;
      }
    }
  }

  private draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);
    if (!this.sim) return;
    const dim = this.fieldFade * 0.82;

    this.drawEdges(1 - dim);
    this.drawNodes(1 - dim);
    if (this.fieldFade > 0.01) this.drawField();
    this.drawShocks();
    this.butterfly.draw(ctx);
  }

  private drawShocks() {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const s of this.shocks) {
      const k = s.life / s.maxLife;
      const r = (10 + s.maxR * this.ease(k)) * this.cam.zoom;
      const p = this.worldToScreen(s.x, s.y);
      ctx.strokeStyle = `hsla(${s.hue}, 90%, 72%, ${(1 - k) * 0.5})`;
      ctx.lineWidth = Math.max(1, (1 - k) * 3) * this.cam.zoom;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const sp of this.sparks) {
      const k = 1 - sp.life / sp.maxLife;
      const p = this.worldToScreen(sp.x, sp.y);
      const r = sp.size * this.cam.zoom * (0.6 + k);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      g.addColorStop(0, `hsla(${sp.hue}, 90%, 72%, ${0.7 * k})`);
      g.addColorStop(1, `hsla(${sp.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private ease(t: number) { return 1 - Math.pow(1 - t, 3); }

  private drawEdges(alphaMul: number) {
    const ctx = this.ctx;
    const sim = this.sim!;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const t = performance.now() / 1000;
    for (const id of sim.order) {
      const node = sim.nodes[id];
      const vn = this.v.get(id);
      if (!vn) continue;
      for (const cid of node.children) {
        const cvn = this.v.get(cid);
        const child = sim.nodes[cid];
        if (!cvn || !child) continue;
        const rev = Math.min(vn.reveal, cvn.reveal);
        if (rev < 0.02) continue;
        const a = this.worldToScreen(vn.x, vn.y);
        const b = this.worldToScreen(cvn.x, cvn.y);
        const hue = sim.timelines[child.timelineId]?.hue ?? 152;
        const midx = (a.x + b.x) / 2;
        // The path the story actually travelled glows brighter — the life you lived.
        const onPath = this.pathSet.has(id) && this.pathSet.has(cid);
        const alpha = rev * child.confidence * (onPath ? 0.95 : 0.5) * alphaMul;
        ctx.strokeStyle = `hsla(${hue}, ${onPath ? 90 : 80}%, ${onPath ? 70 : 62}%, ${alpha})`;
        ctx.lineWidth = Math.max(0.6, (0.8 + child.weight * 1.8) * (onPath ? 1.7 : 1) * this.cam.zoom);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(midx, a.y, midx, b.y, b.x, b.y);
        ctx.stroke();
        // Travelling pulse of light along the edge.
        const fp = (t * 0.35 + (vn.seed % 100) / 100) % 1;
        const px = this.bez(a.x, midx, midx, b.x, fp);
        const py = this.bez(a.y, a.y, b.y, b.y, fp);
        const pr = 2.2 * this.cam.zoom;
        const g = ctx.createRadialGradient(px, py, 0, px, py, pr * 3);
        g.addColorStop(0, `hsla(${hue}, 95%, 75%, ${rev * 0.7 * alphaMul})`);
        g.addColorStop(1, `hsla(${hue}, 95%, 65%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pr * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private bez(p0: number, p1: number, p2: number, p3: number, t: number): number {
    const mt = 1 - t;
    return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
  }

  private drawNodes(alphaMul: number) {
    const ctx = this.ctx;
    const sim = this.sim!;
    const t = performance.now() / 1000;
    const showLabels = this.cam.zoom > 0.26 && alphaMul > 0.5;

    for (const id of sim.order) {
      const node = sim.nodes[id];
      const vn = this.v.get(id);
      if (!vn || vn.reveal < 0.02) continue;
      const s = this.worldToScreen(vn.x, vn.y);
      const rev = EASE(Math.max(0, Math.min(1, vn.reveal)));
      const hue = sim.timelines[node.timelineId]?.hue ?? 152;
      const r = this.nodeRadius(node) * this.cam.zoom * (0.4 + rev * 0.6);
      const isHover = this.hovered === id;
      const isSel = this.selected === id;
      const conf = node.confidence;
      const baseA = (0.35 + conf * 0.65) * rev * alphaMul;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Outer glow.
      const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * (isHover ? 6 : 4.2));
      glow.addColorStop(0, `hsla(${hue}, 90%, 70%, ${baseA * (isHover ? 0.6 : 0.4)})`);
      glow.addColorStop(1, `hsla(${hue}, 90%, 60%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * (isHover ? 6 : 4.2), 0, Math.PI * 2);
      ctx.fill();

      // Core.
      ctx.fillStyle = node.type === "root"
        ? `hsla(${hue}, 20%, 96%, ${rev})`
        : `hsla(${hue}, 85%, ${68 + conf * 12}%, ${baseA + 0.2})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Selection / current rings.
      if (isSel || node.current) {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = `hsla(${hue}, 90%, 80%, ${0.9 * rev})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (node.current) {
        const pulse = (Math.sin(t * 2.2) + 1) / 2;
        ctx.strokeStyle = `hsla(${hue}, 95%, 78%, ${(0.5 - pulse * 0.4) * rev})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 10 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Label — a readable pill anchored under each node so every option can be
      // read and chosen, not just guessed at.
      if (showLabels && rev > 0.35) {
        const fontSize = node.type === "root" ? 14.5 : node.influence === "high" ? 13 : 12;
        const weightCss = node.type === "root" ? 600 : 500;
        ctx.font = `${weightCss} ${fontSize}px "Inter", system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const labelA = Math.min(1, (0.7 + conf * 0.3) * ((rev - 0.35) / 0.65) * alphaMul);
        const maxW = Math.min(230, this.cam.zoom * COL_GAP * 0.82);
        const text = this.truncate(ctx, node.title, maxW);
        const tw = ctx.measureText(text).width;
        const padX = 9;
        const padY = 5.5;
        const bx = s.x - tw / 2 - padX;
        const by = s.y + r + 8;
        const bw = tw + padX * 2;
        const bh = fontSize + padY * 2;
        const active = isHover || isSel;

        // Dark rounded plate for legibility over glow and edges.
        ctx.globalCompositeOperation = "source-over";
        this.roundRect(ctx, bx, by, bw, bh, 7);
        ctx.fillStyle = `rgba(6, 9, 13, ${(active ? 0.92 : 0.72) * labelA + 0.05})`;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = `hsla(${hue}, 70%, 60%, ${(active ? 0.7 : 0.28) * labelA})`;
        ctx.stroke();

        ctx.fillStyle = `hsla(${hue}, ${active ? 30 : 12}%, ${active ? 96 : 90}%, ${labelA})`;
        ctx.fillText(text, s.x, by + bh / 2 + 0.5);

        if (active && node.type !== "root") {
          ctx.font = `600 9.5px "JetBrains Mono", ui-monospace, monospace`;
          ctx.fillStyle = `hsla(${hue}, 65%, 78%, ${labelA})`;
          ctx.fillText(node.timeframe.toUpperCase(), s.x, by + bh + 9);
        }
      }

      if (node.current && this.cam.zoom > 0.2 && alphaMul > 0.5) {
        ctx.font = `600 11px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `hsla(${hue}, 80%, 82%, ${rev})`;
        ctx.fillText(this.hereLabel, s.x, s.y - r - 20);
      }
    }
  }

  private drawField() {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const f of this.field) {
      const s = this.worldToScreen(f.x, f.y);
      if (s.x < -50 || s.x > this.W + 50 || s.y < -50 || s.y > this.H + 50) continue;
      const tw = 0.7 + Math.sin(f.twk) * 0.3;
      const r = f.r * this.cam.zoom * 2.4 * tw;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      const a = f.a * this.fieldFade * tw;
      g.addColorStop(0, `hsla(${f.hue}, 90%, 72%, ${a})`);
      g.addColorStop(1, `hsla(${f.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  private truncate(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 4 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t + "…";
  }

  getButterfly() { return this.butterfly; }
}
