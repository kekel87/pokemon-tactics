import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import type { Material } from "@babylonjs/core/Materials/material";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { type Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import { CreateScreenshotUsingRenderTargetAsync } from "@babylonjs/core/Misc/screenshotTools";
import { Scene } from "@babylonjs/core/scene";
import {
  BLOCK_CATALOG,
  type CustomMap,
  columnAt,
  type DecorationKind,
  getBlock,
  pileHeight,
} from "@pokemon-tactic/data";
import {
  type GridRay,
  groundVariantsOf,
  type LoadedTiledMap,
  loadedMapOf,
} from "@pokemon-tactic/view-core";
import {
  BABYLON_CLEAR_COLOR,
  BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  BABYLON_HEMI_LIGHT_INTENSITY,
  BABYLON_TILE_HEIGHT_SCALE,
  BABYLON_ZOOM_LEVELS,
} from "./babylon-constants.js";
import { createCrowd } from "./babylon-crowd.js";
import { createDecorations, type Decorations, loadDecorationMesh } from "./babylon-decorations.js";
// Side effect: registers the ray builders behind `createPickingRay`.
import "@babylonjs/core/Culling/ray";
import { SCENERY_LOOK } from "@pokemon-tactic/render-ports";
import { hexToColor3 } from "./babylon-color.js";
import { MAP_GRID_ALPHA, MAP_GRID_COLOR } from "./constants.js";
import { IsometricCamera } from "./isometric-camera.js";
import { createMapGhostView, type MapGhost } from "./map-ghost.js";
import { createMapMarks, type MapMark } from "./map-marks.js";
import { createSceneryInk } from "./scenery-ink.js";
import {
  createTerrainMaterials,
  createTileGrid,
  extrudeTerrain,
  tileTopCenter,
} from "./terrain-extruder.js";

const DECORATION_PICTURE_SIZE = 128;
/** The notches of a battle, and two further ones: the largest map must fit whole. */
const EDITOR_ZOOM_LEVELS = [0.26, 0.45, ...BABYLON_ZOOM_LEVELS] as const;

/** The view of the map editor: the map as a battle draws it, plus what the tools need to show. */
export interface MapEditorStage {
  /** Draws a map. A map of another size, or `recenter`, brings the camera back to its middle. */
  setMap(map: CustomMap, options?: { readonly recenter?: boolean }): void;
  /** Line of sight through a point of the canvas, in the space of the grid. */
  rayAt(clientX: number, clientY: number): GridRay;
  /** Where a point of the grid shows on the page. */
  clientPointOf(x: number, y: number, up: number): { x: number; y: number };
  setGhost(ghost: MapGhost | null): void;
  /** Coloured cells: starting zones and faults. */
  setMarks(marks: readonly MapMark[]): void;
  /** Slides the camera to a cell. */
  showCell(x: number, y: number): void;
  rotateCamera(step: -1 | 1): void;
  /** One notch closer (`1`) or further (`-1`). */
  zoomCamera(step: -1 | 1): void;
  setZoomLevel(index: number): void;
  panCameraByPixels(deltaX: number, deltaY: number): void;
  /** Pictures of some decorations, for the panel. */
  pictureDecorations<Kind extends DecorationKind>(
    kinds: readonly Kind[],
  ): Promise<ReadonlyMap<Kind, string>>;
  dispose(): void;
}

function addBattleLights(scene: Scene): void {
  new HemisphericLight("hemi", new Vector3(0, 1, 0), scene).intensity =
    BABYLON_HEMI_LIGHT_INTENSITY;
  new DirectionalLight("dir", new Vector3(-1, -2, -1), scene).intensity =
    BABYLON_DIRECTIONAL_LIGHT_INTENSITY;
}

/** Pictures (data URLs) of the models themselves, seen as on the map, on nothing. */
async function pictureDecorations<Kind extends DecorationKind>(
  engine: Engine,
  kinds: readonly Kind[],
): Promise<ReadonlyMap<Kind, string>> {
  const scene = new Scene(engine);
  const pictures = new Map<Kind, string>();
  try {
    scene.clearColor = new Color4(0, 0, 0, 0);
    addBattleLights(scene);
    const { camera } = new IsometricCamera(scene, engine);
    const towardCamera = camera.position.clone();
    // One at a time: Babylon takes no two pictures at once.
    for (const kind of kinds) {
      const loaded = await loadDecorationMesh(scene, kind);
      if (loaded === null) {
        break;
      }
      const { center, vectorsWorld } = loaded.mesh.getBoundingInfo().boundingBox;
      camera.position.copyFrom(center).addInPlace(towardCamera);
      camera.setTarget(center);
      const view = camera.getViewMatrix(true);
      const reach = Math.max(
        ...vectorsWorld.flatMap((corner) => {
          const { x, y } = Vector3.TransformCoordinates(corner, view);
          return [Math.abs(x), Math.abs(y)];
        }),
      );
      camera.orthoLeft = -reach;
      camera.orthoRight = reach;
      camera.orthoTop = reach;
      camera.orthoBottom = -reach;
      pictures.set(
        kind,
        await CreateScreenshotUsingRenderTargetAsync(engine, camera, DECORATION_PICTURE_SIZE),
      );
      loaded.mesh.dispose(false, true);
    }
  } catch (error) {
    // The editor was left meanwhile: the pictures already taken are all there will be.
    if (!scene.isDisposed) {
      throw error;
    }
  } finally {
    scene.dispose();
  }
  return pictures;
}

export function createMapEditorStage(canvas: HTMLCanvasElement, first: CustomMap): MapEditorStage {
  const engine = new Engine(canvas, false, {
    preserveDrawingBuffer: false,
    stencil: false,
    antialias: false,
  });
  const scene = new Scene(engine);
  // After the scene, which stamps a positive tabindex on the canvas (see `combat-scene.ts`).
  canvas.tabIndex = -1;
  scene.clearColor = new Color4(
    BABYLON_CLEAR_COLOR.r,
    BABYLON_CLEAR_COLOR.g,
    BABYLON_CLEAR_COLOR.b,
    1,
  );
  // Same layers and lights as a battle, for the same picture.
  scene.setRenderingAutoClearDepthStencil(1, false);
  scene.setRenderingAutoClearDepthStencil(2, false);
  addBattleLights(scene);

  const isoCamera = new IsometricCamera(scene, engine, EDITOR_ZOOM_LEVELS);
  // Slid to one end of a large map, the camera has the other end behind it.
  isoCamera.camera.minZ = -isoCamera.camera.maxZ;
  const ghostMaterials = createTerrainMaterials(scene);
  const ghostView = createMapGhostView(scene, ghostMaterials);
  // Fetched ahead: what a look shows for the first time would otherwise be missing for a moment.
  for (const { texture } of BLOCK_CATALOG) {
    ghostMaterials.sideMaterial(texture);
    for (const variant of groundVariantsOf(texture)) {
      ghostMaterials.topMaterial(texture, variant);
    }
  }

  let map = first;
  const heightAt = (x: number, y: number): number => pileHeight(columnAt(map, x, y));
  const isLiquidAt = (x: number, y: number): boolean => {
    const top = columnAt(map, x, y).at(-1);
    return top !== undefined && getBlock(top).isLiquid;
  };
  const loaded = loadedMapOf(map);
  const terrain = extrudeTerrain(scene, loaded);
  const crowd = createCrowd(scene);
  const decorations: Decorations = createDecorations(scene, loaded, heightAt, crowd);
  createSceneryInk(scene, isoCamera.camera).setLook(SCENERY_LOOK);
  terrain.setLook(SCENERY_LOOK.ground);
  decorations.setInked(true);
  let grid = createGrid(loaded);
  let shownMarks: readonly MapMark[] = [];
  const marks = createMapMarks(scene, {
    topAt: (x, y) => tileTopCenter(x, y, heightAt(x, y), map.width, map.height),
    isLiquidAt,
  });
  isoCamera.onRotated(marks.faceCamera);

  /**
   * `material`: that of the grid it takes the place of. A new one takes a few frames to be ready, and
   * the grid would blink at each block laid.
   */
  function createGrid(of: LoadedTiledMap, material: Material | null = null): LinesMesh {
    const lines = createTileGrid(scene, of, material);
    lines.color = hexToColor3(MAP_GRID_COLOR);
    lines.alpha = MAP_GRID_ALPHA;
    return lines;
  }

  function recenter(): void {
    const midX = (map.width - 1) / 2;
    const midY = (map.height - 1) / 2;
    const { x, y, z } = tileTopCenter(midX, midY, 1, map.width, map.height);
    isoCamera.panTo(x, y, z);
    isoCamera.zoomToFit(map.width, map.height, Math.max(...map.columns.map(pileHeight)));
  }
  recenter();

  const nearDepth = engine.isNDCHalfZRange ? 0 : -1;
  const viewProjection = (): Matrix =>
    isoCamera.camera.getViewMatrix(true).multiply(isoCamera.camera.getProjectionMatrix(true));

  const resizeObserver = new ResizeObserver(() => {
    engine.resize();
    isoCamera.update();
  });
  resizeObserver.observe(canvas);

  engine.runRenderLoop(() => {
    isoCamera.tick(engine.getDeltaTime());
    crowd.update(engine.getDeltaTime(), isoCamera.azimuth);
    scene.render();
  });

  return {
    setMap(next, options = {}) {
      const isResized = next.width !== map.width || next.height !== map.height;
      map = next;
      const nextLoaded = loadedMapOf(next);
      terrain.update(nextLoaded);
      decorations.update(nextLoaded);
      const previousGrid = grid;
      grid = createGrid(nextLoaded, previousGrid.material);
      previousGrid.dispose(false, false, true);
      // Laid again: the ground under them may have moved.
      marks.show(shownMarks);
      if (isResized || options.recenter === true) {
        recenter();
      }
    },
    rayAt(clientX, clientY) {
      const bounds = canvas.getBoundingClientRect();
      // Not `createPickingRay`: it takes its size from the engine, which is that of a picture while
      // the palette's decorations are being drawn, and the first clicks would land elsewhere.
      const toWorld = viewProjection().invert();
      const x = ((clientX - bounds.left) / bounds.width) * 2 - 1;
      const y = 1 - ((clientY - bounds.top) / bounds.height) * 2;
      const origin = Vector3.TransformCoordinates(new Vector3(x, y, nearDepth), toWorld);
      const far = Vector3.TransformCoordinates(new Vector3(x, y, 1), toWorld);
      const direction = far.subtract(origin).normalize();
      // The inverse of `gridToWorldXZ`: the grid runs along Z for x and along X for y.
      return {
        origin: {
          x: origin.z + map.width / 2,
          y: origin.x + map.height / 2,
          up: origin.y / BABYLON_TILE_HEIGHT_SCALE,
        },
        direction: {
          x: direction.z,
          y: direction.x,
          up: direction.y / BABYLON_TILE_HEIGHT_SCALE,
        },
      };
    },
    clientPointOf(x, y, up) {
      const bounds = canvas.getBoundingClientRect();
      const projected = Vector3.TransformCoordinates(
        new Vector3(y - map.height / 2, up * BABYLON_TILE_HEIGHT_SCALE, x - map.width / 2),
        viewProjection(),
      );
      return {
        x: bounds.left + ((projected.x + 1) / 2) * bounds.width,
        y: bounds.top + ((1 - projected.y) / 2) * bounds.height,
      };
    },
    setGhost: (ghost) => ghostView.show(ghost, map.width, map.height),
    setMarks(next) {
      shownMarks = next;
      marks.show(next);
    },
    showCell(x, y) {
      const top = tileTopCenter(x, y, heightAt(x, y), map.width, map.height);
      isoCamera.panTo(top.x, top.y, top.z);
    },
    rotateCamera: (step) => isoCamera.rotateByStep(step),
    // `zoomByWheel` speaks wheel deltas: negative is closer.
    zoomCamera: (step) => isoCamera.zoomByWheel(-step),
    // The keys 1, 2 and 3 name the notches of a battle.
    setZoomLevel: (index) =>
      isoCamera.setZoomIndex(index + EDITOR_ZOOM_LEVELS.length - BABYLON_ZOOM_LEVELS.length),
    panCameraByPixels: (deltaX, deltaY) =>
      isoCamera.panByPixels(deltaX, deltaY, canvas.clientHeight),
    pictureDecorations: (kinds) => pictureDecorations(engine, kinds),
    dispose() {
      resizeObserver.disconnect();
      engine.stopRenderLoop();
      marks.dispose();
      ghostView.dispose();
      ghostMaterials.dispose();
      decorations.dispose();
      crowd.dispose();
      terrain.dispose();
      scene.dispose();
      engine.dispose();
    },
  };
}
