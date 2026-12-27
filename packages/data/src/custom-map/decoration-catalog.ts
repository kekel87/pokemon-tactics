import type { LocalizedText } from "@pokemon-tactic/core";
import { DecorationKind, type DecorationObject } from "../tiled/parse-decorations-layer";
import type { MapDecoration } from "./custom-map";

/** Tall grass is absent on purpose: it grows by itself on every tall-grass block. */
export type PlaceableDecorationKind = Exclude<DecorationKind, typeof DecorationKind.TallGrass>;

export interface DecorationDefinition {
  readonly kind: PlaceableDecorationKind;
  readonly name: LocalizedText;
  readonly footprintWidth: number;
  readonly footprintHeight: number;
  readonly heightUnits: number;
}

/** Same footprints and heights as `decorations.tsj` (kept in step by a test). */
export const DECORATION_CATALOG: readonly DecorationDefinition[] = [
  {
    kind: DecorationKind.Tree,
    name: { fr: "Arbre", en: "Tree", es: "Árbol" },
    footprintWidth: 1,
    footprintHeight: 1,
    heightUnits: 3,
  },
  {
    kind: DecorationKind.Rock1,
    name: { fr: "Rocher", en: "Rock", es: "Roca" },
    footprintWidth: 1,
    footprintHeight: 1,
    heightUnits: 1,
  },
  {
    kind: DecorationKind.Rock2x2,
    name: { fr: "Gros rocher", en: "Boulder", es: "Roca grande" },
    footprintWidth: 2,
    footprintHeight: 2,
    heightUnits: 2,
  },
  {
    kind: DecorationKind.Stump,
    name: { fr: "Souche", en: "Stump", es: "Tocón" },
    footprintWidth: 1,
    footprintHeight: 1,
    heightUnits: 0.5,
  },
  {
    kind: DecorationKind.Fence,
    name: { fr: "Barrière", en: "Fence", es: "Valla" },
    footprintWidth: 1,
    footprintHeight: 1,
    heightUnits: 0.5,
  },
  {
    kind: DecorationKind.MossyRock,
    name: { fr: "Rocher moussu", en: "Mossy rock", es: "Roca musgosa" },
    footprintWidth: 1,
    footprintHeight: 1,
    heightUnits: 1,
  },
  {
    kind: DecorationKind.Crate,
    name: { fr: "Caisse", en: "Crate", es: "Caja" },
    footprintWidth: 1,
    footprintHeight: 1,
    heightUnits: 1,
  },
];

export function findDecoration(kind: string): DecorationDefinition | undefined {
  return DECORATION_CATALOG.find((definition) => definition.kind === kind);
}

export function getDecoration(kind: PlaceableDecorationKind): DecorationDefinition {
  const definition = findDecoration(kind);
  if (definition === undefined) {
    throw new Error(`Unknown decoration "${kind}"`);
  }
  return definition;
}

/** Cells under a decoration: from its anchor toward +x and −y, like the Tiled maps. */
export function decorationCells(decoration: MapDecoration): { x: number; y: number }[] {
  const { footprintWidth, footprintHeight } = getDecoration(decoration.kind);
  const cells: { x: number; y: number }[] = [];
  for (let dy = 0; dy < footprintHeight; dy++) {
    for (let dx = 0; dx < footprintWidth; dx++) {
      cells.push({ x: decoration.x + dx, y: decoration.y - dy });
    }
  }
  return cells;
}

/** A decoration as the game's renderer and rules read it. `gid` is Tiled's own: 0, no tile. */
export function decorationObjectOf(decoration: MapDecoration): DecorationObject {
  const { kind, footprintWidth, footprintHeight, heightUnits } = getDecoration(decoration.kind);
  return {
    gid: 0,
    kind,
    anchorX: decoration.x,
    anchorY: decoration.y,
    footprintWidth,
    footprintHeight,
    heightUnits,
  };
}
