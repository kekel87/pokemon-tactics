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
import type { Decorations } from "./babylon-decorations.js";
import { DaylightSource } from "./shaders/daylight-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

/** Out of what any camera sees: drawn in the shadow map alone. */
export const SHADOW_ONLY_LAYER = 0x20000000;

const SHADOW_MAP_SIZE = 2048;
/** Drawn again on every frame, for the few small silhouettes of the Pokémon and the trainers. */
const MOVING_SHADOW_MAP_SIZE = 1024;
/** Room around the map, in tiles, for what rises above it. */
const MARGIN = 5;

/** The materials the sun falls on, by the start of their names. */
const FACES = ["top_", "side_", "decoration_", "water_", "laid_pictures"];
const SPRITE = "pokemon_mat";
/** Among them, what stops it. The walls of an arena come and go with the camera: they do not. */
const CASTERS = ["top_", "side_", "decoration_"];
const WALL_MESH = "decoration_template_";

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
    !mesh.name.startsWith(WALL_MESH) &&
    CASTERS.some((start) => material.startsWith(start))
  );
}

export interface BoardDaylight {
  setLook(look: DaylightLook | null): void;
  setMap(loaded: LoadedTiledMap): void;
  dispose(): void;
}

/** A sun fixed over the map: it lights the faces turned to it, and everything throws a shadow. */
export function createBoardDaylight(
  scene: Scene,
  sceneryOf: () => Pick<Decorations, "showWhole" | "revision"> | null,
): BoardDaylight {
  const source = new DaylightSource();
  let look: DaylightLook | null = null;
  let map: LoadedTiledMap["map"] | null = null;
  let sun: { light: DirectionalLight; still: ShadowGenerator; moving: ShadowGenerator } | null =
    null;
  /** The scenery the still shadows were drawn from; null when they must be drawn again. */
  let drawnRevision: number | null = null;

  function drop(): void {
    source.set(null);
    if (sun === null) {
      return;
    }
    for (const shadows of [sun.still, sun.moving]) {
      const target = shadows.getShadowMap();
      scene.customRenderTargets = scene.customRenderTargets.filter((each) => each !== target);
      shadows.dispose();
    }
    sun.light.dispose();
    sun = null;
  }

  function throwShadows(
    light: DirectionalLight,
    size: number,
    casts: (mesh: AbstractMesh) => boolean,
  ): { shadows: ShadowGenerator; target: RenderTargetTexture } {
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

  function rise(): void {
    drop();
    if (look === null || map === null) {
      return;
    }
    const { width, height } = map;
    const towardsSun = new Vector3(...look.sun).normalize();
    const size = Math.hypot(width, height) + MARGIN;
    const middle = tileTopCenter((width - 1) / 2, (height - 1) / 2, 1, width, height);
    const light = new DirectionalLight("daylight", towardsSun.negate(), scene);
    // It only draws the shadow map: the colours come from the plugin.
    light.setEnabled(false);
    light.position = new Vector3(middle.x, middle.y, middle.z).addInPlace(towardsSun.scale(size));
    light.shadowFrustumSize = size;
    light.shadowMinZ = 0;
    light.shadowMaxZ = 2 * size;
    const still = throwShadows(light, SHADOW_MAP_SIZE, isStillCaster);
    const moving = throwShadows(light, MOVING_SHADOW_MAP_SIZE, isMovingCaster);
    // The scenery keeps the faces the camera sees: the sun, elsewhere, needs them all.
    still.target.onBeforeRenderObservable.add(() => sceneryOf()?.showWhole(true));
    still.target.onAfterRenderObservable.add(() => sceneryOf()?.showWhole(false));
    sun = { light, still: still.shadows, moving: moving.shadows };
    drawnRevision = null;
    source.set({ look, towardsSun, still: still.shadows, moving: moving.shadows });
  }

  /** Nothing of the map moves but what folds: its shadows are kept from one frame to the next. */
  const frameObserver = scene.onBeforeRenderObservable.add(() => {
    const target = sun?.still.getShadowMap();
    const revision = sceneryOf()?.revision ?? 0;
    if (!target || revision === drawnRevision) {
      return;
    }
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
        source.receive(material, true);
      } else if (
        !material.name.includes("lava") &&
        FACES.some((start) => material.name.startsWith(start))
      ) {
        source.receive(material, false);
      }
    });
  });

  return {
    setLook(next) {
      look = next;
      rise();
    },
    setMap(loaded) {
      map = loaded.map;
      rise();
    },
    dispose() {
      drop();
      scene.onNewMaterialAddedObservable.remove(observer);
      scene.onBeforeRenderObservable.remove(frameObserver);
    },
  };
}
