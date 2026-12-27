import type { LocalizedText } from "@pokemon-tactic/core";

/** An object drawn by code, whose model is `assets/decorations/props/<name>.glb`. */
export type PropKind = `prop:${string}`;

const PROP_PREFIX = "prop:";

export function isPropKind(kind: string): kind is PropKind {
  return /^prop:[a-z0-9]+(-[a-z0-9]+)*$/.test(kind);
}

export function propKindOf(name: string): PropKind {
  return `${PROP_PREFIX}${name}`;
}

export function propNameOf(kind: PropKind): string {
  return kind.slice(PROP_PREFIX.length);
}

/**
 * An object as a map carries it. The map holds the whole sheet, and no list of the game knows its
 * objects: two maps can be drawn at the same time without sharing a file.
 */
export interface MapProp {
  readonly name: LocalizedText;
  readonly footprintWidth: number;
  readonly footprintHeight: number;
  /** In cubes; 0 for what a Pokemon stands in. */
  readonly heightUnits: number;
  /** How far its top moves in the wind, in cells. */
  readonly wind?: number;
  /** Turns its cells into tall grass instead of blocking them. */
  readonly isTallGrass?: true;
}
