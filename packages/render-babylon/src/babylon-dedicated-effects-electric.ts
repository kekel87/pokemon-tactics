import { Color4 } from "@babylonjs/core/Maths/math.color";
import {
  type DedicatedScene,
  picture,
  raised,
  ringFacing,
  splash,
  stray,
  streak,
  swelling,
  tileDelayMs,
  UNTINTED,
  untilSound,
} from "./babylon-effect-bricks.js";
import { type EffectLayout, flightMs, tileDistance } from "./babylon-move-effect-layouts.js";
import { type Particle, particle, stripLifeMs } from "./babylon-move-effect-particle.js";

/* Dedicated effects of electricity: bolts, rings of current, a storm (plans 319, 323). */

const SPARK_TINT = new Color4(1, 0.95, 0.35, 1);
const STORM_TINTS = [new Color4(0.2, 0.2, 0.3, 1), new Color4(0.32, 0.32, 0.45, 1)] as const;

/** Tonnerre: a charge on the caster, then a bolt from the sky on each tile, with its sound. */
export function thunderboltCast(scene: DedicatedScene): EffectLayout {
  const { context, launch, tiles } = scene;
  const strikeMs = untilSound(scene, 700, 200);
  const bolts = tiles.flatMap((tile) => {
    const ground = context.groundAt(tile);
    // The bolt's rounded end is drawn in the lower half of its picture.
    const tip = raised(ground, 0.2);
    const startMs = strikeMs + tileDelayMs(scene, tile) / 5;
    const options = { scale: 0.8, inFront: true };
    return [
      particle(
        "lightning-body",
        raised(ground, 5),
        tip,
        startMs,
        stripLifeMs("lightning-body"),
        UNTINTED,
        { ...options, travelMs: 0, stretched: true },
      ),
      picture("lightning-head", tip, startMs, options),
    ];
  });
  const charge = swelling("shock-ball", launch, launch, 0, strikeMs, [0.2, 0.6], { inFront: true });
  return { particles: [charge, ...bolts], impactMs: strikeMs };
}

export function thunderboltStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("shock-hit", context.worldAt(origin), 0, {
      scale: 0.6 * strength,
      frameMs: 60,
      // Its sparks only: the picture then turns into a plain disc that would hide the Pokémon.
      lifeMs: 180,
      inFront: true,
    }),
  ];
}

/** Cage Éclair: thin rings of current sent one behind the other, that lock around the target. */
export function thunderWaveCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const end = context.worldAt(target);
  const reachMs = Math.max(260, flightMs(tileDistance(origin, target)) * 1.4);
  const everyMs = 110;
  const facing = ringFacing(context.screenAngle(launch, end));
  const rings = Array.from({ length: 4 }, (_, ring) =>
    particle("wave", launch, end, ring * everyMs, reachMs, SPARK_TINT, {
      ...facing,
      scale: 0.5,
      scaleTo: 1.3,
      heldFrame: 8,
      inFront: true,
    }),
  );
  const lockedMs = reachMs + everyMs;
  const crackles = [0, 1, 2].map((round) =>
    picture("status-paralyzed", raised(end, stray(round) * 0.1), lockedMs + round * 170, {
      scale: 0.55,
      frameMs: 45,
      inFront: true,
    }),
  );
  return { particles: [...rings, ...crackles], impactMs: lockedMs };
}

/** The jagged bolt's frames: a thin one, then a wide branching one. */
const FORK_THIN_FRAME = 0;
const FORK_WIDE_FRAME = 2;

/** Fatal-Foudre: its three thunderclaps' sounds. */
const THUNDERCLAPS_AT_MS = [750, 1100, 1700] as const;

/**
 * Fatal-Foudre: a storm cloud gathers over the target, then three forked bolts strike the same spot,
 * each on its own clap, wider than the last; the current runs away along the ground.
 */
export function thunderCast(scene: DedicatedScene): EffectLayout {
  const { context, target } = scene;
  const ground = context.groundAt(target);
  const sky = raised(ground, 3.1);
  const leadMs = Math.min(scene.sinceAttackStartMs, THUNDERCLAPS_AT_MS[0] - 200);
  const claps = THUNDERCLAPS_AT_MS.map((atMs) => atMs - leadMs);
  const [firstMs = 0] = claps;
  const clearMs = Math.max(...claps) + 200;
  const cloud = Array.from({ length: 14 }, (_, puff) => {
    const side = (puff / 13 - 0.5) * 2;
    const seat = sky.add(
      context.screenOffset(side * 0.95, stray(puff + 3) * 0.12 + 0.25 * (1 - Math.abs(side))),
    );
    const startMs = Math.abs(side) * firstMs * 0.4;
    return swelling("puff", seat, seat, startMs, clearMs - startMs, [0.6, 1], {
      loop: null,
      heldFrame: 2,
      tint: STORM_TINTS[puff % 2] ?? UNTINTED,
      inFront: true,
    });
  });
  const strikes = claps.flatMap((startMs, clap) => {
    const size = 1 + clap * 0.35;
    const bolt = (side: number, heldFrame: number, scale: number, delay: number): Particle =>
      streak(
        "crack",
        context,
        sky.add(context.screenOffset(side, 0)),
        ground.add(context.screenOffset(side * 0.25, 0)),
        {
          startMs: startMs + delay,
          lifeMs: 130,
          travelMs: 0,
          heldFrame,
          scale,
          mirrored: clap % 2 === 1,
          inFront: true,
        },
      );
    return [
      streak("lightning-body", context, sky, raised(ground, 0.2), {
        startMs,
        lifeMs: 160,
        travelMs: 0,
        scale: 0.6 * size,
        inFront: true,
      }),
      bolt(0, FORK_THIN_FRAME, 2.8 * size, 0),
      bolt(0.55, FORK_THIN_FRAME, 1.3 * size, 40),
      bolt(-0.55, FORK_THIN_FRAME, 1.3 * size, 80),
      picture("shock-hit", raised(ground, 0.3), startMs, {
        scale: 0.75 * size,
        lifeMs: 200,
        inFront: true,
      }),
      picture("ring", ground, startMs, { scale: 1.2 * size, squash: 0.5, tint: SPARK_TINT }),
      ...splash("status-paralyzed", raised(ground, 0.1), {
        count: 6,
        reach: 1.1 * size,
        start: 0.3,
        lifeMs: 300,
        startMs: startMs + 30,
        frameMs: 45,
        scale: 0.5,
        seed: clap * 13,
      }),
    ];
  });
  return { particles: [...cloud, ...strikes], impactMs: firstMs };
}

/** Change Éclair: the caster rides a bolt to its target; the arc flickers between the two. */
export function voltSwitchCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const arcs = [0, 1, 2, 3, 4, 5].map((flicker) =>
    streak("crack", context, from, to, {
      startMs: flicker * 80,
      lifeMs: 80,
      travelMs: flicker === 0 ? 60 : 0,
      heldFrame: flicker % 2 === 0 ? FORK_WIDE_FRAME : FORK_THIN_FRAME,
      scale: flicker % 2 === 0 ? 1.9 : 1.4,
      mirrored: flicker % 4 > 1,
      inFront: true,
    }),
  );
  const left = [0, 1, 2].map((spark) =>
    picture("status-paralyzed", raised(from, stray(spark) * 0.3), spark * 130, {
      scale: 0.6,
      frameMs: 45,
      inFront: true,
    }),
  );
  // The caster itself, turned to light, rides the arc.
  const rider = swelling("shock-ball", from, to, 0, 300, [0.35, 0.75], { inFront: true });
  return { particles: [...arcs, rider, ...left], impactMs: 60 };
}

export function voltSwitchStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    // Its bolts closing in only: the picture then turns into a plain disc.
    picture("bolt-hit", context.worldAt(origin), 0, {
      scale: 1.2 * strength,
      frameMs: 60,
      lifeMs: 180,
      inFront: true,
    }),
  ];
}

const DISCHARGE_BOLT_FRAMES = [10, 12] as const;

/** Coup d'Jus: the caster lets go of everything it holds; arcs leap to every tile around it. */
export function dischargeCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const center = context.worldAt(origin);
  const burstMs = 130;
  const arcs = tiles.flatMap((tile, index) =>
    [0, 1, 2].map((flicker) =>
      streak("crack", context, center, context.groundAt(tile), {
        startMs: burstMs + flicker * 130 + (index % 3) * 30,
        lifeMs: 90,
        travelMs: flicker === 0 ? 50 : 0,
        heldFrame: flicker === 1 ? FORK_WIDE_FRAME : FORK_THIN_FRAME,
        scale: 0.9,
        mirrored: (index + flicker) % 2 === 0,
        inFront: true,
      }),
    ),
  );
  return {
    particles: [
      swelling("shock-ball", center, center, 0, burstMs, [0.3, 1.1], { inFront: true }),
      // Its loose bolts flying off, not the plain disc they leave.
      picture("discharge", center, burstMs, {
        scale: 1.2,
        loop: DISCHARGE_BOLT_FRAMES,
        frameMs: 60,
        lifeMs: 180,
        inFront: true,
      }),
      ...arcs,
      ...tiles.map((tile, index) =>
        picture(
          "status-paralyzed",
          raised(context.groundAt(tile), 0.2),
          burstMs + 60 + (index % 4) * 70,
          { scale: 0.5, frameMs: 45 },
        ),
      ),
    ],
    impactMs: burstMs,
  };
}
