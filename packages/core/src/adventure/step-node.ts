import type { PlaceStyle } from "./place-style";
import type { WorldMapNode } from "./world-map-node";
import { WorldMapNodeKind } from "./world-map-node-kind";

interface StepNodeBase {
  readonly id: string;
  readonly kind: typeof WorldMapNodeKind.Step;
  readonly x: number;
  readonly y: number;
  readonly water?: boolean;
}

/** Une étape sur une route : là où l'on s'arrête, chercher des Pokémon ou pêcher. */
export interface RouteStepNode extends StepNodeBase {
  readonly route: number;
  /** La clé de nom d'une route sans numéro (les zones de Paldea) ; sans elle, « Route N ». */
  readonly area?: string;
}

/**
 * Une étape d'un lieu qu'on traverse (grotte, forêt) : un étage, plus tard une salle donc une carte de combat
 * (`decision-1232`). `name` est la clé de nom du lieu, partagée avec ses entrées.
 */
export interface SiteStepNode extends StepNodeBase {
  readonly name: string;
  readonly style: PlaceStyle;
  /** Rang de l'étape dans le lieu, de 1 à `floors`, dans le sens du tracé. */
  readonly floor: number;
  readonly floors: number;
  /** Première ou dernière zone du lieu : on y entre, elle porte l'icône et le nom du lieu. */
  readonly entrance?: boolean;
}

export type StepNode = RouteStepNode | SiteStepNode;

/** L'étape d'un lieu traversé, pas d'une route. */
export function isSiteStep(node: WorldMapNode): node is SiteStepNode {
  return node.kind === WorldMapNodeKind.Step && "name" in node;
}
