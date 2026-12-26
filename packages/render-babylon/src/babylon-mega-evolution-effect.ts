import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Position } from "@pokemon-tactic/core";
import {
  BABYLON_MEGA_BURST_MS,
  BABYLON_MEGA_SHARDS,
  BABYLON_MEGA_SHELL,
  BABYLON_MEGA_SIGN,
  BABYLON_MEGA_STREAKS,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import { UNTINTED } from "./babylon-effect-bricks.js";
import { type LayoutContext, pointAlong, scatter } from "./babylon-move-effect-layouts.js";
import { type Particle, particle, stripLifeMs } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS } from "./move-effect-atlas.js";

/*
 * The Mega Evolution, after the games' own scene (Champions, Legends Z-A): ribbons and streaks of
 * light close on the Pokémon, a shell of light shuts it in, turns to stone, cracks and bursts, and the
 * Mega sign lights up above the Mega. Its pictures are ours (`scripts/mega-evolution-art.ts`).
 */

const ABOVE_ALL = { inFront: true, onTop: true } as const;

/** The shell of a Pokémon: set on the ground, tall enough to hold it. */
interface Shell {
  center: Vector3;
  radius: number;
  /** Scale of the shell-sized strips. */
  scale: number;
}

function shellAround(context: LayoutContext, tile: Position, bodyHeight: number): Shell {
  const radius = Math.max(
    BABYLON_MEGA_SHELL.minRadius,
    (bodyHeight * BABYLON_MEGA_SHELL.heightShare) / 2,
  );
  const drawnRadius =
    (MOVE_EFFECT_STRIPS["mega-shell"].frameWidth / BABYLON_SPRITE_PIXELS_PER_UNIT / 2) *
    BABYLON_MEGA_SHELL.drawnShare;
  return {
    center: context
      .groundAt(tile)
      .add(context.screenOffset(0, radius * BABYLON_MEGA_SHELL.liftShare)),
    radius,
    scale: radius / drawnRadius,
  };
}

/** The light closes in, the shell shuts, turns to stone and cracks, until the burst. */
export function layoutMegaShell(
  context: LayoutContext,
  tile: Position,
  bodyHeight: number,
): Particle[] {
  const { center, radius, scale } = shellAround(context, tile, bodyHeight);
  const { closesAtMs, closing, light, stone } = BABYLON_MEGA_SHELL;
  const closedAtMs = closesAtMs + (closing.frames[1] - closing.frames[0] + 1) * closing.frameMs;
  const stoneAtMs = BABYLON_MEGA_BURST_MS - (stone.frames[1] - stone.frames[0] + 1) * stone.frameMs;
  const shell = (
    startMs: number,
    endMs: number,
    { frames, frameMs }: { frames: readonly [number, number]; frameMs: number },
  ): Particle =>
    particle("mega-shell", center, center, startMs, endMs - startMs, UNTINTED, {
      scale,
      loop: frames,
      frameMs,
      ...ABOVE_ALL,
    });
  const ribbons = particle("mega-ribbons", center, center, 0, closedAtMs, UNTINTED, {
    scale: scale * BABYLON_MEGA_SHELL.ribbonsScale,
    scaleTo: scale,
    loop: [0, MOVE_EFFECT_STRIPS["mega-ribbons"].frames - 1],
    frameMs: BABYLON_MEGA_SHELL.ribbonsFrameMs,
    ...ABOVE_ALL,
  });
  const { count, everyMs, travelMs, reach, startMs: streaksAtMs } = BABYLON_MEGA_STREAKS;
  const streaks = Array.from({ length: count }, (_, index) => {
    // A turn that never falls twice on the same side in a row.
    const angle = index * 2.4 + scatter(index);
    const out = context.screenOffset(Math.cos(angle), Math.sin(angle));
    const from = center.add(out.scale(radius * reach));
    return particle(
      "mega-streak",
      from,
      center.add(out.scale(radius)),
      streaksAtMs + index * everyMs,
      travelMs,
      UNTINTED,
      { angle: pointAlong(angle + Math.PI), ...ABOVE_ALL },
    );
  });
  return [
    ribbons,
    shell(closesAtMs, closedAtMs, closing),
    shell(closedAtMs, stoneAtMs, light),
    shell(stoneAtMs, BABYLON_MEGA_BURST_MS, stone),
    ...streaks,
  ];
}

/** The shell flies to pieces, then the sign lights up above the Mega and goes out. */
export function layoutMegaReveal(
  context: LayoutContext,
  tile: Position,
  bodyHeight: number,
): Particle[] {
  const { center, radius, scale } = shellAround(context, tile, bodyHeight);
  const { count, lifeMs, reach, arc } = BABYLON_MEGA_SHARDS;
  const shards = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + scatter(index);
    const out = context.screenOffset(Math.cos(angle), Math.sin(angle));
    return particle(
      "mega-shard",
      center.add(out.scale(radius * (0.4 + scatter(index + 5) * 0.5))),
      center.add(out.scale(radius * reach * (0.7 + scatter(index + 9) * 0.6))),
      0,
      lifeMs * (0.7 + scatter(index + 3) * 0.3),
      UNTINTED,
      {
        heldFrame: index % MOVE_EFFECT_STRIPS["mega-shard"].frames,
        angle: scatter(index + 7) * Math.PI * 2,
        scale,
        scaleTo: scale * 0.5,
        arc,
        ...ABOVE_ALL,
      },
    );
  });
  const signAt = context
    .groundAt(tile)
    .add(new Vector3(0, bodyHeight, 0))
    .add(context.screenOffset(0, BABYLON_MEGA_SIGN.lift));
  return [
    particle("mega-flash", center, center, 0, stripLifeMs("mega-flash", 80), UNTINTED, {
      scale: scale * 1.3,
      frameMs: 80,
      ...ABOVE_ALL,
    }),
    ...shards,
    particle(
      "mega-sign",
      signAt,
      signAt,
      BABYLON_MEGA_SIGN.startMs,
      stripLifeMs("mega-sign", BABYLON_MEGA_SIGN.frameMs),
      UNTINTED,
      { scale: BABYLON_MEGA_SIGN.scale, frameMs: BABYLON_MEGA_SIGN.frameMs, ...ABOVE_ALL },
    ),
  ];
}
