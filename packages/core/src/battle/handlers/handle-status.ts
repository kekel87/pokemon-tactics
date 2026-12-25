import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import { EffectTarget } from "../../enums/effect-target";
import { FieldTerrain } from "../../enums/field-terrain";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusImmuneReason } from "../../enums/status-immune-reason";
import type { StatusType } from "../../enums/status-type";
import { StatusType as StatusTypeEnum } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import { ProtectionReason } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { DEFAULT_STATUS_RULES, type StatusRules } from "../../types/status-rules";
import type { AbilityHandlerRegistry } from "../ability-handler-registry";
import { resolveDefensiveAbility } from "../ability-suppression";
import { isProtectedFromStatus } from "../aura-system";
import { effectConditionHolds } from "../condition-eval";
import type { EffectContext } from "../effect-handler-registry";
import { effectiveHeldItem } from "../effective-held-item";
import { activeHeldItemId, isEffectivelyGrounded } from "../field-global-system";
import { isOnFieldTerrain } from "../field-terrain-system";
import { tryMentalHerbCure } from "../mental-herb";
import { isStatusMoveImmune } from "../move-effectiveness";
import { moveFailed } from "../move-failed";
import { isOffensiveMove } from "../pressure";
import { slipsThroughTrap } from "../pure-trap";
import { isSaltedBy } from "../salt-share";
import { isMajorStatus } from "../stat-modifier";
import { shouldSubstituteBlock } from "../substitute-system";
import { isAlreadyTrappedBy } from "../trap-kind";
import { isUnderNoSleepAura } from "../uproar-aura";
import { flowerVeilBlock, statusVeilBlock } from "../veil-system";
import { effectiveWeather, shouldBlockFreezeInSun, weatherUnder } from "../weather-system";

/** Longest a partial trap (Étreinte…) can last — matches the 4..5 roll in getStatusDuration. */
const TRAPPED_MAX_DURATION = 5;

const VOLATILE_STATUSES: ReadonlySet<StatusType> = new Set([
  StatusTypeEnum.Confused,
  StatusTypeEnum.Seeded,
  StatusTypeEnum.Trapped,
  StatusTypeEnum.Intimidated,
  StatusTypeEnum.Infatuated,
  StatusTypeEnum.LockedOn,
  StatusTypeEnum.Roosted,
  StatusTypeEnum.Flinch,
  StatusTypeEnum.Taunted,
  StatusTypeEnum.Charged,
  StatusTypeEnum.HealBlocked,
  StatusTypeEnum.SoundBlocked,
  StatusTypeEnum.Tormented,
  StatusTypeEnum.Identified,
  StatusTypeEnum.Telekinesis,
  StatusTypeEnum.Electrified,
  StatusTypeEnum.Raging,
  StatusTypeEnum.MagicCoat,
  StatusTypeEnum.Snatching,
  StatusTypeEnum.IonDeluge,
  StatusTypeEnum.SyrupCovered,
  StatusTypeEnum.Salted,
  StatusTypeEnum.Exposed,
]);

const STATUS_TYPE_IMMUNITIES: Partial<Record<StatusType, readonly PokemonType[]>> = {
  [StatusTypeEnum.Poisoned]: [PokemonType.Poison, PokemonType.Steel],
  [StatusTypeEnum.BadlyPoisoned]: [PokemonType.Poison, PokemonType.Steel],
  [StatusTypeEnum.Paralyzed]: [PokemonType.Electric],
  [StatusTypeEnum.Burned]: [PokemonType.Fire],
  [StatusTypeEnum.Frozen]: [PokemonType.Ice],
};

export function isImmuneToStatusByType(
  targetTypes: readonly PokemonType[],
  status: StatusType,
): boolean {
  const immuneTypes = STATUS_TYPE_IMMUNITIES[status];
  if (!immuneTypes) {
    return false;
  }
  return targetTypes.some((type) => immuneTypes.includes(type));
}

/** Corrosion: the holder poisons Poison- and Steel-type Pokémon too. */
export function corrodesTypeImmunity(
  abilityRegistry: AbilityHandlerRegistry | undefined,
  attacker: PokemonInstance,
  status: StatusType,
): boolean {
  return (
    (status === StatusTypeEnum.Poisoned || status === StatusTypeEnum.BadlyPoisoned) &&
    abilityRegistry?.getForPokemon(attacker)?.poisonsAnyType === true
  );
}

export function handleStatus(context: EffectContext): BattleEvent[] {
  const events: BattleEvent[] = [];
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.Status }>;
  const random = context.random;
  const statusRules = context.statusRules ?? DEFAULT_STATUS_RULES;

  const resolvedTargets =
    effect.target === EffectTarget.Self ? [context.attacker] : context.targets;

  const appliesIf = "appliesIf" in effect ? effect.appliesIf : undefined;

  const isPositionLinked = "positionLinked" in effect && effect.positionLinked === true;
  let isAlreadySo = false;

  for (const target of resolvedTargets) {
    if (random() * 100 >= effect.chance || target.currentHp <= 0) {
      continue;
    }

    // Conditional secondary (B3): gate the effect on a battle-state predicate (alluring-voice,
    // burning-jealousy only apply if the target holds a fresh, un-cashed stat boost).
    if (
      appliesIf !== undefined &&
      !effectConditionHolds(appliesIf, context.attacker, target, context.state)
    ) {
      continue;
    }

    const status: StatusType =
      "statuses" in effect
        ? (effect.statuses[Math.floor(random() * effect.statuses.length)] ?? effect.statuses[0])
        : effect.status;

    const targetTypes =
      target.id === context.attacker.id
        ? context.attackerTypes
        : (context.targetTypesMap.get(target.id) ?? []);
    // Brise Moule ignores the target's breakable status-blockers (Vaccin, Échauffement, Feuille
    // Garde, …). Non-breakable hooks (Matinal duration, Synchro reaction) still resolve.
    const targetAbility = resolveDefensiveAbility(
      context.abilityRegistry,
      target,
      context.attacker,
      context.move,
    );

    if (status === StatusTypeEnum.Seeded) {
      if (targetTypes.includes(PokemonType.Grass)) {
        events.push({
          type: BattleEventType.StatusImmune,
          targetId: target.id,
          status,
        });
        continue;
      }
    }

    // Lévikinésie (telekinesis) can't lift what gravity, Anti-Air or a Balle Fer holds down.
    if (status === StatusTypeEnum.Telekinesis && isEffectivelyGrounded(context.state, target)) {
      events.push(...moveFailed(context.attacker.id, context.move));
      continue;
    }

    if (
      (status === StatusTypeEnum.Trapped && slipsThroughTrap(targetTypes, context.move)) ||
      isStatusMoveImmune(
        context.state,
        context.typeChart,
        context.move,
        context.abilityRegistry?.getForPokemon(context.attacker)?.id,
        target,
        targetTypes,
      ) ||
      (isImmuneToStatusByType(targetTypes, status) &&
        !corrodesTypeImmunity(context.abilityRegistry, context.attacker, status))
    ) {
      events.push({
        type: BattleEventType.StatusImmune,
        targetId: target.id,
        status,
      });
      continue;
    }

    if (status === StatusTypeEnum.Frozen) {
      const activeWeather = effectiveWeather(context.state, (pokemon) => {
        if (pokemon.currentHp <= 0) {
          return false;
        }
        const handler = context.abilityRegistry?.getForPokemon(pokemon);
        return handler?.suppressesWeatherEffects === true;
      });
      if (shouldBlockFreezeInSun(activeWeather)) {
        events.push({
          type: BattleEventType.StatusImmune,
          targetId: target.id,
          status,
          reason: StatusImmuneReason.Weather,
        });
        continue;
      }
    }

    if (isMajorStatus(status) && target.statusEffects.some(({ type }) => isMajorStatus(type))) {
      isAlreadySo = true;
      continue;
    }

    const statusBlockWeather = effectiveWeather(context.state, (pokemon) => {
      if (pokemon.currentHp <= 0) {
        return false;
      }
      const handler = context.abilityRegistry?.getForPokemon(pokemon);
      return handler?.suppressesWeatherEffects === true;
    });
    const statusBlockResult = targetAbility?.onStatusBlocked?.({
      self: target,
      status,
      source: context.attacker,
      weather: weatherUnder(activeHeldItemId(context.state, target), statusBlockWeather),
    });
    if (statusBlockResult?.blocked) {
      events.push(...statusBlockResult.events);
      events.push({
        type: BattleEventType.StatusImmune,
        targetId: target.id,
        status,
      });
      continue;
    }

    // A veil holder within r2 keeps the status off its side.
    const veilBlock =
      statusVeilBlock(context.state, target, status, context.attacker, context.move) ??
      flowerVeilBlock(
        {
          state: context.state,
          target,
          targetTypes,
          source: context.attacker,
          move: context.move,
        },
        status,
      );
    if (veilBlock !== undefined) {
      events.push(...veilBlock);
      continue;
    }

    const safeguardProtection = isProtectedFromStatus(
      context.state,
      context.attacker,
      target,
      status,
    );
    if (safeguardProtection.protected) {
      events.push({
        type: BattleEventType.StatusBlocked,
        pokemonId: target.id,
        status,
        reason: ProtectionReason.Safeguard,
        protectingCasterId: safeguardProtection.casterId,
      });
      continue;
    }

    if (shouldSubstituteBlock(context.attacker, target, context.move)) {
      events.push({
        type: BattleEventType.StatusBlocked,
        pokemonId: target.id,
        status,
        reason: ProtectionReason.Substitute,
      });
      continue;
    }

    // Misty Terrain (B4): grounded mons on the zone are immune to major statuses and confusion.
    if (
      (isMajorStatus(status) || status === StatusTypeEnum.Confused) &&
      isOnFieldTerrain(context.state, target, targetTypes, FieldTerrain.Misty)
    ) {
      events.push({
        type: BattleEventType.StatusBlocked,
        pokemonId: target.id,
        status,
        reason: ProtectionReason.MistyTerrain,
      });
      continue;
    }

    // Electric Terrain (B4): grounded mons on the zone cannot fall asleep.
    if (
      status === StatusTypeEnum.Asleep &&
      isOnFieldTerrain(context.state, target, targetTypes, FieldTerrain.Electric)
    ) {
      events.push({
        type: BattleEventType.StatusBlocked,
        pokemonId: target.id,
        status,
        reason: ProtectionReason.ElectricTerrain,
      });
      continue;
    }

    // Brouhaha (uproar, plan 149): the din prevents sleep for anyone inside a caster's r3 aura.
    if (status === StatusTypeEnum.Asleep && isUnderNoSleepAura(context.state, target.position)) {
      events.push({
        type: BattleEventType.StatusBlocked,
        pokemonId: target.id,
        status,
        reason: ProtectionReason.UproarNoise,
      });
      continue;
    }

    if (isVolatileStatus(status)) {
      const alreadyHas =
        status === StatusTypeEnum.Trapped
          ? isAlreadyTrappedBy(target, effect)
          : target.volatileStatuses.some(
              (volatile) =>
                volatile.type === status &&
                (status !== StatusTypeEnum.Seeded || volatile.sourceId === context.attacker.id),
            );
      if (alreadyHas) {
        isAlreadySo = true;
        continue;
      }
      // The salt goes with whoever threw it: felled by its own blow, it leaves none.
      if (status === StatusTypeEnum.Salted && context.attacker.currentHp <= 0) {
        continue;
      }
      // Carapace Mue (shed-shell): the holder is immune to every trapping status (partial or
      // position-linked) — the trap simply fails to take hold.
      if (
        status === StatusTypeEnum.Trapped &&
        effectiveHeldItem(context.state, target, context.itemRegistry)?.immuneToTrapping === true
      ) {
        events.push({
          type: BattleEventType.StatusBlocked,
          pokemonId: target.id,
          status,
          reason: ProtectionReason.HeldItem,
        });
        continue;
      }
      // Position-linked trap (mean-look, block): root the target with remainingTurns -1 while the
      // caster stays adjacent. position-linked-statuses.ts releases it when the source faints or
      // moves away. Same state Magnépik (magnet-pull) produces.
      const isPositionLinkedTrap = status === StatusTypeEnum.Trapped && isPositionLinked;

      const attackerItem = effectiveHeldItem(context.state, context.attacker, context.itemRegistry);

      let remainingTurns = -1;
      if (!isPositionLinkedTrap) {
        const fixedTurns = "turns" in effect ? effect.turns : undefined;
        const baseDuration = fixedTurns ?? getStatusDuration(status, random, statusRules) ?? 1;
        remainingTurns = baseDuration;
        // Accro Griffe (grip-claw): the attacker forces a partial trap to its maximum duration.
        if (
          fixedTurns === undefined &&
          status === StatusTypeEnum.Trapped &&
          attackerItem?.maximizesTrapDuration === true
        ) {
          remainingTurns = TRAPPED_MAX_DURATION;
        }
        if (targetAbility?.onStatusDurationModify) {
          const result = targetAbility.onStatusDurationModify({
            self: target,
            status,
            duration: remainingTurns,
          });
          remainingTurns = result.duration;
          events.push(...result.events);
        }
      }
      // Bande Étreinte (binding-band): the attacker doubles the trap's per-turn chip damage.
      let trapDamagePerTurn: number | undefined;
      if (
        "damagePerTurn" in effect &&
        status === StatusTypeEnum.Trapped &&
        effect.damagePerTurn !== undefined
      ) {
        trapDamagePerTurn =
          attackerItem?.doublesTrapDamage === true
            ? effect.damagePerTurn * 2
            : effect.damagePerTurn;
      }
      target.volatileStatuses.push({
        type: status,
        remainingTurns,
        ...(status === StatusTypeEnum.Seeded ||
        status === StatusTypeEnum.SyrupCovered ||
        status === StatusTypeEnum.Salted ||
        isPositionLinkedTrap
          ? { sourceId: context.attacker.id }
          : {}),
        ...(isPositionLinkedTrap && effect.linkRadius !== undefined
          ? { linkRadius: effect.linkRadius }
          : {}),
        ...(isPositionLinkedTrap && effect.dropsPerTurn !== undefined
          ? { dropsPerTurn: effect.dropsPerTurn }
          : {}),
        ...(trapDamagePerTurn === undefined ? {} : { damagePerTurn: trapDamagePerTurn }),
      });
    } else {
      const baseDuration = getStatusDuration(status, random, statusRules);
      let remainingTurns: number | null = baseDuration;
      let shortenedByAbilityId: string | undefined;
      if (baseDuration !== null && targetAbility?.onStatusDurationModify) {
        const result = targetAbility.onStatusDurationModify({
          self: target,
          status,
          duration: baseDuration,
        });
        if (result.duration < baseDuration) {
          shortenedByAbilityId = targetAbility.id;
        }
        remainingTurns = result.duration;
      }
      target.statusEffects.push({
        type: status,
        remainingTurns,
        ...(shortenedByAbilityId ? { shortenedByAbilityId } : {}),
      });
    }

    const statusEvent: BattleEvent = {
      type: BattleEventType.StatusApplied,
      targetId: target.id,
      status,
    };
    events.push(statusEvent);
    if (status === StatusTypeEnum.Salted) {
      events.push(...freeFormerSalted(context, target));
    }

    // Herbe Mentale (mental-herb): a move-restricting volatile (Provoc, Attraction, Anti-Soin…) is
    // cured the instant it lands, consuming the herb.
    events.push(...tryMentalHerbCure(context.state, target, status, context.itemRegistry));

    if (isMajorStatus(status) && targetAbility?.onAfterStatusReceived) {
      const abilityEvents = targetAbility.onAfterStatusReceived({
        self: target,
        source: context.attacker,
        status,
        state: context.state,
        selfTypes: targetTypes,
        sourceTypes: context.attackerTypes,
        random,
        abilityRegistry: context.abilityRegistry,
      });
      events.push(...abilityEvents);
    }
  }

  const isWholeMove = context.move.effects.length === 1 && !isOffensiveMove(context.move);
  if (isAlreadySo && isWholeMove && events.length === 0) {
    return moveFailed(context.attacker.id, context.move);
  }
  return events;
}

/** Salaison (salt-cure): a caster keeps one mon salted at a time, the last. */
function freeFormerSalted(context: EffectContext, latest: PokemonInstance): BattleEvent[] {
  const events: BattleEvent[] = [];
  for (const other of context.state.pokemon.values()) {
    if (other.id === latest.id || !isSaltedBy(other, context.attacker.id)) {
      continue;
    }
    other.volatileStatuses = other.volatileStatuses.filter(
      ({ type }) => type !== StatusTypeEnum.Salted,
    );
    events.push({
      type: BattleEventType.StatusRemoved,
      targetId: other.id,
      status: StatusTypeEnum.Salted,
    });
  }
  return events;
}

export function isVolatileStatus(status: StatusType): boolean {
  return VOLATILE_STATUSES.has(status);
}

/** Turns a freshly inflicted status lasts, null for those with no end of their own. */
export function getStatusDuration(
  status: StatusType,
  random: () => number,
  rules: StatusRules = DEFAULT_STATUS_RULES,
): number | null {
  switch (status) {
    case StatusTypeEnum.Asleep: {
      const samples = rules.sleep.sampleTurns;
      const index = Math.floor(random() * samples.length);
      return samples[index] ?? samples[0] ?? 1;
    }
    case StatusTypeEnum.Confused:
      return Math.floor(random() * 4) + 1;
    case StatusTypeEnum.Seeded:
      return -1;
    case StatusTypeEnum.Trapped:
      return Math.floor(random() * 2) + 4;
    case StatusTypeEnum.Flinch:
    case StatusTypeEnum.Electrified:
      return 1;
    case StatusTypeEnum.Taunted:
      return 3;
    case StatusTypeEnum.HealBlocked:
    case StatusTypeEnum.SoundBlocked:
      return 2;
    case StatusTypeEnum.Telekinesis:
    case StatusTypeEnum.SyrupCovered:
      return 3;
    case StatusTypeEnum.Tormented:
    case StatusTypeEnum.Identified:
    case StatusTypeEnum.Salted:
      return -1;
    default:
      return null;
  }
}
