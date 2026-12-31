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
import { groundHeightAt, type LoadedTiledMap } from "@pokemon-tactic/view-core";
import {
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_TILE_PREVIEW_ALPHA_INDEX,
} from "./babylon-constants.js";
import { type BoardLight, BoardLights } from "./shaders/board-light-plugin.js";
import { tileTopCenter } from "./terrain-extruder.js";

interface Glow {
  readonly color: Color3;
  /** In tiles. */
  readonly reach: number;
  readonly strength: number;
  /** Sprite pixels above the ground. */
  readonly rise: number;
  /** Tiles across the soft round of light drawn around it: the glass of a lamp does not look lit alone. */
  readonly halo: number;
}

/** What gives light on a map once its lamps are lit, by the kind of the object. */
const GLOWING_OBJECTS: Readonly<Record<string, Glow>> = {
  "prop:lampadaire": {
    color: new Color3(1, 0.74, 0.36),
    reach: 4.2,
    strength: 1.5,
    rise: 43,
    halo: 2.2,
  },
  "prop:tourbiere-lanterne": {
    color: new Color3(1, 0.74, 0.36),
    reach: 4,
    strength: 1.5,
    rise: 26,
    halo: 2,
  },
  "prop:champignons-lueur": {
    color: new Color3(0.2, 0.95, 0.85),
    reach: 2.8,
    strength: 1.3,
    rise: 8,
    halo: 1.3,
  },
  "prop:cristaux": {
    color: new Color3(0.66, 0.42, 1),
    reach: 3.2,
    strength: 1.4,
    rise: 16,
    halo: 1.6,
  },
  "prop:arene-feu": {
    color: new Color3(1, 0.5, 0.14),
    reach: 4.6,
    strength: 1.8,
    rise: 28,
    halo: 2.2,
  },
  "prop:arene-electrik-bobine": {
    color: new Color3(1, 0.86, 0.3),
    reach: 3.6,
    strength: 1.3,
    rise: 34,
    halo: 1.8,
  },
  "prop:projecteur": {
    color: new Color3(1, 0.95, 0.82),
    reach: 7,
    strength: 1.3,
    rise: 19,
    halo: 2,
  },
};
const LAVA = { color: new Color3(1, 0.46, 0.04), reach: 5, strength: 1.9, rise: 22 };
/** The lava is lit by patches of that many tiles a side. */
const LAVA_PATCH = 4;
/** The lights hung under the ceiling of a room, out of sight, one every so many tiles. */
const CEILING = {
  color: new Color3(1, 0.76, 0.44),
  reach: 6.2,
  strength: 0.95,
  rise: 84,
  spacing: 5.5,
};
const MOST_STANDING = 12;

/** The materials the lights fall on, by the start of their names. */
const RELIEF = ["top_", "side_", "decoration_"];
const FLAT = ["pokemon_mat", "water_"];

type HaloedLight = BoardLight & { readonly halo: number };

interface StandingLights {
  readonly lamps: readonly HaloedLight[];
  readonly ceiling: readonly BoardLight[];
  readonly lava: readonly BoardLight[];
}

/** Under the ceiling of a room, the lamps stand in rows, as far from the walls as from one another. */
function ceilingPlaces({ width, height }: LoadedTiledMap["map"]): { x: number; y: number }[] {
  const spread = (length: number): number[] => {
    const count = Math.max(1, Math.round(length / CEILING.spacing));
    return Array.from({ length: count }, (_, index) => ((index + 0.5) * length) / count - 0.5);
  };
  return spread(height).flatMap((y) => spread(width).map((x) => ({ x, y })));
}

function standingLights(loaded: LoadedTiledMap, isRoom: boolean): StandingLights {
  const { width, height } = loaded.map;
  const above = (x: number, y: number, rise: number): Vector3 => {
    const level = groundHeightAt(loaded, Math.round(x), Math.round(y));
    const top = tileTopCenter(x, y, level, width, height);
    return new Vector3(top.x, top.y + rise / BABYLON_SPRITE_PIXELS_PER_UNIT, top.z);
  };
  // Those of the board first: they are the ones that light the battle.
  // Those around it fold away before the camera: no halo, which would stay behind.
  const lamps = [
    ...loaded.decorationObjects.map((lamp) => ({ ...lamp, isAround: false })),
    ...loaded.scenery.map((lamp) => ({ ...lamp, isAround: true })),
  ]
    .flatMap(({ kind, anchorX, anchorY, isAround }) => {
      const glow = GLOWING_OBJECTS[kind];
      return glow
        ? [
            {
              ...glow,
              halo: isAround ? 0 : glow.halo,
              position: above(anchorX, anchorY, glow.rise),
            },
          ]
        : [];
    })
    .slice(0, MOST_STANDING);
  const ceiling = isRoom
    ? ceilingPlaces(loaded.map).map(({ x, y }) => ({
        ...CEILING,
        position: above(x, y, CEILING.rise),
      }))
    : [];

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
  return {
    lamps,
    ceiling: ceiling.slice(0, MOST_STANDING - lamps.length),
    lava: lava.slice(0, MOST_STANDING - lamps.length),
  };
}

/** A soft round of light around each lamp. */
function createHalos(scene: Scene, lamps: readonly HaloedLight[]): { dispose(): void } {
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
  const materials = new Map<Color3, StandardMaterial>();
  const materialOf = (color: Color3): StandardMaterial => {
    const known = materials.get(color);
    if (known) {
      return known;
    }
    const material = new StandardMaterial("lamp_halo", scene);
    material.disableLighting = true;
    material.emissiveColor = color;
    material.opacityTexture = texture;
    material.alphaMode = Constants.ALPHA_ADD;
    material.disableDepthWrite = true;
    materials.set(color, material);
    return material;
  };
  const halos = lamps
    .filter(({ halo }) => halo > 0)
    .map(({ position, color, halo: size }) => {
      const halo = CreatePlane("lamp_halo", { size }, scene);
      halo.position.copyFrom(position);
      halo.billboardMode = Mesh.BILLBOARDMODE_ALL;
      halo.material = materialOf(color);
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
      for (const material of materials.values()) {
        material.dispose();
      }
      texture.dispose();
    },
  };
}

export interface BoardLighting {
  setLook(look: BoardGlow | null): void;
  /** `isRoom`: closed, under a ceiling that has its own lamps. */
  setMap(loaded: LoadedTiledMap, isRoom: boolean): void;
  /** The attacks first, then what stands on the map. */
  update(moving: readonly BoardLight[]): void;
  dispose(): void;
}

/**
 * Lamps, lava and attacks that light the ground, the scenery and the Pokémon around them. `isLavaLit`: the
 * lava alone takes most of the lights every pixel adds up.
 */
export function createBoardLighting(scene: Scene, isLavaLit: boolean): BoardLighting {
  const lights = new BoardLights();
  let standing: StandingLights = { lamps: [], ceiling: [], lava: [] };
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
      lights.areWindowsLit = areLampsLit;
      showHalos();
    },
    setMap(loaded, isRoom) {
      standing = standingLights(loaded, isRoom);
      showHalos();
    },
    update(moving) {
      if (lights.ambient !== null) {
        lights.show([
          ...moving,
          ...(areLampsLit ? [...standing.lamps, ...standing.ceiling] : []),
          ...(isLavaLit ? standing.lava : []),
        ]);
      }
    },
    dispose() {
      halos?.dispose();
      scene.onNewMaterialAddedObservable.remove(observer);
    },
  };
}
