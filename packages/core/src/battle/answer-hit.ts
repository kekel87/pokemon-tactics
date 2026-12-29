import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Grid } from "../grid/Grid";
import type { BattleEvent } from "../types/battle-event";
import type { HeldItemHandler } from "../types/held-item-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { abilityScaledStages } from "./ability-scaled-stages";
import { resolveDefensiveAbility } from "./ability-suppression";
import { answerLastHit } from "./answer-last-hit";
import { applyStatStage } from "./apply-stat-stage";
import { areBerriesSuppressed } from "./berry-suppression";
import { applyChargeReaction } from "./charge-reaction";
import { cheekPouchHeals } from "./cheek-pouch";
import { isContactNullified } from "./contact-nullified";
import type { EffectContext } from "./effect-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";
import { isOnFieldTerrain } from "./field-terrain-system";
import { resistsForcedDisplacement } from "./forced-displacement";
import { ejectionTile, ejectToSpawn } from "./forced-teleport";
import { consumeHeldItem, removeHeldItem } from "./held-item-transfer";
import { tryMentalHerbCure } from "./mental-herb";
import { silencesAfterEffects } from "./pays-life-orb";

/** What a hit left on its target, for the talents and items that answer it. */
interface HitTaken {
  readonly damage: number;
  /** What the target really lost, the overkill apart; a shell counts for nothing here. */
  readonly hpLost: number;
  readonly wasAtMaxHp: boolean;
  readonly isCrit: boolean;
  readonly isSuperEffective: boolean;
  /** A hit the shell takes has landed all the same. */
  readonly hasLanded: boolean;
  /** The item of the target as it can answer: neither suppressed nor just stolen. */
  readonly item: HeldItemHandler | undefined;
  /** Croc Fatal, Effort: a loss the formula has no part in, so no resist berry either. */
  readonly isSetLoss?: boolean;
  /** One hit of several: what waits for the last one does not answer yet. */
  readonly isInSeries?: boolean;
}

/** Bajoues heals the moment the berry is eaten, in the middle of the attack. */
export function withCheekPouch(context: EffectContext, events: BattleEvent[]): BattleEvent[] {
  const fighters = [context.attacker, ...context.targets];
  return [...events, ...cheekPouchHeals(fighters, events, context.itemRegistry)];
}

/**
 * Pare-Effet and Gant de Boxe only mute the target's reactions to the touch (Casque Brut, Statik,
 * Bec-Canon): the move still counts as contact for its user's own effects (Toxitouche).
 */
function touchOf(context: EffectContext): { isContact: boolean; contactNullified: boolean } {
  const isContact = context.move.flags?.contact === true;
  return { isContact, contactNullified: isContact && isContactNullified(context) };
}

/** A charging Mitra-Poing, Bec-Canon or Carapiège reacts to the hit, before any K.O. is told. */
export function interruptCharge(context: EffectContext, target: PokemonInstance): BattleEvent[] {
  if (context.attacker.id === target.id || target.chargingMove?.reaction === undefined) {
    return [];
  }
  const { isContact, contactNullified } = touchOf(context);
  return applyChargeReaction({
    victim: target,
    attacker: context.attacker,
    attackerMove: context.move,
    attackerTypes: context.attackerTypes,
    victimTypes: context.targetTypesMap.get(target.id) ?? [],
    touches: isContact && !contactNullified,
    state: context.state,
    random: context.random,
    abilityRegistry: context.abilityRegistry,
  });
}

/** Everything a hit sets off once it is told: talents of both sides, item of the target, ejections. */
export function answerHit(
  context: EffectContext,
  target: PokemonInstance,
  {
    damage,
    hpLost,
    wasAtMaxHp,
    isCrit,
    isSuperEffective,
    hasLanded,
    item,
    isSetLoss = context.move.fixedDamage !== undefined,
    isInSeries = false,
  }: HitTaken,
): BattleEvent[] {
  const events: BattleEvent[] = [];
  const defenderTypes = context.targetTypesMap.get(target.id) ?? [];
  const { isContact, contactNullified } = touchOf(context);
  const targetAbility = resolveDefensiveAbility(
    context.abilityRegistry,
    target,
    context.attacker,
    context.move,
  );

  // Frénésie (rage): Attack +1 on every hit taken.
  if (
    hasLanded &&
    target.currentHp > 0 &&
    context.attacker.id !== target.id &&
    target.volatileStatuses.some((volatile) => volatile.type === StatusType.Raging)
  ) {
    const stages = abilityScaledStages(context.abilityRegistry, target, target, 1);
    events.push(...applyStatStage(target, StatName.Attack, stages).events);
  }

  // Called even when the hit KO'd the target: most reactive abilities self-guard on `self.currentHp
  // > 0` (a buff on a fainted holder is meaningless), but Boom Final (aftermath) needs the KO case
  // to backfire on the attacker, so the engine must not gate this on the holder surviving.
  const attackerAbility = context.abilityRegistry?.getForPokemon(context.attacker);
  const attackerIgnoresIndirectDamage = attackerAbility?.blocksIndirectDamage === true;
  const isSilenced = silencesAfterEffects(context.attacker, context.move);
  if (
    damage > 0 &&
    targetAbility?.onAfterDamageReceived &&
    !(isSilenced && targetAbility.isSilencedBySheerForce === true)
  ) {
    const attackerTypes = context.attackerTypes;
    const selfTypes = defenderTypes;
    const abilityEvents = targetAbility.onAfterDamageReceived({
      self: target,
      attacker: context.attacker,
      move: context.move,
      damageDealt: damage,
      abilityRegistry: context.abilityRegistry,
      itemRegistry: context.itemRegistry,
      typesOf: context.typesOf,
      hpLost,
      wasAtMaxHp,
      isCrit,
      state: context.state,
      selfTypes,
      attackerTypes,
      random: context.random,
      contactNullified,
      attackerIgnoresIndirectDamage,
      statusRules: context.statusRules,
    });
    events.push(...abilityEvents);
    // Joli Sourire, then Nœud Destin sending it back: each infatuated holder may use its Herbe Mentale.
    for (const event of abilityEvents) {
      const infatuated =
        event.type === BattleEventType.StatusApplied && event.status === StatusType.Infatuated
          ? context.state.pokemon.get(event.targetId)
          : undefined;
      if (infatuated !== undefined) {
        events.push(
          ...tryMentalHerbCure(
            context.state,
            infatuated,
            StatusType.Infatuated,
            context.itemRegistry,
          ),
        );
      }
    }
  }

  if (!isInSeries) {
    events.push(...answerLastHit(context, target, hpLost));
  }

  // Nothing sticks to an Aventure trainer but the hit itself (plan 255).
  if (
    hasLanded &&
    target.currentHp > 0 &&
    target.isTrainer !== true &&
    attackerAbility?.onAfterDamageDealt
  ) {
    const abilityEvents = attackerAbility.onAfterDamageDealt({
      self: context.attacker,
      target,
      move: context.move,
      damageDealt: damage,
      state: context.state,
      selfTypes: context.attackerTypes,
      targetTypes: defenderTypes,
      random: context.random,
      abilityRegistry: context.abilityRegistry,
      itemRegistry: context.itemRegistry,
    });
    events.push(...abilityEvents);
  }

  // A berry the attacker just ate (Picore) neither heals nor strikes back.
  const reactingItem = item;

  // Tension (unnerve): a living enemy with Tension keeps the target from eating its berry.
  const berrySuppressed =
    reactingItem?.isBerry === true && areBerriesSuppressed(context.state, target);
  const survivedHit = target.currentHp > 0;
  if (
    hasLanded &&
    (survivedHit || reactingItem?.retaliatesWhenKnockedOut === true) &&
    reactingItem?.onAfterDamageReceived &&
    !(isSilenced && reactingItem.isSilencedBySheerForce === true) &&
    !berrySuppressed &&
    !(isSetLoss && reactingItem.softensHit !== undefined)
  ) {
    const result = reactingItem.onAfterDamageReceived({
      target,
      attacker: context.attacker,
      move: context.move,
      damageDealt: damage,
      wasAtMaxHp,
      isSuperEffective,
      isContact: isContact && !contactNullified,
      attackerIgnoresIndirectDamage,
      isOnMistyTerrain: isOnFieldTerrain(context.state, target, defenderTypes, FieldTerrain.Misty),
    });
    events.push(...withCheekPouch(context, result.events));
    if (result.consumeItem && reactingItem.leavesNothing === true) {
      removeHeldItem(target);
    } else if (result.consumeItem) {
      consumeHeldItem(target, { isBerry: reactingItem.isBerry });
    }
    if (survivedHit && target.currentHp <= 0) {
      events.push({
        type: BattleEventType.PokemonKo,
        pokemonId: target.id,
        countdownStart: 0,
      });
    }
  }

  // Eject items (Bouton Fuite / Carton Rouge): on a damaging hit, teleport a mon back to a safe tile
  // of its spawn zone, then consume. No bench in this tactical game → spawn-zone teleport is the
  // analogue of the canonical switch-out. Skipped (and not consumed) when no safe tile is free.
  if (
    hasLanded &&
    !isSilenced &&
    target.currentHp > 0 &&
    (reactingItem?.ejectsHolderOnHit || reactingItem?.ejectsAttackerOnHit)
  ) {
    const grid = new Grid(
      context.state.grid[0]?.length ?? 0,
      context.state.grid.length,
      context.state.grid,
    );
    const ejectsAttacker = reactingItem.ejectsAttackerOnHit === true;
    const teleportee = ejectsAttacker ? context.attacker : target;
    const teleporteeTypes = ejectsAttacker ? context.attackerTypes : defenderTypes;
    const threat = ejectsAttacker ? target.position : context.attacker.position;
    // Ventouse resists the Carton Rouge eject; the card is used up all the same.
    const resisted =
      ejectsAttacker && teleportee.currentHp > 0
        ? resistsForcedDisplacement(context.abilityRegistry, context.attacker, target)
        : null;
    const hasRoom = ejectionTile(context.state, grid, teleportee, teleporteeTypes, threat) !== null;
    if (teleportee.currentHp > 0 && hasRoom) {
      const outcome =
        resisted ?? ejectToSpawn(context.state, grid, teleportee, teleporteeTypes, threat);
      if (outcome !== null) {
        const itemId = reactingItem.id;
        events.push({
          type: BattleEventType.HeldItemActivated,
          pokemonId: target.id,
          itemId,
          targetIds: [teleportee.id],
        });
        events.push(outcome);
        events.push({
          type: BattleEventType.HeldItemConsumed,
          pokemonId: target.id,
          itemId,
        });
        consumeHeldItem(target);
      }
    }
  }

  return events;
}

/** For the moves that write HP themselves (Croc Fatal, Effort, Tout ou Rien): the answers to their hit. */
export function answerSetLoss(
  context: EffectContext,
  target: PokemonInstance,
  hit: Pick<HitTaken, "damage" | "hpLost" | "wasAtMaxHp" | "isInSeries">,
): BattleEvent[] {
  return answerHit(context, target, {
    ...hit,
    isCrit: false,
    isSuperEffective: false,
    hasLanded: true,
    item: effectiveHeldItem(context.state, target, context.itemRegistry),
    isSetLoss: true,
  });
}
