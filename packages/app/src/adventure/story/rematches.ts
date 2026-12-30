import { MAX_LEVEL, StatName } from "@pokemon-tactic/core";
import {
  type AdventureTrainer,
  type AdventureTrainerMember,
  type Legend,
  levelEvolutionOf,
} from "@pokemon-tactic/data";
import type { LegendChallenge } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import { ALL_REGIONS, regionOf } from "./regions";
import { facesPlayer } from "./storyline";

/** Revanches (plans 259 et 347) : la Ligue de la région gagnée, ceux qu'on a battus reviennent plus forts. */

const ROUTE_LEVEL_GAIN = 25;
const ROUTE_MIN_LEVEL = 40;
/** Au-dessus du meilleur Pokémon de Ligue déjà battu, toutes régions confondues. */
const MASTER_LEVEL_GAIN = 5;

/** Partis pour de bon à la fin de leur histoire : ils n'attendent personne. */
const GONE: ReadonlySet<string> = new Set([
  "leader-giovanni",
  "unova-elite-four-n",
  "unova-elite-four-ghetsis",
  "paldea-olim",
]);

const topLevelOf = ({ team }: AdventureTrainer): number =>
  Math.max(...team.map(({ level }) => level));

const isOfLeague = ({ kind }: AdventureTrainer): boolean =>
  kind === "elite-four" || kind === "champion";

/** Ceux dont la revanche se mesure à la Ligue : champions, Conseil, Maître, rivaux. */
const isMaster = (trainer: AdventureTrainer): boolean =>
  trainer.kind === "gym-leader" || trainer.kind === "rival" || isOfLeague(trainer);

/**
 * Un rival attend là où il a perdu pour la dernière fois ; monté jusqu'à la Ligue (Blue, N, Pepper),
 * c'est elle qui le garde.
 */
function isLastMeeting(save: AdventureSave, rival: AdventureTrainer): boolean {
  const meetings = regionOf(save).trainers.filter(({ name }) => name === rival.name);
  const lost = meetings.filter(
    (trainer) => save.defeatedTrainers.includes(trainer.id) && facesPlayer(save, trainer),
  );
  return (
    !meetings.some(isOfLeague) &&
    lost.every((trainer) => trainer === rival || topLevelOf(trainer) < topLevelOf(rival))
  );
}

/** Les dresseurs déjà battus qui attendent leur revanche ici. */
export function rematchTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  const { story, trainers } = regionOf(save);
  if (!hasFlag(save, story.championFlag)) {
    return [];
  }
  return trainers.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      (isMaster(trainer)
        ? !GONE.has(trainer.id) && facesPlayer(save, trainer)
        : trainer.kind === "route" && trainer.site === undefined) &&
      save.defeatedTrainers.includes(trainer.id) &&
      (trainer.kind !== "rival" || isLastMeeting(save, trainer)),
  );
}

/** Le niveau du plus fort Pokémon d'un champion ou d'un rival en revanche : il monte à chaque Ligue gagnée. */
function masterLevel(save: AdventureSave): number {
  const beaten = ALL_REGIONS.flatMap(({ trainers, story }) =>
    hasFlag(save, story.championFlag)
      ? trainers.filter(
          (trainer) => isOfLeague(trainer) && save.defeatedTrainers.includes(trainer.id),
        )
      : [],
  );
  return Math.max(0, ...beaten.map(topLevelOf)) + MASTER_LEVEL_GAIN;
}

/** Son équipe de revanche ; celle d'un champion ou d'un rival garde ses écarts de niveau et a fini de grandir. */
export function rematchTeam(
  save: AdventureSave,
  trainer: AdventureTrainer,
): AdventureTrainerMember[] {
  if (!isMaster(trainer)) {
    return trainer.team.map((member) => ({
      ...member,
      level: Math.min(MAX_LEVEL, Math.max(ROUTE_MIN_LEVEL, member.level + ROUTE_LEVEL_GAIN)),
    }));
  }
  const gain = Math.max(MASTER_LEVEL_GAIN, masterLevel(save) - topLevelOf(trainer));
  return trainer.team.map((member) => {
    const level = Math.min(MAX_LEVEL, member.level + gain);
    return { ...member, level, species: grownSpecies(member.species, level) };
  });
}

/** Seul contre toute une équipe, il lui faut de quoi tenir : l'aura d'un Pokémon Dominant. */
const LEGEND_BOOSTS = {
  [StatName.Defense]: 1,
  [StatName.SpDefense]: 1,
  [StatName.Speed]: 1,
} as const;

/** Un légendaire suit la meilleure Ligue battue, comme les revanches, et paie comme un Maître. */
export function legendChallenge(
  save: AdventureSave,
  legend: Legend,
): { level: number; challenge: LegendChallenge } {
  if (legend.plain) {
    return { level: legend.level, challenge: {} };
  }
  const rewards = regionOf(save)
    .trainers.filter(isOfLeague)
    .map(({ reward }) => reward);
  return {
    level: Math.min(MAX_LEVEL, Math.max(legend.level, masterLevel(save))),
    challenge: { boosts: LEGEND_BOOSTS, reward: Math.max(0, ...rewards) },
  };
}

function grownSpecies(species: string, level: number): string {
  const next = levelEvolutionOf({ species }, level)?.to;
  return next === undefined ? species : grownSpecies(next, level);
}
