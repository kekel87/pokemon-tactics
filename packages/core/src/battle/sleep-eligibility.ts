import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import { EffectTarget } from "../enums/effect-target";
import { FieldTerrain } from "../enums/field-terrain";
import type { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { DEFAULT_STATUS_RULES, type StatusRules } from "../types/status-rules";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { abilityStatusBlock } from "./ability-status-block";
import { isOnFieldTerrain } from "./field-terrain-system";
import { isMajorStatus } from "./stat-modifier";
import { isUnderNoSleepAura } from "./uproar-aura";
import { veilHolderCovering } from "./veil-system";

/**
 * Shared sleep gate for Bâillement (yawn, plan 154): the target can fall asleep only if it has no
 * major status, isn't on Electric/Misty terrain (grounded), isn't under a Brouhaha no-sleep aura, and
 * isn't protected by a sleep-blocking ability (Insomnia / Vital Spirit / Comatose / Sweet Veil).
 * Used both at cast (fail Bâillement early) and at the drowsy tick (skip the conversion silently).
 * Safeguard / Substitute are intentionally NOT re-checked at the tick — the canon Yawn conversion
 * commits at cast; only conditions that can flip between the two ticks matter here.
 */
export function canReceiveSleep(
  state: BattleState,
  target: PokemonInstance,
  targetTypes: readonly PokemonType[],
  abilityRegistry: AbilityHandlerRegistry | undefined,
): boolean {
  return (
    !target.statusEffects.some((status) => isMajorStatus(status.type)) &&
    !isKeptAwake(state, target, targetTypes, abilityRegistry)
  );
}

/** Something around the mon, or its own ability, keeps it from falling asleep. */
function isKeptAwake(
  state: BattleState,
  target: PokemonInstance,
  targetTypes: readonly PokemonType[],
  abilityRegistry: AbilityHandlerRegistry | undefined,
): boolean {
  if (
    isOnFieldTerrain(state, target, targetTypes, FieldTerrain.Electric) ||
    isOnFieldTerrain(state, target, targetTypes, FieldTerrain.Misty) ||
    isUnderNoSleepAura(state, target.position)
  ) {
    return true;
  }
  // Gluco-Voile (sweet-veil): a holder within r2 keeps its side awake.
  if (veilHolderCovering(state, target, "sweet-veil", null) !== undefined) {
    return true;
  }
  return abilityStatusBlock(state, target, StatusType.Asleep, abilityRegistry).blocked;
}

/** Repos (rest): the user heals by falling asleep. */
export function isRest(move: MoveDefinition): boolean {
  return (
    move.effects.some((effect) => effect.kind === EffectKind.HealSelf) &&
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.Status &&
        effect.target === EffectTarget.Self &&
        "status" in effect &&
        effect.status === StatusType.Asleep,
    )
  );
}

/**
 * Repos works on a hurt mon that can fall asleep. Sleep takes the place of its burn or poison: only
 * being asleep already stops it. Rune Protect does not count, the mon does it to itself.
 */
export function canRest(
  state: BattleState,
  user: PokemonInstance,
  userTypes: readonly PokemonType[],
  abilityRegistry: AbilityHandlerRegistry | undefined,
): boolean {
  return (
    user.currentHp < user.maxHp &&
    !user.statusEffects.some(({ type }) => type === StatusType.Asleep) &&
    !isKeptAwake(state, user, userTypes, abilityRegistry)
  );
}

/**
 * Put the target to sleep with a duration sampled from the status rules (mirrors `handle-status`),
 * honouring a shortening ability (Matinal / early-bird). Returns the `StatusApplied` event.
 */
export function applySleep(
  target: PokemonInstance,
  random: RandomFn,
  statusRules: StatusRules = DEFAULT_STATUS_RULES,
  abilityRegistry?: AbilityHandlerRegistry,
): BattleEvent[] {
  const events: BattleEvent[] = [];
  const samples = statusRules.sleep.sampleTurns;
  const index = Math.floor(random() * samples.length);
  const baseDuration = samples[index] ?? samples[0] ?? 1;

  let remainingTurns = baseDuration;
  let shortenedByAbilityId: string | undefined;
  const ability = abilityRegistry?.getForPokemon(target);
  if (ability?.onStatusDurationModify) {
    const result = ability.onStatusDurationModify({
      self: target,
      status: StatusType.Asleep,
      duration: baseDuration,
    });
    if (result.duration < baseDuration) {
      shortenedByAbilityId = ability.id;
    }
    remainingTurns = result.duration;
    events.push(...result.events);
  }

  target.statusEffects.push({
    type: StatusType.Asleep,
    remainingTurns,
    ...(shortenedByAbilityId ? { shortenedByAbilityId } : {}),
  });
  events.push({
    type: BattleEventType.StatusApplied,
    targetId: target.id,
    status: StatusType.Asleep,
  });
  return events;
}
