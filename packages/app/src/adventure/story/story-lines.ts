import {
  type AdventureTrainer,
  type ChallengeLine,
  getMoveName,
  getPokemonName,
  type SpokenLine,
  trainerCharacterFor,
} from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import type { AdventureSave } from "../campaign/adventure-save";
import { requireAdventure } from "../campaign/adventure-store";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { findTrainer, rivalPerson } from "./regions";
import { itemName, leaderLine, type StoryKey, story } from "./story-text";
import { trainerName } from "./trainer-text";

/** Le jingle d'un objet obtenu (paquet de sons, `scripts/build-audio.ts`). */
export const ITEM_JINGLE = "jingle:item";

type StoryParams = Record<string, string | number>;
type StoryLine = (key: StoryKey, params?: StoryParams) => DialogueLine;

/** Dans toute réplique, `{name}` est le joueur : aucun appelant n'a à y penser. */
const withPlayer = (params: StoryParams): StoryParams =>
  "name" in params ? params : { ...params, name: requireAdventure().playerName };

/** Une réplique de la trame, dite par son personnage. */
export function spokenLine(line: SpokenLine<StoryKey>, params: StoryParams = {}): DialogueLine {
  return {
    ...(line.by === undefined ? {} : { portrait: line.by.portrait, name: story(line.by.name) }),
    text: story(
      line.text,
      withPlayer(line.item === undefined ? params : { ...params, item: itemName(line.item) }),
    ),
    ...(line.obtained === true ? { jingle: ITEM_JINGLE } : {}),
  };
}

/** Les répliques d'une visite, selon les objets clés déjà en poche quand elle commence. */
export function visitLines(
  save: AdventureSave,
  lines: readonly SpokenLine<StoryKey>[] = [],
): DialogueLine[] {
  const player = { name: save.playerName };
  return lines.flatMap((line) => {
    const owned = line.ifOwned;
    if (owned === undefined || !save.keyItems.includes(owned.item)) {
      return [spokenLine(line, player)];
    }
    return owned.text === undefined ? [] : [spokenLine({ ...line, text: owned.text }, player)];
  });
}

/** Une réplique d'un rival de la région. */
export function rivalLine(
  save: AdventureSave,
  trainer: AdventureTrainer,
  text: StoryKey,
): DialogueLine {
  return spokenLine({ by: rivalPerson(save, trainer), text }, { name: save.playerName });
}

export const narrationLine: StoryLine = (key, params = {}) => ({
  text: story(key, withPlayer(params)),
});

/** Une narration d'objet ou de Pokémon obtenu, sur le jingle des jeux. */
export const obtainedLine: StoryLine = (key, params = {}) => ({
  ...narrationLine(key, params),
  jingle: ITEM_JINGLE,
});

export const pokemonName = (id: string): string => getPokemonName(id, getLanguage());

export const moveName = (id: string): string => getMoveName(id, getLanguage());

/** Ce que dit un champion ou un membre du Conseil, avant (`intro`) ou après sa défaite (`won`), ou `null`. */
export function leaderSpeech(
  trainer: AdventureTrainer,
  part: "intro" | "won",
): DialogueLine | null {
  const text = leaderLine(trainer.id, part, withPlayer({}));
  return text === null ? null : { portrait: portraitOf(trainer), name: trainerName(trainer), text };
}

/** Ce que disent les dresseurs d'un défi, chacun sous son nom. */
export function challengeLines(lines: readonly ChallengeLine<StoryKey>[]): DialogueLine[] {
  return lines.flatMap(({ trainerId, text }) => {
    const trainer = findTrainer(trainerId);
    return trainer === undefined
      ? []
      : [
          {
            portrait: portraitOf(trainer),
            name: trainerName(trainer),
            text: story(text, withPlayer({})),
          },
        ];
  });
}

export function portraitOf(trainer: AdventureTrainer): string {
  return trainerCharacterFor(trainer.classId, trainer.id).portrait;
}
