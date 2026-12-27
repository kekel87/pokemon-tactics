import type { MapDefinition, Position } from "@pokemon-tactic/core";
import {
  type CustomMap,
  decorationCells,
  decorationSheet,
  isPropKind,
  type SpawnTeamCount,
} from "@pokemon-tactic/data";
import type { TileInfoData } from "@pokemon-tactic/render-ports";
import { buildTileInfoView } from "@pokemon-tactic/view-core";
import { getLanguage, t } from "../i18n";
import type { TranslationKey } from "../i18n/types";
import { getStatusIconUrl, getTypeIconUrl } from "../team/asset-paths";

const isAt =
  ({ x, y }: Position) =>
  (cell: Position): boolean =>
    cell.x === x && cell.y === y;

/**
 * What the battle says of a cell, word for word, then what only the making of a map needs: where it
 * is, the object on it, whether it blocks the way, and who starts there.
 */
export function tileFacts(
  map: CustomMap,
  definition: MapDefinition,
  teamCount: SpawnTeamCount,
  position: Position,
): TileInfoData | null {
  const view = buildTileInfoView(
    {
      translate: (key, params) => t(key as TranslationKey, params),
      getLanguage,
      getStatusIconUrl,
      getTypeIconUrl,
    },
    {
      grid: definition.tiles,
      entryHazards: [],
      fieldTerrains: [],
      fieldGlobalZones: [],
      distortionZones: [],
    },
    position,
  );
  if (view === null) {
    return null;
  }
  const lines = [...view.lines, [{ text: `Case ${position.x}, ${position.y}` }]];
  const object = map.decorations.find((decoration) =>
    decorationCells(map, decoration).some(isAt(position)),
  );
  if (object !== undefined) {
    const { name, heightUnits } = decorationSheet(map, object.kind);
    const isBlocking = !isPropKind(object.kind) || heightUnits > 0;
    lines.push([{ emoji: "📦", text: name[getLanguage()] }]);
    lines.push([{ text: isBlocking ? "Bloque le passage" : "On passe à travers" }]);
  }
  const team = map.spawns[teamCount]?.findIndex((zone) => zone.some(isAt(position))) ?? -1;
  if (team !== -1) {
    lines.push([{ emoji: "🚩", text: `Départ de l'équipe ${team + 1}` }]);
  }
  return { ...view, lines };
}
