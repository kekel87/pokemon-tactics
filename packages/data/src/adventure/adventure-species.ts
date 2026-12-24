import type { GrowthRate, LevelUpMove } from "@pokemon-tactic/core";
import levelUpReference from "../../reference/level-up-moves.json";
import pokemonReference from "../../reference/pokemon.json";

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
}

const levelUpMoves: Readonly<Record<string, readonly { level: number; move: string }[]>> =
  levelUpReference;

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
        learnset: (levelUpMoves[entry.id] ?? []).map(({ level, move }) => ({
          level,
          moveId: move,
        })),
      });
    }
  }
  const species = cache.get(id);
  if (species === undefined) {
    throw new Error(`Unknown species: ${id}`);
  }
  return species;
}
