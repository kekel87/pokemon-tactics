import type { Position } from "./position";

/** How a dash goes through the board: what it runs past, and what stops it. */
export interface TraversalContext {
  /** Mons that don't stop the dash: allies, and the bodies of the knocked out. */
  allyIds: Set<string>;
  canTraverseEnemies: boolean;
  /** Walls don't stop a flyer. */
  isFlying?: boolean;
  /** Enemy Champ Psychique: the dash is thrown back at its edge. */
  isBarrier?: (position: Position) => boolean;
}
