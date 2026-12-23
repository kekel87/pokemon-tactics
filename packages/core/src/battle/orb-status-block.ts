import { FieldTerrain } from "../enums/field-terrain";
import type { StatusType } from "../enums/status-type";
import type { ItemEndTurnContext } from "../types/held-item-definition";
import { abilityStatusBlock } from "./ability-status-block";
import { isOnFieldTerrain } from "./field-terrain-system";
import { corrodesTypeImmunity, isImmuneToStatusByType } from "./handlers/handle-status";

/**
 * Orbe Toxique, Orbe Flamme: what keeps the status off their holder, without a word (Showdown's
 * `trySetStatus`). Its type, Corrosion aside, its talent or a teammate's veil, and Champ Brumeux.
 */
export function isOrbStatusBlocked(
  { pokemon, state, selfTypes, abilityRegistry }: ItemEndTurnContext,
  status: StatusType,
): boolean {
  return (
    (isImmuneToStatusByType(selfTypes, status) &&
      !corrodesTypeImmunity(abilityRegistry, pokemon, status)) ||
    isOnFieldTerrain(state, pokemon, selfTypes, FieldTerrain.Misty) ||
    abilityStatusBlock(state, pokemon, status, abilityRegistry).blocked
  );
}
