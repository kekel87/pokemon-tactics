import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType } from "@pokemon-tactic/core";
import { BABYLON_MOVE_EFFECT_TILE_MS } from "./babylon-constants.js";
import {
  type DedicatedScene,
  fall,
  farthestTile,
  gather,
  jet,
  looped,
  orbit,
  picture,
  raised,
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
const LEAF_TINT = new Color4(0.55, 1, 0.4, 1);
const FOCUS_TINT = new Color4(1, 0.72, 0.3, 1);
const HYPNOTIC_TINTS = [new Color4(0.85, 0.45, 1, 1), new Color4(1, 0.85, 0.4, 1)] as const;
const BUZZ_TINT = new Color4(0.85, 1, 0.35, 1);
const POWDER_TINT = new Color4(0.6, 1, 0.5, 0.75);
const MOON_TINT = new Color4(1, 0.7, 0.9, 1);
const PULSE_TINT = new Color4(0.45, 0.25, 0.6, 1);
const SHOCK_TINT = new Color4(1, 0.4, 0.85, 1);
const GLEAM_TINT = new Color4(1, 0.72, 0.9, 1);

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
    // Past the strip's first picture, a ball as big as the Pokémon.
    loop: [1, 4],
    frameMs: 82,
    inFront: true,
  });
}

/** Surf: columns of water rising tile after tile, away from the caster. */
export function surfCast(scene: DedicatedScene): EffectLayout {
  const { context, tiles } = scene;
  const particles = tiles.map((tile) =>
    picture("water-column", raised(context.groundAt(tile), 0.7), tileDelayMs(scene, tile), {
      scale: 0.55,
      frameMs: 40,
    }),
  );
  // The blow lands once the column stands up on the farthest tile.
  return { particles, impactMs: Math.max(0, ...tiles.map((t) => tileDelayMs(scene, t))) + 120 };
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
  [0, 1.25],
  [-1.2, 0.35],
  [1.2, 0.35],
  [-0.95, -1],
  [0.95, -1],
];

/** Déflagration: a fireball that opens into the 大 of flames, standing over the blast. */
export function fireBlastCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target, tiles } = scene;
  const hitMs = flightMs(tileDistance(origin, target)) * 1.3;
  const center = raised(context.worldAt(target), 0.5);
  const armMs = 220;
  const holdMs = 420;
  const beads = 6;
  const particles = [
    swelling("projectile-fire", launch, center, 0, hitMs, [0.9, 2.1], {
      frameMs: 35,
      inFront: true,
    }),
    ...FIRE_GLYPH_ARMS.flatMap(([right, up]) =>
      Array.from({ length: beads }, (_, bead) => {
        const share = (bead + 1) / beads;
        return particle(
          "flame-jet",
          center,
          center.add(context.screenOffset(right * share, up * share)),
          hitMs,
          armMs + holdMs + bead * 20,
          UNTINTED,
          {
            travelMs: armMs * share,
            loop: looped("flame-jet"),
            frameMs: 45,
            scale: 0.95,
            scaleTo: 0.7,
            inFront: true,
          },
        );
      }),
    ),
    swelling("flame-jet", center, center, hitMs, armMs + holdMs, [1.5, 1], { inFront: true }),
    ...tiles.map((tile) =>
      picture("flame-lick", raised(context.groundAt(tile), 0.25), hitMs + 120, {
        scale: 1.4,
        lifeMs: 560,
        loop: [1, 3],
        frameMs: 70,
      }),
    ),
  ];
  return { particles, impactMs: hitMs };
}

export function fireBlastStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [0, 1, 2].map((flame) =>
    picture(
      "blast-flame",
      context.worldAt(origin).add(new Vector3((flame - 1) * 0.3, 0.1, 0)),
      flame * 60,
      { scale: 0.9 * strength, frameMs: 40, inFront: true },
    ),
  );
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
  return {
    particles: [
      ...gather("heal-mote", launch, {
        count: 12,
        radius: 1,
        everyMs: 14,
        lifeMs: 150,
        scale: 0.9,
        tint: FOCUS_TINT,
      }),
      ...FOCUS_BALL_FRAMES.flatMap((heldFrame) => [
        swelling("focus-ball", launch, launch, 0, chargeMs, [0.2, 1.3], { ...ball, heldFrame }),
        swelling("focus-ball", launch, end, chargeMs, flight, [1.3, 1.6], { ...ball, heldFrame }),
      ]),
      ...jet("orb", launch, end, {
        shots: 6,
        everyMs: 25,
        startMs: chargeMs + 20,
        flightMs: flight,
        scales: [0.35, 0.1],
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
        scale: 1.4 * strength,
        frameMs: 40,
        tint: FOCUS_TINT,
        inFront: true,
      }),
    ),
    picture("focus-hit", point, 0, { scale: 1.5 * strength, frameMs: 32, inFront: true }),
    ...splash("orb", point, {
      count: 8,
      reach: 1.2,
      lifeMs: 330,
      scale: 0.3 * strength,
      scaleTo: 0.05,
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
    const shiver = context.screenOffset(0, (ring % 2 === 0 ? 1 : -1) * 0.12);
    return particle("wave", launch.add(shiver), end.add(shiver), ring * 50, reachMs, BUZZ_TINT, {
      ...facing,
      scale: 0.35,
      scaleTo: 1.1,
      heldFrame: 8,
      inFront: true,
    });
  });
  return {
    particles: [
      ...rings,
      ...[0, 260].map((delay) =>
        picture("buzz", end, reachMs + delay, { scale: 1.2, frameMs: 28, inFront: true }),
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

/** Éclat Magique: the caster lets out one great flash; its rays sweep every tile around it. */
export function dazzlingGleamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles } = scene;
  const center = context.worldAt(origin);
  const flashMs = 260;
  const reach = Math.max(1, tileDistance(origin, farthestTile(scene)));
  const rays = 12;
  const particles = [
    swelling("orb", center, center, 0, flashMs, [0.05, 0.75], {
      loop: ORB_MIDDLE_FRAMES,
      tint: GLEAM_TINT,
      inFront: true,
    }),
    ...Array.from({ length: rays }, (_, ray) => {
      const angle = (ray / rays) * Math.PI * 2 + 0.13;
      const length = (ray % 2 === 0 ? 1 : 0.65) * reach;
      const outwards = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      return streak(
        "beam-body",
        context,
        center.add(outwards.scale(0.25)),
        center.add(outwards.scale(length)),
        {
          startMs: flashMs,
          lifeMs: 340,
          travelMs: 120,
          scale: 0.24,
          scaleTo: 0.02,
          tint: ray % 2 === 0 ? UNTINTED : GLEAM_TINT,
        },
      );
    }),
    ...[0, 100].map((delay) =>
      picture("ring", context.groundAt(origin), flashMs + delay, {
        scale: 0.6,
        scaleTo: 1.5 * reach,
        squash: 0.5,
        frameMs: 50,
        tint: GLEAM_TINT,
      }),
    ),
    ...tiles.flatMap((tile, index) =>
      [0, 1].map((star) =>
        picture(
          "glint",
          context
            .worldAt(tile)
            .add(new Vector3(stray(index * 2 + star) * 0.35, stray(index + star * 30) * 0.3, 0)),
          flashMs + tileDelayMs(scene, tile) + star * 130,
          { scale: 0.9, frameMs: 60, tint: star === 0 ? UNTINTED : GLEAM_TINT, inFront: true },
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
  const ball = WEATHER_BALLS[type] ?? "weather-ball";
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
      fall(ball, landing, {
        landsAtMs: hitMs,
        fallMs: hitMs - climbMs,
        height: 2.6,
        loop: looped(ball),
        scale: 1.3,
        tint: ball === "weather-ball" ? EFFECT_TINTS[type] : UNTINTED,
        inFront: true,
      }),
    ],
    impactMs: hitMs,
  };
}

/** What the ball turns into on its way down, by the type the weather gives it. */
const WEATHER_BALLS: Partial<Record<PokemonType, MoveEffectStripKey>> = {
  [PokemonType.Fire]: "projectile-fire",
  [PokemonType.Ice]: "projectile-ice",
  [PokemonType.Rock]: "boulder",
};

export function weatherBallStrike({ context, origin, strength, type }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const burst = { inFront: true, scale: 1.3 * strength };
  switch (type) {
    case PokemonType.Fire:
      return [picture("weather-fire", point, 0, { ...burst, frameMs: 45 })];
    case PokemonType.Water:
      return [picture("weather-water", point, 0, { ...burst, scale: 1.9 * strength })];
    default: {
      const bits = WEATHER_BITS[type] ?? "glint";
      return [
        picture("ring", point, 0, { ...burst, tint: EFFECT_TINTS[type] }),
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
  const seat = raised(launch, 0.9);
  const end = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target)) * 1.1;
  const moon = { loop: null, heldFrame: 0, tint: MOON_TINT, inFront: true };
  return {
    particles: [
      swelling("moon", launch, seat, 0, riseMs, [0.5, 1.8], moon),
      ...splash("ice-sparkle", seat, {
        count: 7,
        reach: 1.1,
        start: 0.6,
        lifeMs: 320,
        frameMs: 46,
        startMs: 60,
        tint: MOON_TINT,
        inFront: true,
      }),
      swelling("moon", seat, end, riseMs, flight, [1.8, 1.5], moon),
      ...jet("orb", seat, end, {
        shots: 8,
        everyMs: 22,
        startMs: riseMs + 25,
        flightMs: flight,
        scales: [0.3, 0.08],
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
        scale: 1.4 * strength,
        frameMs: 40,
        tint: MOON_TINT,
        inFront: true,
      }),
    ),
    ...splash("ice-sparkle", point, {
      count: 9,
      reach: 1.2,
      start: 0.25,
      lifeMs: 400,
      frameMs: 57,
      scale: 1.3 * strength,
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
    ...splash("projectile-grass", point, {
      count: 8,
      reach: 1.15,
      start: 0.25,
      lifeMs: 420,
      startMs: 60,
      arc: 0.45,
      loop: looped("projectile-grass"),
      inFront: true,
    }),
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
