import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import { MAP_EDGES, type MapEdge, type MapWall } from "@pokemon-tactic/data";
import type { LoadedTiledMap } from "@pokemon-tactic/view-core";
import {
  BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import type { Crowd } from "./babylon-crowd.js";
import { loadDecorationMesh } from "./babylon-decorations.js";
import type { SmokeFrom } from "./board-ambience.js";
import { SCENERY_INK_LAYER, VISIBLE_LAYERS } from "./scenery-ink.js";
import { SceneryInkPlugin } from "./shaders/scenery-ink-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

/** World direction each side looks away from the map: the grid runs along Z for x, along X for y. */
const OUTWARD: Readonly<Record<MapEdge, readonly [number, number]>> = {
  "x-min": [0, -1],
  "y-min": [-1, 0],
  "x-max": [0, 1],
  "y-max": [1, 0],
};
const WALL_LIGHT_INTENSITY = BABYLON_DIRECTIONAL_LIGHT_INTENSITY * 1.4;

export interface MapWalls {
  /** Puts down the walls between the camera and the map. Once per frame. */
  faceCamera(azimuth: number): void;
  setInked(isInked: boolean): void;
  /** Stands them all up, for an eye that is not the camera, until told to go back. */
  showWhole(isWhole: boolean): void;
  /** Goes up each time a wall is built. */
  readonly revision: number;
  whenBuilt(): Promise<void>;
  dispose(): void;
}

/** 0 for a side in front of the map, 1 behind it: down before it hides, up once it no longer can. */
function raisedShare(edge: MapEdge, azimuth: number): number {
  const [x, z] = OUTWARD[edge];
  const towardsCamera = x * Math.cos(azimuth) + z * Math.sin(azimuth);
  const share = Math.min(1, Math.max(0, -towardsCamera / Math.SQRT1_2));
  return share * share * (3 - 2 * share);
}

/** The walls or the fronts along the sides of a map. The one the camera would look through goes down. */
export function createMapWalls(
  scene: Scene,
  { map, walls }: LoadedTiledMap,
  sun: DirectionalLight,
  crowd: Crowd,
  smokeFrom: SmokeFrom,
): MapWalls {
  // They always face the camera: lit from where it stands, none is ever in the shade.
  const light = new DirectionalLight("walls", new Vector3(-1, -2, -1), scene);
  light.intensity = WALL_LIGHT_INTENSITY;
  const ground = tileTopCenter(0, 0, 1, map.width, map.height).y;
  const standing: { mesh: Mesh; edge: MapEdge; drop: number; ink: SceneryInkPlugin }[] = [];
  let isInked = false;
  let isDisposed = false;
  let azimuth = 0;

  function applyInk({ mesh, ink }: { mesh: Mesh; ink: SceneryInkPlugin }): void {
    mesh.layerMask = isInked ? SCENERY_INK_LAYER : VISIBLE_LAYERS;
    ink.setEnabled(isInked);
  }

  async function build(edge: MapEdge, { kind, keep, offset }: MapWall): Promise<void> {
    const loaded = await loadDecorationMesh(scene, kind, () => isDisposed);
    if (loaded === null) {
      return;
    }
    const { mesh, material, seats, chimneys } = loaded;
    mesh.isPickable = false;
    sun.excludedMeshes.push(mesh);
    light.includedOnlyMeshes.push(mesh);
    const [x, z] = OUTWARD[edge];
    mesh.position.set(x * (map.height / 2 + offset), ground, z * (map.width / 2 + offset));
    mesh.rotationQuaternion = null;
    mesh.rotation.y = Math.atan2(-x, -z);
    const top = mesh.getBoundingInfo().boundingBox.maximum.y;
    // A row with nothing to keep goes one voxel further: the tip of a weathervane would stay on the ground.
    const kept = keep > 0 ? keep : -1;
    const drop = Math.max(0, top - kept / BABYLON_SPRITE_PIXELS_PER_UNIT);
    // What has gone under the ground is not drawn: the map has no thickness to hide it.
    material.clipPlane = new Plane(0, -1, 0, ground);
    const wall = { mesh, edge, drop, ink: new SceneryInkPlugin(material, "own-light") };
    applyInk(wall);
    standing.push(wall);
    crowd.fill(mesh, seats, ground);
    smokeFrom(mesh, chimneys);
  }

  const built = Promise.all(
    MAP_EDGES.map((edge) => {
      const wall = walls[edge];
      return wall === undefined ? undefined : build(edge, wall);
    }),
  ).then(
    () => undefined,
    (error) => {
      // biome-ignore lint/suspicious/noConsole: surfacing a fatal decoration-asset load failure
      console.error("Failed to load the walls of the map", error);
    },
  );

  return {
    whenBuilt: () => built,
    setInked(next) {
      isInked = next;
      for (const wall of standing) {
        applyInk(wall);
      }
    },
    get revision() {
      return standing.length;
    },
    showWhole(isWhole) {
      for (const { mesh, edge, drop } of standing) {
        mesh.position.y = isWhole ? ground : ground - drop * (1 - raisedShare(edge, azimuth));
        mesh.computeWorldMatrix(true);
      }
    },
    faceCamera(next) {
      azimuth = next;
      light.direction.set(-Math.SQRT2 * Math.cos(azimuth), -2, -Math.SQRT2 * Math.sin(azimuth));
      for (const { mesh, edge, drop } of standing) {
        mesh.position.y = ground - drop * (1 - raisedShare(edge, azimuth));
      }
    },
    dispose() {
      isDisposed = true;
      for (const { mesh } of standing) {
        mesh.dispose(false, true);
      }
      light.dispose();
    },
  };
}
