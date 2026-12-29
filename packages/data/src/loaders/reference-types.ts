import type { LocalizedText } from "@pokemon-tactic/core";
import type { ReferenceLocalizedText } from "../i18n/localized-text";

export interface ReferenceLearnsetEntry {
  level: number;
  move: string;
}

export interface ReferenceLearnset {
  levelUp: ReferenceLearnsetEntry[];
  tm: string[];
  tutor: string[];
}

export interface ReferenceAbilities {
  ability1: string | null;
  ability2: string | null;
  hidden: string | null;
  /** An ability of some individuals only (Synergie, Rassemblement, Tempo Perso de Rocabot). */
  special?: string;
}

export interface ReferencePokemon {
  dexNumber: number;
  id: string;
  generation: number;
  names: LocalizedText;
  types: string[];
  height: number;
  weight: number;
  baseStats: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };
  genderRatio: { male: number; female: number } | "genderless";
  abilities: ReferenceAbilities;
  learnset: ReferenceLearnset;
  evolvesFrom: string | null;
  flags: { isLegendary: boolean; isMythical: boolean };
  forms?: ReferencePokemonForm[];
}

/**
 * An alternate form nested under its species (`giratina-origin`, `rotom-wash`). The optional fields are
 * written for a form chosen in the team builder; read them through `reference-index.ts`, which falls back
 * to the species.
 */
export interface ReferencePokemonForm {
  id: string;
  /** Showdown's `forme`: `Wash`, `Alola`. */
  formName: string;
  types: string[];
  baseStats: ReferencePokemon["baseStats"];
  abilities: ReferenceAbilities;
  height: number;
  weight: number;
  names?: LocalizedText;
  genderRatio?: ReferencePokemon["genderRatio"];
  learnset?: ReferenceLearnset;
  evolvesFrom?: string;
  evolvesTo?: string[];
}

export interface ReferenceMove {
  id: string;
  names: LocalizedText;
  type: string;
  category: string;
  power: number | null;
  accuracy: number | null;
  pp: number;
  priority: number;
  target: string;
  /** Showdown's scale: 1 is an ordinary move, 2 a high crit rate. */
  critRatio: number;
  flags: Record<string, boolean>;
}

export interface ReferenceTypeChart {
  types: string[];
  effectiveness: Record<string, Record<string, number>>;
}

export interface ReferenceAbility {
  id: string;
  generation: number;
  names: LocalizedText;
  shortDescription: ReferenceLocalizedText;
  longDescription: ReferenceLocalizedText;
  flags: {
    breakable: boolean;
    ignorable: boolean;
    unsuppressable: boolean;
    uncopyable: boolean;
    inertOnCopy: boolean;
  };
}
