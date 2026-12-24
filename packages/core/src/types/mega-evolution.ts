import type { HeldItemId } from "../enums/held-item-id";

/** What the Mega Stone a mon joined the battle with turns it into: one of its `battleForms`. */
export interface MegaEvolution {
  definitionId: string;
  heldItemId: HeldItemId;
}
