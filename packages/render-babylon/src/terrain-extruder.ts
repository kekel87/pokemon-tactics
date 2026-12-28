import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector";
import { CreateBoxVertexData } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { MapDefinition } from "@pokemon-tactic/core";
import type { GroundLook } from "@pokemon-tactic/render-ports";
import {
  isBottomless,
  isPlayable,
  type LoadedTiledMap,
  planTerrainFaces,
  gridToWorldXZ as sharedGridToWorldXZ,
  tileBodyHeight as sharedTileBodyHeight,
  tileTopCenter as sharedTileTopCenter,
  type TerrainFace,
  type TerrainPiles,
  TOP_FACE,
  type VisualTerrainGroup,
} from "@pokemon-tactic/view-core";
import {
  BABYLON_LIQUID_ALPHA_BY_GROUP,
  BABYLON_LIQUID_SHIMMER_BY_GROUP,
  BABYLON_LIQUID_SURFACE_ALPHA_INDEX,
  BABYLON_LIQUID_WATER_ALPHA,
  BABYLON_SCENERY_COLD_SHADE,
  BABYLON_SCENERY_GROUND_SHADE,
  BABYLON_SIDE_DARKEN,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_CENTER_MARKER_COLOR,
  BABYLON_TILE_GRID_COLOR,
  BABYLON_TILE_GRID_Z_OFFSET,
  BABYLON_TILE_HEIGHT_SCALE,
  BABYLON_TILE_MIN_HEIGHT,
} from "./babylon-constants.js";
import {
  GROUND_CORNER_ATTRIBUTE,
  GROUND_EDGE_ATTRIBUTE,
  GroundLookPlugin,
} from "./shaders/ground-look-plugin.js";
import { LIQUID_BOB_ATTRIBUTE, LiquidShimmerPlugin } from "./shaders/liquid-shimmer-plugin.js";

/** Base URL of the flat top-down PMD terrain textures (one per visual group). */
const TERRAIN_TEXTURE_BASE = "assets/tilesets/terrain-3d";

/** Visual groups that ship a dedicated side/wall texture; others reuse a darkened top. */
const DISTINCT_SIDE_GROUPS: ReadonlySet<VisualTerrainGroup> = new Set<VisualTerrainGroup>([
  "herbe",
  "tall_grass",
  "sable",
  "snow",
  "water",
  "dry_grass",
]);

/** The file of one picture of a ground. */
const topName = (group: VisualTerrainGroup, variant: number): string =>
  variant === 0 ? `${group}-top` : `${group}-top-${variant}`;

/** What a terrain mesh carries to decode a pick back to the grid: the tile of each of its quads. */
export interface TileMeshMetadata {
  /** Null for the ground of the scenery, which is no tile. */
  readonly tileOfQuad: readonly ({ readonly x: number; readonly y: number } | null)[];
}

export interface ExtrudedTerrain {
  readonly root: TransformNode;
  readonly worldWidth: number;
  readonly worldDepth: number;
  /** Redraws for a changed map, keeping textures and materials. */
  update(loaded: TerrainPiles): void;
  setLook(look: GroundLook | null): void;
  /** Resolves once the ground can be drawn: its pictures there, its shaders compiled. */
  whenDrawable(): Promise<void>;
  /** Disposes the terrain root and all its meshes/materials/textures. */
  dispose(): void;
}

// Babylon is left-handed; bind the shared view geometry to that handedness + the
// Babylon tile-height constants so every call site stays a plain (gridX, gridY) call.

/** World-space height of a tile body (Babylon binding of the shared view geometry). */
export function tileBodyHeight(tileHeight: number): number {
  return sharedTileBodyHeight(tileHeight, BABYLON_TILE_MIN_HEIGHT, BABYLON_TILE_HEIGHT_SCALE);
}

/** Grid (col, row) → world XZ, matching the 2D iso orientation (left-handed binding). */
export function gridToWorldXZ(
  gridX: number,
  gridY: number,
  mapWidth: number,
  mapHeight: number,
): { x: number; z: number } {
  return sharedGridToWorldXZ(gridX, gridY, mapWidth, mapHeight, "left-handed");
}

/** World-space centre of the TOP face of a tile, in the centred terrain frame. */
export function tileTopCenter(
  gridX: number,
  gridY: number,
  tileHeight: number,
  mapWidth: number,
  mapHeight: number,
): { x: number; y: number; z: number } {
  return sharedTileTopCenter(
    gridX,
    gridY,
    tileHeight,
    mapWidth,
    mapHeight,
    "left-handed",
    BABYLON_TILE_MIN_HEIGHT,
    BABYLON_TILE_HEIGHT_SCALE,
  );
}

/**
 * Per-terrain flat textures applied to the 3D tiles. The top face uses the
 * top-down PMD texture; sides use the matching wall texture, or a darkened copy
 * of the top texture when no dedicated wall exists. Materials/textures are
 * cached per terrain type so a map allocates at most one pair per terrain.
 */
export function createTerrainMaterials(scene: Scene) {
  const textures: Texture[] = [];
  const topByName = new Map<string, StandardMaterial>();
  const sideByGroup = new Map<VisualTerrainGroup, StandardMaterial>();
  const waterByName = new Map<string, StandardMaterial>();
  // Animated glow/ripple plugins on the liquid surface materials; the scene advances their
  // `time` each frame (see `extrudeTerrain`). Disposed with their host material.
  const shimmerPlugins: LiquidShimmerPlugin[] = [];
  const lookPlugins: GroundLookPlugin[] = [];
  let look: GroundLook | null = null;

  function addLook(
    material: StandardMaterial,
    texture: Texture,
    kind: "top" | "side" | "liquid",
  ): void {
    const plugin = new GroundLookPlugin(material, texture, kind);
    plugin.setLook(look);
    lookPlugins.push(plugin);
  }

  function setLook(next: GroundLook | null): void {
    look = next;
    for (const plugin of lookPlugins) {
      plugin.setLook(next);
    }
  }

  function loadTexture(url: string): Texture {
    const texture = new Texture(url, scene, true, true, Texture.NEAREST_SAMPLINGMODE);
    texture.hasAlpha = true;
    // WRAP so the side texture tiles vertically per world unit (set via faceUV)
    // instead of stretching over a tall/half tile.
    texture.wrapU = Texture.WRAP_ADDRESSMODE;
    texture.wrapV = Texture.WRAP_ADDRESSMODE;
    textures.push(texture);
    return texture;
  }

  function topMaterial(group: VisualTerrainGroup, variant = 0): StandardMaterial {
    const name = topName(group, variant);
    const cached = topByName.get(name);
    if (cached) {
      return cached;
    }
    const material = new StandardMaterial(`top_${name}`, scene);
    const texture = loadTexture(`${TERRAIN_TEXTURE_BASE}/${name}.png`);
    material.diffuseTexture = texture;
    addLook(material, texture, "top");
    material.emissiveColor = new Color3(1, 1, 1);
    material.disableLighting = true;
    material.specularColor = new Color3(0, 0, 0);
    topByName.set(name, material);
    return material;
  }

  function sideMaterial(group: VisualTerrainGroup): StandardMaterial {
    const cached = sideByGroup.get(group);
    if (cached) {
      return cached;
    }
    const hasOwnSide = DISTINCT_SIDE_GROUPS.has(group);
    const url = hasOwnSide
      ? `${TERRAIN_TEXTURE_BASE}/${group}-side.png`
      : `${TERRAIN_TEXTURE_BASE}/${group}-top.png`;
    const material = new StandardMaterial(`side_${group}`, scene);
    const texture = loadTexture(url);
    material.diffuseTexture = texture;
    addLook(material, texture, "side");
    // Dedicated wall = full brightness; reused top = darkened to read as a flank.
    const shade = hasOwnSide ? 1 : BABYLON_SIDE_DARKEN;
    material.emissiveColor = new Color3(shade, shade, shade);
    material.disableLighting = true;
    material.specularColor = new Color3(0, 0, 0);
    sideByGroup.set(group, material);
    return material;
  }

  /**
   * Translucent surface material for a walkable liquid (plan 166): the group's top
   * texture drawn alpha-blended so the sand floor + submerged walls show through.
   * `disableDepthWrite` keeps it from occluding sprites/terrain drawn after it; the
   * depth *test* stays on so taller terrain in front still hides it. Mirrors the
   * translucent pattern already in `babylon-field-terrains.ts`.
   */
  function waterMaterial(group: VisualTerrainGroup, variant = 0): StandardMaterial {
    const name = topName(group, variant);
    const cached = waterByName.get(name);
    if (cached) {
      return cached;
    }
    const material = new StandardMaterial(`water_${name}`, scene);
    const texture = loadTexture(`${TERRAIN_TEXTURE_BASE}/${name}.png`);
    material.diffuseTexture = texture;
    addLook(material, texture, "liquid");
    material.emissiveColor = new Color3(1, 1, 1);
    material.disableLighting = true;
    material.specularColor = new Color3(0, 0, 0);
    material.transparencyMode = Material.MATERIAL_ALPHABLEND;
    material.alpha = BABYLON_LIQUID_ALPHA_BY_GROUP[group] ?? BABYLON_LIQUID_WATER_ALPHA;
    material.disableDepthWrite = true;
    const shimmer = BABYLON_LIQUID_SHIMMER_BY_GROUP[group];
    if (shimmer) {
      shimmerPlugins.push(new LiquidShimmerPlugin(material, shimmer));
    }
    waterByName.set(name, material);
    return material;
  }

  function dispose(): void {
    for (const texture of textures) {
      texture.dispose();
    }
    for (const material of topByName.values()) {
      material.dispose();
    }
    for (const material of sideByGroup.values()) {
      material.dispose();
    }
    for (const material of waterByName.values()) {
      material.dispose();
    }
  }

  return { topMaterial, sideMaterial, waterMaterial, shimmerPlugins, setLook, dispose };
}

export type TerrainMaterials = ReturnType<typeof createTerrainMaterials>;

/**
 * Drives the liquid surface glow/ripple: advances the clock of every shimmer plugin once per frame.
 * Returns what stops it.
 */
export function animateLiquids(scene: Scene, materials: TerrainMaterials): () => void {
  let elapsedSeconds = 0;
  const observer = scene.onBeforeRenderObservable.add(() => {
    elapsedSeconds += scene.getEngine().getDeltaTime() / 1000;
    for (const plugin of materials.shimmerPlugins) {
      plugin.time = elapsedSeconds;
    }
  });
  return () => scene.onBeforeRenderObservable.remove(observer);
}

const VERTICES_PER_FACE = 4;
const INDICES_PER_FACE = 6;

/** The faces of the ground are those of this box: its winding, corners and texture axes. */
const BOX = CreateBoxVertexData({
  size: 1,
  wrap: true,
  faceUV: Array.from({ length: 6 }, () => new Vector4(0, 0, 1, 1)),
});

/** Which way each side of the top face looks (u = 0, u = 1, v = 0, v = 1), in the world. */
const EDGE_WAYS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
].map(([axis = 0, end = 0]) => {
  const way: [number, number] = [0, 0];
  for (let corner = 0; corner < VERTICES_PER_FACE; corner++) {
    const vertex = TOP_FACE * VERTICES_PER_FACE + corner;
    if (Math.round(BOX.uvs?.[vertex * 2 + axis] ?? 0) === end) {
      way[0] += BOX.positions?.[vertex * 3] ?? 0;
      way[1] += BOX.positions?.[vertex * 3 + 2] ?? 0;
    }
  }
  return [Math.round(way[0]), Math.round(way[1])] as const;
});

const CORNER_WAYS = EDGE_WAYS.slice(2).flatMap(([vx, vz]) =>
  EDGE_WAYS.slice(0, 2).map(([ux, uz]) => [ux + vx, uz + vz] as const),
);

const UNSHADED = [1, 1, 1] as const;
const COLD_GROUPS: ReadonlySet<string> = new Set(["snow", "packed_snow", "ice"]);

/** The faces of one material, gathered into one mesh. */
class FaceBatch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly indices: number[] = [];
  /** Only for liquids, see `LIQUID_BOB_ATTRIBUTE`. */
  private readonly bobs: number[] = [];
  private readonly colors: number[] = [];
  private readonly edges: number[] = [];
  private readonly corners: number[] = [];
  private readonly tiles: TileMeshMetadata["tileOfQuad"][number][] = [];

  add(
    face: TerrainFace,
    map: MapDefinition,
    isPlayable: boolean,
    edgeTowards: (x: number, z: number) => number,
  ): void {
    const world = gridToWorldXZ(face.x, face.y, map.width, map.height);
    const bottom = face.bottom * BABYLON_TILE_HEIGHT_SCALE;
    const height = (face.top - face.bottom) * BABYLON_TILE_HEIGHT_SCALE;
    // One texture per world unit up a side: a half cube keeps its pixel size.
    const isTop = face.face === TOP_FACE;
    const vFrom = isTop ? 0 : (face.bottom - face.textureBottom) * BABYLON_TILE_HEIGHT_SCALE;
    const vAlong = isTop ? 1 : height;

    const shade = isPlayable
      ? UNSHADED
      : COLD_GROUPS.has(face.group)
        ? BABYLON_SCENERY_COLD_SHADE
        : BABYLON_SCENERY_GROUND_SHADE;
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
      this.colors.push(...shade, 1);
      this.uvs.push(at(BOX.uvs, vertex * 2), vFrom + at(BOX.uvs, vertex * 2 + 1) * vAlong);
    }
    if (face.material === "top") {
      const sides = EDGE_WAYS.map(([x, z]) => edgeTowards(x, z));
      const corners = CORNER_WAYS.map(([x, z]) => edgeTowards(x, z));
      for (let vertex = 0; vertex < VERTICES_PER_FACE; vertex++) {
        this.edges.push(...sides);
        this.corners.push(...corners);
      }
    }
    const firstIndex = face.face * INDICES_PER_FACE;
    for (let index = firstIndex; index < firstIndex + INDICES_PER_FACE; index++) {
      this.indices.push(offset + (BOX.indices?.[index] ?? 0));
    }
    this.tiles.push(isPlayable ? { x: face.x, y: face.y } : null);
  }

  toMesh(name: string, scene: Scene): Mesh {
    const mesh = new Mesh(name, scene);
    const data = new VertexData();
    data.positions = this.positions;
    data.normals = this.normals;
    data.uvs = this.uvs;
    data.indices = this.indices;
    if (this.tiles.includes(null)) {
      data.colors = this.colors;
    }
    data.applyToMesh(mesh);
    if (this.bobs.length > 0) {
      mesh.setVerticesData(LIQUID_BOB_ATTRIBUTE, this.bobs, false, 1);
    }
    if (this.edges.length > 0) {
      mesh.setVerticesData(GROUND_EDGE_ATTRIBUTE, this.edges, false, 4);
      mesh.setVerticesData(GROUND_CORNER_ATTRIBUTE, this.corners, false, 4);
    }
    mesh.metadata = { tileOfQuad: this.tiles } satisfies TileMeshMetadata;
    return mesh;
  }
}

/**
 * Draws the ground of a map, from Tiled or from the game's editor. One mesh per material holding
 * only the faces that can be seen: a dozen draws for a whole map, fewer than with one instance per
 * cube, and no wall left between two cells of a pool.
 */
export function extrudeTerrain(scene: Scene, loaded: TerrainPiles): ExtrudedTerrain {
  const root = new TransformNode("terrain", scene);
  const materials = createTerrainMaterials(scene);
  const stopLiquids = animateLiquids(scene, materials);
  let meshes: Mesh[] = [];

  function materialOf({ material, group, variant }: TerrainFace): StandardMaterial | null {
    switch (material) {
      case "top":
        return materials.topMaterial(group, variant);
      case "side":
        return materials.sideMaterial(group);
      case "liquid":
        return materials.waterMaterial(group, variant);
      case "aim":
        return null;
    }
  }

  function update(next: TerrainPiles): void {
    for (const mesh of meshes) {
      mesh.dispose();
    }
    const batches = new Map<string, { face: TerrainFace; batch: FaceBatch }>();
    const faces = planTerrainFaces(next);
    const topAt = new Map<string, number>();
    for (const { material, x, y, top } of faces) {
      if (material === "top") {
        const key = `${x},${y}`;
        topAt.set(key, Math.max(top, topAt.get(key) ?? top));
      }
    }
    const edgeOf = (face: TerrainFace, wayX: number, wayZ: number): number => {
      // The grid runs along Z for x and along X for y.
      const beyond = topAt.get(`${face.x + wayZ},${face.y + wayX}`);
      return beyond === undefined || beyond < face.top ? 1 : beyond > face.top ? -1 : 0;
    };
    for (const face of faces) {
      const look = face.variant === 0 ? face.group : `${face.group}_${face.variant}`;
      const key = `terrain_${face.material}_${look}`;
      const entry = batches.get(key) ?? { face, batch: new FaceBatch() };
      batches.set(key, entry);
      entry.batch.add(face, next.map, isPlayable(next, face.x, face.y), (x, z) =>
        edgeOf(face, x, z),
      );
    }
    meshes = [...batches].map(([name, { face, batch }]) => {
      const mesh = batch.toMesh(name, scene);
      mesh.material = materialOf(face);
      mesh.parent = root;
      mesh.isVisible = face.material !== "aim";
      if (face.material === "liquid") {
        // Drawn in the sprite group, after the billboards: a submerged sprite is seen THROUGH the
        // liquid. Depth stays shared, so terrain in front still hides it.
        mesh.alphaIndex = BABYLON_LIQUID_SURFACE_ALPHA_INDEX;
        mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
        // Aiming goes through shallow water, to the bed below; deep water and lava have none.
        mesh.isPickable = isBottomless(face.group);
      }
      mesh.freezeWorldMatrix();
      return mesh;
    });
  }

  update(loaded);
  return {
    root,
    worldWidth: loaded.map.width,
    worldDepth: loaded.map.height,
    update,
    setLook: materials.setLook,
    whenDrawable: () =>
      Promise.all(
        meshes.map((mesh) =>
          mesh.isVisible ? mesh.material?.forceCompilationAsync(mesh) : undefined,
        ),
      ).then(() => undefined),
    dispose: () => {
      stopLiquids();
      root.dispose(false, true);
      materials.dispose();
    },
  };
}

/**
 * Debug helper: a small marker at the centre of every tile top, to verify sprite
 * placement / picking alignment. Returns a root node (toggle via `setEnabled`).
 */
export function createTileCenterMarkers(scene: Scene, loaded: LoadedTiledMap): TransformNode {
  const { map, visualTiles } = loaded;
  const { width, height } = map;
  const root = new TransformNode("tile_center_markers", scene);

  const material = new StandardMaterial("tile_center_marker_mat", scene);
  material.emissiveColor = new Color3(
    BABYLON_TILE_CENTER_MARKER_COLOR.r,
    BABYLON_TILE_CENTER_MARKER_COLOR.g,
    BABYLON_TILE_CENTER_MARKER_COLOR.b,
  );
  material.disableLighting = true;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = visualTiles[y]?.[x];
      if (!tile) {
        continue;
      }
      const center = tileTopCenter(x, y, tile.height, width, height);
      const marker = MeshBuilder.CreateBox(`center_${x}_${y}`, { size: 0.12 }, scene);
      marker.scaling.set(1, 0.05, 1);
      marker.position.set(center.x, center.y + 0.03, center.z);
      marker.material = material;
      marker.isPickable = false;
      marker.parent = root;
    }
  }

  return root;
}

/**
 * Debug helper: a wireframe outline of every tile's top face, to read the grid
 * and judge how sprites sit on the tiles. Returns a LinesMesh (toggle via
 * `setEnabled`).
 */
export function createTileGrid(
  scene: Scene,
  loaded: LoadedTiledMap,
  material: Material | null = null,
): LinesMesh {
  const { map, visualTiles } = loaded;
  const { width, height } = map;
  const lines: Vector3[][] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = visualTiles[y]?.[x];
      if (!tile || tile.isOutside === true) {
        continue;
      }
      const center = tileTopCenter(x, y, tile.height, width, height);
      const top = center.y + BABYLON_TILE_GRID_Z_OFFSET; // lift off the top face to avoid z-fighting
      const minX = center.x - 0.5;
      const maxX = center.x + 0.5;
      const minZ = center.z - 0.5;
      const maxZ = center.z + 0.5;
      lines.push([
        new Vector3(minX, top, minZ),
        new Vector3(maxX, top, minZ),
        new Vector3(maxX, top, maxZ),
        new Vector3(minX, top, maxZ),
        new Vector3(minX, top, minZ),
      ]);
    }
  }

  const grid = MeshBuilder.CreateLineSystem(
    "tile_grid",
    { lines, ...(material === null ? {} : { material }) },
    scene,
  );
  grid.color = new Color3(
    BABYLON_TILE_GRID_COLOR.r,
    BABYLON_TILE_GRID_COLOR.g,
    BABYLON_TILE_GRID_COLOR.b,
  );
  grid.isPickable = false;
  return grid;
}
