import type { Color4 } from "@babylonjs/core/Maths/math.color";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Sprite } from "@babylonjs/core/Sprites/sprite";
import { BABYLON_MOVE_EFFECT_FRAME_MS } from "./babylon-constants.js";
import { MOVE_EFFECT_STRIPS, type MoveEffectStripKey } from "./move-effect-atlas.js";

/**
 * One sprite on a move effect's timeline (plan 234), in combat ms since the effect started. It plays
 * its strip once (or loops, or holds one frame) while it travels from `from` to `to`.
 */
export interface Particle {
  strip: MoveEffectStripKey;
  /** Direction row of a Dir8 strip (PMD order: Down, DownLeft, Left, UpLeft, Up, …). */
  row: number;
  startMs: number;
  lifeMs: number;
  from: Vector3;
  to: Vector3;
  /** How long the trip from `from` to `to` takes; the particle then stays at `to`. */
  travelMs: number;
  /** World-Y bump at mid-trip (a throw, a lob). */
  arc: number;
  /** A course of its own instead of the straight trip: its offset from `to` at a progress (0..1). */
  track: ((progress: number) => Vector3) | null;
  tint: Color4;
  /** Size against the sprites' pixel density (1 = same pixel size). */
  scale: number;
  /** Its size at the end of its life, when it grows or shrinks on the way; null keeps `scale`. */
  scaleTo: number | null;
  /** Height over width. */
  squash: number;
  /** Lying on the terrain, following its heights, instead of facing the camera. */
  laid: boolean;
  /** Screen rotation, radians, counter-clockwise (a Dir1 strip pointing along its blow). */
  angle: number;
  frameMs: number;
  /** Loop between these frames instead of playing the strip once. */
  loop: readonly [number, number] | null;
  /** Hold this frame for the whole life (one picked out of a strip of variants: a note's colour). */
  heldFrame: number | null;
  /** Shown upside down (a stat stroke rising instead of falling). */
  flipped: boolean;
  /** Shown turned left to right (a `.Flip` strip, or a Dir5 one on its right-hand side). */
  mirrored: boolean;
  /**
   * A stretched segment instead of a point (a ray's body): it runs from `from` to its tip, which
   * travels to `to`; the sprite's height becomes the segment's on-screen length.
   */
  stretched: boolean;
  /** Drawn over the Pokémon sprites (a blow's mark), not among them. */
  inFront: boolean;
  /** Tiles further still towards the camera. */
  pull: number;
  /**
   * Drawn after everything on the board, a liquid's surface included, which covers `inFront` (a
   * translucent mesh is drawn after the sprites of its group). Terrain still hides it.
   */
  onTop: boolean;
  /** Kept at its true depth: it passes behind a Pokémon as well as before it (a circling blade). */
  embedded: boolean;
  /** Pushed away from the camera: seen behind the Pokémon it stands on (an aura, wings of light). */
  behind: boolean;
  sprite: Sprite | null;
  frame: number;
}

export function stripLifeMs(
  strip: MoveEffectStripKey,
  frameMs = BABYLON_MOVE_EFFECT_FRAME_MS,
): number {
  return MOVE_EFFECT_STRIPS[strip].frames * frameMs;
}

/** A particle with every option at its default: plays its strip once, travelling from → to. */
export function particle(
  strip: MoveEffectStripKey,
  from: Vector3,
  to: Vector3,
  startMs: number,
  lifeMs: number,
  tint: Color4,
  options: Partial<Omit<Particle, "strip" | "from" | "to" | "startMs" | "lifeMs" | "tint">> = {},
): Particle {
  return {
    strip,
    row: 0,
    startMs,
    lifeMs,
    from,
    to,
    travelMs: lifeMs,
    arc: 0,
    track: null,
    tint,
    scale: 1,
    scaleTo: null,
    squash: 1,
    laid: false,
    angle: 0,
    frameMs: BABYLON_MOVE_EFFECT_FRAME_MS,
    loop: null,
    heldFrame: null,
    flipped: false,
    mirrored: false,
    stretched: false,
    inFront: false,
    pull: 0,
    onTop: false,
    embedded: false,
    behind: false,
    sprite: null,
    frame: -1,
    ...options,
  };
}

/** The frame a particle shows `ageMs` into its life. */
export function particleFrame(item: Particle, ageMs: number): number {
  if (item.heldFrame !== null) {
    return item.heldFrame;
  }
  const tick = Math.floor(ageMs / item.frameMs);
  if (item.loop) {
    return item.loop[0] + (tick % (item.loop[1] - item.loop[0] + 1));
  }
  return Math.min(MOVE_EFFECT_STRIPS[item.strip].frames - 1, tick);
}
