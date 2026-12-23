import type { Position } from "./position";

/** How a dash goes through the board: what it runs past, and what stops it. */
export interface TraversalContext {
  /** Living mons the dash runs past. */
  allyIds: Set<string>;
  /** The knocked out: run past too, but they shield from nothing. */
  bodyIds?: Set<string>;
  canTraverseEnemies: boolean;
  /** Walls don't stop a flyer. */
  isFlying?: boolean;
  /** Enemy Champ Psychique: the dash is thrown back at its edge. */
  isBarrier?: (position: Position) => boolean;
}
