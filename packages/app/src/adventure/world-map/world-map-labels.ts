import { isSiteStep, PlaceStyle, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";
import { getLocationName } from "@pokemon-tactic/data";
import { getLanguage, t } from "../../i18n";
import type { TranslationKey } from "../../i18n/types";

/**
 * Nom d'un nœud sans son rang : nom officiel du lieu, « Route N » pour une étape de route, le lieu traversé pour
 * l'une de ses étapes (« Mont Sélénite »).
 */
export function siteLabel(node: WorldMapNode): string {
  return node.kind !== WorldMapNodeKind.Step || isSiteStep(node)
    ? getLocationName(node.name, getLanguage())
    : t("worldMap.route", { route: node.route });
}

/** Nom affiché d'un nœud : `siteLabel`, plus le rang pour l'étape d'un lieu (« Mont Sélénite · salle 2 / 3 »). */
export function nodeLabel(node: WorldMapNode): string {
  if (!isSiteStep(node)) {
    return siteLabel(node);
  }
  const floor = { place: siteLabel(node), floor: node.floor, floors: node.floors };
  return node.style === PlaceStyle.Cave
    ? t("worldMap.caveFloor", floor)
    : t("worldMap.siteFloor", floor);
}

/** Où l'on est entre deux nœuds : la route ou le lieu de l'étape la plus proche, sinon le lieu qu'on quitte. */
export function linkLabel(from: WorldMapNode, to: WorldMapNode): string {
  if (from.kind === WorldMapNodeKind.Step) {
    return siteLabel(from);
  }
  return siteLabel(to.kind === WorldMapNodeKind.Step ? to : from);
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
  [PlaceStyle.Lake]: "worldMap.explore.lake",
};

/** Libellé de l'exploration d'un lieu, selon son style (« Explorer la grotte »). */
export function exploreLabel(style: PlaceStyle): string {
  return t(EXPLORE_KEYS[style]);
}
