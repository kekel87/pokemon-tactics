import type { GrowthRate, LevelUpMove } from "@pokemon-tactic/core";
import adventureForms from "../../reference/adventure-forms.json";
import levelUpReference from "../../reference/level-up-moves.json";
import pokemonReference from "../../reference/pokemon.json";
import { POKEMON_INDEX } from "../loaders/reference-index";
import { tacticalOverrides } from "../overrides/tactical";

/** Ce que l'Aventure lit d'une espèce, et que le Stade de Combat ignore (plan 255). */
export interface AdventureSpecies {
  readonly id: string;
  readonly catchRate: number;
  readonly baseExperience: number;
  readonly growthRate: GrowthRate;
  /** Par niveau, dans la génération la plus récente de l'espèce ; 0 = appris en évoluant. */
  readonly learnset: readonly LevelUpMove[];
}

interface ReferenceSpecies {
  id: string;
  catchRate: number;
  baseExperience: number;
  growthRate: GrowthRate;
  forms: readonly { id: string }[];
}

interface ReferenceMove {
  readonly level: number;
  readonly move: string;
}

const levelUpMoves: Readonly<Record<string, readonly ReferenceMove[]>> = levelUpReference;

const formData: Readonly<
  Record<string, { baseExperience?: number; levelUp: readonly ReferenceMove[] }>
> = adventureForms;

/** Leur nom montre une mécanique que le jeu refuse (`decision-1224`) : personne ne les apprend en Aventure. */
const REFUSED_MOVES: ReadonlySet<string> = new Set(["dynamax-cannon"]);

/** Furie Dimension est dans la liste d'Hoopa, mais seul Hoopa Déchaîné sait la lancer. */
const isForAnother = (id: string, move: string): boolean =>
  (tacticalOverrides[move]?.requiresSpecies ?? id) !== id;

const learnsetOf = (id: string, moves: readonly ReferenceMove[]): LevelUpMove[] =>
  moves
    .filter(({ move }) => !(REFUSED_MOVES.has(move) || isForAnother(id, move)))
    .map(({ level, move }) => ({ level, moveId: move }));

let cache: Map<string, AdventureSpecies> | null = null;

export function adventureSpecies(id: string): AdventureSpecies {
  if (cache === null) {
    cache = new Map();
    for (const entry of pokemonReference as unknown as ReferenceSpecies[]) {
      const { catchRate, baseExperience, growthRate } = entry;
      const learnset = learnsetOf(entry.id, levelUpMoves[entry.id] ?? []);
      cache.set(entry.id, { id: entry.id, catchRate, baseExperience, growthRate, learnset });
      // Une forme se capture et grandit comme son espèce ; ses attaques sont les siennes (`build-adventure-forms`).
      for (const form of entry.forms) {
        const own = formData[form.id];
        cache.set(form.id, {
          id: form.id,
          catchRate,
          baseExperience: own?.baseExperience ?? baseExperience,
          growthRate,
          learnset: learnsetOf(form.id, own?.levelUp ?? levelUpMoves[entry.id] ?? []),
        });
      }
    }
  }
  const species = cache.get(id);
  if (species === undefined) {
    throw new Error(`Unknown species: ${id}`);
  }
  return species;
}

/**
 * Ce qu'un Pokémon a pu apprendre par niveau jusqu'à `level`, préévolutions comprises : une capacité une seule
 * fois, à son niveau le plus bas, dans l'ordre des niveaux.
 */
export function movesByLevel(id: string, level: number): readonly LevelUpMove[] {
  const learned = new Map<string, number>();
  const visited = new Set<string>();
  let current: string | null = id;
  while (current !== null && !visited.has(current)) {
    visited.add(current);
    for (const move of adventureSpecies(current).learnset) {
      if (move.level <= level) {
        learned.set(move.moveId, Math.min(move.level, learned.get(move.moveId) ?? move.level));
      }
    }
    current = POKEMON_INDEX.get(current)?.evolvesFrom ?? null;
  }
  return [...learned]
    .map(([moveId, learnedAt]) => ({ moveId, level: learnedAt }))
    .sort((first, second) => first.level - second.level);
}
