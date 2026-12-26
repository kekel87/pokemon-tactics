import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType } from "@pokemon-tactic/core";
import {
  BABYLON_MOVE_EFFECT_TILE_MS,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import {
  type DedicatedScene,
  fall,
  farthestTile,
  gather,
  jet,
  looped,
  orbit,
  picture,
  planted,
  raised,
  ringFacing,
  splash,
  stray,
  streak,
  swelling,
  tileDelayMs,
  towardsCaster,
  UNTINTED,
  untilSound,
  WATER_DROP_FRAMES,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  EFFECT_TINTS,
  type EffectLayout,
  flightMs,
  ORB_MIDDLE_FRAMES,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS, type MoveEffectStripKey } from "./move-effect-atlas.js";

/* Dedicated effects of what a caster sends off: jets, rays, shots, waves, bolts (plans 319, 323). */

const ICE_TINT = new Color4(0.62, 0.92, 1, 1);
const ICE_CORE_TINT = new Color4(0.95, 1, 1, 1);
const SEA_TINT = new Color4(0.25, 0.6, 1, 0.8);
const WAVE_TINT = new Color4(0.75, 0.9, 1, 1);
const BEAM_RIM_TINT = new Color4(1, 0.42, 0.1, 0.85);
const BEAM_BODY_TINT = new Color4(1, 0.8, 0.3, 1);
const LEAF_TINT = new Color4(0.55, 1, 0.4, 1);
const FOCUS_TINT = new Color4(1, 0.72, 0.3, 1);
const HYPNOTIC_TINTS = [new Color4(0.85, 0.45, 1, 1), new Color4(1, 0.85, 0.4, 1)] as const;
const BUZZ_TINT = new Color4(0.85, 1, 0.35, 1);
const POWDER_TINT = new Color4(0.6, 1, 0.5, 0.75);
const MOON_TINT = new Color4(1, 0.7, 0.9, 1);
const PULSE_TINT = new Color4(0.45, 0.25, 0.6, 1);
const SHOCK_TINT = new Color4(1, 0.4, 0.85, 1);
const HAUNT_TINT = new Color4(0.82, 0.66, 1, 1);
const STEAM_TINT = new Color4(1, 1, 1, 0.55);
const GEM_TINTS = [
  new Color4(1, 0.5, 0.6, 1),
  new Color4(1, 0.85, 0.35, 1),
  new Color4(0.45, 0.85, 1, 1),
] as const;
const GLEAM_TINT = new Color4(1, 0.72, 0.9, 1);
const VENOM_TINT = new Color4(0.62, 0.2, 0.75, 0.85);
const AURA_TINT = new Color4(0.35, 0.7, 1, 1);

/** Lance-Flammes: a roaring cone of fire, then the whole line stays ablaze. */
export function flamethrowerCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const reachMs = flightMs(tileDistance(origin, end));
  const tip = context.worldAt(end);
  const particles = [
    ...jet("flame-jet", launch, tip, {
      shots: 30,
      everyMs: 22,
      flightMs: reachMs,
      scales: [0.4, 1.5],
      spread: 0.28,
      frameMs: 35,
    }),
    // The white heart of the jet.
    ...jet("orb", launch, tip, {
      shots: 22,
      everyMs: 30,
      flightMs: reachMs * 0.7,
      scales: [0.1, 0.32],
      loop: ORB_MIDDLE_FRAMES,
      tint: new Color4(1, 0.93, 0.55, 1),
    }),
    ...tiles.flatMap((tile, index) =>
      [-1, 0, 1].map((side) =>
        picture(
          "flame-lick",
          context
            .groundAt(tile)
            .add(new Vector3(side * 0.28, 0.25, stray(index * 3 + side) * 0.25)),
          reachMs + tileDelayMs(scene, tile),
          { scale: 1.1, lifeMs: 620, loop: [1, 3], frameMs: 70 },
        ),
      ),
    ),
  ];
  return { particles, impactMs: reachMs };
}

export function flamethrowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("fire-column", raised(context.groundAt(origin), 0.75), 0, {
      scale: 0.5 * strength,
      frameMs: 70,
      inFront: true,
    }),
  ];
}

/** Laser Glace: a thin white ray, and ice growing out of the ground all along it. */
export function iceBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const growMs = tileDistance(origin, end) * (BABYLON_MOVE_EFFECT_TILE_MS * 0.6);
  const lifeMs = growMs + 320;
  const ray = {
    travelMs: growMs,
    angle: pointAlong(context.screenAngle(launch, tip)),
    frameMs: 33,
  };
  const particles = [
    particle("beam-body", launch, tip, 0, lifeMs, ICE_TINT, {
      ...ray,
      scale: 0.24,
      loop: looped("beam-body"),
      stretched: true,
    }),
    particle("beam-body", launch, tip, 0, lifeMs, ICE_CORE_TINT, {
      ...ray,
      scale: 0.1,
      loop: looped("beam-body"),
      stretched: true,
      inFront: true,
    }),
    ...tiles.flatMap((tile, index) => {
      const startMs = growMs + tileDelayMs(scene, tile) / 2;
      return [-0.3, 0.05, 0.32].map((side, crystal) => {
        const foot = context
          .groundAt(tile)
          .add(new Vector3(side, 0, stray(index * 3 + crystal) * 0.3));
        const size = crystal === 1 ? 0.7 : 0.45;
        return particle("projectile-ice", foot, raised(foot, size * 0.45), startMs, 520, UNTINTED, {
          scale: 0.1,
          scaleTo: size,
          travelMs: 180,
        });
      });
    }),
    ...tiles.flatMap((tile, index) =>
      splash("ice-sparkle", context.worldAt(tile), {
        count: 4,
        reach: 0.55,
        rise: 0.3,
        lifeMs: 350,
        startMs: growMs + 120 + tileDelayMs(scene, tile) / 2,
        seed: index * 4,
        start: 0.3,
      }),
    ),
  ];
  return { particles, impactMs: growMs };
}

/** The struck Pokémon is caught in a block of ice, which shatters. */
export function iceBeamStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const frozenMs = 300;
  return [
    picture("projectile-ice", point, 0, {
      scale: 1.15 * strength,
      lifeMs: frozenMs,
      tint: new Color4(1, 1, 1, 0.8),
      inFront: true,
    }),
    ...splash("status-frozen", point, {
      count: 10,
      reach: 0.9,
      start: 0.25,
      lifeMs: 380,
      startMs: frozenMs,
      arc: 0.45,
      variants: true,
      scale: strength,
      inFront: true,
    }),
  ];
}

/** Hydrocanon: two surges of a solid column of water, one per sound. */
export function hydroPumpCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const reachMs = flightMs(tileDistance(origin, end)) * 0.8;
  const secondMs = untilSound(scene, 450, 260);
  const angle = pointAlong(context.screenAngle(launch, tip));
  const surge = (startMs: number, scale: number): Particle[] =>
    jet("water-jet", launch, tip, {
      shots: 16,
      everyMs: 18,
      flightMs: reachMs,
      startMs,
      scales: [scale * 0.7, scale],
      frameMs: 40,
      angle,
    });
  const particles = [
    ...surge(0, 0.8),
    ...surge(secondMs, 1.25),
    ...tiles.map((tile) =>
      picture("splash", raised(context.groundAt(tile), 0.45), secondMs + tileDelayMs(scene, tile), {
        scale: 0.65,
      }),
    ),
  ];
  return { particles, impactMs: secondMs + reachMs };
}

/** Surf, Hydrocanon: drops flung off the struck Pokémon. */
export function waterDropsStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("water-drop", context.worldAt(origin), {
    count: 8,
    reach: 0.8,
    start: 0.3,
    lifeMs: 330,
    arc: 0.4,
    scale: 0.55 * strength,
    loop: WATER_DROP_FRAMES,
    frameMs: 82,
    inFront: true,
  });
}

/** Half a wave crest's picture, in world units: it stands on the ground. */
const WAVE_HALF_HEIGHT =
  MOVE_EFFECT_STRIPS["water-burst"].frameHeight / BABYLON_SPRITE_PIXELS_PER_UNIT / 2;

/** Surf: one wave swells up around the caster and rolls out over the zone, tile after tile. */
export function surfCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const rollMs = 150;
  const particles = tiles.flatMap((tile) => {
    const ground = context.groundAt(tile);
    // From the tile before, one step nearer the caster: the wave follows the relief.
    const from = context.groundAt(towardsCaster(origin, tile));
    const across = new Vector3(from.z - ground.z, 0, ground.x - from.x).normalize();
    const startMs = tileDelayMs(scene, tile);
    return [
      // The crest, wall to wall with the next tiles'.
      ...[-0.36, 0, 0.36].map((side, crest) => {
        const lane = across.scale(side);
        const lift = new Vector3(0, WAVE_HALF_HEIGHT, 0);
        return particle(
          "water-burst",
          from.add(lane).addInPlace(lift),
          ground.add(lane).addInPlace(lift),
          startMs,
          9 * 36,
          WAVE_TINT,
          { travelMs: rollMs, scale: 1, frameMs: 36, mirrored: crest === 1 },
        );
      }),
    ];
  });
  return {
    particles: [
      picture("ring", context.groundAt(origin), 0, { scale: 0.6, laid: true, tint: SEA_TINT }),
      ...particles,
    ],
    // The blow lands once the wave has reached the farthest tile.
    impactMs: Math.max(0, ...tiles.map((tile) => tileDelayMs(scene, tile))) + 120,
  };
}

/** Ball'Ombre: darkness drawn into a ball, then a slow heavy shot trailing shreds of shadow. */
export function shadowBallCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const flight = Math.max(260, flightMs(tileDistance(origin, target)) * 1.2);
  const hitMs = untilSound(scene, 960, flight + 160);
  const leaveMs = hitMs - flight;
  const end = context.worldAt(target);
  const particles = [
    ...gather("shadow-puff", launch, {
      count: 12,
      radius: 0.9,
      everyMs: Math.max(1, (leaveMs - 150) / 12),
      lifeMs: 150,
      scale: 1,
    }),
    swelling("projectile-ghost", launch, launch, 0, leaveMs, [0.3, 1.35], { inFront: true }),
    ...jet("shadow-puff", launch, end, {
      shots: 14,
      everyMs: 20,
      startMs: leaveMs + 40,
      flightMs: flight * 1.3,
      scales: [1.5, 0.6],
      spread: 0.3,
    }),
    swelling("projectile-ghost", launch, end, leaveMs, flight, [1.35, 1.35], {
      frameMs: 35,
      inFront: true,
    }),
  ];
  return { particles, impactMs: hitMs };
}

export function shadowBallStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("projectile-ghost", point, 0, {
      scale: 1.35 * strength,
      scaleTo: 1.9 * strength,
      loop: looped("projectile-ghost"),
      frameMs: 35,
      lifeMs: 160,
      inFront: true,
    }),
    picture("shadow-burst", point, 120, { scale: strength, inFront: true }),
    ...splash("shadow-puff", point, {
      count: 10,
      reach: 1,
      lifeMs: 380,
      startMs: 100,
      frameMs: 127,
      scale: 1.5 * strength,
      inFront: true,
    }),
  ];
}

/** Psyko: nothing flies; the target is crushed inside rings of psychic force. */
export function psychicCast({ context, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const strip = MOVE_EFFECT_STRIPS["psychic-crush"];
  const frameMs = 40;
  const tint = EFFECT_TINTS[PokemonType.Psychic];
  const particles = [
    ...[0, 120].map((startMs) =>
      picture("ring", launch, startMs, { scale: 0.45, tint, inFront: true }),
    ),
    picture("psychic-crush", point, 160, { scale: 0.85, frameMs, inFront: true }),
    ...[0, 1, 2].map((ring) =>
      picture("ring-in", point, ring * 200, { scale: 0.95, frameMs, tint, inFront: true }),
    ),
  ];
  return { particles, impactMs: 160 + (strip.frames / 2) * frameMs };
}

/** Bombe Beurk: a fat bubble of poison lobbed high, that bursts over the whole blast. */
export function sludgeBombCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target, tiles } = scene;
  const distance = tileDistance(origin, target);
  const landMs = untilSound(scene, 600, 320);
  const landing = context.worldAt(target);
  const particles = [
    particle("poison-ball", launch, landing, 0, landMs, UNTINTED, {
      scale: 0.5,
      scaleTo: 1.15,
      arc: 0.8 + distance / 3,
      loop: looped("poison-ball"),
      inFront: true,
    }),
    ...tiles.flatMap((tile, index) => {
      const ground = context.groundAt(tile);
      return [
        // Gobs thrown from the burst onto each tile it covers.
        ...[0, 1].map((gob) =>
          particle(
            "poison-blob",
            landing,
            ground.add(
              new Vector3(stray(index * 4 + gob) * 0.3, 0.1, stray(index * 4 + gob + 2) * 0.3),
            ),
            landMs,
            260 + gob * 60,
            UNTINTED,
            { arc: 0.7, loop: looped("poison-blob"), scale: 0.65 },
          ),
        ),
        ...splash("status-poisoned", ground, {
          count: 3,
          reach: 0.35,
          start: 0.25,
          rise: 0.55,
          scale: 0.75,
          lifeMs: 480,
          frameMs: 60,
          startMs: landMs + 260 + (index % 3) * 70,
          seed: index * 7,
        }),
      ];
    }),
  ];
  return { particles, impactMs: landMs };
}

export function sludgeBombStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("poison-blob", context.worldAt(origin), {
    count: 5,
    reach: 0.85,
    start: 0.3,
    lifeMs: 340,
    arc: 0.5,
    loop: looped("poison-blob"),
    scale: 0.5 * strength,
    inFront: true,
  });
}

/** The five strokes of 大, in screen steps from its middle: the series' own fire glyph. */
const FIRE_GLYPH_ARMS: readonly (readonly [number, number])[] = [
  [0, 0.95],
  [-0.95, 0.2],
  [0.95, 0.2],
  [-0.7, -0.75],
  [0.7, -0.75],
];

/** Déflagration: a fireball that opens into the 大 of flames, right over the target. */
export function fireBlastCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const hitMs = flightMs(tileDistance(origin, target)) * 1.3;
  const center = context.worldAt(target);
  const armMs = 160;
  const holdMs = 440;
  const particles = [
    swelling("projectile-fire", launch, center, 0, hitMs, [0.9, 1.7], {
      frameMs: 35,
      inFront: true,
    }),
    // One tongue of flame per stroke, its foot in the middle: a clean glyph.
    ...FIRE_GLYPH_ARMS.map(([right, up]) => {
      const tip = center.add(context.screenOffset(right, up));
      return streak("eruption-flame", context, center, tip, {
        startMs: hitMs,
        lifeMs: armMs + holdMs,
        travelMs: armMs,
        angle: context.screenAngle(center, tip) - Math.PI / 2,
        loop: [3, 4],
        frameMs: 60,
        scale: 1,
        scaleTo: 0.8,
        inFront: true,
      });
    }),
    swelling("sun", center, center, hitMs, armMs + holdMs, [0.45, 0.3], {
      frameMs: 45,
      inFront: true,
    }),
  ];
  return { particles, impactMs: hitMs };
}

/** On each Pokémon caught in it, a ring of heat on the ground: flames there would blur the glyph. */
export function fireBlastStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("ring", context.groundAt(origin), 0, {
      scale: 0.4 * strength,
      laid: true,
      tint: EFFECT_TINTS[PokemonType.Fire],
    }),
  ];
}

/** Giga-Sangsue: green light wrings the target; its life then flows back (`gigaDrainReturn`). */
export function gigaDrainCast({ context, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const wringMs = 540;
  const particles = [
    ...[0, 180, 360].map((startMs) =>
      picture("ring-in", point, startMs, {
        scale: 1.1,
        frameMs: 35,
        tint: LEAF_TINT,
        inFront: true,
      }),
    ),
    ...orbit("orb", point, {
      count: 6,
      radius: [0.75, 0.2],
      height: [-0.3, 0.35],
      turns: 1,
      lifeMs: wringMs,
      scale: 0.09,
      loop: ORB_MIDDLE_FRAMES,
      tint: LEAF_TINT,
    }),
  ];
  return { particles, impactMs: wringMs };
}

/** What a draining move takes, in three thick streams from its target to the caster. */
export function gigaDrainReturn({ context, origin, target }: DedicatedScene): Particle[] {
  const from = context.worldAt(target);
  const to = context.worldAt(origin);
  const count = 18;
  const everyMs = 28;
  const lifeMs = 420;
  const streams = Array.from({ length: count }, (_, mote) =>
    particle("orb", from, to, mote * everyMs, lifeMs, LEAF_TINT, {
      scale: 0.17,
      scaleTo: 0.08,
      arc: 0.15 + (mote % 3) * 0.45,
      loop: ORB_MIDDLE_FRAMES,
      inFront: true,
    }),
  );
  return [
    ...streams,
    ...[0, 200, 400].map((delay) =>
      picture("absorb-mote", to, lifeMs + delay, { scale: 1.3, frameMs: 30, inFront: true }),
    ),
  ];
}

/** Lame d'Air: a blade of wind leaves the caster and cuts across the three tiles before it. */
export function airSlashCast({ context, origin, launch, tiles }: DedicatedScene): EffectLayout {
  const start = context.worldAt(origin);
  const middle = tiles
    .reduce<Vector3>((sum, tile) => sum.addInPlace(context.worldAt(tile)), Vector3.Zero())
    .scaleInPlace(1 / Math.max(1, tiles.length));
  const end = tiles.length > 0 ? Vector3.Lerp(start, middle, 1.6) : start;
  const travelMs = 260;
  const strip = MOVE_EFFECT_STRIPS["wide-slash"];
  const row = directionRowForAngle(context.screenAngle(launch, end));
  const particles = [
    ...[0, 110].map((startMs) =>
      particle("wide-slash", start, end, startMs, travelMs, ICE_CORE_TINT, {
        row,
        scale: 0.6,
        scaleTo: 1.15,
        frameMs: travelMs / strip.frames,
        inFront: true,
      }),
    ),
    ...tiles.flatMap((tile, index) =>
      [false, true].map((mirrored, cut) =>
        picture("air-cut", context.worldAt(tile), 90 + index * 50 + cut * 130, {
          scale: 1.05,
          frameMs: 35,
          mirrored,
          inFront: true,
        }),
      ),
    ),
  ];
  return { particles, impactMs: 130 };
}

/** The ball's solid heart, then its spiked rim. */
const FOCUS_BALL_FRAMES = [2, 5] as const;

/** Exploforce: all its focus drawn into one ball, thrown whole, that blows up on the target. */
export function focusBlastCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const chargeMs = 320;
  const flight = flightMs(tileDistance(origin, target)) * 1.1;
  const end = context.worldAt(target);
  const row = directionRowForAngle(context.screenAngle(launch, end));
  const ball = { row, inFront: true, tint: FOCUS_TINT };
  const size = 0.75;
  return {
    particles: [
      ...gather("heal-mote", launch, {
        count: 12,
        radius: 0.7,
        everyMs: 14,
        lifeMs: 150,
        scale: 0.6,
        tint: FOCUS_TINT,
      }),
      ...FOCUS_BALL_FRAMES.flatMap((heldFrame) => [
        swelling("focus-ball", launch, launch, 0, chargeMs, [0.15, size], { ...ball, heldFrame }),
        swelling("focus-ball", launch, end, chargeMs, flight, [size, size], { ...ball, heldFrame }),
      ]),
      ...jet("orb", launch, end, {
        shots: 6,
        everyMs: 25,
        startMs: chargeMs + 20,
        flightMs: flight,
        scales: [0.2, 0.06],
        loop: ORB_MIDDLE_FRAMES,
        tint: FOCUS_TINT,
      }),
    ],
    impactMs: chargeMs + flight,
  };
}

export function focusBlastStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...[0, 90].map((startMs) =>
      picture("ring", point, startMs, {
        scale: 0.53 * strength,
        frameMs: 40,
        tint: FOCUS_TINT,
        inFront: true,
      }),
    ),
    picture("focus-hit", point, 0, { scale: 0.53 * strength, frameMs: 32, inFront: true }),
    ...splash("orb", point, {
      count: 8,
      reach: 0.55,
      lifeMs: 330,
      scale: 0.17 * strength,
      scaleTo: 0.03,
      loop: ORB_MIDDLE_FRAMES,
      tint: FOCUS_TINT,
      inFront: true,
    }),
  ];
}

/** Hypnose: slow waves sent out, and a spiral that turns before the target's eyes. */
export function hypnosisCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const end = context.worldAt(target);
  const reachMs = Math.max(240, flightMs(tileDistance(origin, target)));
  const facing = ringFacing(context.screenAngle(launch, end));
  const right = context.screenOffset(1, 0);
  const up = context.screenOffset(0, 1);
  const spiralMs = 700;
  const motes = 14;
  const spiral = [0, 1].flatMap((arm) =>
    Array.from({ length: motes }, (_, mote) =>
      particle("orb", end, end, reachMs, spiralMs, HYPNOTIC_TINTS[arm] ?? UNTINTED, {
        track: (progress) => {
          const angle = arm * Math.PI + mote * 0.42 - progress * Math.PI * 3;
          const distance = ((mote + 1) / motes) * 0.95 * Math.min(1, progress * 4);
          return right
            .scale(Math.cos(angle) * distance)
            .addInPlace(up.scale(Math.sin(angle) * distance));
        },
        loop: ORB_MIDDLE_FRAMES,
        scale: 0.06 + 0.006 * mote,
        inFront: true,
      }),
    ),
  );
  const waves = [0, 1, 2, 3].map((ring) =>
    particle("wave", launch, end, ring * 130, reachMs * 1.3, HYPNOTIC_TINTS[ring % 2] ?? UNTINTED, {
      ...facing,
      scale: 0.4,
      scaleTo: 1.2,
      heldFrame: 8,
      inFront: true,
    }),
  );
  return { particles: [...waves, ...spiral], impactMs: reachMs + 250 };
}

/** Bourdon: shrill rings shivering from the caster's wings, that shake the air on the target. */
export function bugBuzzCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const end = context.worldAt(target);
  const reachMs = Math.max(160, flightMs(tileDistance(origin, target)) * 0.8);
  const facing = ringFacing(context.screenAngle(launch, end));
  const rings = Array.from({ length: 10 }, (_, ring) => {
    const shiver = context.screenOffset(0, (ring % 2 === 0 ? 1 : -1) * 0.1);
    return particle("wave", launch.add(shiver), end.add(shiver), ring * 50, reachMs, BUZZ_TINT, {
      ...facing,
      scale: 0.3,
      scaleTo: 0.66,
      heldFrame: 8,
      inFront: true,
    });
  });
  return {
    particles: [
      ...rings,
      ...[0, 260].map((delay) =>
        picture("buzz", end, reachMs + delay, { scale: 0.47, frameMs: 28, inFront: true }),
      ),
    ],
    impactMs: reachMs + 80,
  };
}

/** Poudre Dodo: a pinch of spores bursts overhead and rains slowly, swaying, on every tile. */
export function sleepPowderCast(scene: DedicatedScene): EffectLayout {
  const { context, launch, tiles } = scene;
  const above = raised(launch, 1.1);
  const burstMs = 160;
  const spreadMs = 260;
  const particles = [
    swelling("orb", launch, above, 0, burstMs, [0.1, 0.45], {
      loop: ORB_MIDDLE_FRAMES,
      tint: POWDER_TINT,
      inFront: true,
    }),
    ...[0, 90].map((startMs) =>
      picture("ring", above, burstMs + startMs, {
        scale: 1.7,
        squash: 0.6,
        tint: POWDER_TINT,
        inFront: true,
      }),
    ),
    ...tiles.flatMap((tile, index) =>
      [0, 1, 2, 3, 4].flatMap((pinch) => {
        const seed = index * 5 + pinch;
        const spot = context
          .worldAt(tile)
          .add(new Vector3(stray(seed) * 0.42, -0.35, stray(seed + 40) * 0.42));
        const top = raised(spot, 1.35);
        const startMs = burstMs + (pinch % 3) * 40;
        const sway = 0.14 * stray(seed + 80);
        const look = {
          loop: looped("spores"),
          frameMs: 70,
          scale: 1.6,
          inFront: pinch % 2 === 0,
        };
        return [
          particle("spores", above, top, startMs, spreadMs, UNTINTED, { ...look, arc: 0.35 }),
          particle("spores", spot, spot, startMs + spreadMs, 560, UNTINTED, {
            ...look,
            track: (progress) =>
              new Vector3(Math.sin(progress * Math.PI * 3) * sway, 1.35 * (1 - progress), 0),
          }),
        ];
      }),
    ),
  ];
  return { particles, impactMs: burstMs + spreadMs + 140 };
}

/** Éclat Magique: the caster lets out one great flash; a ray strikes every tile around it. */
export function dazzlingGleamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const center = context.worldAt(origin);
  const flashMs = 260;
  const radius = tileDistance(origin, farthestTile(scene));
  const ringScale =
    (2 * radius * BABYLON_SPRITE_PIXELS_PER_UNIT) / MOVE_EFFECT_STRIPS.ring.frameWidth;
  const particles = [
    swelling("orb", center, center, 0, flashMs, [0.05, 0.4], {
      loop: ORB_MIDDLE_FRAMES,
      tint: GLEAM_TINT,
      inFront: true,
    }),
    ...tiles.map((tile, ray) => {
      const end = context.worldAt(tile);
      return streak("beam-body", context, Vector3.Lerp(center, end, 0.15), end, {
        startMs: flashMs,
        lifeMs: 340,
        travelMs: 120,
        scale: 0.2,
        scaleTo: 0.02,
        tint: ray % 2 === 0 ? UNTINTED : GLEAM_TINT,
      });
    }),
    picture("ring", context.groundAt(origin), flashMs, {
      scale: ringScale * 0.5,
      scaleTo: ringScale,
      laid: true,
      frameMs: 50,
      tint: GLEAM_TINT,
    }),
    ...tiles.flatMap((tile, index) =>
      [0, 1].map((star) =>
        picture(
          "glint",
          context
            .worldAt(tile)
            .add(new Vector3(stray(index * 2 + star) * 0.2, stray(index + star * 30) * 0.2, 0)),
          flashMs + tileDelayMs(scene, tile) + star * 130,
          { scale: 0.5, frameMs: 60, tint: star === 0 ? UNTINTED : GLEAM_TINT, inFront: true },
        ),
      ),
    ),
  ];
  return { particles, impactMs: flashMs + 60 };
}

/** Ball'Météo: the ball climbs into the sky, takes on the weather, and drops on the target. */
export function weatherBallCast(scene: DedicatedScene): EffectLayout {
  const { context, launch, target, type } = scene;
  const landing = context.worldAt(target);
  const sky = raised(landing, 2.6);
  const hitMs = untilSound(scene, 600, 420);
  const climbMs = hitMs * 0.55;
  const ball = WEATHER_BALLS[type] ?? {
    strip: "weather-ball",
    loop: looped("weather-ball"),
  };
  return {
    particles: [
      particle("weather-ball", launch, sky, 0, climbMs, UNTINTED, {
        loop: looped("weather-ball"),
        scale: 1.1,
        scaleTo: 0.8,
        arc: 0.3,
        inFront: true,
      }),
      picture("ring", sky, climbMs - 40, {
        scale: 0.6,
        frameMs: 30,
        tint: EFFECT_TINTS[type],
        inFront: true,
      }),
      fall(ball.strip, landing, {
        landsAtMs: hitMs,
        fallMs: hitMs - climbMs,
        height: 2.6,
        loop: ball.loop,
        scale: 1.3,
        tint: ball.strip === "weather-ball" ? EFFECT_TINTS[type] : UNTINTED,
        inFront: true,
      }),
    ],
    impactMs: hitMs,
  };
}

/** What the ball turns into on its way down, by the type the weather gives it, and its pictures. */
const WEATHER_BALLS: Partial<
  Record<PokemonType, { strip: MoveEffectStripKey; loop: readonly [number, number] }>
> = {
  [PokemonType.Fire]: { strip: "sun", loop: looped("sun") },
  // Its big glossy ball only: the strip then turns into drops.
  [PokemonType.Water]: { strip: "water-drop", loop: [0, 0] },
  [PokemonType.Ice]: { strip: "projectile-ice", loop: looped("projectile-ice") },
  [PokemonType.Rock]: { strip: "boulder", loop: looped("boulder") },
};

export function weatherBallStrike({ context, origin, strength, type }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  switch (type) {
    case PokemonType.Fire:
      return [
        // One blaze that swells and goes out: no flame flies off.
        swelling("sun", point, point, 0, 260, [0.7 * strength, 1.25 * strength], {
          frameMs: 45,
          inFront: true,
        }),
        ...[0, 90].map((startMs) =>
          picture("ring", point, startMs, {
            scale: 0.65 * strength,
            frameMs: 45,
            tint: EFFECT_TINTS[type],
            inFront: true,
          }),
        ),
      ];
    case PokemonType.Water: {
      const ground = context.groundAt(origin);
      return [
        // The ball breaks like a water bomb: a crown of water, rings on the ground, falling drops.
        planted("splash", ground, 0, { scale: 0.8 * strength, frameMs: 55, inFront: true }),
        ...[0, 110].map((startMs) =>
          picture("ring", ground, startMs, {
            scale: 0.5 * strength,
            laid: true,
            tint: EFFECT_TINTS[type],
          }),
        ),
        ...splash("water-drop", point, {
          count: 7,
          reach: 0.8,
          start: 0.25,
          rise: -0.45,
          lifeMs: 420,
          startMs: 40,
          arc: 0.6,
          scale: 0.5 * strength,
          loop: [1, 2],
          frameMs: 210,
          inFront: true,
        }),
      ];
    }
    default: {
      const bits = WEATHER_BITS[type] ?? "glint";
      return [
        picture("ring", point, 0, {
          scale: 1.3 * strength,
          tint: EFFECT_TINTS[type],
          inFront: true,
        }),
        ...splash(bits, point, {
          count: 9,
          reach: 1,
          start: 0.2,
          lifeMs: 340,
          arc: 0.35,
          frameMs: 68,
          variants: bits !== "glint",
          scale: strength,
          inFront: true,
        }),
      ];
    }
  }
}

const WEATHER_BITS: Partial<Record<PokemonType, MoveEffectStripKey>> = {
  [PokemonType.Ice]: "status-frozen",
  [PokemonType.Rock]: "projectile-rock",
};

/** Pouvoir Lunaire: a full moon rises over the caster, swells, and is hurled at the target. */
export function moonblastCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const riseMs = 300;
  const seat = raised(launch, 0.75);
  const end = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target)) * 1.1;
  const moon = { loop: null, heldFrame: 0, tint: MOON_TINT, inFront: true };
  return {
    particles: [
      swelling("moon", launch, seat, 0, riseMs, [0.35, 1.1], moon),
      ...splash("ice-sparkle", seat, {
        count: 7,
        reach: 0.85,
        start: 0.5,
        lifeMs: 320,
        frameMs: 46,
        startMs: 60,
        tint: MOON_TINT,
        inFront: true,
      }),
      swelling("moon", seat, end, riseMs, flight, [1.1, 0.9], moon),
      ...jet("orb", seat, end, {
        shots: 8,
        everyMs: 22,
        startMs: riseMs + 25,
        flightMs: flight,
        scales: [0.2, 0.06],
        loop: ORB_MIDDLE_FRAMES,
        tint: MOON_TINT,
      }),
    ],
    impactMs: riseMs + flight,
  };
}

export function moonblastStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...[0, 90, 180].map((startMs) =>
      picture("ring", point, startMs, {
        scale: 0.53 * strength,
        frameMs: 40,
        tint: MOON_TINT,
        inFront: true,
      }),
    ),
    ...splash("ice-sparkle", point, {
      count: 9,
      reach: 0.55,
      start: 0.25,
      lifeMs: 400,
      frameMs: 57,
      scale: 0.8 * strength,
      tint: MOON_TINT,
      inFront: true,
    }),
  ];
}

/** Éco-Sphère: life drawn out of the ground into a spiked green ball, that bursts into leaves. */
export function energyBallCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const chargeMs = 240;
  const end = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target)) * 1.1;
  return {
    particles: [
      ...gather("absorb-mote", launch, {
        count: 9,
        radius: 0.9,
        everyMs: 12,
        lifeMs: 140,
        scale: 0.8,
        inFront: true,
      }),
      swelling("energy-ball", launch, launch, 0, chargeMs, [0.3, 1.3], {
        frameMs: 40,
        inFront: true,
      }),
      swelling("energy-ball", launch, end, chargeMs, flight, [1.3, 1.8], {
        frameMs: 40,
        inFront: true,
      }),
      ...jet("orb", launch, end, {
        shots: 7,
        everyMs: 24,
        startMs: chargeMs + 25,
        flightMs: flight,
        scales: [0.4, 0.1],
        loop: ORB_MIDDLE_FRAMES,
        tint: LEAF_TINT,
      }),
    ],
    impactMs: chargeMs + flight,
  };
}

export function energyBallStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("energy-hit", point, 0, { scale: 2.6 * strength, frameMs: 60, inFront: true }),
    picture("ring", point, 60, { scale: 1.3 * strength, tint: LEAF_TINT, inFront: true }),
  ];
}

/** Choc Psy: thought made solid; beads appear around the target, hang there, then all fly in. */
export function psyshockCast(scene: DedicatedScene): EffectLayout {
  const { context, target } = scene;
  const center = context.worldAt(target);
  const hitMs = untilSound(scene, 550, 420);
  const dartMs = 110;
  const beads = 8;
  return {
    particles: Array.from({ length: beads }, (_, bead) => {
      const angle = (bead / beads) * Math.PI * 2;
      const seat = center.add(
        context.screenOffset(Math.cos(angle) * 0.95, Math.sin(angle) * 0.7 + 0.15),
      );
      const look = { loop: ORB_MIDDLE_FRAMES, inFront: true };
      const shownMs = bead * 18;
      const leavesMs = hitMs - dartMs + (bead % 4) * 50;
      return [
        swelling("orb", seat, seat, shownMs, leavesMs - shownMs, [0.1, 0.24], {
          ...look,
          tint: SHOCK_TINT,
        }),
        swelling("orb", seat, seat, shownMs, leavesMs - shownMs, [0.04, 0.1], look),
        streak("beam-body", context, seat, center, {
          startMs: leavesMs,
          lifeMs: 200,
          travelMs: dartMs,
          scale: 0.24,
          scaleTo: 0.02,
          tint: SHOCK_TINT,
          inFront: true,
        }),
      ];
    }).flat(),
    impactMs: hitMs,
  };
}

export function psyshockStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 60, 120, 180].map((startMs, knock) =>
    picture(
      "hit",
      point.add(context.screenOffset(stray(knock) * 0.3, stray(knock + 6) * 0.25)),
      startMs,
      { scale: 0.95 * strength, frameMs: 40, tint: SHOCK_TINT, inFront: true },
    ),
  );
}

/** Vibrobscur: dark rings roll out along the ground, one behind the other, pushing shadows away. */
export function darkPulseCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const reach = Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
  return {
    particles: [
      ...[0, 130, 260].flatMap((startMs, wave) => [
        picture("dark-ring", raised(ground, 0.1), startMs, {
          scale: 1.5 * reach,
          frameMs: 48,
          inFront: true,
        }),
        picture("ring", raised(ground, 0.1), startMs + 30, {
          scale: 1.6 * reach,
          squash: 0.55,
          frameMs: 48,
          tint: PULSE_TINT,
        }),
        ...splash("shadow-puff", raised(ground, 0.2), {
          count: 8,
          reach: reach * 1.25,
          start: 0.3,
          lifeMs: 360,
          frameMs: 120,
          startMs,
          scale: 1.1,
          seed: wave * 17,
          inFront: true,
        }),
      ]),
      picture("dark-drops", raised(ground, 0.3), 0, { scale: 1.3, frameMs: 45, inFront: true }),
    ],
    impactMs: 150,
  };
}

/** What Esprit Frappeur throws about: things lying around, given a will of their own. */
const HAUNTED_THINGS = ["spoon", "apple", "bell"] as const;

/** Esprit Frappeur: things rise around the target, circle it, then hurl themselves at it in turn. */
export function poltergeistCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const center = context.worldAt(target);
  const ground = context.groundAt(target);
  // The first thing hits just before the blow's sound, the last ones on it.
  const hitMs = Math.min(
    untilSound(scene, 1180, 480),
    flightMs(tileDistance(origin, target)) + 370,
  );
  const rushMs = 120;
  const circlingMs = hitMs - rushMs;
  const things = HAUNTED_THINGS.flatMap((strip, kind) =>
    [0, 1].map((copy) => {
      const rank = kind + copy * HAUNTED_THINGS.length;
      const lifeMs = hitMs + rank * 25;
      const leavesMs = lifeMs - rushMs;
      return particle(strip, center, center, 0, lifeMs, HAUNT_TINT, {
        track: (progress) => {
          const ageMs = progress * lifeMs;
          const circled = Math.min(1, ageMs / leavesMs);
          const left = 1 - Math.max(0, (ageMs - leavesMs) / rushMs);
          const angle = (rank / (HAUNTED_THINGS.length * 2) + 0.9 * circled) * Math.PI * 2;
          // Off the ground first, then bobbing in the air.
          const height = -0.45 + 0.75 * Math.min(1, circled * 2.5) + 0.1 * Math.sin(angle * 3);
          return new Vector3(Math.cos(angle) * 0.95, height, Math.sin(angle) * 0.95).scaleInPlace(
            left,
          );
        },
        loop: looped(strip),
        frameMs: 60,
        scale: strip === "spoon" ? 1.1 : 1.4,
        embedded: true,
      });
    }),
  );
  const wisps = [0, 1, 2, 3].map((wisp) => {
    const angle = (wisp / 4) * Math.PI * 2 + 0.6;
    const spot = ground.add(new Vector3(Math.cos(angle), 0, Math.sin(angle)).scaleInPlace(0.6));
    return planted("ghost-wisp", spot, wisp * 50, {
      loop: looped("ghost-wisp"),
      frameMs: 60,
      lifeMs: hitMs - wisp * 50,
      scale: 0.9,
    });
  });
  return {
    particles: [
      ...wisps,
      ...things,
      picture("ghost-face", raised(center, 1.25), circlingMs * 0.25, {
        tint: HAUNT_TINT,
        frameMs: (circlingMs * 0.75) / MOVE_EFFECT_STRIPS["ghost-face"].frames,
        scale: 1.3,
        inFront: true,
      }),
    ],
    impactMs: hitMs,
  };
}

/** The things bounce off the struck Pokémon, back to being just things. */
export function poltergeistStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("shadow-burst", point, 0, { scale: 1.1 * strength, frameMs: 40, inFront: true }),
    ...HAUNTED_THINGS.flatMap((strip, kind) =>
      splash(strip, point, {
        count: 2,
        reach: 1.5,
        start: 0.35,
        rise: -0.4,
        lifeMs: 400,
        arc: 0.5,
        loop: looped(strip),
        frameMs: 45,
        scale: (strip === "spoon" ? 1.1 : 1.3) * strength,
        seed: kind * 7,
        inFront: true,
      }),
    ),
  ];
}

/** Steam curling up from a point. */
function steam(point: Vector3, startMs: number, seed: number, scale: number): Particle {
  const from = point.add(new Vector3(stray(seed) * 0.3, 0, stray(seed + 20) * 0.3));
  return particle("puff", from, raised(from, 0.75), startMs, 480, STEAM_TINT, {
    scale: scale * 0.6,
    scaleTo: scale * 1.3,
    frameMs: 69,
    inFront: true,
  });
}

/** Ébullition: a jet of boiling water, steaming all the way. */
export function scaldCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const end = context.worldAt(target);
  const reachMs = flightMs(tileDistance(origin, target)) * 0.8;
  const hitMs = untilSound(scene, 350, reachMs);
  const clouds = 4 + Math.round(tileDistance(origin, target)) * 2;
  return {
    particles: [
      ...jet("water-jet", launch, end, {
        shots: 20,
        everyMs: 20,
        flightMs: reachMs,
        startMs: hitMs - reachMs,
        scales: [0.6, 1],
        frameMs: 40,
        angle: pointAlong(context.screenAngle(launch, end)),
      }),
      ...Array.from({ length: clouds }, (_, cloud) => {
        const share = (cloud + 1) / clouds;
        return steam(
          Vector3.Lerp(launch, end, share),
          hitMs - reachMs + share * reachMs + (cloud % 3) * 90,
          cloud,
          0.7,
        );
      }),
    ],
    impactMs: hitMs,
  };
}

export function scaldStrike(scene: DedicatedScene): Particle[] {
  const point = scene.context.worldAt(scene.origin);
  return [
    ...waterDropsStrike(scene),
    ...[0, 1, 2, 3, 4].map((cloud) =>
      steam(raised(point, 0.05), 60 + cloud * 60, cloud + 40, scene.strength),
    ),
  ];
}

/** Tempête Verte: leaves pour out of a green whirl and sweep the whole cone. */
export function leafStormCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const start = context.worldAt(origin);
  const reach = Math.max(1, tileDistance(origin, farthestTile(scene)));
  const heading = tiles
    .reduce<Vector3>((sum, tile) => sum.addInPlace(context.worldAt(tile)), Vector3.Zero())
    .scaleInPlace(1 / Math.max(1, tiles.length))
    .subtractInPlace(start);
  const middleAngle = Math.atan2(heading.z, heading.x);
  const leaves = 48;
  const travelMs = flightMs(reach) * 1.1;
  return {
    particles: [
      picture("leaf-swirl", launch, 0, { scale: 0.75, frameMs: 32, inFront: true }),
      ...Array.from({ length: leaves }, (_, index) => {
        const angle = middleAngle + stray(index) * (Math.PI / 4.5);
        const outwards = new Vector3(Math.cos(angle), 0, Math.sin(angle));
        const across = new Vector3(-outwards.z, 0, outwards.x);
        const end = start.add(outwards.scale(reach));
        const turn = index * 1.7;
        return particle("leaf", launch, end, 20 + index * 9, travelMs, UNTINTED, {
          // Corkscrewing around its course, wider as it goes.
          track: (progress) => {
            const swirl = turn + progress * Math.PI * 3;
            const width = 0.45 * progress;
            return launch
              .subtract(end)
              .scaleInPlace(1 - progress)
              .addInPlace(across.scale(Math.cos(swirl) * width))
              .addInPlaceFromFloats(0, Math.sin(swirl) * width, 0);
          },
          loop: looped("leaf"),
          frameMs: 30,
          scale: 1.1 + 0.5 * stray(index + 60),
          inFront: index % 2 === 0,
        });
      }),
    ],
    impactMs: 230,
  };
}

export function leafStormStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("leaf-hit", point, 0, { scale: strength, frameMs: 28, inFront: true }),
    ...splash("leaf", point, {
      count: 7,
      reach: 1,
      start: 0.2,
      lifeMs: 380,
      startMs: 60,
      arc: 0.4,
      loop: looped("leaf"),
      frameMs: 40,
      scale: 1.2,
      inFront: true,
    }),
  ];
}

/** Rayon Gemme: gems of every colour light up, then stream down the line in their own rays. */
export function powerGemCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const chargeMs = 180;
  const reachMs = flightMs(tileDistance(origin, end));
  const across = context.screenAngle(launch, tip) + Math.PI / 2;
  return {
    particles: GEM_TINTS.flatMap((tint, colour) => {
      const aside = (colour - 1) * 0.2;
      const lane = context.screenOffset(Math.cos(across) * aside, Math.sin(across) * aside);
      const seat = launch.add(context.screenOffset((colour - 1) * 0.6, colour === 1 ? 0.75 : 0.45));
      return [
        swelling("gem", seat, seat, 0, chargeMs, [0.2, 0.9], { tint, inFront: true }),
        streak("beam-body", context, seat, tip.add(lane), {
          startMs: chargeMs,
          lifeMs: reachMs + 260,
          travelMs: reachMs,
          scale: 0.16,
          scaleTo: 0.03,
          tint,
        }),
        ...jet("gem", seat, tip.add(lane), {
          shots: 5,
          everyMs: 55,
          startMs: chargeMs + colour * 18,
          flightMs: reachMs,
          scales: [0.6, 0.95],
          spread: 0.2,
          tint,
          inFront: true,
        }),
      ];
    }),
    impactMs: chargeMs + reachMs,
  };
}

export function powerGemStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return GEM_TINTS.flatMap((tint, colour) => [
    ...splash("gem", point, {
      count: 2,
      reach: 0.9,
      start: 0.15,
      lifeMs: 360,
      arc: 0.45,
      scale: 0.8 * strength,
      scaleTo: 0.3,
      seed: colour * 11,
      tint,
      inFront: true,
    }),
    picture(
      "glint",
      point.add(context.screenOffset((colour - 1) * 0.35, stray(colour + 3) * 0.3)),
      colour * 60,
      { scale: 0.9 * strength, frameMs: 45, inFront: true },
    ),
  ]);
}

/** Aurasphère: blue aura drawn in from all around, rolled into a whirling ball, then let go. */
export function auraSphereCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const end = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target));
  // On the blow's sound, unless that would hold the blow back too long.
  const hitMs = Math.min(untilSound(scene, 700, flight + 200), flight + 370);
  const chargeMs = hitMs - flight;
  const ball = { frameMs: 35, inFront: true };
  const row = directionRowForAngle(context.screenAngle(launch, end));
  return {
    particles: [
      ...gather("orb", launch, {
        count: 10,
        radius: 0.95,
        everyMs: (chargeMs * 0.6) / 10,
        lifeMs: chargeMs * 0.4,
        scale: 0.25,
        scaleTo: 0.08,
        loop: ORB_MIDDLE_FRAMES,
        tint: AURA_TINT,
      }),
      swelling("aura", launch, launch, 0, chargeMs, [0.25, 1.05], ball),
      picture("aura-burst", launch, chargeMs, { row, scale: 1.4, frameMs: 40, inFront: true }),
      ...jet("aura", launch, end, {
        shots: 4,
        everyMs: 28,
        startMs: chargeMs + 28,
        flightMs: flight,
        scales: [0.8, 0.5],
        frameMs: 35,
        tint: new Color4(1, 1, 1, 0.55),
      }),
      swelling("aura", launch, end, chargeMs, flight, [1.05, 1.15], ball),
    ],
    impactMs: hitMs,
  };
}

export function auraSphereStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("aura", point, point, 0, 180, [1.2 * strength, 1.8 * strength], {
      frameMs: 30,
      inFront: true,
    }),
    ...[0, 2, 4, 6].map((row) =>
      picture("aura-burst", point, 90, { row, scale: 1.4 * strength, frameMs: 48, inFront: true }),
    ),
    ...[60, 150].map((startMs) =>
      swelling("ring", point, point, startMs, 300, [0.4, 1.6 * strength], {
        loop: null,
        heldFrame: 5,
        tint: AURA_TINT,
        inFront: true,
      }),
    ),
  ];
}

/** Toxik: a pool of venom opens under the target, whose bubbles climb over it and burst. */
export function toxicCast(scene: DedicatedScene): EffectLayout {
  const ground = scene.context.groundAt(scene.target);
  const lifeMs = 620;
  const bubbles = 5;
  return {
    particles: [
      ...[1, 0.7].map((share) =>
        particle("orb", ground, ground, 0, lifeMs, VENOM_TINT, {
          heldFrame: 9,
          scale: 0.2 * share,
          scaleTo: 0.48 * share,
          squash: 0.5,
        }),
      ),
      // One batch per sound of its bubbling.
      ...Array.from({ length: bubbles }, (_, batch) => {
        const side = scene.context.screenOffset(stray(batch) * 0.45, 0);
        const foot = ground.add(side);
        return [
          particle("poison-blob", foot, raised(foot, 0.95), batch * 70, 340, UNTINTED, {
            loop: looped("poison-blob"),
            frameMs: 60,
            scale: 0.5,
            scaleTo: 0.9,
            inFront: true,
          }),
          picture("status-poisoned", raised(foot, 0.95), batch * 70 + 340, {
            scale: 1.6,
            frameMs: 26,
            inFront: true,
          }),
        ];
      }).flat(),
    ],
    impactMs: 300,
  };
}

/** The ray's pictures at its widest: it throbs without ever thinning. */
const BEAM_WIDE_FRAMES = [3, 9] as const;

/** Ultralaser: light drawn into the mouth, then one enormous orange ray, end to end of the line. */
export function hyperBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const chargeMs = 280;
  const growMs = tileDistance(origin, end) * (BABYLON_MOVE_EFFECT_TILE_MS * 0.4);
  const holdMs = growMs + 320;
  const fadeMs = 160;
  const heading = context.screenAngle(launch, tip) + Math.PI / 2;
  // Five rays side by side, not one over the other: nothing orders sprites that share a place.
  const lanes = [
    { side: 0, width: 0.3, tint: UNTINTED, fadeMs: 160 },
    ...[-1, 1].flatMap((edge) => [
      { side: edge * 0.25, width: 0.17, tint: BEAM_BODY_TINT, fadeMs: 90 },
      { side: edge * 0.4, width: 0.13, tint: BEAM_RIM_TINT, fadeMs: 0 },
    ]),
  ];
  const particles = [
    ...gather("heal-mote", launch, {
      count: 14,
      radius: 0.8,
      everyMs: 12,
      lifeMs: 130,
      scale: 0.8,
      tint: BEAM_BODY_TINT,
      inFront: true,
    }),
    swelling("orb", launch, launch, 0, chargeMs, [0.04, 0.26], {
      loop: ORB_MIDDLE_FRAMES,
      tint: BEAM_BODY_TINT,
      inFront: true,
    }),
    ...lanes.flatMap(({ side, width, tint, fadeMs: lingerMs }) => {
      const lane = context.screenOffset(Math.cos(heading) * side, Math.sin(heading) * side);
      const from = launch.add(lane);
      const to = tip.add(lane);
      const ray = { tint, scale: width, inFront: true };
      const body = streak("beam-body", context, from, to, {
        ...ray,
        startMs: chargeMs,
        lifeMs: holdMs,
        travelMs: growMs,
        loop: BEAM_WIDE_FRAMES,
        frameMs: 40,
      });
      // It peels down to a thread instead of vanishing at once.
      const thread = streak("beam-body", context, from, to, {
        ...ray,
        startMs: chargeMs + holdMs,
        lifeMs: lingerMs,
        travelMs: 0,
        heldFrame: BEAM_WIDE_FRAMES[0],
        scaleTo: 0.02,
      });
      return lingerMs > 0 ? [body, thread] : [body];
    }),
    // Its two ends: a blaze at the mouth, another where it stops.
    ...[launch, tip].map((point, side) =>
      swelling(
        "sun",
        point,
        point,
        chargeMs + side * growMs,
        holdMs + fadeMs - side * growMs,
        [0.75, 0.3],
        { frameMs: 40, inFront: true },
      ),
    ),
    ...tiles.map((tile, index) =>
      picture("dust-cloud", context.groundAt(tile), chargeMs + 60 + index * 40, {
        scale: 0.45,
        frameMs: 70,
      }),
    ),
  ];
  return { particles, impactMs: chargeMs + growMs };
}

/** Ultralaser on each Pokémon it runs through: a flash of its light, and sparks. */
export function hyperBeamStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("ring", point, 0, { scale: 0.6 * strength, tint: BEAM_BODY_TINT, inFront: true }),
    ...splash("glint", point, {
      count: 6,
      reach: 0.75,
      start: 0.3,
      lifeMs: 320,
      frameMs: 64,
      scale: 0.6 * strength,
      inFront: true,
    }),
  ];
}
