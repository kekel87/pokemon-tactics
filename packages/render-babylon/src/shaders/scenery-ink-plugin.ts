import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import { CROWD_GROUPS, VoxelPart } from "@pokemon-tactic/view-core";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "../babylon-constants.js";

/**
 * The number each object leaves in the alpha channel, for `SceneryInk` to tell it from its neighbours.
 * From the lowest: nothing drawn, the spectators, the objects, and those that keep their own light.
 */
export const INK_MARKS = {
  crowd: 0.055,
  crowdStep: 0.008,
  object: 0.1,
  objectSpan: 0.85,
  /** Under this one, nothing; then a spectator; then an object; above the last, its own light. */
  leastCrowd: 0.05,
  leastObject: 0.09,
  leastOwnLight: 0.98,
  /** Two marks closer than that are the same. */
  apart: 0.004,
} as const;

/** `own-light` suits its own light and only gets the lines; `grass` stays with the sprites, without any. */
export type InkDrawing = "object" | "own-light" | "grass";

/**
 * What `SceneryInk` reads of an object: its colour before any light, and in the alpha channel its mark
 * (`INK_MARKS`).
 */
export class SceneryInkPlugin extends MaterialPluginBase {
  constructor(
    material: Material,
    private readonly drawing: InkDrawing = "object",
  ) {
    super(material, "SceneryInk", 210, {
      SCENERY_INK: false,
      SCENERY_INK_OWN_LIGHT: false,
      SCENERY_INK_GRASS: false,
    });
  }

  setEnabled(isEnabled: boolean): void {
    this._enable(true);
    this.isInked = isEnabled;
    this.markAllDefinesAsDirty();
  }

  private isInked = false;

  override getClassName(): string {
    return "SceneryInkPlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.SCENERY_INK = this.isInked;
    defines.SCENERY_INK_OWN_LIGHT = this.isInked && this.drawing === "own-light";
    defines.SCENERY_INK_GRASS = this.isInked && this.drawing === "grass";
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `#ifdef SCENERY_INK
          varying float vInkMark;
          varying float vInkRise;
        #endif`,
        CUSTOM_VERTEX_MAIN_END: `#ifdef SCENERY_INK
          vInkMark = ${INK_MARKS.object} + ${INK_MARKS.objectSpan} * fract(sin(dot(finalWorld[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          vInkRise = (worldPos.y - finalWorld[3].y) * ${BABYLON_SPRITE_PIXELS_PER_UNIT}.0;
        #endif`,
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef SCENERY_INK
        varying float vInkMark;
        varying float vInkRise;
      #endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef SCENERY_INK
        #ifdef SCENERY_INK_OWN_LIGHT
          color.a = 1.0;
        #elif defined(SCENERY_INK_GRASS)
          // Three plain tones, dark at the foot: the blades stand out from the ground without a line.
          float inkRise = floor(vInkRise);
          // The power deepens any hue alike, the green of a meadow as the gold of dry grass.
          color.rgb = pow(baseColor.rgb * diffuseColor, vec3(1.6))
            * (inkRise < 5.0 ? 0.5 : inkRise < 11.0 ? 0.78 : 1.0);
        #else
          color = vec4(baseColor.rgb * diffuseColor, vInkMark);
        #endif
        #ifdef MOVING_PARTS
          // Each spectator is told from the seats, and from the one beside.
          float inkCrowd = part - ${VoxelPart.Crowd}.0;
          if (inkCrowd > -0.5 && inkCrowd < ${CROWD_GROUPS}.0 - 0.5) {
            color.a = ${INK_MARKS.crowd} + ${INK_MARKS.crowdStep} * inkCrowd;
          }
        #endif
      #endif`,
    };
  }
}
