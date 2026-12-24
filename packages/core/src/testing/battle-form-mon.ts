import { BATTLE_FORMS, loadData } from "@pokemon-tactic/data";
import { buildBattleForms, changeBattleForm } from "../battle/battle-form";
import type { PokemonInstance } from "../types/pokemon-instance";
import { MockPokemon } from "./mock-pokemon";

type FormOptions = Partial<PokemonInstance> & { form?: string };

/**
 * What a species that changes form in battle owes to the roster: its forms, level 50 stats, full HP and
 * talent. `form` puts it straight into one of them. Mixes into the mons of `playMove`.
 */
export function battleFormTraits(
  startId: string,
  { form, ...overrides }: FormOptions = {},
): Partial<PokemonInstance> {
  const { pokemon, forms } = loadData();
  const definitions = [startId, ...(BATTLE_FORMS[startId] ?? [])].map((id) => {
    const definition = [...pokemon, ...forms].find((known) => known.id === id);
    if (definition === undefined) {
      throw new Error(`${id} is unknown`);
    }
    return definition;
  });
  const [start] = definitions;
  const battleForms = buildBattleForms(definitions, overrides.level ?? MockPokemon.base.level);
  const [stats] = battleForms;
  if (start === undefined || stats === undefined) {
    throw new Error(`${startId} has no form`);
  }
  const mon = MockPokemon.fresh(MockPokemon.base, {
    ...stats,
    maxHp: stats.combatStats.hp,
    currentHp: stats.combatStats.hp,
    battleForms,
  });
  changeBattleForm(mon, form);
  return {
    definitionId: mon.definitionId,
    baseStats: mon.baseStats,
    combatStats: mon.combatStats,
    derivedStats: mon.derivedStats,
    weight: mon.weight,
    maxHp: mon.maxHp,
    currentHp: mon.currentHp,
    battleForms,
    abilityId: start.abilityId,
    ...overrides,
  };
}

/** The same, as a whole mon. */
export function battleFormMon(startId: string, options: FormOptions = {}): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, battleFormTraits(startId, options));
}
