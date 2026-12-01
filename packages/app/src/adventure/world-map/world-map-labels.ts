import { PlaceStyle, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";
import { getLocationName } from "@pokemon-tactic/data";
import { getLanguage, t } from "../../i18n";
import type { TranslationKey } from "../../i18n/types";

/** Nom affiché d'un nœud : nom officiel du lieu, « Route N » pour une étape. */
export function nodeLabel(node: WorldMapNode): string {
  switch (node.kind) {
    case WorldMapNodeKind.Step:
      return t("worldMap.route", { route: node.route });
    case WorldMapNodeKind.Town:
    case WorldMapNodeKind.Place:
      return getLocationName(node.name, getLanguage());
  }
}

/** Où l'on est entre deux nœuds : la route de l'étape la plus proche, sinon le lieu qu'on quitte. */
export function linkLabel(from: WorldMapNode, to: WorldMapNode): string {
  if (from.kind === WorldMapNodeKind.Step) {
    return nodeLabel(from);
  }
  return nodeLabel(to.kind === WorldMapNodeKind.Step ? to : from);
}

/** Nature d'un nœud, en sous-titre du menu d'actions. */
export function nodeKindLabel(node: WorldMapNode): string {
  switch (node.kind) {
    case WorldMapNodeKind.Town:
      return t("worldMap.kind.town");
    case WorldMapNodeKind.Place:
      return t("worldMap.kind.place");
    case WorldMapNodeKind.Step:
      return t("worldMap.kind.step");
  }
}

const EXPLORE_KEYS: Readonly<Record<PlaceStyle, TranslationKey>> = {
  [PlaceStyle.Cave]: "worldMap.explore.cave",
  [PlaceStyle.Forest]: "worldMap.explore.forest",
  [PlaceStyle.Tower]: "worldMap.explore.tower",
  [PlaceStyle.Plant]: "worldMap.explore.plant",
  [PlaceStyle.Ruins]: "worldMap.explore.ruins",
  [PlaceStyle.Island]: "worldMap.explore.island",
};

/** Libellé de l'exploration d'un lieu, selon son style (« Explorer la grotte »). */
export function exploreLabel(style: PlaceStyle): string {
  return t(EXPLORE_KEYS[style]);
}
