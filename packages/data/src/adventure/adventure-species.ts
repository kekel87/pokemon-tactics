import type { GrowthRate, LevelUpMove } from "@pokemon-tactic/core";
import adventureForms from "../../reference/adventure-forms.json";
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

const learnsetOf = (moves: readonly ReferenceMove[]): LevelUpMove[] =>
  moves
    .filter(({ move }) => !REFUSED_MOVES.has(move))
    .map(({ level, move }) => ({ level, moveId: move }));

let cache: Map<string, AdventureSpecies> | null = null;

export function adventureSpecies(id: string): AdventureSpecies {
  if (cache === null) {
    cache = new Map();
    for (const entry of pokemonReference as unknown as ReferenceSpecies[]) {
      const { catchRate, baseExperience, growthRate } = entry;
      const learnset = learnsetOf(levelUpMoves[entry.id] ?? []);
      cache.set(entry.id, { id: entry.id, catchRate, baseExperience, growthRate, learnset });
      // Une forme se capture et grandit comme son espèce ; ses attaques sont les siennes (`build-adventure-forms`).
      for (const form of entry.forms) {
        const own = formData[form.id];
        cache.set(form.id, {
          id: form.id,
          catchRate,
          baseExperience: own?.baseExperience ?? baseExperience,
          growthRate,
          learnset: own === undefined ? learnset : learnsetOf(own.levelUp),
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
