import type { HeldItemId, Nature, PokemonGender, StatSpread } from "@pokemon-tactic/core";
import opSetsJson from "../../op-sets/op-sets.json" with { type: "json" };

/** What a build is for. The editor names each one: a role added here needs its label there. */
export const OpSetRole = {
  PhysicalSweeper: "physical-sweeper",
  SpecialSweeper: "special-sweeper",
  SpecialAttacker: "special-attacker",
  Wallbreaker: "wallbreaker",
  Tank: "tank",
  Support: "support",
  Pivot: "pivot",
  Stallbreaker: "stallbreaker",
  Lead: "lead",
} as const;
export type OpSetRole = (typeof OpSetRole)[keyof typeof OpSetRole];

export interface OpSet {
  id: string;
  pokemonId: string;
  name: string;
  role: OpSetRole;
  ability: string;
  heldItemId: HeldItemId | null;
  nature: Nature;
  moveIds: string[];
  statSpread: Partial<StatSpread>;
  gender: PokemonGender | "genderless" | null;
  source: string;
  sourceUrl?: string;
  notes?: string;
}

interface OpSetsFile {
  schemaVersion: number;
  sets: OpSet[];
}

const data = opSetsJson as unknown as OpSetsFile;

export function getAllOpSets(): readonly OpSet[] {
  return data.sets;
}

export function getOpSetsForPokemon(pokemonId: string): OpSet[] {
  return data.sets.filter((set) => set.pokemonId === pokemonId);
}
