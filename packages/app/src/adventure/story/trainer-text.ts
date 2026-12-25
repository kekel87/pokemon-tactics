import {
  type AdventureTrainer,
  getPokemonName,
  getTrainerName,
  trainerCharacterFor,
} from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { story } from "./story-text";

/** Les annonces d'un dresseur ; chacune a sa forme au pluriel (`…Plural`). */
export type TrainerLineKey =
  | "trainer.spotted"
  | "trainer.challenge"
  | "trainer.joins"
  | "trainer.rematch";

/** Le nom d'un dresseur dans la langue du joueur : tout ce qui s'affiche passe par ici. */
export function trainerName(trainer: AdventureTrainer): string {
  if (trainer.kind !== "trial") {
    return getTrainerName(trainer, getLanguage());
  }
  // Une épreuve n'a pas de dresseur : son nom est celui du Pokémon de tête.
  const pokemon = getPokemonName(trainer.team[0]?.species ?? "", getLanguage());
  switch (trainer.classId) {
    case "totem":
      return story("trial.totemName", { pokemon });
    case "titan":
      return story("trial.titanName", { pokemon });
    default:
      return pokemon;
  }
}

/** Un dresseur qui est deux personnes : les Jumelles. */
export function isPlural({ classId, id }: AdventureTrainer): boolean {
  return trainerCharacterFor(classId, id).plural === true;
}

/** L'annonce de ce dresseur, accordée ; `name` : le sien, ou son nom numéroté dans un groupe. */
export function trainerText(key: TrainerLineKey, trainer: AdventureTrainer, name: string): string {
  return story(isPlural(trainer) ? `${key}Plural` : key, { trainer: name });
}
