import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { coneLanes } from "./babylon-dedicated-effects-classics.js";
import {
  type DedicatedScene,
  farthestTile,
  gather,
  looped,
  orbit,
  picture,
  planted,
  type RayLane,
  raised,
  rays,
  splash,
  stray,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import {
  type EffectLayout,
  flightMs,
  scatter,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of the moves sent off, or used on oneself (plan 323, twelfth lot). */

const STARE_TINT = new Color4(1, 0.82, 0.3, 1);
const PETAL_TINT = new Color4(1, 0.72, 0.84, 1);
const MOLTEN_TINT = new Color4(1, 0.56, 0.26, 1);
const SEAL_TINT = new Color4(0.86, 0.5, 1, 1);
const IRON_TINT = new Color4(0.8, 0.84, 0.95, 1);
const GRIT_TINT = new Color4(0.86, 0.74, 0.58, 1);
const RAIN_TINT = new Color4(0.62, 0.82, 1, 1);
const GHOST_TINT = new Color4(0.72, 0.5, 0.95, 1);
const MIND_TINT = new Color4(1, 0.6, 0.94, 1);
const NOON_TINT = new Color4(1, 0.86, 0.42, 1);
const STAR_TINT = new Color4(1, 0.93, 0.56, 1);

/** Danse Plumes: down floats and turns all round the target, lower and lower. */
export function featherDanceCast({ context, target }: DedicatedScene): EffectLayout {
  const center = context.worldAt(target);
  const flock = (count: number, startMs: number, turns: number, top: number): Particle[] =>
    orbit("feather", center, {
      count,
      radius: [0.75, 0.5],
      height: [top, -0.35],
      turns,
      startMs,
      lifeMs: 640,
      frameMs: 70,
      loop: looped("feather"),
      scale: 0.7,
    });
  return {
    particles: [...flock(6, 0, 0.75, 1.15), ...flock(5, 110, -0.6, 1.5)],
    impactMs: 240,
  };
}

/** Regard Médusant: a snake's eyes open over the caster, and what they stare at seizes up. */
export function glareCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const stareMs = 210;
  return {
    particles: [
      picture("serpent-eyes", raised(context.worldAt(origin), 1), 0, {
        scale: 1.05,
        frameMs: 58,
        inFront: true,
      }),
      ...[0, 110].map((delayMs) =>
        picture("ring-in", point, stareMs + delayMs, {
          scale: 0.7,
          frameMs: 28,
          tint: STARE_TINT,
          inFront: true,
        }),
      ),
    ],
    impactMs: stareMs + 110,
  };
}

/** Tempête Florale: petals torn into a whirl that opens over the whole zone. */
export function petalBlizzardCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const reach = Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
  const arm = (count: number, startMs: number, height: number, end: number): Particle[] =>
    orbit("petal", center, {
      count,
      radius: [0.2, end],
      height: [height, height * 0.4],
      turns: 1.15,
      startMs,
      lifeMs: 620,
      frameMs: 45,
      loop: looped("petal"),
      scale: 0.8,
    });
  return {
    particles: [
      ...arm(10, 0, 0, reach + 0.3),
      ...arm(9, 70, 0.35, reach * 0.8),
      ...arm(6, 140, 0.8, reach * 0.5),
      ...[0, 130].map((startMs) =>
        swelling(
          "ring",
          context.groundAt(origin),
          context.groundAt(origin),
          startMs,
          400,
          [0.4, 0.75 * reach],
          { loop: null, frameMs: 50, tint: PETAL_TINT, laid: true },
        ),
      ),
    ],
    impactMs: 160,
  };
}

export function petalBlizzardStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("petal", context.worldAt(origin), {
    count: 8,
    reach: 0.8,
    start: 0.25,
    rise: 0.35,
    lifeMs: 360,
    frameMs: 45,
    loop: looped("petal"),
    scale: 0.9 * strength,
    inFront: true,
  });
}

/** Ébullilave: lava wells up on every tile round the caster and gushes out of each pool. */
export function lavaPlumeCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const gushMs = 130;
  return {
    particles: [
      picture("ring", context.groundAt(origin), 0, {
        scale: 1,
        frameMs: 40,
        tint: MOLTEN_TINT,
        laid: true,
      }),
      ...tiles.flatMap((tile, index) => {
        const ground = context.groundAt(tile);
        return [
          picture("lava-pool", ground, index * 30, { scale: 0.52, frameMs: 72, laid: true }),
          planted("lava-gush", ground, gushMs + index * 30, { scale: 0.85, frameMs: 48 }),
        ];
      }),
    ],
    impactMs: gushMs + 60,
  };
}

/** Entrave: a chain draws tight round the target, and a padlock snaps shut on it. */
export function disableCast({ context, target }: DedicatedScene): EffectLayout {
  const center = context.worldAt(target);
  const tightMs = 210;
  const chain = (radius: readonly [number, number], startMs: number, lifeMs: number) =>
    orbit("chain-link", raised(center, -0.1), {
      count: 7,
      radius,
      turns: startMs === 0 ? 0.3 : 0,
      startMs,
      lifeMs,
      heldFrame: 0,
      scale: 0.85,
      tint: IRON_TINT,
    });
  return {
    particles: [
      ...chain([1, 0.52], 0, tightMs),
      ...chain([0.52, 0.52], tightMs, 380),
      picture("padlock", raised(center, 0.95), tightMs - 110, {
        scale: 0.72,
        frameMs: 90,
        lifeMs: 490,
        inFront: true,
      }),
      picture("glint", raised(center, 1.1), tightMs + 70, {
        scale: 1,
        frameMs: 40,
        inFront: true,
      }),
    ],
    impactMs: tightMs,
  };
}

/** Possessif: a seal is drawn on the ground under the caster, and locks away what it knows. */
export function imprisonCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  return {
    particles: [
      picture("seal", ground, 0, { scale: 0.62, frameMs: 82, laid: true }),
      ...orbit("glint", raised(ground, 0.1), {
        count: 8,
        radius: [1.05, 1.05],
        height: [0, 0.9],
        turns: 0.25,
        startMs: 240,
        lifeMs: 360,
        frameMs: 72,
        scale: 0.45,
        tint: SEAL_TINT,
      }),
      picture("padlock", raised(context.worldAt(origin), 1.05), 170, {
        scale: 0.72,
        frameMs: 90,
        lifeMs: 440,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Where Tomberoche's blocks land round the target, and how much later than the first. */
const TOMB_BLOCKS = [
  { x: 0.42, z: 0.42, delayMs: 0 },
  { x: -0.42, z: 0.42, delayMs: 55 },
  { x: 0.42, z: -0.42, delayMs: 110 },
  { x: -0.42, z: -0.42, delayMs: 165 },
] as const;

/** Tomberoche: four great blocks drop round the target and wall it in. */
export function rockTombCast({ context, target }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(target);
  const fallMs = 190;
  return {
    particles: TOMB_BLOCKS.flatMap(({ x, z, delayMs }, block) => {
      const spot = ground.add(new Vector3(x, 0.26, z));
      const above = raised(spot, 3);
      const landsAtMs = delayMs + fallMs;
      const look = { heldFrame: block % 3, scale: 0.5, embedded: true };
      return [
        particle("tomb-rock", above, spot, delayMs, fallMs, UNTINTED, {
          ...look,
          track: (progress) => above.subtract(spot).scaleInPlace(1 - progress * progress),
        }),
        picture("tomb-rock", spot, landsAtMs, { ...look, lifeMs: 640 - landsAtMs }),
        picture("dust-cloud", ground.add(new Vector3(x, 0.15, z)), landsAtMs, {
          scale: 0.4,
          tint: GRIT_TINT,
        }),
      ];
    }),
    impactMs: fallMs,
  };
}

/** Danse Pluie: a cloud gathers over the caster and the rain comes down. */
export function rainDanceCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const cloud = raised(ground, 2.75);
  const drops = 16;
  return {
    particles: [
      picture("rain-cloud", cloud, 0, { scale: 0.82, frameMs: 72, inFront: true }),
      ...Array.from({ length: drops }, (_, drop) => {
        const spot = ground.add(new Vector3(stray(drop) * 0.8, 0.15, stray(drop + drops) * 0.8));
        const startMs = 170 + drop * 22;
        const fallMs = 150;
        return [
          particle("rain-drop", raised(spot, 2.1), spot, startMs, fallMs, UNTINTED, {
            heldFrame: 0,
            scale: 1.1,
          }),
          picture("ring", spot, startMs + fallMs, {
            scale: 0.14,
            frameMs: 22,
            tint: RAIN_TINT,
            laid: true,
          }),
        ];
      }).flat(),
    ],
    impactMs: 0,
  };
}

/** Lien du Destin: a chain of souls turns round the caster and closes on it, a wisp at each end. */
export function destinyBondCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const lifeMs = 620;
  return {
    particles: [
      ...orbit("chain-link", center, {
        count: 14,
        radius: [1.1, 0.55],
        turns: 0.55,
        lifeMs,
        heldFrame: 0,
        scale: 0.9,
        tint: GHOST_TINT,
      }),
      ...orbit("ghost-wisp", center, {
        count: 2,
        radius: [1.1, 0.6],
        height: [0.35, 0.75],
        turns: 1.1,
        lifeMs,
        frameMs: 45,
        loop: looped("ghost-wisp"),
        scale: 1,
      }),
      picture("ring-in", center, 380, {
        scale: 0.7,
        frameMs: 30,
        tint: GHOST_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Force Ajoutée: the power put by comes out as beads, that fly at the target one by one. */
export function storedPowerCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const point = context.worldAt(target);
  const beads = 6;
  const riseMs = 150;
  const everyMs = 45;
  const flight = flightMs(tileDistance(origin, target));
  const look = { loop: looped("power-mote"), frameMs: 40, inFront: true };
  return {
    particles: Array.from({ length: beads }, (_, bead) => {
      const angle = Math.PI * (0.08 + (bead / (beads - 1)) * 0.84);
      const halo = center.add(
        context.screenOffset(Math.cos(angle) * 0.95, 0.2 + Math.sin(angle) * 0.75),
      );
      const leavesAtMs = riseMs + 50 + bead * everyMs;
      return [
        particle("power-mote", center, halo, 0, leavesAtMs, UNTINTED, {
          ...look,
          travelMs: riseMs,
          scale: 0.4,
          scaleTo: 0.95,
        }),
        particle("power-mote", halo, point, leavesAtMs, flight, UNTINTED, {
          ...look,
          scale: 0.95,
        }),
      ];
    }).flat(),
    impactMs: riseMs + 50 + flight,
  };
}

export function storedPowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 90, 180].map((startMs, hit) =>
    picture(
      "ring",
      point.add(context.screenOffset(stray(hit) * 0.2, stray(hit + 5) * 0.2)),
      startMs,
      { scale: 0.5 * strength, frameMs: 28, tint: MIND_TINT, inFront: true },
    ),
  );
}

/** Psycho-Boost: a whirling sphere of mind swells over the caster, then is hurled. */
export function psychoBoostCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const above = raised(context.worldAt(origin), 1.05);
  const point = context.worldAt(target);
  const chargeMs = 260;
  const flight = flightMs(tileDistance(origin, target)) + 40;
  const look = { frameMs: 32, inFront: true };
  return {
    particles: [
      ...gather("power-mote", above, {
        count: 8,
        radius: 1,
        everyMs: 18,
        lifeMs: 130,
        scale: 0.4,
        inFront: true,
      }),
      swelling("psycho-sphere", above, above, 0, chargeMs, [0.1, 0.62], look),
      swelling("psycho-sphere", above, point, chargeMs, flight, [0.62, 0.72], look),
    ],
    impactMs: chargeMs + flight,
  };
}

export function psychoBoostStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("psycho-sphere", point, point, 0, 230, [0.72 * strength, 0.1], {
      frameMs: 26,
      inFront: true,
    }),
    ...[60, 150].map((startMs, ring) =>
      picture("ring", point, startMs, {
        scale: (0.75 + ring * 0.3) * strength,
        frameMs: 34,
        tint: MIND_TINT,
        inFront: true,
      }),
    ),
    ...splash("power-mote", point, {
      count: 9,
      reach: 1.05,
      start: 0.3,
      startMs: 100,
      lifeMs: 300,
      loop: looped("power-mote"),
      frameMs: 40,
      scale: 0.8 * strength,
      scaleTo: 0.2,
      inFront: true,
    }),
  ];
}

/** Zénith: a full sun climbs above the caster and beats down on the ground. */
export function sunnyDayCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const zenith = raised(ground, 2.5);
  const climbMs = 240;
  return {
    particles: [
      swelling("blazing-sun", raised(ground, 0.8), zenith, 0, climbMs, [0.2, 0.58], {
        frameMs: 60,
        behind: true,
      }),
      swelling("blazing-sun", zenith, zenith, climbMs, 420, [0.58, 0.64], {
        frameMs: 60,
        behind: true,
      }),
      ...[0, 150].map((delayMs) =>
        picture("ring", ground, climbMs + delayMs, {
          scale: 1.15,
          frameMs: 40,
          tint: NOON_TINT,
          laid: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

/** Bulles d'O: a crowd of bubbles drifts up the cone, no two at the same pace. */
export function bubbleBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, launch } = scene;
  const lifeMs = 340;
  return {
    particles: coneLanes(scene).flatMap(({ to }, lane) => {
      const end = context.worldAt(to);
      return Array.from({ length: 4 }, (_, shot) => {
        const seed = lane * 4 + shot;
        const tip = end.add(context.screenOffset(stray(seed) * 0.4, stray(seed + 40) * 0.4));
        const startMs = shot * 75 + lane * 20;
        const size = 0.55 + scatter(seed + 80) * 0.55;
        return [
          swelling("bubble", launch, tip, startMs, lifeMs, [size * 0.5, size], {
            frameMs: 60,
            inFront: true,
          }),
          picture("bubble-pop", tip, startMs + lifeMs, {
            scale: size * 0.8,
            frameMs: 32,
            inFront: true,
          }),
        ];
      }).flat();
    }),
    impactMs: 170,
  };
}

/** The bands of a northern light, side by side. */
const AURORA_LANES: readonly RayLane[] = [
  { side: -0.24, width: 0.16, tint: new Color4(0.5, 1, 0.72, 1), lingerMs: 200 },
  { side: -0.08, width: 0.16, tint: new Color4(0.5, 0.94, 1, 1), lingerMs: 150 },
  { side: 0.08, width: 0.16, tint: new Color4(0.66, 0.68, 1, 1), lingerMs: 150 },
  { side: 0.24, width: 0.16, tint: new Color4(1, 0.62, 0.94, 1), lingerMs: 200 },
];

/** Onde Boréale: a ray in the colours of the northern lights, snow falling out of it. */
export function auroraBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const growMs = tileDistance(origin, end) * 45;
  return {
    particles: [
      ...rays(context, launch, tip, AURORA_LANES, { startMs: 0, growMs, holdMs: growMs + 260 }),
      ...Array.from({ length: 9 }, (_, flake) => {
        const from = Vector3.Lerp(launch, tip, (flake + 0.5) / 9);
        return particle(
          "snowflake",
          from,
          from.add(context.screenOffset(stray(flake) * 0.3, -0.55)),
          60 + flake * 28,
          380,
          UNTINTED,
          { heldFrame: flake % 3, scale: 0.95, inFront: true },
        );
      }),
    ],
    impactMs: growMs,
  };
}

export function auroraBeamStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return AURORA_LANES.flatMap(({ tint }, band) =>
    splash("glint", point, {
      count: 2,
      reach: 0.65,
      start: 0.3,
      seed: band * 7,
      startMs: band * 45,
      lifeMs: 230,
      frameMs: 44,
      scale: 0.7 * strength,
      tint,
      inFront: true,
    }),
  );
}

/** Météores: a flight of stars, each on its own curve, that all find their mark. */
export function swiftCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target)) + 60;
  const back = launch.subtract(point);
  return {
    particles: Array.from({ length: 6 }, (_, star) => {
      const aside = context.screenOffset(stray(star) * 0.7, stray(star + 20) * 0.7);
      const track = (progress: number): Vector3 =>
        back.scale(1 - progress).addInPlace(aside.scale(Math.sin(progress * Math.PI)));
      // The star, then two paler ones on its heels.
      return [0, 1, 2].map((echo) =>
        particle(
          "gold-star",
          launch,
          point,
          star * 52 + echo * 30,
          flight,
          new Color4(1, 1, 1, 1 - echo * 0.4),
          {
            track,
            heldFrame: 0,
            scale: 0.85 - echo * 0.25,
            angle: star * 0.7,
            inFront: true,
          },
        ),
      );
    }).flat(),
    impactMs: flight,
  };
}

export function swiftStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("glint", context.worldAt(origin), {
    count: 6,
    reach: 0.65,
    start: 0.2,
    lifeMs: 240,
    frameMs: 46,
    scale: 0.9 * strength,
    tint: STAR_TINT,
    inFront: true,
  });
}

/** Giclédo: the caster spouts like a whale, and the water comes down on the whole cone. */
export function waterSpoutCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const blowhole = raised(ground, 1.9);
  const airMs = 300;
  const everyMs = 60;
  return {
    particles: [
      planted("water-column", ground, 0, { scale: 0.95, frameMs: 34, behind: true }),
      ...tiles.flatMap((tile, index) => {
        const spot = context.groundAt(tile);
        const startMs = 70 + (tileDistance(origin, tile) - 1) * everyMs + (index % 2) * 30;
        return [
          ...[stray(index) * 0.2].map((right, drop) =>
            particle(
              "water-drop",
              blowhole,
              spot.add(context.screenOffset(right, 0.1)),
              startMs + drop * 45,
              airMs,
              UNTINTED,
              { arc: 1.1, loop: [1, 4], frameMs: 70, scale: 0.7, inFront: true },
            ),
          ),
          planted("splash", spot, startMs + airMs, { scale: 0.8, frameMs: 40 }),
        ];
      }),
    ],
    impactMs: 70 + airMs,
  };
}

export function waterSpoutStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("water-ripple", context.groundAt(origin), 0, {
      scale: 0.7 * strength,
      frameMs: 45,
      laid: true,
    }),
  ];
}

/** Boule Roc: a rolling stone, hurled hard, a line of dust behind it. */
export function rockBlastCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target));
  return {
    particles: [
      streak("beam-body", context, launch, point, {
        startMs: 0,
        lifeMs: flight + 90,
        travelMs: flight,
        scale: 0.2,
        scaleTo: 0.02,
        tint: GRIT_TINT,
        inFront: true,
      }),
      particle("rolling-stone", launch, point, 0, flight, UNTINTED, {
        loop: looped("rolling-stone"),
        frameMs: 28,
        scale: 0.85,
        inFront: true,
      }),
    ],
    impactMs: flight,
  };
}

export function rockBlastStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("shock-star", point, 0, { scale: 0.6 * strength, frameMs: 26, inFront: true }),
    particle("rolling-stone", point, point.add(context.screenOffset(0.7, 0.1)), 0, 260, UNTINTED, {
      arc: 0.6,
      loop: looped("rolling-stone"),
      frameMs: 34,
      scale: 0.6,
      inFront: true,
    }),
    ...splash("projectile-rock", point, {
      count: 6,
      reach: 0.75,
      start: 0.25,
      lifeMs: 280,
      arc: 0.4,
      scale: 0.7 * strength,
      variants: true,
      inFront: true,
    }),
  ];
}
