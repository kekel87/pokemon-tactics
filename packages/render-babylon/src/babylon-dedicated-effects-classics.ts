import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Position } from "@pokemon-tactic/core";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import {
  type DedicatedScene,
  farthestTile,
  gather,
  looped,
  picture,
  planted,
  type RayLane,
  raised,
  rays,
  ringFacing,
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
  ORB_MIDDLE_FRAMES,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS, type MoveEffectStripKey } from "./move-effect-atlas.js";

/* Dedicated effects of the moves most played and best known (plan 323, eighth lot). */

const VITAL_TINT = new Color4(0.55, 1, 0.4, 1);
const VOICE_TINT = new Color4(1, 0.96, 0.75, 1);
const FILTH_TINT = new Color4(0.62, 0.45, 0.62, 1);
const SILVER_TINT = new Color4(0.78, 0.9, 1, 1);
const STEEL_TINT = new Color4(0.5, 0.66, 0.85, 0.9);
const SLUDGE_TINT = new Color4(0.7, 0.3, 0.85, 1);
const DRAGON_TINT = new Color4(0.5, 0.45, 1, 1);
const SNOW_TINT = new Color4(0.85, 0.95, 1, 0.9);
const SUN_TINT = new Color4(1, 0.95, 0.45, 1);
const SUN_LEAF_TINT = new Color4(0.55, 0.95, 0.3, 0.9);
const BLAZE_TINT = new Color4(1, 0.55, 0.2, 1);
const FURY_TINT = new Color4(1, 0.35, 0.3, 1);
const SMOKE_TINT = new Color4(0.55, 0.52, 0.55, 0.9);
const SPARK_TINT = new Color4(1, 0.93, 0.35, 1);

/** The ring strip's width in tiles, once lying on the ground at scale 1. */
const RING_TILES = MOVE_EFFECT_STRIPS.ring.frameWidth / BABYLON_SPRITE_PIXELS_PER_UNIT;

/** The laid rings of an area around the caster, one after the other, ending on its edge. */
function areaRings(
  { context, origin, tiles }: DedicatedScene,
  startsMs: readonly number[],
  tint: Color4,
): Particle[] {
  const reach = Math.max(0, ...tiles.map((tile) => tileDistance(origin, tile)));
  return startsMs.map((startMs) =>
    picture("ring", context.groundAt(origin), startMs, {
      scale: (2 * reach + 0.6) / RING_TILES,
      laid: true,
      tint,
    }),
  );
}

/** The columns of a cone running away from the caster: where each starts and ends, middle first. */
function coneLanes({ origin, tiles }: DedicatedScene): { from: Position; to: Position }[] {
  const sumX = tiles.reduce((sum, tile) => sum + tile.x - origin.x, 0);
  const sumY = tiles.reduce((sum, tile) => sum + tile.y - origin.y, 0);
  const runsAlongX = Math.abs(sumX) >= Math.abs(sumY);
  const columns = new Map<number, Position[]>();
  for (const tile of tiles) {
    const column = runsAlongX ? tile.y - origin.y : tile.x - origin.x;
    columns.set(column, [...(columns.get(column) ?? []), tile]);
  }
  return [...columns]
    .sort(([a], [b]) => Math.abs(a) - Math.abs(b))
    .map(([, column]) => {
      const ranked = column.sort((a, b) => tileDistance(origin, a) - tileDistance(origin, b));
      return { from: ranked[0] ?? origin, to: ranked.at(-1) ?? origin };
    });
}

/** Vampi-Poing: a big fist lands, and green life wells up around it. */
export function drainPunchStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("fist", point, point, 0, 330, [strength, 0.75 * strength], {
      loop: null,
      heldFrame: 0,
      inFront: true,
    }),
    picture("ring", point, 40, { scale: 0.55 * strength, tint: VITAL_TINT, inFront: true }),
    ...splash("orb", point, {
      count: 8,
      reach: 0.75 * strength,
      start: 0.35,
      lifeMs: 300,
      startMs: 60,
      scale: 0.13,
      loop: ORB_MIDDLE_FRAMES,
      tint: VITAL_TINT,
      inFront: true,
    }),
  ];
}

/** What Vampi-Poing takes: a short string of green lights, from the target to the fist's owner. */
export function drainPunchReturn({ context, origin, target }: DedicatedScene): Particle[] {
  const from = context.worldAt(target);
  const to = context.worldAt(origin);
  return [
    ...Array.from({ length: 10 }, (_, mote) =>
      particle("orb", from, to, mote * 26, 380, VITAL_TINT, {
        scale: 0.16,
        scaleTo: 0.08,
        arc: 0.2 + (mote % 2) * 0.4,
        loop: ORB_MIDDLE_FRAMES,
        inFront: true,
      }),
    ),
    ...[0, 160].map((delay) =>
      picture("absorb-mote", to, 380 + delay, { scale: 1.2, frameMs: 28, inFront: true }),
    ),
  ];
}

/** Mégaphone: rings of sound leaving the mouth, as wide as the cone where they die. */
export function hyperVoiceCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const middle = coneLanes(scene)[0]?.to ?? scene.target;
  const end = context.worldAt(middle);
  const angle = context.screenAngle(launch, end);
  const reach = Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
  const lifeMs = 330;
  return {
    particles: Array.from({ length: 5 }, (_, ring) =>
      swelling("wave", launch, end, ring * 85, lifeMs, [0.35, 0.52 * reach], {
        ...ringFacing(angle),
        loop: null,
        heldFrame: 9,
        tint: ring % 2 === 0 ? VOICE_TINT : UNTINTED,
        inFront: true,
      }),
    ),
    impactMs: 170,
  };
}

export function hyperVoiceStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 90].map((startMs) =>
    picture("ring", point, startMs, {
      scale: 0.5 * strength,
      frameMs: 34,
      tint: VOICE_TINT,
      inFront: true,
    }),
  );
}

/** Détricanon: a ball of filth stuck with rubbish, lobbed, that bursts all over the area. */
export function gunkShotCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target, tiles } = scene;
  const distance = tileDistance(origin, target);
  const landMs = Math.max(380, flightMs(distance));
  const landing = context.worldAt(target);
  return {
    particles: [
      particle("garbage-ball", launch, landing, 0, landMs, UNTINTED, {
        scale: 0.6,
        scaleTo: 1.25,
        arc: 0.7 + distance / 4,
        loop: looped("garbage-ball"),
        inFront: true,
      }),
      ...tiles.flatMap((tile, index) => {
        const ground = raised(context.groundAt(tile), 0.12);
        return [
          picture("dust-cloud", ground, landMs + tileDistance(target, tile) * 60, {
            scale: 0.6,
            frameMs: 75,
            tint: FILTH_TINT,
          }),
          ...[0, 1].map((bit) =>
            particle(
              "rubbish",
              landing,
              ground.add(
                new Vector3(stray(index * 5 + bit) * 0.3, 0, stray(index * 5 + bit + 2) * 0.3),
              ),
              landMs,
              520,
              UNTINTED,
              {
                travelMs: 280 + bit * 70,
                arc: 0.8 + bit * 0.25,
                heldFrame: (index + bit * 2) % MOVE_EFFECT_STRIPS.rubbish.frames,
                angle: stray(index + bit * 9) * 1.2,
                inFront: true,
              },
            ),
          ),
        ];
      }),
    ],
    impactMs: landMs,
  };
}

export function gunkShotStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("status-poisoned", context.worldAt(origin), {
    count: 6,
    reach: 0.55,
    start: 0.3,
    rise: 0.45,
    lifeMs: 420,
    frameMs: 52,
    scale: 0.9 * strength,
    inFront: true,
  });
}

/** Lame Feuille: two broad green cuts crossed on the target, leaves torn off by each. */
export function leafBladeStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...[0, 110].map((startMs, cut) =>
      picture("leaf-cut", point, startMs, {
        scale: 0.85 * strength,
        frameMs: 36,
        mirrored: cut === 1,
        inFront: true,
      }),
    ),
    ...splash("leaf", point, {
      count: 7,
      reach: 0.75,
      start: 0.2,
      lifeMs: 340,
      startMs: 70,
      arc: 0.35,
      loop: looped("leaf"),
      frameMs: 40,
      scale: 0.7,
      inFront: true,
    }),
  ];
}

const FLASH_CANNON_LANES: readonly RayLane[] = [
  { side: 0, width: 0.24, tint: UNTINTED, lingerMs: 120 },
  { side: -0.2, width: 0.14, tint: SILVER_TINT, lingerMs: 60 },
  { side: 0.2, width: 0.14, tint: SILVER_TINT, lingerMs: 60 },
  { side: -0.32, width: 0.09, tint: STEEL_TINT, lingerMs: 0 },
  { side: 0.32, width: 0.09, tint: STEEL_TINT, lingerMs: 0 },
];

/** Luminocanon: light gathers in a silver ball, then leaves in one short, bright, straight shot. */
export function flashCannonCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const chargeMs = 240;
  const growMs = tileDistance(origin, end) * 30;
  const holdMs = growMs + 210;
  const facing = ringFacing(context.screenAngle(launch, tip));
  return {
    particles: [
      ...gather("glint", launch, {
        count: 9,
        radius: 0.7,
        everyMs: 14,
        lifeMs: 130,
        frameMs: 26,
        scale: 0.5,
        inFront: true,
      }),
      swelling("orb", launch, launch, 0, chargeMs, [0.04, 0.24], {
        loop: ORB_MIDDLE_FRAMES,
        tint: SILVER_TINT,
        inFront: true,
      }),
      ...rays(context, launch, tip, FLASH_CANNON_LANES, { startMs: chargeMs, growMs, holdMs }),
      // Rings shaken off the ray as it leaves.
      ...[0.2, 0.55, 0.9].map((share, ring) => {
        const point = Vector3.Lerp(launch, tip, share);
        return swelling("wave", point, point, chargeMs + ring * 40, 230, [0.5, 0.95], {
          ...facing,
          loop: null,
          heldFrame: 8,
          tint: SILVER_TINT,
          inFront: true,
        });
      }),
    ],
    impactMs: chargeMs + growMs,
  };
}

export function flashCannonStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("steel-burst", point, 0, { scale: 0.6 * strength, frameMs: 28, inFront: true }),
    picture("ring", point, 0, { scale: 0.5 * strength, tint: SILVER_TINT, inFront: true }),
  ];
}

/** Vent Violent: whirlwinds sweep down the cone, leaves and feathers caught in them. */
export function hurricaneCast(scene: DedicatedScene): EffectLayout {
  const { context } = scene;
  const travelMs = 520;
  const halfHeight = MOVE_EFFECT_STRIPS.twister.frameHeight / BABYLON_SPRITE_PIXELS_PER_UNIT / 2;
  return {
    particles: coneLanes(scene)
      .slice(0, 3)
      .flatMap(({ from, to }, lane) => {
        const scale = lane === 0 ? 0.95 : 0.7;
        const foot = context.groundAt(from);
        const end = context.groundAt(to);
        const startMs = lane * 60;
        return [
          particle(
            "twister",
            raised(foot, halfHeight * scale),
            raised(end, halfHeight * scale),
            startMs,
            travelMs + 160,
            UNTINTED,
            { travelMs, scale, loop: looped("twister"), frameMs: 40, inFront: true },
          ),
          ...[0, 1, 2, 3].map((bit) => {
            const strip = bit % 2 === 0 ? "leaf" : "feather";
            return particle(strip, foot, end, startMs + bit * 30, travelMs + 60, UNTINTED, {
              track: (progress) => {
                const turn = bit * 1.6 + progress * Math.PI * 4;
                const width = (0.3 + bit * 0.1) * scale;
                return foot
                  .subtract(end)
                  .scaleInPlace(1 - progress)
                  .addInPlaceFromFloats(
                    Math.cos(turn) * width,
                    0.3 + bit * 0.35 + progress * 0.4,
                    Math.sin(turn) * width,
                  );
              },
              loop: looped(strip),
              frameMs: 50,
              scale: 0.65,
              inFront: true,
            });
          }),
        ];
      }),
    impactMs: 200,
  };
}

export function hurricaneStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [0, 80].map((startMs, cut) =>
    picture("wind-cut", context.worldAt(origin), startMs, {
      scale: 0.65 * strength,
      frameMs: 60,
      mirrored: cut === 1,
      inFront: true,
    }),
  );
}

/** Cradovague: a crest of sludge rolls out from the caster, tile after tile, on every side. */
export function sludgeWaveCast(scene: DedicatedScene): EffectLayout {
  const { context, tiles } = scene;
  return {
    particles: [
      ...areaRings(scene, [0, 130], SLUDGE_TINT),
      ...tiles.flatMap((tile, index) => {
        const ground = context.groundAt(tile);
        const delayMs = 40 + tileDelayMs(scene, tile) * 1.4;
        return [
          planted("sludge-crest", ground, delayMs, { scale: 0.92, frameMs: 72 }),
          ...splash("status-poisoned", ground, {
            count: 2,
            reach: 0.35,
            start: 0.2,
            rise: 0.9,
            lifeMs: 420,
            frameMs: 52,
            startMs: delayMs + 190,
            seed: index * 5,
          }),
        ];
      }),
    ],
    impactMs: 120,
  };
}

/** Canicule: sheets of burning air stream down the cone, embers flying in them. */
export function heatWaveCast(scene: DedicatedScene): EffectLayout {
  const { context, launch } = scene;
  const lanes = coneLanes(scene);
  const middle = context.worldAt(lanes[0]?.to ?? scene.target);
  const angle = pointAlong(context.screenAngle(launch, middle));
  return {
    particles: lanes.flatMap(({ from, to }, lane) => {
      const start = lane === 0 ? launch : context.worldAt(from);
      const end = context.worldAt(to);
      const laneMs = lane === 0 ? 0 : 60 + tileDelayMs(scene, from);
      return [
        ...[0, 150, 300].map((delay) =>
          particle("heat-wave", start, end, laneMs + delay, 330, UNTINTED, {
            scale: 0.6,
            scaleTo: 0.75,
            angle,
            loop: looped("heat-wave"),
            frameMs: 36,
            inFront: true,
          }),
        ),
        ...[0, 1, 2, 3].map((ember) =>
          particle(
            "projectile-fire",
            raised(start, stray(lane * 7 + ember) * 0.3),
            raised(end, stray(lane * 11 + ember) * 0.45),
            laneMs + ember * 95,
            300,
            UNTINTED,
            { scale: 0.45, loop: looped("projectile-fire"), frameMs: 45, inFront: true },
          ),
        ),
      ];
    }),
    impactMs: 180,
  };
}

/** Canicule, Flammèche: tongues of fire catching at the target's feet. */
export function catchFireStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  return [-0.28, 0.28, 0].map((side, flame) =>
    planted("flame-lick", ground.add(context.screenOffset(side, 0)), flame * 45, {
      scale: (flame === 2 ? 1.5 : 1.1) * strength,
      lifeMs: 380,
      loop: [1, 3],
      frameMs: 65,
      inFront: true,
    }),
  );
}

/** Draco-Griffe: three gashes of dragon energy torn across the target. */
export function dragonClawStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("dragon-gash", point, 0, { scale: 0.9 * strength, frameMs: 46, inFront: true }),
    ...splash("glint", point, {
      count: 6,
      reach: 0.75,
      start: 0.3,
      lifeMs: 280,
      startMs: 100,
      frameMs: 56,
      scale: 0.5 * strength,
      tint: DRAGON_TINT,
      inFront: true,
    }),
  ];
}

/** Blizzard: snow driven hard down the cone, thick with flakes. */
export function blizzardCast(scene: DedicatedScene): EffectLayout {
  const { context, launch } = scene;
  return {
    particles: [
      ...coneLanes(scene).flatMap(({ from, to }, lane) => {
        const start = lane === 0 ? launch : context.worldAt(from);
        const end = context.worldAt(to);
        return [
          ...Array.from({ length: 18 }, (_, flake) =>
            particle(
              "snowflake",
              start.add(new Vector3(0, stray(lane * 31 + flake) * 0.5 + 0.2, 0)),
              end.add(
                new Vector3(
                  stray(lane * 17 + flake) * 0.4,
                  stray(lane * 13 + flake) * 0.55,
                  stray(lane * 23 + flake) * 0.4,
                ),
              ),
              (lane === 0 ? 0 : 30) + flake * 24,
              280,
              UNTINTED,
              {
                heldFrame: flake % MOVE_EFFECT_STRIPS.snowflake.frames,
                angle: flake,
                scale: 0.55 + (flake % 3) * 0.2,
                inFront: true,
              },
            ),
          ),
          // The wind that drives it.
          ...[0, 170].map((delay) =>
            particle("gust", start, end, delay + lane * 40, 380, SNOW_TINT, {
              scale: 0.6,
              scaleTo: 0.85,
              frameMs: 32,
              inFront: true,
            }),
          ),
        ];
      }),
    ],
    impactMs: 220,
  };
}

export function blizzardStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...splash("status-frozen", point, {
      count: 6,
      reach: 0.6,
      start: 0.35,
      lifeMs: 380,
      variants: true,
      arc: 0.2,
      scale: 0.8 * strength,
      inFront: true,
    }),
    picture("ice-sparkle", raised(point, 0.25), 60, {
      scale: 1.6 * strength,
      frameMs: 45,
      inFront: true,
    }),
  ];
}

const SOLAR_LANES: readonly RayLane[] = [
  { side: 0, width: 0.3, tint: UNTINTED, lingerMs: 150 },
  { side: -0.25, width: 0.17, tint: SUN_TINT, lingerMs: 80 },
  { side: 0.25, width: 0.17, tint: SUN_TINT, lingerMs: 80 },
  { side: -0.4, width: 0.13, tint: SUN_LEAF_TINT, lingerMs: 0 },
  { side: 0.4, width: 0.13, tint: SUN_LEAF_TINT, lingerMs: 0 },
];

/** Lance-Soleil: the sunlight stored last turn blazes up, then pours out in a broad golden ray. */
export function solarBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const chargeMs = 240;
  const growMs = tileDistance(origin, end) * 40;
  const holdMs = growMs + 300;
  return {
    particles: [
      ...gather("sun-sparkle", launch, {
        count: 7,
        radius: 0.8,
        everyMs: 16,
        lifeMs: 140,
        scale: 0.6,
        inFront: true,
      }),
      swelling("orb", launch, launch, 0, chargeMs, [0.05, 0.32], {
        loop: ORB_MIDDLE_FRAMES,
        tint: SUN_TINT,
        inFront: true,
      }),
      ...rays(context, launch, tip, SOLAR_LANES, { startMs: chargeMs, growMs, holdMs }),
      swelling("orb", tip, tip, chargeMs + growMs, holdMs - growMs + 120, [0.38, 0.05], {
        loop: ORB_MIDDLE_FRAMES,
        tint: SUN_TINT,
        inFront: true,
      }),
    ],
    impactMs: chargeMs + growMs,
  };
}

export function solarBeamStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("ring", point, 0, { scale: 0.55 * strength, tint: SUN_LEAF_TINT, inFront: true }),
    picture("sun-sparkle", point, 60, { scale: strength, frameMs: 30, inFront: true }),
  ];
}

/** Surchauffe: the caster turns white-hot and lets all its fire go at once, on every side. */
export function overheatCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const ground = context.groundAt(origin);
  return {
    particles: [
      swelling("sun", context.worldAt(origin), context.worldAt(origin), 0, 170, [0.4, 1.5], {
        frameMs: 28,
        inFront: true,
      }),
      planted("fire-column", ground, 110, { scale: 0.62, frameMs: 75, inFront: true }),
      ...areaRings(scene, [80, 200], BLAZE_TINT),
      ...tiles.flatMap((tile, index) => {
        const foot = context.groundAt(tile);
        const delayMs = 120 + tileDelayMs(scene, tile) * 1.2;
        return [
          ...[-0.3, 0.3, 0].map((side, flame) =>
            planted(
              "flame-lick",
              foot.add(context.screenOffset(side, 0)),
              delayMs + flame * 40 + (index % 3) * 20,
              { scale: flame === 2 ? 1.8 : 1.3, lifeMs: 460, loop: [1, 3], frameMs: 65 },
            ),
          ),
          particle(
            "projectile-fire",
            context.worldAt(origin),
            foot,
            100,
            200 + tileDistance(origin, tile) * 50,
            UNTINTED,
            { arc: 0.5, scale: 0.7, loop: looped("projectile-fire"), inFront: true },
          ),
        ];
      }),
    ],
    impactMs: 170,
  };
}

/** Colère: blind with rage, the dragon rains blows, over before it steps back. */
export function outrageCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const point = context.worldAt(target);
  const flare = 0.42;
  const secondMs = untilSound(scene, 400, 180);
  return {
    particles: [
      planted("rage", context.groundAt(origin), 0, { scale: flare, frameMs: 48, embedded: true }),
      ...[0, secondMs, secondMs + 210].flatMap((startMs, blow) => {
        const spot = point.add(
          context.screenOffset([-0.25, 0.25, 0][blow] ?? 0, [0.15, 0.05, 0.1][blow] ?? 0),
        );
        const size = blow === 2 ? 1.05 : 0.75;
        return [
          picture("hit-strong", spot, startMs, { scale: size, lifeMs: 180, inFront: true }),
          ...splash("flame-lick", spot, {
            count: 6,
            reach: 0.7 * size,
            start: 0.2,
            lifeMs: 260,
            startMs: startMs + 30,
            frameMs: 52,
            scale: 0.8,
            seed: blow * 9,
            tint: FURY_TINT,
            inFront: true,
          }),
        ];
      }),
    ],
    impactMs: 0,
  };
}

/** Explosion: a white flash, a ball of fire that fills the area, then smoke. */
export function explosionCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const point = context.worldAt(origin);
  return {
    particles: [
      picture("meteor-blast", point, 0, { scale: 0.85, frameMs: 55, inFront: true }),
      ...areaRings(scene, [60, 170], UNTINTED),
      ...[origin, ...tiles].flatMap((tile, index) => {
        const foot = context.groundAt(tile);
        const delayMs = 80 + tileDistance(origin, tile) * 90 + (index % 3) * 25;
        return [
          picture("fire-burst", raised(foot, 0.35), delayMs, {
            scale: 0.55,
            frameMs: 62,
            inFront: true,
          }),
          particle("smoke", raised(foot, 0.3), raised(foot, 1.1), delayMs + 230, 540, SMOKE_TINT, {
            scale: 0.95,
            frameMs: 45,
            inFront: true,
          }),
        ];
      }),
      ...splash("projectile-rock", point, {
        count: 12,
        reach: 2.1,
        lifeMs: 460,
        startMs: 60,
        arc: 0.9,
        variants: true,
        inFront: true,
      }),
    ],
    impactMs: 150,
  };
}

/** Vampigraine: three seeds lobbed at the target's feet, that sprout where they land. */
export function leechSeedCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const ground = context.groundAt(target);
  const flight = Math.max(200, flightMs(tileDistance(origin, target)));
  return {
    particles: (
      [
        [-0.42, -0.02],
        [0.4, 0.04],
        [0, -0.2],
      ] as const
    ).flatMap(([right, up], seed) => {
      const spot = ground.add(context.screenOffset(right, up));
      const landMs = seed * 60 + flight;
      return [
        particle("sprout", launch, spot, seed * 60, flight, UNTINTED, {
          heldFrame: 0,
          arc: 0.7,
          inFront: true,
        }),
        planted("sprout", spot, landMs, { frameMs: 42, lifeMs: 480, scale: 0.9, inFront: true }),
      ];
    }),
    impactMs: flight,
  };
}

/** Tranch'Herbe: razor leaves fly spinning at every tile of the sweep, and cut there. */
export function razorLeafCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  return {
    particles: tiles.flatMap((tile, index) => {
      const point = context.worldAt(tile);
      const flight = flightMs(tileDistance(origin, tile)) + 60;
      const angle = context.screenAngle(launch, point);
      return [
        ...[0, 1, 2, 3].map((leaf) =>
          particle(
            "leaf",
            launch,
            point.add(
              context.screenOffset(
                Math.cos(angle) * 0.3 + stray(index * 9 + leaf) * 0.25,
                Math.sin(angle) * 0.3 + stray(index * 9 + leaf + 40) * 0.3,
              ),
            ),
            leaf * 55 + index * 20,
            flight,
            UNTINTED,
            { loop: looped("leaf"), frameMs: 22, scale: 0.75, inFront: true },
          ),
        ),
        ...[0, 1].map((cut) =>
          picture("air-cut", point, flight + cut * 90 + index * 20, {
            scale: 0.85,
            frameMs: 30,
            mirrored: cut === 1,
            tint: VITAL_TINT,
            inFront: true,
          }),
        ),
      ];
    }),
    impactMs: 0,
  };
}

/** Fouet Lianes: two vines shoot out from the caster's sides and lash the target in turn. */
export function vineWhipCast({ context, caster, target }: DedicatedScene): EffectLayout {
  const from = context.worldAt(caster);
  const to = context.worldAt(target);
  const across = context.screenAngle(from, to) + Math.PI / 2;
  const reachMs = 90;
  return {
    particles: [-1, 1].flatMap((side, lash) => {
      const startMs = lash * 150;
      const root = from.add(
        context.screenOffset(Math.cos(across) * 0.22 * side, Math.sin(across) * 0.22 * side),
      );
      return [
        streak("vine", context, root, to, {
          startMs,
          lifeMs: 230,
          travelMs: reachMs,
          scale: 0.95,
          mirrored: side > 0,
          frameMs: 38,
          inFront: true,
        }),
        picture("whip-lash", to, startMs + reachMs - 30, {
          scale: 0.6,
          frameMs: 26,
          mirrored: side > 0,
          tint: VITAL_TINT,
          inFront: true,
        }),
      ];
    }),
    impactMs: reachMs,
  };
}

export function vineWhipStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("leaf", context.worldAt(origin), {
    count: 5,
    reach: 0.7,
    start: 0.35,
    lifeMs: 300,
    arc: 0.3,
    loop: looped("leaf"),
    frameMs: 40,
    scale: 0.65 * strength,
    inFront: true,
  });
}

/** A shot at one target that leaves its picture trailing: drops, small flames. */
function volley(
  strip: MoveEffectStripKey,
  { context, origin, launch, target }: DedicatedScene,
  settings: {
    shots: number;
    everyMs: number;
    scales: readonly [number, number];
    arc: number;
    spread: number;
    loop: readonly [number, number];
  },
): EffectLayout {
  const { shots, everyMs, scales, spread, arc, loop } = settings;
  const flight = flightMs(tileDistance(origin, target)) + 40;
  const point = context.worldAt(target);
  return {
    particles: Array.from({ length: shots }, (_, shot) =>
      swelling(
        strip,
        launch,
        point.add(
          context.screenOffset(stray(shot * 3) * spread, stray(shot * 3 + 1) * spread - 0.1),
        ),
        shot * everyMs,
        flight,
        scales,
        { arc, loop, frameMs: 45, inFront: true },
      ),
    ),
    impactMs: flight,
  };
}

/** Pistolet à O: a thin, tight squirt of water. */
export function waterGunCast(scene: DedicatedScene): EffectLayout {
  return volley("water-drop", scene, {
    shots: 16,
    everyMs: 20,
    scales: [0.35, 0.6],
    arc: 0.12,
    spread: 0.06,
    loop: [1, 2],
  });
}

/** Flammèche: a handful of small flames hopping to the target. */
export function emberCast(scene: DedicatedScene): EffectLayout {
  return volley("projectile-fire", scene, {
    shots: 5,
    everyMs: 65,
    scales: [0.4, 0.75],
    arc: 0.4,
    spread: 0.3,
    loop: looped("projectile-fire"),
  });
}

/** Éclair: one thin crackling thread of lightning, far from Tonnerre's bolts. */
export function thunderShockCast(scene: DedicatedScene): EffectLayout {
  const { context, launch, target } = scene;
  const point = context.worldAt(target);
  const reachMs = 90;
  return {
    particles: [
      picture("status-paralyzed", launch, 0, { scale: 0.45, frameMs: 40, inFront: true }),
      ...[0, 110, 220].map((startMs, flicker) =>
        streak("lightning-body", context, launch, point, {
          startMs: 60 + startMs,
          lifeMs: 95,
          travelMs: flicker === 0 ? reachMs : 0,
          scale: 0.3,
          frameMs: 32,
          mirrored: flicker === 1,
          tint: SPARK_TINT,
          inFront: true,
        }),
      ),
    ],
    impactMs: 60 + reachMs,
  };
}

export function thunderShockStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 130].map((startMs, jolt) =>
    picture("status-paralyzed", point, startMs, {
      scale: 0.5 * strength,
      frameMs: 45,
      mirrored: jolt === 1,
      inFront: true,
    }),
  );
}
