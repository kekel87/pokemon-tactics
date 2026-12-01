import type { WorldMapEdge } from "./world-map-edge";
import type { WorldMapNode } from "./world-map-node";
import type { WorldMapTree } from "./world-map-tree";

/** Une carte du monde (Kanto pour l'instant) : un graphe de lieux posé sur une image de `width` × `height`. */
export interface WorldMap {
  readonly frame: { readonly width: number; readonly height: number };
  /** Nœud de départ d'une nouvelle aventure. */
  readonly start: string;
  /** Essences d'arbre, dans l'ordre des indices de `trees`. */
  readonly treeSpecies: readonly string[];
  readonly nodes: readonly WorldMapNode[];
  readonly edges: readonly WorldMapEdge[];
  readonly trees: readonly WorldMapTree[];
}
