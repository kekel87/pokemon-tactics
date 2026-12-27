import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { coneLanes } from "./babylon-dedicated-effects-classics.js";
import {
  type DedicatedScene,
  farthestTile,
  gather,
  jet,
  looped,
  picture,
  planted,
  raised,
  ringFacing,
  splash,
  stray,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  type EffectLayout,
  flightMs,
  ORB_MIDDLE_FRAMES,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of the regulars that are sent off, or used on oneself (plan 323, tenth lot). */

const FROST_TINT = new Color4(0.62, 0.88, 1, 0.8);
const DRAKE_TINT = new Color4(0.76, 0.5, 1, 1);
const DREAM_TINT = new Color4(0.62, 0.72, 1, 0.5);
const BARRIER_TINT = new Color4(0.55, 0.68, 1, 0.9);
const DISCORD_TINT = new Color4(1, 0.42, 0.82, 1);
const DISCORD_DEEP_TINT = new Color4(0.7, 0.36, 1, 1);
const CHARM_TINT = new Color4(1, 0.78, 0.92, 1);
const LULL_TINT = new Color4(0.86, 0.9, 1, 1);
const MOONBEAM_TINT = new Color4(0.8, 0.86, 1, 0.75);

/** Lyophilisation: a breath of dry cold, whose shards then close in on the target and burst. */
export function freezeDryCast({ context, origin, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const flight = flightMs(tileDistance(origin, target));
  return {
    particles: [
      ...jet("puff", launch, point, {
        shots: 6,
        everyMs: 24,
        flightMs: flight,
        scales: [0.3, 0.7],
        spread: 0.2,
        frameMs: 50,
        tint: FROST_TINT,
      }),
      ...jet("ice-shard", launch, point, {
        shots: 5,
        everyMs: 28,
        flightMs: flight,
        scales: [0.8, 1.2],
        spread: 0.3,
        frameMs: 30,
        tint: FROST_TINT,
        inFront: true,
      }),
    ],
    impactMs: flight,
  };
}

export function freezeDryStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const closeMs = 150;
  return [
    ...splash("ice-shard", point, {
      count: 8,
      reach: 0.18,
      start: 0.75,
      lifeMs: closeMs,
      variants: true,
      tint: FROST_TINT,
      scale: 1.1 * strength,
      inFront: true,
    }),
    picture("ice-crackle", point, closeMs, { scale: 0.55 * strength, frameMs: 45, inFront: true }),
  ];
}

/** Draco-Choc: a ringed star of draconic power, trailing sparks all along its line. */
export function dragonPulseCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const chargeMs = 110;
  const flight = 50 + 60 * tileDistance(origin, end);
  const facing = ringFacing(context.screenAngle(launch, tip));
  return {
    particles: [
      swelling("dragon-star", launch, launch, 0, chargeMs, [0.25, 1], { inFront: true }),
      swelling("dragon-star", launch, tip, chargeMs, flight, [0.9, 1.15], { inFront: true }),
      ...jet("orb", launch, tip, {
        shots: 9,
        everyMs: 16,
        startMs: chargeMs + 16,
        flightMs: flight,
        scales: [0.16, 0.05],
        spread: 0.25,
        loop: ORB_MIDDLE_FRAMES,
        tint: DRAKE_TINT,
      }),
      ...scene.tiles.map((tile) =>
        picture(
          "wave",
          context.worldAt(tile),
          chargeMs + (flight * tileDistance(origin, tile)) / tileDistance(origin, end),
          { ...facing, scale: 1.05, frameMs: 20, tint: DRAKE_TINT, inFront: true },
        ),
      ),
    ],
    impactMs: chargeMs + flight,
  };
}

export function dragonPulseStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("ring", point, 0, {
      scale: 0.52 * strength,
      frameMs: 32,
      tint: DRAKE_TINT,
      inFront: true,
    }),
    ...splash("orb", point, {
      count: 8,
      reach: 0.65,
      start: 0.2,
      lifeMs: 280,
      loop: ORB_MIDDLE_FRAMES,
      scale: 0.11 * strength,
      tint: DRAKE_TINT,
      inFront: true,
    }),
  ];
}

/** Z after Z drifting up from a sleeper, bigger as they go. */
function sleepLetters(
  { context, origin }: DedicatedScene,
  { count, everyMs, startMs }: { count: number; everyMs: number; startMs: number },
): Particle[] {
  const head = raised(context.worldAt(origin), 0.35);
  return Array.from({ length: count }, (_, letter) => {
    const lean = letter % 2 === 0 ? 0.35 : 0.6;
    return particle(
      "status-asleep",
      head,
      head.add(context.screenOffset(lean, 0.85)),
      startMs + letter * everyMs,
      420,
      UNTINTED,
      { heldFrame: 0, scale: 0.35, scaleTo: 0.8, inFront: true },
    );
  });
}

/** Repos: night closes softly around the sleeper, and its strength comes back in it. */
export function restCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const center = context.worldAt(origin);
  return {
    particles: [
      swelling("orb", center, center, 0, 260, [0.1, 0.42], {
        loop: null,
        heldFrame: 10,
        tint: DREAM_TINT,
        behind: true,
      }),
      swelling("orb", center, center, 260, 420, [0.42, 0.38], {
        loop: null,
        heldFrame: 10,
        tint: DREAM_TINT,
        behind: true,
      }),
      ...sleepLetters(scene, { count: 3, everyMs: 120, startMs: 50 }),
      ...gather("heal-mote", center, {
        count: 7,
        radius: 0.8,
        everyMs: 40,
        lifeMs: 280,
        startMs: 80,
        frameMs: 28,
        scale: 0.6,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Paresse: a sleeper's bubble swells at its nose, and pops. */
export function slackOffCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const nose = context.worldAt(origin).add(context.screenOffset(0.2, 0.12));
  const swollen = nose.add(context.screenOffset(0.12, 0.1));
  const swellMs = 420;
  return {
    particles: [
      particle("nose-bubble", nose, swollen, 0, swellMs, UNTINTED, {
        heldFrame: 0,
        scale: 0.15,
        scaleTo: 0.62,
        inFront: true,
      }),
      picture("nose-bubble", swollen, swellMs, {
        lifeMs: 110,
        heldFrame: 1,
        scale: 0.7,
        inFront: true,
      }),
      ...sleepLetters(scene, { count: 1, everyMs: 0, startMs: 120 }),
      ...splash("heal-sparkle", context.worldAt(origin), {
        count: 6,
        reach: 0.6,
        rise: 0.35,
        start: 0.25,
        startMs: swellMs,
        lifeMs: 300,
        scale: 0.7,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

/** Protection: three panes of blue light rise around the caster, and a gleam runs over them. */
export function reflectCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const riseMs = 140;
  return {
    particles: [
      ...[0, -0.5, 0.5].flatMap((right, pane) => {
        const at = center.add(context.screenOffset(right, pane === 0 ? 0.22 : -0.05));
        const look = {
          tint: BARRIER_TINT,
          scale: 0.46,
          squash: 1.1,
          ...(pane === 0 ? { behind: true } : { inFront: true }),
        };
        const startMs = pane * 60;
        return [
          particle("screen", raised(at, -0.5), at, startMs, riseMs, BARRIER_TINT, {
            ...look,
            heldFrame: 7,
            scale: 0.2,
            scaleTo: 0.46,
          }),
          picture("screen", at, startMs + riseMs, { ...look, frameMs: 45 }),
        ];
      }),
      ...[-0.5, 0.5].map((right, gleam) =>
        picture("glint", center.add(context.screenOffset(right, 0.35)), riseMs + 160 + gleam * 90, {
          scale: 0.9,
          frameMs: 40,
          inFront: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

/** Dissonance Psy: jagged rings that grate against one another, jolting down the cone. */
export function psychicNoiseCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = context.worldAt(coneLanes(scene)[0]?.to ?? scene.target);
  const angle = context.screenAngle(launch, end);
  const across = context.screenOffset(-Math.sin(angle), Math.cos(angle));
  const reach = Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
  const back = launch.subtract(end);
  return {
    particles: Array.from({ length: 3 }, (_, ring) =>
      swelling("jagged-ring", launch, end, ring * 125, 330, [0.35, 0.6 * reach], {
        ...ringFacing(angle),
        loop: null,
        heldFrame: 6,
        // Off beat: each ring jolts to the other side of the one before.
        track: (progress) =>
          back
            .scale(1 - progress)
            .addInPlace(
              across.scale(
                Math.sign(Math.sin(progress * 22 + ring * Math.PI)) *
                  0.14 *
                  Math.min(1, progress * 3),
              ),
            ),
        tint: ring % 2 === 0 ? DISCORD_TINT : DISCORD_DEEP_TINT,
        inFront: true,
      }),
    ),
    impactMs: 0,
  };
}

export function psychicNoiseStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("jagged-ring", context.worldAt(origin), 0, {
      scale: 0.6 * strength,
      frameMs: 28,
      tint: DISCORD_DEEP_TINT,
      inFront: true,
    }),
  ];
}

interface SongSettings {
  /** Pictures sent down each column of the cone. */
  verses: number;
  everyMs: number;
  lifeMs: number;
  /** How far the tune sways beside its column. */
  sway: number;
  scale: number;
}

/** A tune that sways down every column of a cone, a note at a time. */
function song(
  scene: DedicatedScene,
  { verses, everyMs, lifeMs, sway, scale }: SongSettings,
  noteOf: (index: number) => Pick<Particle, "strip" | "tint"> & { heldFrame: number },
): Particle[] {
  const { context, launch } = scene;
  return coneLanes(scene).flatMap(({ to }, lane) => {
    const end = context.worldAt(to);
    const back = launch.subtract(end);
    return Array.from({ length: verses }, (_, verse) => {
      const { strip, tint, heldFrame } = noteOf(verse * 3 + lane);
      return particle(
        strip,
        launch,
        end,
        verse * everyMs + (lane % 2) * (everyMs / 2),
        lifeMs,
        tint,
        {
          heldFrame,
          scale: scale * 0.6,
          scaleTo: scale,
          track: (progress) =>
            back
              .scale(1 - progress)
              .addInPlace(
                context.screenOffset(
                  0,
                  Math.sin(progress * Math.PI * 2 + verse * 1.3) * sway * Math.min(1, progress * 3),
                ),
              ),
          inFront: true,
        },
      );
    });
  });
}

/** Voix Envoûtante: hearts and notes carried on one soft wave. */
export function alluringVoiceCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = context.worldAt(coneLanes(scene)[0]?.to ?? scene.target);
  const reach = Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
  return {
    particles: [
      ...[0, 150].map((startMs) =>
        swelling("wave", launch, end, startMs, 330, [0.3, 0.8 * reach], {
          ...ringFacing(context.screenAngle(launch, end)),
          loop: null,
          heldFrame: 7,
          tint: CHARM_TINT,
          inFront: true,
        }),
      ),
      ...song(scene, { verses: 4, everyMs: 75, lifeMs: 340, sway: 0.16, scale: 1 }, (index) =>
        index % 2 === 0
          ? { strip: "status-infatuated", tint: UNTINTED, heldFrame: 0 }
          : { strip: "notes", tint: CHARM_TINT, heldFrame: (index * 3 + 2) % 15 },
      ),
    ],
    impactMs: 0,
  };
}

export function alluringVoiceStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    ...splash("status-infatuated", context.worldAt(origin), {
      count: 5,
      reach: 0.55,
      start: 0.2,
      rise: 0.35,
      lifeMs: 300,
      heldFrame: 0,
      scale: strength,
      inFront: true,
    }),
    picture("ring", context.worldAt(origin), 0, {
      scale: 0.5 * strength,
      frameMs: 34,
      tint: CHARM_TINT,
      inFront: true,
    }),
  ];
}

/** Berceuse: a slow tune sways over the whole cone; the last verses are already asleep. */
export function singCast(scene: DedicatedScene): EffectLayout {
  const verses = 5;
  return {
    particles: song(
      scene,
      { verses, everyMs: 95, lifeMs: 420, sway: 0.24, scale: 0.95 },
      (index) =>
        index >= (verses - 1) * 3
          ? { strip: "status-asleep", tint: UNTINTED, heldFrame: 0 }
          : { strip: "notes", tint: LULL_TINT, heldFrame: (index * 3 + 2) % 15 },
    ),
    impactMs: 0,
  };
}

/** Rafale Psy: a ray made of rings of every colour, threaded one behind the other. */
export function psybeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const flight = 100 + 80 * tileDistance(origin, end);
  return {
    particles: jet("aurora-ring", launch, tip, {
      shots: 18,
      everyMs: 17,
      flightMs: flight,
      scales: [0.7, 1.4],
      frameMs: 40,
      row: directionRowForAngle(context.screenAngle(launch, tip)),
      inFront: true,
    }),
    impactMs: flight,
  };
}

export function psybeamStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 70, 140].map((startMs, ring) =>
    swelling(
      "aurora-ring",
      point,
      point,
      startMs,
      200,
      [0.7 * strength, (1.9 - ring * 0.3) * strength],
      {
        frameMs: 40,
        inFront: true,
      },
    ),
  );
}

/** Éruption: the caster goes up like a volcano; fire bursts out of every tile, burning rocks rain on it. */
export function eruptionCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const ground = context.groundAt(origin);
  const mouth = raised(ground, 0.7);
  const airMs = 330;
  return {
    particles: [
      planted("volcano", ground, 0, { scale: 0.95, frameMs: 38, inFront: true }),
      ...tiles.flatMap((tile, index) => {
        const tileGround = context.groundAt(tile);
        const burstMs = (tileDistance(origin, tile) - 1) * 70;
        return [
          planted("flame-lick", tileGround, burstMs, { scale: 0.8, frameMs: 24, lifeMs: 240 }),
          particle(
            "lava-rock",
            mouth,
            tileGround.add(context.screenOffset(stray(index) * 0.25, 0)),
            90 + (index % 4) * 40,
            airMs,
            UNTINTED,
            { arc: 1.4, frameMs: 40, loop: looped("lava-rock"), scale: 0.8, inFront: true },
          ),
          picture("lava-burst", raised(tileGround, 0.1), 90 + (index % 4) * 40 + airMs, {
            scale: 1.1,
            frameMs: 45,
            lifeMs: 135,
          }),
        ];
      }),
    ],
    impactMs: 0,
  };
}

/** Rayon Lune: the moon rises over the Pokémon, and its light snows down on it. */
export function moonlightCast({ context, origin }: DedicatedScene): EffectLayout {
  const center = context.worldAt(origin);
  const sky = center.add(context.screenOffset(0, 1.2));
  const riseMs = 180;
  const glowMs = 520;
  return {
    particles: [
      swelling("moon", sky.add(new Vector3(0, -0.3, 0)), sky, 0, riseMs, [0.3, 0.8], {
        inFront: true,
      }),
      swelling("moon", sky, sky, riseMs, glowMs, [0.8, 0.85], { inFront: true }),
      ...[-0.32, 0, 0.32].map((side) =>
        streak(
          "beam-body",
          context,
          sky.add(context.screenOffset(side * 0.4, -0.25)),
          context.groundAt(origin).add(context.screenOffset(side, 0)),
          {
            startMs: riseMs,
            lifeMs: glowMs,
            travelMs: 140,
            scale: 0.24,
            tint: MOONBEAM_TINT,
            behind: true,
          },
        ),
      ),
      ...[0, 170].map((delay) =>
        picture("moon-dust", center, riseMs + 80 + delay, {
          scale: 1.05,
          frameMs: 36,
          mirrored: delay > 0,
          inFront: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}
