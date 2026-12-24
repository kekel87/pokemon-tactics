import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType, type Position } from "@pokemon-tactic/core";
import { MoveEffectForm, type MoveEffectSpec } from "@pokemon-tactic/render-ports";
import {
  BABYLON_MOVE_EFFECT_STRONG_MARK_SCALE,
  BABYLON_MOVE_EFFECT_TILE_MS,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import {
  type EffectLayout,
  flightMs,
  type LayoutContext,
  scatter,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle, stripLifeMs } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS, type MoveEffectStripKey } from "./move-effect-atlas.js";

/*
 * Effects of their own for a few moves (plan 319), after their PMD Origins data. Everything they
 * need lives here: with an empty `DEDICATED_MOVE_EFFECTS`, every move plays its family's effect.
 * Times are combat ms.
 */

/** What a dedicated layout draws from. */
interface DedicatedScene {
  context: LayoutContext;
  /** The caster's tile; for a blow, the struck Pokémon's. */
  origin: Position;
  /** The caster's mouth. */
  launch: Vector3;
  tiles: readonly Position[];
  sinceAttackStartMs: number;
  /** Bigger marks on a super-effective blow. */
  strength: number;
}

interface DedicatedMoveEffect {
  /** Its look only holds for its own type: a retyped move goes back to its family's effect. */
  type: PokemonType;
  /** From the caster to the tiles. */
  cast(scene: DedicatedScene): EffectLayout;
  /** On each struck Pokémon, in place of the generic spark. */
  strike?(scene: DedicatedScene): Particle[];
}

const UNTINTED = new Color4(1, 1, 1, 1);

/** Lance-Flammes: twice PMD Origins' eight shots over the same time, for an unbroken jet. */
const FLAME_SHOTS = 16;
const FLAME_EVERY_MS = 39;
/** Each shot grows on its way, by steps: from the mouth's width to a tile's. */
const FLAME_SCALES = [0.35, 0.55, 0.75, 0.95] as const;
/** How far a shot strays from the line at its end (world units, each way). */
const FLAME_SPREAD = 0.14;
const FLAME_BURST_SCALE = 0.65;

/** Tonnerre: its strike's sound comes this long after the attack starts. */
const THUNDER_STRIKE_AT_MS = 700;
/** The charge always shows this long, however slow the caster's swing. */
const THUNDER_MIN_CHARGE_MS = 200;
const THUNDER_CHARGE_SCALES = [0.25, 0.4, 0.55] as const;
/** The bolts land one after the other along the line. */
const THUNDER_TILE_MS = 20;
const THUNDER_HEIGHT = 5;
const THUNDER_SCALE = 0.8;
/** The bolt's rounded end is drawn in the lower half of its picture. */
const THUNDER_TIP_LIFT = 0.2;
const THUNDER_HIT_SCALE = 0.6;
/** Its sparks only: the picture then turns into a plain disc that would hide the Pokémon. */
const THUNDER_HIT_FRAMES = 3;
const THUNDER_HIT_FRAME_MS = 60;

/** Surf: columns of water rising tile after tile, away from the caster. */
const SURF_COLUMN_SCALE = 0.55;
const SURF_COLUMN_FRAME_MS = 40;
/** From the ground to the middle of a column's picture. */
const SURF_COLUMN_LIFT = 0.7;
/** The blow lands once the column stands up on the farthest tile. */
const SURF_RISE_MS = 120;
const SURF_DROPS = 8;
const SURF_DROP_REACH = 0.8;
const SURF_DROP_MS = 330;
const SURF_DROP_SCALE = 0.55;
/** The drops leave from around the Pokémon, not piled up on it (world units). */
const SURF_DROP_START = 0.3;
/** Past the strip's first picture, a ball as big as the Pokémon. */
const SURF_DROP_FRAMES = [1, 4] as const;

/** Séisme: its three shocks' sounds, after the attack starts. */
const QUAKE_SHOCKS_AT_MS = [450, 850, 1250] as const;
/** Each shock opens one crown over the whole zone, in earth colours. */
const QUAKE_CROWN_FRAME_MS = 40;
const QUAKE_TINT = new Color4(0.82, 0.62, 0.42, 1);
/** The blow lands as the first shock reaches the zone's edge. */
const QUAKE_ARRIVAL_MS = 120;
const QUAKE_ROCKS_PER_TILE = 2;
const QUAKE_ROCK_MS = 340;
const QUAKE_ROCK_ARC = 0.7;
const QUAKE_ROCK_STRAY = 0.35;

function reach(origin: Position, tiles: readonly Position[]): number {
  return Math.max(1, ...tiles.map((tile) => tileDistance(origin, tile)));
}

function looped(strip: MoveEffectStripKey): readonly [number, number] {
  return [0, MOVE_EFFECT_STRIPS[strip].frames - 1];
}

function raised(point: Vector3, height: number): Vector3 {
  return point.add(new Vector3(0, height, 0));
}

function flamethrowerCast({ context, origin, launch, tiles }: DedicatedScene): EffectLayout {
  const farthest = tiles.reduce(
    (best, tile) => (tileDistance(origin, tile) > tileDistance(origin, best) ? tile : best),
    origin,
  );
  const lifeMs = flightMs(tileDistance(origin, farthest));
  const stepMs = lifeMs / FLAME_SCALES.length;
  const particles = Array.from({ length: FLAME_SHOTS }, (_, shot) => {
    const end = context
      .worldAt(farthest)
      .add(
        new Vector3(
          (scatter(shot) - 0.5) * 2 * FLAME_SPREAD,
          (scatter(shot + FLAME_SHOTS) - 0.5) * 2 * FLAME_SPREAD,
          (scatter(shot + 2 * FLAME_SHOTS) - 0.5) * 2 * FLAME_SPREAD,
        ),
      );
    return FLAME_SCALES.map((scale, step) =>
      particle(
        "flame-jet",
        Vector3.Lerp(launch, end, step / FLAME_SCALES.length),
        Vector3.Lerp(launch, end, (step + 1) / FLAME_SCALES.length),
        shot * FLAME_EVERY_MS + step * stepMs,
        stepMs,
        UNTINTED,
        { scale, loop: looped("flame-jet") },
      ),
    );
  }).flat();
  return { particles, impactMs: lifeMs };
}

function flamethrowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    particle("flame-burst", point, point, 0, stripLifeMs("flame-burst"), UNTINTED, {
      scale: FLAME_BURST_SCALE * strength,
      inFront: true,
    }),
  ];
}

function thunderboltCast({
  context,
  origin,
  launch,
  tiles,
  sinceAttackStartMs,
}: DedicatedScene): EffectLayout {
  const strikeMs = Math.max(THUNDER_MIN_CHARGE_MS, THUNDER_STRIKE_AT_MS - sinceAttackStartMs);
  const stepMs = strikeMs / THUNDER_CHARGE_SCALES.length;
  const charge = THUNDER_CHARGE_SCALES.map((scale, step) =>
    particle("shock-ball", launch, launch, step * stepMs, stepMs, UNTINTED, {
      scale,
      loop: looped("shock-ball"),
      inFront: true,
    }),
  );
  const bolts = tiles.flatMap((tile) => {
    const ground = context.groundAt(tile);
    const tip = raised(ground, THUNDER_TIP_LIFT);
    const startMs = strikeMs + (tileDistance(origin, tile) - 1) * THUNDER_TILE_MS;
    const options = { scale: THUNDER_SCALE, inFront: true };
    return [
      particle(
        "lightning-body",
        raised(ground, THUNDER_HEIGHT),
        tip,
        startMs,
        stripLifeMs("lightning-body"),
        UNTINTED,
        { ...options, travelMs: 0, stretched: true },
      ),
      particle(
        "lightning-head",
        tip,
        tip,
        startMs,
        stripLifeMs("lightning-head"),
        UNTINTED,
        options,
      ),
    ];
  });
  return { particles: [...charge, ...bolts], impactMs: strikeMs };
}

function thunderboltStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    particle("shock-hit", point, point, 0, THUNDER_HIT_FRAMES * THUNDER_HIT_FRAME_MS, UNTINTED, {
      scale: THUNDER_HIT_SCALE * strength,
      frameMs: THUNDER_HIT_FRAME_MS,
      inFront: true,
    }),
  ];
}

function surfCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const particles = tiles.map((tile) => {
    const point = raised(context.groundAt(tile), SURF_COLUMN_LIFT);
    return particle(
      "water-column",
      point,
      point,
      (tileDistance(origin, tile) - 1) * BABYLON_MOVE_EFFECT_TILE_MS,
      stripLifeMs("water-column", SURF_COLUMN_FRAME_MS),
      UNTINTED,
      { scale: SURF_COLUMN_SCALE, frameMs: SURF_COLUMN_FRAME_MS },
    );
  });
  return {
    particles,
    impactMs: (reach(origin, tiles) - 1) * BABYLON_MOVE_EFFECT_TILE_MS + SURF_RISE_MS,
  };
}

function surfStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return Array.from({ length: SURF_DROPS }, (_, drop) => {
    const angle = (drop / SURF_DROPS) * Math.PI * 2;
    const outwards = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const from = point.add(outwards.scale(SURF_DROP_START));
    const end = point.add(outwards.scale(SURF_DROP_REACH));
    return particle("water-drop", from, end, 0, SURF_DROP_MS, UNTINTED, {
      scale: SURF_DROP_SCALE * strength,
      loop: SURF_DROP_FRAMES,
      frameMs: SURF_DROP_MS / (SURF_DROP_FRAMES[1] - SURF_DROP_FRAMES[0] + 1),
      arc: SURF_DROP_REACH / 2,
      inFront: true,
    });
  });
}

function earthquakeCast({
  context,
  origin,
  tiles,
  sinceAttackStartMs,
}: DedicatedScene): EffectLayout {
  const [firstShock] = QUAKE_SHOCKS_AT_MS;
  // A swing slower than the first sound pushes the three shocks back together.
  const leadMs = Math.min(sinceAttackStartMs, firstShock);
  const center = context.groundAt(origin);
  const width = (2 * reach(origin, tiles) + 1) * BABYLON_SPRITE_PIXELS_PER_UNIT;
  const particles = QUAKE_SHOCKS_AT_MS.flatMap((atMs, shock) => {
    const shockMs = atMs - leadMs;
    const crown = particle(
      "quake-ring",
      center,
      center,
      shockMs,
      stripLifeMs("quake-ring", QUAKE_CROWN_FRAME_MS),
      QUAKE_TINT,
      {
        scale: width / MOVE_EFFECT_STRIPS["quake-ring"].frameWidth,
        frameMs: QUAKE_CROWN_FRAME_MS,
        inFront: true,
      },
    );
    const rocks = tiles.flatMap((tile, tileIndex) => {
      const ground = context.groundAt(tile);
      const startMs = shockMs + (tileDistance(origin, tile) - 1) * BABYLON_MOVE_EFFECT_TILE_MS;
      return Array.from({ length: QUAKE_ROCKS_PER_TILE }, (_, rock) => {
        const seed = (shock * tiles.length + tileIndex) * QUAKE_ROCKS_PER_TILE + rock;
        const stray = (offset: number): number =>
          (scatter(seed * 3 + offset) - 0.5) * 2 * QUAKE_ROCK_STRAY;
        const from = ground.add(new Vector3(stray(0), 0, stray(1)));
        return particle(
          "projectile-rock",
          from,
          from.add(new Vector3(stray(1) / 2, 0, stray(0) / 2)),
          startMs,
          QUAKE_ROCK_MS,
          UNTINTED,
          {
            heldFrame: Math.floor(
              scatter(seed * 3 + 2) * MOVE_EFFECT_STRIPS["projectile-rock"].frames,
            ),
            arc: QUAKE_ROCK_ARC * (0.6 + 0.4 * scatter(seed)),
          },
        );
      });
    });
    return [crown, ...rocks];
  });
  return { particles, impactMs: firstShock - leadMs + QUAKE_ARRIVAL_MS };
}

/** Move → its own effect. Drop an entry and the move plays its family's effect again. */
export const DEDICATED_MOVE_EFFECTS: Readonly<Record<string, DedicatedMoveEffect>> = {
  flamethrower: {
    type: PokemonType.Fire,
    cast: flamethrowerCast,
    strike: flamethrowerStrike,
  },
  thunderbolt: {
    type: PokemonType.Electric,
    cast: thunderboltCast,
    strike: thunderboltStrike,
  },
  surf: { type: PokemonType.Water, cast: surfCast, strike: surfStrike },
  earthquake: { type: PokemonType.Ground, cast: earthquakeCast },
};

/** The move's own effect, or null when it has none: its family's then plays (`layoutMoveEffect`). */
export function layoutDedicatedMoveEffect(
  context: LayoutContext,
  origin: Position,
  spec: MoveEffectSpec,
  launch: Vector3,
  effects = DEDICATED_MOVE_EFFECTS,
): EffectLayout | null {
  const dedicated = spec.moveId === undefined ? undefined : effects[spec.moveId];
  if (!dedicated || dedicated.type !== spec.type) {
    return null;
  }
  const scene: DedicatedScene = {
    context,
    origin,
    launch,
    // The caster's own tile is not part of what the move sweeps.
    tiles: spec.affectedTiles.filter((tile) => tileDistance(origin, tile) > 0),
    sinceAttackStartMs: spec.sinceAttackStartMs ?? 0,
    strength: spec.effectiveness > 1 ? BABYLON_MOVE_EFFECT_STRONG_MARK_SCALE : 1,
  };
  if (spec.form === MoveEffectForm.Impact) {
    return dedicated.strike ? { particles: dedicated.strike(scene), impactMs: 0 } : null;
  }
  return dedicated.cast(scene);
}
