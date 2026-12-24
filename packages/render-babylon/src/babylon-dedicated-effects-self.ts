import { Color4 } from "@babylonjs/core/Maths/math.color";
import {
  type DedicatedScene,
  gather,
  looped,
  orbit,
  picture,
  raised,
  splash,
  swelling,
  untilSound,
} from "./babylon-effect-bricks.js";
import { type EffectLayout, ORB_MIDDLE_FRAMES } from "./babylon-move-effect-layouts.js";

/* Dedicated effects a Pokémon plays on itself: dances, focus, healing (plan 323). */

const CALM_TINT = new Color4(0.8, 0.72, 1, 1);
const HEAL_TINT = new Color4(0.75, 1, 0.7, 1);

/** Danse Lames: blades circle the Pokémon, then close in and clash above its head. */
export function swordsDanceCast(scene: DedicatedScene): EffectLayout {
  const center = raised(scene.context.groundAt(scene.origin), 0.75);
  const clashMs = untilSound(scene, 750, 500);
  const blades = { count: 6, scale: 0.62, loop: looped("sword"), frameMs: 55 };
  const crossed = raised(center, 0.55);
  return {
    particles: [
      ...orbit("sword", center, {
        ...blades,
        radius: [0.4, 0.95],
        turns: 0.9,
        lifeMs: clashMs * 0.7,
      }),
      ...orbit("sword", center, {
        ...blades,
        radius: [0.95, 0.12],
        height: [0, 0.55],
        turns: 0.45,
        startMs: clashMs * 0.7,
        lifeMs: clashMs * 0.3,
      }),
      ...[-0.7, 0.7].map((angle) =>
        picture("sword", crossed, clashMs, {
          scale: 0.8,
          angle,
          heldFrame: 4,
          lifeMs: 380,
          inFront: true,
        }),
      ),
      ...splash("ice-sparkle", crossed, {
        count: 8,
        reach: 0.8,
        lifeMs: 350,
        startMs: clashMs,
        start: 0.2,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Plénitude: wide pale rings settling slowly on the Pokémon, and a hush of light. */
export function calmMindCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = raised(context.groundAt(origin), 0.05);
  const center = context.worldAt(origin);
  const frameMs = 85;
  return {
    particles: [
      ...[0, 1, 2].map((ring) =>
        picture("ring-in", raised(ground, ring * 0.3), ring * 260, {
          scale: 1.25,
          squash: 0.5,
          frameMs,
          tint: CALM_TINT,
        }),
      ),
      ...orbit("sparkle", center, {
        count: 5,
        radius: [0.65, 0.35],
        height: [-0.3, 0.7],
        turns: 0.35,
        startMs: 300,
        lifeMs: 900,
        frameMs: 180,
        scale: 0.6,
        tint: CALM_TINT,
      }),
    ],
    impactMs: 0,
  };
}

/** Machination: the plot thickens over its head, then the finger goes up. */
export function nastyPlotCast({ context, origin }: DedicatedScene): EffectLayout {
  return {
    particles: [
      picture("plot", raised(context.worldAt(origin), 0.95), 0, {
        scale: 0.85,
        frameMs: 45,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Soin: motes of light drawn into the body, which then glows. */
export function recoverCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const glowMs = 640;
  return {
    particles: [
      ...gather("heal-mote", center, {
        count: 20,
        radius: 1.1,
        everyMs: 26,
        lifeMs: 300,
        frameMs: 28,
        scale: 0.8,
      }),
      swelling("orb", center, center, 200, glowMs - 200, [0.12, 0.4], {
        loop: ORB_MIDDLE_FRAMES,
      }),
      picture("ring", center, glowMs, { scale: 0.9, frameMs: 45, tint: HEAL_TINT, inFront: true }),
      ...splash("sparkle", center, {
        count: 6,
        reach: 0.6,
        rise: 0.5,
        lifeMs: 400,
        frameMs: 80,
        startMs: glowMs,
        scale: 0.6,
        tint: HEAL_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Hâte: streaks whirling up from its feet, faster and faster. */
export function agilityCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const tail = 9;
  // A streak is a head and a thinning tail, each a little later on the same circle.
  const lap = (height: number, startMs: number, turns: number) =>
    Array.from({ length: tail }, (_, behind) =>
      orbit("orb", raised(ground, height), {
        count: 2,
        radius: [0.65, 0.65],
        height: [0, 0.25],
        turns,
        startMs: startMs + (behind * 16) / turns,
        lifeMs: 380,
        scale: 0.13 * (1 - behind / (tail + 2)),
        loop: ORB_MIDDLE_FRAMES,
        tint: new Color4(0.85, 0.95, 1, 1 - behind / (tail + 3)),
      }),
    ).flat();
  return {
    particles: [
      ...lap(0.15, 0, 1),
      ...lap(0.45, 200, 1.5),
      ...lap(0.75, 400, 2.2),
      ...splash("dust-cloud", ground, {
        count: 6,
        reach: 0.8,
        start: 0.3,
        lifeMs: 325,
        frameMs: 65,
        startMs: 560,
        scale: 0.3,
      }),
    ],
    impactMs: 0,
  };
}
