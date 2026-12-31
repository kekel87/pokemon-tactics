import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { DaylightLook } from "@pokemon-tactic/render-ports";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "../babylon-constants.js";
import { type BoardGround, HAZE_FUNCTION, hazeOf } from "./haze.js";

const SAMPLES = 12;

/** Of the map and its scenery, drawn once; of the Pokémon and the trainers, drawn on every frame. */
export interface DaylightShadows {
  readonly still: ShadowGenerator;
  readonly moving: ShadowGenerator;
}

export interface Daylight {
  readonly look: DaylightLook;
  readonly towardsSun: Vector3;
  readonly shadows: DaylightShadows | null;
  readonly board: BoardGround;
}

/** Under clouds, how far the sun and the shade draw together. */
const CLOUDED = 0.75;

/**
 * `sprite`: lit as a whole from the tile it stands on, having no faces. `crowd`: many sprites in one mesh, each
 * lit where it sits. `glowing`: the lava, its own light.
 */
export type LitKind = "faces" | "sprite" | "crowd" | "glowing";

/** The sun of one board, shared by every material it falls on; null at any other time. */
export class DaylightSource {
  private current: Daylight | null = null;
  /** 0 under a clear sky, 1 under clouds. */
  clouds = 0;
  private readonly plugins = new Set<DaylightPlugin>();

  get daylight(): Daylight | null {
    return this.current;
  }

  receive(material: Material, kind: LitKind): void {
    const plugin = new DaylightPlugin(material, this, kind);
    this.plugins.add(plugin);
    material.onDisposeObservable.addOnce(() => this.plugins.delete(plugin));
  }

  set(daylight: Daylight | null): void {
    this.current = daylight;
    for (const plugin of this.plugins) {
      plugin.markAllDefinesAsDirty();
    }
  }
}

class DaylightPlugin extends MaterialPluginBase {
  constructor(
    material: Material,
    private readonly source: DaylightSource,
    private readonly kind: LitKind,
  ) {
    // After the drawing of the ground (215) and of the objects (210): it lights the finished colour.
    super(material, "Daylight", 225, {
      DAYLIGHT: false,
      DAYLIGHT_SHADOWS: false,
      DAYLIGHT_SPRITE: false,
      DAYLIGHT_CROWD: false,
      DAYLIGHT_GLOWING: false,
    });
    // Without it Babylon never calls `hardBindForSubMesh`.
    this.registerForExtraEvents = true;
    this._enable(true);
  }

  override getClassName(): string {
    return "DaylightPlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.DAYLIGHT = this.source.daylight !== null;
    defines.DAYLIGHT_SHADOWS = Boolean(this.source.daylight?.shadows);
    defines.DAYLIGHT_SPRITE = this.source.daylight !== null && this.kind === "sprite";
    defines.DAYLIGHT_CROWD = this.source.daylight !== null && this.kind === "crowd";
    defines.DAYLIGHT_GLOWING = this.source.daylight !== null && this.kind === "glowing";
  }

  override getSamplers(samplers: string[]): void {
    samplers.push("daylightStill", "daylightMoving");
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    fragment: string;
  } {
    return {
      ubo: [
        { name: "daylightMatrix", size: 16, type: "mat4" },
        { name: "daylightMovingMatrix", size: 16, type: "mat4" },
        { name: "daylightClouds", size: 1, type: "float" },
        { name: "daylightSun", size: 4, type: "vec4" },
        { name: "daylightLit", size: 3, type: "vec3" },
        { name: "daylightShade", size: 3, type: "vec3" },
        { name: "daylightFoot", size: 3, type: "vec3" },
        { name: "daylightTurnedAway", size: 1, type: "float" },
        { name: "hazeBoard", size: 4, type: "vec4" },
        { name: "haze", size: 4, type: "vec4" },
      ],
      fragment: `#ifdef DAYLIGHT
        uniform mat4 daylightMatrix;
        uniform mat4 daylightMovingMatrix;
        uniform float daylightClouds;
        uniform vec4 daylightSun;
        uniform vec3 daylightLit;
        uniform vec3 daylightShade;
        uniform vec3 daylightFoot;
        uniform float daylightTurnedAway;
        uniform vec4 hazeBoard;
        uniform vec4 haze;
      #endif`,
    };
  }

  override bindForSubMesh(
    uniformBuffer: UniformBuffer,
    _scene: Scene,
    _engine: unknown,
    subMesh: SubMesh,
  ): void {
    const { daylight } = this.source;
    if (daylight === null) {
      return;
    }
    const { look, towardsSun, shadows, board } = daylight;
    if (shadows !== null) {
      uniformBuffer.updateMatrix("daylightMatrix", shadows.still.getTransformMatrix());
      uniformBuffer.updateMatrix("daylightMovingMatrix", shadows.moving.getTransformMatrix());
    }
    uniformBuffer.updateFloat("daylightClouds", CLOUDED * this.source.clouds);
    uniformBuffer.updateFloat4(
      "daylightSun",
      towardsSun.x,
      towardsSun.y,
      towardsSun.z,
      look.softness,
    );
    const isSprite = this.kind === "sprite" || this.kind === "crowd";
    uniformBuffer.updateFloat3("daylightLit", ...(isSprite ? look.spriteLit : look.lit));
    uniformBuffer.updateFloat3("daylightShade", ...(isSprite ? look.spriteShade : look.shade));
    const pivot = subMesh.getMesh().parent;
    const foot =
      isSprite && pivot !== null
        ? Vector3.TransformCoordinates(Vector3.Zero(), pivot.getWorldMatrix())
        : Vector3.Zero();
    uniformBuffer.updateVector3("daylightFoot", foot);
    uniformBuffer.updateFloat("daylightTurnedAway", look.turnedAway);
    uniformBuffer.updateFloat4("hazeBoard", ...board);
    uniformBuffer.updateFloat4("haze", ...hazeOf(look));
  }

  override hardBindForSubMesh(
    _uniformBuffer: UniformBuffer,
    _scene: Scene,
    _engine: unknown,
    subMesh: SubMesh,
  ): void {
    const shadows = this.source.daylight?.shadows;
    const still = shadows?.still.getShadowMap();
    const moving = shadows?.moving.getShadowMap();
    if (still && moving) {
      subMesh.effect?.setDepthStencilTexture("daylightStill", still);
      subMesh.effect?.setDepthStencilTexture("daylightMoving", moving);
    }
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType !== "fragment") {
      return null;
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef DAYLIGHT
        ${HAZE_FUNCTION}
        #ifndef DAYLIGHT_SHADOWS
        float daylightAt(vec3 place, vec3 normal) { return 1.0; }
        #else
        uniform highp sampler2DShadow daylightStill;
        uniform highp sampler2DShadow daylightMoving;

        /** Share of the sun that reaches a small disc laid on a face. */
        float daylightAt(vec3 place, vec3 normal) {
          vec3 across = normalize(abs(normal.y) > 0.9 ? cross(normal, vec3(1.0, 0.0, 0.0)) : cross(normal, vec3(0.0, 1.0, 0.0)));
          vec3 along = cross(normal, across);
          // The sun has no perspective: a step on the face is always the same step on the shadow map.
          vec3 center = (daylightMatrix * vec4(place, 1.0)).xyz * 0.5 + 0.5;
          vec3 stepAcross = (daylightMatrix * vec4(across, 0.0)).xyz * 0.5 * daylightSun.w;
          vec3 stepAlong = (daylightMatrix * vec4(along, 0.0)).xyz * 0.5 * daylightSun.w;
          vec3 movingCenter = (daylightMovingMatrix * vec4(place, 1.0)).xyz * 0.5 + 0.5;
          vec3 movingAcross = (daylightMovingMatrix * vec4(across, 0.0)).xyz * 0.5 * daylightSun.w;
          vec3 movingAlong = (daylightMovingMatrix * vec4(along, 0.0)).xyz * 0.5 * daylightSun.w;
          float reached = 0.0;
          for (int i = 0; i < ${SAMPLES}; i++) {
            float reach = sqrt((float(i) + 0.5) / ${SAMPLES}.0);
            float angle = float(i) * 2.39996323;
            vec2 way = reach * vec2(cos(angle), sin(angle));
            vec3 at = center + way.x * stepAcross + way.y * stepAlong;
            vec3 movingAt = movingCenter + way.x * movingAcross + way.y * movingAlong;
            reached += min(texture(daylightStill, at), texture(daylightMoving, movingAt));
          }
          return reached / ${SAMPLES}.0;
        }
        #endif
      #endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef DAYLIGHT
        #ifndef DAYLIGHT_GLOWING
        #ifdef DAYLIGHT_SPRITE
          // Taken a little before the Pokémon, on the side of the sun: its own shadow is not on it.
          vec3 daylightPlace = daylightFoot + vec3(0.0, 0.4, 0.0) + 0.2 * normalize(vec3(daylightSun.x, 0.0, daylightSun.z));
          float daylightShare = daylightAt(daylightPlace, vec3(0.0, 1.0, 0.0));
        #elif defined(DAYLIGHT_CROWD)
          vec3 daylightPlace = vPositionW + 0.2 * normalize(vec3(daylightSun.x, 0.0, daylightSun.z));
          float daylightShare = daylightAt(daylightPlace, vec3(0.0, 1.0, 0.0));
        #else
          vec3 daylightNormal = normalize(cross(dFdx(vPositionW), dFdy(vPositionW)));
          daylightNormal *= dot(daylightNormal, vEyePosition.xyz - vPositionW) < 0.0 ? -1.0 : 1.0;
          // From the middle of the voxel before the face: a shadow is made of the same pixels as the rest.
          vec3 daylightPlace = vPositionW + 0.25 * daylightNormal / ${BABYLON_SPRITE_PIXELS_PER_UNIT}.0;
          daylightPlace = (floor(daylightPlace * ${BABYLON_SPRITE_PIXELS_PER_UNIT}.0) + 0.5) / ${BABYLON_SPRITE_PIXELS_PER_UNIT}.0;
          daylightPlace += 0.02 * daylightNormal;
          float daylightFacing = smoothstep(0.02, 0.2, dot(daylightNormal, daylightSun.xyz));
          float daylightShare = daylightTurnedAway;
          if (daylightFacing > 0.0) { daylightShare = mix(daylightShare, daylightAt(daylightPlace, daylightNormal), daylightFacing); }
        #endif
        vec3 daylightColor = mix(daylightShade, daylightLit, mix(daylightShare, 0.62, daylightClouds));
        #ifdef BOARD_LIGHT
          // Already multiplied by (ambient + lamps): a lamp adds to the sun, the shade does not dim it.
          daylightColor = (daylightColor * boardAmbient + boardLight - boardAmbient) / max(boardLight, vec3(0.001));
        #endif
        color.rgb *= daylightColor;
        #endif
        #ifndef DAYLIGHT_SPRITE
          color.rgb = mix(color.rgb, haze.rgb, hazeAt(vPositionW));
        #endif
      #endif`,
    };
  }
}
