import type { Simulation } from "../sim/types";
import { pathTo } from "../sim/engine";

interface CardText {
  brand: string;
  beganWith: string;
  landsAt: string;
  theEnd: string;
  tagline: string;
  url: string;
}

// Render a shareable 1200x630 summary of a story to a canvas: the origin
// decision, the chapters between, and where it landed.
export function renderStoryCard(sim: Simulation, currentId: string, text: CardText): HTMLCanvasElement {
  const W = 1200, H = 630;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  const path = pathTo(sim, currentId);
  const decision = path[0]?.title ?? "";
  const last = path[path.length - 1];
  const ended = last && !last.expandable && last.type === "outcome";
  const ending = last?.title ?? "";
  const hue = sim.timelines[path[0]?.timelineId ?? "A"]?.hue ?? 152;
  const acc = `hsl(${hue}, 85%, 68%)`;

  // Background.
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#070a0e");
  bg.addColorStop(1, "#05070a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.46, 0, W * 0.5, H * 0.46, 520);
  glow.addColorStop(0, `hsla(${hue}, 60%, 40%, 0.20)`);
  glow.addColorStop(1, "hsla(0,0%,0%,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Starfield.
  for (let i = 0; i < 60; i++) {
    const x = (Math.sin(i * 12.9) * 0.5 + 0.5) * W;
    const y = (Math.cos(i * 7.7) * 0.5 + 0.5) * H;
    ctx.fillStyle = `rgba(255,255,255,${0.03 + (i % 5) * 0.015})`;
    ctx.beginPath();
    ctx.arc(x, y, i % 7 === 0 ? 1.5 : 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  const PAD = 72;

  // Brand.
  ctx.fillStyle = acc;
  ctx.font = "600 15px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  drawSpaced(ctx, text.brand.toUpperCase(), PAD, 78, 4);

  // Origin.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = "500 14px 'JetBrains Mono', monospace";
  drawSpaced(ctx, text.beganWith.toUpperCase(), PAD, 148, 3);
  ctx.fillStyle = "#eef2f5";
  ctx.font = "400 40px 'Fraunces', Georgia, serif";
  const dEnd = wrap(ctx, `“${decision}”`, W - PAD * 2, PAD, 190, 46);

  // Path dots.
  const dotsY = Math.max(dEnd + 44, 300);
  const n = Math.min(path.length, 11);
  const x0 = PAD, x1 = W - PAD;
  ctx.strokeStyle = `hsla(${hue}, 70%, 60%, 0.35)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, dotsY);
  ctx.lineTo(x1, dotsY);
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1));
    const isEnd = i === n - 1 && ended;
    const r = i === 0 ? 7 : isEnd ? 8 : 4.5;
    const g = ctx.createRadialGradient(x, dotsY, 0, x, dotsY, r * 3);
    g.addColorStop(0, `hsla(${hue}, 90%, 72%, 0.9)`);
    g.addColorStop(1, `hsla(${hue}, 90%, 60%, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, dotsY, r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 || isEnd ? "#eafff4" : acc;
    ctx.beginPath();
    ctx.arc(x, dotsY, r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawButterfly(ctx, W * 0.5, dotsY, hue);

  // Ending.
  const eY = dotsY + 70;
  ctx.fillStyle = ended ? acc : "rgba(255,255,255,0.5)";
  ctx.font = "500 14px 'JetBrains Mono', monospace";
  drawSpaced(ctx, (ended ? text.theEnd : text.landsAt).toUpperCase(), PAD, eY, 3);
  ctx.fillStyle = "#eef2f5";
  ctx.font = "400 34px 'Fraunces', Georgia, serif";
  wrap(ctx, ending, W - PAD * 2, PAD, eY + 40, 40);

  // Footer.
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.font = "italic 300 18px 'Fraunces', Georgia, serif";
  ctx.fillText(text.tagline, PAD, H - 54);
  ctx.textAlign = "right";
  ctx.fillStyle = `hsla(${hue}, 60%, 70%, 0.7)`;
  ctx.font = "500 13px 'JetBrains Mono', monospace";
  ctx.fillText(text.url, W - PAD, H - 54);
  ctx.textAlign = "left";

  return canvas;
}

function drawSpaced(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, sp: number) {
  let cx = x;
  for (const ch of s) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + sp;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, x: number, y: number, lh: number): number {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lh;
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, cy); cy += lh; }
  return cy;
}

function drawButterfly(ctx: CanvasRenderingContext2D, cx: number, cy: number, hue: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
  halo.addColorStop(0, `hsla(${hue}, 95%, 72%, 0.5)`);
  halo.addColorStop(1, `hsla(${hue}, 95%, 60%, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  const wing = (sx: number, upper: boolean) => {
    ctx.save();
    ctx.scale(sx, 1);
    const g = ctx.createRadialGradient(6, upper ? -8 : 10, 0, 8, upper ? -10 : 12, upper ? 22 : 18);
    g.addColorStop(0, `hsla(${hue}, 95%, 80%, 0.95)`);
    g.addColorStop(1, `hsla(${hue + 24}, 85%, 55%, 0.05)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    if (upper) {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(6, -22, 24, -24, 22, -8);
      ctx.bezierCurveTo(22, 0, 12, 2, 0, 0);
    } else {
      ctx.moveTo(0, 2);
      ctx.bezierCurveTo(8, 9, 18, 15, 13, 22);
      ctx.bezierCurveTo(8, 26, 2, 12, 0, 2);
    }
    ctx.fill();
    ctx.restore();
  };
  wing(1, true); wing(-1, true); wing(1, false); wing(-1, false);
  ctx.fillStyle = `hsla(${hue}, 30%, 94%, 0.95)`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 2, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
