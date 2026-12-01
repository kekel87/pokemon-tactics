/** Nature d'une liaison de la carte du monde : elle fixe la vitesse et le coût du trajet. */
export const WorldMapEdgeKind = {
  Road: "road",
  Access: "access",
  Surf: "surf",
  Tunnel: "tunnel",
} as const;

export type WorldMapEdgeKind = (typeof WorldMapEdgeKind)[keyof typeof WorldMapEdgeKind];
