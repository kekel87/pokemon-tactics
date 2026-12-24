/** See `PokemonInstance.arrival`. */
export const Arrival = {
  /** Its talents of arrival (Aux Petits Soins, Collab, Brise-Barrière) are still to play. */
  Fresh: "fresh",
  /** It withdrew by hitting a teammate: as fresh, except for Supermutation. */
  OffTeammate: "off-teammate",
  Settled: "settled",
} as const;

export type Arrival = (typeof Arrival)[keyof typeof Arrival];
