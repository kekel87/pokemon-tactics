import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { Effect } from "../types/effect";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { VolatileStatus } from "../types/volatile-status";

/** Two traps of different kinds hold the same Pokémon side by side; two of a kind don't add up. */
const TrapKind = {
  /** Étreinte: hurts each turn, for a few turns. */
  Binding: "binding",
  /** Octoprise: takes stages each turn. */
  Wearing: "wearing",
  /** Verrou Enchanté: a turn or so. */
  Brief: "brief",
  /** Regard Noir, Croque Fort, Ultime Bastion. */
  Lasting: "lasting",
} as const;
type TrapKind = (typeof TrapKind)[keyof typeof TrapKind];

type Trap = Pick<VolatileStatus, "damagePerTurn" | "dropsPerTurn"> & { turns: number };

function trapKindOf({ damagePerTurn, dropsPerTurn, turns }: Trap): TrapKind {
  if (damagePerTurn !== undefined) {
    return TrapKind.Binding;
  }
  if (dropsPerTurn !== undefined) {
    return TrapKind.Wearing;
  }
  return turns > 0 ? TrapKind.Brief : TrapKind.Lasting;
}

function isHeldBy(pokemon: PokemonInstance, kind: TrapKind): boolean {
  return pokemon.volatileStatuses.some(
    (status) =>
      status.type === StatusType.Trapped &&
      trapKindOf({ ...status, turns: status.remainingTurns }) === kind,
  );
}

/** Is the target already in a trap of the kind this effect lays? */
export function isAlreadyTrappedBy(
  target: PokemonInstance,
  effect: Extract<Effect, { kind: typeof EffectKind.Status }>,
): boolean {
  if (!("status" in effect)) {
    return false;
  }
  const { damagePerTurn, dropsPerTurn, turns = -1 } = effect;
  const kind = trapKindOf({ damagePerTurn, dropsPerTurn, turns });
  // Verrou Enchanté adds nothing to a hold that has no end.
  return isHeldBy(target, kind) || (kind === TrapKind.Brief && isHeldForGood(target));
}

export function isAlreadyHeldBy(target: PokemonInstance, move: MoveDefinition): boolean {
  return move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Status &&
      "status" in effect &&
      effect.status === StatusType.Trapped &&
      isAlreadyTrappedBy(target, effect),
  );
}

export function isHeldForGood(pokemon: PokemonInstance): boolean {
  return isHeldBy(pokemon, TrapKind.Lasting);
}

/** Tells that nothing traps `pokemon` any more: silent while another trap still does. */
export function trapReleaseEvents(pokemon: PokemonInstance): BattleEvent[] {
  return pokemon.volatileStatuses.some(({ type }) => type === StatusType.Trapped)
    ? []
    : [
        {
          type: BattleEventType.StatusRemoved,
          targetId: pokemon.id,
          status: StatusType.Trapped,
        },
      ];
}
