import type { AdventureTrainer } from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { largestGroupedFoeTeam } from "../campaign/deployment";
import { trainerName } from "./trainer-text";

/** Champions, rival, Conseil des 4, Maître et chefs des Teams gardent leur combat à eux ; pas leurs sbires. */
export function fightsAlone(trainer: AdventureTrainer): boolean {
  return trainer.kind === "rocket" ? !trainer.classId.endsWith("-grunt") : trainer.kind !== "route";
}

/**
 * Le nom de chacun dans un même combat, dans l'ordre : deux homonymes prennent un numéro (« Sbire de la
 * Team Rocket 1 », « Sbire de la Team Rocket 2 »), les autres gardent leur nom seul.
 */
export function battleNames(trainers: readonly AdventureTrainer[]): string[] {
  return numberNamesakes(trainers.map(trainerName));
}

export function numberNamesakes(names: readonly string[]): string[] {
  return names.map((name, index) => {
    const namesakes = names.filter((other) => other === name);
    const rank = names.slice(0, index + 1).filter((other) => other === name).length;
    return namesakes.length > 1 ? `${name} ${rank}` : name;
  });
}

const teamSizeOf = (trainers: readonly AdventureTrainer[]): number =>
  trainers.reduce((total, trainer) => total + trainer.team.length, 0);

/**
 * Les combats que donnent ces dresseurs d'un même lieu, dans l'ordre (plan 313) : chacun rejoint le
 * premier groupe où son équipe entière tient sous le plafond, sinon il ouvre le sien. Personne ne
 * passe de l'autre côté d'un dresseur qui se bat seul : les élèves restent avant leur champion.
 */
export function trainerGroups(
  save: AdventureSave,
  trainers: readonly AdventureTrainer[],
): AdventureTrainer[][] {
  const limit = largestGroupedFoeTeam(save);
  const groups: AdventureTrainer[][] = [];
  let firstOpen = 0;
  for (const trainer of trainers) {
    if (fightsAlone(trainer)) {
      groups.push([trainer]);
      firstOpen = groups.length;
      continue;
    }
    const host = groups
      .slice(firstOpen)
      .find((group) => teamSizeOf(group) + trainer.team.length <= limit);
    if (host === undefined) {
      groups.push([trainer]);
    } else {
      host.push(trainer);
    }
  }
  return groups;
}
