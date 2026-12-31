import type { Material } from "@babylonjs/core/Materials/material";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { VoxelPart } from "@pokemon-tactic/view-core";
import { isPart } from "./moving-parts-plugin.js";

/** As many lights as one pixel adds up. */
const CAPACITY = 16;

export interface BoardLight {
  readonly position: Vector3;
  readonly color: Color3;
  readonly reach: number;
  readonly strength: number;
}

/** The lights of one board, shared by every material they fall on. */
export class BoardLights {
  /** Null: the board keeps its own colours. */
  ambient: readonly [number, number, number] | null = null;
  strength = 1;
  /** The windows are lit from inside. */
  areWindowsLit = false;
  readonly places: number[] = new Array(CAPACITY * 4).fill(0);
  readonly colors: number[] = new Array(CAPACITY * 4).fill(0);
  private readonly plugins = new Set<BoardLightPlugin>();

  /** `relief`: whether a face turned away from a light gets less of it (a flat sprite has no faces). */
  receive(material: Material, relief: boolean): void {
    const plugin = new BoardLightPlugin(material, this, relief);
    this.plugins.add(plugin);
    material.onDisposeObservable.addOnce(() => this.plugins.delete(plugin));
  }

  setAmbient(ambient: readonly [number, number, number] | null): void {
    this.ambient = ambient;
    for (const plugin of this.plugins) {
      plugin.markAllDefinesAsDirty();
    }
  }

  /** The first lights win: what moves goes before what stands. */
  show(lights: readonly BoardLight[]): void {
    this.colors.fill(0);
    for (const [index, light] of lights.slice(0, CAPACITY).entries()) {
      const { position, color, reach } = light;
      const strength = light.strength * this.strength;
      this.places.splice(index * 4, 4, position.x, position.y, position.z, reach);
      this.colors.splice(
        index * 4,
        4,
        color.r * strength,
        color.g * strength,
        color.b * strength,
        1,
      );
    }
  }
}

class BoardLightPlugin extends MaterialPluginBase {
  constructor(
    material: Material,
    private readonly lights: BoardLights,
    private readonly relief: boolean,
  ) {
    // After the drawing of the ground (215) and of the objects (210): it lights the finished colour.
    super(material, "BoardLight", 220, { BOARD_LIGHT: false, BOARD_LIGHT_RELIEF: false });
    this._enable(true);
  }

  override getClassName(): string {
    return "BoardLightPlugin";
  }

  override prepareDefines(defines: Record<string, unknown>): void {
    defines.BOARD_LIGHT = this.lights.ambient !== null;
    defines.BOARD_LIGHT_RELIEF = this.lights.ambient !== null && this.relief;
  }

  override getUniforms(): {
    ubo: { name: string; size: number; type: string; arraySize?: number }[];
    fragment: string;
  } {
    return {
      ubo: [
        { name: "boardAmbient", size: 3, type: "vec3" },
        { name: "boardWindows", size: 1, type: "float" },
        { name: "boardLightPlaces", size: 4, type: "vec4", arraySize: CAPACITY },
        { name: "boardLightColors", size: 4, type: "vec4", arraySize: CAPACITY },
      ],
      fragment: `#ifdef BOARD_LIGHT
        uniform vec3 boardAmbient;
        uniform float boardWindows;
        uniform vec4 boardLightPlaces[${CAPACITY}];
        uniform vec4 boardLightColors[${CAPACITY}];
      #endif`,
    };
  }

  override bindForSubMesh(uniformBuffer: UniformBuffer): void {
    const { ambient, places, colors } = this.lights;
    if (ambient === null) {
      return;
    }
    uniformBuffer.updateFloat3("boardAmbient", ...ambient);
    uniformBuffer.updateFloat("boardWindows", this.lights.areWindowsLit ? 1 : 0);
    uniformBuffer.updateArray("boardLightPlaces", places);
    uniformBuffer.updateArray("boardLightColors", colors);
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType !== "fragment") {
      return null;
    }
    return {
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef BOARD_LIGHT
        vec3 boardLight = boardAmbient;
        #ifdef BOARD_LIGHT_RELIEF
          vec3 boardNormal = normalize(cross(dFdx(vPositionW), dFdy(vPositionW)));
          boardNormal *= dot(boardNormal, vEyePosition.xyz - vPositionW) < 0.0 ? -1.0 : 1.0;
        #endif
        for (int i = 0; i < ${CAPACITY}; i++) {
          if (boardLightColors[i].a == 0.0) { break; }
          vec3 boardWay = boardLightPlaces[i].xyz - vPositionW;
          float boardFar = length(boardWay) / boardLightPlaces[i].w;
          float boardNear = max(0.0, 1.0 - boardFar * boardFar);
          float boardFacing = 1.0;
          #ifdef BOARD_LIGHT_RELIEF
            boardFacing = 0.35 + 0.65 * max(0.0, dot(boardNormal, normalize(boardWay)));
            // The glass around a lamp faces away from it, and shines all the same.
            boardFacing = max(boardFacing, 2.5 * smoothstep(0.09, 0.04, boardFar));
          #endif
          boardLight += boardLightColors[i].rgb * boardNear * boardNear * boardFacing;
        }
        #ifndef BOARD_LIGHT_RELIEF
          // A Pokémon keeps its own hues, even at the edge of the lava.
          boardLight = min(boardLight, vec3(1.3));
        #endif
        color.rgb *= boardLight;
      #endif`,
      // Last of all: neither the night nor the distance dims a lit window. `part`: `MovingPartsPlugin`.
      CUSTOM_FRAGMENT_MAIN_END: `#if defined(BOARD_LIGHT) && defined(MOVING_PARTS)
        if (${isPart(VoxelPart.Glass)}) {
          float pane = dot(vColor.rgb, vec3(0.3, 0.59, 0.11));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.8, 0.46) * (0.45 + 0.65 * pane), boardWindows);
        }
      #endif`,
    };
  }
}
