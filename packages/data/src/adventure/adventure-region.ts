import type { WorldMap } from "@pokemon-tactic/core";
import type { AdventureTrainer } from "./adventure-trainer";
import { KANTO_ENCOUNTERS } from "./kanto-encounters";
import { KANTO_STORY } from "./kanto-story";
import { KANTO_TRAINERS } from "./kanto-trainers";
import { loadKantoWorldMap } from "./kanto-world-map";
import type { RegionStory } from "./region-story";
import type { WildEncounterSlot } from "./wild-encounter";

export const AdventureRegionId = {
  Kanto: "kanto",
} as const;
export type AdventureRegionId = (typeof AdventureRegionId)[keyof typeof AdventureRegionId];

/**
 * Une région de l'Aventure : ses données et sa trame (plan 322). `Text` : la clé des textes affichés.
 * Les nœuds partagés (Plateau Indigo, Route Victoire) gardent le même id d'une région à l'autre : leurs
 * dresseurs et leurs sauvages se lisent donc toujours dans la région en cours.
 */
export interface AdventureRegion<Text extends string> {
  readonly id: AdventureRegionId;
  readonly trainers: readonly AdventureTrainer[];
  /** Par nœud de la carte. */
  readonly encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>;
  readonly story: RegionStory<Text>;
  readonly loadWorldMap: () => Promise<WorldMap>;
}

export const KANTO_REGION = {
  id: AdventureRegionId.Kanto,
  trainers: KANTO_TRAINERS,
  encounters: KANTO_ENCOUNTERS,
  story: KANTO_STORY,
  loadWorldMap: loadKantoWorldMap,
} as const satisfies AdventureRegion<string>;
