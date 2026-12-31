/** A setting the editor shows: closed, it stays readable; `note` says its price, its origin or what opens it. */
export interface OfferedSetting {
  readonly isOpen: boolean;
  readonly note: string;
}

export interface OfferedMove extends OfferedSetting {
  readonly moveId: string;
  /** Where it comes from (level, TM…): the picker filters on it. */
  readonly source: string;
}

/**
 * What the Adventure restrains in the editor panels: no item, no header (its sheet has one), no gender, no ready-made set, and only what the player
 * has opened. Without limits the panels are those of the team builder.
 */
export interface EditLimits {
  readonly level: number;
  readonly ability: (abilityId: string) => OfferedSetting;
  readonly nature: OfferedSetting;
  readonly statPoints: OfferedSetting;
  /** What the move picker lists, in this order. */
  readonly moves: readonly OfferedMove[];
}

/** The note under a setting; nothing for an empty one. */
export function limitNote({ note }: OfferedSetting): HTMLElement[] {
  if (note === "") {
    return [];
  }
  const line = document.createElement("small");
  line.className = "tb-limit-note";
  line.textContent = note;
  return [line];
}
