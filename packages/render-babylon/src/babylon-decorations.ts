import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { loadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { type Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Observer } from "@babylonjs/core/Misc/observable";
import type { Scene } from "@babylonjs/core/scene";
import {
  DecorationKind,
  type DecorationObject,
  isPropKind,
  type PropKind,
  propNameOf,
} from "@pokemon-tactic/data";
import {
  type DecorationPlacement,
  groundHeightAt,
  hasMovingParts,
  hidesMapFrom,
  isPlayable,
  type LoadedTiledMap,
  planDecorations,
  voxelWorldSize,
} from "@pokemon-tactic/view-core";
// Side-effect: Mesh.createInstance.
import "@babylonjs/core/Meshes/instancedMesh";
// Side-effect: registers the glTF 2.0 loader used by loadAssetContainerAsync.
import "@babylonjs/loaders/glTF/2.0";
import {
  BABYLON_CAMERA_AZIMUTH,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_HEIGHT_SCALE,
} from "./babylon-constants.js";
import type { Crowd, CrowdSeat } from "./babylon-crowd.js";
import type { TileHeightLookup } from "./babylon-tile-highlights.js";
import type { SmokeFrom } from "./board-ambience.js";
import { readPackedProp } from "./prop-packs.js";
import { SCENERY_INK_LAYER, VISIBLE_LAYERS } from "./scenery-ink.js";
import { DecorationWindPlugin } from "./shaders/decoration-wind-plugin.js";
import { MovingPartsPlugin } from "./shaders/moving-parts-plugin.js";
import { SceneryInkPlugin } from "./shaders/scenery-ink-plugin.js";
import { gridToWorldXZ, tileTopCenter } from "./terrain-extruder.js";

/**
 * Voxel GLB basename per decoration kind, in `public/assets/decorations/`. Kept in the voxel tool's
 * native export naming (matches the `.gox` sources; human decision — avoids renaming on re-export).
 * 1 voxel per glTF unit → scaled to 1 voxel = 1 sprite pixel like the hazards (plan 131).
 */
const DECORATION_MODEL_FILE: Readonly<Record<DecorationKind, string>> = {
  [DecorationKind.TallGrass]: "tall_grass",
  [DecorationKind.Rock1]: "rock-1x1x1",
  [DecorationKind.Rock2x2]: "rock-2x2x2",
  [DecorationKind.Tree]: "tree",
  [DecorationKind.Stump]: "stump",
  [DecorationKind.Fence]: "fence",
  [DecorationKind.MossyRock]: "mossy-rock",
  [DecorationKind.Crate]: "crate",
};
const DECORATION_MODEL_BASE = "assets/decorations";

type ModelKind = DecorationKind | PropKind;

const decorationModelUrl = (kind: ModelKind): string =>
  isPropKind(kind)
    ? `${DECORATION_MODEL_BASE}/props/${propNameOf(kind)}.glb`
    : `${DECORATION_MODEL_BASE}/${DECORATION_MODEL_FILE[kind]}.glb`;

/**
 * Idle wind for the tree foliage + tall-grass (FFTA "alive" feel). Applied as a GPU vertex
 * displacement weighted by height (`DecorationWindPlugin`): the base is pinned (weight 0 → trunk,
 * roots and grass foot stay planted, nothing dips under the map) and the sway ramps to full at the
 * top, so only the canopy/blades move. A per-vertex spatial phase (from world XZ) makes a field ripple
 * instead of moving as one block. Rocks get no plugin (inert). Amplitudes are the world-unit horizontal
 * throw of the very top at full lean — tree gentle, grass springier.
 */
export const WIND_PERIOD_MS = 2600;
const TREE_WIND_AMPLITUDE = 0.035;
const GRASS_WIND_AMPLITUDE = 0.07;

/** In blocks: what is thinner and does not stand in the way is a floor. */
const THICKEST_FLOOR = 0.1;

/** A model no thicker than that, in voxels, is painted on the ground rather than standing on it. */
const MARKING_VOXELS = 2.01;

/** How long the scenery takes to get out of the way of the camera, or to come back. */
const SCENERY_FOLD_MS = 260;
/** World units it sinks meanwhile: flat on the ground, a stand would shimmer, then pop out at once. */
const FOLDED_DEPTH = 0.5 * BABYLON_TILE_HEIGHT_SCALE;

/** An object around the map, folded into the ground while it would hide some of its cells. */
interface SceneryPiece {
  readonly mesh: AbstractMesh;
  readonly groundY: number;
  readonly lift: number;
  /** For each quarter turn of the camera, whether it stands in the way. */
  readonly isInTheWay: readonly boolean[];
  raised: number;
}

interface DecorationTemplate {
  readonly mesh: Mesh;
  readonly faces: ModelFaces;
  readonly isMarking: boolean;
  readonly seats: readonly CrowdSeat[];
  readonly chimneys: readonly Vector3[];
  /** World-unit lift so the model's floor lands on the tile top (`-boundingBox.min.y`). */
  readonly lift: number;
  /**
   * Rendered mesh height expressed in TILE-HEIGHT units (block units) — the cursor/flyer surface the
   * decoration adds on top of a footprint cell. `surfaceHeightAt` adds this to the raw ground height
   * (also block units) before `tileTopCenter` scales the sum, so the mesh's world height is divided
   * back out by `TILE_HEIGHT_SCALE` here to land the cursor exactly on the visible top.
   */
  readonly blockHeight: number;
}

export interface Decorations {
  /**
   * Height in tile units a rock/tree adds on top of a footprint cell, so the
   * cursor rests on the decoration's top instead of clipping through it (0 for
   * free cells and tall-grass, which units stand in).
   */
  decorationHeightAt(x: number, y: number): number;
  /** Lays the decorations of a changed map, keeping the models already loaded. */
  update(loaded: LoadedTiledMap): void;
  /** Folds the scenery that would hide the map from there. Once per frame. */
  faceCamera(azimuth: number, deltaMs: number): void;
  /** Hands the objects over to `SceneryInk`, or takes them back. Tall grass stays with the sprites. */
  setInked(isInked: boolean): void;
  /** Stands everything up with all its faces, for an eye that is not the camera, until told to go back. */
  showWhole(isWhole: boolean): void;
  /** Goes up each time an object comes or goes: a drawing kept from before is then out of date. */
  readonly revision: number;
  /** Resolves once the decorations asked for so far stand on the map. */
  whenLaid(): Promise<void>;
  dispose(): void;
}

/**
 * Static voxel decoration meshes (rocks/trees + auto-placed tall-grass) resting on the tile top —
 * same pipeline as the entry-hazard props (plan 131): each GLB is loaded once, and the copies turned
 * the same way are drawn in one go, with only the faces that side of the camera sees. They occlude via the real depth buffer in
 * rendering group 0 (terrain group), so a Pokémon behind a rock/tree is hidden like the terrain hides
 * it. Décision #475 (billboards 2D) remplacée par le voxel (re-modélisation Goxel). Pure map data.
 */
export function createDecorations(
  scene: Scene,
  loadedMap: LoadedTiledMap,
  heightAt: TileHeightLookup,
  crowd: Crowd,
  smokeFrom?: SmokeFrom,
): Decorations {
  const root = new TransformNode("decorations", scene);
  let revision = 0;
  const templates = new Map<ModelKind, Promise<DecorationTemplate | null>>();
  /** What the copies are drawn from: one mesh per model, way it is turned and rendering group. */
  const sources = new Map<string, DecorationSource>();
  /** The side the camera rests on; null while it turns. */
  let restingQuarter: number | null = null;
  /** One mesh per decoration, by model and position: a change of the map leaves the others alone. */
  let instances = new Map<string, AbstractMesh>();
  let scenery: SceneryPiece[] = [];
  const windPlugins: DecorationWindPlugin[] = [];
  // Rendered top (world units above the tile) per footprint cell so the cursor rests on the art and
  // flyers rise onto it. Filled once the templates load (their bounding box gives the true height).
  const obstacleHeightByCell = new Map<string, number>();
  const inkPlugins: SceneryInkPlugin[] = [];
  /** Paint on the ground (a pitch, a mat): no line goes around it. */
  const markings = new WeakSet<AbstractMesh>();
  let isInked = false;
  let disposed = false;
  let latestUpdate = 0;
  let laid: Promise<void> = Promise.resolve();

  /** Two objects can share a cell, a barrel on the boards of a pontoon: the higher one counts. */
  function raiseSurface(x: number, y: number, height: number): void {
    const key = `${x},${y}`;
    obstacleHeightByCell.set(key, Math.max(height, obstacleHeightByCell.get(key) ?? 0));
  }

  function sourceOf({ mesh, faces }: DecorationTemplate, turns: number, isGrass: boolean): Mesh {
    const key = `${mesh.name}_${turns}${isGrass ? "_grass" : ""}`;
    const known = sources.get(key);
    if (known !== undefined) {
      return known.mesh;
    }
    const source = mesh.clone(`source_${key}`);
    source.setEnabled(false);
    // Rocks/trees: group 0 (with the terrain) — they occlude via the real depth buffer, so a Pokémon
    // behind one is hidden like the terrain hides it, and its silhouette (group 1, depth-tested vs the
    // terrain group) IS revealed through it (intentional, matches terrain). Tall-grass: the SPRITE
    // group (2) instead — units stand IN it, so it must NOT feed the silhouette pass (else a unit in
    // the grass shows an X-ray silhouette through the blades). It still occludes the lower body,
    // depth-sorted with the sprites. A different group clears the depth buffer, hence exactly these two.
    source.renderingGroupId = isGrass ? BABYLON_SPRITE_RENDERING_GROUP : 0;
    source.parent = root;
    const added = { mesh: source, faces, turns };
    sources.set(key, added);
    showSide(added, restingQuarter);
    return source;
  }

  function applyLayer(mesh: AbstractMesh): void {
    const hasLine = isInked && mesh.renderingGroupId === 0 && !markings.has(mesh);
    mesh.layerMask = hasLine ? SCENERY_INK_LAYER : VISIBLE_LAYERS;
  }

  function setInked(next: boolean): void {
    isInked = next;
    for (const instance of instances.values()) {
      applyLayer(instance);
    }
    for (const plugin of inkPlugins) {
      plugin.setEnabled(isInked);
    }
  }

  function copyTemplate(
    template: DecorationTemplate,
    key: string,
    turns: number,
    isGrass: boolean,
  ): AbstractMesh {
    // Wind lives on the per-kind material (GPU vertex displacement): a copy needs no wiring of its own.
    const instance = sourceOf(template, turns, isGrass).createInstance(`decoration_${key}`);
    instance.isPickable = false;
    instance.parent = root;
    if (template.isMarking) {
      markings.add(instance);
    }
    applyLayer(instance);
    turnMesh(instance, turns);
    return instance;
  }

  /**
   * Place one instance of `kind` centred over its footprint: XZ = footprint centre, Y = anchor tile
   * top + the model's lift (its floor lands on the tile). Records the rendered top per cell (rocks/
   * trees only — units stand IN tall-grass, so it adds no cursor height). An instance of `previous`
   * already there is moved to `next` as is: a gesture on a forest leaves its trees alone.
   */
  function place(
    template: DecorationTemplate,
    placement: DecorationPlacement,
    isOpen: boolean,
    mapWidth: number,
    mapHeight: number,
    previous: Map<string, AbstractMesh>,
    next: Map<string, AbstractMesh>,
  ): void {
    const { kind, anchorX, anchorY, footprintWidth, footprintHeight } = placement;
    const turns = modelTurns(placement);
    const centreCol = anchorX + (footprintWidth - 1) / 2;
    const centreRow = anchorY - (footprintHeight - 1) / 2;
    const { x: worldX, z: worldZ } = gridToWorldXZ(centreCol, centreRow, mapWidth, mapHeight);
    const top = tileTopCenter(anchorX, anchorY, heightAt(anchorX, anchorY), mapWidth, mapHeight);

    const isGrass = placement.isTallGrass;
    const y = top.y + template.lift;
    const key = `${kind}_${worldX}_${y}_${worldZ}_${turns}`;
    const instance =
      previous.get(key) ?? next.get(key) ?? copyTemplate(template, key, turns, isGrass);
    const isNew = !(previous.has(key) || next.has(key));
    instance.position.set(worldX, y, worldZ);
    if (isNew) {
      smokeFrom?.(instance, template.chimneys);
    }
    previous.delete(key);
    next.set(key, instance);

    // What one stands among (piles, flowers) lifts nothing; the boards one walks on do.
    const height = isOpen && template.blockHeight > THICKEST_FLOOR ? 0 : template.blockHeight;
    if (!isGrass) {
      for (let dy = 0; dy < footprintHeight; dy++) {
        for (let dx = 0; dx < footprintWidth; dx++) {
          raiseSurface(anchorX + dx, anchorY - dy, height);
        }
      }
    }
  }

  /** One object of the scenery, on the ground of its nearest cell. */
  function placeScenery(
    template: DecorationTemplate,
    object: DecorationObject,
    of: LoadedTiledMap,
    next: Map<string, AbstractMesh>,
  ): SceneryPiece {
    const { kind, anchorX, anchorY, footprintWidth, footprintHeight } = object;
    const turns = modelTurns(object);
    const { width, height } = of.map;
    const x = anchorX + (footprintWidth - 1) / 2;
    const y = anchorY - (footprintHeight - 1) / 2;
    const up = groundHeightAt(of, Math.round(x), Math.round(y));
    const ground = tileTopCenter(x, y, up, width, height);
    const key = `scenery_${kind}_${x}_${y}_${next.size}`;
    const mesh = copyTemplate(template, key, turns, false);
    mesh.position.set(ground.x, ground.y + template.lift, ground.z);
    crowd.fill(mesh, template.seats);
    smokeFrom?.(mesh, template.chimneys);
    next.set(key, mesh);
    const { extendSize } = mesh.getBoundingInfo().boundingBox;
    const top = up + template.blockHeight;
    const radius = Math.min(extendSize.x, extendSize.z);
    // What the map lays on its own cells, as the boards and piles of a pontoon, belongs to them.
    const isOnMap = isPlayable(of, Math.round(x), Math.round(y));
    if (isOnMap && template.blockHeight <= THICKEST_FLOOR) {
      raiseSurface(Math.round(x), Math.round(y), template.blockHeight);
    }
    return {
      mesh,
      groundY: ground.y,
      lift: template.lift,
      isInTheWay: isOnMap
        ? []
        : [0, 1, 2, 3].map((quarter) => hidesMapFrom(of, { x, y, top, radius }, quarter)),
      raised: 1,
    };
  }

  async function loadTemplate(
    kind: ModelKind,
    wind: number | undefined,
    isTallGrass: boolean,
  ): Promise<DecorationTemplate | null> {
    const loaded = await loadDecorationMesh(scene, kind, () => disposed);
    if (loaded === null) {
      return null;
    }
    const { mesh: merged, material, faces, seats, chimneys } = loaded;
    merged.isPickable = false;
    merged.setEnabled(false);
    merged.parent = root;
    const bounds = merged.getBoundingInfo().boundingBox;
    const isMarking =
      (bounds.maximum.y - bounds.minimum.y) * BABYLON_SPRITE_PIXELS_PER_UNIT <= MARKING_VOXELS;
    if (!isMarking) {
      const ink = new SceneryInkPlugin(material, isTallGrass ? "grass" : "object");
      inkPlugins.push(ink);
      ink.setEnabled(isInked);
    }
    // Tree + tall-grass sway in the wind: attach the height-weighted vertex-displacement plugin to
    // their (shared, per-kind) material, keyed on the mesh's own vertical bounds so weight 0 sits at
    // the exact floor. Every clone of this template inherits it automatically.
    const amplitude =
      kind === DecorationKind.TallGrass
        ? GRASS_WIND_AMPLITUDE
        : kind === DecorationKind.Tree
          ? TREE_WIND_AMPLITUDE
          : wind;
    if (amplitude !== undefined) {
      windPlugins.push(
        new DecorationWindPlugin(
          material,
          amplitude,
          bounds.minimum.y,
          bounds.maximum.y - bounds.minimum.y,
        ),
      );
    }
    return {
      mesh: merged,
      faces,
      isMarking,
      seats,
      chimneys,
      lift: -bounds.minimum.y,
      blockHeight: (bounds.maximum.y - bounds.minimum.y) / BABYLON_TILE_HEIGHT_SCALE,
    };
  }

  function templateOf({
    kind,
    wind,
    isTallGrass = false,
  }: Pick<DecorationPlacement, "kind" | "wind"> & {
    readonly isTallGrass?: boolean;
  }): Promise<DecorationTemplate | null> {
    const template = templates.get(kind) ?? loadTemplate(kind, wind, isTallGrass);
    templates.set(kind, template);
    return template;
  }

  function disposeInstances(): void {
    for (const instance of instances.values()) {
      instance.dispose();
    }
    instances.clear();
  }

  async function layOut(nextLoaded: LoadedTiledMap): Promise<void> {
    latestUpdate += 1;
    const thisUpdate = latestUpdate;
    // Placement plan (explicit rocks/trees + auto-placed tall-grass) is pure map data, shared across
    // engine adapters. Deferred until every referenced template has loaded.
    const { map: nextMap, decorationObjects } = nextLoaded;
    const openAnchors = new Set(
      decorationObjects
        .filter(({ heightUnits }) => heightUnits === 0)
        .map(({ anchorX, anchorY }) => `${anchorX},${anchorY}`),
    );
    const placements = planDecorations(nextMap, decorationObjects);
    const [loaded, loadedScenery] = await Promise.all([
      Promise.all(
        placements.map(async (placement) => ({ placement, template: await templateOf(placement) })),
      ),
      Promise.all(
        nextLoaded.scenery.map(async (object) => ({ object, template: await templateOf(object) })),
      ),
    ]);
    if (disposed || thisUpdate !== latestUpdate) {
      return;
    }
    obstacleHeightByCell.clear();
    const next = new Map<string, AbstractMesh>();
    for (const { placement, template } of loaded) {
      if (template !== null) {
        const isOpen = openAnchors.has(`${placement.anchorX},${placement.anchorY}`);
        place(template, placement, isOpen, nextMap.width, nextMap.height, instances, next);
      }
    }
    scenery = loadedScenery.flatMap(({ object, template }) =>
      template === null ? [] : [placeScenery(template, object, nextLoaded, next)],
    );
    disposeInstances();
    instances = next;
    revision += 1;
  }

  function update(nextLoaded: LoadedTiledMap): void {
    laid = layOut(nextLoaded).catch((error) => {
      // biome-ignore lint/suspicious/noConsole: surfacing a fatal decoration-asset load failure
      console.error("Failed to load decoration models", error);
    });
  }

  update(loadedMap);

  function faceCamera(azimuth: number, deltaMs: number): void {
    const quarter = quarterOf(azimuth);
    const resting = isAtRest(azimuth) ? quarter : null;
    if (resting !== restingQuarter) {
      restingQuarter = resting;
      for (const source of sources.values()) {
        showSide(source, resting);
      }
    }
    const step = deltaMs / SCENERY_FOLD_MS;
    for (const piece of scenery) {
      const goal = piece.isInTheWay[quarter] === true ? 0 : 1;
      if (piece.raised === goal) {
        continue;
      }
      piece.raised =
        goal === 1 ? Math.min(1, piece.raised + step) : Math.max(0, piece.raised - step);
      raise(piece, piece.raised);
    }
  }

  function raise({ mesh, groundY, lift }: SceneryPiece, share: number): void {
    mesh.setEnabled(share > 0);
    mesh.scaling.y = share;
    mesh.position.y = groundY + lift * share - FOLDED_DEPTH * (1 - share);
  }

  function showWhole(isWhole: boolean): void {
    for (const source of sources.values()) {
      showSide(source, isWhole ? null : restingQuarter);
    }
    for (const piece of scenery) {
      if (piece.raised < 1) {
        raise(piece, isWhole ? 1 : piece.raised);
        piece.mesh.computeWorldMatrix(true);
      }
    }
  }

  // Advance the wind clock once per frame and push it to every wind material. Elapsed wraps at the
  // period so the shader's sine argument (and float precision) stays bounded over long sessions.
  let windElapsedMs = 0;
  const windObserver: Observer<Scene> = scene.onBeforeRenderObservable.add(() => {
    if (windPlugins.length === 0) {
      return;
    }
    windElapsedMs = (windElapsedMs + scene.getEngine().getDeltaTime()) % WIND_PERIOD_MS;
    const wave = (2 * Math.PI * windElapsedMs) / WIND_PERIOD_MS;
    for (const plugin of windPlugins) {
      plugin.time = wave;
    }
  });

  return {
    decorationHeightAt: (x, y) => obstacleHeightByCell.get(`${x},${y}`) ?? 0,
    update,
    faceCamera,
    setInked,
    showWhole,
    get revision() {
      return revision;
    },
    whenLaid: () => laid,
    dispose: () => {
      disposed = true;
      scene.onBeforeRenderObservable.remove(windObserver);
      disposeInstances();
      obstacleHeightByCell.clear();
      windPlugins.length = 0;
      templates.clear();
      sources.clear();
      root.dispose(false, true);
    },
  };
}

/** Which of the four views the camera is in, or is about to reach. */
function quarterOf(azimuth: number): number {
  const turned = Math.round((azimuth - BABYLON_CAMERA_AZIMUTH) / (Math.PI / 2));
  return ((turned % 4) + 4) % 4;
}

/** Whether the camera stands on one of its four sides, and not on its way to one. */
function isAtRest(azimuth: number): boolean {
  const turned = (azimuth - BABYLON_CAMERA_AZIMUTH) / (Math.PI / 2);
  return Math.abs(turned - Math.round(turned)) < 1e-6;
}

/**
 * How a model turns to stand as the map says. The code draws a prop with its x along the columns and
 * its front towards -y; loaded as is, its x lies along the rows. At 0 a prop faces the bottom of the
 * map, then the right, the top and the left. The models of the game keep the way they always had.
 */
function modelTurns({ kind, turns = 0 }: Pick<DecorationPlacement, "kind" | "turns">): number {
  return isPropKind(kind) ? (5 - turns) % 4 : turns;
}

/** A loaded model carries a quaternion, which wins over plain angles. */
export function turnMesh(mesh: AbstractMesh, turns: number): void {
  mesh.rotationQuaternion = null;
  mesh.rotation.y = (turns * Math.PI) / 2;
}

/** A run of indices of a model. */
interface FaceRange {
  readonly start: number;
  readonly count: number;
}

/** The faces of a model to draw from each side the camera rests on, and all of them while it turns. */
interface ModelFaces {
  readonly all: FaceRange;
  readonly bySide: readonly FaceRange[];
}

interface DecorationSource {
  readonly mesh: Mesh;
  readonly faces: ModelFaces;
  readonly turns: number;
}

export interface VoxelMesh {
  readonly mesh: Mesh;
  readonly material: StandardMaterial;
  readonly faces: ModelFaces;
  /** Where spectators sit, in the model (`VoxelModel.seat`). */
  readonly seats: readonly CrowdSeat[];
  /** Where smoke comes out, in the model (`VoxelModel.chimney`). */
  readonly chimneys: readonly Vector3[];
}

/** glTF stands the model back to front: its first side is the third of the camera. */
const FIRST_SIDE = 2;

/** Draws the faces seen from that quarter turn of the camera; all of them when it is on its way. */
function showSide({ mesh, faces, turns }: DecorationSource, quarter: number | null): void {
  const side = quarter === null ? undefined : faces.bySide[(quarter + turns + FIRST_SIDE) % 4];
  const { start, count } = side ?? faces.all;
  for (const part of mesh.subMeshes) {
    part.indexStart = start;
    part.indexCount = count;
  }
}

/**
 * Numbers `VoxelModel.toGlb` leaves beside a model: how many indices each set of sides holds, where
 * people sit. Absent from a model drawn by hand.
 */
function readNumbers(
  container: AssetContainer,
  name: "views" | "seats" | "chimneys",
): readonly number[] {
  for (const node of [...container.meshes, ...container.transformNodes]) {
    const numbers: unknown = node.metadata?.gltf?.extras?.[name];
    if (Array.isArray(numbers) && numbers.every((value) => typeof value === "number")) {
      return numbers;
    }
  }
  return [];
}

/** Three numbers a place, in voxels. */
function placesIn(numbers: readonly number[], toWorld: Matrix): Vector3[] {
  return Array.from({ length: Math.floor(numbers.length / 3) }, (_, place) =>
    Vector3.TransformCoordinates(Vector3.FromArray(numbers, place * 3), toWorld),
  );
}

/** Three numbers a seat, in voxels; whoever sits there looks towards the front of the model, -y. */
function seatsIn(numbers: readonly number[], toWorld: Matrix): CrowdSeat[] {
  const facing = Vector3.TransformNormal(new Vector3(0, -1, 0), toWorld).normalize();
  return placesIn(numbers, toWorld).map((position) => ({ position, facing }));
}

/** Lines up after the faces of the model those of each side, for a side to be a single run. */
function sortFaces(mesh: Mesh, views: readonly number[]): ModelFaces {
  const indices = mesh.getIndices() ?? [];
  const all = { start: 0, count: indices.length };
  if (views.length === 0) {
    return { all, bySide: [] };
  }
  const sorted = Array.from(indices);
  const bySide = [0, 1, 2, 3].map((side) => {
    const start = sorted.length;
    let from = 0;
    for (const [sides, count] of views.entries()) {
      if ((sides >> side) & 1) {
        for (let index = from; index < from + count; index++) {
          sorted.push(indices[index] ?? 0);
        }
      }
      from += count;
    }
    return { start, count: sorted.length - start };
  });
  const vertexCount = mesh.getTotalVertices();
  mesh.setIndices(
    vertexCount <= MAX_SHORT_INDEX ? new Uint16Array(sorted) : new Uint32Array(sorted),
    vertexCount,
  );
  for (const part of mesh.subMeshes) {
    part.indexCount = all.count;
  }
  return { all, bySide };
}

const MAX_SHORT_INDEX = 65_535;

/**
 * The model of a decoration as one mesh, at world scale, in the flat material it is played with.
 * Null when the scene went away meanwhile.
 */
export async function loadDecorationMesh(
  scene: Scene,
  kind: ModelKind,
  isCancelled?: () => boolean,
): Promise<VoxelMesh | null> {
  const packed = isPropKind(kind) ? await readPackedProp(propNameOf(kind)) : null;
  return loadVoxelMesh(scene, packed ?? decorationModelUrl(kind), kind, isCancelled);
}

/** Any voxel model, by its address or its bytes, the way a decoration is drawn. */
export async function loadVoxelMesh(
  scene: Scene,
  source: string | Uint8Array,
  kind: string,
  isCancelled: () => boolean = () => false,
): Promise<VoxelMesh | null> {
  const container = await loadAssetContainerAsync(source, scene, { pluginExtension: ".glb" });
  if (isCancelled() || scene.isDisposed) {
    container.dispose();
    return null;
  }
  const views = readNumbers(container, "views");
  const seatNumbers = readNumbers(container, "seats");
  const chimneyNumbers = readNumbers(container, "chimneys");
  container.addAllToScene();
  const geometryMeshes = container.meshes.filter(
    (mesh): mesh is Mesh => mesh instanceof Mesh && mesh.getTotalVertices() > 0,
  );
  const mesh =
    geometryMeshes.length === 1 ? geometryMeshes[0] : Mesh.MergeMeshes(geometryMeshes, true, true);
  if (!mesh) {
    return null;
  }
  mesh.name = `decoration_template_${kind}`;
  const toWorld = normalizeMesh(mesh);
  const seats = seatsIn(seatNumbers, toWorld);
  const chimneys = placesIn(chimneyNumbers, toWorld);
  const faces = sortFaces(mesh, views);
  const material = replaceWithStandardMaterial(mesh, scene, kind);
  // VEC4 vertex colours auto-enable transparency + show back faces; the props are opaque.
  mesh.hasVertexAlpha = false;
  const colors = mesh.getVerticesData(VertexBuffer.ColorKind) ?? [];
  if (hasMovingParts(colors)) {
    new MovingPartsPlugin(material);
  }
  for (const node of container.rootNodes) {
    if (node !== mesh) {
      node.dispose();
    }
  }
  return { mesh, material, faces, seats, chimneys };
}

/**
 * Bake the glTF coordinate conversion (goxel exports Z-up, corrected by the root node matrix) and
 * scale to 1 voxel = 1 sprite pixel — PRESERVING the model's authored transform (no X/Z recentre, no
 * ground snap). Each decoration's floor is mapped onto the tile top at placement time via `lift`.
 * Returns the transform it baked.
 */
function normalizeMesh(mesh: Mesh): Matrix {
  mesh.setParent(null);
  const size = voxelWorldSize(BABYLON_SPRITE_PIXELS_PER_UNIT);
  mesh.position.scaleInPlace(size);
  mesh.scaling.scaleInPlace(size);
  const toWorld = mesh.computeWorldMatrix(true).clone();
  mesh.bakeCurrentTransformIntoVertices();
  mesh.refreshBoundingInfo();
  return toWorld;
}

/** Flat StandardMaterial (preserving vertex colours) so no PBR env texture loads (teardown-safe). */
function replaceWithStandardMaterial(mesh: Mesh, scene: Scene, key: string): StandardMaterial {
  const source = mesh.material;
  const standard = new StandardMaterial(`decoration_${key}`, scene);
  if (source instanceof PBRMaterial) {
    standard.diffuseColor = source.albedoColor.clone();
    standard.diffuseTexture = source.albedoTexture ?? null;
  }
  // The white Babylon starts with would mirror the sun: a whole side turns pale from one view.
  standard.specularColor = Color3.Black();
  mesh.material = standard;
  source?.dispose();
  return standard;
}
