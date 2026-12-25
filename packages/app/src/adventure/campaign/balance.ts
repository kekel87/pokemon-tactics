import { experienceYield } from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  adventureSpecies,
  badgesOf,
  LEVEL_EVOLUTIONS,
  type WildEncounterSlot,
} from "@pokemon-tactic/data";
import { ALL_REGIONS, regionBadgeCount, regionOf } from "../story/regions";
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
  /** Chaque région tient dans une bande étroite de niveaux, jusqu'à 100 dans la dernière ; remplace `foeRise`. */
  readonly band?: Band;
}

export interface Band {
  /** Où commence la seconde région : au niveau d'une équipe qui finit la première, ou au même pour toutes. */
  readonly start: "first-region" | number;
  /** De combien les plus faibles d'une région partent sous la bande. */
  readonly spread: number;
  /** De combien une équipe qui finit la région dépasse son Maître. */
  readonly lead: number;
  /** Un niveau de plus coûte `growth` fois le précédent... */
  readonly growth: number;
  /** ... à partir d'autant de niveaux sous le début de la bande. */
  readonly ease: number;
  /** La pente repart à chaque région (`band`), ou une fois pour toutes après la première (`fixed`). */
  readonly slope: "band" | "fixed";
}

export const BALANCES = {
  actuel: { disobedience: true, foeRise: 0, experience: "flat" },
  essai: { disobedience: false, foeRise: 1 / 2, experience: "flat" },
  "essai-ecart": { disobedience: false, foeRise: 1 / 2, experience: "gap" },
  "essai-doux": { disobedience: false, foeRise: 1 / 3, experience: "flat" },
  "essai-doux-ecart": { disobedience: false, foeRise: 1 / 3, experience: "gap" },
  "essai-pente": {
    disobedience: false,
    foeRise: 0,
    experience: "gap",
    band: { start: "first-region", spread: 30, lead: 15, growth: 1.5, ease: 2, slope: "band" },
  },
  "essai-pente-raide": {
    disobedience: false,
    foeRise: 0,
    experience: "gap",
    band: { start: "first-region", spread: 30, lead: 15, growth: 2, ease: 0, slope: "band" },
  },
  "essai-pente-unique": {
    disobedience: false,
    foeRise: 0,
    experience: "gap",
    band: { start: "first-region", spread: 30, lead: 15, growth: 1.25, ease: 0, slope: "fixed" },
  },
  "essai-pente-etroite": {
    disobedience: false,
    foeRise: 0,
    experience: "gap",
    band: { start: "first-region", spread: 6, lead: 3, growth: 1.5, ease: 5, slope: "band" },
  },
  "essai-pente-depart-fixe": {
    disobedience: false,
    foeRise: 0,
    experience: "gap",
    band: { start: 69, spread: 30, lead: 15, growth: 1.5, ease: 2, slope: "band" },
  },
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

const FIRST_POKEMON_UID = "mon-1";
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

/** Le niveau de l'équipe du robot quand il gagne la Ligue de cette région, jouée en premier. */
const FIRST_REGION_END: Readonly<Record<AdventureRegionId, number>> = {
  [AdventureRegionId.Kanto]: 69,
  [AdventureRegionId.Johto]: 67,
  [AdventureRegionId.Hoenn]: 75,
  [AdventureRegionId.Sinnoh]: 80,
  [AdventureRegionId.Unova]: 68,
  [AdventureRegionId.Kalos]: 81,
  [AdventureRegionId.Alola]: 73,
  [AdventureRegionId.Galar]: 69,
};
/** Paldea comprise. */
const PLANNED_REGIONS = 9;

/** Les autres régions finies ; une région commencée compte pour la part de ses badges. */
export function regionsDone(save: AdventureSave): number {
  return ALL_REGIONS.filter(({ id }) => id !== save.region).reduce((total, { story }) => {
    const badges = badgesOf(story);
    return total + badges.filter((badge) => save.badges.includes(badge)).length / badges.length;
  }, 0);
}

/** La première région jouée : celle d'où vient le tout premier Pokémon. */
function firstRegion(save: AdventureSave): AdventureRegionId {
  const first = [...save.team, ...save.box].find(({ uid }) => uid === FIRST_POKEMON_UID);
  return first?.origin ?? AdventureRegionId.Kanto;
}

/** Le niveau attendu de l'équipe après `done` régions. */
function expectedLevel(save: AdventureSave, { start }: Band, done: number): number {
  const first = start === "first-region" ? FIRST_REGION_END[firstRegion(save)] : start;
  return first + ((TOP_LEVEL - first) * (done - 1)) / (PLANNED_REGIONS - 1);
}

/** Le plus haut niveau de la Ligue qui sacre le Maître de la région. */
export function masterLevel(save: AdventureSave): number {
  const { story, trainers } = regionOf(save);
  const league = story.sites.find(({ reward }) => reward.flag === story.championFlag)?.id;
  return Math.max(
    ...trainers
      .filter(({ site }) => site === league)
      .flatMap(({ team }) => team.map(({ level }) => level)),
  );
}

/** L'ennemi garde dans la bande la place qu'il a dans sa région : l'ordre des régions n'y change rien. */
function bandLevel(save: AdventureSave, band: Band, level: number): number {
  const done = regionsDone(save);
  const region = Math.max(1, done);
  const low = expectedLevel(save, band, region) - band.spread;
  const high = expectedLevel(save, band, region + 1) - band.lead;
  const risen = low + ((high - low) * level) / masterLevel(save);
  return Math.min(TOP_LEVEL, Math.round(level + (risen - level) * Math.min(1, done)));
}

/** Par combien se divise l'expérience reçue : autant que si les niveaux coûtaient plus cher. */
export function experienceDivisor(save: AdventureSave, band: Band, ownLevel: number): number {
  const region = band.slope === "fixed" ? 1 : Math.max(1, regionsDone(save));
  const free = expectedLevel(save, band, region) - band.ease;
  return band.growth ** Math.max(0, ownLevel - free);
}

/** Le niveau d'un ennemi que le jeu place à `level`. */
export function foeLevel(save: AdventureSave, level: number): number {
  if (current.band !== undefined) {
    return badgesElsewhere(save) === 0 ? level : bandLevel(save, current.band, level);
  }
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
  const abroad = badgesElsewhere(save) > 0;
  const gap = current.experience === "gap" && abroad;
  const divisor =
    current.band !== undefined && abroad ? experienceDivisor(save, current.band, ownLevel) : 1;
  const total = foes.reduce((sum, { species, level }) => {
    const { baseExperience } = adventureSpecies(species);
    return (
      sum +
      (gap
        ? gapExperienceYield(baseExperience, level, ownLevel)
        : experienceYield(baseExperience, level, fromTrainer))
    );
  }, 0);
  return Math.round(total / divisor);
}
