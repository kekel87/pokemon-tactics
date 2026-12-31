import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { Matrix } from "@babylonjs/core/Maths/math.vector";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { Scene } from "@babylonjs/core/scene";
import { BABYLON_LIQUID_SURFACE_PIXELS_PER_UNIT } from "../babylon-constants.js";

type Tint = readonly [number, number, number];

/** What the water sees above it, drawn by a camera under its surface. */
export interface ReflectedView {
  readonly texture: BaseTexture;
  readonly worldToClip: Matrix;
  /** In pixels of the texture. */
  readonly width: number;
  readonly height: number;
}

export interface WaterReflection {
  /** Height of the surface, in the world: water at another height reflects nothing. */
  readonly level: number;
  /** The scenery, drawn once; the Pokémon and the trainers, drawn on every frame. */
  readonly still: ReflectedView;
  readonly moving: ReflectedView;
  /** Share of the reflection in the colour of the water. */
  readonly strength: number;
  readonly glint: Tint;
}

/** The reflections of one board, shared by all its waters. */
export class WaterReflectionSource {
  private current: WaterReflection | null = null;
  private readonly plugins = new Set<WaterReflectionPlugin>();
  /** In seconds. */
  time = 0;
  /** 0 while the scenery has to be drawn again, 1 once it shows. */
  stillShare = 0;
  /** 0 while the camera turns. */
  movingShare = 0;
  /** How many glints the sun or the moon throws, seen from this side. */
  glints = 0;

  get reflection(): WaterReflection | null {
    return this.current;
  }

  receive(material: Material, share: number): void {
    const plugin = new WaterReflectionPlugin(material, this, share);
    this.plugins.add(plugin);
    material.onDisposeObservable.addOnce(() => this.plugins.delete(plugin));
  }

  set(reflection: WaterReflection | null): void {
    const isToggled = (this.current === null) !== (reflection === null);
    this.current = reflection;
    if (isToggled) {
      for (const plugin of this.plugins) {
        plugin.markAllDefinesAsDirty();
      }
    }
  }
}

class WaterReflectionPlugin extends MaterialPluginBase {
  constructor(
    material: Material,
    private readonly source: WaterReflectionSource,
    /** Muddy water reflects less than clear water. */
    private readonly share: number,
  ) {
    // Before the shimmer (210), which runs over the reflection.
    super(material, "WaterReflection", 205, { WATER_REFLECTION: false });
    this.registerForExtraEvents = true;
    this._enable(true);
  }

  override getClassName(): string {
    return "WaterReflectionPlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.WATER_REFLECTION = this.source.reflection !== null;
  }

  override getSamplers(samplers: string[]): void {
    samplers.push("reflectedStill", "reflectedMoving");
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    fragment: string;
  } {
    return {
      ubo: [
        { name: "reflectedStillMatrix", size: 16, type: "mat4" },
        { name: "reflectedMovingMatrix", size: 16, type: "mat4" },
        { name: "reflectedSizes", size: 4, type: "vec4" },
        { name: "reflectedLook", size: 4, type: "vec4" },
        { name: "reflectedGlint", size: 4, type: "vec4" },
      ],
      fragment: `#ifdef WATER_REFLECTION
        uniform mat4 reflectedStillMatrix;
        uniform mat4 reflectedMovingMatrix;
        uniform vec4 reflectedSizes; // (still width, still height, moving width, moving height)
        uniform vec4 reflectedLook;  // (level, share of the scenery, share of the Pokémon, time)
        uniform vec4 reflectedGlint; // (colour, how many)
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    const { reflection, stillShare, movingShare, time, glints } = this.source;
    if (reflection === null) {
      return;
    }
    const { still, moving, level, strength, glint } = reflection;
    const share = strength * this.share;
    uniformBuffer.updateMatrix("reflectedStillMatrix", still.worldToClip);
    uniformBuffer.updateMatrix("reflectedMovingMatrix", moving.worldToClip);
    uniformBuffer.updateFloat4(
      "reflectedSizes",
      still.width,
      still.height,
      moving.width,
      moving.height,
    );
    uniformBuffer.updateFloat4(
      "reflectedLook",
      level,
      share * stillShare,
      share * movingShare,
      time,
    );
    uniformBuffer.updateFloat4("reflectedGlint", ...glint, glints * this.share);
  }

  override hardBindForSubMesh(
    _uniformBuffer: UniformBuffer,
    _scene: Scene,
    _engine: unknown,
    subMesh: SubMesh,
  ): void {
    const { reflection } = this.source;
    if (reflection !== null) {
      subMesh.effect?.setTexture("reflectedStill", reflection.still.texture);
      subMesh.effect?.setTexture("reflectedMoving", reflection.moving.texture);
    }
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `#ifdef WATER_REFLECTION
          varying vec3 vReflectingPlace;
        #endif`,
        // Before the shimmer makes it bob: the surface reflects as if it were flat.
        CUSTOM_VERTEX_UPDATE_POSITION: `#ifdef WATER_REFLECTION
          vReflectingPlace = (world * vec4(positionUpdated, 1.0)).xyz;
        #endif`,
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef WATER_REFLECTION
        varying vec3 vReflectingPlace;
        uniform sampler2D reflectedStill;
        uniform sampler2D reflectedMoving;

        /** In the pixels of the sprites. The wavelets: a few rows at a time slide sideways, by whole pixels. */
        vec4 reflectedAt(sampler2D view, mat4 worldToClip, vec2 size, vec3 place) {
          vec2 pixel = floor((0.5 + 0.5 * (worldToClip * vec4(place, 1.0)).xy) * size);
          float row = floor(pixel.y / 2.0);
          float wave = sin(row * 0.9 + reflectedLook.w * 1.9) + 0.6 * sin(row * 0.37 - reflectedLook.w * 1.2);
          pixel.x += floor(wave + 0.5);
          vec2 at = (pixel + 0.5) / size;
          vec2 inside = step(vec2(0.0), at) * step(at, vec2(1.0));
          return texture2D(view, at) * inside.x * inside.y;
        }
      #endif`,
      CUSTOM_FRAGMENT_MAIN_END: `#ifdef WATER_REFLECTION
        if (abs(vReflectingPlace.y - reflectedLook.x) < 0.02) {
          vec2 reflectedPixel = floor(vReflectingPlace.xz * ${BABYLON_LIQUID_SURFACE_PIXELS_PER_UNIT}.0);
          vec3 reflectedPlace = vec3(vReflectingPlace.x, reflectedLook.x, vReflectingPlace.z);
          vec4 reflectedFar = reflectedAt(reflectedStill, reflectedStillMatrix, reflectedSizes.xy, reflectedPlace);
          vec4 reflectedNear = reflectedAt(reflectedMoving, reflectedMovingMatrix, reflectedSizes.zw, reflectedPlace);
          // The objects leave a small number in the alpha channel; the soft lights only leave a colour.
          float isFar = step(0.05, reflectedFar.a);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, reflectedFar.rgb, reflectedLook.y * isFar)
            + reflectedFar.rgb * reflectedLook.y * (1.0 - isFar);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, reflectedNear.rgb, reflectedLook.z * step(0.05, reflectedNear.a));
          float reflectedDraw = fract(sin(dot(reflectedPixel + floor(reflectedLook.w * 2.5) * 7.0, vec2(12.9898, 78.233))) * 43758.5453);
          gl_FragColor.rgb += reflectedGlint.rgb * step(1.0 - 0.012 * reflectedGlint.a, reflectedDraw) * (1.0 - isFar);
        }
      #endif`,
    };
  }
}
