import { Color4 } from "@babylonjs/core/Maths/math.color";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import {
  approachAngle,
  crossedTiles,
  type DedicatedScene,
  looped,
  picture,
  planted,
  raised,
  splash,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import { type EffectLayout, tileDistance } from "./babylon-move-effect-layouts.js";
import type { Particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of the moves that strike by contact (plan 323, twelfth lot). */

const EARTH_TINT = new Color4(0.9, 0.74, 0.52, 1);
const EMBER_TINT = new Color4(1, 0.64, 0.3, 1);
const HALLOWED_TINT = new Color4(1, 0.92, 0.6, 1);
const VOLT_TINT = new Color4(1, 0.93, 0.4, 1);
const FURROW_TINT = new Color4(0.5, 0.36, 0.24, 1);

/** Assaut Frontal: the charge splits the ground, slabs rearing up on both sides of its run. */
export function headlongRushCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const run = [origin, ...crossedTiles(scene)];
  return {
    particles: run.slice(0, -1).flatMap((tile, index) => {
      const ground = context.groundAt(tile);
      const next = context.groundAt(run[index + 1] ?? tile);
      const step = next.subtract(ground);
      // Beside the run, half a tile out.
      const aside = step.clone();
      aside.set(-step.z * 0.42, 0, step.x * 0.42);
      const startMs = 30 + index * 70;
      return [
        ...[1, -1].flatMap((side) =>
          [0.25, 0.75].map((along, slab) =>
            planted(
              "earth-spike",
              ground.add(step.scale(along)).addInPlace(aside.scale(side)),
              startMs + slab * 35,
              { scale: 0.72, frameMs: 46, mirrored: side < 0, embedded: true },
            ),
          ),
        ),
        picture("dust-cloud", raised(ground, 0.2), startMs, { scale: 0.7, tint: EARTH_TINT }),
      ];
    }),
    impactMs: 0,
  };
}

export function headlongRushStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  return [
    picture("shock-star", point, 0, { scale: 0.85 * strength, frameMs: 36, inFront: true }),
    ...[0, 80].map((startMs, ring) =>
      picture("ring", ground, startMs, {
        scale: (0.8 + ring * 0.25) * strength,
        frameMs: 36,
        tint: EARTH_TINT,
        laid: true,
      }),
    ),
    ...splash("projectile-rock", point, {
      count: 9,
      reach: 1,
      start: 0.3,
      lifeMs: 360,
      arc: 0.6,
      scale: 0.8 * strength,
      variants: true,
      tint: EARTH_TINT,
      inFront: true,
    }),
  ];
}

/** Where the sword's edge ends its swing, in pixels from the middle of its strip. */
const SWORD_EDGE = { right: 16, down: 21 } as const;

/** Lame Sainte: a sword of light falls on the target, and its arc stays in the air. */
export function sacredSwordStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const goesLeft = Math.cos(approachAngle(scene)) < 0;
  const scale = 0.6 * strength;
  const frameMs = 48;
  const perUnit = scale / BABYLON_SPRITE_PIXELS_PER_UNIT;
  const cutMs = frameMs * 3;
  return [
    picture(
      "holy-sword",
      point.add(
        context.screenOffset(
          SWORD_EDGE.right * perUnit * (goesLeft ? 1 : -1),
          SWORD_EDGE.down * perUnit,
        ),
      ),
      0,
      { scale, frameMs, mirrored: goesLeft, inFront: true },
    ),
    ...splash("glint", point, {
      count: 6,
      reach: 0.7,
      start: 0.25,
      startMs: cutMs,
      lifeMs: 240,
      frameMs: 46,
      scale: 0.85 * strength,
      tint: HALLOWED_TINT,
      inFront: true,
    }),
  ];
}

/** Trépignement: the ground is stamped again and again, and cracks a little further each time. */
export function stompingTantrumStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, caster, strength } = scene;
  const ground = context.groundAt(origin);
  const stamps = 3;
  const everyMs = 100;
  return [
    picture("veins", raised(context.worldAt(caster), 0.75), 0, {
      scale: 0.7,
      frameMs: 45,
      inFront: true,
    }),
    ...Array.from({ length: stamps }, (_, stamp) => {
      const startMs = stamp * everyMs;
      const reach = 0.4 + stamp * 0.16;
      return [
        picture("ring", ground, startMs, {
          scale: (0.55 + stamp * 0.25) * strength,
          frameMs: 30,
          tint: EARTH_TINT,
          laid: true,
        }),
        ...[0, 1, 2].map((slab) => {
          const angle = ((slab + stamp / stamps) / 3) * Math.PI * 2;
          const out = ground.clone();
          out.set(Math.cos(angle) * reach, 0, Math.sin(angle) * reach);
          return planted("earth-spike", ground.add(out), startMs + 20, {
            scale: (0.4 + stamp * 0.1) * strength,
            frameMs: 42,
            mirrored: slab % 2 === 0,
            embedded: true,
          });
        }),
        ...[0, 1].map((crack) => {
          const angle = stamp * 1.1 + crack * Math.PI;
          const out = ground.clone();
          out.set(Math.cos(angle) * 0.75, 0, Math.sin(angle) * 0.75);
          return streak("crack", context, ground, ground.add(out), {
            startMs,
            lifeMs: 420 - startMs * 0.5,
            travelMs: 60,
            heldFrame: 0,
            scale: 0.4,
            tint: FURROW_TINT,
          });
        }),
      ];
    }).flat(),
  ];
}

/** Crocs Feu: burning jaws snap shut, and flames burst out between the teeth. */
export function fireFangStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const shutMs = 170;
  return [
    picture("fang-set", point, 0, {
      scale: 0.85 * strength,
      frameMs: 42,
      tint: EMBER_TINT,
      inFront: true,
    }),
    picture("fire-burst", point, shutMs, { scale: 0.7 * strength, frameMs: 45, inFront: true }),
    ...splash("flame-lick", point, {
      count: 6,
      reach: 0.7,
      start: 0.3,
      rise: 0.45,
      startMs: shutMs + 30,
      lifeMs: 300,
      loop: looped("flame-lick"),
      frameMs: 45,
      scale: 0.8 * strength,
      scaleTo: 0.3,
      inFront: true,
    }),
  ];
}

/** Électacle: the runner is caged in lightning from start to finish, bolts left on its path. */
export function voltTackleCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const run = [origin, ...crossedTiles(scene)];
  // Where the run really stops, a step can cut it short of its target.
  const end = run.at(-1) ?? origin;
  const from = context.worldAt(origin);
  const to = context.worldAt(end);
  // The dash itself is quick: the cage must not trail behind its runner.
  const runMs = 50 + 35 * tileDistance(origin, end);
  return {
    particles: [
      swelling("volt-cage", from, to, 0, runMs, [0.55, 0.7], { frameMs: 32, inFront: true }),
      streak("beam-body", context, from, to, {
        startMs: 0,
        lifeMs: runMs + 160,
        travelMs: runMs,
        scale: 0.22,
        scaleTo: 0.02,
        tint: VOLT_TINT,
      }),
      ...run.slice(0, -1).map((tile, index) =>
        picture("volt-cage", context.groundAt(tile), 40 + index * 40, {
          scale: 0.45,
          frameMs: 40,
          laid: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

export function voltTackleStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("volt-cage", point, point, 0, 330, [0.45 * strength, 0.95 * strength], {
      frameMs: 36,
      inFront: true,
    }),
    picture("bolt-hit", point, 0, {
      scale: 0.65 * strength,
      frameMs: 45,
      // Its bolts only: they leave a bare white disc behind.
      lifeMs: 4 * 45,
      inFront: true,
    }),
    picture("ring", context.groundAt(origin), 40, {
      scale: 1.1 * strength,
      frameMs: 38,
      tint: VOLT_TINT,
      laid: true,
    }),
    ...splash("glint", point, {
      count: 8,
      reach: 0.95,
      start: 0.35,
      startMs: 120,
      lifeMs: 260,
      frameMs: 50,
      scale: 0.95 * strength,
      tint: VOLT_TINT,
      inFront: true,
    }),
  ];
}

/** Tranche-Nuit: a crescent of pure night opens across the target, dark drops falling from it. */
export function nightSlashStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const goesLeft = Math.cos(approachAngle(scene)) < 0;
  return [
    picture("night-cut", point, 0, {
      scale: 0.85 * strength,
      frameMs: 50,
      mirrored: goesLeft,
      inFront: true,
    }),
    ...splash("shadow-puff", point, {
      count: 6,
      reach: 0.8,
      start: 0.4,
      startMs: 110,
      lifeMs: 280,
      frameMs: 90,
      scale: 0.45 * strength,
      tint: UNTINTED,
      inFront: true,
    }),
  ];
}
