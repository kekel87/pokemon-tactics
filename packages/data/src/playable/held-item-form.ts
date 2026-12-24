import type { HeldItemId } from "@pokemon-tactic/core";

/** A form fixed at battle start by the held item: `speciesId` holding `heldItemId` fights as `formId`. */
export interface HeldItemForm {
  speciesId: string;
  heldItemId: HeldItemId;
  formId: string;
  /** The form trades this move for its own at battle start (Tête de Fer for Gladius Maximus). */
  tradedMove?: { from: string; to: string };
}
