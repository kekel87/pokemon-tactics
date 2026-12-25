import type { RegionWording } from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { regionOf } from "./regions";
import { type StoryKey, story } from "./story-text";

/** La clé d'un texte commun, ou celle que la région en cours met à sa place. */
export const regionalKey = (save: AdventureSave, key: RegionWording): StoryKey =>
  regionOf(save).story.wording?.[key] ?? key;

export const regionalStory = (
  save: AdventureSave,
  key: RegionWording,
  params?: Record<string, string | number>,
): string => story(regionalKey(save, key), params);
