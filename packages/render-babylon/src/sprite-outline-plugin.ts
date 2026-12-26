import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import { BABYLON_MEGA_AURA } from "./babylon-constants.js";

/** Where the frame now shown sits in its atlas, in UV space, and the size of one atlas pixel there. */
export interface OutlinedFrame {
  uOffset: number;
  vOffset: number;
  uScale: number;
  vScale: number;
  texelU: number;
  texelV: number;
}

/**
 * Paints the outline of a sprite frame, `BABYLON_MEGA_AURA.widthPx` thick on every side, on a plane
 * that much larger than the frame (`planeScale`). Growing a copy of the frame instead would push it
 * away from the frame's centre, where the sprite seldom stands: thick on one side, absent on the other.
 *
 * The material's opacity texture must be the sprite's atlas, set to the frame.
 */
export class SpriteOutlinePlugin extends MaterialPluginBase {
  frame: OutlinedFrame = { uOffset: 0, vOffset: 0, uScale: 1, vScale: 1, texelU: 1, texelV: 1 };

  constructor(material: Material) {
    super(material, "SpriteOutline", 202, { SPRITE_OUTLINE: true });
    this._enable(true);
  }

  /** Size of the plane against the frame's, so that the outline fits around a sprite that fills it. */
  planeScale(): { x: number; y: number } {
    const { uScale, vScale, texelU, texelV } = this.frame;
    return {
      x: 1 + (2 * BABYLON_MEGA_AURA.widthPx * texelU) / uScale,
      y: 1 + (2 * BABYLON_MEGA_AURA.widthPx * texelV) / vScale,
    };
  }

  override getClassName(): string {
    return "SpriteOutlinePlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.SPRITE_OUTLINE = true;
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    fragment: string;
  } {
    return {
      ubo: [
        { name: "outlineFrame", size: 4, type: "vec4" },
        { name: "outlineTexel", size: 2, type: "vec2" },
        { name: "outlinePlaneScale", size: 2, type: "vec2" },
      ],
      fragment: `#ifdef SPRITE_OUTLINE
        uniform vec4 outlineFrame;
        uniform vec2 outlineTexel;
        uniform vec2 outlinePlaneScale;
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    const { uOffset, vOffset, uScale, vScale, texelU, texelV } = this.frame;
    const { x, y } = this.planeScale();
    uniformBuffer.updateFloat4("outlineFrame", uOffset, vOffset, uScale, vScale);
    uniformBuffer.updateFloat2("outlineTexel", texelU, texelV);
    uniformBuffer.updateFloat2("outlinePlaneScale", x, y);
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType !== "fragment") {
      return null;
    }
    const reach = BABYLON_MEGA_AURA.widthPx.toFixed(1);
    return {
      // The pixel of the frame under this fragment, then any sprite pixel within reach of it: a
      // neighbour outside the frame belongs to the next picture of the atlas.
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef SPRITE_OUTLINE
        vec2 outlineLocal = ((vOpacityUV - outlineFrame.xy) / outlineFrame.zw - 0.5) * outlinePlaneScale + 0.5;
        vec2 outlineSize = outlineFrame.zw / outlineTexel;
        vec2 outlinePixel = floor(outlineLocal * outlineSize) + 0.5;
        float outlineCover = 0.0;
        for (float dy = -${reach}; dy <= ${reach}; dy += 1.0) {
          for (float dx = -${reach}; dx <= ${reach}; dx += 1.0) {
            vec2 near = outlinePixel + vec2(dx, dy);
            bool isInside = near.x > 0.0 && near.y > 0.0 && near.x < outlineSize.x && near.y < outlineSize.y;
            if (isInside && dx * dx + dy * dy <= ${reach} * ${reach} + 1.0) {
              outlineCover = max(outlineCover, step(0.5, texture2D(opacitySampler, outlineFrame.xy + near * outlineTexel).a));
            }
          }
        }
        color.a = vDiffuseColor.a * outlineCover;
      #endif`,
    };
  }
}
