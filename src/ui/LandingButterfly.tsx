import { useEffect, useRef } from "react";
import { Butterfly } from "../graph/butterfly";

interface Props {
  /** When true the butterfly flies to the centre and intensifies its trail. */
  converge: boolean;
}

// The landing's living identity: one butterfly wandering a dark field, which
// flies to the centre when the journey begins.
export default function LandingButterfly({ converge }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const convergeRef = useRef(converge);
  useEffect(() => { convergeRef.current = converge; }, [converge]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    const b = new Butterfly();
    b.scale = 1.6;

    const resize = () => {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (b.x === 0) b.teleport(W * 0.5, H * 0.42);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    let wanderT = 0;
    let picked = { x: W * 0.5, y: H * 0.4 };

    const loop = () => {
      const now = performance.now();
      const dt = (now - last) / 1000; last = now;
      ctx.clearRect(0, 0, W, H);

      if (convergeRef.current) {
        b.setTarget(W * 0.5, H * 0.44);
        b.scale += (2.4 - b.scale) * Math.min(1, dt * 2);
      } else {
        // Gentle wandering between soft random points.
        wanderT -= dt;
        if (wanderT <= 0) {
          wanderT = 2.4 + Math.random() * 2.5;
          picked = {
            x: W * (0.32 + Math.random() * 0.36),
            y: H * (0.28 + Math.random() * 0.3),
          };
        }
        b.setTarget(picked.x, picked.y);
      }
      b.update(dt);
      b.draw(ctx);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={ref} className="landing-canvas" />;
}
