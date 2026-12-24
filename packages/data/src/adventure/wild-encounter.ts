/** Un créneau de rencontre sauvage ; `weight` : sa part du tirage (en %). */
export interface WildEncounterSlot {
  readonly species: string;
  readonly minLevel: number;
  readonly maxLevel: number;
  readonly weight: number;
}
