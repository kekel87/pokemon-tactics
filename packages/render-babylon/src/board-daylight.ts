import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
// Side-effect: a ShadowGenerator needs it in the scene.
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import type { Material } from "@babylonjs/core/Materials/material";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { DaylightLook } from "@pokemon-tactic/render-ports";
import type { LoadedTiledMap } from "@pokemon-tactic/view-core";
import { type DaylightShadows, DaylightSource } from "./shaders/daylight-plugin.js";
import type { BoardGround } from "./shaders/haze.js";
import { tileTopCenter } from "./terrain-extruder.js";

/** Out of what any camera sees: drawn in the shadow map alone. */
export const SHADOW_ONLY_LAYER = 0x20000000;

const SHADOW_MAP_SIZE = 2048;
/** Past that many tiles across, the shadows would lose their pixels. */
const WIDEST_FOR_SIZE = 40;
/** Drawn again on every frame, for the few small silhouettes of the Pokémon and the trainers. */
const MOVING_SHADOW_MAP_SIZE = 1024;
/** Room around the map, in tiles, for what rises above it. */
const MARGIN = 5;

/** The materials the sun falls on, by the start of their names. */
const FACES = ["top_", "side_", "decoration_", "water_", "laid_pictures"];
const SPRITE = "pokemon_mat";
const CROWD = "crowd_";
/** Among them, what stops it. */
const CASTERS = ["top_", "side_", "decoration_"];

function isMovingCaster(mesh: AbstractMesh): boolean {
  return mesh.layerMask === SHADOW_ONLY_LAYER && mesh.isEnabled() && mesh.isVisible;
}

function isStillCaster(mesh: AbstractMesh): boolean {
  const material = mesh.material?.name ?? "";
  return (
    mesh.isEnabled() &&
    mesh.isVisible &&
    mesh.layerMask !== SHADOW_ONLY_LAYER &&
    mesh.renderingGroupId === 0 &&
    CASTERS.some((start) => material.startsWith(start))
  );
}

/** What the camera folds or takes apart, and the sun sees whole. */
export interface ShadowedScenery {
  showWhole(isWhole: boolean): void;
  readonly revision: number;
}

export interface BoardDaylight {
  /** 0 under a clear sky, 1 under clouds: the shadows fade with the sun. */
  setClouds(share: number): void;
  setLook(look: DaylightLook | null): void;
  setMap(loaded: LoadedTiledMap): void;
  dispose(): void;
}

/**
 * A sun fixed over the map: it lights the faces turned to it, and everything throws a shadow, unless
 * `hasShadows` is false: the colours of the hour alone.
 */
export function createBoardDaylight(
  scene: Scene,
  sceneryOf: () => readonly ShadowedScenery[],
  onBoard: (board: BoardGround) => void,
  hasShadows: boolean,
): BoardDaylight {
  const source = new DaylightSource();
  let look: DaylightLook | null = null;
  let map: LoadedTiledMap | null = null;
  let sun: DaylightShadows | null = null;
  /** The scenery the still shadows were drawn from; null when they must be drawn again. */
  let drawnRevision: string | null = null;

  const showWhole = (isWhole: boolean): void => {
    for (const scenery of sceneryOf()) {
      scenery.showWhole(isWhole);
    }
  };

  function drop(): void {
    source.set(null);
    if (sun === null) {
      return;
    }
    for (const shadows of [sun.still, sun.moving]) {
      const target = shadows.getShadowMap();
      scene.customRenderTargets = scene.customRenderTargets.filter((each) => each !== target);
      const light = shadows.getLight();
      shadows.dispose();
      light.dispose();
    }
    sun = null;
  }

  function throwShadows(
    { middle, towardsSun, across }: { middle: Vector3; towardsSun: Vector3; across: number },
    size: number,
    casts: (mesh: AbstractMesh) => boolean,
  ): { shadows: ShadowGenerator; target: RenderTargetTexture } {
    const light = new DirectionalLight("daylight", towardsSun.negate(), scene);
    // It only draws the shadow map: the colours come from the plugin.
    light.setEnabled(false);
    light.position = middle.add(towardsSun.scale(across));
    light.shadowFrustumSize = across;
    light.shadowMinZ = 0;
    light.shadowMaxZ = 2 * across;
    const shadows = new ShadowGenerator(size, light);
    shadows.usePercentageCloserFiltering = true;
    shadows.bias = 0.0002;
    const target = shadows.getShadowMap();
    if (target === null) {
      throw new Error("Pas de carte d'ombres");
    }
    target.renderListPredicate = casts;
    // First: the scenery is drawn in a texture of its own, which already reads the shadows.
    scene.customRenderTargets.unshift(target);
    return { shadows, target };
  }

  function shadowsFrom(
    towardsSun: Vector3,
    middle: Vector3,
    { map: { width, height }, margin }: LoadedTiledMap,
  ): DaylightShadows {
    const across = Math.hypot(width, height) + MARGIN;
    const whole = Math.hypot(width + 2 * margin, height + 2 * margin) + MARGIN;
    const still = throwShadows(
      { middle, towardsSun, across: whole },
      whole > WIDEST_FOR_SIZE ? 2 * SHADOW_MAP_SIZE : SHADOW_MAP_SIZE,
      isStillCaster,
    );
    const moving = throwShadows(
      { middle, towardsSun, across },
      MOVING_SHADOW_MAP_SIZE,
      isMovingCaster,
    );
    still.target.onAfterRenderObservable.add(() => showWhole(false));
    return { still: still.shadows, moving: moving.shadows };
  }

  function rise(): void {
    drop();
    if (look === null || map === null) {
      return;
    }
    const { width, height } = map.map;
    const towardsSun = new Vector3(...look.sun).normalize();
    const { x, y, z } = tileTopCenter((width - 1) / 2, (height - 1) / 2, 1, width, height);
    const middle = new Vector3(x, y, z);
    // A column of the map is not always along x: its corners say how far it goes.
    const corner = tileTopCenter(0, 0, 1, width, height);
    const board = [
      middle.x,
      middle.z,
      Math.abs(corner.x - middle.x) + 0.5,
      Math.abs(corner.z - middle.z) + 0.5,
    ] as const;
    onBoard(board);
    sun = hasShadows ? shadowsFrom(towardsSun, middle, map) : null;
    drawnRevision = null;
    source.set({ look, towardsSun, shadows: sun, board });
  }

  /** Nothing of the map moves for the sun: its shadows are kept from one frame to the next. */
  const frameObserver = scene.onBeforeRenderObservable.add(() => {
    const target = sun?.still.getShadowMap();
    const revision = sceneryOf()
      .map((scenery) => scenery.revision)
      .join();
    if (!target || revision === drawnRevision) {
      return;
    }
    // Before the target lists what it draws; it is drawn, and told so, before the camera looks.
    showWhole(true);
    target.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    // Until every model is ready to be drawn, one more try on the next frame.
    if (target.isReadyForRendering()) {
      drawnRevision = revision;
    }
  });

  // Told from its constructor, a material is not whole yet.
  const observer = scene.onNewMaterialAddedObservable.add((material: Material) => {
    queueMicrotask(() => {
      if (material.name.startsWith(SPRITE)) {
        source.receive(material, "sprite");
      } else if (material.name.startsWith(CROWD)) {
        source.receive(material, "crowd");
      } else if (FACES.some((start) => material.name.startsWith(start))) {
        source.receive(material, material.name.includes("lava") ? "glowing" : "faces");
      }
    });
  });

  return {
    setClouds(share) {
      source.clouds = share;
    },
    setLook(next) {
      look = next;
      rise();
    },
    setMap(loaded) {
      map = loaded;
      rise();
    },
    dispose() {
      drop();
      scene.onNewMaterialAddedObservable.remove(observer);
      scene.onBeforeRenderObservable.remove(frameObserver);
    },
  };
}
