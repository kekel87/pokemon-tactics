import {
  type AdventureTrainer,
  legendFlag,
  levelEvolutionOf,
  type Wanderer,
  type WanderingLegend,
} from "@pokemon-tactic/data";
import type { WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag, setFlag } from "../campaign/adventure-store";
import { regionOf } from "./regions";
import type { StoryKey } from "./story-text";
import { facesPlayer, meets, pendingRival, starterOf, villainCamp } from "./storyline";

/**
 * Les personnages posés sur la carte (plan 337), lus dans la sauvegarde sans jamais l'écrire : ceux qui se baladent
 * (`wanderers.ts` les déplace) et les méchants installés quelque part. Aucun n'arrête un trajet : on les voit, et on se bat si l'on s'arrête chez eux.
 */
export type MapCharacter = MapTrainers | MapLegend;

export interface MapTrainers {
  readonly kind: "trainers";
  readonly id: string;
  readonly node: string;
  /** Qui l'on voit et qui l'on affronte. */
  readonly trainers: readonly AdventureTrainer[];
  /** Pour qui n'est pas du lieu : le niveau où monte son meilleur Pokémon. */
  readonly level?: number;
  /** Ce qu'on lit quand Red s'arrête chez lui. */
  readonly line: StoryKey;
}

/** Un légendaire en balade (plan 339) : Red ne se tient sur son étape qu'après l'avoir coincé. */
export interface MapLegend {
  readonly kind: "legend";
  readonly id: string;
  readonly node: string;
  readonly foe: WildFoe;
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

/** Le drapeau d'un légendaire en balade déjà annoncé à Red. */
export const announcedFlag = (species: string): string => `roaming:${species}`;

/** Le légendaire qui se balade en ce moment ; `null` avant son heure, ou une fois battu ou capturé. */
export function roamingFoe(
  save: AdventureSave,
  { speciesByStarter, level, needs }: WanderingLegend,
): WildFoe | null {
  const species = speciesByStarter[starterOf(save) ?? ""] ?? speciesByStarter.default;
  return meets(save, needs) && !hasFlag(save, legendFlag(species)) ? { species, level } : null;
}

function wandererOnMap(save: AdventureSave, wanderer: Wanderer<StoryKey>): MapCharacter[] {
  const { id } = wanderer;
  const place = save.wanderers?.places[id];
  if (place === undefined || place.node === null) {
    return [];
  }
  const { node, level = 0 } = place;
  if (wanderer.kind === "legend") {
    const foe = roamingFoe(save, wanderer);
    return foe === null ? [] : [{ kind: "legend", id, node, foe }];
  }
  const [meeting] = rivalMeetings(save).filter((nodeId) => nodeId === node);
  const trainer =
    meeting === undefined ? lastRivalBattle(save) : (pendingRival(save, meeting)?.trainer ?? null);
  return trainer === null
    ? []
    : [{ kind: "trainers", id, node, trainers: [trainer], level, line: wanderer.line }];
}

export function mapCharacters(save: AdventureSave): MapCharacter[] {
  const { wanderers = [], villains } = regionOf(save).story;
  const camp = villainCamp(save);
  return [
    ...(villains === undefined || camp === null
      ? []
      : [
          {
            kind: "trainers" as const,
            id: camp.id,
            node: camp.nodeId,
            trainers: camp.trainers,
            line: camp.holds === undefined ? villains.line : villains.reason,
          },
        ]),
    ...wanderers.flatMap((wanderer) => wandererOnMap(save, wanderer)),
  ];
}

export function roamingLegend(save: AdventureSave): MapLegend | null {
  return mapCharacters(save).find((character) => character.kind === "legend") ?? null;
}

export function characterAt(save: AdventureSave, nodeId: string): MapCharacter | null {
  return mapCharacters(save).find(({ node }) => node === nodeId) ?? null;
}

/** Celui qu'on peut défier sur ce nœud ; pas un rival qui y attend son combat de la trame. */
export function challengerAt(save: AdventureSave, nodeId: string): MapCharacter | null {
  return pendingRival(save, nodeId) === null ? characterAt(save, nodeId) : null;
}

/** Il s'en va, et reviendra (`rest`). */
function leaves(save: AdventureSave, kind: Wanderer<StoryKey>["kind"]): void {
  const { wanderers } = save;
  const wanderer = regionOf(save).story.wanderers?.find((entry) => entry.kind === kind);
  if (wanderers !== undefined && wanderer !== undefined) {
    wanderers.places[wanderer.id] = { node: null, since: wanderers.steps };
  }
}

/** Le rival vient de se battre. */
export const rivalLeaves = (save: AdventureSave): void => leaves(save, "rival");

/** Le combat contre le légendaire en balade est fini : battu ou capturé, il ne revient pas. */
export function roamingLegendLeaves(save: AdventureSave, beaten: boolean): void {
  const legend = roamingLegend(save);
  if (beaten && legend !== null) {
    setFlag(save, legendFlag(legend.foe.species));
  }
  leaves(save, "legend");
}
