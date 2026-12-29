import { ALL_REGIONS } from "../story/regions";
import type { AdventureSave } from "./adventure-save";
import { hasFlag } from "./adventure-store";

/**
 * Ce qui s'ouvre après tant de régions finies, quelles qu'elles soient (plan 347) : la seule table à changer pour
 * l'avancer ou le retarder.
 */
const OPENS_AFTER = {
  megaRing: 3,
} as const;

/** Une région est finie quand sa Ligue est gagnée. */
export function finishedRegionCount(save: AdventureSave): number {
  return ALL_REGIONS.filter(({ story }) => hasFlag(save, story.championFlag)).length;
}

export function isOpen(save: AdventureSave, feature: keyof typeof OPENS_AFTER): boolean {
  return finishedRegionCount(save) >= OPENS_AFTER[feature];
}
