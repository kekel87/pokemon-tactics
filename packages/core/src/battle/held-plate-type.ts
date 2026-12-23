import type { HeldItemDefinition } from "../types/held-item-definition";
import type { MoveDefinition } from "../types/move-definition";

/**
 * A `typeFromHeldItem` move (Jugement, Techno-Buster, Coup Varia-Type, Don Naturel) takes the type of the item its
 * user holds, when it is of the right family. It stays Normal otherwise, or with the item suppressed
 * (Zone Magique, Maladresse).
 */
export function withHeldItemType(
  move: MoveDefinition,
  heldItem: HeldItemDefinition | undefined,
): MoveDefinition {
  const granted = heldItem?.grantedMoveType;
  if (granted === undefined || move.typeFromHeldItem !== granted.source) {
    return move;
  }
  return { ...move, type: granted.type, power: granted.power ?? move.power };
}
