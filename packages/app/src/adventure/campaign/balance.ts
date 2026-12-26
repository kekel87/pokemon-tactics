import {
  experienceForLevel,
  experienceYield,
  type GrowthRate,
  levelForExperience,
  MAX_LEVEL,
} from "@pokemon-tactic/core";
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
  /** L'expérience gagnée reste entière : ce sont les niveaux qui coûtent de plus en plus cher. */
  readonly climb?: Climb;
  /** Après la première région, les Pokémon en retard sur l'équipe gagnent davantage. */
  readonly catchUp?: CatchUp;
}

export interface CatchUp {
  /** Part de gain en plus par niveau de retard sur les trois plus forts : 0,2 fait 3 fois le gain à 10 niveaux. */
  readonly bonusPerLevel: number;
  /** Le coup de pouce ne fait pas gagner plus de niveaux que cela en un combat. */
  readonly levelsPerBattle: number;
  /**
   * Sous le niveau de l'équipe, un niveau redemande l'expérience des jeux (`requirementFactor` ne compte
   * plus) : `either`, quand cela aide plus que le gain en plus ; `both`, avec lui.
   */
  readonly gamePrice?: "either" | "both";
}

export interface Climb {
  /**
   * À partir de ce niveau, chacun demande `growth` fois plus que dans les jeux, en se cumulant. Négatif :
   * même les premiers niveaux coûtent plus cher.
   */
  readonly from: number;
  readonly growth: number;
  /** Le niveau où finit la première région, ennemis abaissés d'autant ; `null` : elle ne change pas. */
  readonly firstEnd: number | null;
  /** Le niveau d'une équipe qui finit sa deuxième, troisième... neuvième région (calcul, puis robot). */
  readonly later: readonly number[];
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

const LOW_CLIMB = {
  from: -70,
  growth: 1.013,
  firstEnd: 37,
  later: [53, 65, 73, 79, 85, 91, 95, 99],
} as const satisfies Climb;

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
  "essai-cout": {
    disobedience: false,
    foeRise: 0,
    experience: "flat",
    climb: { from: 65, growth: 1.11, firstEnd: null, later: [84, 89, 91, 94, 95, 97, 98, 99] },
  },
  "essai-cout-bas": {
    disobedience: false,
    foeRise: 0,
    experience: "flat",
    climb: LOW_CLIMB,
  },
  "essai-cout-bas-pouce": {
    disobedience: false,
    foeRise: 0,
    experience: "flat",
    climb: LOW_CLIMB,
    catchUp: { bonusPerLevel: 0.2, levelsPerBattle: 5 },
  },
  "essai-cout-bas-pouce-doux": {
    disobedience: false,
    foeRise: 0,
    experience: "flat",
    climb: LOW_CLIMB,
    catchUp: { bonusPerLevel: 0.15, levelsPerBattle: 5 },
  },
  "essai-cout-bas-prix": {
    disobedience: false,
    foeRise: 0,
    experience: "flat",
    climb: LOW_CLIMB,
    catchUp: { bonusPerLevel: 0.2, levelsPerBattle: 5, gamePrice: "either" },
  },
  "essai-cout-bas-pouce-prix": {
    disobedience: false,
    foeRise: 0,
    experience: "flat",
    climb: LOW_CLIMB,
    catchUp: { bonusPerLevel: 0.2, levelsPerBattle: 5, gamePrice: "both" },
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
  [AdventureRegionId.Paldea]: 76,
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

const STARTER_LEVEL = 5;
/** Dans une région, du plus faible au Maître : leur part du niveau de l'équipe au début, puis à la fin. */
const WEAKEST_SHARE = 0.58;
const MASTER_SHARE = 0.8;

/** Le niveau d'une équipe qui a fini `done` régions. */
function climbedLevel(save: AdventureSave, { firstEnd, later }: Climb, done: number): number {
  const ends = [firstEnd ?? FIRST_REGION_END[firstRegion(save)], ...later];
  const index = Math.floor(done) - 1;
  const from = ends[index] ?? TOP_LEVEL;
  return from + ((ends[index + 1] ?? TOP_LEVEL) - from) * (done - Math.floor(done));
}

function climbFoeLevel(save: AdventureSave, climb: Climb, level: number): number {
  if (badgesElsewhere(save) === 0) {
    return climb.firstEnd === null || level <= STARTER_LEVEL
      ? level
      : Math.round(
          STARTER_LEVEL +
            ((level - STARTER_LEVEL) * (climb.firstEnd - STARTER_LEVEL)) /
              (FIRST_REGION_END[save.region] - STARTER_LEVEL),
        );
  }
  const done = Math.max(1, regionsDone(save));
  const low = climbedLevel(save, climb, done) * WEAKEST_SHARE;
  const high = climbedLevel(save, climb, done + 1) * MASTER_SHARE;
  return Math.min(TOP_LEVEL, Math.round(low + ((high - low) * level) / masterLevel(save)));
}

/** Combien de fois plus que dans les jeux il faut d'expérience pour quitter `level`. */
export function requirementFactor(save: AdventureSave, level: number): number {
  const { climb } = current;
  return climb === undefined || (climb.firstEnd === null && badgesElsewhere(save) === 0)
    ? 1
    : climb.growth ** Math.max(0, level - climb.from);
}

/**
 * L'expérience totale après un gain. La partie garde les seuils des jeux : la même part du niveau y est
 * parcourue que si le niveau demandait `requirementFactor` fois plus.
 */
export function experienceAfter(
  save: AdventureSave,
  rate: GrowthRate,
  experience: number,
  gained: number,
): number {
  let total = experience;
  let left = gained;
  for (let level = levelForExperience(rate, total); level < MAX_LEVEL; level++) {
    const factor = requirementFactor(save, level);
    const next = experienceForLevel(rate, level + 1);
    if (left < (next - total) * factor) {
      return total + Math.round(left / factor);
    }
    left -= (next - total) * factor;
    total = next;
  }
  return Math.round(total + left);
}

const CORE_SIZE = 3;

/** Le niveau de l'équipe : la moyenne de ses trois plus forts. */
export function teamLevel(team: readonly { readonly level: number }[]): number {
  const core = team
    .map(({ level }) => level)
    .sort((a, b) => b - a)
    .slice(0, CORE_SIZE);
  return core.reduce((sum, level) => sum + level, 0) / Math.max(1, core.length);
}

/**
 * L'expérience totale après un gain, coup de pouce compris pour qui est sous `reference`, le niveau de
 * l'équipe avant le combat. Jamais moins que le gain normal ; le coup de pouce seul ne fait ni dépasser
 * l'équipe ni sauter plus de `levelsPerBattle` niveaux.
 */
export function experienceCatchingUp(
  save: AdventureSave,
  rate: GrowthRate,
  experience: number,
  gained: number,
  reference: number,
): number {
  const normal = experienceAfter(save, rate, experience, gained);
  const { catchUp } = current;
  const level = levelForExperience(rate, experience);
  if (catchUp === undefined || badgesElsewhere(save) === 0 || level >= reference) {
    return normal;
  }
  const helped = gained * (1 + catchUp.bonusPerLevel * (reference - level));
  const highest = Math.min(level + catchUp.levelsPerBattle, Math.floor(reference));
  const reached =
    catchUp.gamePrice === "both"
      ? Math.round(experience + helped)
      : Math.max(
          experienceAfter(save, rate, experience, helped),
          catchUp.gamePrice === "either" ? experience + gained : 0,
        );
  return Math.max(normal, Math.min(experienceForLevel(rate, highest), reached));
}

/** Combien de fois son gain un Pokémon aidé a vraiment reçu : ce qu'il aurait fallu gagner sans aide pour monter autant. */
export function catchUpFactor(
  save: AdventureSave,
  rate: GrowthRate,
  { before, after, gained }: { before: number; after: number; gained: number },
): number {
  let worth = 0;
  for (let level = levelForExperience(rate, before), from = before; from < after; level++) {
    const next = level < MAX_LEVEL ? experienceForLevel(rate, level + 1) : after;
    const to = Math.min(after, next);
    worth += (to - from) * requirementFactor(save, level);
    from = to;
  }
  return gained > 0 ? worth / gained : 1;
}

/** Le niveau d'un ennemi que le jeu place à `level`. */
export function foeLevel(save: AdventureSave, level: number): number {
  if (current.climb !== undefined) {
    return climbFoeLevel(save, current.climb, level);
  }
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
