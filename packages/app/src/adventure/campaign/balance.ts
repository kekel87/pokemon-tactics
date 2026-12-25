import { experienceYield } from "@pokemon-tactic/core";
import { adventureSpecies, LEVEL_EVOLUTIONS, type WildEncounterSlot } from "@pokemon-tactic/data";
import { regionBadgeCount, regionOf } from "../story/regions";
import type { WildFoe } from "./adventure-combat";
import type { AdventureSave } from "./adventure-save";

/**
 * Des règles d'équilibre à l'essai pour les régions suivantes (TACHE-6), choisies par `?equilibre=` ou par
 * le robot. Rien n'est tranché. Sans badge d'une autre région, elles ne changent rien.
 */
export interface Balance {
  /** Un Pokémon trop fort venu d'une autre région peut ignorer un ordre. */
  readonly disobedience: boolean;
  /** Part du chemin vers le niveau 100 que fait un ennemi après 8 badges gagnés ailleurs ; 0 : aucune. */
  readonly foeRise: number;
  /** `gap` : l'expérience des jeux récents, réduite pour qui dépasse l'adversaire. */
  readonly experience: "flat" | "gap";
}

export const BALANCES = {
  actuel: { disobedience: true, foeRise: 0, experience: "flat" },
  essai: { disobedience: false, foeRise: 1 / 2, experience: "flat" },
  "essai-ecart": { disobedience: false, foeRise: 1 / 2, experience: "gap" },
  "essai-doux": { disobedience: false, foeRise: 1 / 3, experience: "flat" },
  "essai-doux-ecart": { disobedience: false, foeRise: 1 / 3, experience: "gap" },
} as const satisfies Record<string, Balance>;

export type BalanceName = keyof typeof BALANCES;

export function isBalanceName(name: string): name is BalanceName {
  return Object.hasOwn(BALANCES, name);
}

let current: Balance = BALANCES.actuel;

export function useBalance(name: BalanceName): void {
  current = BALANCES[name];
}

export function currentBalance(): Balance {
  return current;
}

const BADGES_PER_REGION = 8;
const TOP_LEVEL = 100;

export function badgesElsewhere(save: AdventureSave): number {
  return save.badges.length - regionBadgeCount(save);
}

/**
 * La formule resserrée : chacun fait une part du chemin vers le niveau 100, `rise` après 8 badges ailleurs,
 * moins avant, davantage ensuite sans jamais l'atteindre.
 */
export function squeezedLevel(level: number, elsewhere: number, rise: number): number {
  const weight = elsewhere * rise;
  const share = weight / (weight + BADGES_PER_REGION * (1 - rise));
  return Math.round(level + (TOP_LEVEL - level) * share);
}

/** Le niveau d'un ennemi que le jeu place à `level`. */
export function foeLevel(save: AdventureSave, level: number): number {
  return squeezedLevel(level, badgesElsewhere(save), current.foeRise);
}

/** La forme qu'une espèce a prise à ce niveau. */
export function grownForm(species: string, level: number): string {
  const next = LEVEL_EVOLUTIONS.find((entry) => entry.from === species && level >= entry.level);
  return next === undefined ? species : grownForm(next.to, level);
}

/** L'ennemi tel qu'il se bat : relevé, il prend la forme de son nouveau niveau. */
export function risenFoe(save: AdventureSave, { species, level }: WildFoe): WildFoe {
  const risen = foeLevel(save, level);
  return risen === level
    ? { species, level }
    : { species: grownForm(species, risen), level: risen };
}

/** Les sauvages de la région, aux niveaux où ils se battent. */
export function risenEncounters(save: AdventureSave): Record<string, WildEncounterSlot[]> {
  return Object.fromEntries(
    Object.entries(regionOf(save).encounters).map(([node, slots]) => [
      node,
      slots.map((slot) => ({
        ...slot,
        minLevel: foeLevel(save, slot.minLevel),
        maxLevel: foeLevel(save, slot.maxLevel),
      })),
    ]),
  );
}

const GAP_EXPERIENCE_DIVISOR = 5;

/** La table des jeux : n puissance 2,5, à l'entier inférieur. */
const gapFactor = (size: number): number => Math.floor(size ** 2 * Math.sqrt(size));

/**
 * L'expérience depuis la septième génération, sans bonus de dresseur, lue dans pokeemerald-expansion
 * (`src/battle_script_commands.c`, `sExperienceScalingFactors`, réglages `GEN_LATEST`).
 */
export function gapExperienceYield(
  baseExperience: number,
  foeLevelValue: number,
  ownLevel: number,
): number {
  const raw = Math.floor((baseExperience * foeLevelValue) / GAP_EXPERIENCE_DIVISOR);
  return (
    Math.floor(
      (raw * gapFactor(2 * foeLevelValue + 10)) / gapFactor(foeLevelValue + ownLevel + 10),
    ) + 1
  );
}

/** Ce que des ennemis battus rapportent à un Pokémon de ce niveau. */
export function experienceFor(
  save: AdventureSave,
  foes: readonly WildFoe[],
  fromTrainer: boolean,
  ownLevel: number,
): number {
  const gap = current.experience === "gap" && badgesElsewhere(save) > 0;
  return foes.reduce((total, { species, level }) => {
    const { baseExperience } = adventureSpecies(species);
    return (
      total +
      (gap
        ? gapExperienceYield(baseExperience, level, ownLevel)
        : experienceYield(baseExperience, level, fromTrainer))
    );
  }, 0);
}
