import { BattleEventType } from "../enums/battle-event-type";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { ignoresBreakableAbilities } from "./ability-suppression";
import { effectiveAbilityId } from "./effective-ability";
import { isOffensiveMove } from "./pressure";
import { isMajorStatus } from "./stat-modifier";

const VEIL_RADIUS = 2;

/**
 * Flora-Voile, Gluco-Voile (flower-veil, sweet-veil): the living holder covers itself and its allies
 * within Manhattan r2 ("the holder's side" of the canon, read on the grid like the other auras). Returns
 * the holder covering `target`, or undefined. A Brise Moule `source` goes through the veil (breakable).
 */
export function veilHolderCovering(
  state: BattleState,
  target: PokemonInstance,
  abilityId: string,
  source: PokemonInstance | null,
  move?: MoveDefinition,
): PokemonInstance | undefined {
  for (const mon of state.pokemon.values()) {
    // The target may be a copy telling less, or more, than the board.
    const holder = mon.id === target.id ? target : mon;
    if (
      holder.playerId === target.playerId &&
      holder.currentHp > 0 &&
      manhattanDistance(holder.position, target.position) <= VEIL_RADIUS &&
      effectiveAbilityId(holder) === abilityId &&
      !(source !== null && ignoresBreakableAbilities(source, holder, move))
    ) {
      return holder;
    }
  }
  return undefined;
}

/** The veil ability that keeps each status off the holder's side. */
const STATUS_VEILS: Partial<Record<StatusType, string>> = {
  [StatusType.Asleep]: "sweet-veil",
  [StatusType.Poisoned]: "pastel-veil",
  [StatusType.BadlyPoisoned]: "pastel-veil",
  [StatusType.Taunted]: "aroma-veil",
  [StatusType.Encored]: "aroma-veil",
  [StatusType.Disabled]: "aroma-veil",
  [StatusType.HealBlocked]: "aroma-veil",
  [StatusType.Infatuated]: "aroma-veil",
  [StatusType.Tormented]: "aroma-veil",
};

/**
 * Gluco-Voile (sleep), Voile Pastel (poison) and Aroma-Voile (Provoc, Encore, Entrave, Anti-Soin,
 * Attraction, Tourmente): when a veil holder covers `target`, the events that announce the block; undefined
 * when nothing stops `status`.
 */
export function statusVeilBlock(
  state: BattleState,
  target: PokemonInstance,
  status: StatusType,
  source: PokemonInstance | null,
  move?: MoveDefinition,
): BattleEvent[] | undefined {
  const abilityId = STATUS_VEILS[status];
  const holder =
    abilityId === undefined
      ? undefined
      : veilHolderCovering(state, target, abilityId, source, move);
  if (abilityId === undefined || holder === undefined) {
    return undefined;
  }
  return veilEvents(holder, abilityId, target, status);
}

interface FlowerVeilInput {
  state: BattleState;
  target: PokemonInstance;
  targetTypes: readonly PokemonType[];
  source: PokemonInstance | null;
  move?: MoveDefinition;
}

/**
 * Flora-Voile: the major statuses that others give, and Bâillement, spare the Grass-type Pokémon it covers;
 * undefined when it stops nothing. `source` is null for a trap on the ground. The added effect of an attack
 * is stopped without a word.
 */
export function flowerVeilBlock(
  { state, target, targetTypes, source, move }: FlowerVeilInput,
  status: StatusType,
): BattleEvent[] | undefined {
  if (
    !targetTypes.includes(PokemonType.Grass) ||
    !isMajorStatus(status) ||
    source?.id === target.id
  ) {
    return undefined;
  }
  const holder = veilHolderCovering(state, target, "flower-veil", source, move);
  if (holder === undefined) {
    return undefined;
  }
  const isAddedEffect = move !== undefined && isOffensiveMove(move);
  return isAddedEffect ? [] : veilEvents(holder, "flower-veil", target, status);
}

function veilEvents(
  holder: PokemonInstance,
  abilityId: string,
  target: PokemonInstance,
  status: StatusType,
): BattleEvent[] {
  return [
    {
      type: BattleEventType.AbilityActivated,
      pokemonId: holder.id,
      abilityId,
      targetIds: [target.id],
    },
    { type: BattleEventType.StatusImmune, targetId: target.id, status },
  ];
}
