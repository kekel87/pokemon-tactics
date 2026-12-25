import { BattleEventType } from "../../../enums/battle-event-type";
import type { PokemonType } from "../../../enums/pokemon-type";
import { StatName } from "../../../enums/stat-name";
import type { BattleEvent } from "../../../types/battle-event";
import type { PokemonInstance } from "../../../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "../../ability-handler-registry";
import { startingDefinitionId } from "../../battle-form";
import { effectiveBaseSpeed } from "../../effective-base-speed";
import { effectiveCombatStats } from "../../effective-combat-stats";
import { effectiveGender } from "../../effective-gender";
import { effectiveMoveIds } from "../../effective-move-ids";
import { bodyWeight } from "../../effective-weight";
import { forgetAuraStages } from "../../forget-aura-stages";
import { computeMovement } from "../../stat-modifier";

/**
 * The talent a copy ends up with: none when the copied one does not work on a copy (Fantômasque, Tête de
 * Gel, Gaz Inhibiteur…).
 */
export function abilityLeftByCopy(
  abilityRegistry: AbilityHandlerRegistry | undefined,
  abilityId: string | undefined,
): string | undefined {
  return abilityId !== undefined && abilityRegistry?.get(abilityId)?.inertOnCopy === true
    ? undefined
    : abilityId;
}

/**
 * Shared Morphing routine (plan 157), used by both the `transform` move and the Imposteur ability.
 * The caster becomes a live copy of `target`: combat stats, base speed, moves, weight and gender are
 * snapshotted into `caster.transformState`; the stat stages are copied in place (#650); the copied
 * types + ability are passed in already-resolved (via `resolveBaseTypes` / `effectiveAbilityId`).
 *
 * Level, `maxHp` and `currentHp` stay the caster's (#649). Per decision #656 ("manip écrase") the
 * caster's own pre-existing type/ability/speed overrides are purged so the morph is the active layer;
 * a later Détrempage / Échange / Permuvitesse re-posts its own override, which then wins.
 *
 * Callers own the failure gates (Substitute, already-transformed, Imposteur target); this routine
 * assumes the transform is legal and only mutates + emits `Transformed`.
 */
export function applyTransform(
  caster: PokemonInstance,
  target: PokemonInstance,
  targetTypes: PokemonType[],
  targetAbilityId: string | undefined,
): BattleEvent[] {
  const moveIds = [...effectiveMoveIds(target)];

  // #656: drop the caster's own overrides so transformState is the active identity layer.
  caster.typeOverride = undefined;
  caster.addedType = undefined;
  caster.abilityIdOverride = undefined;
  caster.abilitySuppressed = undefined;
  caster.abilityTurnCounter = undefined;
  caster.speedStatOverride = undefined;
  // Plan 162: Partage Garde / Stockage state is dropped so transformState is the active identity layer.
  caster.defenseStatOverride = undefined;
  caster.spDefenseStatOverride = undefined;
  caster.attackStatOverride = undefined;
  caster.spAttackStatOverride = undefined;
  caster.weightReduction = undefined;
  caster.stockpileCount = undefined;
  caster.stockpileDefBoost = undefined;
  caster.stockpileSpDefBoost = undefined;
  // None of the copied moves has been used yet (Dernier Recours).
  caster.usedMoveIds = undefined;

  // #650: plain snapshot of the target's stat stages; they diverge in place afterwards.
  caster.statStages = { ...target.statStages };
  for (const stat of Object.values(StatName)) {
    forgetAuraStages(caster, stat);
  }

  caster.transformState = {
    definitionId: target.definitionId,
    startingDefinitionId:
      target.transformState?.startingDefinitionId ?? startingDefinitionId(target),
    combatStats: { ...effectiveCombatStats(target) },
    baseSpeed: effectiveBaseSpeed(target),
    types: [...targetTypes],
    abilityId: targetAbilityId,
    moveIds,
    weight: bodyWeight(target),
    gender: effectiveGender(target),
  };

  // #647: the copied Speed drives both the CT tempo (via effectiveBaseSpeed) and the movement range.
  caster.derivedStats.movement = computeMovement(
    effectiveBaseSpeed(caster),
    caster.statStages[StatName.Speed],
  );

  return [
    {
      type: BattleEventType.Transformed,
      pokemonId: caster.id,
      intoDefinitionId: target.definitionId,
      moveIds,
    },
  ];
}
