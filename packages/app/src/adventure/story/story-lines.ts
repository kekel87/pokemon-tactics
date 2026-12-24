import {
  type AdventureTrainer,
  getMoveName,
  getPokemonName,
  trainerCharacterFor,
} from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { type StoryKey, story } from "./story-text";

/** Le jingle d'un objet obtenu (paquet de sons, `scripts/build-audio.ts`). */
export const ITEM_JINGLE = "jingle:item";

type StoryLine = (key: StoryKey, params?: Record<string, string | number>) => DialogueLine;

export const oakLine: StoryLine = (key, params = {}) => ({
  portrait: "oak",
  name: "Prof. Chen",
  text: story(key, params),
});

export const blueLine: StoryLine = (key, params = {}) => ({
  portrait: "blue",
  name: "Blue",
  text: story(key, params),
});

export const narrationLine: StoryLine = (key, params = {}) => ({ text: story(key, params) });

/** Une narration d'objet ou de Pokémon obtenu, sur le jingle des jeux. */
export const obtainedLine: StoryLine = (key, params = {}) => ({
  text: story(key, params),
  jingle: ITEM_JINGLE,
});

export const pokemonName = (id: string): string => getPokemonName(id, getLanguage());

export const moveName = (id: string): string => getMoveName(id, getLanguage());

export function portraitOf(trainer: AdventureTrainer): string {
  return trainerCharacterFor(trainer.classId, trainer.id).portrait;
}
