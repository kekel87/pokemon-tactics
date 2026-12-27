import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_AZIMUTH_STEP,
  BABYLON_CAMERA_AZIMUTH,
  BABYLON_DIMETRIC_ELEVATION,
  BABYLON_LIQUID_HIGHLIGHT_ALPHA_INDEX,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_HIGHLIGHT_Z_OFFSET,
} from "./babylon-constants.js";
import {
  MAP_MARK_LABEL_COLOR,
  MAP_MARK_LABEL_EDGE_COLOR,
  MAP_MARK_RIM_COLOR,
} from "./constants.js";

/** Cells of the map editor to tell apart: a starting zone, or a fault. */
export interface MapMark {
  readonly cells: readonly { readonly x: number; readonly y: number }[];
  readonly color: number;
  /** Opacity of the veil; the frame of each cell is always solid. */
  readonly alpha: number;
  /** Written on each cell, upright for the camera. */
  readonly label?: string;
}

export interface MapMarks {
  show(marks: readonly MapMark[]): void;
  /** Turns the labels to face a camera at this azimuth. */
  faceCamera(azimuth: number): void;
  dispose(): void;
}

export interface MapMarkGround {
  topAt(x: number, y: number): { x: number; y: number; z: number };
  isLiquidAt(x: number, y: number): boolean;
}

const TEXTURE_SIZE = 128;
const RIM_WIDTH = 3;
const FRAME_WIDTH = 9;
const LABEL_FONT = "bold 52px sans-serif";
const LABEL_EDGE_WIDTH = 9;
/** Corners of a cell around its centre: along world X, along world Z, then in the picture. */
const CORNERS = [
  { x: -0.5, z: -0.5, u: 0, v: 0 },
  { x: 0.5, z: -0.5, u: 1, v: 0 },
  { x: 0.5, z: 0.5, u: 1, v: 1 },
  { x: -0.5, z: 0.5, u: 0, v: 1 },
] as const;

const cssColor = (color: number): string => hexToColor3(color).toHexString();

function drawCell(texture: DynamicTexture, { color, alpha, label }: MapMark): void {
  const context = texture.getContext();
  const strokeInside = (style: string, from: number, width: number): void => {
    context.strokeStyle = style;
    context.lineWidth = width;
    const side = TEXTURE_SIZE - 2 * from - width;
    context.strokeRect(from + width / 2, from + width / 2, side, side);
  };
  context.clearRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  context.globalAlpha = alpha;
  context.fillStyle = cssColor(color);
  context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  context.globalAlpha = 1;
  strokeInside(cssColor(MAP_MARK_RIM_COLOR), 0, RIM_WIDTH);
  strokeInside(cssColor(color), RIM_WIDTH, FRAME_WIDTH);
  if (label !== undefined) {
    // Laid flat, seen from a corner and from above: turned to face it, and made taller by what
    // the slant of the camera takes away.
    context.translate(TEXTURE_SIZE / 2, TEXTURE_SIZE / 2);
    context.rotate(-1.5 * BABYLON_AZIMUTH_STEP);
    context.scale(1, 1 / Math.sin(BABYLON_DIMETRIC_ELEVATION));
    context.font = LABEL_FONT;
    context.lineJoin = "round";
    context.lineWidth = LABEL_EDGE_WIDTH;
    context.strokeStyle = cssColor(MAP_MARK_LABEL_EDGE_COLOR);
    context.fillStyle = cssColor(MAP_MARK_LABEL_COLOR);
    const { width, actualBoundingBoxAscent, actualBoundingBoxDescent } = context.measureText(label);
    const baseline = (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2;
    context.strokeText(label, -width / 2, baseline);
    context.fillText(label, -width / 2, baseline);
  }
  texture.update();
}

/** Marks drawn flat on the ground, over any terrain. Used by the editor only, never by a battle. */
export function createMapMarks(scene: Scene, ground: MapMarkGround): MapMarks {
  let shown: { material: StandardMaterial; texture: DynamicTexture; meshes: Mesh[] }[] = [];
  let quarterTurns = 0;

  function clear(): void {
    for (const { material, texture, meshes } of shown) {
      for (const mesh of meshes) {
        mesh.dispose();
      }
      material.dispose();
      texture.dispose();
    }
    shown = [];
  }

  function layCells(cells: MapMark["cells"], material: StandardMaterial): Mesh {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (const { x, y } of cells) {
      const top = ground.topAt(x, y);
      const first = positions.length / 3;
      for (const corner of CORNERS) {
        positions.push(top.x + corner.x, top.y, top.z + corner.z);
        uvs.push(corner.u, corner.v);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const mesh = new Mesh("map_marks", scene);
    const data = new VertexData();
    data.positions = positions;
    data.uvs = uvs;
    data.indices = indices;
    data.applyToMesh(mesh);
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  }

  function show(marks: readonly MapMark[]): void {
    clear();
    for (const mark of marks) {
      if (mark.cells.length === 0) {
        continue;
      }
      const texture = new DynamicTexture("map_mark", TEXTURE_SIZE, scene, true);
      texture.hasAlpha = true;
      texture.wAng = -quarterTurns * BABYLON_AZIMUTH_STEP;
      drawCell(texture, mark);
      const material = new StandardMaterial("map_mark", scene);
      material.diffuseTexture = texture;
      material.useAlphaFromDiffuseTexture = true;
      material.transparencyMode = Material.MATERIAL_ALPHABLEND;
      material.emissiveColor = Color3.White();
      material.specularColor = Color3.Black();
      material.disableLighting = true;
      material.backFaceCulling = false;
      material.zOffset = BABYLON_TILE_HIGHLIGHT_Z_OFFSET;

      const liquid = mark.cells.filter(({ x, y }) => ground.isLiquidAt(x, y));
      const solid = mark.cells.filter(({ x, y }) => !ground.isLiquidAt(x, y));
      const meshes: Mesh[] = [];
      if (solid.length > 0) {
        meshes.push(layCells(solid, material));
      }
      if (liquid.length > 0) {
        // Above the see-through surface, which is drawn with the sprites.
        const mesh = layCells(liquid, material);
        mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
        mesh.alphaIndex = BABYLON_LIQUID_HIGHLIGHT_ALPHA_INDEX;
        meshes.push(mesh);
      }
      shown.push({ material, texture, meshes });
    }
  }

  return {
    show,
    faceCamera(azimuth) {
      const turns = Math.round((azimuth - BABYLON_CAMERA_AZIMUTH) / BABYLON_AZIMUTH_STEP);
      if (turns !== quarterTurns) {
        quarterTurns = turns;
        for (const { texture } of shown) {
          texture.wAng = -turns * BABYLON_AZIMUTH_STEP;
        }
      }
    },
    dispose: clear,
  };
}
