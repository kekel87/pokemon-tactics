import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { GroundLook } from "@pokemon-tactic/render-ports";

/** For each side of a face (u = 0, u = 1, v = 0, v = 1): 1 where it drops, -1 where a block rises. */
export const GROUND_EDGE_ATTRIBUTE = "groundEdge";

/** The same for its corners (u0 v0, u1 v0, u0 v1, u1 v1), against the cell across: the line turns there. */
export const GROUND_CORNER_ATTRIBUTE = "groundCorner";

/** Redraws a ground in a few plain tones around its own average, with a line where it drops. */
export class GroundLookPlugin extends MaterialPluginBase {
  private look: GroundLook | null = null;
  private mean: readonly [number, number, number] = [0.5, 0.5, 0.5];
  private spread = 0.1;

  constructor(
    material: Material,
    private readonly kind: "top" | "side" | "liquid",
  ) {
    super(material, "GroundLook", 215, {
      GROUND_LOOK: false,
      GROUND_EDGES: false,
      GROUND_LIQUID: false,
    });
    this._enable(true);
  }

  /** The average colour of the drawing, and how far its pixels stray from it. */
  async read(texture: BaseTexture): Promise<void> {
    const { width, height } = texture.getSize();
    const pixels = await texture.readPixels();
    if (pixels === null) {
      return;
    }
    const bytes = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
    const count = width * height;
    const sum = [0, 0, 0];
    let [light, square] = [0, 0];
    for (let at = 0; at < count * 4; at += 4) {
      const [r, g, b] = [bytes[at] ?? 0, bytes[at + 1] ?? 0, bytes[at + 2] ?? 0];
      sum[0] = (sum[0] ?? 0) + r;
      sum[1] = (sum[1] ?? 0) + g;
      sum[2] = (sum[2] ?? 0) + b;
      const tone = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      light += tone;
      square += tone * tone;
    }
    const average = (value = 0): number => value / count / 255;
    this.mean = [average(sum[0]), average(sum[1]), average(sum[2])];
    this.spread = Math.max(0.01, Math.sqrt(square / count - (light / count) ** 2));
  }

  setLook(look: GroundLook | null): void {
    this.look = look;
    this.markAllDefinesAsDirty();
  }

  override getClassName(): string {
    return "GroundLookPlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.GROUND_LOOK = this.look !== null;
    defines.GROUND_EDGES = this.look !== null && this.kind === "top";
    defines.GROUND_LIQUID = this.kind === "liquid";
  }

  override getAttributes(attributes: string[]): void {
    if (this.look !== null && this.kind === "top") {
      attributes.push(GROUND_EDGE_ATTRIBUTE, GROUND_CORNER_ATTRIBUTE);
    }
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string }[];
    fragment: string;
  } {
    return {
      ubo: [
        { name: "groundMean", size: 4, type: "vec4" },
        { name: "groundTones", size: 4, type: "vec4" },
      ],
      fragment: `#ifdef GROUND_LOOK
        uniform vec4 groundMean;
        uniform vec4 groundTones;
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    if (this.look === null) {
      return;
    }
    const { isPlain, saturation, edge } = this.look;
    // The drawing of a liquid is all there is to it: it stays a little more present.
    const grain = this.kind === "liquid" ? Math.min(1, this.look.grain * 1.4) : this.look.grain;
    uniformBuffer.updateFloat4("groundMean", ...this.mean, this.spread);
    uniformBuffer.updateFloat4("groundTones", grain, isPlain ? 1 : 0, saturation, edge);
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `#ifdef GROUND_EDGES
          attribute vec4 ${GROUND_EDGE_ATTRIBUTE};
          attribute vec4 ${GROUND_CORNER_ATTRIBUTE};
          varying vec4 vGroundEdge;
          varying vec4 vGroundCorner;
        #endif`,
        CUSTOM_VERTEX_MAIN_END: `#ifdef GROUND_EDGES
          vGroundEdge = ${GROUND_EDGE_ATTRIBUTE};
          vGroundCorner = ${GROUND_CORNER_ATTRIBUTE};
        #endif`,
      };
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef GROUND_EDGES
        varying vec4 vGroundEdge;
        varying vec4 vGroundCorner;
      #endif`,
      CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `#ifdef GROUND_LOOK
        vec3 groundWeights = vec3(0.299, 0.587, 0.114);
        vec3 groundRaw = texture2D(diffuseSampler, vDiffuseUV).rgb;
        float groundStray = (dot(groundRaw, groundWeights) - dot(groundMean.rgb, groundWeights)) / groundMean.w;
        // Four plain tones: a joint, a shade, the ground itself, a light.
        float groundStep = groundStray < -1.7 ? -2.2 : groundStray < -0.75 ? -1.0 : groundStray > 1.1 ? 1.2 : 0.0;
        float groundLight = dot(groundMean.rgb, groundWeights);
        vec3 groundPlain = groundMean.rgb * (1.0 + groundStep * groundMean.w * groundTones.x / groundLight);
        vec3 groundSoft = mix(groundMean.rgb, groundRaw, groundTones.x);
        // A flower or a pebble is not grain: another hue than the ground keeps its own colour.
        vec3 groundHue = groundRaw / max(0.05, dot(groundRaw, groundWeights)) - groundMean.rgb / groundLight;
        #ifdef GROUND_LIQUID
          float groundOdd = 0.0;
        #else
          float groundOdd = smoothstep(0.75, 0.95, length(groundHue));
        #endif
        vec3 groundTone = mix(mix(groundSoft, groundPlain, groundTones.y), groundRaw, groundOdd);
        groundTone = mix(vec3(dot(groundTone, groundWeights)), groundTone, groundTones.z);
        #ifdef GROUND_EDGES
          float groundLine = groundTones.w;
          vec2 groundPixel = floor(fract(vDiffuseUV) * 24.0);
          vec4 groundNear = vec4(1.0 - step(0.5, groundPixel.x), step(22.5, groundPixel.x), 1.0 - step(0.5, groundPixel.y), step(22.5, groundPixel.y));
          vec4 groundTurn = groundNear.xyxy * groundNear.zzww;
          float groundDark = clamp(
            dot(groundNear, step(0.5, vGroundEdge)) + dot(groundTurn, step(0.5, vGroundCorner)), 0.0, 1.0);
          float groundFoot = clamp(
            dot(groundNear, step(0.5, -vGroundEdge)) + dot(groundTurn, step(0.5, -vGroundCorner)), 0.0, 1.0);
          groundTone *= (1.0 - groundLine * groundDark) * (1.0 - 0.4 * groundLine * groundFoot);
        #endif
        baseColor.rgb = groundTone;
        #ifdef VERTEXCOLOR
          baseColor.rgb *= vColor.rgb;
        #endif
      #endif`,
    };
  }
}
