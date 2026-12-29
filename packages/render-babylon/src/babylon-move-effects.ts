import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Sprite } from "@babylonjs/core/Sprites/sprite";
import { SpriteManager } from "@babylonjs/core/Sprites/spriteManager";
import type { Scene } from "@babylonjs/core/scene";
import { PokemonType, type Position } from "@pokemon-tactic/core";
import type { MoveEffectPlayback, MoveEffectSpec } from "@pokemon-tactic/render-ports";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_HUD_RENDERING_GROUP,
  BABYLON_MOVE_EFFECT_CAMERA_PULL,
  BABYLON_MOVE_EFFECT_CAPACITY,
  BABYLON_MOVE_EFFECT_GROUND_LIFT,
  BABYLON_MOVE_EFFECT_IN_FRONT_PULL,
  BABYLON_MOVE_EFFECT_LIFT,
  BABYLON_SPRITE_HEAD_LIFT_FALLBACK,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
} from "./babylon-constants.js";
import { layoutDedicatedMoveEffect } from "./babylon-dedicated-move-effects.js";
import { createLaidPictures, type LaidPicture } from "./babylon-laid-pictures.js";
import { type LayoutContext, layoutMoveEffect } from "./babylon-move-effect-layouts.js";
import { type Particle, particleFrame } from "./babylon-move-effect-particle.js";
import type { TileHeightLookup } from "./babylon-tile-highlights.js";
import { MOVE_EFFECT_TYPE_COLORS } from "./constants.js";
import {
  MOVE_EFFECT_SHEET_HEIGHT,
  MOVE_EFFECT_SHEET_URL,
  MOVE_EFFECT_SHEET_WIDTH,
  MOVE_EFFECT_STRIPS,
  type MoveEffectStripKey,
} from "./move-effect-atlas.js";
import type { BoardLight } from "./shaders/board-light-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

export interface MoveEffects {
  /**
   * Play a move's effect from `origin` (the caster's tile, or the struck Pokémon's for a spark).
   * `launch` is where a travelling effect leaves from — the caster's head — when the sprite knows it;
   * `bodyHeight` how tall the Pokémon at `origin` stands.
   */
  play(
    origin: Position,
    spec: MoveEffectSpec,
    launch?: Vector3,
    bodyHeight?: number,
  ): MoveEffectPlayback;
  /** Advance every effect by `combatDeltaMs` (the combat clock: speed, pause and scrub). */
  update(combatDeltaMs: number): void;
  /** What the effects in flight light around them. */
  lights(): readonly BoardLight[];
  /** Drop every effect in flight (the workshop's replay), settling their promises. */
  clear(): void;
  dispose(): void;
}

/** The red of the type turns the ground pink. */
const FIRE_LIGHT = new Color3(1, 0.5, 0.16);

/** The types whose attacks give light, and how much. */
const GLOWING_TYPES: Partial<Record<PokemonType, number>> = {
  [PokemonType.Fire]: 1.6,
  [PokemonType.Electric]: 1.7,
  [PokemonType.Fairy]: 1,
  [PokemonType.Psychic]: 0.9,
  [PokemonType.Dragon]: 0.9,
  [PokemonType.Ice]: 0.8,
  [PokemonType.Ghost]: 0.7,
};

const STRIP_KEYS = Object.keys(MOVE_EFFECT_STRIPS) as MoveEffectStripKey[];

/** Every strip's cell names, by direction row then frame, built once (cells are addressed by name). */
const CELL_NAMES = new Map<MoveEffectStripKey, readonly (readonly string[])[]>(
  STRIP_KEYS.map((key) => {
    const strip = MOVE_EFFECT_STRIPS[key];
    return [
      key,
      Array.from({ length: strip.rows }, (_, row) =>
        Array.from({ length: strip.frames }, (_, frame) => `${key}:${row}:${frame}`),
      ),
    ];
  }),
);

/** The sheet as the packed-sprite JSON Babylon reads: one named cell per frame and direction. */
function packedSheet(): string {
  const frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> = {};
  for (const key of STRIP_KEYS) {
    const strip = MOVE_EFFECT_STRIPS[key];
    (CELL_NAMES.get(key) ?? []).forEach((row, rowIndex) => {
      row.forEach((cellName, frame) => {
        frames[cellName] = {
          frame: {
            x: strip.x + frame * strip.frameWidth,
            y: strip.y + rowIndex * strip.frameHeight,
            w: strip.frameWidth,
            h: strip.frameHeight,
          },
        };
      });
    });
  }
  return JSON.stringify({ frames });
}

interface SpriteLayer {
  manager: SpriteManager;
  /** Sprites made so far: the manager only ever draws its first `capacity` ones. */
  created: number;
  /** Hidden sprites waiting for their next particle (disposing one walks the manager's list). */
  idle: Sprite[];
}

interface RunningEffect {
  type: PokemonType;
  elapsedMs: number;
  impactMs: number;
  durationMs: number;
  particles: Particle[];
  landImpact: () => void;
  finish: () => void;
}

/**
 * Generic move effects (plan 234, VFX lot 2a): PMD Origins particles from one packed sheet, drawn by
 * one sprite manager per layer (always facing the camera, one draw call), tinted by the move's type. Every
 * effect is a timeline of particles laid out up front (`layoutMoveEffect`) — so its impact and end
 * are known in advance (the workshop's sequence shows them) — and advanced by the combat clock,
 * which gives speed, pause and scrub for free. Drawn in the sprite group so the terrain in front
 * still hides them. What lies on the ground is cut on the tiles instead (`createLaidPictures`), at
 * `groundHeightAt`: the terrain itself, whatever stands on it.
 */
export function createMoveEffects(
  scene: Scene,
  heightAt: TileHeightLookup,
  groundHeightAt: TileHeightLookup,
  mapWidth: number,
  mapHeight: number,
): MoveEffects {
  const createLayer = (name: string, renderingGroupId: number): SpriteLayer => {
    const manager = new SpriteManager(
      name,
      MOVE_EFFECT_SHEET_URL,
      BABYLON_MOVE_EFFECT_CAPACITY,
      { width: MOVE_EFFECT_SHEET_WIDTH, height: MOVE_EFFECT_SHEET_HEIGHT },
      scene,
      // Alpha-test threshold: drop only the fully transparent texels (cells come from the packed JSON).
      0.01,
      Texture.NEAREST_SAMPLINGMODE,
      true,
      packedSheet(),
    );
    manager.renderingGroupId = renderingGroupId;
    manager.disableDepthWrite = true;
    manager.isPickable = false;
    return { manager, created: 0, idle: [] };
  };
  const board = createLayer("move_effects", BABYLON_SPRITE_RENDERING_GROUP);
  const top = createLayer("move_effects_top", BABYLON_HUD_RENDERING_GROUP);
  const laidPictures = createLaidPictures(
    scene,
    board.manager.texture,
    Array.from({ length: mapWidth * mapHeight }, (_, index) => {
      const x = index % mapWidth;
      const y = Math.floor(index / mapWidth);
      return tileTopCenter(x, y, groundHeightAt(x, y), mapWidth, mapHeight);
    }),
  );
  let running: RunningEffect[] = [];
  const cameraPull = new Vector3();
  const cameraRight = new Vector3();
  const cameraUp = new Vector3();
  const segment = new Vector3();

  const tileTop = (tile: Position, lift: number): Vector3 => {
    const top = tileTopCenter(tile.x, tile.y, heightAt(tile.x, tile.y), mapWidth, mapHeight);
    return new Vector3(top.x, top.y + lift, top.z);
  };

  const refreshCamera = (): void => {
    const camera = scene.activeCamera;
    if (!camera) {
      return;
    }
    camera.getDirectionToRef(Vector3.Forward(), cameraPull);
    cameraPull.scaleInPlace(BABYLON_MOVE_EFFECT_CAMERA_PULL);
    camera.getDirectionToRef(Vector3.Right(), cameraRight);
    camera.getDirectionToRef(Vector3.Up(), cameraUp);
  };

  const context: LayoutContext = {
    worldAt: (tile) => tileTop(tile, BABYLON_MOVE_EFFECT_LIFT),
    groundAt: (tile) => tileTop(tile, BABYLON_MOVE_EFFECT_GROUND_LIFT),
    screenAngle: (from, to) => {
      refreshCamera();
      to.subtractToRef(from, segment);
      return Math.atan2(Vector3.Dot(segment, cameraUp), Vector3.Dot(segment, cameraRight));
    },
    screenOffset: (right, up) => {
      refreshCamera();
      return cameraRight.scale(right).addInPlace(cameraUp.scale(up));
    },
  };

  /** A segment's length as seen on screen (its depth along the view does not show). */
  const screenLength = (from: Vector3, to: Vector3): number => {
    to.subtractToRef(from, segment);
    return Math.hypot(Vector3.Dot(segment, cameraRight), Vector3.Dot(segment, cameraUp));
  };

  /** A sprite for a particle, or none once the manager is full (the particle is then skipped). */
  const acquireSprite = (item: Particle): Sprite | null => {
    const layer = item.onTop ? top : board;
    let sprite = layer.idle.pop();
    if (!sprite) {
      if (layer.created >= BABYLON_MOVE_EFFECT_CAPACITY) {
        return null;
      }
      layer.created += 1;
      sprite = new Sprite("move_effect", layer.manager);
    }
    const strip = MOVE_EFFECT_STRIPS[item.strip];
    const width = (strip.frameWidth / BABYLON_SPRITE_PIXELS_PER_UNIT) * item.scale;
    sprite.width = width;
    sprite.height = (strip.frameHeight / BABYLON_SPRITE_PIXELS_PER_UNIT) * item.scale * item.squash;
    sprite.color = item.tint;
    sprite.angle = item.angle;
    sprite.isPickable = false;
    sprite.isVisible = true;
    sprite.invertV = item.flipped;
    sprite.invertU = item.mirrored;
    return sprite;
  };

  const releaseSprite = (item: Particle): void => {
    if (item.sprite) {
      item.sprite.isVisible = false;
      (item.onTop ? top : board).idle.push(item.sprite);
      item.sprite = null;
      item.frame = -1;
    }
  };

  /** How far from its place a particle is drawn, in camera pulls: past what it must cover. */
  const depthOf = ({ behind, embedded, inFront, pull }: Particle): number => {
    const beside = behind ? 1 : embedded ? 0 : -1;
    // Pulled further towards the camera, past the struck Pokémon's sprite.
    const past = inFront ? BABYLON_MOVE_EFFECT_IN_FRONT_PULL : 0;
    return beside - past - pull / BABYLON_MOVE_EFFECT_CAMERA_PULL;
  };

  const placeParticle = (item: Particle, ageMs: number): void => {
    const sprite = item.sprite ?? acquireSprite(item);
    if (!sprite) {
      return;
    }
    item.sprite = sprite;
    const progress = item.travelMs > 0 ? Math.min(1, ageMs / item.travelMs) : 1;
    const position = sprite.position;
    Vector3.LerpToRef(item.from, item.to, progress, position);
    if (item.stretched) {
      // A ray's body: from its start to the running tip, as long on screen as the segment.
      sprite.height = Math.max(0.001, screenLength(item.from, position));
      Vector3.LerpToRef(item.from, position, 0.5, position);
    }
    position.y += item.arc * 4 * progress * (1 - progress);
    if (item.track) {
      item.to.addToRef(item.track(progress), position);
    }
    if (item.scaleTo !== null) {
      const strip = MOVE_EFFECT_STRIPS[item.strip];
      const scale = item.scale + (item.scaleTo - item.scale) * (ageMs / item.lifeMs);
      sprite.width = (strip.frameWidth / BABYLON_SPRITE_PIXELS_PER_UNIT) * scale;
      if (!item.stretched) {
        sprite.height = (strip.frameHeight / BABYLON_SPRITE_PIXELS_PER_UNIT) * scale * item.squash;
      }
    }
    position.addInPlace(cameraPull.scale(depthOf(item)));
    const frame = particleFrame(item, ageMs);
    if (frame !== item.frame) {
      item.frame = frame;
      sprite.cellRef = CELL_NAMES.get(item.strip)?.[item.row]?.[frame] ?? "";
    }
  };

  const layPicture = (item: Particle, ageMs: number): LaidPicture => {
    const strip = MOVE_EFFECT_STRIPS[item.strip];
    const scale = item.scale + ((item.scaleTo ?? item.scale) - item.scale) * (ageMs / item.lifeMs);
    const progress = item.travelMs > 0 ? Math.min(1, ageMs / item.travelMs) : 1;
    return {
      center: Vector3.Lerp(item.from, item.to, progress),
      half: (strip.frameWidth / BABYLON_SPRITE_PIXELS_PER_UNIT / 2) * scale,
      tint: item.tint,
      cell: {
        u: (strip.x + particleFrame(item, ageMs) * strip.frameWidth) / MOVE_EFFECT_SHEET_WIDTH,
        v: strip.y / MOVE_EFFECT_SHEET_HEIGHT,
        width: strip.frameWidth / MOVE_EFFECT_SHEET_WIDTH,
        height: strip.frameHeight / MOVE_EFFECT_SHEET_HEIGHT,
      },
    };
  };

  const settle = (effect: RunningEffect): void => {
    for (const item of effect.particles) {
      releaseSprite(item);
    }
    effect.landImpact();
    effect.finish();
  };

  const clear = (): void => {
    for (const effect of running) {
      settle(effect);
    }
    running = [];
    laidPictures.show([]);
  };

  /** One light at the heart of each effect, as wide as it spreads. */
  const lightOf = (effect: RunningEffect): BoardLight | null => {
    const glow = GLOWING_TYPES[effect.type];
    const shown = effect.particles.flatMap((item) =>
      // Where it is, not where it is drawn: the light must reach the ground under it.
      item.sprite ? [item.sprite.position.subtract(cameraPull.scale(depthOf(item)))] : [],
    );
    if (glow === undefined || shown.length === 0) {
      return null;
    }
    const heart = Vector3.Zero();
    for (const position of shown) {
      heart.addInPlace(position);
    }
    heart.scaleInPlace(1 / shown.length);
    const spread = shown.reduce((sum, at) => sum + Vector3.Distance(at, heart), 0) / shown.length;
    // A big flame would otherwise hide all of the ground it lights.
    const widest = Math.max(...effect.particles.map(({ sprite }) => sprite?.width ?? 0));
    const left = effect.durationMs - effect.elapsedMs;
    return {
      position: heart.add(cameraPull.scale(-0.3)),
      color:
        effect.type === PokemonType.Fire
          ? FIRE_LIGHT
          : hexToColor3(MOVE_EFFECT_TYPE_COLORS[effect.type]),
      reach: 2.5 + 1.5 * spread + widest,
      strength: glow * Math.min(1, effect.elapsedMs / 120, left / 200),
    };
  };

  return {
    lights: () => running.map(lightOf).filter((light) => light !== null),
    play: (origin, spec, launch, bodyHeight = BABYLON_SPRITE_HEAD_LIFT_FALLBACK) => {
      const from = launch ?? context.worldAt(origin);
      const { particles, impactMs } =
        layoutDedicatedMoveEffect(context, origin, spec, from) ??
        layoutMoveEffect(context, origin, spec, from, bodyHeight);
      const durationMs = particles.reduce(
        (latest, item) => Math.max(latest, item.startMs + item.lifeMs),
        0,
      );
      let landImpact: () => void = () => undefined;
      let finish: () => void = () => undefined;
      const impact = new Promise<void>((resolve) => {
        landImpact = resolve;
      });
      const done = new Promise<void>((resolve) => {
        finish = resolve;
      });
      // Nothing drawn never lands on its own: whoever waits for the blow would wait for ever.
      if (impactMs <= 0 || durationMs <= 0) {
        landImpact();
      }
      if (durationMs <= 0) {
        finish();
      } else {
        running.push({
          type: spec.type,
          elapsedMs: 0,
          impactMs,
          durationMs,
          particles,
          landImpact,
          finish,
        });
      }
      return { impact, done, durationMs, impactMs };
    },
    update: (combatDeltaMs) => {
      if (running.length === 0) {
        return;
      }
      refreshCamera();
      let kept = 0;
      const laid: LaidPicture[] = [];
      for (const effect of running) {
        effect.elapsedMs += combatDeltaMs;
        for (const item of effect.particles) {
          const ageMs = effect.elapsedMs - item.startMs;
          if (ageMs >= item.lifeMs) {
            releaseSprite(item);
          } else if (ageMs >= 0 && item.laid) {
            laid.push(layPicture(item, ageMs));
          } else if (ageMs >= 0) {
            placeParticle(item, ageMs);
          }
        }
        if (effect.elapsedMs >= effect.impactMs) {
          effect.landImpact();
        }
        if (effect.elapsedMs >= effect.durationMs) {
          settle(effect);
        } else {
          running[kept++] = effect;
        }
      }
      running.length = kept;
      laidPictures.show(laid);
    },
    clear,
    dispose: () => {
      clear();
      laidPictures.dispose();
      board.manager.dispose();
      top.manager.dispose();
    },
  };
}
