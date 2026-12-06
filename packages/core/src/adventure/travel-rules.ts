import { WorldMapEdgeKind } from "./world-map-edge-kind";

/**
 * Vitesse de Red sur la carte du monde, en pixels de carte par seconde : la marche du prototype P10, doublée avec
 * l'échelle de la carte (×1,5 de plus jugé trop rapide en recette ; course ou vélo à revoir plus tard).
 */
export const TRAVEL_SPEED: Readonly<Record<WorldMapEdgeKind, number>> = {
  [WorldMapEdgeKind.Road]: 110,
  [WorldMapEdgeKind.Access]: 110,
  [WorldMapEdgeKind.Surf]: 100,
  [WorldMapEdgeKind.Tunnel]: 110,
};

/**
 * Poids d'un pixel de liaison pour le plus court chemin : le Surf coûte un peu plus que la marche, pour qu'un trajet
 * ne prenne la mer que si elle raccourcit vraiment ; le souterrain un peu moins, c'est un raccourci.
 */
export const TRAVEL_COST: Readonly<Record<WorldMapEdgeKind, number>> = {
  [WorldMapEdgeKind.Road]: 1,
  [WorldMapEdgeKind.Access]: 1,
  [WorldMapEdgeKind.Surf]: 1.15,
  [WorldMapEdgeKind.Tunnel]: 0.8,
};
