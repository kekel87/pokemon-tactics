import {
  experienceForLevel,
  type GrowthRate,
  levelForExperience,
  MAX_LEVEL,
} from "@pokemon-tactic/core";
import { AdventureRegionId, badgesOf, levelEvolutionOf } from "@pokemon-tactic/data";
import { ALL_REGIONS, regionBadgeCount, regionOf } from "../story/regions";
import type { WildFoe } from "./adventure-combat";
import type { AdventureSave } from "./adventure-save";

/**
 * La montée jusqu'au niveau 100 sur toutes les régions (decision-1358, decision-1401). Les données gardent les
 * niveaux des jeux ; l'ennemi se bat à celui que donnent les badges gagnés ailleurs, l'ordre des régions n'y
 * change rien. L'expérience gagnée reste entière : ce sont les niveaux qui coûtent de plus en plus cher.
 */

/**
 * Le niveau d'une équipe qui finit sa première, deuxième... dixième région, tel que les ennemis le supposent. Un peu
 * sous ce que l'équipe atteint vraiment (42, 55, 64, 72, 79, 85, 90, 94, 97, 100), réglé d'après le robot.
 */
export const REGION_END_LEVELS = [40, 53, 61, 69, 76, 82, 87, 91, 94, 97] as const;

/** À partir de `from`, chaque niveau demande `growth` fois plus que dans les jeux, en se cumulant. */
const PRICE = { from: -5, growth: 1.035 } as const;

/** Le niveau de l'équipe du robot quand elle gagnait la Ligue de cette région aux niveaux des jeux. */
const GAME_END_LEVEL: Readonly<Record<AdventureRegionId, number>> = {
  [AdventureRegionId.Kanto]: 69,
  [AdventureRegionId.Johto]: 67,
  [AdventureRegionId.Hoenn]: 75,
  [AdventureRegionId.Sinnoh]: 80,
  [AdventureRegionId.Unova]: 68,
  [AdventureRegionId.Kalos]: 81,
  [AdventureRegionId.Alola]: 73,
  [AdventureRegionId.Galar]: 69,
  [AdventureRegionId.Paldea]: 72,
};

const STARTER_LEVEL = 5;
/** Dans une région, du plus faible au Maître : leur part du niveau de l'équipe au début, puis à la fin. */
const WEAKEST_SHARE = 0.75;
export const MASTER_SHARE = 0.88;

/** Un Pokémon en retard gagne cette part en plus par niveau qui le sépare de l'équipe. */
const CATCH_UP_PER_LEVEL = 0.2;
/** Le coup de pouce ne fait pas prendre plus de niveaux que cela en un combat. */
const CATCH_UP_LEVELS_PER_BATTLE = 5;
/** Le niveau de l'équipe est celui de ses plus forts. */
const TEAM_CORE_SIZE = 3;

function badgesElsewhere(save: AdventureSave): number {
  return save.badges.length - regionBadgeCount(save);
}

/** Les autres régions finies ; une région commencée compte pour la part de ses badges. */
export function regionsDoneElsewhere(save: AdventureSave): number {
  return ALL_REGIONS.filter(({ id }) => id !== save.region).reduce((total, { story }) => {
    const badges = badgesOf(story);
    return total + badges.filter((badge) => save.badges.includes(badge)).length / badges.length;
  }, 0);
}

/** Le plus haut niveau de la Ligue qui sacre le Maître de la région, dans les données. */
export function regionMasterLevel(save: AdventureSave): number {
  const { story, trainers } = regionOf(save);
  const league = story.sites.find(({ reward }) => reward.flag === story.championFlag)?.id;
  return Math.max(
    ...trainers
      .filter(({ site }) => site === league)
      .flatMap(({ team }) => team.map(({ level }) => level)),
  );
}

/** Le niveau supposé d'une équipe qui a fini `done` régions, une au moins. */
function endLevel(done: number): number {
  const index = Math.floor(done) - 1;
  const from = REGION_END_LEVELS[index] ?? MAX_LEVEL;
  return from + ((REGION_END_LEVELS[index + 1] ?? MAX_LEVEL) - from) * (done % 1);
}

/** Le niveau où se bat un ennemi que les données placent à `level`. */
export function foeLevel(save: AdventureSave, level: number): number {
  if (badgesElsewhere(save) === 0) {
    const share = (level - STARTER_LEVEL) / (GAME_END_LEVEL[save.region] - STARTER_LEVEL);
    return share <= 0
      ? level
      : Math.round(STARTER_LEVEL + share * (REGION_END_LEVELS[0] - STARTER_LEVEL));
  }
  const done = Math.max(1, regionsDoneElsewhere(save));
  const weakest = endLevel(done) * WEAKEST_SHARE;
  const master = endLevel(done + 1) * MASTER_SHARE;
  const risen = weakest + ((master - weakest) * level) / regionMasterLevel(save);
  return Math.min(MAX_LEVEL, Math.round(risen));
}

/** Les jeux laissent parfois un dresseur sans faire évoluer les siens ; au-delà de ce retard, c'est voulu. */
const KEPT_YOUNG_LEVELS = 20;

/** La forme qu'un Pokémon des données a prise une fois monté à `level` ; les six Magicarpe de niveau 60 le restent. */
export function grownSpecies(foe: WildFoe, level: number): string {
  if (levelEvolutionOf(foe, foe.level - KEPT_YOUNG_LEVELS) !== undefined) {
    return foe.species;
  }
  const next = levelEvolutionOf(foe, level)?.to;
  return next === undefined ? foe.species : grownSpecies({ ...foe, species: next }, level);
}

/** Le Pokémon d'un dresseur tel qu'il se bat ; monté au-dessus des données, il a évolué. */
export function risenFoe<Foe extends WildFoe>(save: AdventureSave, foe: Foe): Foe {
  return raised(foe, foeLevel(save, foe.level));
}

/** Un sauvage garde son espèce à tout niveau, comme dans les jeux : évolué, son premier stade serait introuvable. */
export function risenWild(save: AdventureSave, foe: WildFoe): WildFoe {
  return { ...foe, level: foeLevel(save, foe.level) };
}

/** Le même en revanche : la région est finie, le Maître s'y bat au niveau de l'équipe et les autres suivent. */
export function risenRematchFoe<Foe extends WildFoe>(save: AdventureSave, foe: Foe): Foe {
  const master = foeLevel(save, regionMasterLevel(save));
  const catchingUp = endLevel(regionsDoneElsewhere(save) + 1) / master;
  return raised(foe, Math.min(MAX_LEVEL, Math.round(foeLevel(save, foe.level) * catchingUp)));
}

function raised<Foe extends WildFoe>(foe: Foe, level: number): Foe {
  const species = level > foe.level ? grownSpecies(foe, level) : foe.species;
  return { ...foe, species, level };
}

/** Le niveau d'un Pokémon offert : il suit les sauvages de la région, jamais au-dessus de celui des jeux. */
export function giftLevel(save: AdventureSave, level: number): number {
  return Math.min(level, foeLevel(save, level));
}

/** Combien de fois plus d'expérience que dans les jeux il faut pour quitter `level`. */
export function levelPrice(level: number): number {
  return PRICE.growth ** Math.max(0, level - PRICE.from);
}

/**
 * L'expérience totale après un gain. La partie garde les seuils des jeux : la même part du niveau y est
 * parcourue que si le niveau demandait `levelPrice` fois plus.
 */
export function experienceAfter(rate: GrowthRate, experience: number, gained: number): number {
  let total = experience;
  let left = gained;
  for (let level = levelForExperience(rate, total); level < MAX_LEVEL; level++) {
    const price = levelPrice(level);
    const next = experienceForLevel(rate, level + 1);
    if (left < (next - total) * price) {
      return total + Math.round(left / price);
    }
    left -= (next - total) * price;
    total = next;
  }
  return Math.round(total + left);
}

/** Le niveau de l'équipe : la moyenne de ses trois plus forts. */
export function teamLevel(team: readonly { readonly level: number }[]): number {
  const core = team
    .map(({ level }) => level)
    .sort((a, b) => b - a)
    .slice(0, TEAM_CORE_SIZE);
  return core.reduce((sum, level) => sum + level, 0) / Math.max(1, core.length);
}

/**
 * L'expérience totale après un gain, coup de pouce compris pour qui est sous `team`, le niveau de l'équipe avant
 * le combat : il gagne davantage, au prix des jeux. Le coup de pouce seul ne fait ni dépasser l'équipe ni sauter
 * plus de `CATCH_UP_LEVELS_PER_BATTLE` niveaux. Il attend la deuxième région : la première garde son rythme.
 */
export function experienceCatchingUp(
  save: AdventureSave,
  rate: GrowthRate,
  experience: number,
  gained: number,
  team: number,
): number {
  const normal = experienceAfter(rate, experience, gained);
  const level = levelForExperience(rate, experience);
  if (badgesElsewhere(save) === 0 || level >= team) {
    return normal;
  }
  const helped = Math.round(experience + gained * (1 + CATCH_UP_PER_LEVEL * (team - level)));
  const highest = Math.min(level + CATCH_UP_LEVELS_PER_BATTLE, Math.floor(team));
  return Math.max(normal, Math.min(experienceForLevel(rate, highest), helped));
}

/** Combien de fois son gain un Pokémon aidé a reçu : ce qu'il aurait fallu gagner sans aide pour monter autant. */
export function catchUpFactor(
  rate: GrowthRate,
  { before, after, gained }: { before: number; after: number; gained: number },
): number {
  let worth = 0;
  for (let level = levelForExperience(rate, before), from = before; from < after; level++) {
    const next = level < MAX_LEVEL ? experienceForLevel(rate, level + 1) : after;
    const to = Math.min(after, next);
    worth += (to - from) * levelPrice(level);
    from = to;
  }
  return gained > 0 ? worth / gained : 1;
}
