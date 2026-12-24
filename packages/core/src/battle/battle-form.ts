import { BattleEventType } from "../enums/battle-event-type";
import type { Nature } from "../enums/nature";
import { StatName } from "../enums/stat-name";
import type { BattleEvent } from "../types/battle-event";
import type { BattleForm } from "../types/battle-form";
import type { PokemonDefinition } from "../types/pokemon-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { StatSpread } from "../types/stat-spread";
import { effectiveBaseSpeed } from "./effective-base-speed";
import { computeCombatStats } from "./stat-calculator";
import { computeMovement } from "./stat-modifier";

/** `ownAbilityId`: the talent that comes with the form, for the ones that change it. */
type FormTraits = Pick<PokemonDefinition, "id" | "baseStats" | "weight"> & {
  ownAbilityId?: string | undefined;
};

/** The forms of a combatant, the one it joins the battle in first. */
export function buildBattleForms(
  definitions: readonly FormTraits[],
  level: number,
  nature?: Nature,
  statSpread?: StatSpread,
): BattleForm[] {
  return definitions.map(({ id, baseStats, weight, ownAbilityId }) => ({
    definitionId: id,
    baseStats: { ...baseStats },
    combatStats: computeCombatStats(baseStats, level, nature, statSpread),
    weight,
    ...(ownAbilityId === undefined ? {} : { abilityId: ownAbilityId }),
  }));
}

/** Who it is whatever its form: the roster entry it joined the battle as. */
export function startingDefinitionId(pokemon: PokemonInstance): string {
  return pokemon.battleForms?.[0]?.definitionId ?? pokemon.definitionId;
}

/**
 * The only way a combatant changes form: types, stats and weight become those of `definitionId`, its
 * stages, ailment and item stay, and so does its HP unless the form has a different maximum (Zygarde:
 * the difference is added). As in the games, what a move had done to its types and stats goes
 * (Détrempage, Permuvitesse, Allègement). A form with a talent of its own (Mega Evolution) brings it,
 * whatever it had been given instead (Échange); Suc Digestif keeps weighing on the new one.
 *
 * Nothing happens to a Morphing copy, nor to a mon that does not have the form or is already in it.
 */
export function changeBattleForm(
  pokemon: PokemonInstance,
  definitionId: string | undefined,
  abilityId?: string,
): BattleEvent[] {
  const form = pokemon.battleForms?.find((known) => known.definitionId === definitionId);
  if (
    form === undefined ||
    form.definitionId === pokemon.definitionId ||
    pokemon.transformState !== undefined
  ) {
    return [];
  }
  const hpGap = form.combatStats.hp - pokemon.combatStats.hp;
  pokemon.definitionId = form.definitionId;
  pokemon.baseStats = form.baseStats;
  pokemon.combatStats = form.combatStats;
  pokemon.weight = form.weight;
  if (form.abilityId !== undefined) {
    pokemon.abilityId = form.abilityId;
    pokemon.abilityIdOverride = undefined;
    pokemon.abilityFirstTriggered = undefined;
    pokemon.abilityTurnCounter = undefined;
  }
  pokemon.typeOverride = undefined;
  pokemon.addedType = undefined;
  pokemon.attackStatOverride = undefined;
  pokemon.defenseStatOverride = undefined;
  pokemon.spAttackStatOverride = undefined;
  pokemon.spDefenseStatOverride = undefined;
  pokemon.speedStatOverride = undefined;
  pokemon.weightReduction = undefined;
  pokemon.derivedStats = {
    ...pokemon.derivedStats,
    movement: computeMovement(effectiveBaseSpeed(pokemon), pokemon.statStages[StatName.Speed]),
    initiative: form.combatStats.speed,
  };
  const announced: BattleEvent[] =
    abilityId === undefined
      ? []
      : [
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: pokemon.id,
            abilityId,
            targetIds: [pokemon.id],
          },
        ];
  if (hpGap === 0) {
    return [...announced, formChanged(pokemon)];
  }
  pokemon.maxHp += hpGap;
  if (pokemon.currentHp > 0) {
    pokemon.currentHp = Math.max(1, pokemon.currentHp + hpGap);
  }
  return [
    ...announced,
    { ...formChanged(pokemon), hp: { current: pokemon.currentHp, max: pokemon.maxHp } },
  ];
}

/** The species each talent or move turns: on anybody else it changes no form, however it got there. */
const TURNED_SPECIES: Readonly<Record<string, readonly string[]>> = {
  "zen-mode": ["darmanitan", "darmanitan-galar"],
  "power-construct": ["zygarde", "zygarde-10"],
  schooling: ["wishiwashi"],
  "shields-down": ["minior"],
  "stance-change": ["aegislash"],
  disguise: ["mimikyu"],
  "gulp-missile": ["cramorant"],
  "ice-face": ["eiscue"],
  "hunger-switch": ["morpeko"],
  "zero-to-hero": ["palafin"],
  "relic-song": ["meloetta"],
};

/** The forms `cause`, a talent or a move, may give `pokemon`, the starting one first; none to the wrong species. */
export function formsTurnedBy(cause: string, pokemon: PokemonInstance): readonly BattleForm[] {
  return TURNED_SPECIES[cause]?.includes(startingDefinitionId(pokemon)) === true
    ? (pokemon.battleForms ?? [])
    : [];
}

/** From its first form to its second, and back (Déclic Fringale, Chant Antique). */
export function turnBattleForm(pokemon: PokemonInstance, cause: string): BattleEvent[] {
  const [first, second] = formsTurnedBy(cause, pokemon);
  const next = pokemon.definitionId === first?.definitionId ? second : first;
  return changeBattleForm(pokemon, next?.definitionId);
}

/** A K.O. gives the mon back the form it joined the battle in. */
export function returnToStartingForm(pokemon: PokemonInstance): BattleEvent[] {
  return changeBattleForm(pokemon, pokemon.battleForms?.[0]?.definitionId).map((event) => ({
    ...event,
    isAfterKo: true,
  }));
}

/** Tells the screen how `pokemon` looks now. */
export function formChanged(
  pokemon: PokemonInstance,
): Extract<BattleEvent, { type: typeof BattleEventType.FormChanged }> {
  return {
    type: BattleEventType.FormChanged,
    pokemonId: pokemon.id,
    formId: pokemon.formId ?? pokemon.definitionId,
  };
}
