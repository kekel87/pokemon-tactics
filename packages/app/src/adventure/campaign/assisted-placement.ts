import type { MapDefinition, MapFormat } from "@pokemon-tactic/core";
import type { AssistedPlacement } from "../../babylon/placement-flow";
import { placeTrainersAtRear } from "./trainer-rear-spot";

/** Le placement d'un combat d'Aventure (plan 308) : les dresseurs se posent seuls, à l'arrière. */
export function assistedPlacementFor(
  trainerIds: readonly string[],
  format: MapFormat,
  map: MapDefinition,
): AssistedPlacement {
  return {
    selfPlacedIds: trainerIds,
    arrange: (placements, teamIndexOf) =>
      placeTrainersAtRear(placements, trainerIds, format, map, teamIndexOf),
  };
}
