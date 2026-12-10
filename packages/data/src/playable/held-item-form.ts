import type { HeldItemId } from "@pokemon-tactic/core";

/** A form fixed at battle start by the held item: `speciesId` holding `heldItemId` fights as `formId`. */
export interface HeldItemForm {
  speciesId: string;
  heldItemId: HeldItemId;
  formId: string;
}
