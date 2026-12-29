import { Constants } from "@babylonjs/core/Engines/constants";
import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Matrix } from "@babylonjs/core/Maths/math.vector";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import {
  type AtlasFrame,
  type AtlasJson,
  combatClock,
  indexAtlasDurations,
  indexAtlasHitFrames,
  indexAtlasLungeFrames,
  indexFramesByDirection,
  type LungeFrames,
  PmdAnimationController,
  type PmdDirection,
  restingRhythmFor,
  type SemiInvulnerableDisplay,
  type SpriteOffsets,
  synthesizeFlyingIdle,
} from "@pokemon-tactic/view-core";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_AFTERIMAGE_ALPHA,
  BABYLON_AFTERIMAGE_EVERY_MS,
  BABYLON_AFTERIMAGE_LIFE_MS,
  BABYLON_ATTACK_DEPTH_BIAS,
  BABYLON_ATTACK_LUNGE_DISTANCE,
  BABYLON_CONFUSION_WOBBLE_ANGLE,
  BABYLON_CONFUSION_WOBBLE_PERIOD_MS,
  BABYLON_DAMAGE_FLASH_DIM_EMISSIVE,
  BABYLON_DEFAULT_FRAME_DURATION_MS,
  BABYLON_HUD_ANCHOR_MARGIN_PX,
  BABYLON_MEGA_AURA,
  BABYLON_PMD_DEFAULT_FRAME_TICKS,
  BABYLON_PMD_TICK_DURATION_MS,
  BABYLON_PREVIEW_FLASH_DIM_EMISSIVE,
  BABYLON_PREVIEW_FLASH_PERIOD_MS,
  BABYLON_PULSE_PERIOD_MS,
  BABYLON_SEMI_INVULNERABLE_LIFT,
  BABYLON_SHADOW_ALPHA,
  BABYLON_SHADOW_ALPHA_INDEX,
  BABYLON_SHADOW_GROUND_OFFSET,
  BABYLON_SHADOW_RADIUS_BY_SIZE,
  BABYLON_SHADOW_RADIUS_DEFAULT,
  BABYLON_SILHOUETTE_ALPHA,
  BABYLON_SILHOUETTE_RENDERING_GROUP,
  BABYLON_SPRITE_DEPTH_BIAS,
  BABYLON_SPRITE_GROUND_OFFSET_PX,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_WATER_FOAM_ALPHA_INDEX,
} from "./babylon-constants.js";
import { SHADOW_ONLY_LAYER } from "./board-daylight.js";
import {
  DAMAGE_FLASH_DURATION_MS,
  DAMAGE_FLASH_REPEAT,
  KO_TINT_COLOR,
  MEGA_LIGHT_COLOR,
  PULSE_MAX_SCALE,
  PULSE_MIN_SCALE,
} from "./constants.js";
import { createWaterFoamMaterial, type WaterFoamMaterial } from "./shaders/water-foam-material.js";
import { SpriteDepthPlugin } from "./sprite-depth-plugin.js";
import { SpriteFlashPlugin } from "./sprite-flash-plugin.js";
import { SpriteOutlinePlugin } from "./sprite-outline-plugin.js";

/** Billboards made so far: gives each its own breathing rhythm. */
let billboardCount = 0;

/** Waterline foam band width relative to the shadow diameter (the mon's footprint, ≈ body width). */
const WATER_FOAM_WIDTH_FACTOR = 1.8;
/** Waterline foam band height in world units (thin strip; ≈7 game pixels at 24 px/unit). */
const WATER_FOAM_HEIGHT = 0.2;
/** Nudge the foam band down by this many game pixels so it sits right at the contact line. */
const WATER_FOAM_DROP_PX = 2;

export type { SemiInvulnerableDisplay };

/** One fully-loaded PMD atlas (texture + indexed frames + PMD offsets), swappable for the Clonage doll. */
interface AtlasBundle {
  texture: Texture;
  framesByKey: Map<string, AtlasFrame[]>;
  durationsByAnimation: Map<string, number[]>;
  hitFrameByAnimation: Map<string, number>;
  lungeFramesByAnimation: Map<string, LungeFrames>;
  atlasWidth: number;
  atlasHeight: number;
  footOffsetY: number;
  headOffsetY: number;
  shadowRadius: number;
  attackHeads: SpriteOffsets["attackHeads"];
  /** The species' sprite shown for a Mega nobody has drawn yet: outlined by the Mega aura. */
  isStandIn: boolean;
}

/** Pre-resolved sprite data from the in-memory bundle (plan 135) — no per-sprite fetch. */
export interface ResolvedAtlas {
  /** Object URL minted from the `.bin` slice (PNG). Shared per Pokemon id by the bundle. */
  atlasBlobUrl: string;
  atlasJson: AtlasJson;
  /** PMD grounding offsets (foot/head in px, raw shadow size index). */
  offsets: SpriteOffsets;
  isStandIn: boolean;
}

export interface DirectionalBillboardOptions {
  scene: Scene;
  /** The real sprite, resolved from the sprite bundle. */
  atlas: ResolvedAtlas;
  /**
   * Clonage (substitute) doll atlas — bound the first time the overlay shows.
   * Optional: the placement-preview billboard never holds a substitute.
   */
  substituteAtlas?: ResolvedAtlas;
  /** Start behind the Clonage doll (a board built from a mid-battle state). */
  startsSubstituted?: boolean;
  animation: string;
  worldFacing: number;
  frameDurationMs?: number;
  /**
   * The sprite is sized so each source pixel maps to 1/N world units — its
   * on-screen pixels match terrain textures drawn at the same density. Larger
   * PMD frames (Onix, Gyarados) then render proportionally bigger.
   */
  pixelsPerWorldUnit: number;
  /** Team colour (hex 0xRRGGBB) for the X-ray silhouette shown when occluded. Default white. */
  teamColor?: number;
}

/**
 * How much nearer (window-space depth) the ground gets per world unit a sprite draws below its
 * foot. The ray through a point `d` under the ground plane crosses that plane `d / sin(elevation)`
 * closer to the camera, while the point itself sits `d * sin(elevation)` deeper than the foot.
 * Orthographic camera: the depth row of `viewProjection` is the view direction × depth per unit.
 */
function groundDepthSlopeBelowFoot(viewProjection: Matrix): number {
  const matrix = viewProjection.m;
  const depthPerUnit = 0.5 * Math.hypot(matrix[2] ?? 0, matrix[6] ?? 0, matrix[10] ?? 0);
  const sinElevation = (0.5 * Math.abs(matrix[6] ?? 0)) / depthPerUnit;
  return depthPerUnit * (1 / sinElevation - sinElevation);
}

/**
 * A flat plane that always faces the camera on Y, displaying one frame of a
 * PMDCollab directional atlas. The animation state machine, frame indexing and all
 * timer phase math live in the engine-agnostic `PmdAnimationController`
 * (presentation, plan 126); this class is the Babylon shell that owns the meshes,
 * the X-ray silhouette + foot-depth plugin (Babylon-only) and writes the
 * controller's per-tick outputs (frame UV, plane scale, emissive tint, wobble roll)
 * onto them.
 *
 * Gotcha applied (spike 063):
 * - UV computed in the flipped (`invertY`) space: `vOffset = 1 - (y + h) / atlasH`.
 * - `transparencyMode = ALPHATEST` + `alphaCutOff = 0.5` so the sprite still
 *   writes to the depth buffer (occlusion) while keeping crisp pixel edges.
 */
export class DirectionalBillboard {
  readonly root: TransformNode;
  readonly worldFacing: { value: number };

  private readonly controller: PmdAnimationController;
  private readonly spritePivot: TransformNode;
  private readonly plane: Mesh;
  private readonly material: StandardMaterial;
  private baseAtlas: AtlasBundle | null = null;
  private substituteAtlas: AtlasBundle | null = null;
  private substituteActive = false;
  /**
   * The initial `load()`. Every later atlas swap waits for it: a swap that resolved first would be
   * overwritten when the base atlas finally lands (a Métamorph back in its own shape, plan 241).
   */
  private initialLoad: Promise<void> = Promise.resolve();
  private activeTexture!: Texture;
  private activeAttackHeads: SpriteOffsets["attackHeads"];
  /** World direction (unit) of the melee lunge in progress, scaled by the controller's fraction. */
  private readonly lungeDirection = new Vector3();
  /** A rush leaves after-images (plan 234): spawned on the combat clock while this is on. */
  private trailing = false;
  private afterImageCountdownMs = 0;
  private readonly afterImages: {
    mesh: Mesh;
    material: StandardMaterial;
    texture: Texture;
    /** The atlas texture the copy was made from (a substitute doll swaps it). */
    source: Texture;
    remainingMs: number;
  }[] = [];
  private isStandIn = false;
  /** The Mega aura, made the first time it shows: few Pokémon ever need it. */
  private aura: {
    mesh: Mesh;
    material: StandardMaterial;
    depthPlugin: SpriteDepthPlugin;
    outlinePlugin: SpriteOutlinePlugin;
  } | null = null;
  private auraElapsedMs = 0;
  /** How much of the Mega Evolution's light covers the sprite (1 = solid white), and its change. */
  private lightLevel = 0;
  private lightRamp: {
    from: number;
    to: number;
    elapsedMs: number;
    durationMs: number;
    finish: () => void;
  } | null = null;
  private readonly shadow: Mesh;
  /** By day, the sprite turned to the sun: only the shadow map draws it. */
  private sunCaster: Mesh | null = null;
  private readonly shadowMaterial: StandardMaterial;
  /** Flattens the sprite's depth to its foot point (native occlusion without self-clip). */
  private readonly depthPlugin: SpriteDepthPlugin;
  private readonly flashPlugin: SpriteFlashPlugin;
  /** Team-coloured X-ray plane drawn only where the sprite is occluded by terrain. */
  private readonly silhouettePlane: Mesh;
  private readonly silhouetteMaterial: StandardMaterial;
  private readonly silhouetteDepthPlugin: SpriteDepthPlugin;
  /** Procedural waterline foam band (plan 166), shown only while submerged in a liquid. */
  private readonly waterFoam: Mesh;
  private readonly foamMaterial: WaterFoamMaterial;
  private foamTimeSeconds = 0;
  private submerged = false;
  /** True for the duration of an attack lunge — biases foot depth nearer (Babylon depth only). */
  private attacking = false;
  /** Reused emissive colour, mutated each tick from the controller tint (no per-tick alloc). */
  private readonly emissiveScratch = new Color3(1, 1, 1);

  get direction(): PmdDirection {
    return this.controller.direction;
  }

  /** The animation currently playing (e2e flying-anim assertions). */
  get currentAnimation(): string {
    return this.controller.currentAnimation;
  }

  /** The looping animation reverted to after a one-shot (e2e resting-pose assertions). */
  get currentRestingAnimation(): string {
    return this.controller.currentRestingAnimation;
  }

  constructor(private readonly options: DirectionalBillboardOptions) {
    this.controller = new PmdAnimationController(
      {
        frameDurationMs: options.frameDurationMs ?? BABYLON_DEFAULT_FRAME_DURATION_MS,
        tickDurationMs: BABYLON_PMD_TICK_DURATION_MS,
        defaultFrameTicks: BABYLON_PMD_DEFAULT_FRAME_TICKS,
        pulsePeriodMs: BABYLON_PULSE_PERIOD_MS,
        pulseMinScale: PULSE_MIN_SCALE,
        pulseMaxScale: PULSE_MAX_SCALE,
        flashDurationMs: DAMAGE_FLASH_DURATION_MS,
        flashRepeat: DAMAGE_FLASH_REPEAT,
        damageFlashDimLevel: BABYLON_DAMAGE_FLASH_DIM_EMISSIVE,
        previewFlashPeriodMs: BABYLON_PREVIEW_FLASH_PERIOD_MS,
        previewFlashDimLevel: BABYLON_PREVIEW_FLASH_DIM_EMISSIVE,
        confusionWobblePeriodMs: BABYLON_CONFUSION_WOBBLE_PERIOD_MS,
        confusionWobbleAngle: BABYLON_CONFUSION_WOBBLE_ANGLE,
        semiInvulnerableLift: BABYLON_SEMI_INVULNERABLE_LIFT,
        spriteGroundOffsetPx: BABYLON_SPRITE_GROUND_OFFSET_PX,
        hudAnchorMarginPx: BABYLON_HUD_ANCHOR_MARGIN_PX,
        koTintColor: KO_TINT_COLOR,
      },
      {
        animation: options.animation,
        worldFacing: options.worldFacing,
        pixelsPerWorldUnit: options.pixelsPerWorldUnit,
        restingRhythm: restingRhythmFor(billboardCount++),
      },
    );
    this.worldFacing = this.controller.worldFacing;

    this.root = new TransformNode("pokemon_root", options.scene);

    this.material = new StandardMaterial("pokemon_mat", options.scene);
    this.material.emissiveColor = new Color3(1, 1, 1);
    this.material.disableLighting = true;
    this.material.useAlphaFromDiffuseTexture = true;
    this.material.backFaceCulling = false;
    this.material.transparencyMode = Material.MATERIAL_ALPHATEST; // keeps depth write
    this.material.alphaCutOff = 0.5;

    // Billboard pivot carries the camera-facing (BILLBOARDMODE_Y); the plane is a
    // plain child so its own rotation.z (confusion wobble) survives the billboard.
    this.spritePivot = new TransformNode("pokemon_sprite_pivot", options.scene);
    this.spritePivot.billboardMode = Mesh.BILLBOARDMODE_Y;
    this.spritePivot.parent = this.root;

    // Unit plane; final size set per-frame from pixelsPerWorldUnit + frame size.
    this.plane = MeshBuilder.CreatePlane("pokemon_plane", { width: 1, height: 1 }, options.scene);
    this.plane.material = this.material;
    this.plane.parent = this.spritePivot;
    // Hidden until the atlas is bound — otherwise the bare plane flashes its blank white
    // material before the texture loads (FOUC on each newly-placed sprite).
    this.plane.isVisible = false;
    // Native occlusion against the terrain depth (group 2). `SpriteDepthPlugin`
    // flattens the whole sprite to its foot-point depth, so taller terrain in front
    // occludes it while its own tile, shadow and equal-height neighbours never clip it.
    this.plane.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
    this.depthPlugin = new SpriteDepthPlugin(this.material);
    this.flashPlugin = new SpriteFlashPlugin(this.material);

    // Flat ground shadow disc under the sprite. Sits just above the tile top.
    this.shadowMaterial = new StandardMaterial("pokemon_shadow_mat", options.scene);
    this.shadowMaterial.diffuseColor = new Color3(0, 0, 0);
    this.shadowMaterial.emissiveColor = new Color3(0, 0, 0);
    this.shadowMaterial.disableLighting = true;
    this.shadowMaterial.alpha = BABYLON_SHADOW_ALPHA;
    this.shadow = MeshBuilder.CreateDisc("pokemon_shadow", { radius: 1 }, options.scene);
    this.shadow.material = this.shadowMaterial;
    this.shadow.rotation.x = Math.PI / 2;
    this.shadow.position.y = BABYLON_SHADOW_GROUND_OFFSET;
    this.shadow.isPickable = false;
    this.shadow.parent = this.root;
    this.shadow.scaling.set(BABYLON_SHADOW_RADIUS_DEFAULT, BABYLON_SHADOW_RADIUS_DEFAULT, 1);
    // Draw the shadow before tall-grass (transparent sort) so same-tile grass covers
    // it. The shadow keeps its geometry depth (NOT flattened to the sprite foot depth).
    this.shadow.alphaIndex = BABYLON_SHADOW_ALPHA_INDEX;

    // Procedural waterline foam band (plan 166): a thin camera-facing quad at the water
    // surface across the sprite, hidden until submerged. Sprite group + alpha index above
    // the liquid surface so it draws over the water; depth-write off (test on) so terrain
    // still occludes it. Billboarded on Y like the sprite so the crest always faces the camera.
    this.foamMaterial = createWaterFoamMaterial(options.scene, "pokemon_water_foam");
    this.waterFoam = MeshBuilder.CreatePlane(
      "pokemon_water_foam",
      { width: 1, height: 1 },
      options.scene,
    );
    this.waterFoam.material = this.foamMaterial.material;
    this.waterFoam.billboardMode = Mesh.BILLBOARDMODE_Y;
    this.waterFoam.isPickable = false;
    this.waterFoam.parent = this.root;
    this.waterFoam.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
    this.waterFoam.alphaIndex = BABYLON_WATER_FOAM_ALPHA_INDEX;
    this.waterFoam.setEnabled(false);

    // X-ray silhouette: a twin plane sharing the atlas texture, painted flat in the
    // team colour. `depthFunction = GREATER` + no depth write draws it ONLY where the
    // sprite sits behind terrain, so units stay readable behind cliffs/walls.
    const team = options.teamColor ?? 0xffffff;
    this.silhouetteMaterial = new StandardMaterial("pokemon_silhouette_mat", options.scene);
    this.silhouetteMaterial.diffuseColor = new Color3(0, 0, 0);
    this.silhouetteMaterial.emissiveColor = Color3.FromInts(
      (team >> 16) & 0xff,
      (team >> 8) & 0xff,
      team & 0xff,
    );
    this.silhouetteMaterial.disableLighting = true;
    this.silhouetteMaterial.backFaceCulling = false;
    this.silhouetteMaterial.transparencyMode = Material.MATERIAL_ALPHATEST;
    this.silhouetteMaterial.alphaCutOff = 0.5;
    this.silhouetteMaterial.alpha = BABYLON_SILHOUETTE_ALPHA;
    this.silhouetteMaterial.depthFunction = Constants.GREATER;
    this.silhouetteMaterial.disableDepthWrite = true;
    this.silhouetteDepthPlugin = new SpriteDepthPlugin(this.silhouetteMaterial);

    this.silhouettePlane = MeshBuilder.CreatePlane(
      "pokemon_silhouette",
      { width: 1, height: 1 },
      options.scene,
    );
    this.silhouettePlane.material = this.silhouetteMaterial;
    this.silhouettePlane.billboardMode = Mesh.BILLBOARDMODE_Y;
    this.silhouettePlane.parent = this.root;
    this.silhouettePlane.renderingGroupId = BABYLON_SILHOUETTE_RENDERING_GROUP;
    this.silhouettePlane.isPickable = false;
    this.silhouettePlane.isVisible = false;
  }

  load(): Promise<void> {
    this.initialLoad = this.loadInitialAtlases();
    return this.initialLoad;
  }

  private async loadInitialAtlases(): Promise<void> {
    const { atlas, substituteAtlas, startsSubstituted } = this.options;
    const [baseAtlas, dollAtlas] = await Promise.all([
      this.loadAtlas(atlas),
      startsSubstituted && substituteAtlas ? this.loadAtlas(substituteAtlas) : null,
    ]);
    this.baseAtlas = baseAtlas;
    this.substituteAtlas = dollAtlas;
    this.substituteActive = dollAtlas !== null;
    this.bindActiveAtlas(dollAtlas ?? baseAtlas);
    this.controller.resolveRestingFallback();
    this.applyFrame();
    this.plane.isVisible = true;
    this.silhouettePlane.isVisible = true;
  }

  /**
   * Builds one PMD atlas bundle (texture + indexed frames + offsets) from pre-resolved
   * bundle data — the image is a WebP object URL sliced from its in-memory sprite file, the
   * frames + offsets come inline (no per-sprite fetch, plans 135, 267). The blob URL carries no
   * file extension, so `forcedExtension: ".webp"` keeps Babylon on the browser's image decoder.
   * Used for both the real sprite (on `load`) and the Clonage doll (swapped on demand).
   */
  private async loadAtlas(atlas: ResolvedAtlas): Promise<AtlasBundle> {
    const texture = new Texture(atlas.atlasBlobUrl, this.options.scene, {
      noMipmap: true,
      invertY: true,
      samplingMode: Texture.NEAREST_SAMPLINGMODE,
      forcedExtension: ".webp",
    });
    texture.hasAlpha = true;
    texture.wrapU = Texture.CLAMP_ADDRESSMODE;
    texture.wrapV = Texture.CLAMP_ADDRESSMODE;
    await new Promise<void>((resolve) => {
      texture.onLoadObservable.addOnce(() => resolve());
    });
    const size = texture.getSize();
    const framesByKey = indexFramesByDirection(atlas.atlasJson);
    synthesizeFlyingIdle(framesByKey);
    return {
      texture,
      framesByKey,
      durationsByAnimation: indexAtlasDurations(atlas.atlasJson.meta.animations),
      hitFrameByAnimation: indexAtlasHitFrames(atlas.atlasJson.meta.animations),
      lungeFramesByAnimation: indexAtlasLungeFrames(atlas.atlasJson.meta.animations),
      atlasWidth: size.width,
      atlasHeight: size.height,
      footOffsetY: atlas.offsets.footOffsetY,
      headOffsetY: atlas.offsets.headOffsetY,
      attackHeads: atlas.offsets.attackHeads,
      isStandIn: atlas.isStandIn,
      shadowRadius:
        BABYLON_SHADOW_RADIUS_BY_SIZE[atlas.offsets.shadowSize] ?? BABYLON_SHADOW_RADIUS_DEFAULT,
    };
  }

  /** Point the displayed texture + controller atlas index + silhouette + shadow at `bundle`. */
  private bindActiveAtlas(bundle: AtlasBundle): void {
    this.activeTexture = bundle.texture;
    this.activeAttackHeads = bundle.attackHeads;
    this.isStandIn = bundle.isStandIn;
    if (this.aura) {
      this.aura.material.opacityTexture = bundle.texture;
    }
    this.material.diffuseTexture = bundle.texture;
    this.silhouetteMaterial.opacityTexture = bundle.texture;
    this.shadow.scaling.set(bundle.shadowRadius, bundle.shadowRadius, 1);
    // Foam band as wide as the mon's footprint (shadow diameter) — narrower than the tile.
    const foamWidth = bundle.shadowRadius * 2 * WATER_FOAM_WIDTH_FACTOR;
    this.waterFoam.scaling.set(foamWidth, WATER_FOAM_HEIGHT, 1);
    // Match the game pixel scale: one foam cell per game pixel of the quad's world size, so the
    // splash pixels are the same size as the Pokémon/water pixels and never stretch when resized.
    const ppu = this.options.pixelsPerWorldUnit;
    this.foamMaterial.setPixelGrid(
      Math.round(foamWidth * ppu),
      Math.round(WATER_FOAM_HEIGHT * ppu),
    );
    this.controller.bindAtlas({
      framesByKey: bundle.framesByKey,
      durationsByAnimation: bundle.durationsByAnimation,
      hitFrameByAnimation: bundle.hitFrameByAnimation,
      lungeFramesByAnimation: bundle.lungeFramesByAnimation,
      atlasWidth: bundle.atlasWidth,
      atlasHeight: bundle.atlasHeight,
      footOffsetY: bundle.footOffsetY,
      headOffsetY: bundle.headOffsetY,
    });
  }

  hasAnimation(animation: string): boolean {
    return this.controller.hasAnimation(animation);
  }

  animationDurationMs(animation: string): number {
    return this.controller.animationDurationMs(animation);
  }

  /**
   * Clonage (substitute): swap the displayed sprite to the shared `dummy` doll while
   * the volatile is up, and back to the real sprite when it breaks. The doll atlas is
   * loaded once on first use.
   */
  async setSubstitute(active: boolean): Promise<void> {
    await this.initialLoad;
    if (this.substituteActive === active) {
      return;
    }
    this.substituteActive = active;
    if (active && !this.substituteAtlas) {
      if (!this.options.substituteAtlas) {
        return;
      }
      this.substituteAtlas = await this.loadAtlas(this.options.substituteAtlas);
    }
    const target = this.substituteActive ? this.substituteAtlas : this.baseAtlas;
    if (!target) {
      return;
    }
    this.bindActiveAtlas(target);
    this.controller.resolveRestingFallback();
    this.applyFrame();
  }

  /**
   * Morphing / Imposteur (plan 157): swap the displayed sprite to another species. The new atlas
   * becomes the `baseAtlas`, so a Substitute that later breaks restores the MORPHED sprite (not the
   * original species). If a Substitute doll is currently up we only swap the base underneath it; the
   * doll stays visible until it breaks. The previous base texture is disposed to avoid a leak.
   */
  async setSpecies(atlas: ResolvedAtlas): Promise<void> {
    await this.initialLoad;
    const previousBase = this.baseAtlas;
    const loaded = await this.loadAtlas(atlas);
    this.baseAtlas = loaded;
    if (!this.substituteActive) {
      this.bindActiveAtlas(loaded);
      this.controller.resolveRestingFallback();
      this.applyFrame();
    }
    if (previousBase && previousBase !== loaded) {
      previousBase.texture.dispose();
    }
  }

  setAnimation(animation: string): void {
    if (this.controller.setAnimation(animation)) {
      this.applyFrame();
    }
  }

  setRestingAnimation(animation: string): void {
    this.controller.setRestingAnimation(animation);
  }

  playOnce(
    animation: string,
    options: {
      freeze?: boolean;
      onComplete?: () => void;
      onHit?: () => void;
      /** World direction to lunge towards (a melee blow, plan 234). */
      lungeTowards?: Vector3;
    } = {},
  ): void {
    const { lungeTowards, ...playback } = options;
    if (lungeTowards) {
      this.lungeDirection.copyFrom(lungeTowards).normalize();
    }
    this.controller.playOnce(animation, { ...playback, lunge: lungeTowards !== undefined });
    this.applyFrame();
  }

  /** Trail after-images while rushing (plan 234, PMD Origins' AfterImageEmitter), or stop. */
  setAfterImages(active: boolean): void {
    this.trailing = active;
    this.afterImageCountdownMs = 0;
  }

  /** Leave a fading copy of the frame now shown where the sprite stands. */
  private spawnAfterImage(): void {
    let ghost = this.afterImages.find((candidate) => candidate.remainingMs <= 0);
    if (!ghost) {
      const mesh = MeshBuilder.CreatePlane(
        "pokemon_afterimage",
        { width: 1, height: 1 },
        this.options.scene,
      );
      const material = new StandardMaterial("pokemon_afterimage_mat", this.options.scene);
      material.emissiveColor = new Color3(1, 1, 1);
      material.disableLighting = true;
      material.useAlphaFromDiffuseTexture = true;
      material.backFaceCulling = false;
      material.transparencyMode = Material.MATERIAL_ALPHABLEND;
      material.alpha = BABYLON_AFTERIMAGE_ALPHA;
      material.disableDepthWrite = true;
      const texture = this.activeTexture.clone();
      material.diffuseTexture = texture;
      mesh.material = material;
      mesh.billboardMode = Mesh.BILLBOARDMODE_Y;
      mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
      mesh.isPickable = false;
      ghost = { mesh, material, texture, source: this.activeTexture, remainingMs: 0 };
      this.afterImages.push(ghost);
    }
    if (ghost.source !== this.activeTexture) {
      // The atlas changed since this copy was made (a substitute doll): copy the new one.
      ghost.texture.dispose();
      ghost.texture = this.activeTexture.clone();
      ghost.source = this.activeTexture;
      ghost.material.diffuseTexture = ghost.texture;
    }
    ghost.texture.uOffset = this.activeTexture.uOffset;
    ghost.texture.vOffset = this.activeTexture.vOffset;
    ghost.texture.uScale = this.activeTexture.uScale;
    ghost.texture.vScale = this.activeTexture.vScale;
    ghost.mesh.position.copyFrom(this.plane.getAbsolutePosition());
    ghost.mesh.scaling.copyFrom(this.plane.scaling);
    ghost.mesh.setEnabled(true);
    ghost.remainingMs = BABYLON_AFTERIMAGE_LIFE_MS;
  }

  private updateAfterImages(combatDeltaMs: number): void {
    for (const ghost of this.afterImages) {
      if (ghost.remainingMs > 0) {
        ghost.remainingMs -= combatDeltaMs;
        ghost.mesh.setEnabled(ghost.remainingMs > 0);
      }
    }
    if (!this.trailing) {
      return;
    }
    this.afterImageCountdownMs -= combatDeltaMs;
    if (this.afterImageCountdownMs <= 0) {
      this.afterImageCountdownMs = BABYLON_AFTERIMAGE_EVERY_MS;
      this.spawnAfterImage();
    }
  }

  playFirstAvailable(candidates: readonly string[], fallback: string): string {
    const chosen = this.controller.playFirstAvailable(candidates, fallback);
    this.applyFrame();
    return chosen;
  }

  setWorldFacing(angleRadians: number): void {
    this.controller.setWorldFacing(angleRadians);
  }

  setPixelsPerWorldUnit(value: number): void {
    this.controller.setPixelsPerWorldUnit(value);
    this.applyFrame();
  }

  setActive(active: boolean): void {
    this.controller.setActive(active);
    this.applyTransform();
  }

  flashDamage(): void {
    if (this.controller.flashDamage()) {
      this.applyFrame();
    }
  }

  /** Mega Evolution: cover the sprite with light, or let it out, over `durationMs` of combat time. */
  rampLight(to: number, durationMs: number): Promise<void> {
    this.lightRamp?.finish();
    return new Promise((resolve) => {
      this.lightRamp = { from: this.lightLevel, to, elapsedMs: 0, durationMs, finish: resolve };
    });
  }

  /** Shut in the shell of its Mega Evolution, nothing of the sprite sticks out; its shadow stays. */
  setEnclosed(enclosed: boolean): void {
    this.plane.isVisible = !enclosed;
    this.silhouettePlane.isVisible = !enclosed;
  }

  private updateLight(combatDeltaMs: number): void {
    const ramp = this.lightRamp;
    if (!ramp) {
      return;
    }
    ramp.elapsedMs += combatDeltaMs;
    const progress = Math.min(1, ramp.elapsedMs / ramp.durationMs);
    this.lightLevel = ramp.from + (ramp.to - ramp.from) * progress;
    if (progress >= 1) {
      this.lightRamp = null;
      ramp.finish();
    }
  }

  /** The aura breathes around a stand-in Mega, and swells with the light of any Mega Evolution. */
  private updateAura(deltaMs: number): void {
    const isShown =
      (this.isStandIn || this.lightLevel > 0) && this.plane.isVisible && this.plane.isEnabled();
    if (!isShown) {
      this.aura?.mesh.setEnabled(false);
      return;
    }
    this.aura ??= this.createAura();
    const { mesh, material, outlinePlugin } = this.aura;
    const { minAlpha, maxAlpha, pulsePeriodMs } = BABYLON_MEGA_AURA;
    this.auraElapsedMs = (this.auraElapsedMs + deltaMs) % pulsePeriodMs;
    const wave = 0.5 + 0.5 * Math.sin((2 * Math.PI * this.auraElapsedMs) / pulsePeriodMs);
    const resting = this.isStandIn ? minAlpha + (maxAlpha - minAlpha) * wave : 0;
    material.alpha = Math.max(resting, this.lightLevel);
    mesh.setEnabled(true);
    mesh.position.copyFrom(this.plane.position);
    mesh.rotation.z = this.plane.rotation.z;
    const { uOffset, vOffset, uScale, vScale } = this.activeTexture;
    const { width, height } = this.activeTexture.getSize();
    const texel = { texelU: 1 / width, texelV: 1 / height };
    outlinePlugin.frame = { uOffset, vOffset, uScale, vScale, ...texel };
    const margin = outlinePlugin.planeScale();
    mesh.scaling.set(this.plane.scaling.x * margin.x, this.plane.scaling.y * margin.y, 1);
  }

  /** The sprite's own outline in a flat colour, like the X-ray silhouette, drawn just behind it. */
  private createAura(): NonNullable<typeof this.aura> {
    const material = new StandardMaterial("pokemon_mega_aura_mat", this.options.scene);
    material.diffuseColor = new Color3(0, 0, 0);
    material.emissiveColor = hexToColor3(MEGA_LIGHT_COLOR);
    material.disableLighting = true;
    material.backFaceCulling = false;
    material.transparencyMode = Material.MATERIAL_ALPHABLEND;
    material.disableDepthWrite = true;
    material.opacityTexture = this.activeTexture;
    const mesh = MeshBuilder.CreatePlane(
      "pokemon_mega_aura",
      { width: 1, height: 1 },
      this.options.scene,
    );
    mesh.material = material;
    mesh.parent = this.spritePivot;
    mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
    mesh.isPickable = false;
    return {
      mesh,
      material,
      depthPlugin: new SpriteDepthPlugin(material),
      outlinePlugin: new SpriteOutlinePlugin(material),
    };
  }

  /** Back to the resting pose with no transient effect (move workshop replays). */
  resetPresentation(): void {
    this.controller.resetTransientEffects();
    this.lightRamp?.finish();
    this.lightRamp = null;
    this.lightLevel = 0;
    this.setEnclosed(false);
    this.attacking = false;
    this.applyFrame();
    this.applyTint();
  }

  /** Hit-stop: hold the current frame for `durationMs` of combat time. */
  holdFrame(durationMs: number): void {
    this.controller.holdFrame(durationMs);
  }

  /** Impact white flash for `durationMs` of combat time. */
  flashWhite(durationMs: number): void {
    this.controller.flashWhite(durationMs);
    this.applyTint();
  }

  setPreviewFlash(active: boolean): void {
    this.controller.setPreviewFlash(active);
    if (!active) {
      this.applyTint();
    }
  }

  setConfusionWobble(active: boolean): void {
    this.controller.setConfusionWobble(active);
    if (!active) {
      this.plane.rotation.z = 0;
    }
  }

  setKnockedOut(knockedOut: boolean): void {
    const playFaint = this.controller.setKnockedOut(knockedOut);
    this.applyTint();
    // Hide the ground shadow on KO: a fainted Pokémon no longer casts one.
    this.shadow.setEnabled(!knockedOut);
    if (playFaint) {
      this.applyFrame();
    }
  }

  /** Capturé (plan 255) : tout le Pokémon quitte la scène, sprite, silhouette et ombre. */
  setRemoved(removed: boolean): void {
    this.root.setEnabled(!removed);
  }

  /** By day (`sun`, seen from the map), the sprite throws its silhouette on the ground; null for none. */
  setSun(sun: readonly [number, number, number] | null): void {
    this.sunCaster?.dispose();
    this.sunCaster = null;
    if (sun === null) {
      return;
    }
    const caster = MeshBuilder.CreatePlane(
      "pokemon_sun_caster",
      { width: 1, height: 1 },
      this.options.scene,
    );
    caster.material = this.material;
    caster.parent = this.root;
    caster.rotation.y = Math.atan2(-sun[0], -sun[2]);
    caster.layerMask = SHADOW_ONLY_LAYER;
    caster.isPickable = false;
    caster.isVisible = false;
    this.sunCaster = caster;
  }

  private updateSunCaster(): void {
    if (this.sunCaster === null) {
      return;
    }
    this.sunCaster.isVisible =
      this.plane.isVisible && this.plane.isEnabled() && this.shadow.isEnabled();
    this.sunCaster.scaling.copyFrom(this.plane.scaling);
    this.sunCaster.position.copyFrom(this.spritePivot.position);
    this.sunCaster.position.y += this.plane.position.y;
  }

  setSemiInvulnerable(state: SemiInvulnerableDisplay): void {
    const { hidden } = this.controller.setSemiInvulnerable(state);
    this.plane.setEnabled(!hidden);
    this.silhouettePlane.setEnabled(!hidden);
    this.applyFrame();
  }

  /**
   * Show/hide the waterline foam band (plan 166) for a sprite standing in a liquid.
   * `waterlineLocalY` is the local-Y of the water surface above the (submerged) root;
   * `color` tints the foam to the liquid. Animated each frame in `update`.
   */
  setSubmerged(submerged: boolean, waterlineLocalY: number, color: Color3 | null): void {
    this.submerged = submerged;
    this.waterFoam.setEnabled(submerged);
    if (submerged) {
      this.waterFoam.position.y =
        waterlineLocalY - WATER_FOAM_DROP_PX / this.options.pixelsPerWorldUnit;
      if (color) {
        this.foamMaterial.setColor(color);
      }
    }
  }

  /**
   * Mark an attack lunge: biases the foot depth nearer (see updateFootDepth) so a
   * coplanar front tile no longer clips the enlarged frame.
   */
  setAttacking(active: boolean): void {
    this.attacking = active;
  }

  update(deltaMs: number, cameraAzimuth: number, viewProjection: Matrix): void {
    // The resting loop keeps real time — frozen too while the combat clock is paused (scrubbing).
    const { frameChanged } = this.controller.tick(
      combatClock.isPaused ? 0 : deltaMs,
      cameraAzimuth,
      combatClock.deltaMs,
    );
    if (frameChanged) {
      this.applyFrame();
    }
    this.updateLight(combatClock.deltaMs);
    this.applyTransform();
    this.applyTint();
    this.plane.rotation.z = this.controller.wobbleRoll();
    this.updateSunCaster();
    this.updateAura(deltaMs);
    this.updateAfterImages(combatClock.deltaMs);
    this.updateFootDepth(viewProjection);
    if (this.submerged) {
      this.foamTimeSeconds += deltaMs / 1000;
      this.foamMaterial.setTime(this.foamTimeSeconds);
    }
  }

  /** Re-applies plane + silhouette scale (frame size × active pulse) and Y (foot lift + flying lift). */
  private applyTransform(): void {
    const scale = this.controller.pulseScale();
    const width = this.controller.frameWorldWidth * scale;
    const height = this.controller.frameWorldHeight * scale;
    this.plane.scaling.set(width, height, 1);
    this.silhouettePlane.scaling.set(width, height, 1);
    const baseY = this.controller.footLiftY();
    this.plane.position.y = baseY;
    this.silhouettePlane.position.y = baseY;
    // The melee lunge carries the whole sprite towards its target (the shadow stays on the tile).
    this.spritePivot.position
      .copyFrom(this.lungeDirection)
      .scaleInPlace(this.controller.lungeFraction() * BABYLON_ATTACK_LUNGE_DISTANCE);
    const trembleX = this.controller.hurtTrembleOffsetPx() / this.options.pixelsPerWorldUnit;
    this.plane.position.x = trembleX;
    this.silhouettePlane.position.x = trembleX;
  }

  /** Write the controller's current tint multiplier onto the unlit emissive colour. */
  private applyTint(): void {
    const tint = this.controller.tint();
    this.emissiveScratch.set(tint.r, tint.g, tint.b);
    this.material.emissiveColor = this.emissiveScratch;
    this.flashPlugin.whiteLevel = Math.max(this.controller.whiteFlashLevel(), this.lightLevel);
  }

  /** Point the texture at the current frame sub-rect (V flipped) and refresh the size. */
  private applyFrame(): void {
    const uv = this.controller.frameUv();
    if (!uv) {
      return;
    }
    this.activeTexture.uOffset = uv.uOffset;
    this.activeTexture.vOffset = uv.vOffset;
    this.activeTexture.uScale = uv.uScale;
    this.activeTexture.vScale = uv.vScale;
    this.controller.refreshFrameMetrics();
    this.applyTransform();
  }

  /**
   * Projects the sprite's foot (its root = tile-top centre) to window-space depth
   * and feeds it to both depth plugins, so the whole billboard depth-sorts as a flat
   * token standing on its tile; what hangs below the foot follows the ground plane
   * (`SpriteDepthPlugin`). An attack lunge biases it nearer (not past one height
   * step, so taller tiles still occlude).
   */
  private updateFootDepth(viewProjection: Matrix): void {
    const ndc = Vector3.TransformCoordinates(this.root.position, viewProjection);
    const bias = BABYLON_SPRITE_DEPTH_BIAS + (this.attacking ? BABYLON_ATTACK_DEPTH_BIAS : 0);
    const footDepth = Math.min(1, Math.max(0, 0.5 * ndc.z + 0.5 - bias));
    const groundDepthSlope = groundDepthSlopeBelowFoot(viewProjection);
    for (const plugin of [this.depthPlugin, this.silhouetteDepthPlugin]) {
      plugin.footDepth = footDepth;
      plugin.footWorldY = this.root.position.y;
      plugin.groundDepthSlope = groundDepthSlope;
    }
    if (this.aura) {
      const { depthPlugin } = this.aura;
      depthPlugin.footDepth = Math.min(1, footDepth + BABYLON_MEGA_AURA.depthPush);
      depthPlugin.footWorldY = this.root.position.y;
      depthPlugin.groundDepthSlope = groundDepthSlope;
    }
    // Foam stamps the same foot depth (minus a hair, in-shader) so it sorts just in front of
    // the submerged sprite while a real block in front still occludes it.
    this.foamMaterial.setFootDepth(footDepth);
  }

  /**
   * World position of the head on the attack frame now shown (plan 234): where a breath or a shot
   * leaves from. Null when the sprite carries no head mark for this animation and facing.
   */
  attackHeadWorldPosition(): Vector3 | null {
    const head =
      this.activeAttackHeads?.[this.controller.currentAnimation]?.[this.controller.direction];
    const frame = this.controller.currentFrame();
    if (!head || !frame) {
      return null;
    }
    const { w: frameWidth, h: frameHeight } = frame.frame;
    // The unit plane spans -0.5..0.5 on both axes; pixel centres, Y down in the frame.
    const local = new Vector3(
      (head[0] + 0.5) / frameWidth - 0.5,
      0.5 - (head[1] + 0.5) / frameHeight,
      0,
    );
    return Vector3.TransformCoordinates(local, this.plane.computeWorldMatrix(true));
  }

  /** Y offset (world units) from the root to the top of the current sprite frame, for HUD anchoring. */
  get spriteTopOffsetY(): number {
    return this.controller.spriteTopOffsetY;
  }

  dispose(): void {
    this.lightRamp?.finish();
    this.aura?.material.dispose();
    this.aura?.mesh.dispose();
    for (const ghost of this.afterImages) {
      ghost.material.dispose();
      ghost.texture.dispose();
      ghost.mesh.dispose();
    }
    this.material.dispose();
    this.baseAtlas?.texture.dispose();
    this.substituteAtlas?.texture.dispose();
    this.plane.dispose();
    this.spritePivot.dispose();
    this.silhouetteMaterial.dispose();
    this.silhouettePlane.dispose();
    this.shadowMaterial.dispose();
    this.shadow.dispose();
    this.sunCaster?.dispose();
    this.foamMaterial.dispose();
    this.waterFoam.dispose();
    this.root.dispose();
  }
}
