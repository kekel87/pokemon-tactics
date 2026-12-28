import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import { VoxelPart, voxelWorldSize } from "@pokemon-tactic/view-core";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "../babylon-constants.js";

/** Every speed below is a whole number of turns over this loop, so that it closes without a jump. */
const LOOP_SECONDS = 60;
const turns = (perLoop: number): string => ((2 * Math.PI * perLoop) / LOOP_SECONDS).toFixed(6);
const isPart = (part: number, values = 1): string =>
  `(part > ${part - 1}.5 && part < ${part + values - 1}.5)`;

/**
 * Small motions of the parts of a voxel model (`VoxelPart`): what floats, flags, spectators, foam and
 * the glint of crystals. Only attached to the models that have such parts; all on the GPU, the copies
 * told apart by where they stand. Injected before the instances include, like `DecorationWindPlugin`.
 */
export class MovingPartsPlugin extends MaterialPluginBase {
  constructor(material: StandardMaterial) {
    super(material, "MovingParts", 205, { MOVING_PARTS: true });
    this._enable(true);
  }

  getClassName(): string {
    return "MovingPartsPlugin";
  }

  prepareDefines(defines: MaterialDefines): void {
    defines.MOVING_PARTS = true;
  }

  getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    vertex: string;
    fragment: string;
  } {
    const declared = `#ifdef MOVING_PARTS
uniform vec2 movingParts; // (seconds, size of a voxel)
#endif`;
    return {
      ubo: [{ name: "movingParts", size: 2, type: "vec2" }],
      vertex: declared,
      fragment: declared,
    };
  }

  bindForSubMesh(uniformBuffer: UniformBuffer): void {
    uniformBuffer.updateFloat2(
      "movingParts",
      (performance.now() / 1000) % LOOP_SECONDS,
      voxelWorldSize(BABYLON_SPRITE_PIXELS_PER_UNIT),
    );
  }

  getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `#ifdef MOVING_PARTS
varying vec3 vPartWorld;
varying float vPart;
#endif`,
        CUSTOM_VERTEX_UPDATE_POSITION: `#ifdef MOVING_PARTS
        #ifdef INSTANCES
          mat4 partFrame = mat4(world0, world1, world2, world3);
        #else
          mat4 partFrame = world;
        #endif
        float part = floor(color.a * 255.0 + 0.5);
        float partTime = movingParts.x;
        float partPhase = partFrame[3].x * 1.7 + partFrame[3].z * 2.3;
        vPart = part;
        vPartWorld = (partFrame * vec4(positionUpdated, 1.0)).xyz;
        if (${isPart(VoxelPart.Floating)}) {
          positionUpdated.y += movingParts.y * 0.9 * sin(partTime * ${turns(17)} + partPhase);
        } else if (${isPart(VoxelPart.Cloth)}) {
          // Held by the pole, free at the other end.
          float reach = length(positionUpdated.xz) / movingParts.y;
          float swing = movingParts.y * 0.13 * max(0.0, reach - 2.0)
            * sin(partTime * ${turns(38)} - reach * 0.32 + partPhase);
          positionUpdated.xz += normalize(vec2(-positionUpdated.z, positionUpdated.x) + 1e-5) * swing;
        } else if (${isPart(VoxelPart.Crowd, 4)}) {
          // A hop now and then: only the top of the wave shows.
          float hop = sin(partTime * ${turns(47)} + (part - ${VoxelPart.Crowd}.0) * 1.571 + partPhase);
          positionUpdated.y += movingParts.y * 3.0 * max(0.0, hop - 0.4);
        }
      #endif`,
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef MOVING_PARTS
varying vec3 vPartWorld;
varying float vPart;
#endif`,
      CUSTOM_FRAGMENT_MAIN_BEGIN: `#ifdef MOVING_PARTS
        float part = floor(vPart + 0.5);
        // By whole voxels, for the light and the foam to stay in the drawing.
        vec3 partCell = floor(vPartWorld / movingParts.y + 0.01);
        if (${isPart(VoxelPart.Foam, 3)}) {
          float ring = part - ${VoxelPart.Foam}.0;
          float swell = sin(movingParts.x * ${turns(14)} + (partCell.x + partCell.z) * 0.045)
            + 0.55 * sin(partCell.x * 0.61 - partCell.z * 0.47 + movingParts.x * ${turns(9)});
          if (swell < ring * 0.62 - 0.35) discard;
        }
      #endif`,
      CUSTOM_FRAGMENT_MAIN_END: `#ifdef MOVING_PARTS
        if (${isPart(VoxelPart.Shining)}) {
          float across = partCell.y + (partCell.x - partCell.z) * 0.5;
          float away = mod(across - movingParts.x * 36.0, 216.0);
          float glint = step(away, 7.0) + 0.6 * step(abs(away - 12.0), 1.6);
          gl_FragColor.rgb += (vec3(1.0) - gl_FragColor.rgb) * 0.5 * glint;
        }
      #endif`,
    };
  }
}
