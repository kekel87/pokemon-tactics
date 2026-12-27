import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  approachAngle,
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

/* Dedicated effects of the next most played blows, struck in person (plan 323, ninth lot). */

const MIGHT_TINT = new Color4(1, 0.35, 0.25, 1);
const HAND_TINT = new Color4(1, 0.86, 0.66, 1);
const BRICK_TINT = new Color4(1, 0.5, 0.36, 1);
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

/** Casse-Brique: the edge of the hand comes straight down, and what it meets flies to pieces. */
export function brickBreakStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const chopMs = 100;
  return [
    picture("brick", point, 0, {
      heldFrame: 0,
      lifeMs: chopMs,
      scale: 0.75 * strength,
      inFront: true,
    }),
    particle("mark-chop", raised(point, 1), raised(point, 0.3), 0, chopMs + 70, HAND_TINT, {
      travelMs: chopMs,
      scale: 0.95 * strength,
      inFront: true,
    }),
    // Its two halves tip over and drop on either side.
    ...[-1, 1].map((side) =>
      particle(
        "brick",
        point,
        point.add(context.screenOffset(side * 0.35, -0.3)),
        chopMs,
        300,
        UNTINTED,
        {
          heldFrame: side < 0 ? 1 : 2,
          angle: side * -0.5,
          arc: 0.15,
          scale: 0.72 * strength,
          inFront: true,
        },
      ),
    ),
    picture("wall-break", point, chopMs, {
      scale: 0.45 * strength,
      frameMs: 28,
      tint: BRICK_TINT,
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
    swelling("fist", point, point, 0, burstMs + 40, [0.5 * strength, 0.9 * strength], {
      loop: null,
      heldFrame: 0,
      inFront: true,
    }),
    picture("blast-seed", point, burstMs, {
      scale: 0.95 * strength,
      frameMs: 70,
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
