import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import { Category } from "../../enums/category";
import type { EffectKind } from "../../enums/effect-kind";
import { FieldTerrain } from "../../enums/field-terrain";
import { HeldItemId } from "../../enums/held-item-id";
import type { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { Grid } from "../../grid/Grid";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { RandomFn } from "../../utils/prng";
import { abilityScaledStages } from "../ability-scaled-stages";
import { resolveDefensiveAbility } from "../ability-suppression";
import { answerLastHit } from "../answer-last-hit";
import { applyStatStage } from "../apply-stat-stage";
import { removeAurasOfCaster } from "../aura-system";
import { beatUpPowers } from "../beat-up-powers";
import { applyChargeReaction } from "../charge-reaction";
import { cheekPouchHeals } from "../cheek-pouch";
import { effectConditionHolds } from "../condition-eval";
import { isContactNullified } from "../contact-nullified";
import { applyPostRoll, calculateDamageWithCrit } from "../damage-calculator";
import { type DamageContext, resolveDamageContext } from "../damage-context";
import {
  checkDefense,
  checkWideGuardCover,
  type DefenseResult,
  shareThroughGuard,
  shieldAgainst,
} from "../defense-check";
import { disposableCopy } from "../disposable-copy";
import { drainFromHit } from "../drain-from-hit";
import { resolveDynamicPower } from "../dynamic-power-system";
import { eatBerryFromHit } from "../eat-berry-from-hit";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { isHeldItemSuppressed } from "../field-global-system";
import { isOnFieldTerrain } from "../field-terrain-system";
import { breakShell, intactShell } from "../first-hit-shell";
import { resistsForcedDisplacement } from "../forced-displacement";
import { ejectionTile, ejectToSpawn } from "../forced-teleport";
import { consumeHeldItem, removeHeldItem } from "../held-item-transfer";
import { isSureToBeHit } from "../is-sure-to-be-hit";
import { drawMagnitude, USUAL_MAGNITUDE_POWER } from "../magnitude-powers";
import { tryMentalHerbCure } from "../mental-herb";
import { moveEffectiveness } from "../move-effectiveness";
import { loadedDiceDraw, type MultiHitLuck, multiHitLuck } from "../multi-hit-luck";
import { MULTI_HIT_PROBABILITIES } from "../multi-hit-probabilities";
import { silencesAfterEffects } from "../pays-life-orb";
import { shieldContactCost, shieldOf } from "../shields";
import { storeDamage } from "../stored-damage";
import { strikeSubstitute } from "../strike-substitute";
import { shouldSubstituteBlock } from "../substitute-system";

function rollMultiHitCount(min: number, max: number, random: RandomFn): number {
  const roll = random();
  let cumulative = 0;
  for (let i = 0; i < MULTI_HIT_PROBABILITIES.length; i++) {
    cumulative += MULTI_HIT_PROBABILITIES[i] ?? 0;
    if (roll < cumulative) {
      return min + i;
    }
  }
  return max;
}

function getHitCount(
  effect: Extract<Effect, { kind: typeof EffectKind.Damage }>,
  random: RandomFn,
  luck: MultiHitLuck,
): number {
  if (effect.escalatingHitPower !== undefined) {
    return effect.escalatingHitPower.length;
  }
  if (effect.hits === undefined) {
    return 1;
  }
  if (typeof effect.hits === "number") {
    const draw = loadedDiceDraw(effect.hits, luck);
    return draw === undefined
      ? effect.hits
      : draw.min + Math.floor(random() * (draw.max - draw.min + 1));
  }
  // Multi-Coups (skill-link): variable-hit moves always land the maximum number of hits.
  if (luck.landsEveryHit) {
    return effect.hits.max;
  }
  return rollMultiHitCount(effect.hits.min, effect.hits.max, random);
}

/** Bajoues heals the moment the berry is eaten, in the middle of the attack. */
function withCheekPouch(context: EffectContext, events: BattleEvent[]): BattleEvent[] {
  const fighters = [context.attacker, ...context.targets];
  return [...events, ...cheekPouchHeals(fighters, events, context.itemRegistry)];
}

/** What a move did, all its hits and targets together. */
interface MoveDamage {
  total: number;
  hasLanded: boolean;
  hasStruckClone: boolean;
}

/** What a target is struck with, as the board stood when the move began. */
interface Strike {
  readonly striker: PokemonInstance;
  readonly damageContext: DamageContext;
  readonly wideGuard: DefenseResult | null;
  /** What Transperceuse leaves of the damage behind a protection. */
  readonly guardShare: number;
  /** One hit of several: what waits for the last one does not answer yet. */
  readonly isInSeries?: boolean;
}

/**
 * Read for every target before the first hit: they are struck at the same time. Whatever the hit on
 * one of them changes (a Garde Amie holder or a Protection caster falls, Corps Ardent burns the
 * attacker, Carton Rouge sends it away) must not weigh on the next, whichever tile comes first.
 */
function prepareStrikes(context: EffectContext): Map<string, Strike> {
  const { state, attacker, move } = context;
  const grid = new Grid(state.grid[0]?.length ?? 0, state.grid.length, state.grid);
  const striker = { ...disposableCopy(attacker), position: { ...attacker.position } };
  return new Map(
    context.targets.map((target) => [
      target.id,
      {
        striker,
        damageContext: resolveDamageContext(
          state,
          attacker,
          target,
          move,
          context.attackerTypes,
          context.targetTypesMap.get(target.id) ?? [],
          context.abilityRegistry,
        ),
        wideGuard: checkWideGuardCover(
          attacker,
          target,
          move,
          context.targetPosition,
          state.pokemon.values(),
          grid,
        ),
        guardShare: shareThroughGuard(
          attacker,
          target,
          move,
          context.targetPosition,
          state.pokemon.values(),
          grid,
        ),
      },
    ]),
  );
}

function dealSingleHit(
  context: EffectContext,
  target: PokemonInstance,
  { striker, damageContext, wideGuard, guardShare, isInSeries = false }: Strike,
  defenderTypes: PokemonType[],
  moveDamageAccumulator: MoveDamage,
  hitPowerOverride?: number,
  powerFactor = 1,
  damageShare = 1,
): BattleEvent[] {
  const events: BattleEvent[] = [];
  const facingMod = context.facingModifierMap.get(target.id) ?? 1.0;
  const activeWeather = damageContext.activeWeather;
  let resolvedMove = resolveDynamicPower(damageContext.resolvedMove, striker, target, context);
  if (hitPowerOverride !== undefined) {
    resolvedMove = { ...resolvedMove, power: hitPowerOverride };
  }
  resolvedMove = { ...resolvedMove, power: resolvedMove.power * powerFactor };

  const { damage: baseDamage, isCrit: hasDrawnCrit } = calculateDamageWithCrit(
    striker,
    target,
    resolvedMove,
    context.typeChart,
    context.attackerTypes,
    defenderTypes,
    undefined,
    context.random,
    context.heightModifierMap.get(target.id) ?? 1,
    context.terrainModifier,
    facingMod,
    context.abilityRegistry,
    context.itemRegistry,
    damageContext.weatherBpMultiplier,
    damageContext.defenseWeatherMultiplier,
    damageContext.screenMultiplier,
    damageContext.brickBreakMultiplier,
    damageContext.fieldTerrainBpMultiplier,
    damageContext.fieldTerrainDamageMultiplier,
    activeWeather,
    damageContext.targetAlreadyActed,
    damageContext.fieldGlobal,
  );

  // Set damage (Frappe Atlas, Ténèbres) skips the formula, critical hit included.
  const isCrit = hasDrawnCrit && context.move.fixedDamage === undefined;

  // The Coup d'Main flag is consumed at the end of the buffed mon's turn (engine), not here.
  let damage = applyPostRoll(baseDamage, [
    ...damageContext.postRollMultipliers,
    damageShare,
    guardShare,
  ]);

  const typeEffectiveness = moveEffectiveness(
    context.state,
    context.typeChart,
    context.move,
    context.abilityRegistry?.getForPokemon(context.attacker)?.id,
    target,
    defenderTypes,
  );

  // OHKO family (K.O. en un coup): damage is fixed to the target's max HP, ignoring Helping Hand /
  // Garde Amie / the damage formula. Type/Ice/Fermeté immunities are pre-filtered engine-side, so this
  // path is only reached for a non-immune target; the `=== 0 ? 0` is a defensive failsafe. Everything
  // downstream (Protection/Ténacité via checkDefense, Baie Ceinture, Clone) applies as usual.
  if (context.move.isOhko) {
    damage = typeEffectiveness === 0 ? 0 : target.maxHp;
  }
  damage = context.move.fixedDamage ?? damage;

  const defenseResult =
    wideGuard ?? checkDefense(striker, target, context.move, damage, context.targetPosition);
  events.push(...defenseResult.events);

  if (defenseResult.consumeDefense) {
    target.activeDefense = null;
  }

  if (defenseResult.blocked) {
    return events;
  }

  const subBlocks = shouldSubstituteBlock(context.attacker, target, context.move);
  // Before Fermeté and Ceinture Force: a hit the shell takes leaves them nothing to save.
  const shell =
    subBlocks || damage <= 0
      ? null
      : intactShell(context.abilityRegistry, target, context.attacker, resolvedMove);
  // A hit the shell takes is neither super effective nor resisted.
  const effectiveness = shell === null ? typeEffectiveness : 1;

  let actualDamage = shell?.damage ?? damage;
  if (shell === null && defenseResult.endureAtOne) {
    actualDamage = target.currentHp - 1;
  }

  const wasAtMaxHp = target.currentHp === target.maxHp;

  // Brise Moule ignores the target's breakable abilities (Fermeté survival + breakable reactive
  // visuals like Isograisse). Non-breakable reactives (Statik, Corps Ardent) still resolve.
  const targetAbility = resolveDefensiveAbility(
    context.abilityRegistry,
    target,
    context.attacker,
    context.move,
  );
  let sturdyTriggered = false;
  if (
    targetAbility?.id === "sturdy" &&
    wasAtMaxHp &&
    !defenseResult.endureAtOne &&
    actualDamage >= target.currentHp
  ) {
    actualDamage = target.currentHp - 1;
    sturdyTriggered = true;
  }

  // Zone Magique (magic-room): a holder inside the zone has its item inert — no FocusSash survival,
  // no type-reaction / berry / eject triggers, no Life Orb recoil, no contact-effect protection.
  const targetItem = damageContext.fieldGlobal.defenderItemSuppressed
    ? undefined
    : context.itemRegistry?.getForPokemon(target);
  const isSuperEffective = effectiveness > 1;
  const isContact = context.move.flags?.contact === true;
  // Pare-Effet (protective-pads) / Gant de Boxe (punching-glove): the holder's contact moves ignore
  // the target's contact-triggered reactions (Casque Brut recoil, Statik, Peau Dure, Boom Final…).
  // Pare-Effet covers every contact move; Gant de Boxe only its Poing moves. The move still counts as
  // contact for the attacker's own effects (Poing de Fer, Toxitouche) — only the target's reactions are muted.
  const contactNullified = isContact && isContactNullified(context);

  let focusSashTriggered = false;
  if (
    targetItem?.id === HeldItemId.FocusSash &&
    wasAtMaxHp &&
    !defenseResult.endureAtOne &&
    !sturdyTriggered &&
    actualDamage >= target.currentHp
  ) {
    actualDamage = target.currentHp - 1;
    focusSashTriggered = true;
  }

  if (isCrit) {
    events.push({ type: BattleEventType.CriticalHit, targetId: target.id });
  }

  if (subBlocks) {
    const { absorbed, events: cloneEvents } = strikeSubstitute(
      context,
      target,
      actualDamage,
      effectiveness,
    );
    events.push(...cloneEvents);
    events.push(...drainFromHit(context, target, absorbed));
    moveDamageAccumulator.hasStruckClone = true;
    return events;
  }

  if (shell !== null) {
    events.push(...breakShell(target, shell));
  }
  // Un dresseur de l'Aventure perd un coup par attaque, quelle que soit sa puissance (plan 255).
  actualDamage = trainerDamage(target, actualDamage);

  // Faux-Chage (false-swipe): the damage can never KO — cap it so the target keeps ≥1 HP. Placed
  // after Endure/Sturdy/Focus-Sash survivals (they may already have lowered the damage) and after
  // the Substitute early-return above (the clone still breaks normally).
  if (context.move.cannotKo === true && target.currentHp > 0 && actualDamage >= target.currentHp) {
    actualDamage = target.currentHp - 1;
  }

  // Bandeau (focus-band): unlike Focus Sash / Solidité (max HP only, guaranteed), it grants a
  // probabilistic survival at 1 HP from ANY HP. Not consumed → can trigger again later.
  let focusBandTriggered = false;
  const focusBandChance = targetItem?.survivesLethalHitChance;
  if (
    shell === null &&
    focusBandChance !== undefined &&
    !defenseResult.endureAtOne &&
    !sturdyTriggered &&
    !focusSashTriggered &&
    target.currentHp > 0 &&
    actualDamage >= target.currentHp &&
    context.random() < focusBandChance
  ) {
    actualDamage = target.currentHp - 1;
    focusBandTriggered = true;
  }

  // Drain and recoil count the HP really lost, not the overkill.
  const hpLost = Math.min(target.currentHp, actualDamage);
  target.currentHp -= hpLost;
  // What a broken shell costs is not damage dealt: neither drain nor recoil comes from it, nor Patience.
  const damageDealt = shell === null ? hpLost : 0;
  context.shared.lastDamageDealt += damageDealt;
  storeDamage(target, context.attacker.id, damageDealt);
  // A hit the shell takes has landed all the same: it sets off everything a hit does.
  const hasLanded = actualDamage > 0 || shell !== null;

  if (actualDamage > 0) {
    context.shared.woundedPokemonIds ??= new Set<string>();
    context.shared.woundedPokemonIds.add(target.id);
    // Action-clock stamps (B3): record that the target took damage this action so
    // Assurance / Avalanche / Revenge / Rage Fist can read it on later turns.
    const clock = context.state.actionCounter ?? 0;
    target.lastDamagedAtAction = clock;
    if (context.attacker.id !== target.id && context.attacker.playerId !== target.playerId) {
      target.lastDamagedByEnemyAtAction = clock;
    }
    // Killing-blow attribution (plan 147): stamp who/what dealt this hit so `handleKo` can resolve
    // Lien du Destin (KO the killer) and Rancune (lock the killing move). Self-recoil never counts.
    if (context.attacker.id !== target.id) {
      target.lastHitBy = { attackerId: context.attacker.id, moveId: context.move.id };
    }
  }

  if (hasLanded) {
    markStruck(context.shared, target);
    target.timesHit = (target.timesHit ?? 0) + 1;
    // Reactive-charge family (plan 150): a charging Mitra-Poing / Bec-Canon / Carapiège that is
    // struck during its wait window reacts here (interrupt focus / burn contact attacker / arm the
    // trap). Self-recoil never triggers it. Runs after the hit lands, before any KO resolution.
    if (context.attacker.id !== target.id && target.chargingMove?.reaction !== undefined) {
      for (const event of applyChargeReaction({
        victim: target,
        attacker: context.attacker,
        attackerMove: context.move,
        attackerTypes: context.attackerTypes,
        victimTypes: defenderTypes,
        touches: isContact && !contactNullified,
        state: context.state,
        random: context.random,
        abilityRegistry: context.abilityRegistry,
      })) {
        events.push(event);
      }
    }
  }

  events.push({
    type: BattleEventType.DamageDealt,
    targetId: target.id,
    amount: actualDamage,
    effectiveness,
    ...(context.move.isOhko === true ? { ohko: true } : {}),
  });

  // OHKO family: a connecting one-hit-KO that reduced the target to 0 HP emits a dedicated event so the
  // log reads "C'est un K.O. direct !" before the KO animation. A survival (Baie Ceinture / Ténacité)
  // leaves currentHp > 0 → no OneHitKo (the normal survival messages apply instead).
  if (context.move.isOhko && target.currentHp <= 0) {
    events.push({ type: BattleEventType.OneHitKo, targetId: target.id });
  }

  if (damageContext.brickBreakCasterId) {
    const brokenAuras = removeAurasOfCaster(context.state, damageContext.brickBreakCasterId);
    for (const brokenAura of brokenAuras) {
      events.push({
        type: BattleEventType.AuraBroken,
        casterId: damageContext.brickBreakCasterId,
        kind: brokenAura.kind,
        breakerId: context.attacker.id,
        breakerMoveId: context.move.id,
      });
    }
  }

  if (sturdyTriggered) {
    events.push({
      type: BattleEventType.AbilityActivated,
      pokemonId: target.id,
      abilityId: "sturdy",
      targetIds: [target.id],
    });
  }

  if (focusSashTriggered) {
    events.push({
      type: BattleEventType.HeldItemActivated,
      pokemonId: target.id,
      itemId: HeldItemId.FocusSash,
      targetIds: [target.id],
    });
    events.push({
      type: BattleEventType.HeldItemConsumed,
      pokemonId: target.id,
      itemId: HeldItemId.FocusSash,
    });
    consumeHeldItem(target);
  }

  if (focusBandTriggered) {
    events.push({
      type: BattleEventType.HeldItemActivated,
      pokemonId: target.id,
      itemId: HeldItemId.FocusBand,
      targetIds: [target.id],
    });
  }

  if (target.currentHp <= 0) {
    events.push({
      type: BattleEventType.PokemonKo,
      pokemonId: target.id,
      countdownStart: 0,
    });
  }

  events.push(...drainFromHit(context, target, damageDealt));
  const heldBeforeHit = target.heldItemId;
  // A resist berry that softened this hit is already eaten by its holder: nothing left to steal.
  const berryAlreadyEaten =
    context.move.fixedDamage === undefined &&
    targetItem?.softensHit?.(context.move.type, isSuperEffective) === true &&
    damageContext.fieldGlobal.defenderBerriesSuppressed !== true;
  if (!berryAlreadyEaten) {
    events.push(...withCheekPouch(context, eatBerryFromHit(context, target)));
  }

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

  if (defenseResult.reflectDamage > 0 && target.currentHp > 0 && context.attacker.currentHp > 0) {
    // Riposte and the like count what the blow dealt: nothing on a shell, so their minimum of 1 HP.
    const reflectDamage = shell === null ? defenseResult.reflectDamage : 1;
    const reflectedDamage = Math.min(reflectDamage, context.attacker.currentHp);
    context.attacker.currentHp = Math.max(0, context.attacker.currentHp - reflectedDamage);

    events.push({
      type: BattleEventType.DamageDealt,
      targetId: context.attacker.id,
      amount: reflectedDamage,
      effectiveness: 1,
    });

    if (context.attacker.currentHp <= 0) {
      events.push({
        type: BattleEventType.PokemonKo,
        pokemonId: context.attacker.id,
        countdownStart: 0,
      });
    }
  }

  // Called even when the hit KO'd the target: most reactive abilities self-guard on `self.currentHp
  // > 0` (a buff on a fainted holder is meaningless), but Boom Final (aftermath) needs the KO case
  // to backfire on the attacker, so the engine must not gate this on the holder surviving.
  const attackerAbility = context.abilityRegistry?.getForPokemon(context.attacker);
  const attackerIgnoresIndirectDamage = attackerAbility?.blocksIndirectDamage === true;
  const isSilenced = silencesAfterEffects(context.attacker, context.move);
  if (
    actualDamage > 0 &&
    targetAbility?.onAfterDamageReceived &&
    !(isSilenced && targetAbility.isSilencedBySheerForce === true)
  ) {
    const attackerTypes = context.attackerTypes;
    const selfTypes = defenderTypes;
    const abilityEvents = targetAbility.onAfterDamageReceived({
      self: target,
      attacker: context.attacker,
      move: context.move,
      damageDealt: actualDamage,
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
      damageDealt: actualDamage,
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
  const reactingItem = target.heldItemId === heldBeforeHit ? targetItem : undefined;

  // Tension (unnerve): a living enemy with Tension keeps the target from eating its berry.
  const berrySuppressed =
    reactingItem?.isBerry === true && damageContext.fieldGlobal.defenderBerriesSuppressed === true;
  const survivedHit = target.currentHp > 0;
  if (
    hasLanded &&
    (survivedHit || reactingItem?.retaliatesWhenKnockedOut === true) &&
    reactingItem?.onAfterDamageReceived &&
    !(isSilenced && reactingItem.isSilencedBySheerForce === true) &&
    !berrySuppressed
  ) {
    const result = reactingItem.onAfterDamageReceived({
      target,
      attacker: context.attacker,
      move: context.move,
      damageDealt: actualDamage,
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

  // Accumulate this hit's damage; the attacker's post-move item hook fires once in handleDamage.
  if (hasLanded) {
    moveDamageAccumulator.hasLanded = true;
    // What a broken shell costs is not damage dealt.
    moveDamageAccumulator.total += shell === null ? actualDamage : 0;
  }

  return events;
}

export function handleDamage(context: EffectContext): BattleEvent[] {
  const events: BattleEvent[] = [];

  if (context.move.category === Category.Status) {
    return events;
  }

  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.Damage }>;
  const teamPowers =
    effect.teamBeatUp === true ? beatUpPowers(context.state, context.attacker) : undefined;
  const luck = multiHitLuck(
    context.state,
    context.attacker,
    context.abilityRegistry,
    context.itemRegistry,
  );
  const hitCount = teamPowers?.length ?? getHitCount(effect, context.random, luck);
  const moveDamageAccumulator: MoveDamage = { total: 0, hasLanded: false, hasStruckClone: false };
  const strikes = prepareStrikes(context);
  // Laser Hasard: one draw for the whole move.
  const isAllOut =
    effect.doublePowerChance !== undefined && context.random() * 100 < effect.doublePowerChance;
  // Ampleur too, and nobody hears of it when there is nobody to shake.
  const magnitude =
    effect.drawnPower === "magnitude" && context.targets.length > 0
      ? drawMagnitude(context.random)
      : undefined;
  const drawnFactor = magnitude === undefined ? 1 : magnitude.power / USUAL_MAGNITUDE_POWER;
  const powerFactor = isAllOut ? 2 : drawnFactor;
  if (magnitude !== undefined) {
    events.push({
      type: BattleEventType.MagnitudeDrawn,
      attackerId: context.attacker.id,
      level: magnitude.level,
    });
  }
  if (isAllOut && context.targets.length > 0) {
    events.push({
      type: BattleEventType.AllOutAttack,
      attackerId: context.attacker.id,
      moveId: context.move.id,
    });
  }

  const isBehindShield = (target: PokemonInstance): boolean =>
    shieldAgainst(context.attacker, target, context.move, context.targetPosition, context.state) !==
    null;
  const strikable =
    context.move.splitsHits === true
      ? context.targets.filter((target) => !isBehindShield(target))
      : [];
  const isSplit = strikable.length > 0;

  for (const target of context.targets) {
    // Conditional damage branch (pollen-puff): only damage when the predicate holds (e.g. the
    // target is an enemy). On an ally, the move's HealTarget branch applies instead.
    if (
      effect.appliesIf !== undefined &&
      !effectConditionHolds(effect.appliesIf, context.attacker, target, context.state)
    ) {
      continue;
    }

    const strike = strikes.get(target.id);
    if (!strike) {
      continue;
    }
    // Draco-Flèches: one hit each, or all of them on the only one it can touch.
    if (isSplit && isBehindShield(target)) {
      continue;
    }
    const hitsHere = isSplit && strikable.length > 1 ? 1 : hitCount;
    const defenderTypes = context.targetTypesMap.get(target.id) ?? [];
    const rollsEachHit =
      context.move.perHitAccuracy === true &&
      !luck.landsEveryHit &&
      context.hasLockedOn !== true &&
      !isSureToBeHit(context.abilityRegistry, context.attacker, target);
    let actualHits = 0;
    let hpLost = 0;

    for (let hit = 0; hit < hitsHere; hit++) {
      if (target.currentHp <= 0) {
        break;
      }
      // Un dresseur de l'Aventure perd un coup par attaque, même à coups multiples (plan 255).
      if (hit > 0 && target.isTrainer === true) {
        break;
      }
      // Attacker fainted mid-move from per-hit contact recoil (Casque Brut / Peau Dure) — a KO'd
      // Pokemon deals no further hits (canon: the multi-hit move ends when the user faints). The
      // other targets of a spread move are struck at the same time: each still takes its first hit.
      if (hit > 0 && context.attacker.currentHp <= 0) {
        break;
      }

      if (hit > 0 && rollsEachHit && context.random() * 100 >= context.move.accuracy) {
        break;
      }

      const hitPower = teamPowers?.[hit] ?? effect.escalatingHitPower?.[hit];
      // A burn or a stat drop suffered on the first hit does weigh on the next ones.
      const striker =
        hit === 0 ? strike.striker : { ...context.attacker, position: strike.striker.position };
      const totalBefore = moveDamageAccumulator.total;
      const hitEvents = dealSingleHit(
        context,
        target,
        { ...strike, striker, isInSeries: hitsHere > 1 },
        defenderTypes,
        moveDamageAccumulator,
        hitPower,
        powerFactor,
        hit === 0 ? 1 : effect.laterHitShare,
      );
      events.push(...hitEvents);
      hpLost += moveDamageAccumulator.total - totalBefore;
      actualHits++;

      // Abri and the like stop the whole move: told once, and the contact paid once, for all its hits.
      const shield = hitEvents.find(
        (event) =>
          event.type === BattleEventType.DefenseTriggered &&
          shieldOf(event.defenseKind) !== undefined,
      );
      if (shield?.type === BattleEventType.DefenseTriggered) {
        events.push(...shieldContactCost(context, target));
        break;
      }

      if (target.currentHp <= 0) {
        break;
      }
    }

    if (hitsHere > 1 && actualHits > 0) {
      events.push({
        type: BattleEventType.MultiHitComplete,
        attackerId: context.attacker.id,
        targetId: target.id,
        totalHits: actualHits,
      });
      events.push(...answerLastHit(context, target, hpLost));
    }
  }

  // Post-move attacker item (Orbe Vie recoil, Grelot Coque soin, Joyau Normal consommé) fires once
  // for the whole move on the accumulated damage across every hit and target — never per hit (canon).
  const attackerItem = isHeldItemSuppressed(context.state, context.attacker)
    ? undefined
    : context.itemRegistry?.getForPokemon(context.attacker);
  const hasStruck = moveDamageAccumulator.hasLanded || moveDamageAccumulator.hasStruckClone;
  if (hasStruck && attackerItem?.onAfterMoveDamageDealt) {
    events.push(
      ...attackerItem.onAfterMoveDamageDealt({
        attacker: context.attacker,
        move: context.move,
        damageDealt: moveDamageAccumulator.total,
      }),
    );
  }

  return events;
}
