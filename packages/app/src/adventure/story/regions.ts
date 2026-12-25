import {
  type AdventureRegion,
  AdventureRegionId,
  type AdventureTrainer,
  HOENN_REGION,
  JOHTO_REGION,
  KANTO_REGION,
  SINNOH_REGION,
} from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import type { StoryKey } from "./story-text";

/** Les régions jouables (plan 322) : le moteur de la trame ne connaît une région que par ses données. */
export const REGIONS: Readonly<Record<AdventureRegionId, AdventureRegion<StoryKey>>> = {
  [AdventureRegionId.Kanto]: KANTO_REGION,
  [AdventureRegionId.Johto]: JOHTO_REGION,
  [AdventureRegionId.Hoenn]: HOENN_REGION,
  [AdventureRegionId.Sinnoh]: SINNOH_REGION,
};

export const ALL_REGIONS: readonly AdventureRegion<StoryKey>[] = Object.values(REGIONS);

/** La région où se joue la partie. */
export function regionOf(save: AdventureSave): AdventureRegion<StoryKey> {
  return REGIONS[save.region];
}

/** Le dresseur de cet id : ils sont uniques d'une région à l'autre. */
export function findTrainer(trainerId: string): AdventureTrainer | undefined {
  for (const { trainers } of ALL_REGIONS) {
    const found = trainers.find((trainer) => trainer.id === trainerId);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

/** Le badge que donne ce dresseur, s'il est champion d'Arène. */
export function badgeOfLeader(trainerId: string): string | undefined {
  return ALL_REGIONS.map(({ story }) => story.badgeOfLeader[trainerId]).find(
    (badge) => badge !== undefined,
  );
}

/** Les badges de la région en cours que possède le joueur : ceux d'ailleurs n'ouvrent rien ici. */
export function regionBadgeCount(save: AdventureSave): number {
  return Object.values(regionOf(save).story.badgeOfLeader).filter((badge) =>
    save.badges.includes(badge),
  ).length;
}
