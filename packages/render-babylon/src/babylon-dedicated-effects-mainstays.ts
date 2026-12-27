import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";

import {
  type DedicatedScene,
  gather,
  jet,
  looped,
  picture,
  raised,
  splash,
  stray,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import {
  type EffectLayout,
  flightMs,
  ORB_MIDDLE_FRAMES,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of the next most played moves: sent off, or on oneself (plan 323, ninth lot). */

const OCHRE_TINT = new Color4(1, 0.78, 0.4, 1);
const MYSTIC_TINT = new Color4(1, 0.5, 0.95, 1);
/** Pouvoir Antique: old stones wrench themselves out of the ground around the caster, then fly. */
export function ancientPowerCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const point = context.worldAt(target);
  const liftMs = 230;
  const flight = flightMs(tileDistance(origin, target));
  const stones = 5;
  return {
    particles: Array.from({ length: stones }, (_, stone) => {
      const angle = (stone / stones) * Math.PI * 2 + 0.4;
      const foot = ground.add(new Vector3(Math.cos(angle) * 0.6, 0.1, Math.sin(angle) * 0.6));
      const held = raised(foot, 0.75);
      const look = {
        scale: 1.25,
        heldFrame: stone * 3,
        inFront: true,
      };
      const startMs = stone * 22;
      return [
        particle("projectile-rock", foot, held, startMs, liftMs, UNTINTED, {
          ...look,
          travelMs: 170,
        }),
        particle(
          "projectile-rock",
          held,
          point.add(context.screenOffset(stray(stone) * 0.25, stray(stone + 9) * 0.2)),
          startMs + liftMs,
          flight,
          UNTINTED,
          look,
        ),
      ];
    }).flat(),
    impactMs: liftMs + flight,
  };
}

export function ancientPowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit", point, 0, { scale: 0.55 * strength, lifeMs: 130, inFront: true }),
    picture("wall-break", point, 0, {
      scale: 0.5 * strength,
      frameMs: 32,
      tint: OCHRE_TINT,
      inFront: true,
    }),
  ];
}

/** Rafale Écailles: a string of dragon scales, spinning flat out. */
export function scaleShotCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const flight = flightMs(tileDistance(origin, target));
  return {
    particles: jet("dragon-scale", launch, context.worldAt(target), {
      shots: 5,
      everyMs: 38,
      flightMs: flight,
      scales: [0.75, 1],
      spread: 0.2,
      frameMs: 26,
      inFront: true,
    }),
    impactMs: flight,
  };
}

export function scaleShotStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("dragon-gash", point, 0, { scale: 0.55 * strength, frameMs: 28, inFront: true }),
    ...splash("dragon-scale", point, {
      count: 4,
      reach: 0.6,
      start: 0.2,
      lifeMs: 240,
      arc: 0.3,
      loop: looped("dragon-scale"),
      frameMs: 28,
      scale: 0.7 * strength,
      inFront: true,
    }),
  ];
}

/** Feu Ensorcelé: a wheel of fire breathed out, a mauve gleam at its heart, closes on the target. */
export function mysticalFireCast({
  context,
  origin,
  launch,
  target,
}: DedicatedScene): EffectLayout {
  const flight = flightMs(tileDistance(origin, target)) + 40;
  const point = context.worldAt(target);
  return {
    particles: [
      ...[0, 110].map((startMs, wheel) =>
        swelling("flame-wheel", launch, point, startMs, flight, [0.35, 0.85 - wheel * 0.3], {
          frameMs: 32,
          inFront: true,
        }),
      ),
      ...[0, 110].map((startMs) =>
        swelling("orb", launch, point, startMs, flight, [0.06, 0.12], {
          loop: ORB_MIDDLE_FRAMES,
          tint: MYSTIC_TINT,
          inFront: true,
        }),
      ),
    ],
    impactMs: flight,
  };
}

export function mysticalFireStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("flame-wheel", point, point, 0, 330, [0.95 * strength, 0.4 * strength], {
      frameMs: 32,
      inFront: true,
    }),
    ...gather("glint", point, {
      count: 5,
      radius: 0.6,
      everyMs: 35,
      lifeMs: 200,
      frameMs: 40,
      scale: 0.5,
      tint: MYSTIC_TINT,
      inFront: true,
    }),
  ];
}
