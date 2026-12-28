import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import { CROWD_GROUPS, VoxelPart } from "@pokemon-tactic/view-core";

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

/**
 * What `SceneryInk` reads of an object: its colour before any light, and in the alpha channel its mark
 * (`INK_MARKS`).
 */
export class SceneryInkPlugin extends MaterialPluginBase {
  /** `hasOwnLight`: the light of the scene suits it, only the lines are added. */
  constructor(
    material: Material,
    private readonly hasOwnLight = false,
  ) {
    super(material, "SceneryInk", 210, {
      SCENERY_INK: false,
      SCENERY_INK_OWN_LIGHT: false,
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
    defines.SCENERY_INK_OWN_LIGHT = this.isInked && this.hasOwnLight;
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `#ifdef SCENERY_INK
          varying float vInkMark;
        #endif`,
        CUSTOM_VERTEX_MAIN_END: `#ifdef SCENERY_INK
          vInkMark = ${INK_MARKS.object} + ${INK_MARKS.objectSpan} * fract(sin(dot(finalWorld[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        #endif`,
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef SCENERY_INK
        varying float vInkMark;
      #endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef SCENERY_INK
        #ifdef SCENERY_INK_OWN_LIGHT
          color.a = 1.0;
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
