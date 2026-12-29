import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { EffectKind } from "../enums/effect-kind";
import { EffectTarget } from "../enums/effect-target";
import { PokemonType } from "../enums/pokemon-type";
import { StatusImmuneReason } from "../enums/status-immune-reason";
import { StatusType } from "../enums/status-type";
import { type BattleEvent, ProtectionReason } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { Effect } from "../types/effect";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { StatusRules } from "../types/status-rules";
import type { RandomFn } from "../utils/prng";
import { repeatedProduct } from "../utils/repeated-product";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";
import { cheekPouchHeals } from "./cheek-pouch";
import { isCircumstantiallyImmune } from "./circumstantial-immunity";
import { cureMajorStatus } from "./cure-major-status";
import { currentSpeed } from "./current-speed";
import { blockedBy, type DefenseResult, isUnderCraftyShield, shieldAgainst } from "./defense-check";
import type { EffectContext, SharedEffectState, TypeChart } from "./effect-handler-registry";
import { EffectHandlerRegistry } from "./effect-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";
import { shrugsOffAddedFlinch } from "./flinch-guard";
import { handleCopyAbility } from "./handlers/ability-manip/handle-copy-ability";
import { handleImposeAbility } from "./handlers/ability-manip/handle-impose-ability";
import { handleSetAbility } from "./handlers/ability-manip/handle-set-ability";
import { handleShareTargetAbility } from "./handlers/ability-manip/handle-share-target-ability";
import { handleSuppressAbility } from "./handlers/ability-manip/handle-suppress-ability";
import { handleSwapAbility } from "./handlers/ability-manip/handle-swap-ability";
import { handleAcupressure } from "./handlers/buff-status/handle-acupressure";
import { handleAttract } from "./handlers/buff-status/handle-attract";
import { handleBellyDrum } from "./handlers/buff-status/handle-belly-drum";
import { handleCurse } from "./handlers/buff-status/handle-curse";
import { handleMagnetRise } from "./handlers/buff-status/handle-magnet-rise";
import { handleReduceWeight } from "./handlers/buff-status/handle-reduce-weight";
import { handleYawn } from "./handlers/buff-status/handle-yawn";
import { handleActAfterUser } from "./handlers/grid-targeting/handle-act-after-user";
import { handleActLast } from "./handlers/grid-targeting/handle-act-last";
import { handleDrawAttention } from "./handlers/grid-targeting/handle-draw-attention";
import { handleSwapAllyPositions } from "./handlers/grid-targeting/handle-swap-ally-positions";
import { handleArmGuaranteedCrit } from "./handlers/handle-arm-guaranteed-crit";
import { handleBlowAwayAuras } from "./handlers/handle-blow-away-auras";
import { handleBreakFree } from "./handlers/handle-break-free";
import { handleBreakProtection } from "./handlers/handle-break-protection";
import { handleBurnTargetItem } from "./handlers/handle-burn-target-item";
import { handleClearFieldTerrain } from "./handlers/handle-clear-field-terrain";
import { handleCureTargetStatus } from "./handlers/handle-cure-target-status";
import { handleCureTeamStatus } from "./handlers/handle-cure-team-status";
import { handleDamage } from "./handlers/handle-damage";
import { handleDefensive } from "./handlers/handle-defensive";
import { handleDisable } from "./handlers/handle-disable";
import { handleEatOwnBerry } from "./handlers/handle-eat-own-berry";
import { handleEncore } from "./handlers/handle-encore";
import { handleEndeavor } from "./handlers/handle-endeavor";
import { handleEverybodyEatsBerry } from "./handlers/handle-everybody-eats-berry";
import { handleFinalGambit } from "./handlers/handle-final-gambit";
import { handleFlingItem } from "./handlers/handle-fling-item";
import { handleGiveSubstitute } from "./handlers/handle-give-substitute";
import { handleHealByTargetStat } from "./handlers/handle-heal-by-target-stat";
import { handleHealSelf } from "./handlers/handle-heal-self";
import { handleHealTarget } from "./handlers/handle-heal-target";
import { handleHelpingHand } from "./handlers/handle-helping-hand";
import { handleKnockback } from "./handlers/handle-knockback";
import { handleMarkDefenseCurl } from "./handlers/handle-mark-defense-curl";
import { handleMarkLastStand } from "./handlers/handle-mark-last-stand";
import { handleMarkMinimize } from "./handlers/handle-mark-minimize";
import { handleMutualTrap } from "./handlers/handle-mutual-trap";
import { handlePainSplit } from "./handlers/handle-pain-split";
import { handlePerishSong } from "./handlers/handle-perish-song";
import { handlePhaze } from "./handlers/handle-phaze";
import { handlePostAura } from "./handlers/handle-post-aura";
import { handlePostDestinyBond } from "./handlers/handle-post-destiny-bond";
import { handlePostDistortion } from "./handlers/handle-post-distortion";
import { handlePostEntryHazard } from "./handlers/handle-post-entry-hazard";
import { handlePostFieldGlobal } from "./handlers/handle-post-field-global";
import { handlePostFieldTerrain } from "./handlers/handle-post-field-terrain";
import { handlePostFutureSight } from "./handlers/handle-post-future-sight";
import { handlePostGrudge } from "./handlers/handle-post-grudge";
import { handlePostHealOverTime } from "./handlers/handle-post-heal-over-time";
import { handlePostImprison } from "./handlers/handle-post-imprison";
import { handlePostSubstitute } from "./handlers/handle-post-substitute";
import { handlePostWish } from "./handlers/handle-post-wish";
import { handlePresent } from "./handlers/handle-present";
import { handleRaiseCritStage } from "./handlers/handle-raise-crit-stage";
import { handleRecoil } from "./handlers/handle-recoil";
import { handleRecycleItem } from "./handlers/handle-recycle-item";
import { handleRemoveEntryHazards } from "./handlers/handle-remove-entry-hazards";
import { handleRemoveItem } from "./handlers/handle-remove-item";
import { handleRemoveSubstitutes } from "./handlers/handle-remove-substitutes";
import { handleReviveOrHeal } from "./handlers/handle-revive-or-heal";
import { handleSetTailwind } from "./handlers/handle-set-tailwind";
import { handleSetWeather } from "./handlers/handle-set-weather";
import { handleSmackDown } from "./handlers/handle-smack-down";
import { handleSpiteCtTax } from "./handlers/handle-spite-ct-tax";
import { handleSplashDamage } from "./handlers/handle-splash-damage";
import { handleStatChange } from "./handlers/handle-stat-change";
import { handleStatus } from "./handlers/handle-status";
import { handleStealItem } from "./handlers/handle-steal-item";
import { handleStealStatBoosts } from "./handlers/handle-steal-stat-boosts";
import { handleSuperFang } from "./handlers/handle-super-fang";
import { handleSwapAuras } from "./handlers/handle-swap-auras";
import { handleSwapItems } from "./handlers/handle-swap-items";
import { handleTransferStatStages } from "./handlers/handle-transfer-stat-stages";
import { handleTransferStatus } from "./handlers/handle-transfer-status";
import { handleWakeTarget } from "./handlers/handle-wake-target";
import { handleCopyMoveToSlot } from "./handlers/move-copy/handle-copy-move-to-slot";
import { handleCopyStatStages } from "./handlers/stat-manip/handle-copy-stat-stages";
import { handleGuardSplit } from "./handlers/stat-manip/handle-guard-split";
import { handleInvertStatStages } from "./handlers/stat-manip/handle-invert-stat-stages";
import { handlePowerSplit } from "./handlers/stat-manip/handle-power-split";
import { handleResetStatStages } from "./handlers/stat-manip/handle-reset-stat-stages";
import { handleSwapOwnAttackDefense } from "./handlers/stat-manip/handle-swap-own-attack-defense";
import { handleSwapRawSpeed } from "./handlers/stat-manip/handle-swap-raw-speed";
import { handleSwapStatStages } from "./handlers/stat-manip/handle-swap-stat-stages";
import { handleVenomDrench } from "./handlers/stat-manip/handle-venom-drench";
import { handleConsumeStockpile } from "./handlers/stockpile/handle-consume-stockpile";
import { handleStockpile } from "./handlers/stockpile/handle-stockpile";
import { handleSwallowHeal } from "./handlers/stockpile/handle-swallow-heal";
import { handleTransform } from "./handlers/transform/handle-transform";
import { handleAddType } from "./handlers/type-change/handle-add-type";
import { handleConvertResistType } from "./handlers/type-change/handle-convert-resist-type";
import { handleConvertSelfType } from "./handlers/type-change/handle-convert-self-type";
import { handleConvertToTerrainType } from "./handlers/type-change/handle-convert-to-terrain-type";
import { handleCopyTargetType } from "./handlers/type-change/handle-copy-target-type";
import { handleRemoveType } from "./handlers/type-change/handle-remove-type";
import { handleSoakType } from "./handlers/type-change/handle-soak-type";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { consumeHeldItem } from "./held-item-transfer";
import { moveEffectiveness } from "./move-effectiveness";
import { moveFailed } from "./move-failed";
import { isPaidRecoil } from "./paid-recoil";
import { puppeteerConfusions } from "./poison-puppeteer";
import { isOffensiveMove, isStoppedByTypeImmunity } from "./pressure";
import { restoreLoweredStats } from "./restore-lowered-stats";
import { isSecondaryEffect } from "./secondary-effect";
import { shieldContactCost } from "./shields";
import { canRest, isRest } from "./sleep-eligibility";
import { hasSubstitute } from "./substitute-system";
import { thawWounded } from "./thaw";
import { enumerateZoneTiles } from "./zone-tiles";

interface ProcessContext {
  attacker: PokemonInstance;
  targets: PokemonInstance[];
  move: MoveDefinition;
  state: BattleState;
  typeChart: TypeChart;
  attackerTypes: PokemonType[];
  targetTypesMap: Map<string, PokemonType[]>;
  /** Effective types of any Pokémon on the field, for reactions that reach beyond the targets. */
  typesOf?: (pokemon: PokemonInstance) => PokemonType[];
  moveTypeOf: (moveId: string) => PokemonType | undefined;
  targetPosition: Position;
  random: RandomFn;
  /** Verrouillage, spent on this move: none of its hits can miss. */
  hasLockedOn?: boolean;
  /** By target: in an area, each one stands at its own height. */
  heightModifierMap: Map<string, number>;
  terrainModifier: number;
  facingModifierMap: Map<string, number>;
  statusRules?: StatusRules;
  abilityRegistry?: AbilityHandlerRegistry;
  itemRegistry?: HeldItemHandlerRegistry;
}

/** Les effets qui atteignent un dresseur : tous infligent des dégâts. */
const TRAINER_REACHABLE_EFFECTS: ReadonlySet<EffectKind> = new Set([
  EffectKind.Damage,
  EffectKind.HalveTargetHp,
  EffectKind.Endeavor,
  EffectKind.FinalGambit,
]);

export function createDefaultEffectRegistry(): EffectHandlerRegistry {
  const registry = new EffectHandlerRegistry();
  registry.register(EffectKind.Damage, handleDamage);
  registry.register(EffectKind.Status, handleStatus);
  registry.register(EffectKind.StatChange, handleStatChange);
  registry.register(EffectKind.Defensive, handleDefensive);
  registry.register(EffectKind.Knockback, handleKnockback);
  registry.register(EffectKind.HealSelf, handleHealSelf);
  registry.register(EffectKind.Recoil, handleRecoil);
  registry.register(EffectKind.SetWeather, handleSetWeather);
  registry.register(EffectKind.TransferStatStages, handleTransferStatStages);
  registry.register(EffectKind.StealStatBoosts, handleStealStatBoosts);
  registry.register(EffectKind.PostAura, handlePostAura);
  registry.register(EffectKind.PostSubstitute, handlePostSubstitute);
  registry.register(EffectKind.Disable, handleDisable);
  registry.register(EffectKind.Encore, handleEncore);
  registry.register(EffectKind.HealTarget, handleHealTarget);
  registry.register(EffectKind.CureTeamStatus, handleCureTeamStatus);
  registry.register(EffectKind.WakeTarget, handleWakeTarget);
  registry.register(EffectKind.CureTargetStatus, handleCureTargetStatus);
  registry.register(EffectKind.HealByTargetStat, handleHealByTargetStat);
  registry.register(EffectKind.PostHealOverTime, handlePostHealOverTime);
  registry.register(EffectKind.PostWish, handlePostWish);
  registry.register(EffectKind.PostFieldTerrain, handlePostFieldTerrain);
  registry.register(EffectKind.PostDistortion, handlePostDistortion);
  registry.register(EffectKind.PostFieldGlobal, handlePostFieldGlobal);
  registry.register(EffectKind.SetTailwind, handleSetTailwind);
  registry.register(EffectKind.PostEntryHazard, handlePostEntryHazard);
  registry.register(EffectKind.RemoveEntryHazards, handleRemoveEntryHazards);
  registry.register(EffectKind.PostImprison, handlePostImprison);
  registry.register(EffectKind.SpiteCtTax, handleSpiteCtTax);
  registry.register(EffectKind.PostFutureSight, handlePostFutureSight);
  registry.register(EffectKind.PostPerishSong, handlePerishSong);
  registry.register(EffectKind.PainSplit, handlePainSplit);
  registry.register(EffectKind.PhazeToSpawn, handlePhaze);
  registry.register(EffectKind.Endeavor, handleEndeavor);
  registry.register(EffectKind.FinalGambit, handleFinalGambit);
  registry.register(EffectKind.ReviveOrHeal, handleReviveOrHeal);
  registry.register(EffectKind.PostDestinyBond, handlePostDestinyBond);
  registry.register(EffectKind.PostGrudge, handlePostGrudge);
  registry.register(EffectKind.RaiseCritStage, handleRaiseCritStage);
  registry.register(EffectKind.ArmGuaranteedCrit, handleArmGuaranteedCrit);
  registry.register(EffectKind.HalveTargetHp, handleSuperFang);
  registry.register(EffectKind.SmackDown, handleSmackDown);
  registry.register(EffectKind.ClearFieldTerrain, handleClearFieldTerrain);
  registry.register(EffectKind.BlowAwayAuras, handleBlowAwayAuras);
  registry.register(EffectKind.SetAbility, handleSetAbility);
  registry.register(EffectKind.SuppressAbility, handleSuppressAbility);
  registry.register(EffectKind.CopyAbility, handleCopyAbility);
  registry.register(EffectKind.SwapAbility, handleSwapAbility);
  registry.register(EffectKind.Curse, handleCurse);
  registry.register(EffectKind.BellyDrum, handleBellyDrum);
  registry.register(EffectKind.Yawn, handleYawn);
  registry.register(EffectKind.RaiseRandomStat, handleAcupressure);
  registry.register(EffectKind.Attract, handleAttract);
  registry.register(EffectKind.MagnetRise, handleMagnetRise);
  registry.register(EffectKind.DrawAttention, handleDrawAttention);
  registry.register(EffectKind.ActAfterUser, handleActAfterUser);
  registry.register(EffectKind.SwapAllyPositions, handleSwapAllyPositions);
  registry.register(EffectKind.Transform, handleTransform);
  registry.register(EffectKind.HelpingHand, handleHelpingHand);
  registry.register(EffectKind.RemoveItem, handleRemoveItem);
  registry.register(EffectKind.StealItem, handleStealItem);
  registry.register(EffectKind.SwapItems, handleSwapItems);
  registry.register(EffectKind.FlingItem, handleFlingItem);
  registry.register(EffectKind.BurnTargetItem, handleBurnTargetItem);
  registry.register(EffectKind.RecycleItem, handleRecycleItem);
  registry.register(EffectKind.ConvertSelfType, handleConvertSelfType);
  registry.register(EffectKind.ConvertResistType, handleConvertResistType);
  registry.register(EffectKind.CopyTargetType, handleCopyTargetType);
  registry.register(EffectKind.SoakType, handleSoakType);
  registry.register(EffectKind.AddType, handleAddType);
  registry.register(EffectKind.RemoveType, handleRemoveType);
  registry.register(EffectKind.CopyMoveToSlot, handleCopyMoveToSlot);
  registry.register(EffectKind.ResetStatStages, handleResetStatStages);
  registry.register(EffectKind.CopyStatStages, handleCopyStatStages);
  registry.register(EffectKind.InvertStatStages, handleInvertStatStages);
  registry.register(EffectKind.SwapStatStages, handleSwapStatStages);
  registry.register(EffectKind.SwapRawSpeed, handleSwapRawSpeed);
  registry.register(EffectKind.Stockpile, handleStockpile);
  registry.register(EffectKind.SwallowHeal, handleSwallowHeal);
  registry.register(EffectKind.ConsumeStockpile, handleConsumeStockpile);
  registry.register(EffectKind.VenomDrench, handleVenomDrench);
  registry.register(EffectKind.GuardSplit, handleGuardSplit);
  registry.register(EffectKind.PowerSplit, handlePowerSplit);
  registry.register(EffectKind.MarkDefenseCurl, handleMarkDefenseCurl);
  registry.register(EffectKind.MarkMinimize, handleMarkMinimize);
  registry.register(EffectKind.MutualTrap, handleMutualTrap);
  registry.register(EffectKind.MarkLastStand, handleMarkLastStand);
  registry.register(EffectKind.ReduceWeight, handleReduceWeight);
  registry.register(EffectKind.SwapOwnAttackDefense, handleSwapOwnAttackDefense);
  registry.register(EffectKind.EatOwnBerry, handleEatOwnBerry);
  registry.register(EffectKind.EverybodyEatsBerry, handleEverybodyEatsBerry);
  registry.register(EffectKind.SwapAuras, handleSwapAuras);
  registry.register(EffectKind.BreakFree, handleBreakFree);
  registry.register(EffectKind.RemoveSubstitutes, handleRemoveSubstitutes);
  registry.register(EffectKind.ShareTargetAbility, handleShareTargetAbility);
  registry.register(EffectKind.SplashDamage, handleSplashDamage);
  registry.register(EffectKind.BreakProtection, handleBreakProtection);
  registry.register(EffectKind.TransferStatus, handleTransferStatus);
  registry.register(EffectKind.ImposeAbility, handleImposeAbility);
  registry.register(EffectKind.ConvertToTerrainType, handleConvertToTerrainType);
  registry.register(EffectKind.Present, handlePresent);
  registry.register(EffectKind.ActLast, handleActLast);
  registry.register(EffectKind.GiveSubstitute, handleGiveSubstitute);
  return registry;
}

/** The first status a move inflicts, if any — used to label a Poudre move's Grass-type immunity. */
function firstInflictedStatus(move: MoveDefinition): StatusType | undefined {
  for (const effect of move.effects) {
    if (effect.kind === EffectKind.Status) {
      return "statuses" in effect ? effect.statuses[0] : effect.status;
    }
  }
  return undefined;
}

/**
 * What an attack does to its user even when it reaches nobody: its price (Métalaser, Relâche,
 * Dégommage), and the sweep of Tour Rapide and Toupie Éclat.
 */
function happensRegardless(effect: Effect): boolean {
  return (
    effect.kind === EffectKind.RemoveEntryHazards ||
    effect.kind === EffectKind.BreakFree ||
    effect.kind === EffectKind.ConsumeStockpile ||
    effect.kind === EffectKind.FlingItem ||
    isPaidRecoil(effect)
  );
}

/** Each effect a Clone stops says so (Nappage has two): the player hears of it once per target. */
function tellsCloneAgain(event: BattleEvent, told: readonly BattleEvent[]): boolean {
  return (
    isStoppedByClone(event) &&
    told.some((other) => isStoppedByClone(other) && other.pokemonId === event.pokemonId)
  );
}

function isStoppedByClone(
  event: BattleEvent,
): event is Extract<BattleEvent, { reason?: ProtectionReason; pokemonId: string }> {
  return (
    (event.type === BattleEventType.StatChangeBlocked ||
      event.type === BattleEventType.StatusBlocked) &&
    event.reason === ProtectionReason.Substitute
  );
}

/**
 * The blow that breaks a Clone stops there: what the attack adds finds the Clone, as if it still stood.
 * Bain de Smog aside, whose reset goes through once the Clone is broken (decision #599).
 */
function withClonesStanding(
  broken: readonly PokemonInstance[],
  process: () => BattleEvent[],
): BattleEvent[] {
  for (const target of broken) {
    target.substituteHp = 1;
  }
  const events = process();
  for (const target of broken) {
    target.substituteHp = undefined;
  }
  return events;
}

export function processEffects(
  context: ProcessContext,
  registry?: EffectHandlerRegistry,
): BattleEvent[] {
  const effectRegistry = registry ?? createDefaultEffectRegistry();
  const events: BattleEvent[] = [];

  const { attacker } = context;
  if (isRest(context.move)) {
    if (!canRest(context.state, attacker, context.attackerTypes, context.abilityRegistry)) {
      return moveFailed(attacker.id, context.move);
    }
    // The sleep to come takes the place of the status it had.
    events.push(...cureMajorStatus(attacker));
  }

  const heldItemAtStart = attacker.heldItemId !== undefined;
  const moveHasDamage = isOffensiveMove(context.move);

  // Move-property immunity (Anti-Bruit vs sound, Envelocape vs powder) — applies whatever the move
  // does (damage OR status), so it gates targets before the type-immunity pass below.
  const moveImmuneIds = new Set<string>();
  for (const target of context.targets) {
    // Nobody is immune to its own move (Vie Goutte with Lavabo, Requiem with Anti-Bruit).
    if (target.id === context.attacker.id) {
      continue;
    }
    // Grass-type immunity to Poudre moves (canon Gen 6+). Envelocape / Lunettes Filtre are covered by
    // the onMoveImmunity hooks below; a Grass-type target shrugs off powder with no ability/item.
    if (context.move.flags?.powder === true) {
      const targetTypes = context.targetTypesMap.get(target.id) ?? [];
      if (targetTypes.includes(PokemonType.Grass)) {
        moveImmuneIds.add(target.id);
        const powderStatus = firstInflictedStatus(context.move);
        if (powderStatus !== undefined) {
          events.push({
            type: BattleEventType.StatusImmune,
            targetId: target.id,
            status: powderStatus,
            reason: StatusImmuneReason.Type,
          });
        }
        continue;
      }
    }
    const immunityResult = resolveDefensiveAbility(
      context.abilityRegistry,
      target,
      context.attacker,
      context.move,
    )?.onMoveImmunity?.({
      self: target,
      move: context.move,
    });
    if (immunityResult?.blocked) {
      moveImmuneIds.add(target.id);
      events.push(...immunityResult.events);
      continue;
    }
    // Lunettes Filtre (safety-goggles): immune to Poudre moves, same gate as Envelocape.
    const itemImmunity = effectiveHeldItem(
      context.state,
      target,
      context.itemRegistry,
    )?.onMoveImmunity?.({
      self: target,
      move: context.move,
    });
    if (itemImmunity?.blocked) {
      moveImmuneIds.add(target.id);
      events.push(...itemImmunity.events);
    }
  }

  // Move-type immunity (Normal vs Ghost, ability absorbs, …) only excludes targets of a blow, Croc
  // Fatal and Effort included. Status / heal moves (heal-pulse, wish, aromatherapy) ignore type effectiveness, so a
  // Ghost ally can still receive a Normal-type Wish.
  const casterAbilityId = context.abilityRegistry?.getForPokemon(context.attacker)?.id;

  let nonImmuneTargets: PokemonInstance[];
  if (isStoppedByTypeImmunity(context.move)) {
    nonImmuneTargets = [];
    for (const target of context.targets) {
      if (moveImmuneIds.has(target.id)) {
        continue;
      }
      const defenderTypes = context.targetTypesMap.get(target.id) ?? [];

      const defensiveAbility = resolveDefensiveAbility(
        context.abilityRegistry,
        target,
        context.attacker,
        context.move,
      );
      const immunityResult = defensiveAbility?.onTypeImmunity?.({
        self: target,
        moveType: context.move.type,
        hitsAirborne: context.move.hitsAirborne,
      });
      if (immunityResult?.events) {
        events.push(...immunityResult.events);
      }
      // Ballon (air-balloon): grants Sol immunity while held, same gate as Lévitation.
      const itemImmunity = effectiveHeldItem(
        context.state,
        target,
        context.itemRegistry,
      )?.onTypeImmunity?.({
        self: target,
        moveType: context.move.type,
        hitsAirborne: context.move.hitsAirborne,
      });
      if (itemImmunity?.events) {
        events.push(...itemImmunity.events);
      }
      let isToldByAbility = immunityResult?.blocked === true && immunityResult.events.length > 0;
      const abilityImmune = (immunityResult?.blocked ?? false) || (itemImmunity?.blocked ?? false);

      let effectiveness = abilityImmune
        ? 0
        : moveEffectiveness(
            context.state,
            context.typeChart,
            context.move,
            casterAbilityId,
            target,
            defenderTypes,
          );
      if (
        isCircumstantiallyImmune(
          context.state,
          context.move,
          context.attackerTypes,
          target,
          defenderTypes,
        )
      ) {
        effectiveness = 0;
      }
      // Garde Mystik (wonder-guard): only a super-effective hit gets through.
      if (effectiveness > 0 && effectiveness <= 1 && defensiveAbility?.blocksNonSuperEffective) {
        effectiveness = 0;
        isToldByAbility = true;
        events.push({
          type: BattleEventType.AbilityActivated,
          pokemonId: target.id,
          abilityId: defensiveAbility.id,
          targetIds: [target.id],
        });
      }

      if (effectiveness === 0) {
        events.push({
          type: BattleEventType.DamageDealt,
          targetId: target.id,
          amount: 0,
          effectiveness: 0,
          ...(isToldByAbility ? { isToldByAbility } : {}),
        });
      } else {
        nonImmuneTargets.push(target);
      }
    }
  } else {
    nonImmuneTargets = context.targets.filter((target) => !moveImmuneIds.has(target.id));
  }

  // Abri stops the whole move: judged before a push or a turn of the head changes the angle.
  const coveredIds = new Set(
    nonImmuneTargets
      .filter((target) =>
        isUnderCraftyShield(
          context.attacker,
          target,
          context.move,
          context.targetPosition,
          context.state,
        ),
      )
      .map((target) => target.id),
  );
  const shields = new Map<string, DefenseResult>();
  for (const target of nonImmuneTargets) {
    const shield = coveredIds.has(target.id)
      ? blockedBy(DefensiveKind.CraftyShield, target)
      : shieldAgainst(
          context.attacker,
          target,
          context.move,
          context.targetPosition,
          context.state,
        );
    if (shield !== null) {
      shields.set(target.id, shield);
    }
  }
  const shared: SharedEffectState = {
    lastDamageDealt: 0,
    tilesAtImpact: new Map(context.targets.map(({ id, position }) => [id, { ...position }])),
  };
  // A blow tells it was stopped by itself.
  if (!context.move.effects.some((effect) => effect.kind === EffectKind.Damage)) {
    for (const target of nonImmuneTargets) {
      const shield = shields.get(target.id);
      if (shield !== undefined) {
        events.push(...shield.events);
        if (shield.consumeDefense) {
          target.activeDefense = null;
        }
        if (!coveredIds.has(target.id)) {
          events.push(...shieldContactCost({ ...context, shared }, target));
        }
      }
    }
  }
  const unshieldedTargets = nonImmuneTargets.filter((target) => !shields.has(target.id));
  // Stopped by all it aimed at, a move does nothing to its user either (Verrouillage). Nor does an
  // attack that wounds nobody: missed, no effect, an empty zone (Surchauffe, Nitrocharge).
  const doesNothing = unshieldedTargets.length === 0 && (shields.size > 0 || moveHasDamage);

  // Attacker-side abilities that bend secondary effects (mirror scrappy/shield-dust id-checks).
  const hasSheerForce = casterAbilityId === "sheer-force";
  const hasSereneGrace = casterAbilityId === "serene-grace";

  // Sans Limite (sheer-force): suppress every secondary effect, announced once up front. The
  // matching ×1.3 power boost is applied in the damage calculator via onDamageModify.
  if (hasSheerForce && context.move.effects.some((e) => isSecondaryEffect(e, moveHasDamage))) {
    events.push({
      type: BattleEventType.AbilityActivated,
      pokemonId: context.attacker.id,
      abilityId: "sheer-force",
      targetIds: [context.attacker.id],
    });
  }

  const cloned = moveHasDamage ? unshieldedTargets.filter(hasSubstitute) : [];
  const chanceGroupResults = new Map<number, boolean>();
  for (const effect of context.move.effects) {
    if (effect.kind === EffectKind.StatChange && effect.chanceGroup !== undefined) {
      if (hasSheerForce && isSecondaryEffect(effect, moveHasDamage)) {
        continue;
      }
      if (!chanceGroupResults.has(effect.chanceGroup)) {
        let chance = effect.chance ?? 100;
        // Sérénité (serene-grace): double the secondary effect's chance (capped at 100%).
        if (hasSereneGrace && isSecondaryEffect(effect, moveHasDamage)) {
          chance = Math.min(100, chance * 2);
        }
        chanceGroupResults.set(effect.chanceGroup, context.random() * 100 < chance);
      }
    }
  }

  for (const effect of context.move.effects) {
    if (hasSheerForce && isSecondaryEffect(effect, moveHasDamage)) {
      continue;
    }
    if (doesNothing && effect.kind !== EffectKind.Damage && !happensRegardless(effect)) {
      continue;
    }

    let processedEffect =
      hasSereneGrace && isSecondaryEffect(effect, moveHasDamage)
        ? withDoubledSecondaryChance(effect)
        : effect;

    if (
      processedEffect.kind === EffectKind.StatChange &&
      processedEffect.chanceGroup !== undefined
    ) {
      if (!chanceGroupResults.get(processedEffect.chanceGroup)) {
        continue;
      }
      processedEffect = {
        kind: processedEffect.kind,
        stat: processedEffect.stat,
        stages: processedEffect.stages,
        target: processedEffect.target,
      };
    }

    // Un dresseur de l'Aventure ne reçoit que les dégâts, bornés à un coup par `trainerDamage` : ni
    // statut, ni changement de stat, ni aucun autre effet d'une capacité (plan 255).
    const struckTargets =
      processedEffect.kind === EffectKind.Damage ? nonImmuneTargets : unshieldedTargets;
    const reachableTargets = TRAINER_REACHABLE_EFFECTS.has(processedEffect.kind)
      ? struckTargets
      : struckTargets.filter((target) => target.isTrainer !== true);
    const effectTargets = filterShieldDustTargets(
      context.state,
      processedEffect,
      moveHasDamage,
      reachableTargets,
      context.abilityRegistry,
      context.itemRegistry,
      context.attacker,
      events,
    );

    const effectContext: EffectContext = {
      ...context,
      targets: effectTargets,
      effect: processedEffect,
      abilityRegistry: context.abilityRegistry,
      itemRegistry: context.itemRegistry,
      shared,
      pokemonInRadius: (center, radius) => pokemonInRadius(context.state, center, radius),
    };
    const process = () => effectRegistry.process(effectContext);
    const processed =
      processedEffect.kind === EffectKind.Damage ||
      processedEffect.kind === EffectKind.ResetStatStages
        ? process()
        : withClonesStanding(
            cloned.filter(
              (target) => !hasSubstitute(target) && !shared.struckPokemonIds?.has(target.id),
            ),
            process,
          );
    const effectEvents = processed.filter((event) => !tellsCloneAgain(event, events));
    events.push(...effectEvents, ...puppeteerConfusions(effectContext, effectEvents));
    // Bajoues heals as soon as the berry is eaten; a blow settles its own, hit by hit.
    if (processedEffect.kind !== EffectKind.Damage) {
      const fighters = [attacker, ...context.targets];
      events.push(...cheekPouchHeals(fighters, effectEvents, context.itemRegistry));
    }
  }

  events.push(...thawWounded(context.move, nonImmuneTargets, shared.woundedPokemonIds));

  if (shared.loweredPokemonIds && context.itemRegistry) {
    for (const pokemonId of shared.loweredPokemonIds) {
      const pokemon = context.state.pokemon.get(pokemonId);
      if (!pokemon || pokemon.currentHp <= 0) {
        continue;
      }
      events.push(...restoreLoweredStats(context.state, pokemon, context.itemRegistry));
    }
  }

  // Flinch-on-hit items (Roche Royale / Croc Rasoir): a damaging move gains a flat flinch chance
  // against surviving targets — but only when the move does not already inflict flinch itself
  // (faithful to King's Rock / Razor Fang, which never stack with a move's own flinch).
  if (moveHasDamage && context.itemRegistry && nonImmuneTargets.length > 0) {
    const attackerItem = effectiveHeldItem(context.state, context.attacker, context.itemRegistry);
    if (attackerItem?.onFlinchChance) {
      const moveInflictsFlinch = context.move.effects.some(
        (effect) =>
          effect.kind === EffectKind.Status &&
          (("status" in effect && effect.status === StatusType.Flinch) ||
            ("statuses" in effect && effect.statuses.includes(StatusType.Flinch))),
      );
      if (!moveInflictsFlinch) {
        for (const target of unshieldedTargets) {
          const hitsTaken = shared.struckPokemonIds?.get(target.id) ?? 0;
          if (target.currentHp <= 0 || target.isTrainer === true || hitsTaken === 0) {
            continue;
          }
          if (target.volatileStatuses.some((status) => status.type === StatusType.Flinch)) {
            continue;
          }
          const chance = attackerItem.onFlinchChance({
            self: context.attacker,
            target,
            move: context.move,
          });
          if (
            context.random() * 100 >= chanceOverHits(chance, hitsTaken) ||
            shrugsOffAddedFlinch(
              context.state,
              context.attacker,
              target,
              context.move,
              context.abilityRegistry,
              context.itemRegistry,
            )
          ) {
            continue;
          }
          target.volatileStatuses.push({ type: StatusType.Flinch, remainingTurns: 1 });
          events.push({
            type: BattleEventType.StatusApplied,
            targetId: target.id,
            status: StatusType.Flinch,
          });
        }
      }
    }
  }

  // After-move-use items (Spray Gorge): fired once per move use, whatever the move does (damage or
  // status) — so it lives outside the damage-gated flinch block above. The handler self-filters on
  // the move flag (e.g. Son) and is consumed on activation.
  if (context.itemRegistry && context.attacker.currentHp > 0) {
    const attackerItem = effectiveHeldItem(context.state, context.attacker, context.itemRegistry);
    if (attackerItem?.onAfterMoveUse) {
      const result = attackerItem.onAfterMoveUse({
        self: context.attacker,
        move: context.move,
      });
      events.push(...result.events);
      if (result.consumeItem) {
        consumeHeldItem(context.attacker, { isBerry: attackerItem.isBerry });
      }
    }
  }

  const { struckPokemonIds } = shared;
  if (struckPokemonIds !== undefined && attacker.currentHp > 0) {
    const struck = context.targets
      .filter((target) => struckPokemonIds.has(target.id))
      .sort((first, second) => currentSpeed(context, second) - currentSpeed(context, first));
    const reaction = context.abilityRegistry
      ?.getForPokemon(attacker)
      ?.onAfterAttack?.({ self: attacker, move: context.move, struck, heldItemAtStart });
    events.push(...(reaction ?? []));
  }

  return events;
}

/** Each hit has its own `chance` (in %) to do it: what one draw for all of them must be worth. */
function chanceOverHits(chance: number, hits: number): number {
  return hits === 1 ? chance : 100 * (1 - repeatedProduct(1 - chance / 100, hits));
}

/** Living mons standing inside the Manhattan diamond of `radius` centred on `center` (team-agnostic). */
function pokemonInRadius(state: BattleState, center: Position, radius: number): PokemonInstance[] {
  const tileKeys = new Set(
    enumerateZoneTiles(state, center, radius).map((tile) => `${tile.x},${tile.y}`),
  );
  const result: PokemonInstance[] = [];
  for (const pokemon of state.pokemon.values()) {
    if (pokemon.currentHp <= 0) {
      continue;
    }
    if (tileKeys.has(`${pokemon.position.x},${pokemon.position.y}`)) {
      result.push(pokemon);
    }
  }
  return result;
}

/** Sérénité (serene-grace): return a copy of a secondary effect with its chance doubled (cap 100%). */
function withDoubledSecondaryChance(effect: Effect): Effect {
  if (effect.kind === EffectKind.Status) {
    return { ...effect, chance: Math.min(100, effect.chance * 2) };
  }
  if (effect.kind === EffectKind.StatChange) {
    return { ...effect, chance: Math.min(100, (effect.chance ?? 100) * 2) };
  }
  return effect;
}

function filterShieldDustTargets(
  state: BattleState,
  effect: Effect,
  moveHasDamage: boolean,
  targets: PokemonInstance[],
  abilityRegistry: AbilityHandlerRegistry | undefined,
  itemRegistry: HeldItemHandlerRegistry | undefined,
  attacker: PokemonInstance,
  events: BattleEvent[],
): PokemonInstance[] {
  const strikesTargets =
    effect.kind !== EffectKind.PostEntryHazard &&
    (!("target" in effect) || effect.target !== EffectTarget.Self);
  // Aria de l'Écume cures them all the same when it strikes several (Showdown).
  const reachesAll = effect.kind === EffectKind.CureTargetStatus && targets.length > 1;
  if (!strikesTargets || reachesAll || !isSecondaryEffect(effect, moveHasDamage)) {
    return targets;
  }
  const filtered: PokemonInstance[] = [];
  for (const target of targets) {
    // Brise Moule ignores Écran Poudre (shield-dust is breakable) → secondaries still land.
    const ability = abilityRegistry
      ? resolveDefensiveAbility(abilityRegistry, target, attacker)
      : undefined;
    if (ability?.id === "shield-dust") {
      events.push({
        type: BattleEventType.AbilityActivated,
        pokemonId: target.id,
        abilityId: "shield-dust",
        targetIds: [target.id],
      });
      continue;
    }
    // Cape Obscure (covert-cloak): the item mirror of Écran Poudre — the holder is shielded from
    // the added effects of incoming moves (suppressed inside a Zone Magique).
    const item = effectiveHeldItem(state, target, itemRegistry);
    if (item?.suppressesIncomingSecondary === true) {
      events.push({
        type: BattleEventType.HeldItemActivated,
        pokemonId: target.id,
        itemId: item.id,
        targetIds: [target.id],
      });
      continue;
    }
    filtered.push(target);
  }
  return filtered;
}
