import { Camera } from "@babylonjs/core/Cameras/camera";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { Direction } from "@pokemon-tactic/core";
import { createFlatMap } from "@pokemon-tactic/data";
import { teamColorByIndex } from "@pokemon-tactic/render-ports";
import {
  getResolvedAtlas,
  loadedMapOf,
  loadSpriteBundle,
  loadSprites,
  worldFacingFromDirection,
} from "@pokemon-tactic/view-core";
import { hexToColor3 } from "./babylon-color.js";
import {
  BABYLON_CAMERA_AZIMUTH,
  BABYLON_CLEAR_COLOR,
  BABYLON_DIMETRIC_ELEVATION,
  BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  BABYLON_HEMI_LIGHT_INTENSITY,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
} from "./babylon-constants.js";
import { loadVoxelMesh, WIND_PERIOD_MS } from "./babylon-decorations.js";
import { MAP_GRID_ALPHA, MAP_GRID_COLOR } from "./constants.js";
import { DirectionalBillboard } from "./directional-billboard.js";
import { DecorationWindPlugin } from "./shaders/decoration-wind-plugin.js";
import {
  createTileGrid,
  type ExtrudedTerrain,
  extrudeTerrain,
  tileTopCenter,
} from "./terrain-extruder.js";

/** A model to look at. */
export interface StagedProp {
  /** Several for a moving prop: its drawings, shown one after the other. */
  readonly urls: readonly string[];
  /** The part that turns with the wind (the sails of a mill), around the middle of its own box. */
  readonly turning?: string | undefined;
  readonly footprint: readonly [number, number];
  /** World units its top moves in the wind; still without it. */
  readonly wind?: number | undefined;
  /** Where the Pokemon goes: in front of the prop unless said otherwise. */
  readonly stand?: "inside" | "on" | "under" | undefined;
}

export interface PropStageView {
  readonly prop: StagedProp;
  /** Stands beside it, to compare. */
  readonly rival: StagedProp | null;
  /** A whole field of it instead of one. */
  readonly isField: boolean;
  readonly ground: string;
  /** Size of the prop against the one it was drawn at. */
  readonly scale: number;
  /** A trainer stands at its door. */
  readonly hasTrainer: boolean;
}

/** The workbench of the voxel props: one model on real ground, beside a real Pokemon. */
export interface PropStage {
  show(view: PropStageView): Promise<void>;
  setWind(strength: number): void;
  turn(radians: number): void;
  zoom(factor: number): void;
  fps(): number;
  dispose(): void;
}

const FIELD_SIDE = 12;
const CAMERA_DISTANCE = 60;
const FRAME_MS = 110;
/** A full turn of what the wind turns. */
const TURN_MS = 14_000;
const TURNING_NAME = "turning";
/** Blades of the cell a Pokemon stands in are laid down to this height (world units), to its hips. */
const PARTED_HEIGHT = 0.44;
/** Taller than this, a plant grows around its cell and leaves the middle free: nothing to part. */
const PARTED_MAX = 1.2;

const cellsOf = (cells: number, size: number): number => Math.ceil(cells * size - 0.01);

export async function createPropStage(
  canvas: HTMLCanvasElement,
  pokemon: string,
  trainer: string,
): Promise<PropStage> {
  const engine = new Engine(canvas, false, { stencil: false, antialias: false });
  const scene = new Scene(engine);
  const { r, g, b } = BABYLON_CLEAR_COLOR;
  scene.clearColor = new Color4(r, g, b, 1);
  scene.setRenderingAutoClearDepthStencil(1, false);
  scene.setRenderingAutoClearDepthStencil(2, false);
  new HemisphericLight("hemi", new Vector3(0, 1, 0), scene).intensity =
    BABYLON_HEMI_LIGHT_INTENSITY;
  new DirectionalLight("dir", new Vector3(-1, -2, -1), scene).intensity =
    BABYLON_DIRECTIONAL_LIGHT_INTENSITY;
  const camera = new TargetCamera("props", Vector3.Zero(), scene);
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
  camera.minZ = 0.1;
  camera.maxZ = 2 * CAMERA_DISTANCE;

  await loadSpriteBundle({ version: "objets" });
  await loadSprites([pokemon, trainer]);
  const [billboard, companion] = [pokemon, trainer].map(
    (id) =>
      new DirectionalBillboard({
        scene,
        atlas: getResolvedAtlas(id),
        animation: "Idle",
        worldFacing: worldFacingFromDirection(Direction.East),
        pixelsPerWorldUnit: BABYLON_SPRITE_PIXELS_PER_UNIT,
        teamColor: teamColorByIndex(1),
      }),
  ) as [DirectionalBillboard, DirectionalBillboard];
  await Promise.all([billboard.load(), companion.load()]);

  let azimuth = BABYLON_CAMERA_AZIMUTH;
  let height = 6;
  let centre = new Vector3(0, 0, 0);
  let wave = 0;
  let strength = 1;
  let latest = 0;
  let laid: { dispose(): void }[] = [];
  let frames: Mesh[] = [];
  let turning: Mesh[] = [];
  let elapsed = 0;
  const isStill = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = 0;
  let winds: { plugin: DecorationWindPlugin; amplitude: number }[] = [];

  function aim(): void {
    const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.orthoTop = height / 2;
    camera.orthoBottom = -height / 2;
    camera.orthoLeft = (-height * ratio) / 2;
    camera.orthoRight = (height * ratio) / 2;
    const flat = Math.cos(BABYLON_DIMETRIC_ELEVATION) * CAMERA_DISTANCE;
    camera.position.set(
      centre.x + flat * Math.cos(azimuth),
      centre.y + Math.sin(BABYLON_DIMETRIC_ELEVATION) * CAMERA_DISTANCE,
      centre.z + flat * Math.sin(azimuth),
    );
    camera.setTarget(centre);
  }

  async function show(view: PropStageView): Promise<void> {
    const { prop, rival, isField, ground, scale, hasTrainer } = view;
    latest += 1;
    const thisOne = latest;
    const load = async (staged: StagedProp, size: number) => {
      const [loaded, turner] = await Promise.all([
        Promise.all(staged.urls.map((url) => loadVoxelMesh(scene, url, url))),
        staged.turning === undefined ? null : loadVoxelMesh(scene, staged.turning, TURNING_NAME),
      ]);
      const drawings = loaded.filter((drawing) => drawing !== null);
      const [first] = drawings;
      if (first === undefined || drawings.length < loaded.length) {
        throw new Error(`Model lost: ${staged.urls.join(", ")}`);
      }
      const { minimum, maximum } = first.mesh.getBoundingInfo().boundingBox;
      let highest = maximum.y;
      if (turner !== null) {
        const { center, extendSize } = turner.mesh.getBoundingInfo().boundingBox;
        const axle = center.clone();
        turner.mesh.bakeTransformIntoVertices(Matrix.Translation(-axle.x, -axle.y, -axle.z));
        turner.mesh.position = axle;
        // The loader's own turn, already in the vertices, would hide `rotation`.
        turner.mesh.rotationQuaternion = null;
        turner.mesh.parent = first.mesh;
        highest = Math.max(highest, axle.y + extendSize.y);
      }
      const plugin =
        staged.wind === undefined
          ? null
          : new DecorationWindPlugin(first.material, staged.wind, minimum.y, maximum.y - minimum.y);
      for (const { mesh } of drawings) {
        mesh.scaling.setAll(size);
        // As in combat: what a Pokemon stands in is drawn with the sprites, or the silhouette of the
        // hidden Pokemon would show through the blades.
        mesh.renderingGroupId =
          staged.stand === "inside" || staged.stand === "on" ? BABYLON_SPRITE_RENDERING_GROUP : 0;
      }
      return {
        ...staged,
        // A model looks down the grid's x axis: its width lies along y.
        footprint: [
          cellsOf(staged.footprint[1], size),
          cellsOf(staged.footprint[0], size),
        ] as const,
        mesh: first.mesh,
        meshes: drawings.map(({ mesh }) => mesh),
        plugin,
        lift: -minimum.y * size,
        height: (highest - minimum.y) * size,
      };
    };
    const [main, other] = await Promise.all([
      load(prop, scale),
      rival === null ? null : load(rival, 1),
    ]);
    const models = other === null ? [main] : [main, other];
    if (thisOne !== latest) {
      for (const mesh of models.flatMap(({ meshes }) => meshes)) {
        mesh.dispose(false, true);
      }
      return;
    }
    for (const old of laid) {
      old.dispose();
    }

    const [cellsWide, cellsDeep] = main.footprint;
    const isCover = prop.stand === "inside" || prop.stand === "on";
    const side = isField
      ? FIELD_SIDE
      : Math.max(cellsWide, cellsDeep) + 4 + (rival?.footprint[0] ?? 0);
    const map = createFlatMap({
      id: "objets",
      name: "Objets",
      width: side,
      height: side,
      blockId: ground,
    });
    const terrain: ExtrudedTerrain = extrudeTerrain(scene, loadedMapOf(map));
    const grid = createTileGrid(scene, loadedMapOf(map));
    grid.color = hexToColor3(MAP_GRID_COLOR);
    grid.alpha = MAP_GRID_ALPHA;
    /** `x` and `y`: the first cell of the footprint. */
    const place = (mesh: Mesh, of: (typeof models)[number], x: number, y: number): void => {
      const top = tileTopCenter(
        x + (of.footprint[0] - 1) / 2,
        y + (of.footprint[1] - 1) / 2,
        1,
        side,
        side,
      );
      mesh.position.set(top.x, top.y + of.lift, top.z);
    };
    // The grid's first cell is at the back of the default view: the Pokemon stands in front.
    const start = 1;
    const middle = Math.floor(FIELD_SIDE / 2);
    const besideField = isCover ? { x: middle, y: middle } : { x: side - 1, y: side - 1 };
    const door = { x: start + cellsWide, y: start + Math.floor(cellsDeep / 2) };
    const spot = isField
      ? besideField
      : prop.stand === "under"
        ? { x: start, y: start + Math.floor(cellsDeep / 2) }
        : hasTrainer
          ? { x: door.x, y: door.y + 1 }
          : { x: start, y: start + cellsDeep };
    const layCopy = (x: number, y: number): void => {
      const copy = main.mesh.clone(`prop_${x}_${y}`);
      place(copy, main, x, y);
      if (prop.stand === "inside" && main.height < PARTED_MAX && x === spot.x && y === spot.y) {
        copy.scaling.y = Math.min(1, PARTED_HEIGHT / main.height);
      }
    };
    if (isField) {
      const step = Math.max(cellsWide, cellsDeep);
      for (let x = 0; x + cellsWide <= side; x += step) {
        for (let y = 0; y + cellsDeep <= side; y += step) {
          layCopy(x, y);
        }
      }
      main.mesh.setEnabled(false);
    } else {
      for (const mesh of main.meshes) {
        place(mesh, main, start, start);
      }
      if (isCover) {
        layCopy(spot.x, spot.y);
      }
    }
    frames = isField ? [] : main.meshes;
    for (const [rank, mesh] of main.meshes.entries()) {
      mesh.setEnabled(rank === 0 && !isField);
    }
    if (other !== null) {
      place(other.mesh, other, start + cellsWide + 1, start);
    }
    const stands = [
      { who: billboard, at: spot },
      { who: companion, at: door },
    ];
    for (const { who, at } of stands) {
      const foot = tileTopCenter(at.x, at.y, 1, side, side);
      who.root.position.set(foot.x, foot.y, foot.z);
    }
    companion.root.setEnabled(hasTrainer && !isField);
    turning = scene.meshes.filter(
      (mesh): mesh is Mesh => mesh instanceof Mesh && mesh.name.endsWith(TURNING_NAME),
    );

    laid = [
      terrain,
      grid,
      {
        dispose: () => {
          for (const mesh of scene.meshes.filter(({ name }) => name.startsWith("prop_"))) {
            mesh.dispose();
          }
        },
      },
      ...models.flatMap(({ meshes }) =>
        meshes.map((mesh) => ({ dispose: () => mesh.dispose(false, true) })),
      ),
    ];
    winds = models.flatMap(({ plugin, wind }) =>
      plugin === null || wind === undefined ? [] : [{ plugin, amplitude: wind }],
    );
    blow();
    const tallest = Math.max(...models.map((model) => model.height));
    const seen = isField
      ? { x: (side - 1) / 2, y: (side - 1) / 2 }
      : {
          x: start + (cellsWide + (other === null ? 0 : other.footprint[0])) / 2,
          y: start + cellsDeep / 2,
        };
    const target = tileTopCenter(seen.x, seen.y, 1, side, side);
    centre = new Vector3(target.x, target.y + tallest * 0.38, target.z);
    const wide = cellsWide + cellsDeep + (other === null ? 0 : other.footprint[0]);
    height = isField ? side * 0.95 : tallest * 0.9 + wide * 0.55 + 1;
    aim();
  }

  function blow(): void {
    for (const { plugin, amplitude } of winds) {
      plugin.amplitude = amplitude * strength;
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    engine.resize();
    aim();
  });
  resizeObserver.observe(canvas);
  engine.runRenderLoop(() => {
    const delta = engine.getDeltaTime();
    const moved = isStill.matches ? 0 : delta;
    wave = (wave + (2 * Math.PI * moved) / WIND_PERIOD_MS) % (2 * Math.PI);
    for (const { plugin } of winds) {
      plugin.time = wave;
    }
    angle = (angle + (2 * Math.PI * moved * strength) / TURN_MS) % (2 * Math.PI);
    for (const mesh of turning) {
      mesh.rotation.z = angle;
    }
    elapsed += moved;
    if (frames.length > 1) {
      const shown = Math.floor(elapsed / FRAME_MS) % frames.length;
      for (const [rank, mesh] of frames.entries()) {
        mesh.setEnabled(rank === shown);
      }
    }
    for (const who of [billboard, companion]) {
      who.update(delta, azimuth, scene.getTransformMatrix());
    }
    scene.render();
  });

  return {
    show,
    setWind(next) {
      strength = next;
      blow();
    },
    turn(radians) {
      azimuth += radians;
      aim();
    },
    zoom(factor) {
      height = Math.min(40, Math.max(1.5, height * factor));
      aim();
    },
    fps: () => engine.getFps(),
    dispose() {
      resizeObserver.disconnect();
      engine.stopRenderLoop();
      billboard.dispose();
      companion.dispose();
      scene.dispose();
      engine.dispose();
    },
  };
}
