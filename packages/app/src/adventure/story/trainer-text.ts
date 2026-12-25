import { type AdventureTrainer, trainerCharacterFor } from "@pokemon-tactic/data";
import { story } from "./story-text";

/** Les annonces d'un dresseur ; chacune a sa forme au pluriel (`…Plural`). */
export type TrainerLineKey =
  | "trainer.spotted"
  | "trainer.challenge"
  | "trainer.joins"
  | "trainer.rematch";

/** Un dresseur qui est deux personnes : les Jumelles. */
export function isPlural({ classId, id }: AdventureTrainer): boolean {
  return trainerCharacterFor(classId, id).plural === true;
}

/** L'annonce de ce dresseur, accordée ; `name` : le sien, ou son nom numéroté dans un groupe. */
export function trainerText(key: TrainerLineKey, trainer: AdventureTrainer, name: string): string {
  return story(isPlural(trainer) ? `${key}Plural` : key, { trainer: name });
}
