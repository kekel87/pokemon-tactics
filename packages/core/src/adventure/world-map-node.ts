import type { PlaceNode } from "./place-node";
import type { StepNode } from "./step-node";
import type { TownNode } from "./town-node";

export type WorldMapNode = TownNode | PlaceNode | StepNode;
