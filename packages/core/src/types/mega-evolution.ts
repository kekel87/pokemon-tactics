import type { HeldItemId } from "../enums/held-item-id";

/** What a mon may turn into once in the battle: one of its `battleForms`. */
export interface MegaEvolution {
  definitionId: string;
  /** The Mega Stone it takes. Absent for Rayquaza, who only has to know Draco-Ascension. */
  heldItemId?: HeldItemId;
  /** The form it must have reached first, for whoever doesn't join the battle in it (Zygarde Forme Parfaite). */
  fromDefinitionId?: string;
}
