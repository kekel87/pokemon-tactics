import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Vector4 } from "@babylonjs/core/Maths/math.vector";
import { CreateBoxVertexData } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { CustomMap } from "@pokemon-tactic/data";
import { planVoxelFaces, TOP_FACE, type VoxelFace } from "@pokemon-tactic/view-core";
import {
  BABYLON_LIQUID_SURFACE_ALPHA_INDEX,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_HEIGHT_SCALE,
} from "./babylon-constants.js";
import { LIQUID_BOB_ATTRIBUTE } from "./shaders/liquid-shimmer-plugin.js";
import {
  animateLiquids,
  createTerrainMaterials,
  type ExtrudedTerrain,
  gridToWorldXZ,
  type TileMeshMetadata,
} from "./terrain-extruder.js";

const VERTICES_PER_FACE = 4;
const INDICES_PER_FACE = 6;

/** The very box Tiled maps are drawn with, so that both share winding, corners and texture axes. */
const BOX = CreateBoxVertexData({
  size: 1,
  wrap: true,
  faceUV: Array.from({ length: 6 }, () => new Vector4(0, 0, 1, 1)),
});

export interface VoxelTerrain extends ExtrudedTerrain {
  /** Redraws for a changed map, keeping textures and materials. */
  update(map: CustomMap): void;
}

/** The faces of one material, gathered into one mesh. */
class FaceBatch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly indices: number[] = [];
  /** Only for liquids: the box of a Tiled map bobs by a share of its height, at its top alone. */
  private readonly bobs: number[] = [];
  private readonly tiles: { x: number; y: number }[] = [];

  add(face: VoxelFace, map: CustomMap): void {
    const world = gridToWorldXZ(face.x, face.y, map.width, map.height);
    const bottom = face.bottom * BABYLON_TILE_HEIGHT_SCALE;
    const height = (face.top - face.bottom) * BABYLON_TILE_HEIGHT_SCALE;
    // One texture per world unit up a side, as on Tiled maps: a half cube keeps its pixel size.
    const isTop = face.face === TOP_FACE;
    const vFrom = isTop ? 0 : (face.bottom - face.textureBottom) * BABYLON_TILE_HEIGHT_SCALE;
    const vAlong = isTop ? 1 : height;

    const firstVertex = face.face * VERTICES_PER_FACE;
    const offset = this.positions.length / 3 - firstVertex;
    for (let vertex = firstVertex; vertex < firstVertex + VERTICES_PER_FACE; vertex++) {
      const at = (values: ArrayLike<number> | null | undefined, index: number): number =>
        values?.[index] ?? 0;
      this.positions.push(
        world.x + at(BOX.positions, vertex * 3),
        bottom + (at(BOX.positions, vertex * 3 + 1) + 0.5) * height,
        world.z + at(BOX.positions, vertex * 3 + 2),
      );
      if (face.material === "liquid") {
        this.bobs.push(at(BOX.positions, vertex * 3 + 1) > 0 ? height : 0);
      }
      this.normals.push(
        at(BOX.normals, vertex * 3),
        at(BOX.normals, vertex * 3 + 1),
        at(BOX.normals, vertex * 3 + 2),
      );
      this.uvs.push(at(BOX.uvs, vertex * 2), vFrom + at(BOX.uvs, vertex * 2 + 1) * vAlong);
    }
    const firstIndex = face.face * INDICES_PER_FACE;
    for (let index = firstIndex; index < firstIndex + INDICES_PER_FACE; index++) {
      this.indices.push(offset + (BOX.indices?.[index] ?? 0));
    }
    this.tiles.push({ x: face.x, y: face.y });
  }

  toMesh(name: string, scene: Scene): Mesh {
    const mesh = new Mesh(name, scene);
    const data = new VertexData();
    data.positions = this.positions;
    data.normals = this.normals;
    data.uvs = this.uvs;
    data.indices = this.indices;
    data.applyToMesh(mesh);
    if (this.bobs.length > 0) {
      mesh.setVerticesData(LIQUID_BOB_ATTRIBUTE, this.bobs, false, 1);
    }
    mesh.metadata = { tileOfQuad: this.tiles } satisfies TileMeshMetadata;
    return mesh;
  }
}

/**
 * Draws a map of the editor block by block, each cube with its own texture. One mesh per material
 * holding only the faces that can be seen, rebuilt whole on every change: fewer draws than one
 * instance per cube, and no wall left between two cells of a pool.
 */
export function createVoxelTerrain(scene: Scene, map: CustomMap): VoxelTerrain {
  const root = new TransformNode("terrain", scene);
  const materials = createTerrainMaterials(scene, true);
  const stopLiquids = animateLiquids(scene, materials);
  let meshes: Mesh[] = [];

  function materialOf({ material, group }: VoxelFace): StandardMaterial {
    switch (material) {
      case "top":
        return materials.topMaterial(group);
      case "side":
        return materials.sideMaterial(group);
      case "liquid":
        return materials.waterMaterial(group);
    }
  }

  function update(next: CustomMap): void {
    for (const mesh of meshes) {
      mesh.dispose();
    }
    const batches = new Map<string, { face: VoxelFace; batch: FaceBatch }>();
    for (const face of planVoxelFaces(next)) {
      const key = `voxels_${face.material}_${face.group}`;
      const entry = batches.get(key) ?? { face, batch: new FaceBatch() };
      batches.set(key, entry);
      entry.batch.add(face, next);
    }
    meshes = [...batches].map(([name, { face, batch }]) => {
      const mesh = batch.toMesh(name, scene);
      mesh.material = materialOf(face);
      mesh.parent = root;
      if (face.material === "liquid") {
        // Same layer as the liquids of Tiled maps: over a submerged sprite.
        mesh.alphaIndex = BABYLON_LIQUID_SURFACE_ALPHA_INDEX;
        mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
      }
      mesh.freezeWorldMatrix();
      return mesh;
    });
  }

  update(map);
  return {
    root,
    worldWidth: map.width,
    worldDepth: map.height,
    update,
    dispose: () => {
      stopLiquids();
      root.dispose(false, true);
      materials.dispose();
    },
  };
}
