import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { type CustomMap, createFlatMap } from "@pokemon-tactic/data";
import { HighlightKind, teamColorByIndex } from "@pokemon-tactic/render-ports";
import {
  getResolvedAtlas,
  isLiquidGroup,
  loadedMapOf,
  loadSpriteBundle,
  loadSprites,
} from "@pokemon-tactic/view-core";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_CLEAR_COLOR,
  BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  BABYLON_HEMI_LIGHT_INTENSITY,
  BABYLON_LIQUID_DEPTH_RATIO,
  BABYLON_LIQUID_FOAM_COLOR_DEFAULT,
  BABYLON_LIQUID_SURFACE_RATIO,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
} from "./babylon-constants.js";
import { loadVoxelMesh, WIND_PERIOD_MS } from "./babylon-decorations.js";
import { createTileHighlights } from "./babylon-tile-highlights.js";
import { MAP_GRID_ALPHA, MAP_GRID_COLOR } from "./constants.js";
import { DirectionalBillboard } from "./directional-billboard.js";
import { IsometricCamera } from "./isometric-camera.js";
import { DecorationWindPlugin } from "./shaders/decoration-wind-plugin.js";
import { createTileGrid, tileTopCenter } from "./terrain-extruder.js";
import { createVoxelTerrain } from "./voxel-terrain.js";

const VOXEL = 1 / BABYLON_SPRITE_PIXELS_PER_UNIT;

/** A floor drawn over the ground lies this far above it: the lit cells go over it. */
const FLOOR_CLEARANCE = 0.01;

/** World direction each side looks away from the map, by the edge of the grid it stands on. */
const OUTWARD = {
  "x-min": [0, -1],
  "y-min": [-1, 0],
  "x-max": [0, 1],
  "y-max": [1, 0],
} as const;
export type DecorEdge = keyof typeof OUTWARD;

export interface DecorSide {
  readonly edge: DecorEdge;
  /** Goes down into the ground when it stands between the camera and the map. */
  readonly url: string;
  /** Voxels it leaves above the ground once down. */
  readonly keep: number;
  /** World units from the edge of the map, outwards. */
  readonly offset: number;
}

export interface DecorProp {
  readonly url: string;
  /** Its middle, in cells: 0 is the middle of the first one. */
  readonly x: number;
  readonly y: number;
  /** Quarter turns from looking at the default camera's left. */
  readonly turns?: number;
  readonly wind?: number;
  /** World units above the ground. */
  readonly lift?: number;
}

export interface DecorCell {
  readonly x: number;
  readonly y: number;
}

export interface DecorScene {
  readonly map: CustomMap;
  /** Where one fights: the grid is drawn there only. */
  readonly arena: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly sides: readonly DecorSide[];
  readonly props: readonly DecorProp[];
  readonly sprites: readonly {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly team: number;
    /** Quarter turns from the default camera. */
    readonly turns: number;
    /** World units above the ground, on what stands under it. */
    readonly lift?: number;
  }[];
  /** The cells a turn would light, shown on demand. */
  readonly marks: { readonly move: readonly DecorCell[]; readonly attack: readonly DecorCell[] };
  /** Height to keep in the frame, in cubes. */
  readonly relief: number;
  /** Cells to keep in the frame around the map, for sides deeper than a wall. */
  readonly margin?: number;
}

/** The workbench of walls and fronts: a map seen by the game's camera, with its theatre around. */
export interface DecorStage {
  show(scene: DecorScene): Promise<void>;
  rotate(direction: -1 | 1): void;
  zoom(deltaY: number): void;
  /** Lights the cells of a turn, or puts them out; kept from one scene to the next. */
  showMarks(isShown: boolean): void;
  dispose(): void;
}

/** 0 for a side in front of the map, 1 behind it: down before it hides, up once it no longer can. */
function raisedShare(edge: DecorEdge, azimuth: number): number {
  const [x, z] = OUTWARD[edge];
  const towardsCamera = x * Math.cos(azimuth) + z * Math.sin(azimuth);
  const share = Math.min(1, Math.max(0, -towardsCamera / Math.SQRT1_2));
  return share * share * (3 - 2 * share);
}

/** A loaded model carries a quaternion, which wins over plain angles. */
function standTurned(mesh: Mesh, angle: number): void {
  mesh.rotationQuaternion = null;
  mesh.rotation.y = angle;
}

export async function createDecorStage(canvas: HTMLCanvasElement): Promise<DecorStage> {
  const engine = new Engine(canvas, false, { stencil: false, antialias: false });
  await loadSpriteBundle({ version: "interieurs" });
  let current: {
    scene: Scene;
    camera: IsometricCamera;
    frameWhole: () => void;
    advance: (delta: number) => void;
    dispose: () => void;
    lightCells: () => void;
  } | null = null;
  let hasMarks = false;
  let latest = 0;

  async function show(view: DecorScene): Promise<void> {
    latest += 1;
    const thisOne = latest;
    const scene = new Scene(engine);
    const { r, g, b } = BABYLON_CLEAR_COLOR;
    scene.clearColor = new Color4(r, g, b, 1);
    scene.setRenderingAutoClearDepthStencil(1, false);
    scene.setRenderingAutoClearDepthStencil(2, false);
    new HemisphericLight("hemi", new Vector3(0, 1, 0), scene).intensity =
      BABYLON_HEMI_LIGHT_INTENSITY;
    const sun = new DirectionalLight("dir", new Vector3(-1, -2, -1), scene);
    sun.intensity = BABYLON_DIRECTIONAL_LIGHT_INTENSITY;
    // Walls and fronts always face the camera: lit from where it stands, none is ever in the shade.
    const wallLight = new DirectionalLight("walls", new Vector3(-1, -2, -1), scene);
    wallLight.intensity = BABYLON_DIRECTIONAL_LIGHT_INTENSITY * 1.4;
    const camera = new IsometricCamera(scene, engine);
    scene.activeCamera = camera.camera;

    const { map, arena } = view;
    const terrain = createVoxelTerrain(scene, map);
    const { width, height } = arena;
    const grid = createTileGrid(
      scene,
      loadedMapOf(createFlatMap({ id: "arena", name: "", width, height, blockId: "grass" })),
    );
    grid.position.x = arena.y + (height - map.height) / 2;
    grid.position.z = arena.x + (width - map.width) / 2;
    grid.color = hexToColor3(MAP_GRID_COLOR);
    grid.alpha = MAP_GRID_ALPHA;
    const spot = (x: number, y: number) => tileTopCenter(x, y, 1, map.width, map.height);
    const ground = spot(0, 0).y;
    const { visualTiles } = loadedMapOf(map);
    const isLiquidAt = (x: number, y: number): boolean => {
      const group = visualTiles[y]?.[x]?.group;
      return group !== undefined && isLiquidGroup(group);
    };
    const highlights = createTileHighlights(
      scene,
      () => 1 + FLOOR_CLEARANCE,
      isLiquidAt,
      map.width,
      map.height,
    );
    const lightCells = (): void => {
      highlights.set(HighlightKind.Move, hasMarks ? view.marks.move : []);
      highlights.set(HighlightKind.Attack, hasMarks ? view.marks.attack : []);
    };

    const load = async (url: string) => {
      const model = await loadVoxelMesh(scene, url, url);
      if (model === null) {
        throw new Error(`Model lost: ${url}`);
      }
      // A floor this wide would mirror the sun as one white patch.
      model.material.specularColor = Color3.Black();
      return model;
    };
    const winds: DecorationWindPlugin[] = [];
    const walls: { mesh: Mesh; edge: DecorEdge; drop: number }[] = [];
    const templates = new Map<string, ReturnType<typeof load>>();
    const placeProp = async ({ url, x, y, turns = 0, wind, lift = 0 }: DecorProp) => {
      const known = templates.get(url);
      const template =
        known ??
        load(url).then((model) => {
          if (wind !== undefined) {
            const { minimum, maximum } = model.mesh.getBoundingInfo().boundingBox;
            winds.push(
              new DecorationWindPlugin(model.material, wind, minimum.y, maximum.y - minimum.y),
            );
          }
          return model;
        });
      templates.set(url, template);
      const { mesh: first } = await template;
      const mesh = known === undefined ? first : first.clone(`${url}_${x}_${y}`);
      const at = spot(x, y);
      mesh.position.set(at.x, ground + lift, at.z);
      standTurned(mesh, (turns * Math.PI) / 2);
    };
    const placeSide = async ({ edge, url, keep, offset }: DecorSide) => {
      const { mesh, material } = await load(url);
      sun.excludedMeshes.push(mesh);
      wallLight.includedOnlyMeshes.push(mesh);
      const [x, z] = OUTWARD[edge];
      mesh.position.set(x * (map.height / 2 + offset), ground, z * (map.width / 2 + offset));
      standTurned(mesh, Math.atan2(-x, -z));
      const drop = mesh.getBoundingInfo().boundingBox.maximum.y - keep * VOXEL;
      if (drop > 0) {
        // What has gone under the ground is not drawn: the map has no thickness to hide it.
        material.clipPlane = new Plane(0, -1, 0, ground);
        walls.push({ mesh, edge, drop });
      }
    };
    await loadSprites(view.sprites.map(({ id }) => id));
    const billboards = view.sprites.map(
      ({ id, team, turns }) =>
        new DirectionalBillboard({
          scene,
          atlas: getResolvedAtlas(id),
          animation: "Idle",
          worldFacing: Math.PI / 4 + (turns * Math.PI) / 2,
          pixelsPerWorldUnit: BABYLON_SPRITE_PIXELS_PER_UNIT,
          teamColor: teamColorByIndex(team),
        }),
    );
    await Promise.all([
      ...view.props.map(placeProp),
      ...view.sides.map(placeSide),
      ...billboards.map((billboard) => billboard.load()),
    ]);
    const dispose = (): void => {
      for (const billboard of billboards) {
        billboard.dispose();
      }
      terrain.dispose();
      scene.dispose();
    };
    if (thisOne !== latest) {
      dispose();
      return;
    }
    const cube = ground - tileTopCenter(0, 0, 0, map.width, map.height).y;
    for (const [index, { x, y, lift = 0 }] of view.sprites.entries()) {
      const at = spot(x, y);
      const isWading = isLiquidAt(x, y);
      const depth = isWading ? cube * (1 - BABYLON_LIQUID_DEPTH_RATIO) : 0;
      billboards[index]?.root.position.set(at.x, at.y + lift - depth, at.z);
      billboards[index]?.setSubmerged(
        isWading,
        cube * (BABYLON_LIQUID_SURFACE_RATIO - BABYLON_LIQUID_DEPTH_RATIO),
        isWading ? hexToColor3(BABYLON_LIQUID_FOAM_COLOR_DEFAULT) : null,
      );
    }
    lightCells();

    const margin = 1 + 2 * (view.margin ?? 0);
    const frameWhole = (): void =>
      camera.zoomToFit(map.width + margin, map.height + margin, view.relief);
    camera.frameOn(0, ground + 0.6, 0);
    camera.panTo(0, ground + 0.6, 0);
    frameWhole();
    camera.tick(1e6);
    let wave = 0;
    current?.dispose();
    current = {
      scene,
      camera,
      frameWhole,
      dispose,
      lightCells,
      advance: (delta) => {
        camera.tick(delta);
        wallLight.direction.set(
          -Math.SQRT2 * Math.cos(camera.azimuth),
          -2,
          -Math.SQRT2 * Math.sin(camera.azimuth),
        );
        wave = (wave + (2 * Math.PI * delta) / WIND_PERIOD_MS) % (2 * Math.PI);
        for (const wind of winds) {
          wind.time = wave;
        }
        for (const { mesh, edge, drop } of walls) {
          mesh.position.y = ground - drop * (1 - raisedShare(edge, camera.azimuth));
        }
        for (const billboard of billboards) {
          billboard.update(delta, camera.azimuth, scene.getTransformMatrix());
        }
      },
    };
  }

  const resizeObserver = new ResizeObserver(() => {
    engine.resize();
    current?.frameWhole();
    current?.camera.update();
  });
  resizeObserver.observe(canvas);
  engine.runRenderLoop(() => {
    current?.advance(engine.getDeltaTime());
    current?.scene.render();
  });

  return {
    show,
    rotate: (direction) => current?.camera.rotateByStep(direction),
    zoom: (deltaY) => current?.camera.zoomByWheel(deltaY),
    showMarks(isShown) {
      hasMarks = isShown;
      current?.lightCells();
    },
    dispose() {
      latest += 1;
      resizeObserver.disconnect();
      engine.stopRenderLoop();
      current?.dispose();
      engine.dispose();
    },
  };
}
