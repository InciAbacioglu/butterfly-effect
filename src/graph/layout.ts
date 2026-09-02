import type { Simulation } from "../sim/types";

export interface Point { x: number; y: number; }

export const COL_GAP = 340; // horizontal distance per depth (time flows right)
export const ROW_GAP = 128; // vertical distance per leaf slot

// A tidy left-to-right tree: x follows depth (time), y is assigned by a leaf
// walk so branches fan out without overlapping. Forked timelines hang off their
// branch point and bloom outward naturally.
export function computeLayout(sim: Simulation): Map<string, Point> {
  const pos = new Map<string, Point>();
  const visited = new Set<string>();
  let leaf = 0;

  function dfs(id: string): number {
    if (visited.has(id)) return pos.get(id)?.y ?? 0;
    visited.add(id);
    const node = sim.nodes[id];
    if (!node) return 0;
    const x = node.depth * COL_GAP;
    const kids = node.children.filter((c) => sim.nodes[c] && !visited.has(c));
    let y: number;
    if (kids.length === 0) {
      y = leaf * ROW_GAP;
      leaf += 1;
    } else {
      const ys = kids.map(dfs);
      y = (Math.min(...ys) + Math.max(...ys)) / 2;
    }
    pos.set(id, { x, y });
    return y;
  }

  if (sim.rootId) dfs(sim.rootId);
  for (const id of sim.order) if (!visited.has(id)) dfs(id);

  // Center the whole cloud around origin vertically.
  let minY = Infinity;
  let maxY = -Infinity;
  pos.forEach((p) => {
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  });
  const midY = (minY + maxY) / 2;
  pos.forEach((p) => (p.y -= midY));
  return pos;
}
