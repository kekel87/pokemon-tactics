import { type AdventureTrainer, levelEvolutionOf, type Wanderer } from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { regionOf } from "./regions";
import type { StoryKey } from "./story-text";
import { facesPlayer, meets, pendingRival, villainCamp } from "./storyline";

/**
 * Les personnages posés sur la carte (plan 337), lus dans la sauvegarde sans jamais l'écrire : ceux qui se baladent
 * (`wanderers.ts` les déplace) et les méchants installés quelque part. Aucun n'arrête un trajet : on les voit, et on se bat si l'on s'arrête chez eux.
 */
export interface MapCharacter {
  readonly id: string;
  readonly node: string;
  /** Qui l'on voit et qui l'on affronte. */
  readonly trainers: readonly AdventureTrainer[];
  /** Pour qui n'est pas du lieu : le niveau où monte son meilleur Pokémon. */
  readonly level?: number;
  /** Ce qu'on lit quand Red s'arrête chez lui. */
  readonly line: StoryKey;
}

const WANDERING_PREFIX = "wandering-";

/** Les combats du premier rival contre ce joueur, dans l'ordre de la trame. */
function rivalBattles(save: AdventureSave): AdventureTrainer[] {
  const { trainers, story } = regionOf(save);
  return trainers.filter(
    (trainer) =>
      (trainer.kind === "rival" || trainer.kind === "champion") &&
      story.otherRivals?.[trainer.classId] === undefined &&
      facesPlayer(save, trainer),
  );
}

/** Le rang du dernier combat livré, -1 sans aucun. */
function lastFought(save: AdventureSave, battles: readonly AdventureTrainer[]): number {
  return battles.map(({ id }) => save.defeatedTrainers.includes(id)).lastIndexOf(true);
}

/** Son dernier combat de la trame ; `null` avant le premier qui suit le tutoriel : il ne se balade pas encore. */
export function lastRivalBattle(save: AdventureSave): AdventureTrainer | null {
  const battles = rivalBattles(save);
  const last = battles[lastFought(save, battles)];
  return last === undefined || last.id.startsWith(regionOf(save).story.tutorialTrainer)
    ? null
    : last;
}

/** Les nœuds où la trame lui donne rendez-vous après son dernier combat, le plus avancé d'abord. */
export function rivalMeetings(save: AdventureSave): string[] {
  const battles = rivalBattles(save);
  return battles
    .slice(lastFought(save, battles) + 1)
    .filter(({ id, nodeId }) =>
      regionOf(save).story.rivalStages.some(
        (stage) =>
          stage.nodeId === nodeId && id.startsWith(stage.trainerPrefix) && meets(save, stage.needs),
      ),
    )
    .map(({ nodeId }) => nodeId)
    .reverse();
}

/** Ce dresseur loin de son combat de la trame : son équipe montée jusqu'à `level`, évolutions comprises. */
export function awayFromStory(trainer: AdventureTrainer, level: number): AdventureTrainer {
  const { site: _, ...rest } = trainer;
  const gap = Math.max(0, level - topLevel(trainer));
  return {
    ...rest,
    id: `${WANDERING_PREFIX}${trainer.id}`,
    kind: "rival",
    team: trainer.team.map((member) => {
      const raised = { ...member, level: member.level + gap };
      for (
        let evolution = levelEvolutionOf(raised, raised.level);
        evolution !== undefined;
        evolution = levelEvolutionOf(raised, raised.level)
      ) {
        raised.species = evolution.to;
      }
      return raised;
    }),
  };
}

export function topLevel({ team }: AdventureTrainer): number {
  return Math.max(...team.map(({ level }) => level));
}

function wandererOnMap(save: AdventureSave, { id, line }: Wanderer<StoryKey>): MapCharacter[] {
  const place = save.wanderers?.places[id];
  if (place === undefined || place.node === null) {
    return [];
  }
  const { node, level = 0 } = place;
  const [meeting] = rivalMeetings(save).filter((nodeId) => nodeId === node);
  const trainer =
    meeting === undefined ? lastRivalBattle(save) : (pendingRival(save, meeting)?.trainer ?? null);
  return trainer === null ? [] : [{ id, node, trainers: [trainer], level, line }];
}

export function mapCharacters(save: AdventureSave): MapCharacter[] {
  const { wanderers = [], villains } = regionOf(save).story;
  const camp = villainCamp(save);
  return [
    ...(villains === undefined || camp === null
      ? []
      : [
          {
            id: camp.id,
            node: camp.nodeId,
            trainers: camp.trainers,
            line: camp.holds === undefined ? villains.line : villains.reason,
          },
        ]),
    ...wanderers.flatMap((wanderer) => wandererOnMap(save, wanderer)),
  ];
}

export function characterAt(save: AdventureSave, nodeId: string): MapCharacter | null {
  return mapCharacters(save).find(({ node }) => node === nodeId) ?? null;
}

/** Celui qu'on peut défier sur ce nœud ; pas un rival qui y attend son combat de la trame. */
export function challengerAt(save: AdventureSave, nodeId: string): MapCharacter | null {
  return pendingRival(save, nodeId) === null ? characterAt(save, nodeId) : null;
}

/** Le rival vient de se battre : il s'en va, et reviendra (`Wanderer.rest`). */
export function rivalLeaves(save: AdventureSave): void {
  const { wanderers } = save;
  const rival = regionOf(save).story.wanderers?.find(({ kind }) => kind === "rival");
  if (wanderers !== undefined && rival !== undefined) {
    wanderers.places[rival.id] = { node: null, since: wanderers.steps };
  }
}
