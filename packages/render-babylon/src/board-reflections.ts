import { Camera } from "@babylonjs/core/Cameras/camera";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import type { Material } from "@babylonjs/core/Materials/material";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Node } from "@babylonjs/core/node";
import type { Scene } from "@babylonjs/core/scene";
import type { DaylightLook } from "@pokemon-tactic/render-ports";
import { type LoadedTiledMap, planTerrainFaces, TOP_FACE } from "@pokemon-tactic/view-core";
import {
  BABYLON_DIMETRIC_ELEVATION,
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_WATER_REFLECTION,
} from "./babylon-constants.js";
import { SHADOW_ONLY_LAYER, type ShadowedScenery } from "./board-daylight.js";
import { type ReflectedView, WaterReflectionSource } from "./shaders/water-reflection-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

/** From the surface to the camera under it, and as far again above. */
const REACH = 60;
const LARGEST_SIDE = 2048;
/** Left to the scenery to fold away or stand up once the camera has turned. */
const SETTLE_MS = 320;
const FADE_MS = 220;

const STILL = ["top_", "side_", "decoration_"];
const MOVING = "pokemon_mat";

/** Corners on the ground, in the world. */
interface Pool {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

interface View extends ReflectedView {
  readonly target: RenderTargetTexture;
  readonly camera: TargetCamera;
  readonly middle: Vector3;
  /** Of what the view holds. */
  readonly frustum: Plane[];
}

interface Waters {
  readonly level: number;
  readonly whole: Pool;
  readonly onBoard: Pool;
}

function isStanding(mesh: AbstractMesh): boolean {
  const material = mesh.material?.name ?? "";
  return (
    mesh.isEnabled() &&
    mesh.isVisible &&
    mesh.layerMask !== SHADOW_ONLY_LAYER &&
    STILL.some((start) => material.startsWith(start))
  );
}

/** The picture leaves empty pixels under the feet: the height is the one of the node that carries it. */
function feetOf(mesh: AbstractMesh): number {
  let node: Node = mesh;
  while (node.parent) {
    node = node.parent;
  }
  return node instanceof TransformNode ? node.getAbsolutePosition().y : 0;
}

/** Who stands in the water, or just over it. */
function isInWater(mesh: AbstractMesh, level: number): boolean {
  return (
    mesh.isEnabled() &&
    mesh.isVisible &&
    mesh.layerMask !== SHADOW_ONLY_LAYER &&
    mesh.material?.name === MOVING &&
    feetOf(mesh) < level + BABYLON_WATER_REFLECTION.standing
  );
}

/** Where the water of a map lies, at the height most of it shares; null without any. */
function watersOf(loaded: LoadedTiledMap): Waters | null {
  const { width, height } = loaded.map;
  const cells = planTerrainFaces(loaded).filter(
    ({ material, face, group }) =>
      material === "liquid" &&
      face === TOP_FACE &&
      BABYLON_WATER_REFLECTION.shareByGroup[group] !== undefined,
  );
  const count = new Map<number, number>();
  for (const { top } of cells) {
    count.set(top, (count.get(top) ?? 0) + 1);
  }
  const [most] = [...count].sort(([, one], [, other]) => other - one);
  if (most === undefined) {
    return null;
  }
  const [top] = most;
  const places = cells
    .filter((cell) => cell.top === top)
    .map((cell) => ({
      ...tileTopCenter(cell.x, cell.y, top, width, height),
      isOnBoard: cell.x >= 0 && cell.y >= 0 && cell.x < width && cell.y < height,
    }));
  const poolOf = (around: readonly { x: number; z: number }[]): Pool => ({
    minX: Math.min(...around.map(({ x }) => x)) - 0.5,
    maxX: Math.max(...around.map(({ x }) => x)) + 0.5,
    minZ: Math.min(...around.map(({ z }) => z)) - 0.5,
    maxZ: Math.max(...around.map(({ z }) => z)) + 0.5,
  });
  const onBoard = places.filter((place) => place.isOnBoard);
  return {
    level: places[0]?.y ?? 0,
    whole: poolOf(places),
    onBoard: poolOf(onBoard.length > 0 ? onBoard : places),
  };
}

export interface BoardReflections {
  setLook(look: DaylightLook | null): void;
  setMap(loaded: LoadedTiledMap): void;
  /** Once per frame, after the camera and the scenery. */
  update(deltaMs: number, azimuth: number, clouds: number): void;
  dispose(): void;
}

/**
 * What stands by the water shows in it. The camera has no perspective: what a flat water reflects only
 * depends on the side it is seen from, so the scenery is drawn once per side, by a camera under the
 * surface looking up, and only the Pokémon and the trainers on every frame.
 */
export function createBoardReflections(
  scene: Scene,
  sceneryOf: () => readonly ShadowedScenery[],
): BoardReflections {
  const source = new WaterReflectionSource();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let look: DaylightLook | null = null;
  let waters: Waters | null = null;
  let views: { readonly still: View; readonly moving: View } | null = null;
  /** The side the views are taken from. */
  let seenFrom = Number.NaN;
  let lastAzimuth = Number.NaN;
  let restedMs = 0;
  /** What the scenery was drawn from; null when it must be drawn again. */
  let drawnState: string | null = null;

  function dropView({ target, camera }: View): void {
    scene.customRenderTargets = scene.customRenderTargets.filter((each) => each !== target);
    target.dispose();
    camera.dispose();
  }

  function drop(): void {
    source.set(null);
    source.stillShare = 0;
    source.movingShare = 0;
    seenFrom = Number.NaN;
    drawnState = null;
    if (views !== null) {
      dropView(views.still);
      dropView(views.moving);
      views = null;
    }
  }

  /** Just what the pool can reflect: from any of the four sides, it is as wide and as high. */
  function viewOf(name: string, pool: Pool, level: number, highest: number): View {
    const halfWidth = (pool.maxX - pool.minX + pool.maxZ - pool.minZ) * Math.SQRT1_2 * 0.5;
    const halfHeight = halfWidth * Math.sin(BABYLON_DIMETRIC_ELEVATION);
    const camera = new TargetCamera(name, Vector3.Zero(), scene, false);
    camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
    camera.minZ = 0.1;
    camera.maxZ = 2 * REACH;
    camera.orthoLeft = -halfWidth;
    camera.orthoRight = halfWidth;
    camera.orthoBottom = -halfHeight;
    camera.orthoTop = halfHeight;
    const pixels = (half: number): number =>
      Math.min(LARGEST_SIDE, Math.ceil(2 * half * BABYLON_SPRITE_PIXELS_PER_UNIT));
    const [width, height] = [pixels(halfWidth), pixels(halfHeight)];
    const target = new RenderTargetTexture(name, { width, height }, scene, {
      generateMipMaps: false,
      samplingMode: Texture.NEAREST_SAMPLINGMODE,
    });
    target.clearColor = new Color4(0, 0, 0, 0);
    target.activeCamera = camera;
    target.setRenderingAutoClearDepthStencil(BABYLON_SPRITE_RENDERING_GROUP, false);
    // Neither the bed nor the feet of who stands in the water.
    const surface = new Plane(0, -1, 0, level);
    const ceiling = new Plane(0, 1, 0, -(level + highest));
    let { clipPlane, clipPlane2 } = scene;
    target.onBeforeRenderObservable.add(() => {
      ({ clipPlane, clipPlane2 } = scene);
      scene.clipPlane = surface;
      scene.clipPlane2 = ceiling;
    });
    target.onAfterRenderObservable.add(() => {
      scene.clipPlane = clipPlane;
      scene.clipPlane2 = clipPlane2;
    });
    scene.customRenderTargets.push(target);
    const middle = new Vector3((pool.minX + pool.maxX) / 2, level, (pool.minZ + pool.maxZ) / 2);
    return {
      target,
      camera,
      middle,
      frustum: Array.from({ length: 6 }, () => new Plane(0, 0, 0, 0)),
      texture: target,
      worldToClip: new Matrix(),
      width,
      height,
    };
  }

  /** The view of the player, turned upside down by the surface. */
  function aim({ camera, middle, worldToClip, frustum }: View, azimuth: number): void {
    const flat = Math.cos(BABYLON_DIMETRIC_ELEVATION);
    camera.position.set(
      middle.x + REACH * flat * Math.cos(azimuth),
      middle.y - REACH * Math.sin(BABYLON_DIMETRIC_ELEVATION),
      middle.z + REACH * flat * Math.sin(azimuth),
    );
    camera.setTarget(middle);
    camera.getViewMatrix(true).multiplyToRef(camera.getProjectionMatrix(true), worldToClip);
    Frustum.GetPlanesToRef(worldToClip, frustum);
  }

  function open(
    of: DaylightLook,
    { level, whole, onBoard }: Waters,
  ): { still: View; moving: View } {
    const still = viewOf("reflected-still", whole, level, BABYLON_WATER_REFLECTION.reach);
    still.target.renderList = [];
    // The scenery at rest keeps only the faces the camera sees, not those above the water.
    const showWhole = (isWhole: boolean): void => {
      for (const scenery of sceneryOf()) {
        scenery.showWhole(isWhole);
      }
    };
    still.target.onBeforeRenderObservable.add(() => showWhole(true));
    still.target.onAfterRenderObservable.add(() => showWhole(false));
    const moving = viewOf("reflected-moving", onBoard, level, REACH);
    // Babylon sorts out what is out of view for the scene, not for a texture with its own list.
    moving.target.renderListPredicate = (mesh) =>
      isInWater(mesh, level) && mesh.isInFrustum(moving.frustum);
    const isNight = of.glow.areLampsLit;
    source.set({
      level,
      still,
      moving,
      strength: isNight ? BABYLON_WATER_REFLECTION.night : BABYLON_WATER_REFLECTION.day,
    });
    return { still, moving };
  }

  function drawScenery(clouds: number): void {
    const state = [...sceneryOf().map(({ revision }) => revision), Math.round(clouds * 4)].join();
    if (views === null || state === drawnState) {
      return;
    }
    const { target, frustum } = views.still;
    // Listed before it is shown whole: what has folded away has no reflection.
    target.renderList = scene.meshes.filter(
      (mesh) => isStanding(mesh) && mesh.isInFrustum(frustum),
    );
    target.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    // Until every model is ready to be drawn, one more try on the next frame.
    if (target.isReadyForRendering()) {
      drawnState = state;
    }
  }

  // Told from its constructor, a material is not whole yet.
  const observer = scene.onNewMaterialAddedObservable.add((material: Material) => {
    queueMicrotask(() => {
      const group = material.name.match(/^water_([a-z_]+)-top/)?.[1] ?? "";
      const share = BABYLON_WATER_REFLECTION.shareByGroup[group];
      if (share !== undefined) {
        source.receive(material, share);
      }
    });
  });

  return {
    setLook(next) {
      look = next;
      drop();
    },
    setMap(loaded) {
      waters = watersOf(loaded);
      drop();
    },
    update(deltaMs, azimuth, clouds) {
      if (look === null || waters === null) {
        return;
      }
      restedMs = azimuth === lastAzimuth ? restedMs + deltaMs : 0;
      lastAzimuth = azimuth;
      if (!reducedMotion.matches) {
        source.time += deltaMs / 1000;
      }
      const step = deltaMs / FADE_MS;
      // Seen from another side, everything is reflected elsewhere: it fades out while the camera turns.
      if (restedMs === 0 && seenFrom !== azimuth) {
        source.stillShare = Math.max(0, source.stillShare - step);
        source.movingShare = Math.max(0, source.movingShare - step);
        return;
      }
      views ??= open(look, waters);
      if (seenFrom !== azimuth) {
        seenFrom = azimuth;
        aim(views.still, azimuth);
        aim(views.moving, azimuth);
        source.stillShare = 0;
        source.movingShare = 0;
        drawnState = null;
      }
      if (restedMs >= SETTLE_MS) {
        drawScenery(clouds);
      }
      source.movingShare = Math.min(1, source.movingShare + step);
      if (drawnState !== null) {
        source.stillShare = Math.min(1, source.stillShare + step);
      }
    },
    dispose() {
      drop();
      scene.onNewMaterialAddedObservable.remove(observer);
    },
  };
}
