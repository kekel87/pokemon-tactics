import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import {
  type DedicatedScene,
  gather,
  looped,
  orbit,
  picture,
  raised,
  splash,
  stray,
  streak,
  swelling,
  UNTINTED,
  untilSound,
} from "./babylon-effect-bricks.js";
import { type EffectLayout, ORB_MIDDLE_FRAMES } from "./babylon-move-effect-layouts.js";
import { particle } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS } from "./move-effect-atlas.js";

/* Dedicated effects a Pokémon plays on itself: dances, focus, healing (plan 323). */

const CALM_TINT = new Color4(0.8, 0.72, 1, 1);
const HEAL_TINT = new Color4(0.75, 1, 0.7, 1);
const DRAGON_TINT = new Color4(0.5, 0.4, 1, 1);
const STEEL_TINT = new Color4(0.8, 0.86, 0.95, 1);
const SHELL_TINT = new Color4(0.95, 0.75, 0.5, 1);
const MUSCLE_TINT = new Color4(1, 0.35, 0.25, 1);
const SUNBEAM_TINT = new Color4(1, 0.92, 0.45, 0.6);
const SMOKE_TINT = new Color4(0.85, 0.95, 0.85, 1);
/** A butterfly's scales: rose, gold, leaf. */
const WING_TINTS = [
  new Color4(1, 0.6, 0.85, 1),
  new Color4(1, 0.9, 0.45, 1),
  new Color4(0.7, 1, 0.55, 1),
] as const;

/** Danse Lames: blades circle the Pokémon, then close in and clash above its head. */
export function swordsDanceCast(scene: DedicatedScene): EffectLayout {
  const center = raised(scene.context.groundAt(scene.origin), 0.75);
  const clashMs = untilSound(scene, 750, 500);
  const blades = { count: 6, scale: 0.62, loop: looped("sword"), frameMs: 55 };
  const crossed = raised(center, 0.55);
  return {
    particles: [
      ...orbit("sword", center, {
        ...blades,
        radius: [0.4, 0.95],
        turns: 0.9,
        lifeMs: clashMs * 0.7,
      }),
      ...orbit("sword", center, {
        ...blades,
        radius: [0.95, 0.12],
        height: [0, 0.55],
        turns: 0.45,
        startMs: clashMs * 0.7,
        lifeMs: clashMs * 0.3,
      }),
      ...[-0.7, 0.7].map((angle) =>
        picture("sword", crossed, clashMs, {
          scale: 0.8,
          angle,
          heldFrame: 4,
          lifeMs: 380,
          inFront: true,
        }),
      ),
      ...splash("ice-sparkle", crossed, {
        count: 8,
        reach: 0.8,
        lifeMs: 350,
        startMs: clashMs,
        start: 0.2,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Plénitude: wide pale rings settling slowly on the Pokémon, and a hush of light. */
export function calmMindCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = raised(context.groundAt(origin), 0.05);
  const center = context.worldAt(origin);
  const frameMs = 85;
  return {
    particles: [
      ...[0, 1, 2].map((ring) =>
        picture("ring-in", raised(ground, ring * 0.3), ring * 260, {
          scale: 1.25,
          squash: 0.5,
          frameMs,
          tint: CALM_TINT,
        }),
      ),
      ...orbit("sparkle", center, {
        count: 5,
        radius: [0.65, 0.35],
        height: [-0.3, 0.7],
        turns: 0.35,
        startMs: 300,
        lifeMs: 900,
        frameMs: 180,
        scale: 0.6,
        tint: CALM_TINT,
      }),
    ],
    impactMs: 0,
  };
}

/** Machination: the plot thickens over its head, then the finger goes up. */
export function nastyPlotCast({ context, origin }: DedicatedScene): EffectLayout {
  return {
    particles: [
      picture("plot", raised(context.worldAt(origin), 0.95), 0, {
        scale: 0.85,
        frameMs: 38,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Soin: motes of light drawn into the body, which then glows. */
export function recoverCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const glowMs = 640;
  return {
    particles: [
      ...gather("heal-mote", center, {
        count: 20,
        radius: 1.1,
        everyMs: 26,
        lifeMs: 300,
        frameMs: 28,
        scale: 0.8,
      }),
      swelling("orb", center, center, 200, glowMs - 200, [0.12, 0.4], {
        loop: ORB_MIDDLE_FRAMES,
      }),
      picture("ring", center, glowMs, { scale: 0.9, frameMs: 45, tint: HEAL_TINT, inFront: true }),
      ...splash("sparkle", center, {
        count: 6,
        reach: 0.6,
        rise: 0.5,
        lifeMs: 400,
        frameMs: 80,
        startMs: glowMs,
        scale: 0.6,
        tint: HEAL_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Hâte: streaks whirling up from its feet, faster and faster. */
export function agilityCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const tail = 9;
  // A streak is a head and a thinning tail, each a little later on the same circle.
  const lap = (height: number, startMs: number, turns: number) =>
    Array.from({ length: tail }, (_, behind) =>
      orbit("orb", raised(ground, height), {
        count: 2,
        radius: [0.65, 0.65],
        height: [0, 0.25],
        turns,
        startMs: startMs + (behind * 16) / turns,
        lifeMs: 380,
        scale: 0.13 * (1 - behind / (tail + 2)),
        loop: ORB_MIDDLE_FRAMES,
        tint: new Color4(0.85, 0.95, 1, 1 - behind / (tail + 3)),
      }),
    ).flat();
  return {
    particles: [
      ...lap(0.15, 0, 1),
      ...lap(0.45, 200, 1.5),
      ...lap(0.75, 400, 2.2),
      ...splash("dust-cloud", ground, {
        count: 6,
        reach: 0.8,
        start: 0.3,
        lifeMs: 325,
        frameMs: 65,
        startMs: 560,
        scale: 0.3,
      }),
    ],
    impactMs: 0,
  };
}

/** Danse Draco: two serpents of dragon fire coil up around the Pokémon, inside rings of power. */
export function dragonDanceCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const segments = 9;
  return {
    particles: [
      ...Array.from({ length: segments }, (_, segment) =>
        orbit("projectile-dragon", center, {
          count: 2,
          tint: DRAGON_TINT,
          radius: [0.85, 0.45],
          height: [-0.45, 1.25],
          turns: 1.6,
          startMs: segment * 28,
          lifeMs: 720,
          scale: 0.95 - segment * 0.09,
          loop: looped("projectile-dragon"),
          frameMs: 60,
        }),
      ).flat(),
      picture("dragon-rings", center, 0, { scale: 1.7, frameMs: 62, inFront: true }),
    ],
    impactMs: 0,
  };
}

/** Mur de Fer: plates of steel clap shut on the Pokémon, twice, then its body gleams. */
export function ironDefenseCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const plates = [0, 210].flatMap((startMs) =>
    [-1, 1].map((side) =>
      particle(
        "shell",
        center.add(context.screenOffset(side * 1.15, 0)),
        center.add(context.screenOffset(side * 0.42, 0)),
        startMs,
        startMs === 0 ? 200 : 420,
        STEEL_TINT,
        { travelMs: 130, scale: 1.35, mirrored: side > 0, inFront: true },
      ),
    ),
  );
  return {
    particles: [
      ...plates,
      picture("steel-burst", center, 340, { scale: 0.9, frameMs: 32, inFront: true }),
    ],
    impactMs: 0,
  };
}

/** Atterrissage: folded wings, and a fall of feathers around the Pokémon at rest. */
export function roostCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const wings = raised(context.worldAt(origin), 0.35);
  return {
    particles: [
      picture("roost-back", wings, 0, { scale: 1.3, frameMs: 40, behind: true }),
      picture("roost-front", wings, 0, { scale: 1.3, frameMs: 40, inFront: true }),
      ...Array.from({ length: 8 }, (_, index) => {
        const angle = index * 2.4;
        const spot = ground.add(
          new Vector3(Math.cos(angle), 0.05, Math.sin(angle)).scaleInPlace(0.6),
        );
        const sway = index % 2 === 0 ? 0.25 : -0.25;
        return particle("feather", raised(spot, 1.5), spot, index * 60, 620, UNTINTED, {
          track: (progress) =>
            new Vector3(Math.sin(progress * Math.PI * 2) * sway, 1.5 * (1 - progress), 0),
          loop: looped("feather"),
          frameMs: 90,
          mirrored: index % 2 === 0,
          scale: 0.8,
          embedded: true,
        });
      }),
    ],
    impactMs: 0,
  };
}

/** The outline of a butterfly's right wing, in screen steps from the Pokémon's middle. */
const WING_OUTLINE: readonly (readonly [number, number])[] = [
  [0.15, 0.2],
  [0.35, 0.55],
  [0.65, 0.88],
  [0.98, 1],
  [1.15, 0.8],
  [1.08, 0.48],
  [0.8, 0.2],
  [0.45, 0.05],
  [0.75, -0.12],
  [0.88, -0.4],
  [0.7, -0.62],
  [0.42, -0.45],
  [0.2, -0.1],
];

/** The outline's points and the ones halfway between them, larger than the Pokémon. */
const WING_MOTES = WING_OUTLINE.flatMap(([outwards, height], index) => {
  const [nextOutwards, nextHeight] = WING_OUTLINE[index + 1] ?? [outwards, height];
  return [
    [outwards * 1.35, height * 1.25],
    [(outwards + nextOutwards) * 0.675, (height + nextHeight) * 0.625],
  ] as const;
});

/** Papillodanse: wings of coloured light open behind the Pokémon and beat, shedding scales. */
export function quiverDanceCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const right = context.screenOffset(1, 0);
  const up = context.screenOffset(0, 1);
  const lifeMs = 960;
  const wings = [-1, 1].flatMap((side) =>
    WING_MOTES.map(([outwards, height], mote) =>
      particle("orb", center, center, 0, lifeMs, WING_TINTS[mote % 3] ?? UNTINTED, {
        track: (progress) => {
          const opening = Math.min(1, progress * 5);
          // Three beats: the wings close by half, as seen from the front.
          const beat = 0.72 + 0.28 * Math.cos(progress * Math.PI * 6);
          return right
            .scale(side * outwards * opening * beat)
            .addInPlace(up.scale(height * opening));
        },
        loop: ORB_MIDDLE_FRAMES,
        scale: 0.17,
        scaleTo: 0.12,
        behind: true,
      }),
    ),
  );
  const scales = Array.from({ length: 12 }, (_, index) => {
    const from = center.add(context.screenOffset(stray(index) * 1.1, 0.5 + 0.4 * stray(index + 9)));
    return particle(
      "sparkle",
      from,
      raised(from, -0.8),
      180 + index * 45,
      420,
      WING_TINTS[index % 3] ?? UNTINTED,
      { scale: 0.55, frameMs: 84, inFront: true },
    );
  });
  return { particles: [...wings, ...scales], impactMs: 0 };
}

/** Half the flare's picture, in world units: it stands on the ground. */
const RAGE_HALF_HEIGHT = MOVE_EFFECT_STRIPS.rage.frameHeight / BABYLON_SPRITE_PIXELS_PER_UNIT / 2;

/** Gonflette: a red aura flares up behind the Pokémon, higher at each flex. */
export function bulkUpCast({ context, origin }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  return {
    particles: [0.55, 0.75, 1].flatMap((size, flex) => [
      picture("rage", ground.add(context.screenOffset(0, size * RAGE_HALF_HEIGHT)), flex * 330, {
        scale: size,
        frameMs: 26,
        // At the depth of the feet it burns at: behind the body, not over it.
        embedded: true,
      }),
      picture("ring", ground, flex * 330, {
        scale: 1.3 * size,
        squash: 0.5,
        tint: MUSCLE_TINT,
      }),
    ]),
    impactMs: 0,
  };
}

/** Exuviation: the shell closes, cracks at each knock, then flies to pieces. */
export function shellSmashCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const burstMs = 720;
  const halves = [-1, 1].map((side) =>
    particle(
      "shell",
      center.add(context.screenOffset(side * 0.9, 0)),
      center.add(context.screenOffset(side * 0.42, 0)),
      0,
      burstMs,
      SHELL_TINT,
      { travelMs: 150, scale: 1.4, mirrored: side > 0, inFront: true },
    ),
  );
  return {
    particles: [
      ...halves,
      ...[200, 380, 550].flatMap((startMs, knock) => [
        picture("shell-bits", center.add(context.screenOffset(stray(knock) * 0.4, 0.2)), startMs, {
          scale: 0.7,
          frameMs: 28,
          inFront: true,
        }),
        picture("hit", center.add(context.screenOffset(stray(knock) * 0.4, 0.2)), startMs, {
          scale: 0.6,
          frameMs: 28,
          inFront: true,
        }),
      ]),
      ...splash("shell", center, {
        count: 9,
        reach: 1.5,
        start: 0.3,
        lifeMs: 400,
        startMs: burstMs,
        arc: 0.5,
        scale: 0.75,
        tint: SHELL_TINT,
        inFront: true,
      }),
      picture("shell-bits", center, burstMs, { scale: 1.6, frameMs: 32, inFront: true }),
      picture("ring", center, burstMs, { scale: 1.2, frameMs: 40, inFront: true }),
    ],
    impactMs: 0,
  };
}

/**
 * Clonage: smoke swallows the Pokémon at once, as the doll takes its place, and only shows the doll
 * when it lifts.
 */
export function substituteCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const hideMs = 420;
  const veil = Array.from({ length: 9 }, (_, puff) => {
    const angle = puff * 2.4;
    const reach = 0.36 * Math.sqrt(puff / 9);
    const seat = center.add(
      context.screenOffset(Math.cos(angle) * reach, Math.sin(angle) * reach + 0.05),
    );
    return swelling("puff", seat, seat, 0, hideMs, [1, 1.15], {
      loop: null,
      heldFrame: 2,
      tint: SMOKE_TINT,
      inFront: true,
    });
  });
  return {
    particles: [
      ...veil,
      ...splash("puff", center, {
        count: 8,
        reach: 1,
        start: 0.3,
        rise: 0.35,
        lifeMs: 380,
        frameMs: 54,
        startMs: hideMs - 60,
        scale: 0.85,
        tint: SMOKE_TINT,
        inFront: true,
      }),
      ...splash("heal-mote", center, {
        count: 10,
        reach: 1.2,
        lifeMs: 380,
        startMs: hideMs - 40,
        arc: 0.4,
        scale: 0.8,
        inFront: true,
      }),
      ...splash("glint", center, {
        count: 5,
        reach: 1,
        lifeMs: 300,
        frameMs: 60,
        startMs: hideMs + 60,
        scale: 0.8,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Synthèse: the sun comes out over the Pokémon, which drinks its light in. */
export function synthesisCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const sky = center.add(context.screenOffset(0.55, 1.55));
  const shineMs = 160;
  const glowMs = 560;
  return {
    particles: [
      swelling("sun", sky, sky, 0, shineMs, [0.2, 1], { inFront: true }),
      swelling("sun", sky, sky, shineMs, glowMs, [1, 1.1], { frameMs: 45, inFront: true }),
      ...[-0.45, -0.15, 0.15, 0.45].map((side, beam) =>
        streak(
          "beam-body",
          context,
          Vector3.Lerp(sky, center, 0.2),
          ground.add(context.screenOffset(side, 0)),
          {
            startMs: shineMs + beam * 50,
            lifeMs: glowMs - beam * 50,
            travelMs: 120,
            scale: 0.34,
            tint: SUNBEAM_TINT,
            behind: beam % 2 === 0,
          },
        ),
      ),
      ...[0, 220].map((delay) =>
        picture("sun-sparkle", center, shineMs + 140 + delay, {
          scale: 1.3,
          frameMs: 36,
          inFront: true,
        }),
      ),
      ...orbit("leaf", center, {
        count: 5,
        radius: [0.75, 0.45],
        height: [-0.4, 0.7],
        turns: 0.8,
        startMs: shineMs,
        lifeMs: glowMs,
        loop: looped("leaf"),
        frameMs: 50,
        scale: 0.85,
      }),
      picture("ring", center, shineMs + glowMs - 200, {
        scale: 0.9,
        frameMs: 40,
        tint: HEAL_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}
