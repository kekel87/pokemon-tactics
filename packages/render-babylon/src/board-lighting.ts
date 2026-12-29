import { Constants } from "@babylonjs/core/Engines/constants";
import type { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { BoardGlow } from "@pokemon-tactic/render-ports";
import type { LoadedTiledMap } from "@pokemon-tactic/view-core";
import {
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_PREVIEW_ALPHA_INDEX,
} from "./babylon-constants.js";
import { type BoardLight, BoardLights } from "./shaders/board-light-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

const LAMP = { color: new Color3(1, 0.74, 0.36), reach: 4.2, strength: 1.5, rise: 43 };
const LAVA = { color: new Color3(1, 0.46, 0.04), reach: 5, strength: 1.9, rise: 22 };
/** The lava is lit by patches of that many tiles a side. */
const LAVA_PATCH = 4;
const MOST_STANDING = 12;
const HALO_SIZE = 2.2;

/** The materials the lights fall on, by the start of their names. */
const RELIEF = ["top_", "side_", "decoration_"];
const FLAT = ["pokemon_mat", "water_"];

function standingLights(loaded: LoadedTiledMap): { lamps: BoardLight[]; lava: BoardLight[] } {
  const { width, height } = loaded.map;
  const above = (x: number, y: number, rise: number): Vector3 => {
    const level = loaded.visualTiles[Math.round(y)]?.[Math.round(x)]?.height ?? 0;
    const top = tileTopCenter(x, y, level, width, height);
    return new Vector3(top.x, top.y + rise / BABYLON_SPRITE_PIXELS_PER_UNIT, top.z);
  };
  const lamps = loaded.decorationObjects
    .filter((each) => each.kind === "prop:lampadaire")
    .map((each) => ({ ...LAMP, position: above(each.anchorX, each.anchorY, LAMP.rise) }));

  const patches = new Map<string, { x: number; y: number }[]>();
  for (const [y, row] of loaded.visualTiles.entries()) {
    for (const [x, tile] of row.entries()) {
      if (tile.group === "lava") {
        const key = `${Math.floor(x / LAVA_PATCH)},${Math.floor(y / LAVA_PATCH)}`;
        patches.set(key, [...(patches.get(key) ?? []), { x, y }]);
      }
    }
  }
  const lava = [...patches.values()]
    .sort((one, other) => other.length - one.length)
    .map((tiles) => {
      const x = tiles.reduce((sum, tile) => sum + tile.x, 0) / tiles.length;
      const y = tiles.reduce((sum, tile) => sum + tile.y, 0) / tiles.length;
      return { ...LAVA, position: above(x, y, LAVA.rise) };
    });
  return { lamps, lava: lava.slice(0, Math.max(0, MOST_STANDING - lamps.length)) };
}

/** A soft round of light around each lamp: its glass alone does not look lit. */
function createHalos(scene: Scene, lamps: readonly BoardLight[]): { dispose(): void } {
  const side = 32;
  const pixels = new Uint8Array(side * side * 4);
  for (let at = 0; at < side * side; at++) {
    const x = ((at % side) + 0.5) / side - 0.5;
    const y = (Math.floor(at / side) + 0.5) / side - 0.5;
    const near = Math.max(0, 1 - 2 * Math.hypot(x, y));
    pixels.set([255, 255, 255, 255 * near * near], at * 4);
  }
  const texture = RawTexture.CreateRGBATexture(pixels, side, side, scene, false, false);
  texture.hasAlpha = true;
  const material = new StandardMaterial("lamp_halo", scene);
  material.disableLighting = true;
  material.emissiveColor = LAMP.color;
  material.opacityTexture = texture;
  material.alphaMode = Constants.ALPHA_ADD;
  material.disableDepthWrite = true;
  const halos = lamps.map(({ position }) => {
    const halo = CreatePlane("lamp_halo", { size: HALO_SIZE }, scene);
    halo.position.copyFrom(position);
    halo.billboardMode = Mesh.BILLBOARDMODE_ALL;
    halo.material = material;
    halo.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
    halo.alphaIndex = BABYLON_TILE_PREVIEW_ALPHA_INDEX;
    halo.isPickable = false;
    return halo;
  });
  return {
    dispose() {
      for (const halo of halos) {
        halo.dispose();
      }
      material.dispose();
      texture.dispose();
    },
  };
}

export interface BoardLighting {
  setLook(look: BoardGlow | null): void;
  setMap(loaded: LoadedTiledMap): void;
  /** The attacks first, then what stands on the map. */
  update(moving: readonly BoardLight[]): void;
  dispose(): void;
}

/** Lamps, lava and attacks that light the ground, the scenery and the Pokémon around them. */
export function createBoardLighting(scene: Scene): BoardLighting {
  const lights = new BoardLights();
  let standing: ReturnType<typeof standingLights> = { lamps: [], lava: [] };
  let areLampsLit = false;
  let halos: { dispose(): void } | null = null;
  const showHalos = (): void => {
    halos?.dispose();
    halos = areLampsLit ? createHalos(scene, standing.lamps) : null;
  };
  const receive = (material: Material): void => {
    // The lava gives light, and gets none: it keeps its own colours.
    if (material.name.includes("lava")) {
      return;
    }
    if (FLAT.some((start) => material.name.startsWith(start))) {
      lights.receive(material, false);
    } else if (RELIEF.some((start) => material.name.startsWith(start))) {
      lights.receive(material, true);
    }
  };
  // Told from its constructor, a material is not whole yet.
  const observer = scene.onNewMaterialAddedObservable.add((material) => {
    queueMicrotask(() => receive(material));
  });
  return {
    setLook(look) {
      lights.strength = look?.lights ?? 0;
      lights.setAmbient(look?.ambient ?? null);
      areLampsLit = look?.areLampsLit === true;
      showHalos();
    },
    setMap(loaded) {
      standing = standingLights(loaded);
      showHalos();
    },
    update(moving) {
      if (lights.ambient !== null) {
        lights.show([...moving, ...(areLampsLit ? standing.lamps : []), ...standing.lava]);
      }
    },
    dispose() {
      halos?.dispose();
      scene.onNewMaterialAddedObservable.remove(observer);
    },
  };
}
