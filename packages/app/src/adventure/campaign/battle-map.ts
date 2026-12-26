import { isSiteStep, PlaceStyle, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";
import { type BattleSceneries, BattleScenery, battleSceneryException } from "@pokemon-tactic/data";

/** La carte de combat de chaque décor (`question-ouverte-cartes-de-combat-du-solo` reste ouverte). */
export const SCENERY_MAPS: Readonly<Record<BattleScenery, string>> = {
  [BattleScenery.Plain]: "simple-arena",
  [BattleScenery.Route]: "route",
  [BattleScenery.Forest]: "forest",
  [BattleScenery.Rock]: "cramped-cave",
  [BattleScenery.Water]: "naval-arena",
  [BattleScenery.Desert]: "desert",
  [BattleScenery.Snow]: "toundra",
  [BattleScenery.Volcano]: "volcano",
  [BattleScenery.Swamp]: "swamp",
};

const STYLE_SCENERIES: Readonly<Record<PlaceStyle, BattleScenery>> = {
  [PlaceStyle.Cave]: BattleScenery.Rock,
  [PlaceStyle.Forest]: BattleScenery.Forest,
  [PlaceStyle.Lake]: BattleScenery.Water,
  [PlaceStyle.Tower]: BattleScenery.Plain,
  [PlaceStyle.Plant]: BattleScenery.Plain,
  [PlaceStyle.Ruins]: BattleScenery.Plain,
};

/** Le décor d'un genre de lieu, quand la région n'en dit rien. */
function defaultScenery(node: WorldMapNode): BattleScenery {
  if (node.kind === WorldMapNodeKind.Town) {
    return BattleScenery.Plain;
  }
  if (node.kind === WorldMapNodeKind.Place || isSiteStep(node)) {
    return STYLE_SCENERIES[node.style];
  }
  return node.water === true ? BattleScenery.Water : BattleScenery.Route;
}

/** La carte de combat d'un nœud de la carte du monde (plan 335). */
export function battleMapFor(sceneries: BattleSceneries, node: WorldMapNode): string {
  return SCENERY_MAPS[battleSceneryException(sceneries, node) ?? defaultScenery(node)];
}
