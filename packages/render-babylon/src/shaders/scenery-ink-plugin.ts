import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";

import { CROWD_GROUPS, VoxelPart } from "@pokemon-tactic/view-core";

/** First of the marks kept for spectators, out of 255; every other object has one above. */
export const CROWD_MARK = 14;

/**
 * What `SceneryInk` reads of an object: its colour, lit or not, and in the alpha channel a number that
 * tells it from its neighbours.
 */
export class SceneryInkPlugin extends MaterialPluginBase {
  isPlain = false;

  /** A `backdrop` keeps its own light, made for it: only the lines are added. */
  constructor(
    material: Material,
    private readonly isBackdrop = false,
  ) {
    super(material, "SceneryInk", 210, { SCENERY_INK: false });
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
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    fragment: string;
  } {
    return {
      ubo: [{ name: "inkPlain", size: 1, type: "float" }],
      fragment: `#ifdef SCENERY_INK
        uniform float inkPlain;
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    uniformBuffer.updateFloat("inkPlain", this.isBackdrop ? 2 : this.isPlain ? 1 : 0);
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `#ifdef SCENERY_INK
          varying float vInkMark;
        #endif`,
        CUSTOM_VERTEX_MAIN_END: `#ifdef SCENERY_INK
          vInkMark = 0.1 + 0.85 * fract(sin(dot(finalWorld[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        #endif`,
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef SCENERY_INK
        varying float vInkMark;
      #endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef SCENERY_INK
        color = inkPlain > 1.5
          ? vec4(color.rgb, 1.0)
          : vec4(mix(color.rgb, baseColor.rgb * diffuseColor, inkPlain), vInkMark);
        #ifdef MOVING_PARTS
          // Each spectator is told from the seats, and from the one beside.
          float inkCrowd = part - ${VoxelPart.Crowd}.0;
          if (inkCrowd > -0.5 && inkCrowd < ${CROWD_GROUPS}.0 - 0.5) {
            color.a = (${CROWD_MARK}.0 + 2.0 * inkCrowd) / 255.0;
          }
        #endif
      #endif`,
    };
  }
}
