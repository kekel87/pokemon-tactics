import type { MegaBlockReason } from "../enums/mega-block-reason";

/** What a mon may turn into with the stone it holds, and what stops it if anything does. */
export interface MegaOffer {
  definitionId: string;
  blockedBy: MegaBlockReason | null;
  /** The tile would knock the Mega out at once: Méga-Dracaufeu X above lava, or above Picots it can't survive. */
  isFatal: boolean;
}
