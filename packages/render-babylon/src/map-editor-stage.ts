import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import { Scene } from "@babylonjs/core/scene";
import { type CustomMap, columnAt, getBlock, pileHeight } from "@pokemon-tactic/data";
import type { SpawnZoneHighlight } from "@pokemon-tactic/render-ports";
import { type GridRay, type LoadedTiledMap, loadedMapOf } from "@pokemon-tactic/view-core";
import {
  BABYLON_CLEAR_COLOR,
  BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  BABYLON_HEMI_LIGHT_INTENSITY,
  BABYLON_TILE_HEIGHT_SCALE,
} from "./babylon-constants.js";
import { createDecorations, type Decorations } from "./babylon-decorations.js";
// Side effect: registers the ray builders behind `createPickingRay`.
import "@babylonjs/core/Culling/ray";
import { hexToColor3 } from "./babylon-color.js";
import { createTileHighlights, type TileHighlights } from "./babylon-tile-highlights.js";
import { MAP_GRID_ALPHA, MAP_GRID_COLOR } from "./constants.js";
import { IsometricCamera } from "./isometric-camera.js";
import { createMapGhostView, type MapGhost } from "./map-ghost.js";
import { createTerrainMaterials, createTileGrid, tileTopCenter } from "./terrain-extruder.js";
import { createVoxelTerrain, type VoxelTerrain } from "./voxel-terrain.js";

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
  setZones(zones: readonly SpawnZoneHighlight[]): void;
  /** Slides the camera to a cell. */
  showCell(x: number, y: number): void;
  rotateCamera(step: -1 | 1): void;
  /** One notch closer (`1`) or further (`-1`). */
  zoomCamera(step: -1 | 1): void;
  setZoomLevel(index: number): void;
  panCameraByPixels(deltaX: number, deltaY: number): void;
  dispose(): void;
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
  new HemisphericLight("hemi", new Vector3(0, 1, 0), scene).intensity =
    BABYLON_HEMI_LIGHT_INTENSITY;
  new DirectionalLight("dir", new Vector3(-1, -2, -1), scene).intensity =
    BABYLON_DIRECTIONAL_LIGHT_INTENSITY;

  const isoCamera = new IsometricCamera(scene, engine);
  const ghostMaterials = createTerrainMaterials(scene);
  const ghostView = createMapGhostView(scene, ghostMaterials);

  let map = first;
  const heightAt = (x: number, y: number): number => pileHeight(columnAt(map, x, y));
  const isLiquidAt = (x: number, y: number): boolean => {
    const top = columnAt(map, x, y).at(-1);
    return top !== undefined && getBlock(top).isLiquid;
  };
  const terrain: VoxelTerrain = createVoxelTerrain(scene, map);
  const loaded = loadedMapOf(map);
  const decorations: Decorations = createDecorations(
    scene,
    loaded.map,
    loaded.decorationObjects,
    heightAt,
  );
  let grid = createGrid(loaded);
  let highlights: TileHighlights = createHighlights();
  let zones: readonly SpawnZoneHighlight[] = [];

  function createGrid(of: LoadedTiledMap): LinesMesh {
    const lines = createTileGrid(scene, of);
    lines.color = hexToColor3(MAP_GRID_COLOR);
    lines.alpha = MAP_GRID_ALPHA;
    return lines;
  }

  function createHighlights(): TileHighlights {
    return createTileHighlights(scene, heightAt, isLiquidAt, map.width, map.height);
  }

  function recenter(): void {
    const midX = (map.width - 1) / 2;
    const midY = (map.height - 1) / 2;
    const { x, y, z } = tileTopCenter(midX, midY, 1, map.width, map.height);
    isoCamera.panTo(x, y, z);
    isoCamera.zoomToFit(map.width, map.height);
  }
  recenter();

  const resizeObserver = new ResizeObserver(() => {
    engine.resize();
    isoCamera.update();
  });
  resizeObserver.observe(canvas);

  engine.runRenderLoop(() => {
    isoCamera.tick(engine.getDeltaTime());
    scene.render();
  });

  return {
    setMap(next, options = {}) {
      const isResized = next.width !== map.width || next.height !== map.height;
      map = next;
      terrain.update(next);
      const nextLoaded = loadedMapOf(next);
      decorations.update(nextLoaded.map, nextLoaded.decorationObjects);
      grid.dispose();
      grid = createGrid(nextLoaded);
      if (isResized) {
        highlights.dispose();
        highlights = createHighlights();
      }
      // Laid again: the ground under them may have moved.
      highlights.setSpawnZones(zones);
      if (isResized || options.recenter === true) {
        recenter();
      }
    },
    rayAt(clientX, clientY) {
      const bounds = canvas.getBoundingClientRect();
      const { origin, direction } = scene.createPickingRay(
        clientX - bounds.left,
        clientY - bounds.top,
        Matrix.Identity(),
        isoCamera.camera,
      );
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
        isoCamera.camera.getViewMatrix(true).multiply(isoCamera.camera.getProjectionMatrix(true)),
      );
      return {
        x: bounds.left + ((projected.x + 1) / 2) * bounds.width,
        y: bounds.top + ((1 - projected.y) / 2) * bounds.height,
      };
    },
    setGhost: (ghost) => ghostView.show(ghost, map.width, map.height),
    setZones(next) {
      zones = next;
      highlights.setSpawnZones(next);
    },
    showCell(x, y) {
      const top = tileTopCenter(x, y, heightAt(x, y), map.width, map.height);
      isoCamera.panTo(top.x, top.y, top.z);
    },
    rotateCamera: (step) => isoCamera.rotateByStep(step),
    // `zoomByWheel` speaks wheel deltas: negative is closer.
    zoomCamera: (step) => isoCamera.zoomByWheel(-step),
    setZoomLevel: (index) => isoCamera.setZoomIndex(index),
    panCameraByPixels: (deltaX, deltaY) =>
      isoCamera.panByPixels(deltaX, deltaY, canvas.clientHeight),
    dispose() {
      resizeObserver.disconnect();
      engine.stopRenderLoop();
      highlights.dispose();
      ghostView.dispose();
      ghostMaterials.dispose();
      decorations.dispose();
      terrain.dispose();
      scene.dispose();
      engine.dispose();
    },
  };
}
