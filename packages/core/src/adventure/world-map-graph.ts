import { PlaceStyle } from "./place-style";
import { isSiteStep } from "./step-node";
import type { WorldMap } from "./world-map";
import type { WorldMapNode } from "./world-map-node";
import type { WorldMapStep } from "./world-map-step";

/** Index d'une carte du monde : nœuds par id et liaisons au départ de chaque nœud, dans les deux sens. */
export class WorldMapGraph {
  private readonly nodesById = new Map<string, WorldMapNode>();
  private readonly stepsFrom = new Map<string, WorldMapStep[]>();

  constructor(readonly map: WorldMap) {
    for (const node of map.nodes) {
      this.nodesById.set(node.id, node);
      this.stepsFrom.set(node.id, []);
    }
    for (const edge of map.edges) {
      this.stepsOf(edge.from).push({ edge, to: edge.to, points: edge.points });
      this.stepsOf(edge.to).push({ edge, to: edge.from, points: [...edge.points].reverse() });
    }
  }

  node(id: string): WorldMapNode {
    const node = this.nodesById.get(id);
    if (!node) {
      throw new Error(`Unknown world map node: ${id}`);
    }
    return node;
  }

  /** Sous terre : une salle de grotte, entrées comprises. */
  isUnderground(id: string): boolean {
    const node = this.node(id);
    return isSiteStep(node) && node.style === PlaceStyle.Cave;
  }

  /** Liaisons qui partent de `id`, orientées depuis lui. */
  neighbours(id: string): readonly WorldMapStep[] {
    return this.stepsOf(id);
  }

  private stepsOf(id: string): WorldMapStep[] {
    const steps = this.stepsFrom.get(id);
    if (!steps) {
      throw new Error(`Unknown world map node: ${id}`);
    }
    return steps;
  }
}
