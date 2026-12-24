import type { BattleEvent, HeldItemHandler, PokemonInstance } from "@pokemon-tactic/core";
import {
  applyStageWrite,
  BattleEventType,
  berryPotency,
  Category,
  canSufferStatus,
  consumeHeldItem,
  effectiveAbilityId,
  FieldTerrain,
  getNatureEffect,
  HeldItemId,
  HeldItemTypeSource,
  isHealBlocked,
  isOnFieldTerrain,
  metronomeDamageMultiplier,
  PokemonType,
  ProtectionReason,
  paysLifeOrb,
  pendingMetronomeSteps,
  restoreHp,
  StatChangeOrigin,
  StatName,
  StatusType,
  silencesAfterEffects,
  stealHeldItem,
  withStatOrigin,
} from "@pokemon-tactic/core";
import { collectPreEvolutionIds, getSpeciesId } from "../loaders/reference-index";
import { DRIVE_TYPES, MASK_FORMS, MEMORY_TYPES, PLATE_TYPES } from "../playable/held-item-forms";
import { withNaturalGift } from "./natural-gift";

const LIFE_ORB_RECOIL_FRACTION = 10;
const LEFTOVERS_HEAL_FRACTION = 16;
const SITRUS_BERRY_HEAL_FRACTION = 4;
const ORAN_BERRY_HEAL = 10;
const HEAL_BERRY_THRESHOLD = 0.5;
const QUICK_CLAW_CHANCE = 3 / 16;
const LEPPA_BERRY_MIN_COST = 700;
const LEPPA_BERRY_REFUND = 250;
const CHOICE_BAND_MOD = 1.5;
const CHOICE_SCARF_MOD = 1.5;
const EXPERT_BELT_MOD = 1.2;
const ROCKY_HELMET_FRACTION = 6;
const WEAKNESS_POLICY_STAGES = 2;
const LIGHT_BALL_MOD = 2.0;
const PIKACHU_SPECIES_ID = "pikachu";

const CHOICE_SPECS_MOD = 1.5;
const EVIOLITE_DEFENSE_MOD = 1 / 1.5;
const BLACK_SLUDGE_HEAL_FRACTION = 16;
const BLACK_SLUDGE_DAMAGE_FRACTION = 8;
const LEEK_CRIT_STAGES = 2;
const THICK_CLUB_MOD = 2.0;
/** Joyaux (gems): ×1.3 on the first damaging move of their type (Gen 6+ rule). */
const GEM_MOD = 1.3;
const MUSCLE_BAND_MOD = 1.1;
const WISE_GLASSES_MOD = 1.1;
const SHELL_BELL_HEAL_FRACTION = 8;
const EVASION_MOD = 0.9;
const FLINCH_CHANCE = 10;
const ASSAULT_VEST_SPDEF_MOD = 1 / 1.5;
const BIG_ROOT_DRAIN_MOD = 1.3;
const PUNCHING_GLOVE_MOD = 1.1;
const FLAVOR_BERRY_HEAL_FRACTION = 3;
/** Fixed length of a flavor berry's confusion: item hooks get no random, canon rolls 2 to 5 turns. */
const FLAVOR_BERRY_CONFUSION_TURNS = 3;
const ENIGMA_BERRY_HEAL_FRACTION = 4;
const DEEP_SEA_MOD = 2;
const CLAMPERL_SPECIES_ID = "clamperl";
const SOUL_DEW_MOD = 1.2;
const SOUL_DEW_HOLDERS: ReadonlySet<string> = new Set(["latias", "latios"]);
const ORB_MOD = 1.2;
const MASK_MOD = 1.2;
const HALVED_CT_MOD = 0.5;
/** Encens Plein, Ralentiqueue: "moves last" becomes a slower Charge Time gain (mirror of Frein ×1,25). */
const LAGGING_CT_MOD = 0.8;
const RETALIATION_BERRY_FRACTION = 8;
const STICKY_BARB_FRACTION = 8;

const MAJOR_STATUSES: readonly StatusType[] = [
  StatusType.Burned,
  StatusType.Frozen,
  StatusType.Paralyzed,
  StatusType.Poisoned,
  StatusType.BadlyPoisoned,
  StatusType.Asleep,
];
const LEEK_HOLDERS: ReadonlySet<string> = new Set(["farfetch-d", "sirfetch-d"]);
const THICK_CLUB_HOLDERS: ReadonlySet<string> = new Set(["cubone", "marowak"]);
const CHANSEY_SPECIES_ID = "chansey";
const DITTO_SPECIES_ID = "ditto";
const RAZOR_CLAW_CRIT_STAGES = 1;
const LUCKY_PUNCH_CRIT_STAGES = 2;
const FOCUS_BAND_SURVIVE_CHANCE = 0.1;
const METAL_POWDER_DEFENSE_MOD = 1 / 1.5;

/**
 * Évoluroc's holders, the official rule (plan 226): everything that evolves. Compared to the form, not
 * its species: Canarticho de Galar evolves, Canarticho does not.
 */
const EVIOLITE_HOLDERS: ReadonlySet<string> = collectPreEvolutionIds(() => true);

const TYPE_BOOST_MOD = 1.2;
const TYPE_RESIST_MOD = 0.5;
const PINCH_BERRY_THRESHOLD = 0.25;
const GLUTTONY_BERRY_THRESHOLD = 0.5;
const PINCH_BERRY_STAGES = 1;

function typeBoostItem(id: HeldItemId, boostType: PokemonType): HeldItemHandler {
  return {
    id,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.move.type !== boostType) {
        return 1.0;
      }
      return TYPE_BOOST_MOD;
    },
  };
}

function legendaryOrb(id: HeldItemId, speciesId: string, secondType: PokemonType): HeldItemHandler {
  return {
    id,
    onDamageModify: (context) =>
      context.isAttacker &&
      getSpeciesId(context.self.definitionId) === speciesId &&
      (context.move.type === PokemonType.Dragon || context.move.type === secondType)
        ? ORB_MOD
        : 1.0,
  };
}

function ogerponMask(id: HeldItemId, formId: string): HeldItemHandler {
  return {
    id,
    onDamageModify: (context) =>
      context.isAttacker && context.self.definitionId === formId ? MASK_MOD : 1.0,
  };
}

function retaliationBerry(id: HeldItemId, category: Category): HeldItemHandler {
  return {
    id,
    isBerry: true,
    retaliatesWhenKnockedOut: true,
    onAfterDamageReceived: ({ target, attacker, move, attackerIgnoresIndirectDamage }) => {
      if (move.category !== category || attackerIgnoresIndirectDamage || attacker.currentHp <= 0) {
        return { events: [], consumeItem: false };
      }
      const damage = Math.min(
        attacker.currentHp,
        Math.max(
          1,
          Math.floor((attacker.maxHp * berryPotency(target)) / RETALIATION_BERRY_FRACTION),
        ),
      );
      attacker.currentHp -= damage;
      const events: BattleEvent[] = [
        emitItemActivated(target, id),
        {
          type: BattleEventType.DamageDealt,
          targetId: attacker.id,
          amount: damage,
          effectiveness: 1,
        },
      ];
      events.push({ type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id });
      if (attacker.currentHp <= 0) {
        events.push({ type: BattleEventType.PokemonKo, pokemonId: attacker.id, countdownStart: 0 });
      }
      return { events, consumeItem: true };
    },
  };
}

function gemItem(id: HeldItemId, gemType: PokemonType): HeldItemHandler {
  return {
    id,
    isGem: true,
    onDamageModify: (context) =>
      context.isAttacker && context.move.type === gemType ? GEM_MOD : 1.0,
    onAfterMoveDamageDealt: ({ attacker, move }) => {
      if (move.type !== gemType) {
        return [];
      }
      consumeHeldItem(attacker);
      return [
        emitItemActivated(attacker, id),
        { type: BattleEventType.HeldItemConsumed, pokemonId: attacker.id, itemId: id },
      ];
    },
  };
}

function typeResistBerryTriggers(
  moveType: PokemonType,
  resistType: PokemonType,
  superEffective: boolean,
): boolean {
  if (moveType !== resistType) {
    return false;
  }
  return resistType === PokemonType.Normal || superEffective;
}

function typeResistBerry(id: HeldItemId, resistType: PokemonType): HeldItemHandler {
  return {
    id,
    isBerry: true,
    softensHit: (moveType, isSuperEffective) =>
      typeResistBerryTriggers(moveType, resistType, isSuperEffective),
    onDamageModify: (context) => {
      if (context.isAttacker) {
        return 1.0;
      }
      return typeResistBerryTriggers(context.move.type, resistType, context.effectiveness > 1)
        ? TYPE_RESIST_MOD / berryPotency(context.self)
        : 1.0;
    },
    onAfterDamageReceived: ({ target, move, isSuperEffective }) => {
      if (!typeResistBerryTriggers(move.type, resistType, isSuperEffective)) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(target, id),
          { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id },
        ],
        consumeItem: true,
      };
    },
  };
}

/**
 * Raise a stat of an item's holder. Contestation (contrary) lowers it instead, Simple doubles
 * it. Not a "fresh boost": Feu Envieux must not punish the item its own hit just set off.
 */
function raiseHolderStat(pokemon: PokemonInstance, stat: StatName, stages = 1): BattleEvent[] {
  const abilityId = effectiveAbilityId(pokemon);
  const factor = abilityId === "contrary" ? -1 : abilityId === "simple" ? 2 : 1;
  return applyStageWrite(pokemon, stat, pokemon.statStages[stat] + stages * factor);
}

// Gloutonnerie (gluttony): the holder eats its pinch berry at 50% HP instead of 25%.
function isInBerryPinch(pokemon: PokemonInstance): boolean {
  const threshold =
    effectiveAbilityId(pokemon) === "gluttony" ? GLUTTONY_BERRY_THRESHOLD : PINCH_BERRY_THRESHOLD;
  return pokemon.currentHp > 0 && pokemon.currentHp / pokemon.maxHp <= threshold;
}

const PINCH_BERRY_SPECIAL_STAGES = 2;
const FRISTA_STATS: StatName[] = [
  StatName.Attack,
  StatName.Defense,
  StatName.SpAttack,
  StatName.SpDefense,
  StatName.Speed,
];

function raiseCritStage(pokemon: PokemonInstance, stages = PINCH_BERRY_SPECIAL_STAGES): void {
  pokemon.critStageBoost = (pokemon.critStageBoost ?? 0) + stages;
}

/** Baie Lansat: at ≤25% HP (or 50% with Gloutonnerie) the holder gains +2 crit stages. */
function lansatBerry(): HeldItemHandler {
  const id = HeldItemId.LansatBerry;
  return {
    id,
    isBerry: true,
    onEaten: (eater) => {
      raiseCritStage(eater);
      return [];
    },
    onAfterDamageReceived: ({ target }) => {
      if (!isInBerryPinch(target)) {
        return { events: [], consumeItem: false };
      }
      raiseCritStage(target);
      return {
        events: [
          emitItemActivated(target, id),
          { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id },
        ],
        consumeItem: true,
      };
    },
    onEndTurn: ({ pokemon }) => {
      if (!isInBerryPinch(pokemon)) {
        return [];
      }
      raiseCritStage(pokemon);
      consumeHeldItem(pokemon, { isBerry: true });
      return [
        emitItemActivated(pokemon, id),
        { type: BattleEventType.HeldItemConsumed, pokemonId: pokemon.id, itemId: id },
      ];
    },
  };
}

function pickFristaStat(seed: number): StatName {
  const index = Math.abs(Math.trunc(seed)) % FRISTA_STATS.length;
  return FRISTA_STATS[index] ?? StatName.Attack;
}

/** Baie Frista: at ≤25% HP (or 50% with Gloutonnerie) the holder gains +2 to a deterministic stat. */
function starfBerry(): HeldItemHandler {
  const id = HeldItemId.StarfBerry;
  const boost = (pokemon: PokemonInstance, seed: number) =>
    raiseHolderStat(
      pokemon,
      pickFristaStat(seed),
      PINCH_BERRY_SPECIAL_STAGES * berryPotency(pokemon),
    );
  return {
    id,
    isBerry: true,
    onEaten: (eater) => boost(eater, eater.currentHp),
    onAfterDamageReceived: ({ target }) => {
      if (!isInBerryPinch(target)) {
        return { events: [], consumeItem: false };
      }
      const raised = boost(target, target.currentHp);
      if (raised.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(target, id),
          ...raised,
          { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id },
        ],
        consumeItem: true,
      };
    },
    onEndTurn: ({ pokemon, state }) => {
      if (!isInBerryPinch(pokemon)) {
        return [];
      }
      const raised = boost(pokemon, state.actionCounter ?? 0);
      if (raised.length === 0) {
        return [];
      }
      consumeHeldItem(pokemon, { isBerry: true });
      return [
        emitItemActivated(pokemon, id),
        ...raised,
        { type: BattleEventType.HeldItemConsumed, pokemonId: pokemon.id, itemId: id },
      ];
    },
  };
}

function pinchStatBerry(id: HeldItemId, stat: StatName): HeldItemHandler {
  const isInPinch = isInBerryPinch;
  return {
    id,
    isBerry: true,
    onEaten: (eater) => raiseHolderStat(eater, stat, PINCH_BERRY_STAGES * berryPotency(eater)),
    onAfterDamageReceived: ({ target }) => {
      if (!isInPinch(target)) {
        return { events: [], consumeItem: false };
      }
      const raised = raiseHolderStat(target, stat, PINCH_BERRY_STAGES * berryPotency(target));
      if (raised.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(target, id),
          ...raised,
          { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id },
        ],
        consumeItem: true,
      };
    },
    onEndTurn: ({ pokemon }) => {
      if (!isInPinch(pokemon)) {
        return [];
      }
      const raised = raiseHolderStat(pokemon, stat, PINCH_BERRY_STAGES * berryPotency(pokemon));
      if (raised.length === 0) {
        return [];
      }
      consumeHeldItem(pokemon, { isBerry: true });
      return [
        emitItemActivated(pokemon, id),
        ...raised,
        { type: BattleEventType.HeldItemConsumed, pokemonId: pokemon.id, itemId: id },
      ];
    },
  };
}

function typeReactionItem(
  id: HeldItemId,
  triggerType: PokemonType,
  stat: StatName,
): HeldItemHandler {
  return {
    id,
    onAfterDamageReceived: ({ target, move }) => {
      if (move.type !== triggerType) {
        return { events: [], consumeItem: false };
      }
      const raised = raiseHolderStat(target, stat);
      if (raised.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(target, id),
          ...raised,
          { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id },
        ],
        consumeItem: true,
      };
    },
  };
}

/** Baie Éka / Baie Rangma: +1 Defense (Sp. Def) when a physical (special) move hits the holder. */
function categoryReactionBerry(
  id: HeldItemId,
  category: Category,
  stat: StatName,
): HeldItemHandler {
  return {
    id,
    isBerry: true,
    isSilencedBySheerForce: true,
    // Eaten by Piqûre, Picore or Dégommage: the eater gets the stage.
    onEaten: (eater) => raiseHolderStat(eater, stat, berryPotency(eater)),
    onAfterDamageReceived: ({ target, move }) => {
      if (move.category !== category || target.currentHp <= 0) {
        return { events: [], consumeItem: false };
      }
      const raised = raiseHolderStat(target, stat, berryPotency(target));
      if (raised.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(target, id),
          ...raised,
          { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: id },
        ],
        consumeItem: true,
      };
    },
  };
}

function terrainSeedItem(id: HeldItemId, terrain: FieldTerrain, stat: StatName): HeldItemHandler {
  return {
    id,
    onEndTurn: ({ pokemon, state, selfTypes }) => {
      if (!isOnFieldTerrain(state, pokemon, selfTypes, terrain)) {
        return [];
      }
      const raised = raiseHolderStat(pokemon, stat);
      if (raised.length === 0) {
        return [];
      }
      consumeHeldItem(pokemon);
      return [
        emitItemActivated(pokemon, id),
        ...raised,
        { type: BattleEventType.HeldItemConsumed, pokemonId: pokemon.id, itemId: id },
      ];
    },
  };
}

function accuracyBoostItem(id: HeldItemId, multiplier: number): HeldItemHandler {
  return {
    id,
    onAccuracyModify: () => multiplier,
  };
}

function evasionItem(id: HeldItemId, multiplier: number): HeldItemHandler {
  return {
    id,
    onEvasionModify: () => multiplier,
  };
}

function flinchItem(id: HeldItemId, chance: number): HeldItemHandler {
  return {
    id,
    onFlinchChance: () => chance,
  };
}

function selfStatusOrb(id: HeldItemId, status: StatusType): HeldItemHandler {
  return {
    id,
    onEndTurn: ({ pokemon, state, selfTypes, abilityRegistry }) => {
      if (
        !canSufferStatus({
          state,
          source: pokemon,
          target: pokemon,
          targetTypes: selfTypes,
          status,
          abilityRegistry,
        })
      ) {
        return [];
      }
      pokemon.statusEffects.push({ type: status, remainingTurns: null });
      if (status === StatusType.BadlyPoisoned) {
        pokemon.toxicCounter = 0;
      }
      return [
        emitItemActivated(pokemon, id),
        { type: BattleEventType.StatusApplied, targetId: pokemon.id, status },
      ];
    },
  };
}

function cureBerry(
  id: HeldItemId,
  statuses: StatusType[],
  curesConfusion: boolean,
): HeldItemHandler {
  const cureSet = new Set<StatusType>(statuses);
  const cureStatuses = (pokemon: PokemonInstance): StatusType[] => {
    const removed: StatusType[] = [];
    for (let i = pokemon.statusEffects.length - 1; i >= 0; i--) {
      const status = pokemon.statusEffects[i];
      if (status && cureSet.has(status.type)) {
        removed.push(status.type);
        pokemon.statusEffects.splice(i, 1);
      }
    }
    if (curesConfusion) {
      const confusionIndex = pokemon.volatileStatuses.findIndex(
        (v) => v.type === StatusType.Confused,
      );
      if (confusionIndex !== -1) {
        pokemon.volatileStatuses.splice(confusionIndex, 1);
        removed.push(StatusType.Confused);
      }
    }
    return removed;
  };
  return {
    id,
    isBerry: true,
    onEaten: (eater) =>
      cureStatuses(eater).map((status) => ({
        type: BattleEventType.StatusRemoved,
        targetId: eater.id,
        status,
      })),
    onEndTurn: ({ pokemon }) => {
      if (pokemon.currentHp <= 0) {
        return [];
      }
      const removed = cureStatuses(pokemon);
      if (removed.length === 0) {
        return [];
      }
      consumeHeldItem(pokemon, { isBerry: true });
      const events: BattleEvent[] = [emitItemActivated(pokemon, id)];
      for (const status of removed) {
        events.push({ type: BattleEventType.StatusRemoved, targetId: pokemon.id, status });
      }
      events.push({
        type: BattleEventType.HeldItemConsumed,
        pokemonId: pokemon.id,
        itemId: id,
      });
      return events;
    },
  };
}

function emitItemActivated(pokemon: PokemonInstance, itemId: string): BattleEvent {
  return {
    type: BattleEventType.HeldItemActivated,
    pokemonId: pokemon.id,
    itemId,
    targetIds: [pokemon.id],
  };
}

function flingStatus(status: StatusType) {
  return (target: PokemonInstance): BattleEvent[] => {
    if (target.statusEffects.some((s) => MAJOR_STATUSES.includes(s.type))) {
      return [];
    }
    target.statusEffects.push({ type: status, remainingTurns: null });
    if (status === StatusType.BadlyPoisoned) {
      target.toxicCounter = 0;
    }
    return [{ type: BattleEventType.StatusApplied, targetId: target.id, status }];
  };
}

function flingFlinch(target: PokemonInstance): BattleEvent[] {
  if (target.volatileStatuses.some((v) => v.type === StatusType.Flinch)) {
    return [];
  }
  target.volatileStatuses.push({ type: StatusType.Flinch, remainingTurns: 1 });
  return [{ type: BattleEventType.StatusApplied, targetId: target.id, status: StatusType.Flinch }];
}

/** Secondary effect a thrown non-berry item inflicts on the target (Dégommage). */
const FLING_EFFECT: Partial<Record<HeldItemId, (target: PokemonInstance) => BattleEvent[]>> = {
  [HeldItemId.FlameOrb]: flingStatus(StatusType.Burned),
  [HeldItemId.ToxicOrb]: flingStatus(StatusType.BadlyPoisoned),
  [HeldItemId.PoisonBarb]: flingStatus(StatusType.Poisoned),
  [HeldItemId.LightBall]: flingStatus(StatusType.Paralyzed),
  [HeldItemId.KingsRock]: flingFlinch,
  [HeldItemId.RazorFang]: flingFlinch,
};

/**
 * A healing berry, eaten as soon as `isHungry`: on the hit that hurts its holder, else at the end of
 * its turn. Also eaten on demand (Picore, Piqûre, Cataclysme…). Under Anti-Soin the holder keeps it.
 */
function healingBerry(
  id: HeldItemId,
  isHungry: (pokemon: PokemonInstance) => boolean,
  eat: (pokemon: PokemonInstance, isOnMistyTerrain: boolean) => BattleEvent[],
): HeldItemHandler {
  const canEat = (pokemon: PokemonInstance) =>
    pokemon.currentHp > 0 && isHungry(pokemon) && !isHealBlocked(pokemon);
  const eatHeldBerry = (pokemon: PokemonInstance, isOnMistyTerrain: boolean): BattleEvent[] => [
    emitItemActivated(pokemon, id),
    ...eat(pokemon, isOnMistyTerrain),
    { type: BattleEventType.HeldItemConsumed, pokemonId: pokemon.id, itemId: id },
  ];
  return {
    id,
    isBerry: true,
    onEaten: eat,
    onAfterDamageReceived: ({ target, isOnMistyTerrain }) =>
      canEat(target)
        ? { events: eatHeldBerry(target, isOnMistyTerrain), consumeItem: true }
        : { events: [], consumeItem: false },
    onEndTurn: ({ pokemon, state, selfTypes }) => {
      if (!canEat(pokemon)) {
        return [];
      }
      const events = eatHeldBerry(
        pokemon,
        isOnFieldTerrain(state, pokemon, selfTypes, FieldTerrain.Misty),
      );
      consumeHeldItem(pokemon, { isBerry: true });
      return events;
    },
  };
}

/** Eaten at half HP or below, restores `healAmount(maxHp)` HP (Sitrus: a quarter, Oran: 10). */
function healBerry(id: HeldItemId, healAmount: (maxHp: number) => number): HeldItemHandler {
  return healingBerry(
    id,
    (pokemon) => pokemon.currentHp / pokemon.maxHp <= HEAL_BERRY_THRESHOLD,
    (pokemon) => restoreHp(pokemon, healAmount(pokemon.maxHp) * berryPotency(pokemon)),
  );
}

/**
 * Baies Figuy, Wiki, Mago, Gowav, Papaya (Gen 7+ rule): eaten at a quarter of max HP or less (half with
 * Gloutonnerie), restore a third of max HP, and confuse a holder whose nature lowers `dislikedStat`.
 */
function flavorBerry(id: HeldItemId, dislikedStat: StatName): HeldItemHandler {
  const eat = (pokemon: PokemonInstance, isOnMistyTerrain: boolean): BattleEvent[] => {
    const events = restoreHp(
      pokemon,
      (pokemon.maxHp * berryPotency(pokemon)) / FLAVOR_BERRY_HEAL_FRACTION,
    );
    const dislikes = getNatureEffect(pokemon.nature).lowered === dislikedStat;
    const alreadyConfused = pokemon.volatileStatuses.some((s) => s.type === StatusType.Confused);
    // Tempo Perso (own-tempo) can't be confused, not even by its own berry.
    const canBeConfused =
      !alreadyConfused && !isOnMistyTerrain && effectiveAbilityId(pokemon) !== "own-tempo";
    if (dislikes && canBeConfused) {
      pokemon.volatileStatuses.push({
        type: StatusType.Confused,
        remainingTurns: FLAVOR_BERRY_CONFUSION_TURNS,
      });
      events.push({
        type: BattleEventType.StatusApplied,
        targetId: pokemon.id,
        status: StatusType.Confused,
      });
    }
    return events;
  };
  return healingBerry(id, isInBerryPinch, eat);
}

/** Baie Enigma: restores a quarter of the eater's max HP. */
function healEnigmaBerry(eater: PokemonInstance): BattleEvent[] {
  return restoreHp(eater, (eater.maxHp * berryPotency(eater)) / ENIGMA_BERRY_HEAL_FRACTION);
}

/** Dent Océan / Écaille Océan: ×2 on Coquiperl's special attacks / on special attacks it takes. */
function deepSeaItem(id: HeldItemId, appliesToAttacker: boolean): HeldItemHandler {
  const multiplier = appliesToAttacker ? DEEP_SEA_MOD : 1 / DEEP_SEA_MOD;
  return {
    id,
    onDamageModify: (context) =>
      getSpeciesId(context.self.definitionId) === CLAMPERL_SPECIES_ID &&
      context.move.category === Category.Special &&
      context.isAttacker === appliesToAttacker
        ? multiplier
        : 1.0,
  };
}

/** Stamp each held item with its optional fling secondary (Dégommage); fling power comes from the
 * reference data merge (load-items). */
function withFlingMetadata(handler: HeldItemHandler): HeldItemHandler {
  // A handler's id is always a HeldItemId at runtime (the registry is keyed by it).
  const onFling = FLING_EFFECT[handler.id as HeldItemId];
  return onFling ? { ...handler, onFling } : handler;
}

const baseItemHandlers: HeldItemHandler[] = [
  {
    id: HeldItemId.Leftovers,
    onEndTurn: ({ pokemon }) => {
      const healing = restoreHp(pokemon, pokemon.maxHp / LEFTOVERS_HEAL_FRACTION);
      return healing.length === 0
        ? []
        : [emitItemActivated(pokemon, HeldItemId.Leftovers), ...healing];
    },
  },

  {
    id: HeldItemId.LifeOrb,
    onDamageModify: (context) => (context.isAttacker ? 1.3 : 1.0),
    onAfterMoveDamageDealt: ({ attacker, move }) => {
      if (attacker.currentHp <= 0 || !paysLifeOrb(attacker, move)) {
        return [];
      }
      const recoil = Math.max(1, Math.floor(attacker.maxHp / LIFE_ORB_RECOIL_FRACTION));
      attacker.currentHp = Math.max(0, attacker.currentHp - recoil);
      const events: BattleEvent[] = [
        emitItemActivated(attacker, HeldItemId.LifeOrb),
        {
          type: BattleEventType.DamageDealt,
          targetId: attacker.id,
          amount: recoil,
          effectiveness: 1,
        },
      ];
      if (attacker.currentHp <= 0) {
        events.push({
          type: BattleEventType.PokemonKo,
          pokemonId: attacker.id,
          countdownStart: 0,
        });
      }
      return events;
    },
  },

  {
    id: HeldItemId.ChoiceBand,
    onMoveLock: () => true,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.move.category !== Category.Physical) {
        return 1.0;
      }
      return CHOICE_BAND_MOD;
    },
  },

  {
    id: HeldItemId.ChoiceScarf,
    onMoveLock: () => true,
    onCtGainModify: () => CHOICE_SCARF_MOD,
  },

  {
    id: HeldItemId.FocusSash,
  },

  {
    id: HeldItemId.ExpertBelt,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.effectiveness <= 1.0) {
        return 1.0;
      }
      return EXPERT_BELT_MOD;
    },
  },

  {
    id: HeldItemId.RockyHelmet,
    retaliatesWhenKnockedOut: true,
    onAfterDamageReceived: ({ target, attacker, isContact, attackerIgnoresIndirectDamage }) => {
      // isContact already accounts for Pare-Effet (protective-pads) on the attacker.
      if (!isContact || attackerIgnoresIndirectDamage || attacker.currentHp <= 0) {
        return { events: [], consumeItem: false };
      }
      const recoil = Math.max(1, Math.floor(attacker.maxHp / ROCKY_HELMET_FRACTION));
      attacker.currentHp = Math.max(0, attacker.currentHp - recoil);
      const events: BattleEvent[] = [
        emitItemActivated(target, HeldItemId.RockyHelmet),
        {
          type: BattleEventType.DamageDealt,
          targetId: attacker.id,
          amount: recoil,
          effectiveness: 1,
        },
      ];
      if (attacker.currentHp <= 0) {
        events.push({
          type: BattleEventType.PokemonKo,
          pokemonId: attacker.id,
          countdownStart: 0,
        });
      }
      return { events, consumeItem: false };
    },
  },

  {
    id: HeldItemId.WeaknessPolicy,
    onAfterDamageReceived: ({ target, isSuperEffective }) => {
      if (!isSuperEffective) {
        return { events: [], consumeItem: false };
      }
      const raised = [
        ...raiseHolderStat(target, StatName.Attack, WEAKNESS_POLICY_STAGES),
        ...raiseHolderStat(target, StatName.SpAttack, WEAKNESS_POLICY_STAGES),
      ];
      return {
        events: [
          emitItemActivated(target, HeldItemId.WeaknessPolicy),
          ...raised,
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: target.id,
            itemId: HeldItemId.WeaknessPolicy,
          },
        ],
        consumeItem: true,
      };
    },
  },

  {
    id: HeldItemId.ScopeLens,
    onCritStageBoost: () => 1,
  },

  healBerry(HeldItemId.SitrusBerry, (maxHp) =>
    Math.max(1, Math.floor(maxHp / SITRUS_BERRY_HEAL_FRACTION)),
  ),

  {
    id: HeldItemId.HeavyDutyBoots,
    onTerrainTick: () => ({ blocked: true, events: [] }),
  },

  {
    id: HeldItemId.LightBall,
    onDamageModify: (context) => {
      if (!context.isAttacker || getSpeciesId(context.self.definitionId) !== PIKACHU_SPECIES_ID) {
        return 1.0;
      }
      return LIGHT_BALL_MOD;
    },
  },

  {
    id: HeldItemId.ChoiceSpecs,
    onMoveLock: () => true,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.move.category !== Category.Special) {
        return 1.0;
      }
      return CHOICE_SPECS_MOD;
    },
  },

  {
    id: HeldItemId.Eviolite,
    onDamageModify: (context) => {
      if (context.isAttacker) {
        return 1.0;
      }
      if (!EVIOLITE_HOLDERS.has(context.self.definitionId)) {
        return 1.0;
      }
      return EVIOLITE_DEFENSE_MOD;
    },
  },

  {
    id: HeldItemId.BlackSludge,
    onEndTurn: ({ pokemon, selfTypes }) => {
      const isPoison = selfTypes.includes(PokemonType.Poison);
      if (isPoison) {
        const healing = restoreHp(pokemon, pokemon.maxHp / BLACK_SLUDGE_HEAL_FRACTION);
        return healing.length === 0
          ? []
          : [emitItemActivated(pokemon, HeldItemId.BlackSludge), ...healing];
      }
      const damage = Math.max(1, Math.floor(pokemon.maxHp / BLACK_SLUDGE_DAMAGE_FRACTION));
      pokemon.currentHp = Math.max(0, pokemon.currentHp - damage);
      // The engine emits the KO itself.
      return [
        emitItemActivated(pokemon, HeldItemId.BlackSludge),
        {
          type: BattleEventType.DamageDealt,
          targetId: pokemon.id,
          amount: damage,
          effectiveness: 1,
        },
      ];
    },
  },

  {
    id: HeldItemId.Leek,
    onCritStageBoost: ({ self }) => {
      if (!LEEK_HOLDERS.has(getSpeciesId(self.definitionId))) {
        return 0;
      }
      return LEEK_CRIT_STAGES;
    },
  },

  {
    id: HeldItemId.ThickClub,
    onDamageModify: (context) => {
      if (!context.isAttacker || !THICK_CLUB_HOLDERS.has(getSpeciesId(context.self.definitionId))) {
        return 1.0;
      }
      if (context.move.category !== Category.Physical) {
        return 1.0;
      }
      return THICK_CLUB_MOD;
    },
  },

  {
    id: HeldItemId.WhiteHerb,
    onStatLowered: ({ pokemon, stat, stages }) => {
      const negativeStages: { stat: StatName; stages: number }[] = [];
      for (const [statName, stageValue] of Object.entries(pokemon.statStages) as [
        StatName,
        number,
      ][]) {
        if (stageValue < 0) {
          negativeStages.push({ stat: statName, stages: stageValue });
        }
      }
      if (!negativeStages.some((entry) => entry.stat === stat)) {
        negativeStages.push({ stat, stages });
      }
      if (negativeStages.length === 0) {
        return { events: [], consumeItem: false };
      }
      const events: BattleEvent[] = [emitItemActivated(pokemon, HeldItemId.WhiteHerb)];
      for (const entry of negativeStages) {
        events.push(
          ...applyStageWrite(pokemon, entry.stat, 0).map((event) =>
            withStatOrigin(event, StatChangeOrigin.GivenBack),
          ),
        );
      }
      events.push({
        type: BattleEventType.HeldItemConsumed,
        pokemonId: pokemon.id,
        itemId: HeldItemId.WhiteHerb,
      });
      return { events, consumeItem: true };
    },
  },

  selfStatusOrb(HeldItemId.FlameOrb, StatusType.Burned),

  pinchStatBerry(HeldItemId.SalacBerry, StatName.Speed),

  gemItem(HeldItemId.NormalGem, PokemonType.Normal),

  {
    id: HeldItemId.HeatRock,
  },

  {
    id: HeldItemId.DampRock,
  },

  {
    id: HeldItemId.SmoothRock,
  },

  {
    id: HeldItemId.IcyRock,
  },

  {
    id: HeldItemId.LightClay,
  },

  {
    id: HeldItemId.TerrainExtender,
  },

  typeBoostItem(HeldItemId.SilkScarf, PokemonType.Normal),
  typeBoostItem(HeldItemId.Charcoal, PokemonType.Fire),
  typeBoostItem(HeldItemId.MysticWater, PokemonType.Water),
  typeBoostItem(HeldItemId.MiracleSeed, PokemonType.Grass),
  typeBoostItem(HeldItemId.Magnet, PokemonType.Electric),
  typeBoostItem(HeldItemId.NeverMeltIce, PokemonType.Ice),
  typeBoostItem(HeldItemId.BlackBelt, PokemonType.Fighting),
  typeBoostItem(HeldItemId.PoisonBarb, PokemonType.Poison),
  typeBoostItem(HeldItemId.SoftSand, PokemonType.Ground),
  typeBoostItem(HeldItemId.SharpBeak, PokemonType.Flying),
  typeBoostItem(HeldItemId.TwistedSpoon, PokemonType.Psychic),
  typeBoostItem(HeldItemId.SilverPowder, PokemonType.Bug),
  typeBoostItem(HeldItemId.HardStone, PokemonType.Rock),
  typeBoostItem(HeldItemId.SpellTag, PokemonType.Ghost),
  typeBoostItem(HeldItemId.DragonFang, PokemonType.Dragon),
  typeBoostItem(HeldItemId.BlackGlasses, PokemonType.Dark),
  typeBoostItem(HeldItemId.MetalCoat, PokemonType.Steel),
  typeBoostItem(HeldItemId.FairyFeather, PokemonType.Fairy),

  typeResistBerry(HeldItemId.OccaBerry, PokemonType.Fire),
  typeResistBerry(HeldItemId.PasshoBerry, PokemonType.Water),
  typeResistBerry(HeldItemId.WacanBerry, PokemonType.Electric),
  typeResistBerry(HeldItemId.RindoBerry, PokemonType.Grass),
  typeResistBerry(HeldItemId.YacheBerry, PokemonType.Ice),
  typeResistBerry(HeldItemId.ChopleBerry, PokemonType.Fighting),
  typeResistBerry(HeldItemId.KebiaBerry, PokemonType.Poison),
  typeResistBerry(HeldItemId.ShucaBerry, PokemonType.Ground),
  typeResistBerry(HeldItemId.CobaBerry, PokemonType.Flying),
  typeResistBerry(HeldItemId.PayapaBerry, PokemonType.Psychic),
  typeResistBerry(HeldItemId.TangaBerry, PokemonType.Bug),
  typeResistBerry(HeldItemId.ChartiBerry, PokemonType.Rock),
  typeResistBerry(HeldItemId.KasibBerry, PokemonType.Ghost),
  typeResistBerry(HeldItemId.HabanBerry, PokemonType.Dragon),
  typeResistBerry(HeldItemId.ColburBerry, PokemonType.Dark),
  typeResistBerry(HeldItemId.BabiriBerry, PokemonType.Steel),
  typeResistBerry(HeldItemId.ChilanBerry, PokemonType.Normal),
  typeResistBerry(HeldItemId.RoseliBerry, PokemonType.Fairy),

  pinchStatBerry(HeldItemId.LiechiBerry, StatName.Attack),
  pinchStatBerry(HeldItemId.GanlonBerry, StatName.Defense),
  pinchStatBerry(HeldItemId.PetayaBerry, StatName.SpAttack),
  pinchStatBerry(HeldItemId.ApicotBerry, StatName.SpDefense),
  lansatBerry(),
  starfBerry(),

  cureBerry(HeldItemId.CheriBerry, [StatusType.Paralyzed], false),
  cureBerry(HeldItemId.ChestoBerry, [StatusType.Asleep], false),
  cureBerry(HeldItemId.PechaBerry, [StatusType.Poisoned, StatusType.BadlyPoisoned], false),
  cureBerry(HeldItemId.RawstBerry, [StatusType.Burned], false),
  cureBerry(HeldItemId.AspearBerry, [StatusType.Frozen], false),
  cureBerry(HeldItemId.PersimBerry, [], true),
  cureBerry(
    HeldItemId.LumBerry,
    [
      StatusType.Burned,
      StatusType.Paralyzed,
      StatusType.Poisoned,
      StatusType.BadlyPoisoned,
      StatusType.Frozen,
      StatusType.Asleep,
    ],
    true,
  ),

  selfStatusOrb(HeldItemId.ToxicOrb, StatusType.BadlyPoisoned),

  typeReactionItem(HeldItemId.AbsorbBulb, PokemonType.Water, StatName.SpAttack),
  typeReactionItem(HeldItemId.CellBattery, PokemonType.Electric, StatName.Attack),
  typeReactionItem(HeldItemId.Snowball, PokemonType.Ice, StatName.Attack),
  typeReactionItem(HeldItemId.LuminousMoss, PokemonType.Water, StatName.SpDefense),

  terrainSeedItem(HeldItemId.ElectricSeed, FieldTerrain.Electric, StatName.Defense),
  terrainSeedItem(HeldItemId.GrassySeed, FieldTerrain.Grassy, StatName.Defense),
  terrainSeedItem(HeldItemId.PsychicSeed, FieldTerrain.Psychic, StatName.SpDefense),
  terrainSeedItem(HeldItemId.MistySeed, FieldTerrain.Misty, StatName.SpDefense),

  accuracyBoostItem(HeldItemId.WideLens, 1.1),
  {
    id: HeldItemId.ZoomLens,
    onAccuracyModify: ({ self, target }) =>
      (target.lastActedAtAction ?? -1) > (self.lastActedAtAction ?? -1) ? 1.2 : 1,
  },

  evasionItem(HeldItemId.BrightPowder, EVASION_MOD),
  evasionItem(HeldItemId.LaxIncense, EVASION_MOD),
  flinchItem(HeldItemId.KingsRock, FLINCH_CHANCE),
  flinchItem(HeldItemId.RazorFang, FLINCH_CHANCE),

  {
    id: HeldItemId.AssaultVest,
    // Sp. Def ×1.5 — equivalent to reducing incoming special damage by the same factor. Physical
    // moves and special moves that target Defense (hitsPhysicalDefense) are unaffected.
    forbidsStatusMoves: true,
    onDamageModify: (context) => {
      if (context.isAttacker) {
        return 1.0;
      }
      const usesSpecialDefense =
        context.move.category === Category.Special && context.move.hitsPhysicalDefense !== true;
      return usesSpecialDefense ? ASSAULT_VEST_SPDEF_MOD : 1.0;
    },
  },

  {
    id: HeldItemId.BigRoot,
    onDrainHealModify: () => BIG_ROOT_DRAIN_MOD,
  },

  {
    id: HeldItemId.MentalHerb,
    curesMoveRestriction: true,
  },

  {
    // Ballon (air-balloon): immune to Sol moves while held; pops (consumed) on the first
    // damaging hit, after which the holder is grounded again.
    id: HeldItemId.AirBalloon,
    leavesNothing: true,
    onTypeImmunity: ({ moveType, hitsAirborne }) => ({
      blocked: moveType === PokemonType.Ground && hitsAirborne !== true,
      events: [],
    }),
    onAfterDamageReceived: ({ target }) => ({
      events: [
        emitItemActivated(target, HeldItemId.AirBalloon),
        {
          type: BattleEventType.HeldItemConsumed,
          pokemonId: target.id,
          itemId: HeldItemId.AirBalloon,
        },
      ],
      consumeItem: true,
    }),
  },

  {
    // Lunettes Filtre (safety-goggles): immune to Poudre moves and to weather chip damage.
    id: HeldItemId.SafetyGoggles,
    immuneToWeatherDamage: true,
    onMoveImmunity: ({ self, move }) => {
      if (move.flags?.powder !== true) {
        return { blocked: false, events: [] };
      }
      return { blocked: true, events: [emitItemActivated(self, HeldItemId.SafetyGoggles)] };
    },
  },

  {
    // Pare-Effet (protective-pads): the holder's contact moves ignore the target's
    // contact-triggered reactions. Pure flag — wired in handle-damage.
    id: HeldItemId.ProtectivePads,
    protectsFromContactEffects: true,
  },

  {
    // Talisman Sain (clear-amulet): blocks any opponent-inflicted stat drop on the holder.
    id: HeldItemId.ClearAmulet,
    onStatChangeBlocked: ({ self, stat }) => ({
      blocked: true,
      events: [
        emitItemActivated(self, HeldItemId.ClearAmulet),
        {
          type: BattleEventType.StatChangeBlocked,
          pokemonId: self.id,
          stat,
          reason: ProtectionReason.HeldItem,
        },
      ],
    }),
  },

  {
    // Gant de Boxe (punching-glove): the holder's Poing moves hit ×1.1 and lose contact, so the
    // target's contact reactions (Casque Brut, Statik, Peau Dure…) are muted. Contact removal is
    // wired in handle-damage via nullifiesContactForMove.
    id: HeldItemId.PunchingGlove,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.move.flags?.punch !== true) {
        return 1.0;
      }
      return PUNCHING_GLOVE_MOD;
    },
    nullifiesContactForMove: (move) => move.flags?.punch === true,
  },

  {
    // Spray Gorge (throat-spray): raises the holder's Sp. Atk by 1 stage after it uses a Son move
    // (damaging or status), then is consumed. Consumed on any Son-move use, faithful to Showdown's
    // useItem-on-sound trigger; the stat event is emitted only when the boost actually applies.
    id: HeldItemId.ThroatSpray,
    onAfterMoveUse: ({ self, move }) => {
      if (move.flags?.sound !== true) {
        return { events: [], consumeItem: false };
      }
      const raised = raiseHolderStat(self, StatName.SpAttack);
      const events: BattleEvent[] = [emitItemActivated(self, HeldItemId.ThroatSpray)];
      events.push(...raised);
      events.push({
        type: BattleEventType.HeldItemConsumed,
        pokemonId: self.id,
        itemId: HeldItemId.ThroatSpray,
      });
      return { events, consumeItem: true };
    },
  },

  {
    // Métronome (objet) : chaque usage consécutif du MÊME move (succès au tour précédent) ajoute
    // +10% de dégâts, cumulatif jusqu'à +100% (×2.0, 10 paliers). Le compteur est tenu sur le
    // PokemonInstance (metronomeStreak) et lu en pré-update via pendingMetronomeSteps — même source
    // que le commit dans recordLastUsedMove. Reset si le move change ou si l'usage précédent a échoué.
    id: HeldItemId.Metronome,
    onDamageModify: (context) => {
      if (!context.isAttacker) {
        return 1.0;
      }
      return metronomeDamageMultiplier(pendingMetronomeSteps(context.self, context.move.id));
    },
  },

  {
    // Bouton Fuite (eject-button) : le porteur touché est téléporté sur une case sûre de sa zone de
    // spawn, puis l'objet est consommé. Pas de banc dans ce jeu tactique → le téléport au spawn est
    // l'analogue du switch-out canon. Résolu côté moteur (handle-damage + forced-teleport).
    id: HeldItemId.EjectButton,
    ejectsHolderOnHit: true,
  },

  {
    // Carton Rouge (red-card) : quand le porteur est touché, c'est l'ATTAQUANT qui est téléporté sur
    // sa propre zone de spawn, puis l'objet est consommé. Analogue tactique du « force switch ».
    id: HeldItemId.RedCard,
    ejectsAttackerOnHit: true,
  },

  {
    id: HeldItemId.MuscleBand,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.move.category !== Category.Physical) {
        return 1.0;
      }
      return MUSCLE_BAND_MOD;
    },
  },

  {
    id: HeldItemId.WiseGlasses,
    onDamageModify: (context) => {
      if (!context.isAttacker || context.move.category !== Category.Special) {
        return 1.0;
      }
      return WISE_GLASSES_MOD;
    },
  },

  {
    id: HeldItemId.ShellBell,
    onAfterMoveDamageDealt: ({ attacker, move, damageDealt }) => {
      if (damageDealt <= 0 || silencesAfterEffects(attacker, move)) {
        return [];
      }
      const healing = restoreHp(attacker, damageDealt / SHELL_BELL_HEAL_FRACTION);
      return healing.length === 0
        ? []
        : [emitItemActivated(attacker, HeldItemId.ShellBell), ...healing];
    },
  },

  // --- Plan 158 : content-fill objets légers ---

  // Griffe Rasoir : +1 cran critique permanent (non consommé), miroir non-espèce de la Longue-Vue.
  {
    id: HeldItemId.RazorClaw,
    onCritStageBoost: () => RAZOR_CLAW_CRIT_STAGES,
  },

  // Poing Chance : +2 crans critiques, réservé à Leveinard (précédent Poireau/Farfetch'd).
  {
    id: HeldItemId.LuckyPunch,
    onCritStageBoost: ({ self }) =>
      getSpeciesId(self.definitionId) === CHANSEY_SPECIES_ID ? LUCKY_PUNCH_CRIT_STAGES : 0,
  },

  // Dé Pipé : moves multi-frappes toujours au max — flag lu dans handle-damage (miroir Multi-Coups).
  {
    id: HeldItemId.LoadedDice,
    maximizesMultiHit: true,
  },

  // Cape Obscure : protège le porteur des effets secondaires entrants (miroir objet d'Écran Poudre).
  {
    id: HeldItemId.CovertCloak,
    suppressesIncomingSecondary: true,
  },

  // Pierrallégée : poids ÷2 — lu par effectiveWeight (core, via heldItemId). Marqueur.
  {
    id: HeldItemId.FloatStone,
  },

  // Bande Étreinte : ×2 dégâts/tour des pièges du porteur — flag lu à l'application dans handle-status.
  {
    id: HeldItemId.BindingBand,
    doublesTrapDamage: true,
  },

  // Accro Griffe : durée des pièges partiels du porteur forcée au max — flag lu dans handle-status.
  {
    id: HeldItemId.GripClaw,
    maximizesTrapDuration: true,
  },

  // Carapace Mue : immunité totale au piégeage du porteur — flag lu dans handle-status.
  {
    id: HeldItemId.ShedShell,
    immuneToTrapping: true,
  },

  // Bandeau : 10 % de survie à 1 PV depuis n'importe quels PV, non consommé — lu dans handle-damage.
  {
    id: HeldItemId.FocusBand,
    survivesLethalHitChance: FOCUS_BAND_SURVIVE_CHANCE,
  },

  // Poudre Métal : Déf + Déf.Spé ×1.5 pour un Métamorph non transformé (miroir Évoli-tine gaté espèce).
  {
    id: HeldItemId.MetalPowder,
    onDamageModify: (context) => {
      if (
        context.isAttacker ||
        getSpeciesId(context.self.definitionId) !== DITTO_SPECIES_ID ||
        context.self.transformState
      ) {
        return 1.0;
      }
      return METAL_POWDER_DEFENSE_MOD;
    },
  },

  // Poudre Vite : ×2 Vitesse pour un Métamorph non transformé — lu par effectiveBaseSpeed (core). Marqueur.
  {
    id: HeldItemId.QuickPowder,
  },

  // Vive Griffe (plan 256) : pas de priorité sur la grille, donc 3 chances sur 16 que le coût en CT du
  // tour du porteur soit divisé par deux, tiré à la fin du tour (BattleEngine.payCtActionCost).
  {
    id: HeldItemId.QuickClaw,
    ctHalveChance: QUICK_CLAW_CHANCE,
  },

  // Baie Oran (plan 256) : 10 PV fixes à la moitié des PV ou moins.
  healBerry(HeldItemId.OranBerry, () => ORAN_BERRY_HEAL),

  // Plan 257 : objets de la 3e génération.
  flavorBerry(HeldItemId.FigyBerry, StatName.Attack),
  flavorBerry(HeldItemId.WikiBerry, StatName.SpAttack),
  flavorBerry(HeldItemId.MagoBerry, StatName.Speed),
  flavorBerry(HeldItemId.AguavBerry, StatName.SpDefense),
  flavorBerry(HeldItemId.IapapaBerry, StatName.Defense),

  // Baie Mepo (recette du 2026-12-09) : pas de PP sur la grille, ils ne pèsent que sur le coût en CT ;
  // mangée à la fin d'un tour qui coûte 700 CT ou plus, elle en rend 250.
  {
    id: HeldItemId.LeppaBerry,
    isBerry: true,
    ctRefundOnCostlyAction: { minCost: LEPPA_BERRY_MIN_COST, refund: LEPPA_BERRY_REFUND },
  },

  // Baie Enigma : touché par un coup super efficace, rend un quart des PV max.
  {
    id: HeldItemId.EnigmaBerry,
    isBerry: true,
    onEaten: healEnigmaBerry,
    onAfterDamageReceived: ({ target, isSuperEffective }) => {
      if (!isSuperEffective || isHealBlocked(target)) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(target, HeldItemId.EnigmaBerry),
          ...healEnigmaBerry(target),
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: target.id,
            itemId: HeldItemId.EnigmaBerry,
          },
        ],
        consumeItem: true,
      };
    },
  },

  deepSeaItem(HeldItemId.DeepSeaTooth, true),
  deepSeaItem(HeldItemId.DeepSeaScale, false),
  typeBoostItem(HeldItemId.SeaIncense, PokemonType.Water),

  // Rosée Âme (Gen 7+) : ×1,2 sur les capacités Dragon et Psy de Latias et Latios.
  {
    id: HeldItemId.SoulDew,
    onDamageModify: (context) =>
      context.isAttacker &&
      SOUL_DEW_HOLDERS.has(getSpeciesId(context.self.definitionId)) &&
      (context.move.type === PokemonType.Dragon || context.move.type === PokemonType.Psychic)
        ? SOUL_DEW_MOD
        : 1.0,
  },

  // Plan 260 : objets de la 4e génération.
  typeBoostItem(HeldItemId.OddIncense, PokemonType.Psychic),
  typeBoostItem(HeldItemId.RoseIncense, PokemonType.Grass),
  typeBoostItem(HeldItemId.RockIncense, PokemonType.Rock),
  typeBoostItem(HeldItemId.WaveIncense, PokemonType.Water),
  // Plaques : ×1,2 sur leur type ; elles donnent aussi leur type à Arceus (forme, `HELD_ITEM_FORMS`)
  // et à Jugement (`grantedMoveType`).
  ...[...PLATE_TYPES].map(([id, type]) => ({
    ...typeBoostItem(id, type),
    grantedMoveType: { source: HeldItemTypeSource.Plate, type },
  })),
  // Modules de Genesect : aucun bonus, seulement le type de Techno-Buster.
  ...[...DRIVE_TYPES].map(([id, type]) => ({
    id,
    grantedMoveType: { source: HeldItemTypeSource.Drive, type },
  })),
  // ROM de Silvallié : seulement le type de Coup Varia-Type.
  ...[...MEMORY_TYPES].map(([id, type]) => ({
    id,
    grantedMoveType: { source: HeldItemTypeSource.Memory, type },
  })),

  // Orbes Adamant, Perlé et Platiné : ×1,2 sur les capacités Dragon et du second type de leur légendaire.
  legendaryOrb(HeldItemId.AdamantOrb, "dialga", PokemonType.Steel),
  legendaryOrb(HeldItemId.LustrousOrb, "palkia", PokemonType.Water),
  legendaryOrb(HeldItemId.GriseousOrb, "giratina", PokemonType.Ghost),

  // Plan 314 : objets qui fixent une forme (`HELD_ITEM_FORMS`). Les Globes gardent le bonus des Orbes, un
  // masque renforce toutes les capacités d'Ogerpon, l'Épée et le Bouclier Rouillés ne font que la forme.
  legendaryOrb(HeldItemId.AdamantCrystal, "dialga", PokemonType.Steel),
  legendaryOrb(HeldItemId.LustrousGlobe, "palkia", PokemonType.Water),
  { id: HeldItemId.RustedSword },
  { id: HeldItemId.RustedShield },
  ...[...MASK_FORMS].map(([id, formId]) => ogerponMask(id, formId)),

  // Baies Jaboca et Pommo : touché par un coup physique (Jaboca) ou spécial (Pommo), l'attaquant perd 1/8
  // de ses PV max.
  retaliationBerry(HeldItemId.JabocaBerry, Category.Physical),
  retaliationBerry(HeldItemId.RowapBerry, Category.Special),

  // Baie Chérim : pas de priorité sur la grille ; dans le rouge (1/4 des PV), le coût en CT du tour du
  // porteur est divisé par deux, comme Vive Griffe, et la baie est mangée.
  { id: HeldItemId.CustapBerry, isBerry: true, ctHalveWhen: (pokemon) => isInBerryPinch(pokemon) },

  // Baie Micle : dans le rouge, ses capacités gagnent ×1,2 en précision jusqu'à la fin de son prochain tour.
  {
    id: HeldItemId.MicleBerry,
    isBerry: true,
    onEaten: (eater) => {
      eater.micleBoost = true;
      return [];
    },
    onAfterDamageReceived: ({ target }) => {
      if (!isInBerryPinch(target)) {
        return { events: [], consumeItem: false };
      }
      target.micleBoost = true;
      return {
        events: [
          emitItemActivated(target, HeldItemId.MicleBerry),
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: target.id,
            itemId: HeldItemId.MicleBerry,
          },
        ],
        consumeItem: true,
      };
    }, // Pinch reached without a hit (burn, poison, Piquants) or already in it: eaten at turn end.
    onEndTurn: ({ pokemon }) => {
      if (!isInBerryPinch(pokemon)) {
        return [];
      }
      pokemon.micleBoost = true;
      consumeHeldItem(pokemon, { isBerry: true });
      return [
        emitItemActivated(pokemon, HeldItemId.MicleBerry),
        {
          type: BattleEventType.HeldItemConsumed,
          pokemonId: pokemon.id,
          itemId: HeldItemId.MicleBerry,
        },
      ];
    },
  },

  // Balle Fer : Vitesse ÷2 (gain de CT) et porteur au sol (`isEffectivelyGrounded`, core).
  { id: HeldItemId.IronBall, onCtGainModify: () => HALVED_CT_MOD },

  // Encens Plein et Ralentiqueue : pas de priorité sur la grille, « agit en dernier » ralentit le gain de CT.
  { id: HeldItemId.FullIncense, actsLast: true, onCtGainModify: () => LAGGING_CT_MOD },
  { id: HeldItemId.LaggingTail, actsLast: true, onCtGainModify: () => LAGGING_CT_MOD },

  // Herbe Pouvoir : saute le tour de charge une fois (BattleEngine). Marqueur.
  { id: HeldItemId.PowerHerb },

  // Nœud Destin : renvoie l'attirance à sa source (`tryDestinyKnot`, core). Marqueur.
  { id: HeldItemId.DestinyKnot },

  // Piquants : 1/8 des PV max du porteur à la fin de son tour ; un attaquant au contact sans objet les prend.
  {
    id: HeldItemId.StickyBarb,
    onEndTurn: ({ pokemon }) => {
      // The engine only calls this on a living holder and emits the KO itself.
      const damage = Math.min(
        pokemon.currentHp,
        Math.max(1, Math.floor(pokemon.maxHp / STICKY_BARB_FRACTION)),
      );
      pokemon.currentHp -= damage;
      return [
        emitItemActivated(pokemon, HeldItemId.StickyBarb),
        {
          type: BattleEventType.DamageDealt,
          targetId: pokemon.id,
          amount: damage,
          effectiveness: 1,
        },
      ];
    },
    onAfterDamageReceived: ({ target, attacker, isContact }) => {
      if (!isContact || attacker.currentHp <= 0) {
        return { events: [], consumeItem: false };
      }
      const moved = stealHeldItem(attacker, target);
      return {
        events:
          moved === undefined
            ? []
            : [
                {
                  type: BattleEventType.HeldItemActivated,
                  pokemonId: target.id,
                  itemId: HeldItemId.StickyBarb,
                  targetIds: [attacker.id],
                },
              ],
        consumeItem: false,
      };
    },
  },

  // Plan 261 : Joyaux de la 5e génération (×1,3, comme Joyau Normal).
  gemItem(HeldItemId.FightingGem, PokemonType.Fighting),
  gemItem(HeldItemId.FlyingGem, PokemonType.Flying),
  gemItem(HeldItemId.PoisonGem, PokemonType.Poison),
  gemItem(HeldItemId.GroundGem, PokemonType.Ground),
  gemItem(HeldItemId.RockGem, PokemonType.Rock),
  gemItem(HeldItemId.BugGem, PokemonType.Bug),
  gemItem(HeldItemId.GhostGem, PokemonType.Ghost),
  gemItem(HeldItemId.SteelGem, PokemonType.Steel),
  gemItem(HeldItemId.FireGem, PokemonType.Fire),
  gemItem(HeldItemId.WaterGem, PokemonType.Water),
  gemItem(HeldItemId.GrassGem, PokemonType.Grass),
  gemItem(HeldItemId.ElectricGem, PokemonType.Electric),
  gemItem(HeldItemId.PsychicGem, PokemonType.Psychic),
  gemItem(HeldItemId.IceGem, PokemonType.Ice),
  gemItem(HeldItemId.DragonGem, PokemonType.Dragon),
  gemItem(HeldItemId.DarkGem, PokemonType.Dark),

  // Plan 262 : objets de la 6e génération.
  gemItem(HeldItemId.FairyGem, PokemonType.Fairy),
  categoryReactionBerry(HeldItemId.KeeBerry, Category.Physical, StatName.Defense),
  categoryReactionBerry(HeldItemId.MarangaBerry, Category.Special, StatName.SpDefense),

  // Plan 263 : objets de la 7e génération.
  {
    id: HeldItemId.AdrenalineOrb,
    onIntimidated: (pokemon) => {
      const raised = raiseHolderStat(pokemon, StatName.Speed);
      if (raised.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(pokemon, HeldItemId.AdrenalineOrb),
          ...raised,
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: pokemon.id,
            itemId: HeldItemId.AdrenalineOrb,
          },
        ],
        consumeItem: true,
      };
    },
  },

  // Plan 264 : objets de la 8e génération.
  {
    id: HeldItemId.BlunderPolicy,
    onMoveMissed: (pokemon) => {
      const raised = raiseHolderStat(pokemon, StatName.Speed, 2);
      if (raised.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(pokemon, HeldItemId.BlunderPolicy),
          ...raised,
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: pokemon.id,
            itemId: HeldItemId.BlunderPolicy,
          },
        ],
        consumeItem: true,
      };
    },
  },
  // Parapluie Solide (utility-umbrella): read by `damage-context`.
  { id: HeldItemId.UtilityUmbrella },

  // Plan 265 : objets de la 9e génération.
  // Énergie Booster (booster-energy): wakes Paléosynthèse and Charge Quantique while held, read by
  // `paradox-boost` (canon: consumed on activation).
  { id: HeldItemId.BoosterEnergy },

  // Point de Mire: the holder's types grant no immunity (`losesTypeImmunities`, core).
  { id: HeldItemId.RingTarget },

  // Sac Fuite, Feuille Copieuse: resolved by the engine once a move, a step or a turn is over
  // (`stat-change-items`, core).
  { id: HeldItemId.EjectPack, ejectsHolderOnStatDrop: true },
  { id: HeldItemId.MirrorHerb, copiesFoeStatRises: true },

  // Garde-Talent: read by id (`ability-shield`, core).
  { id: HeldItemId.AbilityShield },

  {
    id: HeldItemId.RoomService,
    onDistortion: (pokemon) => {
      const slowed = raiseHolderStat(pokemon, StatName.Speed, -1);
      if (slowed.length === 0) {
        return { events: [], consumeItem: false };
      }
      return {
        events: [
          emitItemActivated(pokemon, HeldItemId.RoomService),
          ...slowed,
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: pokemon.id,
            itemId: HeldItemId.RoomService,
          },
        ],
        consumeItem: true,
      };
    },
  },

  // Bracelet Macho and the Power items: only the halved Speed means something in a battle.
  ...[
    HeldItemId.MachoBrace,
    HeldItemId.PowerWeight,
    HeldItemId.PowerBracer,
    HeldItemId.PowerBelt,
    HeldItemId.PowerLens,
    HeldItemId.PowerBand,
    HeldItemId.PowerAnklet,
  ].map((id): HeldItemHandler => ({ id, onCtGainModify: () => HALVED_CT_MOD })),
];

export const itemHandlers: HeldItemHandler[] = baseItemHandlers
  .map(withFlingMetadata)
  .map(withNaturalGift);
