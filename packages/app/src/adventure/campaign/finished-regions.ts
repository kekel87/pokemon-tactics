import { ALL_REGIONS } from "../story/regions";
import type { AdventureSave } from "./adventure-save";
import { hasFlag } from "./adventure-store";

/**
 * Ce qui s'ouvre après tant de régions finies, quelles qu'elles soient (plan 347) : la seule table à changer pour
 * l'avancer ou le retarder.
 */
export const OPENS_AFTER = {
  statPoints: 1,
  nature: 2,
  ability: 2,
  specialMoves: 2,
  megaRing: 3,
  hiddenAbility: 4,
} as const;

export type Feature = keyof typeof OPENS_AFTER;

/** Une région est finie quand sa Ligue est gagnée. */
export function finishedRegionCount(save: AdventureSave): number {
  return ALL_REGIONS.filter(({ story }) => hasFlag(save, story.championFlag)).length;
}

export function isOpen(save: AdventureSave, feature: Feature): boolean {
  return finishedRegionCount(save) >= OPENS_AFTER[feature];
}
