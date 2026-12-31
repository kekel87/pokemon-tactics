import type { Camera } from "@babylonjs/core/Cameras/camera";
import { Constants } from "@babylonjs/core/Engines/constants";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector2, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import type { LoadedTiledMap } from "@pokemon-tactic/view-core";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import { dress, scatter, viewInPixels, weatherMaterial } from "./battle-weather.js";
import { tileTopCenter } from "./terrain-extruder.js";

/** Small things that live in the air of a map: fireflies, pollen, smoke and sparks. Lengths in tiles, sizes in sprite pixels. */
interface Floating {
  readonly paint: readonly [red: number, green: number, blue: number, alpha: number];
  readonly isLight: boolean;
  /** Pixels across when it appears, and when it goes. */
  readonly size: readonly [number, number];
  /** Share of the size that is one solid grain, the rest a soft glow; 0 for a puff. */
  readonly grain: number;
  /** How far it climbs in its life. */
  readonly climb: number;
  /** How far it wanders around its way. */
  readonly wander: number;
  /** Seconds. */
  readonly life: number;
  /** Goes out and lights up again several times in its life. */
  readonly isBlinking: boolean;
  /** Above the ground, at least and at most. */
  readonly height: readonly [number, number];
  readonly perPlace: number;
  readonly most: number;
  /** Tiles across around its place; one when left out. */
  readonly spread?: number;
}

const FIREFLIES: Floating = {
  paint: [0.8, 1, 0.35, 0.95],
  isLight: true,
  size: [17, 17],
  grain: 0.2,
  climb: 0.3,
  wander: 0.9,
  life: 14,
  isBlinking: true,
  height: [0.4, 1.7],
  perPlace: 1.6,
  most: 120,
};
const POLLEN: Floating = {
  paint: [1, 0.97, 0.76, 0.6],
  isLight: false,
  size: [2, 2],
  grain: 1,
  climb: 0.9,
  wander: 0.7,
  life: 11,
  isBlinking: false,
  height: [0.3, 1.8],
  perPlace: 0.5,
  most: 45,
};
const SMOKE: Floating = {
  paint: [0.1, 0.07, 0.08, 0.5],
  isLight: false,
  size: [20, 64],
  grain: 0,
  climb: 3.4,
  wander: 0.35,
  life: 7,
  isBlinking: false,
  height: [0, 0.2],
  perPlace: 1.2,
  most: 110,
};
const SPARKS: Floating = {
  paint: [1, 0.55, 0.12, 1],
  isLight: true,
  size: [7, 4],
  grain: 0.4,
  climb: 2.6,
  wander: 0.4,
  life: 3.6,
  isBlinking: false,
  height: [0, 0.2],
  perPlace: 1.4,
  most: 110,
};
const MIST: Floating = {
  paint: [0.72, 0.82, 0.95, 0.26],
  isLight: false,
  size: [80, 110],
  grain: 0,
  climb: 0.25,
  wander: 1.2,
  life: 16,
  isBlinking: false,
  height: [0.1, 0.4],
  perPlace: 0.7,
  most: 70,
};

/** Out of a chimney: by day a pale thread, by night a grey one. */
const HEARTH: Readonly<Record<BoardMoment, Floating>> = {
  day: hearth([0.95, 0.95, 0.97, 0.85]),
  night: hearth([0.52, 0.55, 0.68, 0.8]),
};
function hearth(paint: Floating["paint"]): Floating {
  return {
    paint,
    isLight: false,
    size: [10, 40],
    grain: 0,
    climb: 2,
    wander: 0.12,
    life: 6,
    isBlinking: false,
    height: [0, 0.05],
    perPlace: 14,
    most: 42,
    spread: 0.08,
  };
}

/** Where fireflies hide and pollen comes from: not the firs in the snow, nor the palm trees. */
const GREENERY =
  /^prop:(herbes$|fougere|roseaux|buisson|arbre-|saule|tournesols|fleurs|bois-aux-chenes-(chene|jeune)|foret-dense-ancien)/;

/** World units under its place, a house is on its way down. */
const HOUSE_DOWN = 0.1;

export type BoardMoment = "day" | "night";

ShaderStore.ShadersStore.floatingVertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec2 uv2;
uniform mat4 viewProjection;
uniform vec2 pixels;
uniform vec2 sizes;
uniform float time;
uniform float life;
uniform float climb;
uniform float wander;
uniform float blink;
varying vec2 vCorner;
varying float vStrength;
void main(void) {
  vCorner = uv * 2.0 - 1.0;
  float age = fract(time / life + uv2.x);
  vec3 place = position;
  place.y += climb * age;
  place += wander * vec3(
    sin(time * 0.55 + uv2.y * 40.0),
    0.35 * sin(time * 0.9 + uv2.x * 50.0),
    cos(time * 0.42 + uv2.y * 70.0));
  gl_Position = viewProjection * vec4(place, 1.0);
  gl_Position.xy += vCorner * mix(sizes.x, sizes.y, age) / pixels;
  vStrength = smoothstep(0.0, 0.18, age) * smoothstep(1.0, 0.55, age);
  vStrength *= mix(1.0, smoothstep(0.1, 0.9, sin(time * 1.4 + uv2.y * 90.0)), blink);
}`;
ShaderStore.ShadersStore.floatingFragmentShader = `
precision highp float;
uniform vec4 paint;
uniform float grain;
varying vec2 vCorner;
varying float vStrength;
void main(void) {
  float near = max(0.0, 1.0 - length(vCorner));
  float soft = floor(near * 5.0 + 0.5) / 5.0;
  float solid = step(max(abs(vCorner.x), abs(vCorner.y)), grain);
  float shape = mix(soft * mix(1.0, 0.45, step(0.001, grain)), 1.0, solid);
  gl_FragColor = vec4(paint.rgb, paint.a * shape * vStrength);
}`;

interface Cloud {
  update(time: number, strength: number): void;
  dispose(): void;
}

function createCloud(
  scene: Scene,
  camera: Camera,
  floating: Floating,
  places: readonly Vector3[],
): Cloud {
  const { paint, height, size, isLight, isBlinking, spread = 1 } = floating;
  const count = Math.min(floating.most, Math.round(places.length * floating.perPlace));
  const shape = new VertexData();
  const positions: number[] = [];
  const corners: number[] = [];
  const seeds: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index < count; index++) {
    const home = places[Math.floor((index * places.length) / count)];
    if (home === undefined) {
      continue;
    }
    const place = [
      home.x + (scatter(index, 1) - 0.5) * spread,
      home.y + height[0] + (height[1] - height[0]) * scatter(index, 2),
      home.z + (scatter(index, 3) - 0.5) * spread,
    ];
    const seed = [scatter(index, 4), scatter(index, 5)];
    const first = positions.length / 3;
    positions.push(...place, ...place, ...place, ...place);
    seeds.push(...seed, ...seed, ...seed, ...seed);
    corners.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  shape.positions = positions;
  shape.uvs = corners;
  shape.uvs2 = seeds;
  shape.indices = indices;
  const cloud = new Mesh("board-ambience", scene);
  shape.applyToMesh(cloud);
  const material = weatherMaterial(
    scene,
    "floating",
    ["position", "uv", "uv2"],
    ["viewProjection", "pixels", "sizes", "time", "life", "climb", "wander", "blink", "grain"],
  );
  if (isLight) {
    material.alphaMode = Constants.ALPHA_ADD;
  }
  material.setVector2("sizes", new Vector2(...size));
  material.setFloat("life", floating.life);
  material.setFloat("climb", floating.climb);
  material.setFloat("wander", floating.wander);
  material.setFloat("blink", isBlinking ? 1 : 0);
  material.setFloat("grain", floating.grain);
  dress(cloud, material);
  const pixels = new Vector2();
  const [red, green, blue, alpha] = paint;
  return {
    update(time, strength) {
      cloud.isVisible = strength > 0;
      material.setColor4("paint", new Color4(red, green, blue, alpha * strength));
      material.setFloat("time", time);
      material.setVector2("pixels", viewInPixels(camera, pixels));
    },
    dispose: () => cloud.dispose(false, true),
  };
}

/** The tops of the tiles of one ground, in the world. */
function topsOf({ map, visualTiles }: LoadedTiledMap, group: string): Vector3[] {
  return visualTiles.flatMap((row, y) =>
    row.flatMap((tile, x) => {
      if (tile.group !== group) {
        return [];
      }
      const top = tileTopCenter(x, y, tile.height, map.width, map.height);
      return [new Vector3(top.x, top.y, top.z)];
    }),
  );
}

function greeneryOf({ map, visualTiles, decorationObjects, scenery }: LoadedTiledMap): Vector3[] {
  return [...decorationObjects, ...scenery]
    .filter(({ kind }) => GREENERY.test(kind))
    .map(({ anchorX, anchorY }) => {
      const level = visualTiles[Math.round(anchorY)]?.[Math.round(anchorX)]?.height ?? 0;
      const top = tileTopCenter(anchorX, anchorY, level, map.width, map.height);
      return new Vector3(top.x, top.y + 4 / BABYLON_SPRITE_PIXELS_PER_UNIT, top.z);
    });
}

/** The chimneys of a model that has just been put in its place, in the model. */
export type SmokeFrom = (mesh: AbstractMesh, chimneys: readonly Vector3[]) => void;

export interface BoardAmbience {
  readonly smokeFrom: SmokeFrom;
  /** Null: the air stays empty. */
  setMoment(moment: BoardMoment | null): void;
  setMap(loaded: LoadedTiledMap): void;
  /** `clouds`: how much of the sky the weather hides; what flies goes home. */
  update(deltaMs: number, clouds: number): void;
  dispose(): void;
}

export function createBoardAmbience(scene: Scene, camera: Camera): BoardAmbience {
  let moment: BoardMoment | null = null;
  let map: LoadedTiledMap | null = null;
  let clouds: { readonly cloud: Cloud; readonly fearsWeather: boolean }[] = [];
  /** The smoke of a house goes with it when it gets out of the way of the camera. */
  const houses = new Map<
    AbstractMesh,
    { readonly places: readonly Vector3[]; readonly standing: number; smoke: Cloud | null }
  >();
  let time = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const clear = (): void => {
    for (const { cloud } of clouds) {
      cloud.dispose();
    }
    clouds = [];
    for (const house of houses.values()) {
      house.smoke?.dispose();
      house.smoke = null;
    }
  };
  const show = (): void => {
    clear();
    if (moment === null) {
      return;
    }
    for (const house of houses.values()) {
      house.smoke = createCloud(scene, camera, HEARTH[moment], house.places);
    }
    if (map === null) {
      return;
    }
    const lava = topsOf(map, "lava");
    const greenery = greeneryOf(map);
    const marsh = topsOf(map, "mud").length > 0 ? topsOf(map, "water") : [];
    const wanted = [
      { floating: SMOKE, places: lava, fearsWeather: false },
      { floating: SPARKS, places: lava, fearsWeather: false },
      { floating: MIST, places: moment === "night" ? marsh : [], fearsWeather: true },
      { floating: moment === "night" ? FIREFLIES : POLLEN, places: greenery, fearsWeather: true },
    ];
    clouds = wanted
      .filter(({ places }) => places.length > 0)
      .map(({ floating, places, fearsWeather }) => ({
        cloud: createCloud(scene, camera, floating, places),
        fearsWeather,
      }));
  };

  return {
    smokeFrom(mesh, chimneys) {
      if (chimneys.length === 0) {
        return;
      }
      const toWorld = mesh.computeWorldMatrix(true);
      const places = chimneys.map((place) => Vector3.TransformCoordinates(place, toWorld));
      const smoke = moment && createCloud(scene, camera, HEARTH[moment], places);
      houses.set(mesh, { places, standing: mesh.position.y, smoke });
      mesh.onDisposeObservable.addOnce(() => {
        houses.get(mesh)?.smoke?.dispose();
        houses.delete(mesh);
      });
    },
    setMoment(next) {
      moment = next;
      show();
    },
    setMap(loaded) {
      map = loaded;
      show();
    },
    update(deltaMs, cover) {
      // Asked for less motion: everything stays where it is.
      time += reducedMotion.matches ? 0 : Math.min(100, deltaMs) / 1000;
      for (const { cloud, fearsWeather } of clouds) {
        cloud.update(time, fearsWeather ? 1 - cover : 1);
      }
      for (const [mesh, { smoke, standing }] of houses) {
        const isUp = mesh.isEnabled() && standing - mesh.position.y < HOUSE_DOWN;
        smoke?.update(time, isUp ? 1 : 0);
      }
    },
    dispose: clear,
  };
}
