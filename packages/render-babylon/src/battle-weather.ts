import type { Camera } from "@babylonjs/core/Cameras/camera";
import { BoundingInfo } from "@babylonjs/core/Culling/boundingInfo";
import { Constants } from "@babylonjs/core/Engines/constants";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector2, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import type { WeatherKind } from "@pokemon-tactic/render-ports";
import {
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_WEATHER_ALPHA_INDEX,
} from "./babylon-constants.js";

type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

/** Drops, flakes or grains crossing the air over the map. Lengths in sprite pixels, speeds in tiles per second. */
interface Fall {
  readonly perTile: number;
  readonly paint: Rgba;
  readonly width: number;
  /** 0 for a square. */
  readonly length: number;
  readonly speed: readonly [x: number, y: number];
  /** Tiles it wavers sideways. */
  readonly sway: number;
  /** A soft ray of light standing on the ground, leaning along `speed` without moving. */
  readonly isBeam?: boolean;
}

/** Wide shapes sliding over the ground: banks of dust. */
interface Veil {
  readonly paint: Rgba;
  readonly speed: number;
  /** Tiles from one bank to the next. */
  readonly spread: number;
}

interface WeatherLook {
  /** Even over the whole picture. */
  readonly tint: Rgba;
  readonly falls: readonly Fall[];
  readonly veil?: Veil;
  /** How much of the sun it hides, from 0 to 1. */
  readonly clouds?: number;
}

const WEATHER_LOOKS: Readonly<Record<WeatherKind, WeatherLook>> = {
  sun: {
    tint: [1, 0.74, 0.28, 0.08],
    falls: [
      {
        perTile: 0.035,
        paint: [1, 0.95, 0.72, 0.24],
        width: 78,
        length: 330,
        speed: [-0.5, -1],
        sway: 0,
        isBeam: true,
      },
      {
        perTile: 0.18,
        paint: [1, 0.98, 0.8, 0.5],
        width: 2,
        length: 0,
        speed: [0.1, 0.3],
        sway: 0.3,
      },
    ],
  },
  rain: {
    clouds: 1,
    tint: [0.09, 0.16, 0.34, 0.15],
    falls: [
      {
        perTile: 1.2,
        paint: [0.6, 0.74, 0.95, 0.27],
        width: 1,
        length: 11,
        speed: [-3, -14],
        sway: 0,
      },
      {
        perTile: 0.45,
        paint: [0.83, 0.92, 1, 0.36],
        width: 1,
        length: 17,
        speed: [-4.2, -20],
        sway: 0,
      },
    ],
  },
  sandstorm: {
    clouds: 0.8,
    tint: [0.72, 0.52, 0.27, 0.09],
    veil: { paint: [0.86, 0.68, 0.4, 0.18], speed: 1.6, spread: 9 },
    falls: [
      {
        perTile: 0.8,
        paint: [0.98, 0.87, 0.6, 0.36],
        width: 1,
        length: 9,
        speed: [7, -0.5],
        sway: 0,
      },
      {
        perTile: 0.35,
        paint: [0.55, 0.37, 0.18, 0.32],
        width: 1,
        length: 5,
        speed: [5, -0.3],
        sway: 0,
      },
    ],
  },
  snow: {
    clouds: 0.7,
    tint: [0.72, 0.83, 0.98, 0.07],
    falls: [
      {
        perTile: 1.5,
        paint: [0.86, 0.93, 1, 0.5],
        width: 1,
        length: 0,
        speed: [0.25, -0.8],
        sway: 0.12,
      },
      {
        perTile: 0.8,
        paint: [1, 1, 1, 0.58],
        width: 2,
        length: 0,
        speed: [0.4, -1.3],
        sway: 0.18,
      },
      {
        perTile: 0.16,
        paint: [1, 1, 1, 0.65],
        width: 3,
        length: 0,
        speed: [0.6, -1.9],
        sway: 0.25,
      },
    ],
  },
  "strong-winds": {
    tint: [0.45, 0.72, 0.68, 0.06],
    falls: [
      {
        perTile: 0.16,
        paint: [0.9, 1, 0.97, 0.3],
        width: 1,
        length: 64,
        speed: [17, 0],
        sway: 0,
      },
      {
        perTile: 0.07,
        paint: [0.8, 0.97, 0.93, 0.22],
        width: 1,
        length: 120,
        speed: [23, 0],
        sway: 0,
      },
    ],
  },
};

/** Seconds for a weather to settle in, and to leave. */
const FADE_SECONDS = 0.8;
/** Tiles of weather past the edge of the map, and the ones over which it thins out. */
const MARGIN_TILES = 3;
/** Air above the highest tile that the weather fills, in world units. */
const AIR_HEIGHT = 9;

ShaderStore.ShadersStore.weatherTintVertexShader = `
precision highp float;
attribute vec3 position;
void main(void) {
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}`;
ShaderStore.ShadersStore.weatherTintFragmentShader = `
precision highp float;
uniform vec4 paint;
void main(void) {
  gl_FragColor = paint;
}`;

/** \`position\` is a drop's place in the air (0..1), \`uv\` the corner of its little stroke. */
ShaderStore.ShadersStore.weatherFallVertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 viewProjection;
uniform vec3 low;
uniform vec3 size;
uniform vec3 drift;
uniform vec3 trail;
uniform vec2 pixels;
uniform float time;
uniform float sway;
uniform float width;
uniform float margin;
uniform float beam;
varying float vStrength;
varying vec2 vCorner;
void main(void) {
  vCorner = uv;
  vec3 place = fract(position + drift);
  place.y *= 1.0 - beam;
  vec3 head = low + place * size;
  head.x += sway * sin(time * 1.1 + position.z * 40.0);
  head.z += sway * sin(time * 0.8 + position.x * 40.0);
  vec4 front = viewProjection * vec4(head, 1.0);
  vec4 back = viewProjection * vec4(head - trail, 1.0);
  vec2 way = (back.xy - front.xy) * pixels;
  bool isSquare = dot(trail, trail) == 0.0;
  way = isSquare ? vec2(0.0, 1.0) : normalize(way);
  vec2 across = vec2(way.y, -way.x);
  vec2 corner = across * (uv.x - 0.5) * width + (isSquare ? way * (uv.y - 0.5) * width : vec2(0.0));
  gl_Position = mix(front, back, uv.y);
  gl_Position.xy += corner * 2.0 / pixels;
  vec2 edge = min(place.xz, 1.0 - place.xz) * size.xz / margin;
  vStrength = clamp(min(edge.x, edge.y), 0.0, 1.0) * clamp((1.0 - place.y) * 4.0, 0.0, 1.0);
  vStrength *= 1.0 - beam * 0.45 * (1.0 + sin(time * 0.4 + position.y * 40.0));
}`;
ShaderStore.ShadersStore.weatherFallFragmentShader = `
precision highp float;
uniform vec4 paint;
uniform float beam;
varying float vStrength;
varying vec2 vCorner;
void main(void) {
  float across = 1.0 - abs(vCorner.x - 0.5) * 2.0;
  float along = smoothstep(0.0, 0.45, vCorner.y) * smoothstep(1.0, 0.7, vCorner.y);
  float soft = floor(across * 5.0 + 0.5) / 5.0 * along;
  gl_FragColor = vec4(paint.rgb, paint.a * vStrength * mix(1.0, soft, beam));
}`;

ShaderStore.ShadersStore.weatherVeilVertexShader = `
precision highp float;
attribute vec3 position;
uniform mat4 viewProjection;
uniform vec3 low;
uniform vec3 size;
varying vec2 vTile;
varying vec2 vPlace;
void main(void) {
  vPlace = position.xy + 0.5;
  vTile = vPlace * size.xz;
  gl_Position = viewProjection * vec4(low.x + vTile.x, low.y, low.z + vTile.y, 1.0);
}`;
ShaderStore.ShadersStore.weatherVeilFragmentShader = `
precision highp float;
varying vec2 vTile;
varying vec2 vPlace;
uniform vec3 size;
uniform vec4 paint;
uniform float slide;
uniform float spread;
uniform float margin;
void main(void) {
  vec2 tile = floor(vTile * 6.0) / 6.0 * 6.2832 / spread;
  float moved = slide * 6.2832 / spread;
  float wave = sin(tile.x - moved + sin(tile.y * 1.3) * 1.2)
    + sin(tile.x * 0.6 + tile.y * 0.9 - moved * 0.7)
    + sin(tile.y * 1.7 + moved * 0.2);
  float bank = floor(clamp(wave / 6.0 + 0.5, 0.0, 0.999) * 5.0) / 4.0;
  vec2 edge = min(vPlace, 1.0 - vPlace) * size.xz / margin;
  gl_FragColor = vec4(paint.rgb, paint.a * bank * clamp(min(edge.x, edge.y), 0.0, 1.0));
}`;

/** The ground the weather hangs over. */
export interface WeatherGround {
  readonly centerX: number;
  readonly centerZ: number;
  readonly width: number;
  readonly depth: number;
  /** World height most of the map stands at. */
  readonly level: number;
  /** World height of its highest tile. */
  readonly summit: number;
}

export interface BattleWeather {
  /** The weather over the board; null for a clear sky. */
  setWeather(kind: WeatherKind | null): void;
  setGround(ground: WeatherGround): void;
  /** Leans the rays of light along the shadows of the board; null for their own way. */
  setSun(sun: readonly [number, number, number] | null): void;
  /** How much of the sun the weather hides, from 0 to 1. */
  clouds(): number;
  dispose(): void;
}

/** One sheet, cloud or veil on screen. */
interface WeatherPart {
  update(time: number, strength: number): void;
  dispose(): void;
}

/** An even spread that is the same in every battle. */
export function scatter(index: number, salt: number): number {
  const wave = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return wave - Math.floor(wave);
}

export function weatherMaterial(
  scene: Scene,
  shader: string,
  attributes: string[],
  uniforms: string[],
): ShaderMaterial {
  const material = new ShaderMaterial(shader, scene, shader, {
    attributes,
    uniforms: ["paint", ...uniforms],
    needAlphaBlending: true,
  });
  material.backFaceCulling = false;
  material.disableDepthWrite = true;
  return material;
}

export function dress(mesh: Mesh, material: ShaderMaterial): void {
  mesh.material = material;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.isPickable = false;
  mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
  mesh.alphaIndex = BABYLON_WEATHER_ALPHA_INDEX;
  // At one same distance from the camera wherever it turns: the parts are drawn in the order they are made.
  mesh.setBoundingInfo(new BoundingInfo(Vector3.Zero(), Vector3.Zero()));
}

function paintWith(material: ShaderMaterial, [red, green, blue, alpha]: Rgba, strength: number) {
  material.setColor4("paint", new Color4(red, green, blue, alpha * strength));
}

function createTint(scene: Scene, paint: Rgba): WeatherPart {
  const material = weatherMaterial(scene, "weatherTint", ["position"], []);
  material.depthFunction = Constants.ALWAYS;
  const sheet = CreatePlane("weather-tint", { size: 1 }, scene);
  dress(sheet, material);
  return {
    update: (_time, strength) => paintWith(material, paint, strength),
    dispose: () => sheet.dispose(false, true),
  };
}

function createVeil(scene: Scene, veil: Veil, low: Vector3, size: Vector3): WeatherPart {
  const material = weatherMaterial(
    scene,
    "weatherVeil",
    ["position"],
    ["viewProjection", "low", "size", "slide", "spread", "margin"],
  );
  material.depthFunction = Constants.ALWAYS;
  material.setVector3("low", low);
  material.setVector3("size", size);
  material.setFloat("spread", veil.spread);
  material.setFloat("margin", MARGIN_TILES);
  const sheet = CreatePlane("weather-veil", { size: 1 }, scene);
  dress(sheet, material);
  return {
    update(time, strength) {
      paintWith(material, veil.paint, strength);
      material.setFloat("slide", time * veil.speed);
    },
    dispose: () => sheet.dispose(false, true),
  };
}

/** The size of the view, in sprite pixels. */
export function viewInPixels(camera: Camera, into: Vector2): Vector2 {
  return into.set(
    ((camera.orthoRight ?? 1) - (camera.orthoLeft ?? 0)) * BABYLON_SPRITE_PIXELS_PER_UNIT,
    ((camera.orthoTop ?? 1) - (camera.orthoBottom ?? 0)) * BABYLON_SPRITE_PIXELS_PER_UNIT,
  );
}

function createFall(
  scene: Scene,
  camera: Camera,
  fall: Fall,
  low: Vector3,
  size: Vector3,
  towardsSun: Vector3 | null,
): WeatherPart {
  // The rays stand on the ground; the rest thins out if the air is taller.
  const layers = fall.isBeam ? 1 : size.y / AIR_HEIGHT;
  const count = Math.round(fall.perTile * size.x * size.z * layers);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let drop = 0; drop < count; drop++) {
    const place = [scatter(drop, 1), scatter(drop, 2), scatter(drop, 3)];
    positions.push(...place, ...place, ...place, ...place);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    const first = drop * 4;
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const cloud = new Mesh("weather-fall", scene);
  const shape = new VertexData();
  shape.positions = positions;
  shape.uvs = uvs;
  shape.indices = indices;
  shape.applyToMesh(cloud);

  const material = weatherMaterial(
    scene,
    "weatherFall",
    ["position", "uv"],
    [
      "viewProjection",
      "low",
      "size",
      "drift",
      "trail",
      "pixels",
      "time",
      "sway",
      "width",
      "margin",
    ],
  );
  const speed = new Vector3(...fall.speed, 0);
  material.setVector3("low", low);
  material.setVector3("size", size);
  material.setVector3(
    "trail",
    (fall.isBeam && towardsSun ? towardsSun.negate() : speed.normalizeToNew()).scale(
      fall.length / BABYLON_SPRITE_PIXELS_PER_UNIT,
    ),
  );
  material.setFloat("sway", fall.sway);
  material.setFloat("width", fall.width);
  material.setFloat("beam", fall.isBeam ? 1 : 0);
  if (fall.isBeam) {
    // Light has no back side: it washes over the trees it crosses.
    material.depthFunction = Constants.ALWAYS;
  }
  material.setFloat("margin", MARGIN_TILES);
  dress(cloud, material);
  const drift = new Vector3();
  const pixels = new Vector2();
  return {
    update(time, strength) {
      paintWith(material, fall.paint, strength);
      // Kept under one turn: a long battle would otherwise wear the shader's decimals out.
      if (!fall.isBeam) {
        drift.set(((speed.x * time) / size.x) % 1, ((speed.y * time) / size.y) % 1, 0);
      }
      material.setVector3("drift", drift);
      material.setFloat("time", time);
      material.setVector2("pixels", viewInPixels(camera, pixels));
    },
    dispose: () => cloud.dispose(false, true),
  };
}

/**
 * The weather over the board, hung in the air of the map: the camera turns around it and slides past
 * it, a wall hides what falls behind it. Drawn behind the health bars.
 */
export function createBattleWeather(scene: Scene, camera: Camera): BattleWeather {
  let wanted: WeatherKind | null = null;
  let shown: WeatherKind | null = null;
  let ground: WeatherGround | null = null;
  let towardsSun: Vector3 | null = null;
  let parts: WeatherPart[] = [];
  let strength = 0;
  let time = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const show = (kind: WeatherKind | null): void => {
    for (const part of parts) {
      part.dispose();
    }
    parts = [];
    shown = kind;
    if (kind === null || ground === null) {
      return;
    }
    const { tint, veil, falls } = WEATHER_LOOKS[kind];
    const size = new Vector3(
      ground.width + 2 * MARGIN_TILES,
      ground.summit - ground.level + AIR_HEIGHT,
      ground.depth + 2 * MARGIN_TILES,
    );
    const low = new Vector3(ground.centerX - size.x / 2, ground.level, ground.centerZ - size.z / 2);
    const mapSize = new Vector3(ground.width, 0, ground.depth);
    const mapLow = new Vector3(
      ground.centerX - ground.width / 2,
      ground.level,
      ground.centerZ - ground.depth / 2,
    );
    parts = [
      createTint(scene, tint),
      ...(veil ? [createVeil(scene, veil, mapLow, mapSize)] : []),
      ...falls.map((fall) => createFall(scene, camera, fall, low, size, towardsSun)),
    ];
  };

  const observer = scene.onBeforeRenderObservable.add(() => {
    if (ground === null || (shown === null && wanted === null)) {
      return;
    }
    const seconds = Math.min(0.1, scene.getEngine().getDeltaTime() / 1000);
    const step = seconds / FADE_SECONDS;
    strength = Math.max(0, Math.min(1, strength + (shown === wanted ? step : -step)));
    if (strength === 0 && shown !== wanted) {
      show(wanted);
    }
    // Asked for less motion: the weather stands still, and still says what it is.
    time += reducedMotion.matches ? 0 : seconds;
    for (const part of parts) {
      part.update(time, strength);
    }
  });

  return {
    clouds: () => (shown === null ? 0 : (WEATHER_LOOKS[shown].clouds ?? 0) * strength),
    setSun(sun) {
      towardsSun = sun === null ? null : new Vector3(...sun).normalize();
      show(shown);
    },
    setWeather(kind) {
      wanted = kind;
    },
    setGround(next) {
      ground = next;
      show(shown);
    },
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      show(null);
    },
  };
}
