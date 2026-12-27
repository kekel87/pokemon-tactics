import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { PokemonType, Position } from "@pokemon-tactic/core";
import {
  BABYLON_MOVE_EFFECT_TILE_MS,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import {
  directionRowForAngle,
  type LayoutContext,
  pointAlong,
  scatter,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle, stripLifeMs } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS, type MoveEffectStripKey } from "./move-effect-atlas.js";

/*
 * The gestures the dedicated effects are made of (plan 323): a jet, a splash, a circling, a fall…
 * Each move picks its bricks and their settings; none copies another's. Times are combat ms,
 * lengths world units (one tile = 1), scales against the sprites' pixel density.
 */

/** What a dedicated effect draws from. */
export interface DedicatedScene {
  context: LayoutContext;
  /** The type the move strikes with. */
  type: PokemonType;
  /** The caster's tile; for a blow, the struck Pokémon's. */
  origin: Position;
  /** The caster's tile, unless the blow is no melee mark: the struck Pokémon's again. */
  caster: Position;
  /** The caster's mouth; for a blow that is no melee mark, the struck Pokémon's. */
  launch: Vector3;
  /** What the move aims at; for a blow, the struck Pokémon's tile. */
  target: Position;
  /** The footprint, without the caster's own tile. */
  tiles: readonly Position[];
  sinceAttackStartMs: number;
  /** Bigger marks on a super-effective blow. */
  strength: number;
}

type ParticleOptions = Partial<
  Omit<Particle, "strip" | "from" | "to" | "startMs" | "lifeMs" | "tint" | "sprite" | "frame">
>;

/** A drop of water on its own: the strip opens on a ball as big as the Pokémon. */
export const WATER_DROP_FRAMES = [1, 4] as const;

export const UNTINTED = new Color4(1, 1, 1, 1);

export function raised(point: Vector3, height: number): Vector3 {
  return point.add(new Vector3(0, height, 0));
}

/** Loops a strip over all its pictures. */
export function looped(strip: MoveEffectStripKey): readonly [number, number] {
  return [0, MOVE_EFFECT_STRIPS[strip].frames - 1];
}

/** A value in [-1, 1) by index, the same at every replay. */
export function stray(index: number): number {
  return (scatter(index) - 0.5) * 2;
}

/**
 * Time left before one of the move's sounds, counted from the attack's start (its manifest), so the
 * picture lands with it; never shorter than `minMs`, however slow the caster's swing.
 */
export function untilSound(scene: DedicatedScene, soundAtMs: number, minMs: number): number {
  return Math.max(minMs, soundAtMs - scene.sinceAttackStartMs);
}

/** The delay of a tile reached at PMD Origins' pace, 0 next to the caster. */
export function tileDelayMs(scene: DedicatedScene, tile: Position): number {
  return Math.max(0, tileDistance(scene.origin, tile) - 1) * BABYLON_MOVE_EFFECT_TILE_MS;
}

/** The neighbour a wave comes through on its way from the caster to a tile. */
export function towardsCaster(origin: Position, tile: Position): Position {
  const awayX = tile.x - origin.x;
  const awayY = tile.y - origin.y;
  return Math.abs(awayX) >= Math.abs(awayY)
    ? { x: tile.x - Math.sign(awayX), y: tile.y }
    : { x: tile.x, y: tile.y - Math.sign(awayY) };
}

export function farthestTile({ origin, tiles }: DedicatedScene): Position {
  return tiles.reduce(
    (best, tile) => (tileDistance(origin, tile) > tileDistance(origin, best) ? tile : best),
    origin,
  );
}

/**
 * On-screen angle from the caster's tile to its target's: a lunging caster's mouth can already be past
 * its target.
 */
export function approachAngle({ context, caster, target }: DedicatedScene): number {
  return context.screenAngle(context.worldAt(caster), context.worldAt(target));
}

/** The tiles a dash crosses, its target's included. */
export function crossedTiles({ origin, target, tiles }: DedicatedScene): readonly Position[] {
  const reach = tileDistance(origin, target);
  return tiles.filter((tile) => tileDistance(origin, tile) <= reach);
}

/** One strip played once in place. */
export function picture(
  strip: MoveEffectStripKey,
  point: Vector3,
  startMs: number,
  options: ParticleOptions & { tint?: Color4; lifeMs?: number } = {},
): Particle {
  const { tint = UNTINTED, lifeMs, ...rest } = options;
  return particle(
    strip,
    point,
    point,
    startMs,
    lifeMs ?? stripLifeMs(strip, rest.frameMs),
    tint,
    rest,
  );
}

/** A picture standing on the ground instead of centred on a point. */
export function planted(
  strip: MoveEffectStripKey,
  ground: Vector3,
  startMs: number,
  options: ParticleOptions & { tint?: Color4; lifeMs?: number } = {},
): Particle {
  const height = MOVE_EFFECT_STRIPS[strip].frameHeight / BABYLON_SPRITE_PIXELS_PER_UNIT;
  return picture(strip, raised(ground, (height * (options.scale ?? 1)) / 2), startMs, options);
}

interface StreakSettings extends ParticleOptions {
  startMs: number;
  lifeMs: number;
  /** How long its tip takes to reach the end; 0 = drawn whole at once. */
  travelMs: number;
  tint?: Color4;
}

/** A straight stroke from one point to another: a line of speed, a cut, a jagged bolt. */
export function streak(
  strip: MoveEffectStripKey,
  context: LayoutContext,
  from: Vector3,
  to: Vector3,
  settings: StreakSettings,
): Particle {
  const { startMs, lifeMs, tint = UNTINTED, ...options } = settings;
  return particle(strip, from, to, startMs, lifeMs, tint, {
    stretched: true,
    angle: pointAlong(context.screenAngle(from, to)),
    ...options,
  });
}

/** One ray of a beam: how far beside its axis, how wide, and how long it peels down to a thread. */
export interface RayLane {
  side: number;
  width: number;
  tint: Color4;
  lingerMs: number;
}

/** The ray's pictures at its widest: it throbs without ever thinning. */
const RAY_WIDE_FRAMES = [3, 9] as const;

/**
 * A thick beam of several rays side by side, not one over the other: nothing orders sprites that
 * share a place. It grows to its end, holds (`holdMs`, growth included), then peels away.
 */
export function rays(
  context: LayoutContext,
  from: Vector3,
  to: Vector3,
  lanes: readonly RayLane[],
  { startMs, growMs, holdMs }: { startMs: number; growMs: number; holdMs: number },
): Particle[] {
  const heading = context.screenAngle(from, to) + Math.PI / 2;
  return lanes.flatMap(({ side, width, tint, lingerMs }) => {
    const lane = context.screenOffset(Math.cos(heading) * side, Math.sin(heading) * side);
    const start = from.add(lane);
    const end = to.add(lane);
    const ray = { tint, scale: width, inFront: true };
    const body = streak("beam-body", context, start, end, {
      ...ray,
      startMs,
      lifeMs: holdMs,
      travelMs: growMs,
      loop: RAY_WIDE_FRAMES,
      frameMs: 40,
    });
    const thread = streak("beam-body", context, start, end, {
      ...ray,
      startMs: startMs + holdMs,
      lifeMs: lingerMs,
      travelMs: 0,
      heldFrame: RAY_WIDE_FRAMES[0],
      scaleTo: 0.02,
    });
    return lingerMs > 0 ? [body, thread] : [body];
  });
}

/** The row of a Dir5 strip that faces a screen angle: its left half, turned over for the right. */
export function ringFacing(angle: number): { row: number; mirrored: boolean } {
  const row = directionRowForAngle(angle);
  return row > 4 ? { row: 8 - row, mirrored: true } : { row, mirrored: false };
}

/** A looping picture that swells in place (a charge) or travels while swelling (a shot). */
export function swelling(
  strip: MoveEffectStripKey,
  from: Vector3,
  to: Vector3,
  startMs: number,
  lifeMs: number,
  scales: readonly [number, number],
  options: ParticleOptions & { tint?: Color4 } = {},
): Particle {
  const { tint = UNTINTED, ...rest } = options;
  return particle(strip, from, to, startMs, lifeMs, tint, {
    scale: scales[0],
    scaleTo: scales[1],
    loop: looped(strip),
    ...rest,
  });
}

interface JetSettings extends ParticleOptions {
  shots: number;
  everyMs: number;
  flightMs: number;
  startMs?: number;
  /** Size at the mouth, then at the far end. */
  scales: readonly [number, number];
  /** How far a shot strays from the line at its end, each way. */
  spread?: number;
  tint?: Color4;
}

/** Pictures leaving one behind the other for the same end: an unbroken jet, or a shot's trail. */
export function jet(
  strip: MoveEffectStripKey,
  from: Vector3,
  to: Vector3,
  settings: JetSettings,
): Particle[] {
  const { shots, everyMs, flightMs, startMs = 0, scales, spread = 0, ...options } = settings;
  return Array.from({ length: shots }, (_, shot) => {
    const end = to.add(
      new Vector3(stray(shot), stray(shot + shots), stray(shot + 2 * shots)).scaleInPlace(spread),
    );
    return swelling(strip, from, end, startMs + shot * everyMs, flightMs, scales, options);
  });
}

interface SplashSettings extends ParticleOptions {
  count: number;
  /** How far from the point the bits end. */
  reach: number;
  lifeMs: number;
  startMs?: number;
  /** They leave from around the point, not piled up on it. */
  start?: number;
  /** How much higher they end than they leave. */
  rise?: number;
  /** Each bit holds one of the strip's variants instead of playing it. */
  variants?: boolean;
  /** Sets one splash's scatter apart from another's. */
  seed?: number;
  tint?: Color4;
}

/** Bits thrown all around a point: drops, splinters, dust kicked along the ground. */
export function splash(
  strip: MoveEffectStripKey,
  point: Vector3,
  settings: SplashSettings,
): Particle[] {
  const {
    count,
    reach,
    lifeMs,
    startMs = 0,
    start = 0,
    rise = 0,
    variants = false,
    seed = 0,
    tint = UNTINTED,
    ...options
  } = settings;
  return Array.from({ length: count }, (_, bit) => {
    const angle = ((bit + scatter(seed + bit) * 0.6) / count) * Math.PI * 2;
    const outwards = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const distance = reach * (0.75 + 0.25 * scatter(seed + bit + count));
    return particle(
      strip,
      point.add(outwards.scale(start)),
      raised(point.add(outwards.scale(distance)), rise),
      startMs,
      lifeMs,
      tint,
      {
        ...(variants
          ? {
              heldFrame: Math.floor(scatter(seed + bit * 3) * MOVE_EFFECT_STRIPS[strip].frames),
            }
          : {}),
        ...options,
      },
    );
  });
}

interface OrbitSettings extends ParticleOptions {
  count: number;
  /** Distance to the centre at the start, then at the end. */
  radius: readonly [number, number];
  /** Height over the centre at the start, then at the end. */
  height?: readonly [number, number];
  turns: number;
  lifeMs: number;
  startMs?: number;
  tint?: Color4;
}

/** Pictures circling a Pokémon, behind it as well as before it, closing in or opening out. */
export function orbit(
  strip: MoveEffectStripKey,
  center: Vector3,
  settings: OrbitSettings,
): Particle[] {
  const {
    count,
    radius,
    height = [0, 0],
    turns,
    lifeMs,
    startMs = 0,
    tint = UNTINTED,
    ...options
  } = settings;
  return Array.from({ length: count }, (_, index) =>
    particle(strip, center, center, startMs, lifeMs, tint, {
      track: (progress) => {
        const angle = (index / count + turns * progress) * Math.PI * 2;
        const distance = radius[0] + (radius[1] - radius[0]) * progress;
        return new Vector3(
          Math.cos(angle) * distance,
          height[0] + (height[1] - height[0]) * progress,
          Math.sin(angle) * distance,
        );
      },
      embedded: true,
      ...options,
    }),
  );
}

interface GatherSettings extends ParticleOptions {
  count: number;
  radius: number;
  everyMs: number;
  lifeMs: number;
  startMs?: number;
  tint?: Color4;
}

/** Motes drawn to a point from all around it, one after the other. */
export function gather(
  strip: MoveEffectStripKey,
  center: Vector3,
  settings: GatherSettings,
): Particle[] {
  const { count, radius, everyMs, lifeMs, startMs = 0, tint = UNTINTED, ...options } = settings;
  return Array.from({ length: count }, (_, index) => {
    // The golden angle: each mote comes from another side than the one before.
    const angle = index * 2.4;
    const from = center.add(
      new Vector3(Math.cos(angle), stray(index) * 0.6, Math.sin(angle)).scaleInPlace(radius),
    );
    return particle(strip, from, center, startMs + index * everyMs, lifeMs, tint, options);
  });
}

interface FallSettings extends ParticleOptions {
  /** When it touches the ground. */
  landsAtMs: number;
  fallMs: number;
  height: number;
  /** Where it falls from, beside the point it lands on. */
  drift?: Vector3;
  tint?: Color4;
}

/** Something heavy dropping from the sky onto a point. */
export function fall(strip: MoveEffectStripKey, ground: Vector3, settings: FallSettings): Particle {
  const {
    landsAtMs,
    fallMs,
    height,
    drift = Vector3.Zero(),
    tint = UNTINTED,
    ...options
  } = settings;
  const above = raised(ground, height).addInPlace(drift);
  return particle(
    strip,
    above,
    ground,
    Math.max(0, landsAtMs - fallMs),
    Math.min(fallMs, landsAtMs),
    tint,
    {
      // Gaining speed on the way down.
      track: (progress) => above.subtract(ground).scaleInPlace(1 - progress * progress),
      ...options,
    },
  );
}
