import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";
// Side effect: registers `enableEdgesRendering` on meshes.
import "@babylonjs/core/Rendering/edgesRenderer";
import type { VisualTerrainGroup } from "@pokemon-tactic/data";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_HEIGHT_SCALE,
  BABYLON_TILE_PREVIEW_ALPHA_INDEX,
} from "./babylon-constants.js";
import {
  MAP_GHOST_ALPHA,
  MAP_GHOST_BLOCKED_COLOR,
  MAP_GHOST_PLACE_COLOR,
  MAP_GHOST_REMOVE_COLOR,
  MAP_GHOST_TINT_ALPHA,
} from "./constants.js";
import { gridToWorldXZ, type TerrainMaterials } from "./terrain-extruder.js";

/** What a click would do, shown before the click: a box over some cells, heights in cubes. */
export interface MapGhost {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly depth: number;
  readonly bottom: number;
  readonly top: number;
  /** The look of the cube to come; none for a mere frame. */
  readonly texture: VisualTerrainGroup | null;
  readonly tone: "place" | "remove" | "blocked";
}

const TONE_COLOR: Readonly<Record<MapGhost["tone"], number>> = {
  place: MAP_GHOST_PLACE_COLOR,
  remove: MAP_GHOST_REMOVE_COLOR,
  blocked: MAP_GHOST_BLOCKED_COLOR,
};

/** Just enough bigger than a cube for its faces to win over the ones they cover. */
const GHOST_GROWTH = 0.02;
const GHOST_EDGE_WIDTH = 5;

export interface MapGhostView {
  show(ghost: MapGhost | null, mapWidth: number, mapHeight: number): void;
  dispose(): void;
}

export function createMapGhostView(scene: Scene, materials: TerrainMaterials): MapGhostView {
  const material = new StandardMaterial("map_ghost", scene);
  material.disableLighting = true;
  material.specularColor = Color3.Black();
  material.transparencyMode = Material.MATERIAL_ALPHABLEND;
  material.disableDepthWrite = true;

  const box = MeshBuilder.CreateBox("map_ghost", { size: 1 }, scene);
  box.material = material;
  box.isPickable = false;
  box.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
  box.alphaIndex = BABYLON_TILE_PREVIEW_ALPHA_INDEX;
  box.enableEdgesRendering();
  box.edgesWidth = GHOST_EDGE_WIDTH;
  box.setEnabled(false);

  return {
    show(ghost, mapWidth, mapHeight) {
      box.setEnabled(ghost !== null);
      if (ghost === null) {
        return;
      }
      const { x, y, width, depth, bottom, top, texture, tone } = ghost;
      const world = gridToWorldXZ(x + (width - 1) / 2, y + (depth - 1) / 2, mapWidth, mapHeight);
      const height = (top - bottom) * BABYLON_TILE_HEIGHT_SCALE;
      box.position.set(world.x, bottom * BABYLON_TILE_HEIGHT_SCALE + height / 2, world.z);
      box.scaling.set(depth + GHOST_GROWTH, height + GHOST_GROWTH, width + GHOST_GROWTH);
      const color = hexToColor3(TONE_COLOR[tone]);
      material.diffuseTexture =
        texture === null ? null : materials.topMaterial(texture).diffuseTexture;
      material.emissiveColor = color;
      material.alpha = texture === null ? MAP_GHOST_TINT_ALPHA : MAP_GHOST_ALPHA;
      box.edgesColor = Color4.FromColor3(color, 1);
    },
    dispose() {
      box.dispose();
      material.dispose();
    },
  };
}
