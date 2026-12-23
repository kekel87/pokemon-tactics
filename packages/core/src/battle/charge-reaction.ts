import { BattleEventType } from "../enums/battle-event-type";
import { Category } from "../enums/category";
import { ChargeReaction } from "../enums/charge-reaction";
import type { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { inflictAbilityStatus } from "./inflict-ability-status";

export interface ChargeReactionInput {
  /** The mon currently charging a reactive move that just took a hit (`damage > 0`). */
  victim: PokemonInstance;
  /** The mon that struck the victim. */
  attacker: PokemonInstance;
  /** The move the attacker used (a physical one arms Carapiège). */
  attackerMove: MoveDefinition;
  attackerTypes: PokemonType[];
  victimTypes: PokemonType[];
  /** The blow made contact, and nothing (Longue Portée, Pare-Effet) hides it from the victim. */
  touches: boolean;
  state: BattleState;
  random: RandomFn;
  abilityRegistry: AbilityHandlerRegistry | undefined;
}

/**
 * React to a charging mon being struck during its wait window (plan 150). Mutates `victim` /
 * `attacker` as needed and returns the events to emit. No-op unless the victim is charging a move
 * that carries a `chargeReaction`. Called from `handle-damage` AFTER the hit lands (`damage > 0`,
 * so after defenses/Substitute/immunity) and BEFORE any KO resolution.
 *
 * - `Focus` (Mitra-Poing): any direct damage cancels the T2 strike (`focusInterrupted`). Idempotent
 *   across a multi-hit move (only the first hit emits the event).
 * - `Beak` (Bec-Canon): a contact attacker is burned, if nothing keeps a burn away from it.
 *   The charge is NOT interrupted — the strike still fires on T2.
 * - `Shell` (Carapiège): a physical hit arms the trap (`shellTrapArmed`), enabling the T2 strike.
 */
export function applyChargeReaction(input: ChargeReactionInput): BattleEvent[] {
  const { victim, attacker, attackerMove } = input;
  const reaction = victim.chargingMove?.reaction;
  if (reaction === undefined) {
    return [];
  }

  if (reaction === ChargeReaction.Focus) {
    if (victim.focusInterrupted === true) {
      return [];
    }
    victim.focusInterrupted = true;
    return [
      {
        type: BattleEventType.FocusInterrupted,
        pokemonId: victim.id,
        moveId: victim.chargingMove?.moveId ?? "",
      },
    ];
  }

  if (reaction === ChargeReaction.Beak) {
    const [burned, ...reactions] = input.touches
      ? inflictAbilityStatus({
          state: input.state,
          source: victim,
          sourceTypes: input.victimTypes,
          target: attacker,
          targetTypes: input.attackerTypes,
          status: StatusType.Burned,
          random: input.random,
          abilityRegistry: input.abilityRegistry,
        })
      : [];
    if (burned === undefined) {
      return [];
    }
    return [
      { type: BattleEventType.BeakBlastBurn, pokemonId: victim.id, targetId: attacker.id },
      ...reactions,
    ];
  }

  // Shell (Carapiège): a physical hit arms the trap; a special hit leaves it disarmed.
  if (
    reaction === ChargeReaction.Shell &&
    attackerMove.category === Category.Physical &&
    victim.shellTrapArmed !== true
  ) {
    victim.shellTrapArmed = true;
    return [{ type: BattleEventType.ShellTrapArmed, pokemonId: victim.id }];
  }
  return [];
}
