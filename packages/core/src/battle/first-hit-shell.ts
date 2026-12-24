import { BattleEventType } from "../enums/battle-event-type";
import { Category } from "../enums/category";
import type { BattleEvent } from "../types/battle-event";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";
import { changeBattleForm, formsTurnedBy } from "./battle-form";

/** Fantômasque: what the broken disguise costs its holder. */
const DISGUISE_LOSS_FRACTION = 1 / 8;

export interface FirstHitShell {
  readonly abilityId: "disguise" | "ice-face";
  /** What the holder loses in place of the hit. */
  readonly damage: number;
}

/**
 * The shell a damaging hit of `move` would break. Tête de Gel (ice-face) takes the first
 * physical hit, for nothing. Fantômasque (disguise) takes the first hit of any kind, for 1/8 of max HP
 * (Gen 8+ rule). Brise Moule and the moves that ignore talents go through both; `attacker` is null for a strike that forgot its caster
 * (Prescience).
 */
export function intactShell(
  abilityRegistry: AbilityHandlerRegistry | undefined,
  target: PokemonInstance,
  attacker: PokemonInstance | null,
  move: Pick<MoveDefinition, "category" | "ignoresAbilities">,
): FirstHitShell | null {
  const ability =
    attacker === null
      ? abilityRegistry?.getForPokemon(target)
      : resolveDefensiveAbility(abilityRegistry, target, attacker, move);
  if (
    ability?.id === "ice-face" &&
    target.iceFaceBroken !== true &&
    move.category === Category.Physical
  ) {
    return { abilityId: ability.id, damage: 0 };
  }
  if (ability?.id === "disguise" && target.disguiseBroken !== true) {
    return {
      abilityId: ability.id,
      damage: Math.max(1, Math.floor(target.maxHp * DISGUISE_LOSS_FRACTION)),
    };
  }
  return null;
}

/**
 * The shell is gone, and it shows (Bekaglaçon's bare head, Mimiqui's torn rag): for the rest of the battle,
 * or until it snows again for Tête de Gel.
 */
export function breakShell(target: PokemonInstance, shell: FirstHitShell): BattleEvent[] {
  if (shell.abilityId === "ice-face") {
    target.iceFaceBroken = true;
  } else {
    target.disguiseBroken = true;
  }
  return [
    {
      type: BattleEventType.AbilityActivated,
      pokemonId: target.id,
      abilityId: shell.abilityId,
      targetIds: [target.id],
    },
    ...changeBattleForm(target, formsTurnedBy(shell.abilityId, target)[1]?.definitionId),
  ];
}

/**
 * For the moves that write HP themselves (Croc Fatal, Effort, Tout ou Rien): the shell of the target
 * breaks in place of the hit. Null when nothing stands in the way.
 */
export function strikeShell(
  abilityRegistry: AbilityHandlerRegistry | undefined,
  target: PokemonInstance,
  attacker: PokemonInstance,
  move: MoveDefinition,
): BattleEvent[] | null {
  const shell = intactShell(abilityRegistry, target, attacker, move);
  if (shell === null) {
    return null;
  }
  const lost = Math.min(target.currentHp, shell.damage);
  target.currentHp -= lost;
  target.lastHitBy = { attackerId: attacker.id, moveId: move.id };
  const events: BattleEvent[] = [
    ...breakShell(target, shell),
    { type: BattleEventType.DamageDealt, targetId: target.id, amount: lost, effectiveness: 1 },
  ];
  if (target.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: target.id, countdownStart: 0 });
  }
  return events;
}
