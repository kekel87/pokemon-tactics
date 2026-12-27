import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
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
  type RayLane,
  raised,
  rays,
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
import { type Particle, particle, stripLifeMs } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS } from "./move-effect-atlas.js";

/* Dedicated effects of the next most played moves: sent off, or on oneself (plan 323, ninth lot). */

const COSMIC_TINT = new Color4(0.78, 0.6, 1, 1);
const OCHRE_TINT = new Color4(1, 0.78, 0.4, 1);
const MYSTIC_TINT = new Color4(1, 0.5, 0.95, 1);
const VERDANT_TINT = new Color4(0.55, 1, 0.4, 1);
const COIL_TINT = new Color4(0.86, 0.6, 1, 1);
const REVERIE_TINT = new Color4(1, 0.82, 0.93, 1);
const POLLEN_TINT = new Color4(1, 0.88, 0.3, 1);
const HAZE_TINT = new Color4(1, 0.88, 0.3, 0.65);
const CURSE_TINT = new Color4(0.78, 0.62, 1, 1);
const SHOCK_TINT = new Color4(1, 0.95, 0.5, 1);

/** How far a weaving shot strays from its line at a progress: nil where it leaves and lands. */
function weave(progress: number, waves: number, width: number): number {
  return Math.sin(progress * Math.PI * waves) * width * Math.sin(progress * Math.PI);
}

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

/** The uproar rings' width in tiles, once lying on the ground at scale 1. */
const UPROAR_TILES = MOVE_EFFECT_STRIPS["uproar-red"].frameWidth / BABYLON_SPRITE_PIXELS_PER_UNIT;

/** Bang Sonique: one deafening burst; its rings race along the ground to the edge of the area. */
export function boomburstCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const reach = Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
  return {
    particles: [
      ...(["uproar-red", "uproar-yellow", "uproar-red"] as const).map((strip, ring) =>
        picture(strip, ground, ring * 120, {
          scale: (2 * reach) / UPROAR_TILES,
          lifeMs: 380,
          frameMs: strip === "uproar-red" ? 47 : 63,
          laid: true,
        }),
      ),
      ...splash("uproar-note", raised(ground, 0.5), {
        count: 6,
        reach: 0.85 * reach,
        start: 0.3,
        lifeMs: 400,
        variants: true,
        scale: 0.9,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

export function boomburstStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 110].map((startMs) =>
    picture("uproar-yellow", point, startMs, {
      scale: 0.55 * strength,
      frameMs: 36,
      inFront: true,
    }),
  );
}

const METEOR_LANES: readonly RayLane[] = [
  { side: 0, width: 0.2, tint: UNTINTED, lingerMs: 120 },
  { side: -0.18, width: 0.13, tint: OCHRE_TINT, lingerMs: 70 },
  { side: 0.18, width: 0.13, tint: OCHRE_TINT, lingerMs: 70 },
  { side: -0.3, width: 0.1, tint: COSMIC_TINT, lingerMs: 0 },
  { side: 0.3, width: 0.1, tint: COSMIC_TINT, lingerMs: 0 },
];

/** Laser Météore: the light of the sky comes down to the caster, which sends it off with meteors in it. */
export function meteorBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const chargeMs = 260;
  const growMs = tileDistance(origin, end) * 34;
  const holdMs = growMs + 240;
  return {
    particles: [
      ...[-0.5, 0.1, 0.55, -0.15].map((side, star) =>
        particle(
          "glint",
          launch.add(context.screenOffset(side, 1.3)),
          launch,
          star * 30,
          160,
          COSMIC_TINT,
          { scale: 0.9, scaleTo: 0.4, frameMs: 32, inFront: true },
        ),
      ),
      swelling("orb", launch, launch, 0, chargeMs, [0.04, 0.26], {
        loop: ORB_MIDDLE_FRAMES,
        tint: COSMIC_TINT,
        inFront: true,
      }),
      ...rays(context, launch, tip, METEOR_LANES, { startMs: chargeMs, growMs, holdMs }),
      ...jet("projectile-rock", launch, tip, {
        shots: 6,
        everyMs: 42,
        startMs: chargeMs,
        flightMs: growMs + 90,
        scales: [0.7, 1.1],
        spread: 0.12,
        frameMs: 30,
        tint: OCHRE_TINT,
        inFront: true,
      }),
    ],
    impactMs: chargeMs + growMs,
  };
}

/** Croissance: shoots spring up all around the Pokémon, as it grows in one go. */
export function growthCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  return {
    particles: [
      picture("ring", ground, 0, { scale: 0.55, frameMs: 55, laid: true, tint: VERDANT_TINT }),
      ...(
        [
          [-0.55, 0.02],
          [0.55, 0.02],
          [-0.34, -0.26],
          [0.36, -0.26],
        ] as const
      ).map(([right, up], shoot) =>
        planted("sprout", ground.add(context.screenOffset(right, up)), shoot * 45, {
          scale: 0.62,
          frameMs: 45,
          lifeMs: 560,
          inFront: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

/** Enroulement: a long coil winds up around the body, behind it and before it, and tightens. */
export function coilCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = raised(context.worldAt(origin), 0.2);
  const look = { frameMs: 32, tint: COIL_TINT };
  const windMs = stripLifeMs("wrap-front", look.frameMs);
  return {
    particles: (["wrap-back", "wrap-front"] as const).flatMap((strip) => {
      const depth = strip === "wrap-back" ? { behind: true } : { inFront: true };
      return [
        picture(strip, center, 0, { ...look, ...depth, scale: 0.72 }),
        picture(strip, center, windMs, {
          ...look,
          ...depth,
          heldFrame: MOVE_EFFECT_STRIPS[strip].frames - 1,
          scale: 0.72,
          scaleTo: 0.55,
          lifeMs: 200,
        }),
      ];
    }),
    impactMs: 0,
  };
}

/** Boul'Armure: a shell of light rolls around the curled up body. */
export function defenseCurlCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  return {
    particles: [
      picture("curl-shell", center, 0, {
        scale: 1.1,
        frameMs: 42,
        loop: looped("curl-shell"),
        lifeMs: 2 * stripLifeMs("curl-shell", 42),
        inFront: true,
      }),
      picture("ring", context.groundAt(origin), 0, { scale: 0.55, frameMs: 60, laid: true }),
    ],
    impactMs: 0,
  };
}

/** Amnésie: the questions in its head cloud over, then the cloud drifts off and nothing is left. */
export function amnesiaCast({ context, origin }: DedicatedScene): EffectLayout {
  const overhead = raised(context.worldAt(origin), 0.85);
  const look = { frameMs: 45, tint: REVERIE_TINT, inFront: true };
  const cloudMs = 180;
  const wonderMs = 360;
  return {
    particles: [
      picture("think", overhead, 0, { ...look, scale: 0.68, loop: [2, 5], lifeMs: cloudMs }),
      picture("think", overhead, cloudMs, {
        ...look,
        scale: 0.68,
        loop: [14, 21],
        lifeMs: wonderMs,
      }),
      particle(
        "think",
        overhead,
        overhead.add(context.screenOffset(0.35, 0.45)),
        cloudMs + wonderMs,
        260,
        REVERIE_TINT,
        { scale: 0.65, scaleTo: 0.15, heldFrame: 13, inFront: true },
      ),
    ],
    impactMs: 0,
  };
}

/** Acidarmure: the body runs down into a puddle, then stands up again. */
export function acidArmorCast({ context, origin }: DedicatedScene): EffectLayout {
  return {
    particles: [
      planted("melt", context.groundAt(origin).add(context.screenOffset(0, -0.3)), 0, {
        scale: 0.9,
        frameMs: 75,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Canon Graine: big seeds lobbed up, that burst one after the other as they come down. */
export function seedBombCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const flight = Math.max(260, flightMs(tileDistance(origin, target)));
  const point = context.worldAt(target);
  return {
    particles: [
      [0, 0.12],
      [-0.3, -0.12],
      [0.28, -0.08],
    ].flatMap(([right = 0, up = 0], seed) => {
      const spot = point.add(context.screenOffset(right, up));
      const startMs = seed * 90;
      return [
        particle("seed", launch, spot, startMs, flight, UNTINTED, {
          scale: 0.8,
          arc: 1.1,
          inFront: true,
        }),
        picture("seed-blast", spot, startMs + flight, { scale: 0.8, frameMs: 30, inFront: true }),
      ];
    }),
    impactMs: flight,
  };
}

/** Balle Graine: a burst of small hard seeds, as straight as bullets. */
export function bulletSeedCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const flight = flightMs(tileDistance(origin, target));
  return {
    particles: jet("seed-shot", launch, context.worldAt(target), {
      shots: 5,
      everyMs: 48,
      flightMs: flight,
      scales: [1.1, 1.3],
      spread: 0.2,
      frameMs: 30,
      inFront: true,
    }),
    impactMs: flight,
  };
}

export function bulletSeedStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("vine-star", point, 0, { scale: 0.85 * strength, frameMs: 48, inFront: true }),
    ...splash("seed-shot", point, {
      count: 4,
      reach: 0.6,
      start: 0.15,
      lifeMs: 240,
      arc: 0.35,
      loop: looped("seed-shot"),
      frameMs: 30,
      scale: 1.3 * strength,
      inFront: true,
    }),
  ];
}

/** Encore: two claps from the caster, and the spotlight comes on over the target. */
export function encoreCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const hands = raised(context.worldAt(origin), 0.45);
  const lightsMs = 150;
  return {
    particles: [
      picture("clap", hands, 0, {
        scale: 0.9,
        frameMs: 60,
        loop: [0, 2],
        lifeMs: 420,
        inFront: true,
      }),
      planted("spotlight", context.groundAt(target).add(context.screenOffset(0, -0.28)), lightsMs, {
        scale: 0.85,
        lifeMs: 520,
        inFront: true,
      }),
    ],
    impactMs: lightsMs,
  };
}

/** Feu Follet: three pale wisps wander up to the target, then flare up as one ghostly flame. */
export function willOWispCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const flight = 260 + 40 * tileDistance(origin, target);
  const across = context.screenAngle(launch, point) + Math.PI / 2;
  const back = launch.subtract(point);
  return {
    particles: [
      ...[0, 1, 2].map((wisp) =>
        particle("ghost-wisp", launch, point, wisp * 60, flight, UNTINTED, {
          track: (progress) => {
            const aside = weave(progress, 3, (wisp - 1) * 0.3 + 0.15);
            return back
              .scale(1 - progress)
              .addInPlace(context.screenOffset(Math.cos(across) * aside, Math.sin(across) * aside));
          },
          loop: looped("ghost-wisp"),
          frameMs: 40,
          scale: 0.9,
          inFront: true,
        }),
      ),
      picture("wisp-burst", raised(point, 0.1), flight, {
        scale: 0.62,
        frameMs: 42,
        inFront: true,
      }),
    ],
    impactMs: flight,
  };
}

/** Onde Folie: a spinning light sways up to the target and dances around its head. */
export function confuseRayCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const point = raised(context.worldAt(target), 0.2);
  const flight = 220 + 40 * tileDistance(origin, target);
  const across = context.screenAngle(launch, point) + Math.PI / 2;
  const back = launch.subtract(point);
  const look = { loop: looped("confuse-ray"), frameMs: 36, inFront: true };
  return {
    particles: [
      particle("confuse-ray", launch, point, 0, flight, UNTINTED, {
        ...look,
        track: (progress) => {
          const aside = weave(progress, 3, 0.35);
          return back
            .scale(1 - progress)
            .addInPlace(context.screenOffset(Math.cos(across) * aside, Math.sin(across) * aside));
        },
        scale: 1.3,
        scaleTo: 1.7,
      }),
      ...orbit("confuse-ray", point, {
        count: 3,
        radius: [0.1, 0.55],
        turns: 0.8,
        lifeMs: 420,
        startMs: flight,
        loop: look.loop,
        frameMs: look.frameMs,
        scale: 1.2,
      }),
    ],
    impactMs: flight,
  };
}

/** Triplattaque: a triangle of fire, ice and lightning turns on itself, and strikes with all three. */
export function triAttackCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const chargeMs = 150;
  const flight = flightMs(tileDistance(origin, target));
  return {
    particles: [
      swelling("tri-ball", launch, launch, 0, chargeMs, [0.3, 1.1], {
        frameMs: 38,
        inFront: true,
      }),
      swelling("tri-ball", launch, context.worldAt(target), chargeMs, flight, [1.1, 1.4], {
        frameMs: 38,
        inFront: true,
      }),
    ],
    impactMs: chargeMs + flight,
  };
}

export function triAttackStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("tri-hit", context.worldAt(origin), 0, {
      scale: 0.58 * strength,
      frameMs: 32,
      inFront: true,
    }),
  ];
}

/** Provoc: a finger beckons from the caster's side, and the target sees red. */
export function tauntCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const goesLeft = Math.cos(context.screenAngle(from, to)) < 0;
  const beckonMs = 220;
  return {
    particles: [
      picture("taunt", from.add(context.screenOffset(goesLeft ? -0.45 : 0.45, 0.55)), 0, {
        scale: 1.6,
        frameMs: 55,
        mirrored: goesLeft,
        inFront: true,
      }),
      picture("veins", to.add(context.screenOffset(0, -0.12)), beckonMs, {
        scale: 0.85,
        frameMs: 48,
        inFront: true,
      }),
    ],
    impactMs: beckonMs,
  };
}

/**
 * Malédiction: shadows close in on the caster, as heavy as the strength they lend it. Only a Ghost
 * lays a curse on another, and a ghost then comes out of the shadows over its head.
 */
export function curseCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const isLaidOnAnother = tileDistance(origin, target) > 0;
  const center = context.worldAt(target);
  return {
    particles: [
      ...gather("shadow-puff", center, {
        count: 8,
        radius: 0.75,
        everyMs: isLaidOnAnother ? 18 : 40,
        lifeMs: 220,
        heldFrame: 0,
        scale: 0.7,
        inFront: true,
      }),
      ...(isLaidOnAnother
        ? [
            picture("ghost-face", raised(center, 0.95), 150, {
              scale: 0.95,
              frameMs: 40,
              tint: CURSE_TINT,
              inFront: true,
            }),
          ]
        : []),
    ],
    impactMs: 0,
  };
}

/** Chgt Vitesse: two cogs come together behind the Pokémon, mesh, and race. */
export function shiftGearCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const joinMs = 130;
  const lifeMs = 640;
  return {
    particles: [
      ...[
        { side: -0.48, up: -0.12, scale: 0.85, mirrored: false },
        { side: 0.48, up: 0.24, scale: 0.68, mirrored: true },
      ].flatMap(({ side, up, scale, mirrored }) => {
        const seat = center.add(context.screenOffset(side, up));
        const apart = center.add(context.screenOffset(side * 1.7, up));
        const look = { scale, mirrored, loop: looped("gear"), inFront: true };
        return [
          particle("gear", apart, seat, 0, joinMs, UNTINTED, { ...look, frameMs: 60 }),
          particle("gear", seat, seat, joinMs, lifeMs - joinMs, UNTINTED, {
            ...look,
            frameMs: 22,
          }),
        ];
      }),
      picture("glint", center.add(context.screenOffset(0.06, 0.1)), joinMs, {
        scale: 0.8,
        frameMs: 45,
        tint: SHOCK_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Boule Pollen: a fluffy golden ball, lobbed, that goes up in a puff of pollen on every tile. */
export function pollenPuffCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target, tiles } = scene;
  const distance = tileDistance(origin, target);
  const flight = Math.max(240, flightMs(distance));
  const landing = context.worldAt(target);
  return {
    particles: [
      particle("pollen-ball", launch, landing, 0, flight, POLLEN_TINT, {
        heldFrame: 0,
        scale: 1.1,
        scaleTo: 2,
        arc: 0.4 + distance / 4,
        inFront: true,
      }),
      ...tiles.flatMap((tile, index) => {
        const foot = raised(context.groundAt(tile), 0.3);
        const startMs = flight + tileDistance(target, tile) * 70;
        return [
          picture("puff", foot, startMs, { scale: 0.75, frameMs: 34, tint: HAZE_TINT }),
          ...[0, 1].map((grain) =>
            fall(
              "pollen-ball",
              foot.add(context.screenOffset(stray(index * 3 + grain) * 0.35, -0.2)),
              {
                landsAtMs: startMs + 380 + grain * 40,
                fallMs: 330,
                height: 0.6,
                heldFrame: 2,
                scale: 0.8,
                tint: POLLEN_TINT,
                inFront: true,
              },
            ),
          ),
        ];
      }),
    ],
    impactMs: flight,
  };
}
