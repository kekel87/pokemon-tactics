import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Position } from "@pokemon-tactic/core";
import {
  type DedicatedScene,
  fall,
  jet,
  looped,
  picture,
  planted,
  raised,
  splash,
  stray,
  streak,
  swelling,
  tileDelayMs,
  UNTINTED,
  untilSound,
} from "./babylon-effect-bricks.js";
import {
  type EffectLayout,
  flightMs,
  pointAlong,
  scatter,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects that play out on the tiles themselves: cracks, boulders, dust (plan 323). */

const EARTH_TINT = new Color4(0.78, 0.6, 0.4, 1);
const BOULDER_TINT = new Color4(0.74, 0.66, 0.58, 1);
/** Two shades, so neighbouring blades stand apart. */
const STONE_TINTS = [BOULDER_TINT, new Color4(0.5, 0.42, 0.36, 1)] as const;
const DUST_TINT = new Color4(0.86, 0.76, 0.62, 1);
const MAGMA_TINT = new Color4(1, 0.55, 0.2, 1);
const DRAGON_TINT = new Color4(0.62, 0.45, 1, 1);
const CALTROP_TINT = new Color4(0.85, 0.85, 0.95, 1);
const SPIN_TINT = new Color4(0.75, 0.93, 1, 1);
const THREAD_TINT = new Color4(1, 1, 1, 0.8);
const ICE_TINT = new Color4(0.62, 0.92, 1, 1);
/** The gust's widest turn; its first pictures are still opening out. */
const SPIN_FRAMES = [8, 11] as const;

/** Séisme: its three shocks' sounds, after the attack starts. */
const QUAKE_SHOCKS_AT_MS = [450, 850, 1250] as const;

/** A jagged bolt's outline, darkened: its thin picture, then its wide branching one. */
const CRACK_TINT = new Color4(0.2, 0.12, 0.08, 1);
const CRACK_THIN_FRAME = 0;
const CRACK_WIDE_FRAME = 2;

/** The neighbour a shock comes through on its way from the caster to a tile. */
function towardsCaster(origin: Position, tile: Position): Position {
  const awayX = tile.x - origin.x;
  const awayY = tile.y - origin.y;
  return Math.abs(awayX) >= Math.abs(awayY)
    ? { x: tile.x - Math.sign(awayX), y: tile.y }
    : { x: tile.x, y: tile.y - Math.sign(awayY) };
}

/**
 * Séisme: the ground splits. Cracks run out from the caster tile by tile on the first shock, gape on
 * the next ones, and every shock throws clods and dust off the zone. Each crack joins two tiles'
 * tops, so the whole follows the relief and stops at the map's edge.
 */
export function earthquakeCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  // A swing slower than the first sound pushes the three shocks back together.
  const leadMs = Math.min(scene.sinceAttackStartMs, QUAKE_SHOCKS_AT_MS[0]);
  const [firstMs, secondMs, thirdMs] = QUAKE_SHOCKS_AT_MS.map((atMs) => atMs - leadMs) as [
    number,
    number,
    number,
  ];
  const closedMs = thirdMs + 450;
  const particles = tiles.flatMap((tile, index) => {
    const ground = context.groundAt(tile);
    const from = context.groundAt(towardsCaster(origin, tile));
    const to = ground.add(ground.subtract(from).scaleInPlace(0.3));
    const angle = pointAlong(context.screenAngle(from, to));
    const delayMs = tileDelayMs(scene, tile);
    const crack = (
      startMs: number,
      endMs: number,
      travelMs: number,
      heldFrame: number,
      scale: number,
    ): Particle =>
      particle("crack", from, to, startMs, endMs - startMs, CRACK_TINT, {
        travelMs,
        stretched: true,
        angle,
        heldFrame,
        scale,
        mirrored: index % 2 === 0,
      });
    const throws = [firstMs, secondMs, thirdMs].flatMap((shockMs, shock) => {
      const seed = (shock * tiles.length + index) * 5;
      return [
        picture("dust-cloud", raised(ground, 0.1), shockMs + delayMs, {
          scale: 0.4,
          frameMs: 55,
          tint: DUST_TINT,
        }),
        ...splash("projectile-rock", ground, {
          count: 2,
          reach: 0.4,
          start: 0.15,
          lifeMs: 340,
          startMs: shockMs + delayMs,
          arc: 0.5 + 0.5 * scatter(seed),
          variants: true,
          tint: EARTH_TINT,
          scale: 0.65,
          seed,
        }),
      ];
    });
    return [
      crack(firstMs + delayMs, secondMs + delayMs, 90, CRACK_THIN_FRAME, 0.8),
      crack(secondMs + delayMs, closedMs, 0, CRACK_WIDE_FRAME, 1),
      ...throws,
    ];
  });
  return { particles, impactMs: firstMs + 120 };
}

export function earthquakeStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("dust-cloud", raised(context.groundAt(origin), 0.3), 0, {
      scale: 0.6 * strength,
      tint: DUST_TINT,
      inFront: true,
    }),
  ];
}

/** Piège de Roc: stones thrown out, that take root and hover around the chosen tile. */
export function stealthRockCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const ground = context.groundAt(target);
  const landMs = Math.max(untilSound(scene, 300, 0), flightMs(tileDistance(origin, target)) + 80);
  const stones = Array.from({ length: 5 }, (_, stone) => {
    const angle = (stone / 5) * Math.PI * 2;
    const spot = ground.add(new Vector3(Math.cos(angle) * 0.4, 0.1, Math.sin(angle) * 0.4));
    return particle("stone-shard", launch, spot, stone * 25, landMs, UNTINTED, {
      heldFrame: 7,
      arc: 0.9 + stone * 0.12,
      scale: 1.2,
    });
  });
  const settledMs = landMs + 100;
  const hovering = raised(ground, 0.35);
  return {
    particles: [
      ...stones,
      ...splash("dust-cloud", ground, {
        count: 5,
        reach: 0.55,
        start: 0.25,
        lifeMs: 325,
        frameMs: 65,
        startMs: landMs,
        scale: 0.45,
        tint: DUST_TINT,
      }),
      picture("stealth-rock-back", hovering, settledMs, {
        scale: 1.5,
        frameMs: 55,
        embedded: true,
      }),
      picture("stealth-rock-front", hovering, settledMs, {
        scale: 1.5,
        frameMs: 55,
        inFront: true,
      }),
    ],
    impactMs: landMs,
  };
}

/** Éboulement: its three rumbles' sounds. */
const SLIDE_WAVES_AT_MS = [350, 650, 950] as const;

/** Éboulement: boulders dropping on the cone in three waves, bursting where they hit. */
export function rockSlideCast(scene: DedicatedScene): EffectLayout {
  const { context, tiles } = scene;
  const fallMs = 260;
  const leadMs = Math.min(scene.sinceAttackStartMs, SLIDE_WAVES_AT_MS[0] - fallMs);
  const particles = tiles.flatMap((tile, index) =>
    SLIDE_WAVES_AT_MS.flatMap((atMs, wave) => {
      const seed = index * SLIDE_WAVES_AT_MS.length + wave;
      const spot = context
        .groundAt(tile)
        .add(new Vector3(stray(seed) * 0.28, 0.2, stray(seed + 50) * 0.28));
      const landsAtMs = atMs - leadMs + (index % 3) * 45;
      const boulder = {
        scale: 0.55 + 0.35 * scatter(seed + 9),
        tint: BOULDER_TINT,
        loop: looped("boulder"),
        frameMs: 70,
      };
      const bounce = spot.add(new Vector3(stray(seed + 20) * 0.45, 0, stray(seed + 30) * 0.45));
      return [
        fall("boulder", spot, { ...boulder, landsAtMs, fallMs, height: 3.2 }),
        particle("boulder", spot, bounce, landsAtMs, 230, BOULDER_TINT, { ...boulder, arc: 0.35 }),
        picture("dust-cloud", spot, landsAtMs, { scale: 0.6, tint: DUST_TINT }),
      ];
    }),
  );
  return { particles, impactMs: SLIDE_WAVES_AT_MS[0] - leadMs };
}

export function rockSlideStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("projectile-rock", context.worldAt(origin), {
    count: 8,
    reach: 0.8,
    start: 0.2,
    lifeMs: 360,
    arc: 0.5,
    variants: true,
    tint: EARTH_TINT,
    scale: strength,
    inFront: true,
  });
}

/** Telluriforce: the ground lights up under the target, then erupts, fire jets all around. */
export function earthPowerCast({ context, target }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(target);
  const burstMs = 280;
  const vents = 6;
  return {
    particles: [
      ...[0, 130].map((startMs) =>
        picture("ring-in", ground, startMs, {
          scale: 1.2,
          squash: 0.5,
          frameMs: 35,
          tint: MAGMA_TINT,
        }),
      ),
      planted("eruption", ground, burstMs - 100, { scale: 1.25, frameMs: 28, inFront: true }),
      ...Array.from({ length: vents }, (_, vent) => {
        const angle = (vent / vents) * Math.PI * 2 + 0.4;
        const spot = ground.add(new Vector3(Math.cos(angle), 0, Math.sin(angle)).scaleInPlace(0.5));
        return planted("eruption-flame", spot, burstMs + (vent % 3) * 70, {
          scale: 0.8,
          frameMs: 45,
          lifeMs: 380,
          loop: looped("eruption-flame"),
        });
      }),
      ...splash("projectile-rock", ground, {
        count: 7,
        reach: 0.95,
        start: 0.2,
        lifeMs: 420,
        startMs: burstMs,
        arc: 0.9,
        variants: true,
        tint: MAGMA_TINT,
        scale: 0.9,
      }),
    ],
    impactMs: burstMs,
  };
}

/** The row of a Dir8 strip that points up the screen. */
const UPWARDS_ROW = 4;

/** Where Lame de Roc's blades come out, around the target, and how tall each stands. */
const STONE_BLADES: readonly (readonly [number, number, number])[] = [
  [0, -0.36, 1.35],
  [0.32, -0.08, 1.2],
  [-0.32, -0.08, 1.1],
  [0, 0.08, 1.7],
  [0, 0.4, 0.95],
];

/** Lame de Roc: blades of stone thrust up out of the ground, where Éboulement falls from the sky. */
export function stoneEdgeCast(scene: DedicatedScene): EffectLayout {
  const { context, target } = scene;
  const ground = context.groundAt(target);
  const thrustMs = untilSound(scene, 300, 60);
  const riseMs = 110;
  const holdMs = 300;
  const blades = STONE_BLADES.flatMap(([x, z, size], blade) => {
    const foot = ground.add(new Vector3(x, 0, z));
    const middle = raised(foot, size * 0.28);
    const startMs = thrustMs + blade * 15;
    const look = {
      row: UPWARDS_ROW,
      tint: STONE_TINTS[blade % 2] ?? BOULDER_TINT,
      inFront: z > 0,
    };
    return [
      swelling("stone-spikes", foot, middle, startMs, riseMs, [size * 0.3, size], look),
      swelling("stone-spikes", middle, middle, startMs + riseMs, holdMs, [size, size], look),
    ];
  });
  return {
    particles: [
      ...blades,
      ...splash("dust-cloud", ground, {
        count: 6,
        reach: 0.75,
        start: 0.3,
        lifeMs: 325,
        frameMs: 65,
        startMs: thrustMs,
        scale: 0.45,
        tint: DUST_TINT,
      }),
      ...splash("projectile-rock", raised(ground, 0.3), {
        count: 9,
        reach: 0.95,
        start: 0.25,
        lifeMs: 340,
        startMs: thrustMs + riseMs + holdMs,
        arc: 0.4,
        variants: true,
        tint: EARTH_TINT,
        scale: 0.9,
        inFront: true,
      }),
    ],
    impactMs: thrustMs + riseMs,
  };
}

/** Picots: a handful of caltrops thrown out, that bounce, settle and catch the light. */
export function spikesCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const ground = context.groundAt(target);
  const flight = Math.max(220, flightMs(tileDistance(origin, target)));
  const caltrops = Array.from({ length: 8 }, (_, index) => {
    const angle = index * 2.4;
    const reach = 0.12 + 0.5 * Math.sqrt(index / 8);
    const spot = ground.add(new Vector3(Math.cos(angle) * reach, 0.06, Math.sin(angle) * reach));
    const near = Vector3.Lerp(spot, ground, 0.35);
    const startMs = index * 15;
    const look = { heldFrame: 0, scale: 1.6, mirrored: index % 2 === 0 };
    return [
      particle("caltrop", launch, near, startMs, flight, CALTROP_TINT, { ...look, arc: 0.8 }),
      particle("caltrop", near, spot, startMs + flight, 440, CALTROP_TINT, {
        ...look,
        travelMs: 130,
      }),
      picture("glint", raised(spot, 0.1), flight + 200 + index * 20, {
        scale: 0.95,
        frameMs: 40,
        inFront: true,
      }),
    ];
  });
  return { particles: caltrops.flat(), impactMs: flight };
}

/** Draco-Météore: its three crashes' sounds. */
const METEORS_AT_MS = [1450, 1800, 1950] as const;

/**
 * Draco-Météore: a dragon's light shot at the sky, that comes back down as burning rocks on the
 * whole zone, wave after wave.
 */
export function dracoMeteorCast(scene: DedicatedScene): EffectLayout {
  const { context, launch, target, tiles } = scene;
  const leadMs = Math.min(scene.sinceAttackStartMs, 500);
  const [firstMs, ...nextMs] = METEORS_AT_MS.map((atMs) => atMs - leadMs) as [number, ...number[]];
  const fallMs = 420;
  const slope = context.screenOffset(-0.9, 0);
  const zenith = raised(context.groundAt(target), 3.6).add(slope);
  const riseMs = 420;
  // The aimed tile is hit first, by the biggest rock; the others share the following waves.
  const rocks = tiles.flatMap((tile, index) => {
    const aimed = tileDistance(tile, target) === 0;
    const landings = aimed ? [firstMs, nextMs.at(-1) ?? firstMs] : [nextMs[index % 2] ?? firstMs];
    return landings.map((landsAtMs, wave) => ({
      spot: raised(context.groundAt(tile), 0.15),
      landsAtMs: landsAtMs - (aimed ? 0 : (index % 3) * 60),
      size: aimed && wave === 0 ? 1.25 : 0.8,
    }));
  });
  return {
    particles: [
      ...[0, 40, 80, 120].map((startMs, echo) =>
        swelling(
          "projectile-dragon",
          launch,
          zenith,
          startMs,
          riseMs,
          [1.6 - echo * 0.3, 0.8 - echo * 0.15],
          { inFront: true },
        ),
      ),
      picture("ring", zenith, riseMs, { scale: 1.6, tint: DRAGON_TINT, inFront: true }),
      ...rocks.flatMap(({ spot, landsAtMs, size }) => [
        // A tail of flames, then the rock it wraps.
        ...[3, 2, 1].map((lag) =>
          fall("projectile-fire", spot, {
            landsAtMs: landsAtMs + lag * 35,
            fallMs,
            height: 3.6,
            drift: slope,
            loop: looped("projectile-fire"),
            scale: size * (2.2 - lag * 0.4),
            inFront: true,
          }),
        ),
        fall("boulder", spot, {
          landsAtMs,
          fallMs,
          height: 3.6,
          drift: slope,
          loop: looped("boulder"),
          scale: size,
          tint: DRAGON_TINT,
          inFront: true,
        }),
        picture("meteor-blast", raised(spot, 0.2), landsAtMs, {
          scale: size * 0.55,
          frameMs: 34,
          inFront: true,
        }),
        picture("ring", spot, landsAtMs, { scale: size * 1.5, squash: 0.5, tint: DRAGON_TINT }),
        ...splash("projectile-rock", spot, {
          count: 5,
          reach: 0.9 * size,
          start: 0.2,
          lifeMs: 280,
          startMs: landsAtMs + 40,
          arc: 0.6,
          variants: true,
          tint: DRAGON_TINT,
          scale: size,
        }),
      ]),
    ],
    impactMs: firstMs,
  };
}

/** Tour Rapide: the caster spins like a top, sweeping the dust off every tile around it. */
export function rapidSpinCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const ground = context.groundAt(origin);
  const spinMs = 560;
  return {
    particles: [
      ...[0.15, 0.5, 0.85].map((height, turn) =>
        picture("gust", raised(ground, height), turn * 25, {
          loop: SPIN_FRAMES,
          frameMs: 30,
          lifeMs: spinMs,
          scale: 0.95 + turn * 0.2,
          mirrored: turn === 1,
          tint: turn === 1 ? SPIN_TINT : UNTINTED,
          inFront: true,
        }),
      ),
      ...tiles.flatMap((tile, index) => {
        const spot = raised(context.groundAt(tile), 0.12);
        return [0, 200].map((delay) =>
          particle(
            "dust-cloud",
            Vector3.Lerp(ground, spot, 0.45),
            Vector3.Lerp(ground, spot, 1.3),
            delay + (index % 3) * 35,
            340,
            DUST_TINT,
            { frameMs: 68, scale: 0.42 },
          ),
        );
      }),
    ],
    impactMs: 0,
  };
}

/** Toile Gluante: threads spat at the tile, that a whole web spreads out from. */
export function stickyWebCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const ground = raised(context.groundAt(target), 0.05);
  const flight = flightMs(tileDistance(origin, target));
  // On the second of its sounds, unless that would hold the web back too long.
  const landsAtMs = Math.min(untilSound(scene, 500, flight), flight + 200);
  const spinMs = landsAtMs - flight;
  const frameMs = 75;
  return {
    particles: [
      ...jet("thread", launch, ground, {
        shots: 12,
        everyMs: Math.max(12, spinMs / 12),
        flightMs: flight,
        scales: [0.8, 1.3],
        frameMs: 40,
        inFront: true,
      }),
      streak("beam-body", context, launch, ground, {
        startMs: 0,
        lifeMs: landsAtMs + 60,
        travelMs: flight,
        scale: 0.06,
        tint: THREAD_TINT,
      }),
      picture("web", ground, landsAtMs, { scale: 2, squash: 0.55, frameMs }),
    ],
    impactMs: landsAtMs,
  };
}

/** Chute Glace: icicles drop from the sky in a row, and stand a beat where they struck. */
export function icicleCrashCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const ground = context.groundAt(target);
  const hitMs = Math.min(untilSound(scene, 450, 220), flightMs(tileDistance(origin, target)) + 370);
  const icicles = [
    { side: 0, delayMs: 0, scale: 2.7 },
    { side: -0.45, delayMs: 70, scale: 2.2 },
    { side: 0.45, delayMs: 120, scale: 2.2 },
    { side: -0.2, delayMs: 180, scale: 2 },
    { side: 0.25, delayMs: 230, scale: 2 },
  ];
  return {
    particles: icicles.flatMap(({ side, delayMs, scale }) => {
      const spot = raised(ground, 0.4).add(context.screenOffset(side, 0));
      const landsAtMs = hitMs + delayMs;
      return [
        fall("icicle", spot, { landsAtMs, fallMs: 200, height: 2.6, scale, inFront: true }),
        picture("icicle", spot, landsAtMs, { scale, lifeMs: 110, inFront: true }),
        ...splash("status-frozen", spot, {
          count: 4,
          reach: 0.7,
          start: 0.15,
          lifeMs: 280,
          startMs: landsAtMs + 90,
          arc: 0.4,
          variants: true,
          seed: delayMs,
          inFront: true,
        }),
      ];
    }),
    impactMs: hitMs,
  };
}

export function icicleCrashStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("ring", context.groundAt(origin), 0, {
      scale: 1.5 * strength,
      squash: 0.5,
      frameMs: 42,
      tint: ICE_TINT,
    }),
    picture("ice-sparkle", context.worldAt(origin), 60, {
      scale: 2 * strength,
      frameMs: 45,
      inFront: true,
    }),
  ];
}
