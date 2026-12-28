import { Category } from "../enums/category";
import { FieldGlobalKind } from "../enums/field-global-kind";
import type { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { allyMoveBoostMultiplier } from "./ally-move-boost";
import { computeBrickBreakInteraction, computeScreenMultiplier } from "./aura-system";
import { batteryMultiplier } from "./battery-system";
import { areBerriesSuppressed } from "./berry-suppression";
import { withCircumstantialImmunity } from "./circumstantial-immunity";
import type { FieldGlobalDamageContext } from "./damage-calculator";
import { getEffectivePowerFloor } from "./dynamic-power-system";
import { withElectrifiedType } from "./electrified";
import { EXPOSED_DAMAGE_MULTIPLIER, isExposed } from "./exposed";
import {
  activeHeldItemId,
  isEffectivelyGrounded,
  isHeldItemSuppressed,
  isInFieldGlobalZone,
  losesTypeImmunities,
  waterSportMultiplier,
} from "./field-global-system";
import {
  getFieldTerrainAt,
  getFieldTerrainBpMultiplier,
  getFieldTerrainDamageMultiplier,
  getFieldTerrainMovePowerMultiplier,
  resolveFieldTerrainPulseMove,
} from "./field-terrain-system";
import { flowerGiftMultiplier } from "./flower-gift-system";
import { friendGuardMultiplier } from "./friend-guard-system";
import { grassPeltMultiplier } from "./grass-pelt";
import { HELPING_HAND_MULTIPLIER } from "./handlers/handle-helping-hand";
import { hitsDefense } from "./hits-defense";
import { crushesMinimized } from "./minimize-system";
import { hadronEngineMultiplier, paradoxBoostMultiplier } from "./paradox-boost";
import { plusMultiplier } from "./plus-system";
import { ruinMultiplier } from "./ruin-system";
import { supremeOverlordMultiplier } from "./supreme-overlord";
import { typeAuraMultiplier } from "./type-aura-system";
import {
  effectiveWeather,
  getWeatherAccuracyOverride,
  getWeatherBallBp,
  getWeatherBallType,
  getWeatherBpModifier,
  getWeatherDefenseStatBoost,
  thrivesInSun,
  weatherOfMoves,
  weatherUnder,
} from "./weather-system";

/**
 * Everything that shapes a hit besides the raw formula: the move after every morph, the weather /
 * screen / field multipliers, and the two multipliers the engine applies *after* the damage roll.
 *
 * Single source for both the real hit (`handle-damage.ts`) and the forecast
 * (`BattleEngine.estimateDamage`). They used to compute this twice, by hand, and had already drifted:
 * the estimate ignored Météore's weather morph, Lance-Soleil's rain penalty, the Chargeur volatile,
 * Coup d'Main and Garde Amie — so the previewed number, and every AI heuristic reading it, was wrong
 * whenever one of those was in play.
 */
export interface DamageContext {
  /** The move after Champlification, Météore's weather morph and the Chargeur doubling. */
  readonly resolvedMove: MoveDefinition;
  readonly activeWeather: Weather;
  readonly weatherBpMultiplier: number;
  readonly defenseWeatherMultiplier: number;
  readonly screenMultiplier: number;
  readonly brickBreakMultiplier: number;
  /** Brise Barrière: the caster whose screens this hit shatters, if any (the real hit removes them). */
  readonly brickBreakCasterId: string | null;
  readonly fieldTerrainBpMultiplier: number;
  readonly fieldTerrainDamageMultiplier: number;
  readonly targetAlreadyActed: boolean;
  readonly fieldGlobal: FieldGlobalDamageContext;
  /**
   * What the field and the abilities around do to the damage (Coup d'Main, Garde Amie, Fléaux, Plus,
   * type auras…), applied one by one AFTER the roll, never to the BP.
   */
  readonly postRollMultipliers: readonly number[];
}

/** Ball'Météo (weather-ball): the weather its user feels rewrites both its type and its base power. */
function resolveWeatherBallMove(move: MoveDefinition, activeWeather: Weather): MoveDefinition {
  if (!move.weatherBoostedType) {
    return move;
  }
  const type = getWeatherBallType(activeWeather);
  return {
    ...move,
    // A clear sky leaves it the type it came with (Déluge Plasmique).
    type: type === PokemonType.Normal ? move.type : type,
    power: getWeatherBallBp(activeWeather, move.power),
  };
}

const SOLAR_MOVE_IDS: ReadonlySet<string> = new Set(["solar-beam", "solar-blade"]);

const SOLAR_WEAKENING_WEATHER: ReadonlySet<Weather> = new Set<Weather>([
  Weather.Rain,
  Weather.Sandstorm,
  Weather.Snow,
]);

/**
 * Lance-Soleil (solar-beam) and Lame Solaire (solar-blade) are halved by any weather that hides the
 * sun; a Parapluie Solide keeps the rain, and the sun Hydrovapeur (hydro-steam) gains from, off its holder.
 */
function weatherBpFor(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
  activeWeather: Weather,
): number {
  const isUnderUmbrella = activeHeldItemId(state, attacker) === HeldItemId.UtilityUmbrella;
  if (thrivesInSun(move, activeWeather) && !isUnderUmbrella) {
    return 1.5;
  }
  const base = getWeatherBpModifier(move.type, activeWeather);
  const isWeakened =
    SOLAR_MOVE_IDS.has(move.id) &&
    SOLAR_WEAKENING_WEATHER.has(activeWeather) &&
    !(isUnderUmbrella && activeWeather === Weather.Rain);
  return isWeakened ? base * 0.5 : base;
}

/**
 * Le sous-ensemble de {@link DamageContext} qui ne dépend QUE du lanceur — donc calculable sans
 * cible (plan 192).
 *
 * Sert l'infobulle d'attaque, consultée au survol, avant tout choix de cible. Extrait de
 * {@link resolveDamageContext}, qui le consomme : c'est la même leçon que le commentaire de ce
 * fichier raconte déjà pour la prévision de dégâts — deux calculs séparés du même contexte avaient
 * dérivé, et l'infobulle serait le troisième si elle recalculait dans son coin.
 *
 * Ce qui est exclu, parce que ça exige une cible : efficacité de type, esquive, murs, défense
 * adverse, orientation, hauteur, Analyste.
 */
/**
 * Pourquoi la valeur effective d'un move diffère de sa fiche, du seul point de vue du lanceur.
 *
 * Produit ICI et pas dans la vue : le core a déjà tout sous la main (météo effective après talents,
 * champ sous le lanceur, volatiles), et le redériver côté présentation rouvrirait la porte à la
 * dérive que ce fichier existe pour fermer.
 */
export type CasterMoveCause =
  | { readonly kind: "weather"; readonly weather: Weather }
  | { readonly kind: "field-terrain"; readonly terrain: FieldTerrain }
  | { readonly kind: "water-sport" }
  | { readonly kind: "helping-hand" }
  | { readonly kind: "charge" }
  | { readonly kind: "ability"; readonly abilityId: string }
  | { readonly kind: "move-morph"; readonly resolvedMoveId: string };

export interface CasterMoveContext {
  /** Le move après Champlification, la morphe météo de Météore et le doublement du Chargeur. */
  readonly resolvedMove: MoveDefinition;
  readonly activeWeather: Weather;
  /** Multiplicateur de puissance dû à la météo (Lance-Soleil sous pluie inclus). */
  readonly weatherBpMultiplier: number;
  /**
   * Multiplicateur de puissance dû au champ sous le lanceur (`getFieldTerrainBpMultiplier`).
   *
   * N'inclut PAS `getFieldTerrainMovePowerMultiplier` : celui-là exige une cible et ses types, donc
   * il reste dans {@link DamageContext} et n'a rien à faire dans une infobulle sans cible.
   */
  readonly fieldTerrainBpMultiplier: number;
  /** Tourniquet sous le lanceur, sur une capacité Feu. */
  readonly waterSportMultiplier: number;
  /** Précision imposée par la météo (Blizzard sous Neige, Fatal-Foudre sous Pluie), sinon `undefined`. */
  readonly weatherAccuracyOverride: number | undefined;
  /** Coup d'Main posé sur le lanceur. */
  readonly helpingHandMultiplier: number;
  /** Le lanceur est brûlé ET ce move en subit la réduction (physique, hors Cran). */
  readonly burnHalvesDamage: boolean;
  /** Causes à nommer, dans l'ordre d'affichage. Vide quand la fiche vaut la réalité. */
  readonly causes: readonly CasterMoveCause[];
}

export function resolveCasterMoveContext(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
  attackerTypes: PokemonType[],
  abilityRegistry?: AbilityHandlerRegistry,
): CasterMoveContext {
  const activeWeather = weatherOfMoves(
    abilityRegistry?.getForPokemon(attacker),
    effectiveWeather(state, (pokemon) => {
      if (pokemon.currentHp <= 0) {
        return false;
      }
      return abilityRegistry?.getForPokemon(pokemon)?.suppressesWeatherEffects === true;
    }),
  );

  let resolvedMove = withElectrifiedType(
    attacker,
    resolveFieldTerrainPulseMove(
      state,
      attacker,
      attackerTypes,
      resolveWeatherBallMove(move, weatherUnder(activeHeldItemId(state, attacker), activeWeather)),
    ),
  );
  // Charge (B3): the user's next Electric move is doubled while the Chargeur volatile is held.
  const chargeDoubled =
    resolvedMove.type === PokemonType.Electric &&
    attacker.volatileStatuses.some((v) => v.type === StatusType.Charged);
  if (chargeDoubled) {
    resolvedMove = { ...resolvedMove, power: resolvedMove.power * 2 };
  }

  const causes: CasterMoveCause[] = [];
  if (resolvedMove.id !== move.id) {
    causes.push({ kind: "move-morph", resolvedMoveId: resolvedMove.id });
  }
  if (chargeDoubled) {
    causes.push({ kind: "charge" });
  }
  const weatherBp = weatherBpFor(state, attacker, resolvedMove, activeWeather);
  const weatherAccuracy = getWeatherAccuracyOverride(resolvedMove.id, activeWeather);
  if (weatherBp !== 1 || weatherAccuracy !== undefined) {
    causes.push({ kind: "weather", weather: activeWeather });
  }
  const fieldTerrainBp = getFieldTerrainBpMultiplier(state, attacker, attackerTypes, resolvedMove);
  const fieldTerrain = getFieldTerrainAt(state, attacker.position);
  if (fieldTerrainBp !== 1 && fieldTerrain !== null) {
    causes.push({ kind: "field-terrain", terrain: fieldTerrain });
  }
  const waterSport = waterSportMultiplier(state, resolvedMove.type, attacker.position);
  if (waterSport !== 1) {
    causes.push({ kind: "water-sport" });
  }
  const helpingHandMultiplier =
    attacker.helpingHand === true && getEffectivePowerFloor(resolvedMove) > 0
      ? HELPING_HAND_MULTIPLIER
      : 1;
  if (helpingHandMultiplier !== 1) {
    causes.push({ kind: "helping-hand" });
  }

  const isPhysical = resolvedMove.category === Category.Physical;
  // Cran (guts) : même détection que `damage-calculator.ts`, par id de talent.
  const gutsIgnoresBurn = abilityRegistry?.getForPokemon(attacker)?.id === "guts";

  return {
    resolvedMove,
    activeWeather,
    weatherBpMultiplier: weatherBp,
    fieldTerrainBpMultiplier: getFieldTerrainBpMultiplier(
      state,
      attacker,
      attackerTypes,
      resolvedMove,
    ),
    waterSportMultiplier: waterSport,
    weatherAccuracyOverride: getWeatherAccuracyOverride(resolvedMove.id, activeWeather),
    helpingHandMultiplier,
    causes,
    burnHalvesDamage:
      isPhysical &&
      !gutsIgnoresBurn &&
      resolvedMove.ignoresBurnAttackDrop !== true &&
      attacker.statusEffects.some((effect) => effect.type === StatusType.Burned),
  };
}

/**
 * Resolve the shared context for one attacker→target pair.
 *
 * `resolveDynamicPower` is deliberately NOT applied here: the real hit needs it per-hit (multi-hit
 * power overrides), and `BattleEngine.estimateDamage` applies it before adding the hits up.
 */
export function resolveDamageContext(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[],
  abilityRegistry?: AbilityHandlerRegistry,
): DamageContext {
  // Le volet indépendant de la cible vient de la MÊME fonction que l'infobulle d'attaque (plan 192) :
  // deux calculs séparés du même contexte avaient déjà dérivé une fois, cf. l'en-tête de ce fichier.
  const caster = resolveCasterMoveContext(state, attacker, move, attackerTypes, abilityRegistry);
  const { activeWeather } = caster;
  const resolvedMove = withCircumstantialImmunity(
    state,
    caster.resolvedMove,
    attackerTypes,
    target,
    defenderTypes,
  );

  const usesPhysicalDefense = hitsDefense(resolvedMove);
  const brickBreak = computeBrickBreakInteraction(state, target, resolvedMove);

  return {
    resolvedMove,
    activeWeather,
    // Parapluie Solide (utility-umbrella): sun and rain do not change the damage the holder takes,
    // but for the gain of Hydrovapeur, which comes from its user.
    weatherBpMultiplier:
      activeHeldItemId(state, target) === HeldItemId.UtilityUmbrella &&
      !(thrivesInSun(resolvedMove, activeWeather) && caster.weatherBpMultiplier > 1) &&
      (caster.activeWeather === Weather.Sun || caster.activeWeather === Weather.Rain)
        ? 1
        : caster.weatherBpMultiplier,
    defenseWeatherMultiplier: getWeatherDefenseStatBoost(
      defenderTypes,
      usesPhysicalDefense ? StatName.Defense : StatName.SpDefense,
      activeWeather,
    ),
    screenMultiplier: brickBreak.breakAuraCasterId
      ? 1.0
      : computeScreenMultiplier(state, attacker, target, resolvedMove),
    brickBreakMultiplier: brickBreak.multiplier,
    brickBreakCasterId: brickBreak.breakAuraCasterId ?? null,
    fieldTerrainBpMultiplier:
      caster.fieldTerrainBpMultiplier *
      // From or into the zone: a Fire user can't dodge it by standing outside.
      Math.min(
        caster.waterSportMultiplier,
        waterSportMultiplier(state, resolvedMove.type, target.position),
      ) *
      getFieldTerrainMovePowerMultiplier(
        state,
        attacker,
        attackerTypes,
        target,
        defenderTypes,
        resolvedMove,
      ),
    fieldTerrainDamageMultiplier: getFieldTerrainDamageMultiplier(
      state,
      target,
      defenderTypes,
      resolvedMove,
    ),
    // Analyste (analytic): the holder acts after the target when the target's last action is more
    // recent than the holder's.
    targetAlreadyActed: (target.lastActedAtAction ?? -1) > (attacker.lastActedAtAction ?? -1),
    fieldGlobal: {
      defenderGroundedByGravity: isEffectivelyGrounded(state, target),
      defenderImmunitiesNegated: losesTypeImmunities(state, target),
      defenderDefensesSwapped: isInFieldGlobalZone(
        state,
        target.position,
        FieldGlobalKind.WonderRoom,
      ),
      attackerItemSuppressed: isHeldItemSuppressed(state, attacker),
      defenderItemSuppressed: isHeldItemSuppressed(state, target),
      defenderBerriesSuppressed: areBerriesSuppressed(state, target),
    },
    postRollMultipliers: [
      caster.helpingHandMultiplier,
      friendGuardMultiplier(state, attacker, target, resolvedMove),
      crushesMinimized(resolvedMove, target) ? 2 : 1,
      isExposed(target) ? EXPOSED_DAMAGE_MULTIPLIER : 1,
      // Paléosynthèse, Charge Quantique, Moteur à Hadrons, Fléaux, Général Suprême: one stat change
      // read from the field.
      paradoxBoostMultiplier(state, attacker, target, resolvedMove, activeWeather) *
        hadronEngineMultiplier(state, attacker, resolvedMove) *
        ruinMultiplier(state, attacker, target, resolvedMove) *
        supremeOverlordMultiplier(state, attacker, resolvedMove),
      allyMoveBoostMultiplier(state, attacker, resolvedMove),
      batteryMultiplier(state, attacker, resolvedMove),
      plusMultiplier(state, attacker, resolvedMove),
      flowerGiftMultiplier(state, attacker, target, resolvedMove, activeWeather),
      typeAuraMultiplier(state, resolvedMove),
      grassPeltMultiplier(state, attacker, target, resolvedMove),
    ],
  };
}
