import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";

/**
 * Flattens a billboard sprite's depth to a single value (its ground/foot point)
 * so the upright plane occludes terrain like a flat token standing on its tile,
 * instead of writing per-pixel depth that lets the tile cube it sits in front of
 * bury its lower body (the classic 2.5D billboard self-clip). The foot's NDC
 * depth is computed CPU-side each frame (cheap in ortho) and written to
 * `gl_FragDepth`, so a taller tile genuinely in front still occludes the sprite,
 * but its own tile / shadow / equal-height neighbours never do.
 *
 * Pixels drawn below the foot point (wide paws, a tail) cover ground that lies nearer
 * the camera than the foot: they follow the horizontal plane through the foot instead
 * of the flat token, or a wide sprite would sink into its own floor.
 *
 * Technique: see `docs/references/babylon-gotchas.md` (billboard depth) — based on
 * the bgolus depth-offset approach for HD-2D sprites.
 */
export class SpriteDepthPlugin extends MaterialPluginBase {
  /** Foot point depth in [0, 1] (window-space), set per frame from the CPU. */
  footDepth = 0.5;
  /** World height of the foot point. */
  footWorldY = 0;
  /** Depth the ground gains towards the camera per world unit drawn below the foot. */
  groundDepthSlope = 0;

  constructor(material: Material) {
    super(material, "SpriteDepth", 200, { SPRITE_DEPTH: true });
    this._enable(true);
  }

  override getClassName(): string {
    return "SpriteDepthPlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.SPRITE_DEPTH = true;
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    fragment: string;
  } {
    return {
      ubo: [
        { name: "spriteFootDepth", size: 1, type: "float" },
        { name: "spriteFootWorldY", size: 1, type: "float" },
        { name: "spriteGroundDepthSlope", size: 1, type: "float" },
      ],
      fragment: `#ifdef SPRITE_DEPTH
        uniform float spriteFootDepth;
        uniform float spriteFootWorldY;
        uniform float spriteGroundDepthSlope;
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    uniformBuffer.updateFloat("spriteFootDepth", this.footDepth);
    uniformBuffer.updateFloat("spriteFootWorldY", this.footWorldY);
    uniformBuffer.updateFloat("spriteGroundDepthSlope", this.groundDepthSlope);
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType !== "fragment") {
      return null;
    }
    return {
      // After the colour + alpha-test discard: stamp the sprite at its foot
      // depth so it depth-sorts as a flat token on its tile, laid on the ground below the foot.
      CUSTOM_FRAGMENT_MAIN_END: `#ifdef SPRITE_DEPTH
        gl_FragDepth = spriteFootDepth
          - max(0.0, spriteFootWorldY - vPositionW.y) * spriteGroundDepthSlope;
      #endif`,
    };
  }
}
