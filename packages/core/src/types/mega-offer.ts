import type { MegaBlockReason } from "../enums/mega-block-reason";

/** What a mon may turn into with the stone it holds, and what stops it if anything does. */
export interface MegaOffer {
  definitionId: string;
  blockedBy: MegaBlockReason | null;
  /** The Mega can't stand on the tile it would be on: Méga-Dracaufeu X above lava. */
  isFatal: boolean;
}
