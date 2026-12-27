import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType } from "@pokemon-tactic/core";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import { coneLanes } from "./babylon-dedicated-effects-classics.js";
import {
  type DedicatedScene,
  gather,
  looped,
  orbit,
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
  EFFECT_TINTS,
  type EffectLayout,
  flightMs,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";
import type { MoveEffectStripKey } from "./move-effect-atlas.js";

/* Dedicated effects of the familiar moves sent off, or used on oneself (plan 323, eleventh lot). */

const SHRIEK_TINT = new Color4(0.86, 0.74, 1, 1);
const RIPOSTE_TINT = new Color4(1, 0.74, 0.34, 1);
const VENOM_TINT = new Color4(0.78, 0.4, 0.95, 1);
const DAWN_TINT = new Color4(1, 0.88, 0.5, 1);
const MIND_TINT = new Color4(1, 0.6, 0.95, 1);
const WALL_TINT = new Color4(1, 0.9, 0.5, 1);
/** How far the dancer's colour is paled: its ribbons are silk, not paint. */
const RIBBON_WHITE_MIX = 0.4;
const HOLY_TINT = new Color4(1, 0.84, 0.46, 1);

/** Grincement: jagged streaks of sound stab the target's ears, one after the other. */
export function screechCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const angle = context.screenAngle(launch, point);
  const reachMs = 60 + 45 * tileDistance(origin, target);
  const lane = (aside: number): Vector3 =>
    context.screenOffset(-Math.sin(angle) * aside, Math.cos(angle) * aside);
  return {
    particles: [
      ...[0, 1, 2].flatMap((cry) =>
        [-0.2, 0.2].map((aside) =>
          streak("shriek", context, launch.add(lane(aside * 0.3)), point.add(lane(aside * 1.3)), {
            startMs: cry * 130 + Math.abs(aside) * 60,
            lifeMs: reachMs + 90,
            travelMs: reachMs,
            loop: looped("shriek"),
            frameMs: 28,
            scale: 0.5,
            inFront: true,
          }),
        ),
      ),
      ...[0, 130, 260].map((startMs) =>
        picture("ring-in", point, startMs + reachMs, {
          scale: 0.6,
          frameMs: 24,
          tint: SHRIEK_TINT,
          inFront: true,
        }),
      ),
    ],
    impactMs: reachMs,
  };
}

/** Riposte: whatever comes in turns round and goes back, on either side of the caster. */
export function counterCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  return {
    particles: [
      ...[1, -1].map((side) =>
        picture("riposte-arrow", center.add(context.screenOffset(0.85 * side, 0)), 60, {
          scale: 0.55,
          frameMs: 58,
          mirrored: side < 0,
          inFront: true,
        }),
      ),
      picture("ring-in", center, 0, {
        scale: 0.75,
        frameMs: 34,
        tint: RIPOSTE_TINT,
        inFront: true,
      }),
      picture("ring", center, 330, { scale: 0.7, frameMs: 34, tint: RIPOSTE_TINT, inFront: true }),
    ],
    impactMs: 0,
  };
}

/** Pics Toxik: purple spikes tossed all round the tile, each landing in its drop of venom. */
export function toxicSpikesCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(target);
  const flight = Math.max(220, flightMs(tileDistance(origin, target)));
  const count = 7;
  return {
    particles: Array.from({ length: count }, (_, index) => {
      const angle = index * 2.4;
      const reach = 0.14 + 0.32 * Math.sqrt(index / count);
      const spot = ground.add(new Vector3(Math.cos(angle) * reach, 0.06, Math.sin(angle) * reach));
      const startMs = index * 24;
      const landed = startMs + flight;
      return [
        particle("caltrop", launch, spot, startMs, flight, VENOM_TINT, {
          heldFrame: 0,
          arc: 0.8,
          scale: 1.25,
          mirrored: index % 2 === 0,
        }),
        picture("caltrop", spot, landed, {
          lifeMs: 460,
          heldFrame: 0,
          scale: 1.25,
          mirrored: index % 2 === 0,
          tint: VENOM_TINT,
        }),
        particle(
          "status-poisoned",
          raised(spot, 0.1),
          raised(spot, 0.65),
          landed + 60 + (index % 3) * 60,
          300,
          UNTINTED,
          { frameMs: 40, scale: 0.6, inFront: true },
        ),
      ];
    }).flat(),
    impactMs: flight,
  };
}

/** Aurore: the sun comes up behind the Pokémon, and its warmth goes into the body. */
export function morningSunCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const ground = context.groundAt(origin);
  return {
    particles: [
      planted("dawn", raised(ground, 0.12), 0, { scale: 1.05, frameMs: 66, behind: true }),
      ...gather("heal-mote", center, {
        count: 9,
        radius: 0.85,
        everyMs: 36,
        lifeMs: 280,
        startMs: 230,
        frameMs: 26,
        scale: 0.45,
        inFront: true,
      }),
      picture("ring-in", center, 520, {
        scale: 0.6,
        frameMs: 30,
        tint: DAWN_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Coupe Psycho: a crescent of pure mind flies edge first through the tiles in front. */
export function psychoCutCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const start = context.worldAt(origin);
  return {
    particles: tiles.flatMap((tile, index) => {
      const point = context.worldAt(tile);
      const angle = pointAlong(context.screenAngle(start, point));
      const beyond = point.add(point.subtract(start).scaleInPlace(0.2));
      return [
        swelling(
          "psycho-blade",
          Vector3.Lerp(start, point, 0.3),
          beyond,
          index * 30,
          210,
          [0.4, 0.75],
          {
            angle,
            frameMs: 36,
            inFront: true,
          },
        ),
      ];
    }),
    impactMs: 0,
  };
}

export function psychoCutStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("psycho-gash", point, 70, { scale: 0.8 * strength, frameMs: 38, inFront: true }),
    ...splash("glint", point, {
      count: 4,
      reach: 0.6,
      start: 0.3,
      startMs: 130,
      lifeMs: 200,
      frameMs: 40,
      scale: 0.65 * strength,
      tint: MIND_TINT,
      inFront: true,
    }),
  ];
}

function ribbonTint(type: PokemonType): Color4 {
  return Color4.Lerp(EFFECT_TINTS[type], UNTINTED, RIBBON_WHITE_MIX);
}

/** Danse Éveil: the dancer twirls ribbons of its own colour, wider and wider over the zone. */
export function revelationDanceCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, tiles, type } = scene;
  const center = context.worldAt(origin);
  const tint = ribbonTint(type);
  const twirlMs = 620;
  return {
    particles: [
      swelling("ribbon", center, center, 0, twirlMs, [0.4, 1], {
        frameMs: 40,
        tint,
        inFront: true,
      }),
      ...orbit("feather", center, {
        count: 6,
        radius: [0.3, 1.15],
        height: [0.1, 0],
        turns: 1.1,
        lifeMs: twirlMs,
        scale: 0.55,
        tint,
      }),
      ...tiles.map((tile, index) =>
        picture("ring", context.groundAt(tile), 120 + index * 60, {
          scale: 0.55,
          frameMs: 40,
          tint,
          laid: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

export function revelationDanceStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength, type } = scene;
  const point = context.worldAt(origin);
  const tint = ribbonTint(type);
  return [
    picture("ring", point, 40, { scale: 0.5 * strength, frameMs: 32, tint, inFront: true }),
    ...splash("glint", point, {
      count: 5,
      reach: 0.65,
      start: 0.3,
      startMs: 100,
      lifeMs: 230,
      frameMs: 46,
      scale: 0.7 * strength,
      tint,
      inFront: true,
    }),
  ];
}

/** Where the club's head ends its swing, in pixels from the middle of its strip. */
const CLUB_HEAD = { right: 28, down: 21 } as const;

/** Massue Liane: a club wound with ivy swings over and down onto the target. */
export function ivyCudgelCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const point = context.worldAt(target);
  const goesLeft = Math.cos(context.screenAngle(context.worldAt(origin), point)) < 0;
  const scale = 0.82;
  const frameMs = 55;
  const perUnit = scale / BABYLON_SPRITE_PIXELS_PER_UNIT;
  const at = point.add(
    context.screenOffset(CLUB_HEAD.right * perUnit * (goesLeft ? 1 : -1), CLUB_HEAD.down * perUnit),
  );
  return {
    particles: [
      picture("ivy-club", at, 0, {
        scale,
        frameMs,
        lifeMs: frameMs * 7 + 30,
        mirrored: goesLeft,
        inFront: true,
      }),
    ],
    impactMs: frameMs * 4,
  };
}

/** What the cudgel throws up under each of its bearer's masks. */
const CUDGEL_BITS: Partial<Record<PokemonType, MoveEffectStripKey>> = {
  [PokemonType.Water]: "water-drop",
  [PokemonType.Fire]: "flame-lick",
  [PokemonType.Rock]: "projectile-rock",
};

export function ivyCudgelStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength, type } = scene;
  const point = context.worldAt(origin);
  const bits = CUDGEL_BITS[type] ?? "leaf";
  return [
    ...[0, 70].map((startMs, ring) =>
      picture("ring", context.groundAt(origin), startMs, {
        scale: (0.6 + ring * 0.2) * strength,
        frameMs: 36,
        tint: EFFECT_TINTS[type],
        laid: true,
      }),
    ),
    ...splash(bits, point, {
      count: 9,
      reach: 0.85,
      start: 0.25,
      lifeMs: 340,
      arc: 0.45,
      loop: bits === "water-drop" ? [1, 4] : looped(bits),
      frameMs: 50,
      scale: (bits === "leaf" ? 0.95 : 0.75) * strength,
      inFront: true,
    }),
  ];
}

/** Mur Lumière: a wall of golden cells lights up around the caster, from the ground to the top. */
export function lightScreenCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const ground = context.groundAt(origin);
  return {
    particles: [
      planted("light-cells", ground, 0, { scale: 0.68, frameMs: 56, inFront: true }),
      picture("ring", ground, 0, { scale: 0.9, frameMs: 40, tint: WALL_TINT, laid: true }),
      ...[-0.45, 0.4].map((right, gleam) =>
        picture("glint", center.add(context.screenOffset(right, 0.45)), 300 + gleam * 90, {
          scale: 0.95,
          frameMs: 42,
          inFront: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

/** Vent Glace: strokes of cold wind that curl up at their end, snowflakes carried along. */
export function icyWindCast(scene: DedicatedScene): EffectLayout {
  const { context, launch } = scene;
  const lanes = coneLanes(scene);
  return {
    particles: lanes.flatMap(({ to }, lane) => {
      const end = context.worldAt(to);
      const angle = pointAlong(context.screenAngle(launch, end));
      return [0, 1].flatMap((gust) => {
        const startMs = gust * 170 + lane * 35;
        const aside = context.screenOffset(0, stray(lane * 3 + gust) * 0.18);
        return [
          particle(
            "cold-breeze",
            Vector3.Lerp(launch, end, 0.25).addInPlace(aside),
            Vector3.Lerp(launch, end, 0.95).addInPlace(aside),
            startMs,
            360,
            UNTINTED,
            { frameMs: 45, angle, mirrored: gust % 2 === 1, scale: 0.75, inFront: true },
          ),
          ...[0, 1].map((flake) =>
            particle(
              "snowflake",
              launch,
              end.add(
                context.screenOffset(
                  stray(gust * 5 + flake + lane) * 0.3,
                  stray(gust + flake * 7 + lane) * 0.35,
                ),
              ),
              startMs + flake * 45,
              380,
              UNTINTED,
              { heldFrame: (gust + flake) % 3, scale: 0.9, inFront: true },
            ),
          ),
        ];
      });
    }),
    impactMs: 0,
  };
}

export function icyWindStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("ice-sparkle", context.worldAt(origin), {
    count: 6,
    reach: 0.55,
    start: 0.3,
    startMs: 80,
    lifeMs: 300,
    frameMs: 42,
    scale: 0.75 * strength,
    inFront: true,
  });
}

/** Feu Sacré: holy flames light one by one in a circle round the target, then close in as one. */
export function sacredFireCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const center = raised(context.groundAt(target), 0.4);
  const count = 6;
  const everyMs = 28;
  const closeMs = 130;
  const litMs = count * everyMs + 60 + flightMs(tileDistance(origin, target)) * 0.5;
  return {
    particles: Array.from({ length: count }, (_, flame) => {
      const angle = (flame / count) * Math.PI * 2;
      const spot = center.add(new Vector3(Math.cos(angle) * 0.62, 0, Math.sin(angle) * 0.62));
      const startMs = flame * everyMs;
      const look = { frameMs: 40, embedded: true };
      return [
        swelling("sacred-flame", spot, spot, startMs, litMs - startMs, [0.25, 0.62], look),
        swelling("sacred-flame", spot, center, litMs, closeMs, [0.62, 0.75], look),
      ];
    }).flat(),
    impactMs: litMs + closeMs,
  };
}

export function sacredFireStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  return [
    ...[
      { right: 0, size: 1.35, startMs: 0 },
      { right: -0.32, size: 0.85, startMs: 50 },
      { right: 0.32, size: 0.85, startMs: 50 },
    ].map(({ right, size, startMs }) =>
      planted("sacred-flame", ground.add(context.screenOffset(right, 0)), startMs, {
        scale: size * strength,
        loop: looped("sacred-flame"),
        frameMs: 36,
        lifeMs: 330,
        inFront: true,
      }),
    ),
    picture("ring", ground, 0, {
      scale: 0.85 * strength,
      frameMs: 40,
      tint: HOLY_TINT,
      laid: true,
    }),
    ...splash("heal-mote", context.worldAt(origin), {
      count: 7,
      reach: 0.6,
      start: 0.2,
      rise: 0.8,
      startMs: 80,
      lifeMs: 340,
      frameMs: 31,
      scale: 0.75,
      inFront: true,
    }),
  ];
}
