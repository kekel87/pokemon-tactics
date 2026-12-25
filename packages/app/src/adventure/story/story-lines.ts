import {
  type AdventureTrainer,
  getMoveName,
  getPokemonName,
  type SpokenLine,
  trainerCharacterFor,
} from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import type { AdventureSave } from "../campaign/adventure-save";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { regionOf } from "./regions";
import { type StoryKey, story } from "./story-text";

/** Le jingle d'un objet obtenu (paquet de sons, `scripts/build-audio.ts`). */
export const ITEM_JINGLE = "jingle:item";

type StoryLine = (key: StoryKey, params?: Record<string, string | number>) => DialogueLine;

/** Une réplique de la trame, dite par son personnage. */
export function spokenLine(
  line: SpokenLine<StoryKey>,
  params: Record<string, string | number> = {},
): DialogueLine {
  return {
    ...(line.by === undefined ? {} : { portrait: line.by.portrait, name: story(line.by.name) }),
    text: story(line.text, params),
    ...(line.obtained === true ? { jingle: ITEM_JINGLE } : {}),
  };
}

/** Les répliques d'une visite, selon les objets clés déjà en poche quand elle commence. */
export function visitLines(
  save: AdventureSave,
  lines: readonly SpokenLine<StoryKey>[] = [],
): DialogueLine[] {
  return lines.flatMap((line) => {
    const owned = line.ifOwned;
    if (owned === undefined || !save.keyItems.includes(owned.item)) {
      return [spokenLine(line, { name: save.playerName })];
    }
    return owned.text === undefined
      ? []
      : [spokenLine({ ...line, text: owned.text }, { name: save.playerName })];
  });
}

/** Une réplique du rival de la région. */
export function rivalLine(
  save: AdventureSave,
  text: StoryKey,
  params: Record<string, string | number> = {},
): DialogueLine {
  return spokenLine({ by: regionOf(save).story.rival, text }, params);
}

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
