import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  approachAngle,
  type DedicatedScene,
  looped,
  picture,
  stray,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import { type EffectLayout, ORB_MIDDLE_FRAMES, pointAlong } from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of the next most played blows, struck in person (plan 323, ninth lot). */

const MIGHT_TINT = new Color4(1, 0.35, 0.25, 1);
/** Tricherie: the target's own strength is drawn out of it, turns dark, and falls back on it. */
export function foulPlayCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const aside = Vector3.Lerp(point, context.worldAt(origin), 0.35).addInPlace(
    context.screenOffset(0, 0.7),
  );
  const drawnMs = 130;
  const backMs = 130;
  return {
    particles: [
      ...[0, 1, 2, 3].map((share) =>
        particle(
          "orb",
          point.add(context.screenOffset((share - 1.5) * 0.28, stray(share + 5) * 0.3)),
          aside,
          share * 18,
          drawnMs - share * 18,
          MIGHT_TINT,
          { scale: 0.11, loop: ORB_MIDDLE_FRAMES, inFront: true },
        ),
      ),
      particle("projectile-ghost", aside, point, drawnMs, backMs, UNTINTED, {
        scale: 0.9,
        loop: looped("projectile-ghost"),
        inFront: true,
      }),
    ],
    impactMs: drawnMs + backMs,
  };
}

export function foulPlayStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("assurance-hit", context.worldAt(origin), 0, {
      scale: 0.75 * strength,
      frameMs: 30,
      inFront: true,
    }),
  ];
}

/** Mégacorne: a huge horn runs the target through, along the charge. */
export function megahornStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const angle = approachAngle(scene);
  const along = (reach: number): Vector3 =>
    point.add(context.screenOffset(Math.cos(angle) * reach, Math.sin(angle) * reach));
  return [
    particle("horn", along(-0.75), along(-0.28), 0, 290, UNTINTED, {
      travelMs: 90,
      angle: pointAlong(angle),
      scale: 0.62 * strength,
      inFront: true,
    }),
    picture("horn-star", along(0.15), 80, {
      scale: 1.05 * strength,
      lifeMs: 210,
      frameMs: 70,
      inFront: true,
    }),
  ];
}
