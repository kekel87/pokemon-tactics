import type {
  LocalizedText,
  MoveDefinition,
  PokemonDefinition,
  PokemonType,
} from "@pokemon-tactic/core";
import { AbilityHandlerRegistry, type HeldItemHandlerRegistry } from "@pokemon-tactic/core";
import abilitiesReference from "../reference/abilities.json";
import itemsReference from "../reference/items.json";
import movesReference from "../reference/moves.json";
import { abilityHandlers } from "./abilities/ability-definitions";
import { deepFreeze } from "./deep-freeze";
import type { ReferenceLocalizedText } from "./i18n/localized-text";
import { itemHandlers } from "./items/item-definitions";
import { buildItemRegistry } from "./items/load-items";
import { loadAbilitiesFromReference } from "./loaders/load-abilities";
import { loadMovesFromReference } from "./loaders/load-moves";
import { loadFormDefinitions, loadPokemonFromReference } from "./loaders/load-pokemon";
import { POKEMON_INDEX } from "./loaders/reference-index";
import type { ReferenceAbility, ReferenceMove } from "./loaders/reference-types";
import { deepMerge } from "./merge";
import { getOpSetsForPokemon } from "./op-sets/load-op-sets";
import { balanceOverrides } from "./overrides/balance-v1";
import { tacticalOverrides } from "./overrides/tactical";
import { BATTLE_FORMS } from "./playable/battle-forms";
import { HELD_ITEM_FORMS } from "./playable/held-item-forms";
import { MEGA_DEFINITIONS } from "./playable/mega-stones";
import { playablePokemon } from "./playable/playable-pokemon";

export interface GameData {
  pokemon: PokemonDefinition[];
  /** Held-item, battle and Mega forms (`giratina-origin`, `aegislash-blade`, `mawile-mega`): battle definitions, not roster entries. */
  forms: PokemonDefinition[];
  moves: MoveDefinition[];
  abilityRegistry: AbilityHandlerRegistry;
  itemRegistry: HeldItemHandlerRegistry;
}

let cachedGameData: GameData | null = null;

export function loadData(): GameData {
  if (cachedGameData !== null) {
    return cachedGameData;
  }
  const allMoveIds = new Set<string>(Object.keys(tacticalOverrides));

  const pokemon: PokemonDefinition[] = loadPokemonFromReference(POKEMON_INDEX, playablePokemon, {
    implementedMoveIds: allMoveIds,
    getOpSetMoveIds: (pokemonId) => getOpSetsForPokemon(pokemonId).flatMap((set) => set.moveIds),
  });

  const forms = loadFormDefinitions(POKEMON_INDEX, pokemon, [
    ...HELD_ITEM_FORMS.map(({ speciesId, formId }) => ({ baseId: speciesId, formId })),
    ...Object.entries(BATTLE_FORMS).flatMap(([baseId, formIds]) =>
      formIds.map((formId) => ({ baseId, formId })),
    ),
    ...MEGA_DEFINITIONS,
  ]);

  const baseMoves = loadMovesFromReference(
    movesReference as unknown as ReferenceMove[],
    allMoveIds,
  );

  const moves: MoveDefinition[] = baseMoves.map((base) => {
    const tactical = tacticalOverrides[base.id];
    if (!tactical) {
      throw new Error(`Missing tactical override for move: ${base.id}`);
    }
    const balance = balanceOverrides[base.id] ?? {};
    // A tactical override's `flags` must AUGMENT the reference flags, not replace them: a shallow
    // `{ ...base, ...tactical }` would drop reference flags like contact/protect/mirror whenever the
    // override declares its own (e.g. aerial-ace adding `slicing`). Merge the two flag sets instead.
    const mergedFlags =
      base.flags !== undefined || tactical.flags !== undefined
        ? { ...base.flags, ...tactical.flags }
        : undefined;
    const baseWithTactical = {
      ...base,
      ...tactical,
      ...(mergedFlags === undefined ? {} : { flags: mergedFlags }),
    };
    const merged = deepMerge(baseWithTactical, balance);
    const moveDefinition: MoveDefinition = {
      id: merged.id,
      name: merged.name,
      type: merged.type,
      category: merged.category,
      power: merged.power,
      accuracy: merged.accuracy,
      pp: merged.pp,
      targeting: merged.targeting,
      effects: merged.effects,
      ...(merged.recharge ? { recharge: true } : {}),
      ...(merged.isExplosion ? { isExplosion: true } : {}),
      ...(merged.stoppedByDamp ? { stoppedByDamp: true } : {}),
      ...(merged.selfKo ? { selfKo: true } : {}),
      ...(merged.selfKoOnConnect ? { selfKoOnConnect: true } : {}),
      ...(merged.hitsWholeField ? { hitsWholeField: true } : {}),
      ...(merged.priority === undefined ? {} : { priority: merged.priority }),
      ...(merged.aimsAtNoFoe ? { aimsAtNoFoe: true } : {}),
      ...(merged.ignoresHeight ? { ignoresHeight: true } : {}),
      ...(merged.flags ? { flags: merged.flags } : {}),
      ...(merged.effectTier ? { effectTier: merged.effectTier } : {}),
      ...(merged.ctCost === undefined ? {} : { ctCost: merged.ctCost }),
      ...(merged.bypassAccuracy ? { bypassAccuracy: true } : {}),
      ...(merged.bypassProtect ? { bypassProtect: true } : {}),
      ...(merged.weatherSetter ? { weatherSetter: merged.weatherSetter } : {}),
      ...(merged.weatherBoostedType ? { weatherBoostedType: true } : {}),
      ...(merged.twoTurnCharge ? { twoTurnCharge: true } : {}),
      ...(merged.chargeSkippedIn ? { chargeSkippedIn: merged.chargeSkippedIn } : {}),
      ...(merged.semiInvulnerableState
        ? { semiInvulnerableState: merged.semiInvulnerableState }
        : {}),
      ...(merged.disabledUnderGravity ? { disabledUnderGravity: true } : {}),
      ...(merged.chargeEffects ? { chargeEffects: merged.chargeEffects } : {}),
      ...(merged.critRatio === undefined ? {} : { critRatio: merged.critRatio }),
      ...(merged.alwaysCrit ? { alwaysCrit: true } : {}),
      ...(merged.ignoresDefensiveStages ? { ignoresDefensiveStages: true } : {}),
      ...(merged.targetsAlly ? { targetsAlly: true } : {}),
      ...(merged.targetsAllyOrSelf ? { targetsAllyOrSelf: true } : {}),
      ...(merged.splitsHits ? { splitsHits: true } : {}),
      ...(merged.targetsFaintedAlly ? { targetsFaintedAlly: true } : {}),
      ...(merged.dynamicPower ? { dynamicPower: merged.dynamicPower } : {}),
      ...(merged.ignoresBurnAttackDrop ? { ignoresBurnAttackDrop: true } : {}),
      ...(merged.attackStatSource ? { attackStatSource: merged.attackStatSource } : {}),
      ...(merged.ignoresAbilities ? { ignoresAbilities: true } : {}),
      ...(merged.physicalIfStronger ? { physicalIfStronger: true } : {}),
      ...(merged.hitsPhysicalDefense ? { hitsPhysicalDefense: true } : {}),
      ...(merged.picksBestCategory ? { picksBestCategory: true } : {}),
      ...(merged.typeEffectivenessOverride
        ? { typeEffectivenessOverride: merged.typeEffectivenessOverride }
        : {}),
      ...(merged.secondType ? { secondType: merged.secondType } : {}),
      ...(merged.hitsAirborne ? { hitsAirborne: true } : {}),
      ...(merged.perHitAccuracy ? { perHitAccuracy: true } : {}),
      ...(merged.crashOnMiss ? { crashOnMiss: merged.crashOnMiss } : {}),
      ...(merged.requiresAsleep ? { requiresAsleep: true } : {}),
      ...(merged.requiresAllOtherMovesUsed ? { requiresAllOtherMovesUsed: true } : {}),
      ...(merged.requiresTargetAsleep ? { requiresTargetAsleep: true } : {}),
      ...(merged.requiresUserType ? { requiresUserType: merged.requiresUserType } : {}),
      ...(merged.requiresSharedType ? { requiresSharedType: true } : {}),
      ...(merged.requiresWeather ? { requiresWeather: merged.requiresWeather } : {}),
      ...(merged.requiresSpecies ? { requiresSpecies: merged.requiresSpecies } : {}),
      ...(merged.requiresHeldBerry ? { requiresHeldBerry: true } : {}),
      ...(merged.fieldTerrainPowerBonus
        ? { fieldTerrainPowerBonus: merged.fieldTerrainPowerBonus }
        : {}),
      ...(merged.dashRangeBonusOnFieldTerrain
        ? { dashRangeBonusOnFieldTerrain: merged.dashRangeBonusOnFieldTerrain }
        : {}),
      ...(merged.fieldTerrainTargetingOverride
        ? { fieldTerrainTargetingOverride: merged.fieldTerrainTargetingOverride }
        : {}),
      ...(merged.fieldTerrainBoostedType ? { fieldTerrainBoostedType: true } : {}),
      ...(merged.naturePowerMorph ? { naturePowerMorph: true } : {}),
      ...(merged.callMove ? { callMove: merged.callMove } : {}),
      ...(merged.superEffectiveMultiplier
        ? { superEffectiveMultiplier: merged.superEffectiveMultiplier }
        : {}),
      ...(merged.sheerForceBoost ? { sheerForceBoost: true } : {}),
      ...(merged.knockOffBoost ? { knockOffBoost: true } : {}),
      ...(merged.typeFromUser ? { typeFromUser: true } : {}),
      ...(merged.typeFromHeldItem ? { typeFromHeldItem: merged.typeFromHeldItem } : {}),
      ...(merged.turnsUserForm ? { turnsUserForm: true } : {}),
      ...(merged.typeByUserForm ? { typeByUserForm: merged.typeByUserForm } : {}),
      ...(merged.requiresEatenBerry ? { requiresEatenBerry: true } : {}),
      ...(merged.requiresFlingableItem ? { requiresFlingableItem: true } : {}),
      ...(merged.isOhko ? { isOhko: true } : {}),
      ...(merged.ohkoIceAccuracyRule ? { ohkoIceAccuracyRule: true } : {}),
      ...(merged.ohkoIceImmunity ? { ohkoIceImmunity: true } : {}),
      ...(merged.lockIn ? { lockIn: merged.lockIn } : {}),
      ...(merged.uproarAura ? { uproarAura: true } : {}),
      ...(merged.firstActionOnly ? { firstActionOnly: true } : {}),
      ...(merged.failsUnlessTargetAggressive ? { failsUnlessTargetAggressive: true } : {}),
      ...(merged.damageFromLevel ? { damageFromLevel: true } : {}),
      ...(merged.requiresTargetItem ? { requiresTargetItem: true } : {}),
      ...(merged.requiresTargetFieldTerrain ? { requiresTargetFieldTerrain: true } : {}),
      ...(merged.boostOnKo ? { boostOnKo: merged.boostOnKo } : {}),
      ...(merged.failsWithoutStockpile ? { failsWithoutStockpile: true } : {}),
      ...(merged.chargeReaction ? { chargeReaction: merged.chargeReaction } : {}),
      ...(merged.cannotKo ? { cannotKo: true } : {}),
      ...(merged.respectsTypeImmunity ? { respectsTypeImmunity: true } : {}),
      ...(merged.pursuitBackstab ? { pursuitBackstab: true } : {}),
      ...(merged.targetingByCasterType
        ? { targetingByCasterType: merged.targetingByCasterType }
        : {}),
    };
    return moveDefinition;
  });

  const abilities = loadAbilitiesFromReference(
    abilitiesReference as unknown as ReferenceAbility[],
    abilityHandlers,
  );
  const abilityRegistry = new AbilityHandlerRegistry(abilities);

  const itemRegistry = buildItemRegistry(
    itemsReference as unknown as Array<{
      id: string;
      names: LocalizedText;
      shortDescription: ReferenceLocalizedText;
    }>,
    itemHandlers,
  );

  // Freeze the plain-data definitions (pokemon + moves) so a test in one worker can't mutate the
  // shared cache and poison another test's baseline. Registries hold handler functions, not data.
  deepFreeze(pokemon);
  deepFreeze(forms);
  deepFreeze(moves);
  cachedGameData = { pokemon, forms, moves, abilityRegistry, itemRegistry };
  return cachedGameData;
}

export function loadAllPokemonTypes(): Map<string, PokemonType[]> {
  const result = new Map<string, PokemonType[]>();
  for (const entry of POKEMON_INDEX.values()) {
    // `entry.types` is a direct reference into the shared JSON — freeze it so a type read/copy can't
    // mutate the singleton in place and poison another test (same invariant as the frozen defs).
    result.set(entry.id, deepFreeze(entry.types as PokemonType[]));
  }
  return result;
}
