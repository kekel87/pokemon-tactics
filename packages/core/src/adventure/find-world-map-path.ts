import { TRAVEL_COST } from "./travel-rules";
import type { WorldMapGraph } from "./world-map-graph";
import type { WorldMapStep } from "./world-map-step";
import type { WorldMapUnlock } from "./world-map-unlock";

/**
 * Plus court chemin de `from` à `to` par les seules liaisons ouvertes (`unlocked`), pondéré par `TRAVEL_COST`.
 * `isOpen` écarte en plus un passage dans un sens donné (les verrous de la trame). `[]` si l'on est déjà arrivé, `null` si `to` est injoignable.
 */
export function findWorldMapPath(
  graph: WorldMapGraph,
  from: string,
  to: string,
  unlocked: ReadonlySet<WorldMapUnlock>,
  isOpen: (from: string, to: string) => boolean = () => true,
): WorldMapStep[] | null {
  const distance = new Map<string, number>([[from, 0]]);
  const previous = new Map<string, { node: string; step: WorldMapStep }>();
  const done = new Set<string>();
  const open = new Set<string>([from]);
  while (open.size > 0) {
    let current = "";
    let best = Number.POSITIVE_INFINITY;
    for (const id of open) {
      const known = distance.get(id) ?? Number.POSITIVE_INFINITY;
      if (known < best) {
        best = known;
        current = id;
      }
    }
    open.delete(current);
    done.add(current);
    if (current === to) {
      break;
    }
    for (const step of graph.neighbours(current)) {
      if (done.has(step.to) || !unlocked.has(step.edge.unlock) || !isOpen(current, step.to)) {
        continue;
      }
      const through = best + step.edge.length * TRAVEL_COST[step.edge.kind];
      if (through < (distance.get(step.to) ?? Number.POSITIVE_INFINITY)) {
        distance.set(step.to, through);
        previous.set(step.to, { node: current, step });
        open.add(step.to);
      }
    }
  }
  if (!distance.has(to)) {
    return null;
  }
  const path: WorldMapStep[] = [];
  for (let id = to; id !== from; ) {
    const link = previous.get(id);
    if (!link) {
      throw new Error(`World map path broken at node: ${id}`);
    }
    path.unshift(link.step);
    id = link.node;
  }
  return path;
}
