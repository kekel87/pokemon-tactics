import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import {
  crossedTiles,
  type DedicatedScene,
  jet,
  looped,
  picture,
  planted,
  raised,
  splash,
  stray,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  type EffectLayout,
  ORB_MIDDLE_FRAMES,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS } from "./move-effect-atlas.js";

/* Dedicated effects of the next most played blows (plan 323, ninth lot). */

const MIGHT_TINT = new Color4(1, 0.35, 0.25, 1);
const HAND_TINT = new Color4(1, 0.86, 0.66, 1);
const BARK_TINT = new Color4(0.86, 0.95, 0.6, 1);
const RIME_TINT = new Color4(0.62, 0.9, 1, 1);
const VOLTAGE_TINT = new Color4(1, 0.92, 0.3, 1);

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

/** Mégacorne: the caster stands its ground, and a huge horn thrusts out of it into the target. */
export function megahornCast({ context, origin, target }: DedicatedScene): EffectLayout {
  // Low, out of the head bent for the thrust rather than over it.
  const from = raised(context.worldAt(origin), -0.22);
  const to = raised(context.worldAt(target), -0.22);
  const angle = context.screenAngle(from, to);
  const scale = 0.56;
  const half = (MOVE_EFFECT_STRIPS.horn.frameHeight * scale) / BABYLON_SPRITE_PIXELS_PER_UNIT / 2;
  const back = context.screenOffset(-Math.cos(angle) * half, -Math.sin(angle) * half);
  const thrustMs = 110;
  return {
    particles: [
      particle("horn", from, to.add(back), 0, 300, UNTINTED, {
        travelMs: thrustMs,
        angle: pointAlong(angle),
        scale,
        inFront: true,
      }),
    ],
    impactMs: thrustMs,
  };
}

export function megahornStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("horn-star", context.worldAt(origin), 0, {
      scale: 0.95 * strength,
      lifeMs: 210,
      frameMs: 70,
      inFront: true,
    }),
  ];
}

/** Éclair Fou: the runner is a ball of sparks, and the ground crackles where it went by. */
export function wildChargeCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const run = [origin, ...crossedTiles(scene)];
  // Where the run really stops, a step can cut it short of its target.
  const end = run.at(-1) ?? origin;
  const from = context.worldAt(origin);
  const to = context.worldAt(end);
  const runMs = 120 + 70 * tileDistance(origin, end);
  return {
    particles: [
      ...[0, 60].map((startMs, cloak) =>
        swelling("status-paralyzed", from, to, startMs, runMs, [0.42, 0.5], {
          frameMs: 38,
          mirrored: cloak === 1,
          inFront: true,
        }),
      ),
      ...run.slice(0, -1).flatMap((tile, index) =>
        [-1, 1].map((side) =>
          streak(
            "crack",
            context,
            context.groundAt(tile).add(context.screenOffset(side * 0.4, 0)),
            context.groundAt(tile).add(context.screenOffset(side * -0.25, 0.12 * side)),
            {
              startMs: 70 + index * 70,
              lifeMs: 190,
              travelMs: 50,
              heldFrame: 2,
              scale: 0.6,
              tint: VOLTAGE_TINT,
            },
          ),
        ),
      ),
    ],
    impactMs: 0,
  };
}

export function wildChargeStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    // Only its bolts: the bare white disc they leave behind says nothing.
    picture("bolt-hit", point, 0, {
      scale: 0.42 * strength,
      frameMs: 45,
      lifeMs: 4 * 45,
      inFront: true,
    }),
    picture("status-paralyzed", point, 80, { scale: 0.5 * strength, frameMs: 45, inFront: true }),
  ];
}

/** Casse-Brique: the edge of the hand comes straight down, and a few chunks of brick fly off. */
export function brickBreakStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const chopMs = 100;
  return [
    particle("mark-chop", raised(point, 1), raised(point, 0.35), 0, chopMs + 70, HAND_TINT, {
      travelMs: chopMs,
      scale: 0.7 * strength,
      inFront: true,
    }),
    picture("hit", raised(point, 0.2), chopMs, {
      scale: 0.4 * strength,
      lifeMs: 120,
      inFront: true,
    }),
    ...splash("brick-chunk", raised(point, 0.2), {
      count: 6,
      reach: 0.7,
      start: 0.25,
      startMs: chopMs,
      lifeMs: 300,
      arc: 0.3,
      loop: looped("brick-chunk"),
      frameMs: 45,
      scale: 0.75 * strength,
      inFront: true,
    }),
  ];
}

/** Fracass'Tête: a reckless crash that shatters stone; one shock wave leaves it. */
export function headSmashStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const frameMs = 38;
  return [
    picture("head-smash", context.worldAt(origin), 0, {
      scale: 0.6 * strength,
      frameMs,
      lifeMs: 9 * frameMs,
      inFront: true,
    }),
    picture("ring", context.groundAt(origin), 40, { scale: 0.55 * strength, laid: true }),
  ];
}

/** Dynamo-Poing: all its strength in one fist, that goes off like a bomb. */
export function dynamicPunchStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const burstMs = 110;
  return [
    swelling("fist", point, point, 0, burstMs, [0.35 * strength, 0.65 * strength], {
      loop: null,
      heldFrame: 0,
      inFront: true,
    }),
    picture("round-blast", point, burstMs, {
      scale: 0.72 * strength,
      frameMs: 50,
      inFront: true,
    }),
  ];
}

/** Stalactite: sharp icicles leave the caster point first, one behind the other. */
export function icicleSpearCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const from = context.worldAt(origin);
  const point = context.worldAt(target);
  const angle = context.screenAngle(from, point);
  const flight = 120;
  return {
    particles: jet("icicle", from, point, {
      shots: 4,
      everyMs: 40,
      flightMs: flight,
      scales: [1.1, 1.4],
      spread: 0.14,
      loop: null,
      heldFrame: 0,
      row: directionRowForAngle(angle),
      inFront: true,
    }),
    impactMs: flight,
  };
}

export function icicleSpearStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit", point, 0, {
      scale: 0.5 * strength,
      lifeMs: 130,
      tint: RIME_TINT,
      inFront: true,
    }),
    ...splash("status-frozen", point, {
      count: 6,
      reach: 0.6,
      start: 0.2,
      lifeMs: 240,
      arc: 0.25,
      variants: true,
      scale: 0.9 * strength,
      inFront: true,
    }),
  ];
}

/** Martobois: a body as hard as a trunk; the wood splinters on the target. */
export function woodHammerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit-strong", point, 0, {
      scale: 0.6 * strength,
      lifeMs: 150,
      tint: BARK_TINT,
      inFront: true,
    }),
    picture("wood-sticks", point, 30, { scale: 0.75 * strength, frameMs: 38, inFront: true }),
    picture("ring", context.groundAt(origin), 0, {
      scale: 0.5 * strength,
      laid: true,
      tint: BARK_TINT,
    }),
  ];
}

/** Cryo-Pirouette: a whirl of ice spins on the spot, its skates scoring rings on the ground. */
export function iceSpinnerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  const spinMs = 330;
  return [
    ...[0, 120].map((startMs) =>
      picture("ring", ground, startMs, {
        scale: 0.52 * strength,
        frameMs: 40,
        laid: true,
        tint: RIME_TINT,
      }),
    ),
    planted("twister", ground, 0, {
      scale: 0.52 * strength,
      frameMs: 28,
      loop: looped("twister"),
      lifeMs: spinMs,
      tint: RIME_TINT,
      inFront: true,
    }),
    ...splash("snowflake", context.worldAt(origin), {
      count: 7,
      reach: 0.65,
      start: 0.25,
      lifeMs: 260,
      startMs: spinMs - 90,
      heldFrame: 0,
      scale: 0.8 * strength,
      inFront: true,
    }),
  ];
}

/** Plaie Croix: two blades close on the target like a pair of scissors, and its X flies apart. */
export function xScissorStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const frameMs = 30;
  return [
    picture("x-scissor", context.worldAt(origin), 0, {
      scale: 0.72 * strength,
      frameMs,
      // Up to where its halves fly off the tile.
      lifeMs: 13 * frameMs,
      inFront: true,
    }),
  ];
}
