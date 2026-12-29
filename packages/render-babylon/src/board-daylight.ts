import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
// Side-effect: a ShadowGenerator needs it in the scene.
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import type { Material } from "@babylonjs/core/Materials/material";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { DaylightLook } from "@pokemon-tactic/render-ports";
import type { LoadedTiledMap } from "@pokemon-tactic/view-core";
import { DaylightSource } from "./shaders/daylight-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

/** Out of what any camera sees: drawn in the shadow map alone. */
export const SHADOW_ONLY_LAYER = 0x20000000;

const SHADOW_MAP_SIZE = 2048;
/** Room around the map, in tiles, for what rises above it. */
const MARGIN = 5;

/** The materials the sun falls on, by the start of their names. */
const FACES = ["top_", "side_", "decoration_", "water_", "laid_pictures"];
const SPRITE = "pokemon_mat";
/** Among them, what stops it. The walls of an arena come and go with the camera: they do not. */
const CASTERS = ["top_", "side_", "decoration_"];
const WALL_MESH = "decoration_template_";

function castsShadow(mesh: AbstractMesh): boolean {
  if (!mesh.isEnabled() || !mesh.isVisible) {
    return false;
  }
  if (mesh.layerMask === SHADOW_ONLY_LAYER) {
    return true;
  }
  const material = mesh.material?.name ?? "";
  return (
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
  /** The scenery keeps the faces the camera sees: the sun, elsewhere, needs them all. */
  showWholeScenery: (isWhole: boolean) => void,
): BoardDaylight {
  const source = new DaylightSource();
  let look: DaylightLook | null = null;
  let map: LoadedTiledMap["map"] | null = null;
  let sun: { light: DirectionalLight; shadows: ShadowGenerator } | null = null;

  function drop(): void {
    source.set(null);
    if (sun === null) {
      return;
    }
    const target = sun.shadows.getShadowMap();
    scene.customRenderTargets = scene.customRenderTargets.filter((each) => each !== target);
    sun.shadows.dispose();
    sun.light.dispose();
    sun = null;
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
    const shadows = new ShadowGenerator(SHADOW_MAP_SIZE, light);
    shadows.usePercentageCloserFiltering = true;
    shadows.bias = 0.0002;
    const target = shadows.getShadowMap();
    if (target === null) {
      throw new Error("Pas de carte d'ombres");
    }
    target.renderListPredicate = castsShadow;
    target.onBeforeRenderObservable.add(() => showWholeScenery(true));
    target.onAfterRenderObservable.add(() => showWholeScenery(false));
    // First: the scenery is drawn in a texture of its own, which already reads the shadows.
    scene.customRenderTargets.unshift(target);
    sun = { light, shadows };
    source.set({ look, towardsSun, shadows });
  }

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
    },
  };
}
