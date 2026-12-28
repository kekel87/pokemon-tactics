import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { GroundLook } from "@pokemon-tactic/render-ports";

/** For each side of a face (u = 0, u = 1, v = 0, v = 1): 1 where it drops, -1 where a block rises. */
export const GROUND_EDGE_ATTRIBUTE = "groundEdge";

/** The same for its corners (u0 v0, u1 v0, u0 v1, u1 v1), against the cell across: the line turns there. */
export const GROUND_CORNER_ATTRIBUTE = "groundCorner";

type Color = readonly [number, number, number];

/** The average colour of each picture, by its address. */
const MEANS = new Map<string, Promise<Color>>();

async function averageOf(texture: Texture): Promise<Color> {
  const pixels = await texture.readPixels();
  if (pixels === null) {
    throw new Error(`Texture illisible : ${texture.url}`);
  }
  const bytes = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
  const sum: [number, number, number] = [0, 0, 0];
  for (let at = 0; at < bytes.length; at += 4) {
    sum[0] += bytes[at] ?? 0;
    sum[1] += bytes[at + 1] ?? 0;
    sum[2] += bytes[at + 2] ?? 0;
  }
  const scale = 4 / bytes.length / 255;
  return [sum[0] * scale, sum[1] * scale, sum[2] * scale];
}

/** Softens the grain of a ground around its own average, with a line where it drops. */
export class GroundLookPlugin extends MaterialPluginBase {
  private look: GroundLook | null = null;
  private mean: Color = [0.5, 0.5, 0.5];

  constructor(
    material: Material,
    private readonly texture: Texture,
    private readonly kind: "top" | "side" | "liquid",
  ) {
    super(material, "GroundLook", 215, {
      GROUND_LOOK: false,
      GROUND_EDGES: false,
      GROUND_LIQUID: false,
    });
    this._enable(true);
  }

  /** Read back from the graphics card, which stops it: once for each picture, and only when drawn. */
  private readMean(): void {
    const { url } = this.texture;
    const mean = MEANS.get(url ?? "") ?? averageOf(this.texture);
    MEANS.set(url ?? "", mean);
    mean.then(
      (color) => {
        this.mean = color;
      },
      () => MEANS.delete(url ?? ""),
    );
  }

  setLook(look: GroundLook | null): void {
    if (this.look === null && look !== null) {
      if (this.texture.isReady()) {
        this.readMean();
      } else {
        this.texture.onLoadObservable.addOnce(() => this.readMean());
      }
    }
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
        { name: "groundMean", size: 3, type: "vec3" },
        { name: "groundTones", size: 2, type: "vec2" },
      ],
      fragment: `#ifdef GROUND_LOOK
        uniform vec3 groundMean;
        uniform vec2 groundTones; // (grain kept, darkness of the line)
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    if (this.look === null) {
      return;
    }
    // The drawing of a liquid is all there is to it: it stays a little more present.
    const grain = this.kind === "liquid" ? Math.min(1, this.look.grain * 1.4) : this.look.grain;
    uniformBuffer.updateFloat3("groundMean", ...this.mean);
    uniformBuffer.updateFloat2("groundTones", grain, this.look.edge);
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
        float groundLight = dot(groundMean, groundWeights);
        vec3 groundSoft = mix(groundMean, groundRaw, groundTones.x);
        // A flower or a pebble is not grain: another hue than the ground keeps its own colour.
        vec3 groundHue = groundRaw / max(0.05, dot(groundRaw, groundWeights)) - groundMean / groundLight;
        #ifdef GROUND_LIQUID
          float groundOdd = 0.0;
        #else
          float groundOdd = smoothstep(0.75, 0.95, length(groundHue));
        #endif
        vec3 groundTone = mix(groundSoft, groundRaw, groundOdd);
        #ifdef GROUND_EDGES
          float groundLine = groundTones.y;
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
