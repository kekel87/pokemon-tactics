import type { WorldMapNodeKind } from "./world-map-node-kind";

/** Une étape sur une route : là où l'on s'arrête, chercher des Pokémon ou pêcher. */
export interface StepNode {
  readonly id: string;
  readonly kind: typeof WorldMapNodeKind.Step;
  readonly x: number;
  readonly y: number;
  readonly route: number;
  readonly water?: boolean;
}
