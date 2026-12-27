import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { type CustomMap, columnAt, pileHeight } from "@pokemon-tactic/data";
import { teamColorByIndex } from "@pokemon-tactic/render-ports";
import {
  getResolvedAtlas,
  loadedMapOf,
  loadSpriteBundle,
  loadSprites,
} from "@pokemon-tactic/view-core";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_CLEAR_COLOR,
  BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  BABYLON_HEMI_LIGHT_INTENSITY,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import { createDecorations } from "./babylon-decorations.js";
import { MAP_GRID_ALPHA, MAP_GRID_COLOR } from "./constants.js";
import { DirectionalBillboard } from "./directional-billboard.js";
import { IsometricCamera } from "./isometric-camera.js";
import { createTileGrid, tileTopCenter } from "./terrain-extruder.js";
import { createVoxelTerrain } from "./voxel-terrain.js";

export interface PlaceSprite {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly team: number;
  /** Quarter turns from facing the default camera. */
  readonly turns: number;
}

/** The workbench of whole places: a map as a battle draws it, with a few Pokemon standing on it. */
export interface PlaceStage {
  show(map: CustomMap, sprites: readonly PlaceSprite[]): Promise<void>;
  rotate(direction: -1 | 1): void;
  zoom(deltaY: number): void;
}

export async function createPlaceStage(canvas: HTMLCanvasElement): Promise<PlaceStage> {
  const engine = new Engine(canvas, false, { stencil: false, antialias: false });
  await loadSpriteBundle({ version: "lieux" });
  let current: {
    scene: Scene;
    camera: IsometricCamera;
    advance: (delta: number) => void;
    frameWhole: () => void;
    dispose: () => void;
  } | null = null;
  let latest = 0;

  async function show(map: CustomMap, sprites: readonly PlaceSprite[]): Promise<void> {
    latest += 1;
    const thisOne = latest;
    await loadSprites(sprites.map(({ id }) => id));
    if (thisOne !== latest) {
      return;
    }
    const scene = new Scene(engine);
    const { r, g, b } = BABYLON_CLEAR_COLOR;
    scene.clearColor = new Color4(r, g, b, 1);
    scene.setRenderingAutoClearDepthStencil(1, false);
    scene.setRenderingAutoClearDepthStencil(2, false);
    new HemisphericLight("hemi", new Vector3(0, 1, 0), scene).intensity =
      BABYLON_HEMI_LIGHT_INTENSITY;
    new DirectionalLight("dir", new Vector3(-1, -2, -1), scene).intensity =
      BABYLON_DIRECTIONAL_LIGHT_INTENSITY;
    const camera = new IsometricCamera(scene, engine);
    scene.activeCamera = camera.camera;

    const heightAt = (x: number, y: number): number => pileHeight(columnAt(map, x, y));
    const loaded = loadedMapOf(map);
    const terrain = createVoxelTerrain(scene, map);
    const decorations = createDecorations(scene, loaded.map, loaded.decorationObjects, heightAt);
    const grid = createTileGrid(scene, loaded);
    grid.color = hexToColor3(MAP_GRID_COLOR);
    grid.alpha = MAP_GRID_ALPHA;
    const billboards = sprites.map(({ id, team, turns, x, y }) => {
      const billboard = new DirectionalBillboard({
        scene,
        atlas: getResolvedAtlas(id),
        animation: "Idle",
        worldFacing: Math.PI / 4 + (turns * Math.PI) / 2,
        pixelsPerWorldUnit: BABYLON_SPRITE_PIXELS_PER_UNIT,
        teamColor: teamColorByIndex(team),
      });
      const foot = tileTopCenter(x, y, heightAt(x, y), map.width, map.height);
      billboard.root.position.set(foot.x, foot.y, foot.z);
      return billboard;
    });
    const dispose = (): void => {
      for (const billboard of billboards) {
        billboard.dispose();
      }
      decorations.dispose();
      terrain.dispose();
      scene.dispose();
    };
    await Promise.all(billboards.map((billboard) => billboard.load()));
    if (thisOne !== latest) {
      dispose();
      return;
    }

    const middle = tileTopCenter(
      (map.width - 1) / 2,
      (map.height - 1) / 2,
      1,
      map.width,
      map.height,
    );
    // The trees rise above the ground: room for them at the top of the frame.
    const relief = Math.max(...map.columns.map(pileHeight)) + 1.5;
    const frameWhole = (): void => camera.zoomToFit(map.width, map.height, relief);
    camera.frameOn(middle.x, middle.y + 0.5, middle.z);
    camera.panTo(middle.x, middle.y + 0.5, middle.z);
    frameWhole();
    camera.tick(1e6);
    current?.dispose();
    current = {
      scene,
      camera,
      frameWhole,
      dispose,
      advance: (delta) => {
        camera.tick(delta);
        for (const billboard of billboards) {
          billboard.update(delta, camera.azimuth, scene.getTransformMatrix());
        }
      },
    };
  }

  new ResizeObserver(() => {
    engine.resize();
    current?.frameWhole();
    current?.camera.update();
  }).observe(canvas);
  engine.runRenderLoop(() => {
    current?.advance(engine.getDeltaTime());
    current?.scene.render();
  });

  return {
    show,
    rotate: (direction) => current?.camera.rotateByStep(direction),
    zoom: (deltaY) => current?.camera.zoomByWheel(deltaY),
  };
}
