import type { GrowthRate, LevelUpMove } from "@pokemon-tactic/core";
import pokemonReference from "../../reference/pokemon.json";
import { KANTO_LEVEL_UP_LEARNSETS } from "./kanto-learnsets";

/** Ce que l'Aventure lit d'une espèce, et que le Stade de Combat ignore (plan 255). */
export interface AdventureSpecies {
  readonly id: string;
  readonly catchRate: number;
  readonly baseExperience: number;
  readonly growthRate: GrowthRate;
  readonly learnset: readonly LevelUpMove[];
}

interface ReferenceSpecies {
  id: string;
  catchRate: number;
  baseExperience: number;
  growthRate: GrowthRate;
  learnset: { levelUp: { level: number; move: string }[] };
}

let cache: Map<string, AdventureSpecies> | null = null;

export function adventureSpecies(id: string): AdventureSpecies {
  if (cache === null) {
    cache = new Map();
    for (const entry of pokemonReference as unknown as ReferenceSpecies[]) {
      cache.set(entry.id, {
        id: entry.id,
        catchRate: entry.catchRate,
        baseExperience: entry.baseExperience,
        growthRate: entry.growthRate,
        learnset:
          KANTO_LEVEL_UP_LEARNSETS[entry.id] ??
          entry.learnset.levelUp.map((move) => ({ level: move.level, moveId: move.move })),
      });
    }
  }
  const species = cache.get(id);
  if (species === undefined) {
    throw new Error(`Unknown species: ${id}`);
  }
  return species;
}
