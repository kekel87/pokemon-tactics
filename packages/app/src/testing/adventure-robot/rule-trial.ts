import { experienceForLevel, MAX_LEVEL, PlayerId } from "@pokemon-tactic/core";
import { adventureSpecies, LEVEL_EVOLUTIONS, type WildEncounterSlot } from "@pokemon-tactic/data";
import type { AdventureBattleOutcome, WildFoe } from "../../adventure/campaign/adventure-combat";
import {
  type AdventureSave,
  maxHpOf,
  type OwnedPokemon,
  startingMoves,
  trainerMoves,
} from "../../adventure/campaign/adventure-save";
import { obedienceCap } from "../../adventure/campaign/obedience";
import { regionBadgeCount, regionOf } from "../../adventure/story/regions";
import type { CombatSetup } from "../../app/screens";
import { combatInstanceIds } from "../../babylon/placement-flow";

/**
 * Des règles à l'essai pour la suite des régions (TACHE-6), appliquées par le robot entre la carte et le
 * combat : le jeu n'en connaît aucune. Rien n'est choisi, tout ce fichier peut partir d'un bloc.
 */

/**
 * Le Pokémon trop fort venu d'ailleurs : la règle du jeu (`kept`), toujours obéissant (`none`), ou obéissant
 * mais ramené, le temps du combat, au plafond de ses badges (`synced`) ou un peu au-dessus du meilleur
 * Pokémon du prochain Champion (`leader`).
 */
export const OBEDIENCE_TRIALS = ["kept", "none", "synced", "leader"] as const;
/**
 * Le niveau des ennemis d'après les badges déjà gagnés : celui du jeu, relevé d'autant pour tous
 * (`added`), resserré vers le niveau 100 (`squeezed`), ou au moins égal à un plancher (`floor`).
 */
export const FOE_TRIALS = ["canon", "added", "squeezed", "floor"] as const;

/** L'expérience que rapporte un ennemi relevé : celle de son nouveau niveau, ou de son niveau du jeu. */
export const EXPERIENCE_TRIALS = ["raised", "canon"] as const;

export interface RuleTrial {
  readonly obedience: (typeof OBEDIENCE_TRIALS)[number];
  readonly foes: (typeof FOE_TRIALS)[number];
  readonly experience: (typeof EXPERIENCE_TRIALS)[number];
  /** Le nouveau starter arrive au niveau que la formule donne aux ennemis du même niveau que lui. */
  readonly risenStarter: boolean;
}

export const NO_TRIAL: RuleTrial = {
  obedience: "kept",
  foes: "canon",
  experience: "raised",
  risenStarter: false,
};

const LEVELS_PER_BADGE = 5;
const BADGES_PER_REGION = 8;
const FLOOR_AFTER_ONE_REGION = 50;
const FLOOR_PER_BADGE = 2;
const LEVELS_ABOVE_LEADER = 5;

/** Sans badge d'une autre région, toujours le niveau du jeu : la première région ne change pas. */
export function trialLevel({ foes }: RuleTrial, save: AdventureSave, level: number): number {
  const elsewhere = save.badges.length - regionBadgeCount(save);
  if (elsewhere === 0 || foes === "canon") {
    return level;
  }
  if (foes === "added") {
    return Math.min(MAX_LEVEL, level + LEVELS_PER_BADGE * elsewhere);
  }
  if (foes === "squeezed") {
    return Math.round(level + ((MAX_LEVEL - level) * elsewhere) / (elsewhere + BADGES_PER_REGION));
  }
  const floor = FLOOR_AFTER_ONE_REGION + FLOOR_PER_BADGE * (save.badges.length - BADGES_PER_REGION);
  return Math.max(level, Math.min(MAX_LEVEL, floor));
}

/** La forme qu'une espèce a prise à ce niveau. */
function grownForm(species: string, level: number): string {
  const next = LEVEL_EVOLUTIONS.find((entry) => entry.from === species && level >= entry.level);
  return next === undefined ? species : grownForm(next.to, level);
}

export function trialEncounters(
  trial: RuleTrial,
  save: AdventureSave,
  encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>,
): Record<string, WildEncounterSlot[]> {
  return Object.fromEntries(
    Object.entries(encounters).map(([node, slots]) => [
      node,
      slots.map((slot) => ({
        ...slot,
        minLevel: trialLevel(trial, save, slot.minLevel),
        maxLevel: trialLevel(trial, save, slot.maxLevel),
      })),
    ]),
  );
}

/** Le même combat sous les règles à l'essai ; `save` est la partie à l'entrée du combat. */
export function underTrial(trial: RuleTrial, save: AdventureSave, setup: CombatSetup): CombatSetup {
  return withTrialFoes(trial, save, withTrialObedience(trial, save, setup));
}

function withTrialObedience(trial: RuleTrial, save: AdventureSave, setup: CombatSetup) {
  const { adventure } = setup;
  if (trial.obedience === "kept" || adventure === undefined) {
    return setup;
  }
  const { obedienceCaps, ...battle } = adventure.battle;
  const levels = { ...adventure.levels };
  const currentHp = { ...adventure.currentHp };
  if (trial.obedience !== "none") {
    const cap = trial.obedience === "leader" ? leaderCap(save) : obedienceCap(save);
    for (const [id, uid] of Object.entries(adventure.playerUids)) {
      const pokemon = save.team.find((entry) => entry.uid === uid);
      if (pokemon !== undefined && pokemon.origin !== save.region && pokemon.level > cap) {
        levels[id] = cap;
        currentHp[id] = rescaledHp(
          pokemon.currentHp / maxHpOf(pokemon),
          maxHpOf({ ...pokemon, level: cap }),
        );
      }
    }
  }
  return { ...setup, adventure: { ...adventure, battle, levels, currentHp } };
}

/** D'après le prochain Champion de la région, puis le plus fort de sa Ligue. */
function leaderCap(save: AdventureSave): number {
  const { story, trainers } = regionOf(save);
  const next = Object.entries(story.badgeOfLeader).find(
    ([, badge]) => !save.badges.includes(badge),
  )?.[0];
  const levels = trainers
    .filter(({ id, kind }) =>
      next === undefined ? kind === "elite-four" || kind === "champion" : id === next,
    )
    .flatMap(({ team }) => team.map(({ level }) => level));
  return Math.max(...levels) + LEVELS_ABOVE_LEADER;
}

function rescaledHp(ratio: number, maxHp: number): number {
  return Math.min(maxHp, Math.ceil(ratio * maxHp));
}

/** Le combat à l'essai et celui que le jeu aurait joué. */
export interface TrialSetups {
  readonly played: CombatSetup;
  readonly game: CombatSetup;
}

/** Le résultat rendu à la partie : PV à l'échelle du vrai niveau, et expérience selon la règle à l'essai. */
export function trialOutcome(
  trial: RuleTrial,
  save: AdventureSave,
  setups: TrialSetups,
  outcome: AdventureBattleOutcome,
): AdventureBattleOutcome {
  return restoreHp(save, setups.played, {
    ...outcome,
    defeated:
      trial.experience === "canon" ? gameLevelsOf(setups, outcome.defeated) : outcome.defeated,
  });
}

/** Les mêmes ennemis battus, avec l'espèce et le niveau que le jeu leur donnait. */
function gameLevelsOf({ played, game }: TrialSetups, defeated: readonly WildFoe[]): WildFoe[] {
  const foesOf = ({ teams, adventure }: CombatSetup): WildFoe[] => {
    const definitions =
      teams.find(({ playerId }) => playerId === PlayerId.Player2)?.pokemonDefinitionIds ?? [];
    return combatInstanceIds(1, definitions).map((id, index) => ({
      species: definitions[index] ?? "",
      level: adventure?.levels[id] ?? 1,
    }));
  };
  const left = foesOf(played).map((foe, index) => ({ foe, original: foesOf(game)[index] ?? foe }));
  return defeated.map((beaten) => {
    const index = left.findIndex(
      ({ foe }) => foe.species === beaten.species && foe.level === beaten.level,
    );
    return left.splice(index, index < 0 ? 0 : 1)[0]?.original ?? beaten;
  });
}

/** Les PV de fin d'un Pokémon ramené plus bas, rendus à l'échelle de son vrai niveau. */
function restoreHp(
  save: AdventureSave,
  setup: CombatSetup,
  outcome: AdventureBattleOutcome,
): AdventureBattleOutcome {
  const { adventure } = setup;
  if (adventure === undefined) {
    return outcome;
  }
  const playerHp = { ...outcome.playerHp };
  for (const [id, uid] of Object.entries(adventure.playerUids)) {
    const pokemon = save.team.find((entry) => entry.uid === uid);
    const level = adventure.levels[id];
    const hp = playerHp[uid];
    if (
      pokemon !== undefined &&
      level !== undefined &&
      level !== pokemon.level &&
      hp !== undefined
    ) {
      playerHp[uid] = rescaledHp(hp / maxHpOf({ ...pokemon, level }), maxHpOf(pokemon));
    }
  }
  return { ...outcome, playerHp };
}

function withTrialFoes(trial: RuleTrial, save: AdventureSave, setup: CombatSetup): CombatSetup {
  const { adventure } = setup;
  const foeTeam = setup.teams.find(({ playerId }) => playerId === PlayerId.Player2);
  if (trial.foes === "canon" || adventure === undefined || foeTeam === undefined) {
    return setup;
  }
  const before = combatInstanceIds(1, foeTeam.pokemonDefinitionIds);
  const levelOf = (id: string) => trialLevel(trial, save, adventure.levels[id] ?? 1);
  if (before.every((id) => levelOf(id) === adventure.levels[id])) {
    return setup;
  }
  const definitions = foeTeam.pokemonDefinitionIds.map((definition, index) => {
    const id = before[index] ?? "";
    return adventure.trainerIds.includes(id) ? definition : grownForm(definition, levelOf(id));
  });
  const renamed = new Map(
    combatInstanceIds(1, definitions).map((id, index) => [before[index] ?? "", id]),
  );
  const rename = (id: string): string => renamed.get(id) ?? id;
  const renameKeys = <Value>(record: Readonly<Record<string, Value>>): Record<string, Value> =>
    Object.fromEntries(Object.entries(record).map(([id, value]) => [rename(id), value]));
  const levels = renameKeys(adventure.levels);
  const moves = renameKeys(adventure.moves);
  const catchRates = renameKeys(adventure.catchRates);
  before.forEach((oldId, index) => {
    const id = rename(oldId);
    const level = levelOf(oldId);
    levels[id] = level;
    const species = definitions[index];
    if (species !== undefined && !adventure.trainerIds.includes(oldId)) {
      const wild = adventure.encounter.kind === "wild";
      moves[id] = (wild ? startingMoves : trainerMoves)(species, level);
      if (wild) {
        catchRates[id] = adventureSpecies(species).catchRate;
      }
    }
  });
  return {
    ...setup,
    teams: setup.teams.map((team) =>
      team === foeTeam ? { ...team, pokemonDefinitionIds: definitions } : team,
    ),
    adventure: {
      ...adventure,
      levels,
      moves,
      catchRates,
      natures: renameKeys(adventure.natures),
      trainerIds: adventure.trainerIds.map(rename),
      trainerNames: renameKeys(adventure.trainerNames),
      trainerPortraits: renameKeys(adventure.trainerPortraits),
    },
  };
}

/** Relève le starter reçu à l'arrivée au niveau que la formule donne à ses pareils. */
export function raiseStarter(trial: RuleTrial, save: AdventureSave, starter: OwnedPokemon): void {
  if (!trial.risenStarter) {
    return;
  }
  starter.level = trialLevel(trial, save, starter.level);
  starter.species = grownForm(starter.species, starter.level);
  starter.experience = experienceForLevel(
    adventureSpecies(starter.species).growthRate,
    starter.level,
  );
  starter.moveIds = startingMoves(starter.species, starter.level);
  starter.currentHp = maxHpOf(starter);
}
