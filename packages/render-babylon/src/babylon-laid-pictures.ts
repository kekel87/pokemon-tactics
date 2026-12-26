import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
import { Color3, type Color4 } from "@babylonjs/core/Maths/math.color";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import {
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_HIGHLIGHT_Z_OFFSET,
} from "./babylon-constants.js";

/** A picture lying on the ground this frame. */
export interface LaidPicture {
  center: Vector3;
  /** Half its side, in world units. */
  half: number;
  tint: Color4;
  /** Its corner and size in the sheet, in 0..1. */
  cell: { u: number; v: number; width: number; height: number };
}

type GroundPoint = Pick<Vector3, "x" | "y" | "z">;

/** What one tile shows of a picture: a level rectangle, and the part of the picture on it (0..1). */
interface LaidPiece {
  y: number;
  x: readonly [number, number];
  z: readonly [number, number];
  across: readonly [number, number];
  along: readonly [number, number];
}

/** Cuts a square laid at `center` into what falls on each tile, at that tile's own height. */
export function cutOnTiles(
  center: GroundPoint,
  half: number,
  tileTops: readonly GroundPoint[],
): LaidPiece[] {
  const pieces: LaidPiece[] = [];
  const share = (position: number, middle: number): number =>
    (position - middle + half) / (2 * half);
  for (const top of tileTops) {
    const x = [
      Math.max(top.x - 0.5, center.x - half),
      Math.min(top.x + 0.5, center.x + half),
    ] as const;
    const z = [
      Math.max(top.z - 0.5, center.z - half),
      Math.min(top.z + 0.5, center.z + half),
    ] as const;
    if (x[0] < x[1] && z[0] < z[1]) {
      pieces.push({
        y: top.y,
        x,
        z,
        across: [share(x[0], center.x), share(x[1], center.x)],
        along: [share(z[0], center.z), share(z[1], center.z)],
      });
    }
  }
  return pieces;
}

export interface LaidPictures {
  /** Replace what lies on the ground. */
  show(pictures: readonly LaidPicture[]): void;
  dispose(): void;
}

/**
 * Pictures lying on the terrain (a ring leaving someone's feet), cut tile by tile so they follow its
 * heights and stop at the edge of the map. A sprite facing the camera cannot: its lower half dips
 * under the ground it is meant to lie on, and the depth test hides it.
 */
export function createLaidPictures(
  scene: Scene,
  texture: BaseTexture,
  tileTops: readonly GroundPoint[],
): LaidPictures {
  const material = new StandardMaterial("laid_pictures_mat", scene);
  texture.hasAlpha = true;
  material.diffuseTexture = texture;
  material.emissiveColor = new Color3(1, 1, 1);
  material.disableLighting = true;
  material.useAlphaFromDiffuseTexture = true;
  material.backFaceCulling = false;
  material.transparencyMode = Material.MATERIAL_ALPHABLEND;
  material.disableDepthWrite = true;
  // Wins the depth tie with the tile tops it lies flush on.
  material.zOffset = BABYLON_TILE_HIGHLIGHT_Z_OFFSET;
  const mesh = new Mesh("laid_pictures", scene);
  mesh.material = material;
  mesh.isPickable = false;
  mesh.hasVertexAlpha = true;
  // With the sprites, so that it shows over a liquid's surface and behind whoever stands on it.
  mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.setEnabled(false);

  return {
    show: (pictures) => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const colors: number[] = [];
      const indices: number[] = [];
      for (const { center, half, tint, cell } of pictures) {
        for (const { x, y, z, across, along } of cutOnTiles(center, half, tileTops)) {
          const first = positions.length / 3;
          for (const [side, end] of [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ] as const) {
            positions.push(x[side], y, z[end]);
            uvs.push(cell.u + across[side] * cell.width, cell.v + along[end] * cell.height);
            colors.push(tint.r, tint.g, tint.b, tint.a);
          }
          indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
        }
      }
      mesh.setEnabled(indices.length > 0);
      if (indices.length === 0) {
        return;
      }
      const data = new VertexData();
      data.positions = positions;
      data.uvs = uvs;
      data.colors = colors;
      data.indices = indices;
      data.applyToMesh(mesh, true);
    },
    dispose: () => {
      mesh.dispose();
      // The sheet belongs to the effects' sprite manager.
      material.dispose(false, false);
    },
  };
}
