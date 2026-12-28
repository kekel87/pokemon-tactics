import type { Camera } from "@babylonjs/core/Cameras/camera";
import { Constants } from "@babylonjs/core/Engines/constants";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { WeatherKind } from "@pokemon-tactic/render-ports";
import {
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
  BABYLON_WEATHER_ALPHA_INDEX,
} from "./babylon-constants.js";

const SHADER_KIND: Readonly<Record<WeatherKind, number>> = {
  sun: 1,
  rain: 2,
  sandstorm: 3,
  snow: 4,
  "strong-winds": 5,
};

/** Seconds for a weather to settle in, and to leave. */
const FADE_SECONDS = 0.8;

ShaderStore.ShadersStore.battleWeatherVertexShader = `
precision highp float;
attribute vec3 position;
varying vec2 vPlace;
void main(void) {
  vPlace = position.xy;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}`;

/** Everything is drawn on the grid of the sprite pixels, held to the map when the camera slides. */
ShaderStore.ShadersStore.battleWeatherFragmentShader = `
precision highp float;
varying vec2 vPlace;
uniform vec2 view;
uniform vec2 anchor;
uniform float time;
uniform float strength;
uniform float kind;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

/** Paint over: \`paint\` laid on what is already there. */
vec4 over(vec4 below, vec3 paint, float alpha) {
  float sum = alpha + below.a * (1.0 - alpha);
  return vec4((paint * alpha + below.rgb * below.a * (1.0 - alpha)) / max(sum, 0.001), sum);
}

/** A falling line: 1 on it. \`lean\` pixels sideways per pixel up. */
float streak(vec2 p, float columns, float rows, float length_, float speed, float lean, float seed) {
  p.x = floor(p.x - p.y * lean);
  float column = floor(p.x / columns);
  float chance = hash(vec2(column, seed));
  float y = p.y + time * speed * (0.85 + 0.3 * chance) + chance * rows * 7.0;
  float row = floor(y / rows);
  float place = floor(hash(vec2(column, row + seed)) * columns);
  bool isColumn = floor(mod(p.x, columns)) == place;
  return isColumn && mod(y, rows) < length_ ? 1.0 : 0.0;
}

float flake(vec2 p, float cell, float size, float speed, float seed) {
  p.y += time * speed;
  p.x += time * speed * 0.35 + floor(3.0 * sin(time * 0.9 + floor(p.y / cell) * 1.7));
  vec2 home = floor(p / cell);
  vec2 place = floor(vec2(hash(home + seed), hash(home.yx + seed + 7.0)) * (cell - size));
  vec2 inside = floor(mod(p, cell)) - place;
  return inside.x >= 0.0 && inside.y >= 0.0 && inside.x < size && inside.y < size ? 1.0 : 0.0;
}

/** Banks of dust sliding by, in four flat steps. */
float dust(vec2 p) {
  p = floor(p / 4.0) * 4.0;
  float wave = sin(p.x * 0.021 + time * 1.9 + sin(p.y * 0.05) * 1.6)
    + sin(p.x * 0.013 + p.y * 0.031 + time * 1.3)
    + sin(p.y * 0.045 - time * 0.4);
  return floor(clamp(wave / 6.0 + 0.5, 0.0, 0.999) * 4.0) / 4.0;
}

void main(void) {
  vec2 p = floor(vPlace * view - anchor);
  vec4 paint = vec4(0.0);
  if (kind < 1.5) {
    paint = vec4(1.0, 0.74, 0.28, 0.13);
    vec2 q = floor((vPlace * view) / 3.0) * 3.0;
    float ray = sin((q.x + q.y * 0.55) * 0.016 + time * 0.12) + sin((q.x + q.y * 0.55) * 0.037 - time * 0.07);
    float high = clamp(vPlace.y + 0.62, 0.0, 1.0);
    paint = over(paint, vec3(1.0, 0.95, 0.72), floor(clamp(ray, 0.0, 2.0) * 3.0) / 3.0 * 0.24 * high);
    paint = over(paint, vec3(1.0, 0.98, 0.8), flake(p, 74.0, 2.0, -7.0, 3.0) * 0.7);
  } else if (kind < 2.5) {
    paint = vec4(0.09, 0.16, 0.34, 0.27);
    paint = over(paint, vec3(0.6, 0.74, 0.95), streak(p, 13.0, 92.0, 11.0, 330.0, 0.22, 1.0) * 0.4);
    paint = over(paint, vec3(0.83, 0.92, 1.0), streak(p, 21.0, 130.0, 19.0, 470.0, 0.22, 5.0) * 0.62);
  } else if (kind < 3.5) {
    paint = vec4(0.72, 0.52, 0.27, 0.2);
    paint = over(paint, vec3(0.86, 0.68, 0.4), dust(p) * 0.52);
    paint = over(paint, vec3(0.98, 0.87, 0.6), streak(p.yx, 11.0, 150.0, 9.0, 310.0, 0.12, 2.0) * 0.8);
    paint = over(paint, vec3(0.55, 0.37, 0.18), streak(p.yx, 17.0, 170.0, 5.0, 240.0, 0.12, 9.0) * 0.65);
  } else if (kind < 4.5) {
    paint = vec4(0.72, 0.83, 0.98, 0.13);
    paint = over(paint, vec3(0.86, 0.93, 1.0), flake(p, 19.0, 1.0, 17.0, 1.0) * 0.8);
    paint = over(paint, vec3(1.0), flake(p, 34.0, 2.0, 27.0, 4.0) * 0.9);
    paint = over(paint, vec3(1.0), flake(p, 71.0, 3.0, 40.0, 8.0));
  } else {
    paint = vec4(0.45, 0.72, 0.68, 0.1);
    paint = over(paint, vec3(0.9, 1.0, 0.97), streak(p.yx, 23.0, 260.0, 64.0, 420.0, 0.05, 3.0) * 0.42);
    paint = over(paint, vec3(0.8, 0.97, 0.93), streak(p.yx, 37.0, 330.0, 120.0, 560.0, 0.05, 6.0) * 0.3);
  }
  gl_FragColor = vec4(paint.rgb, paint.a * strength);
}`;

export interface BattleWeather {
  /** The weather over the board; null for a clear sky. */
  setWeather(kind: WeatherKind | null): void;
  dispose(): void;
}

/** The weather over the whole board: in front of the sprites, behind their health bars. */
export function createBattleWeather(scene: Scene, camera: Camera): BattleWeather {
  const material = new ShaderMaterial("battle-weather", scene, "battleWeather", {
    attributes: ["position"],
    uniforms: ["view", "anchor", "time", "strength", "kind"],
    needAlphaBlending: true,
  });
  material.backFaceCulling = false;
  material.disableDepthWrite = true;
  material.depthFunction = Constants.ALWAYS;
  const sheet = CreatePlane("battle-weather", { size: 1 }, scene);
  sheet.material = material;
  sheet.alwaysSelectAsActiveMesh = true;
  sheet.isPickable = false;
  sheet.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
  sheet.alphaIndex = BABYLON_WEATHER_ALPHA_INDEX;
  sheet.setEnabled(false);

  let wanted: WeatherKind | null = null;
  let shown: WeatherKind | null = null;
  let strength = 0;
  let time = 0;
  const origin = new Vector3();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const observer = scene.onBeforeRenderObservable.add(() => {
    const seconds = Math.min(0.1, scene.getEngine().getDeltaTime() / 1000);
    const goal = shown === wanted && wanted !== null ? 1 : 0;
    strength += Math.max(-1, Math.min(1, (goal - strength) * 1e6)) * (seconds / FADE_SECONDS);
    strength = Math.max(0, Math.min(1, strength));
    if (strength === 0) {
      shown = wanted;
    }
    sheet.setEnabled(shown !== null);
    if (shown === null) {
      return;
    }
    // Asked for less motion: the weather stands still, and still says what it is.
    time += reducedMotion.matches ? 0 : seconds;
    Vector3.TransformCoordinatesToRef(Vector3.ZeroReadOnly, camera.getViewMatrix(), origin);
    const pixels = BABYLON_SPRITE_PIXELS_PER_UNIT;
    material.setVector2("view", {
      x: ((camera.orthoRight ?? 1) - (camera.orthoLeft ?? 0)) * pixels,
      y: ((camera.orthoTop ?? 1) - (camera.orthoBottom ?? 0)) * pixels,
    });
    material.setVector2("anchor", { x: origin.x * pixels, y: origin.y * pixels });
    material.setFloat("time", time);
    material.setFloat("strength", strength);
    material.setFloat("kind", SHADER_KIND[shown]);
  });

  return {
    setWeather(kind) {
      wanted = kind;
    },
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      sheet.dispose();
      material.dispose();
    },
  };
}
