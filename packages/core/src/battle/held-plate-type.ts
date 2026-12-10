import type { HeldItemDefinition } from "../types/held-item-definition";
import type { MoveDefinition } from "../types/move-definition";

/**
 * Jugement (judgment): a `typeFromHeldPlate` move takes the type of the caster's active Plate, and
 * stays Normal without one (no Plate, or the item suppressed by Zone Magique / Maladresse).
 */
export function withHeldPlateType(
  move: MoveDefinition,
  heldItem: HeldItemDefinition | undefined,
): MoveDefinition {
  if (move.typeFromHeldPlate !== true || heldItem?.plateType === undefined) {
    return move;
  }
  return { ...move, type: heldItem.plateType };
}
