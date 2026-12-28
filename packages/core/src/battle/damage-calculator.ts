import { AttackStatSource } from "../enums/attack-stat-source";
import { Category } from "../enums/category";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType as StatusTypeEnum } from "../enums/status-type";
import { Weather } from "../enums/weather";
import type { DamageEstimate } from "../types/damage-estimate";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";
import { effectiveCritChance } from "./crit-chance";
import { resolveDynamicPower } from "./dynamic-power-system";
import { effectiveCombatStats } from "./effective-combat-stats";
import { bypassesGhostImmunity } from "./ghost-immunity-bypass";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { isHeldItemLocked } from "./held-item-lock";
import { hitsDefense } from "./hits-defense";
import { getEffectiveStat } from "./stat-modifier";
import { weatherUnder } from "./weather-system";

type TypeChart = Record<PokemonType, Record<PokemonType, number>>;

export interface DamageResult {
  damage: number;
  isCrit: boolean;
}

/**
 * Per-hit field-global modifiers resolved by the caller (which holds BattleState): Gravité grounding
 * (Ground hits a Flying defender), Zone Étrange (swap the defender's Def ↔ Sp.Def), and Zone Magique
 * (suppress the attacker's / defender's held-item effects). All default off.
 */
export interface FieldGlobalDamageContext {
  defenderGroundedByGravity?: boolean;
  /** Point de Mire: the defender's types grant no immunity. */
  defenderImmunitiesNegated?: boolean;
  defenderDefensesSwapped?: boolean;
  attackerItemSuppressed?: boolean;
  defenderItemSuppressed?: boolean;
  /** Tension: the defender cannot eat its berry, so a resist berry softens nothing. */
  defenderBerriesSuppressed?: boolean;
}

/**
 * The battle-wide modifiers a damage ESTIMATE must reproduce to match the hit that will actually
 * land: weather (BP and defence boosts), screens, Brise Barrière, and the field-global context.
 *
 * These used to be hardcoded to 1 in `estimateDamage`, so the forecast — and every AI heuristic
 * built on it — silently ignored the sun, the rain and Protection/Mur Lumière. Grouped as an options
 * object rather than seven more positional parameters.
 */
export interface EstimateCombatContext {
  weatherBpMultiplier?: number;
  defenseWeatherMultiplier?: number;
  screenMultiplier?: number;
  brickBreakMultiplier?: number;
  weather?: Weather;
  targetAlreadyActed?: boolean;
  fieldGlobal?: FieldGlobalDamageContext;
  /**
   * Coup d'Main ×1.5 / Garde Amie ×0.75 — the engine applies these to the damage AFTER the roll, so
   * the estimate scales its bounds the same way instead of ignoring them.
   */
  postRollMultipliers?: readonly number[];
}

/**
 * Selects the offensive stat (raw value + stage) for the damage formula.
 * Default: the user's Attack (physical) or Sp. Atk (special). `attackStatSource` overrides this:
 * `UserDefense` uses the user's Defense (body-press), `TargetAttack` the target's Attack (foul-play).
 */
function resolveAttackStat(
  move: MoveDefinition,
  attacker: PokemonInstance,
  defender: PokemonInstance,
  isPhysical: boolean,
): { stat: number; stage: number } {
  const attackerStats = effectiveCombatStats(attacker);
  const defenderStats = effectiveCombatStats(defender);
  switch (move.attackStatSource) {
    case AttackStatSource.UserDefense:
      return { stat: attackerStats.defense, stage: attacker.statStages.defense };
    case AttackStatSource.TargetAttack:
      return { stat: defenderStats.attack, stage: defender.statStages.attack };
    default:
      return isPhysical
        ? { stat: attackerStats.attack, stage: attacker.statStages.attack }
        : { stat: attackerStats.spAttack, stage: attacker.statStages.spAttack };
  }
}

export function calculateDamageWithCrit(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  typeChart: TypeChart,
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[],
  rollFactor?: number,
  random: RandomFn = () => Math.random(),
  heightModifier = 1.0,
  terrainModifier = 1.0,
  facingModifier = 1.0,
  abilityRegistry?: AbilityHandlerRegistry,
  itemRegistry?: HeldItemHandlerRegistry,
  weatherBpMultiplier = 1.0,
  defenseWeatherMultiplier = 1.0,
  screenMultiplier = 1.0,
  brickBreakMultiplier = 1.0,
  fieldTerrainBpMultiplier = 1.0,
  fieldTerrainDamageMultiplier = 1.0,
  weather: Weather = Weather.None,
  targetAlreadyActed = false,
  fieldGlobal: FieldGlobalDamageContext = {},
): DamageResult {
  if (move.category === Category.Status || move.power === 0) {
    return { damage: 0, isCrit: false };
  }

  const attackerAbility = abilityRegistry?.getForPokemon(attacker);
  // Brise Moule (attacker) ignores the defender's breakable abilities (Isograisse, Filtre,
  // Multiécaille, Armurbaston/Coque Armure crit-block, …) during this hit.
  const defenderAbility = resolveDefensiveAbility(abilityRegistry, defender, attacker, move);

  const scrappyGhostBypass = bypassesGhostImmunity(attackerAbility?.id, defender);

  const effectiveness = getMoveMatchup(
    move,
    defenderTypes,
    typeChart,
    scrappyGhostBypass,
    fieldGlobal.defenderGroundedByGravity === true,
    fieldGlobal.defenderImmunitiesNegated === true,
  );
  if (effectiveness === 0) {
    return { damage: 0, isCrit: false };
  }

  const isPhysical = move.category === Category.Physical;
  const { stat: attackStat, stage: attackStage } = resolveAttackStat(
    move,
    attacker,
    defender,
    isPhysical,
  );
  // Zone Étrange (wonder-room): a defender inside the zone swaps its Def ↔ Sp.Def bases. The stat
  // STAGE stays attached to its original slot (Gen 6+), so we flip which base the chosen stage reads
  // — i.e. flip the physical/special selection for the defensive stat only.
  const usesPhysicalDefense = hitsDefense(move);
  const readsPhysicalDefenseBase =
    fieldGlobal.defenderDefensesSwapped === true ? !usesPhysicalDefense : usesPhysicalDefense;
  const defenderStats = effectiveCombatStats(defender);
  const defenseStat = readsPhysicalDefenseBase ? defenderStats.defense : defenderStats.spDefense;
  const defenseStage = usesPhysicalDefense
    ? defender.statStages.defense
    : defender.statStages.spDefense;

  // Inconscient (unaware): the holder ignores the opponent's stat stages when computing damage.
  // Attacker's unaware ignores the defender's defensive stages; defender's unaware ignores the
  // attacker's offensive stages.
  const attackStageForCalc = defenderAbility?.id === "unaware" ? 0 : attackStage;
  // Dark Lariat (darkest-lariat): ignore the target's defensive stat stages (both signs).
  const defenseStageForCalc =
    move.ignoresDefensiveStages === true || attackerAbility?.id === "unaware" ? 0 : defenseStage;

  // Zone Magique (magic-room): a holder inside the zone has its held-item effects suppressed.
  const attackerItem = fieldGlobal.attackerItemSuppressed
    ? undefined
    : itemRegistry?.getForPokemon(attacker);

  // Yama Arashi (alwaysCrit) / Affilage (guaranteedCritArmed) force a crit; `preventsCrit` (Coque
  // Armure / Muscle Coque) still overrides — crit immunity wins.
  const critChance = effectiveCritChance(attacker, defender, move, attackerItem, abilityRegistry);
  // The two short-circuits are kept explicit rather than inferred from `critChance`, to preserve the
  // exact RNG consumption of the pre-extraction code: a crit-immune defender and a forced crit both
  // resolve WITHOUT drawing, while a stage-3 crit (chance 1.0 but not forced) still draws once — a
  // value of 1 alone cannot tell those two apart, and skipping that draw would desync seeded tests.
  const isCrit =
    critChance === 0
      ? false
      : move.alwaysCrit === true || attacker.guaranteedCritArmed === true || random() < critChance;

  // A critical hit ignores the stages that would soften it: the attacker's drops and the target's boosts.
  const critAttackStage = isCrit ? Math.max(0, attackStageForCalc) : attackStageForCalc;
  const critDefenseStage = isCrit ? Math.min(0, defenseStageForCalc) : defenseStageForCalc;
  let effectiveAttack = getEffectiveStat(attackStat, critAttackStage);

  const isBurned = attacker.statusEffects.some((s) => s.type === StatusTypeEnum.Burned);
  const gutsIgnoresBurn = attackerAbility?.id === "guts";
  if (isBurned && isPhysical && !gutsIgnoresBurn && !move.ignoresBurnAttackDrop) {
    effectiveAttack = Math.floor(effectiveAttack / 2);
  }
  const effectiveDefense = Math.floor(
    getEffectiveStat(defenseStat, critDefenseStage) * defenseWeatherMultiplier,
  );

  const adjustedPower = Math.max(
    1,
    Math.floor(move.power * weatherBpMultiplier * fieldTerrainBpMultiplier),
  );
  const baseDamage = Math.floor(
    (((2 * attacker.level) / 5 + 2) * adjustedPower * effectiveAttack) / effectiveDefense / 50 + 2,
  );

  const stab = getStab(move.type, attackerTypes, attackerAbility?.id);

  const roll = rollFactor ?? random() * 0.15 + 0.85;

  const attackerWeather = weatherUnder(
    fieldGlobal.attackerItemSuppressed ? undefined : attacker.heldItemId,
    weather,
  );
  const defenderWeather = weatherUnder(
    fieldGlobal.defenderItemSuppressed ? undefined : defender.heldItemId,
    weather,
  );
  const attackerAbilityMod =
    attackerAbility?.onDamageModify?.({
      self: attacker,
      opponent: defender,
      move,
      isAttacker: true,
      attackerTypes,
      defenderTypes,
      effectiveness,
      isCrit,
      weather,
      feltWeather: attackerWeather,
      targetAlreadyActed,
    }) ?? 1.0;

  const defenderAbilityMod =
    defenderAbility?.onDamageModify?.({
      self: defender,
      opponent: attacker,
      move,
      isAttacker: false,
      attackerTypes,
      defenderTypes,
      effectiveness,
      isCrit,
      weather,
      feltWeather: defenderWeather,
      targetAlreadyActed,
    }) ?? 1.0;

  const attackerItemMod =
    attackerItem?.onDamageModify?.({
      self: attacker,
      opponent: defender,
      move,
      isAttacker: true,
      attackerTypes,
      defenderTypes,
      effectiveness,
      isCrit,
      weather,
      feltWeather: attackerWeather,
      targetAlreadyActed,
    }) ?? 1.0;

  const heldByDefender = itemRegistry?.getForPokemon(defender);
  const defenderItem =
    fieldGlobal.defenderItemSuppressed ||
    (heldByDefender?.isBerry === true && fieldGlobal.defenderBerriesSuppressed)
      ? undefined
      : heldByDefender;
  const defenderItemMod =
    defenderItem?.onDamageModify?.({
      self: defender,
      opponent: attacker,
      move,
      isAttacker: false,
      attackerTypes,
      defenderTypes,
      effectiveness,
      isCrit,
      weather,
      feltWeather: defenderWeather,
      targetAlreadyActed,
    }) ?? 1.0;

  const critMod = isCrit ? 1.5 : 1.0;
  const effectiveScreenMultiplier = isCrit ? 1.0 : screenMultiplier;

  // Sabotage (knock-off): ×1.5 when the target carries a removable item. Glu keeps the item, not the bonus away.
  const knockOffMod =
    move.knockOffBoost === true &&
    defender.heldItemId !== undefined &&
    !isHeldItemLocked(defender.heldItemId, defender)
      ? 1.5
      : 1.0;

  // Torche (flash-fire): kept without the ability, hence not one of its hooks.
  const absorbedFireMod =
    attacker.hasAbsorbedFire === true && move.type === PokemonType.Fire ? 1.5 : 1.0;

  const superEffectiveMod = effectiveness > 1 ? (move.superEffectiveMultiplier ?? 1.0) : 1.0;

  const damage = Math.max(
    1,
    Math.floor(
      baseDamage *
        stab *
        effectiveness *
        roll *
        heightModifier *
        terrainModifier *
        facingModifier *
        attackerAbilityMod *
        defenderAbilityMod *
        attackerItemMod *
        defenderItemMod *
        critMod *
        effectiveScreenMultiplier *
        brickBreakMultiplier *
        knockOffMod *
        absorbedFireMod *
        superEffectiveMod *
        fieldTerrainDamageMultiplier,
    ),
  );

  return { damage, isCrit };
}

const NO_CRIT: RandomFn = () => 1;

export function calculateDamage(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  typeChart: TypeChart,
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[],
  rollFactor?: number,
  heightModifier = 1.0,
  terrainModifier = 1.0,
  facingModifier = 1.0,
  abilityRegistry?: AbilityHandlerRegistry,
  itemRegistry?: HeldItemHandlerRegistry,
  weatherBpMultiplier = 1.0,
  defenseWeatherMultiplier = 1.0,
  screenMultiplier = 1.0,
  brickBreakMultiplier = 1.0,
  fieldTerrainBpMultiplier = 1.0,
  fieldTerrainDamageMultiplier = 1.0,
  weather: Weather = Weather.None,
  targetAlreadyActed = false,
  fieldGlobal: FieldGlobalDamageContext = {},
): number {
  return calculateDamageWithCrit(
    attacker,
    defender,
    move,
    typeChart,
    attackerTypes,
    defenderTypes,
    rollFactor,
    NO_CRIT,
    heightModifier,
    terrainModifier,
    facingModifier,
    abilityRegistry,
    itemRegistry,
    weatherBpMultiplier,
    defenseWeatherMultiplier,
    screenMultiplier,
    brickBreakMultiplier,
    fieldTerrainBpMultiplier,
    fieldTerrainDamageMultiplier,
    weather,
    targetAlreadyActed,
    fieldGlobal,
  ).damage;
}

export function getTypeEffectiveness(
  moveType: PokemonType,
  defenderTypes: PokemonType[],
  typeChart: TypeChart,
  override?: { against: PokemonType; multiplier: number },
  scrappyGhostBypass = false,
  gravityGroundBypass = false,
  negatesImmunities = false,
): number {
  let multiplier = 1;
  const attackerRow = typeChart[moveType];
  if (!attackerRow) {
    return 1;
  }
  for (const defType of defenderTypes) {
    // Querelleur (scrappy): treat Ghost as neutral for Normal/Fighting moves (no immunity).
    if (
      scrappyGhostBypass &&
      defType === PokemonType.Ghost &&
      (moveType === PokemonType.Normal || moveType === PokemonType.Fighting)
    ) {
      continue;
    }
    // Gravité: a grounded defender loses its Flying-type immunity to Ground moves.
    if (gravityGroundBypass && defType === PokemonType.Flying && moveType === PokemonType.Ground) {
      continue;
    }
    if (override && defType === override.against) {
      multiplier *= override.multiplier;
      continue;
    }
    const value = attackerRow[defType];
    // Point de Mire: a type that would grant an immunity counts as neutral.
    if (value !== undefined && !(negatesImmunities && value === 0)) {
      multiplier *= value;
    }
  }
  return multiplier;
}

/** The chart as `move` bends it: its own exception, its second type, its reach into the air. */
export function getMoveMatchup(
  move: MoveDefinition,
  defenderTypes: PokemonType[],
  typeChart: TypeChart,
  bypassesGhost: boolean,
  isDefenderGrounded: boolean,
  losesImmunities = false,
): number {
  const reachesFlier =
    move.hitsAirborne === true &&
    move.type === PokemonType.Ground &&
    defenderTypes.includes(PokemonType.Flying);
  if (reachesFlier && !isDefenderGrounded) {
    return 1;
  }
  const own = getTypeEffectiveness(
    move.type,
    defenderTypes,
    typeChart,
    move.typeEffectivenessOverride,
    bypassesGhost,
    isDefenderGrounded,
    losesImmunities,
  );
  return move.secondType === undefined
    ? own
    : own *
        getTypeEffectiveness(
          move.secondType,
          defenderTypes,
          typeChart,
          undefined,
          false,
          false,
          losesImmunities,
        );
}

export function getStab(
  moveType: PokemonType,
  attackerTypes: PokemonType[],
  abilityId?: string,
): number {
  if (!attackerTypes.includes(moveType)) {
    return 1;
  }
  return abilityId === "adaptability" ? 2.0 : 1.5;
}

/** Mirrors the engine's post-roll rounding: floor, but never below 1 once the hit deals damage. */
/** Coup d'Main, Garde Amie, Plus and Don Floral, each rounding the damage down in turn. */
export function applyPostRoll(damage: number, multipliers: readonly number[]): number {
  return multipliers.reduce(
    (total, multiplier) =>
      multiplier === 1 || total <= 0 ? total : Math.max(1, Math.floor(total * multiplier)),
    damage,
  );
}

const ROLL_MIN = 0.85;
const ROLL_MAX = 1.0;

export function estimateDamage(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  typeChart: TypeChart,
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[],
  heightModifier = 1.0,
  terrainModifier = 1.0,
  facingModifier = 1.0,
  abilityRegistry?: AbilityHandlerRegistry,
  itemRegistry?: HeldItemHandlerRegistry,
  fieldTerrainBpMultiplier = 1.0,
  fieldTerrainDamageMultiplier = 1.0,
  combat: EstimateCombatContext = {},
): DamageEstimate {
  const {
    weatherBpMultiplier = 1.0,
    defenseWeatherMultiplier = 1.0,
    screenMultiplier = 1.0,
    brickBreakMultiplier = 1.0,
    weather = Weather.None,
    targetAlreadyActed = false,
    fieldGlobal = {},
    postRollMultipliers = [],
  } = combat;
  const resolvedMove = resolveDynamicPower(move, attacker, defender);
  const matchup = getMoveMatchup(
    resolvedMove,
    defenderTypes,
    typeChart,
    bypassesGhostImmunity(abilityRegistry?.getForPokemon(attacker)?.id, defender),
    fieldGlobal.defenderGroundedByGravity ?? false,
    fieldGlobal.defenderImmunitiesNegated ?? false,
  );
  // The other status moves ignore the chart: Rugissement lowers a Ghost type.
  const effectiveness =
    matchup === 0 && move.category === Category.Status && move.respectsTypeImmunity !== true
      ? 1
      : matchup;
  const min = calculateDamage(
    attacker,
    defender,
    resolvedMove,
    typeChart,
    attackerTypes,
    defenderTypes,
    ROLL_MIN,
    heightModifier,
    terrainModifier,
    facingModifier,
    abilityRegistry,
    itemRegistry,
    weatherBpMultiplier,
    defenseWeatherMultiplier,
    screenMultiplier,
    brickBreakMultiplier,
    fieldTerrainBpMultiplier,
    fieldTerrainDamageMultiplier,
    weather,
    targetAlreadyActed,
    fieldGlobal,
  );
  const max = calculateDamage(
    attacker,
    defender,
    resolvedMove,
    typeChart,
    attackerTypes,
    defenderTypes,
    ROLL_MAX,
    heightModifier,
    terrainModifier,
    facingModifier,
    abilityRegistry,
    itemRegistry,
    weatherBpMultiplier,
    defenseWeatherMultiplier,
    screenMultiplier,
    brickBreakMultiplier,
    fieldTerrainBpMultiplier,
    fieldTerrainDamageMultiplier,
    weather,
    targetAlreadyActed,
    fieldGlobal,
  );
  return {
    min: applyPostRoll(min, postRollMultipliers),
    max: applyPostRoll(max, postRollMultipliers),
    likely: applyPostRoll(max, postRollMultipliers),
    effectiveness,
    facingModifier,
    heightModifier,
    terrainModifier,
    weatherModifier: weatherBpMultiplier,
    screenModifier: screenMultiplier,
    resolvedMoveType: resolvedMove.type,
    resolvedPower: resolvedMove.power,
  };
}
