import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import { Arrival } from "../../types/arrival";
import type { BattleEvent } from "../../types/battle-event";
import { clearVolatileState } from "../clear-volatile-state";
import type { EffectContext } from "../effect-handler-registry";
import { raisedMon } from "../raised-mon";

/**
 * Vœu Soin (healing-wish), reinvented for the grid (no switch-in to heal). The
 * caster sacrifices itself (self-KO handled engine-side via `selfKo`) and, in exchange, acts on the
 * occupant of the targeted tile:
 *  - a KO'd occupant is REVIVED to `revivePercent` of its max HP (50%), as good as new, and arrives on
 *    the grid like a mon that comes home (`PokemonInstance.arrival`);
 *  - a living occupant is HEALED to `healPercent` of its max HP (100%), status cleared;
 *  - an empty tile / no occupant → the move whiffs (the caster still faints).
 *
 * Second Souffle (revival-blessing) shares the raising, for a fainted ally only, once per battle and at
 * no cost to its user.
 *
 * Any occupant is a valid target — ally or enemy, alive or KO (the player's choice, even a poor one).
 * A living occupant is preferred over a buried KO'd one (a corpse whose tile was re-taken cannot be
 * revived under the new occupant — see docs/plans/147).
 */
export function handleReviveOrHeal(context: EffectContext): BattleEvent[] {
  const raised = raisedMon(context.state, context.attacker, context.move, context.targetPosition);
  if (raised === null) {
    return [{ type: BattleEventType.ReviveOrHealFailed, casterId: context.attacker.id }];
  }

  const { pokemon: target, hp: newHp, isRevived: revived } = raised;
  target.currentHp = newHp;
  if (revived) {
    clearVolatileState(target);
    target.arrival = Arrival.Fresh;
  } else {
    target.statusEffects = [];
    // Intimidation stays with its aura, which would otherwise take a second stage.
    target.volatileStatuses = target.volatileStatuses.filter(
      ({ type }) => type === StatusType.Intimidated,
    );
    target.toxicCounter = 0;
  }
  if (context.move.targetsFaintedAlly === true) {
    context.attacker.hasRevivedAlly = true;
  }

  return [
    {
      type: BattleEventType.PokemonRevived,
      pokemonId: target.id,
      casterId: context.attacker.id,
      hp: newHp,
      revived,
    },
  ];
}
