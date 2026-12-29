import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type BattleWeather, createBattleWeather } from "./battle-weather.js";

const GROUND = { centerX: 0, centerZ: 0, width: 8, depth: 6, level: 1, summit: 1 };

let engine: NullEngine;
let scene: Scene;
let weather: BattleWeather;

/** Longer than a weather takes to leave and the next one to settle. */
function letItSettle(): void {
  for (let frame = 0; frame < 30; frame++) {
    scene.onBeforeRenderObservable.notifyObservers(scene);
  }
}

const drawn = (): string[] => scene.meshes.map((mesh) => mesh.name).sort();

beforeEach(() => {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  engine = new NullEngine();
  vi.spyOn(engine, "getDeltaTime").mockReturnValue(100);
  scene = new Scene(engine);
  weather = createBattleWeather(scene, new FreeCamera("camera", Vector3.Zero(), scene));
});

afterEach(() => {
  scene.dispose();
  vi.unstubAllGlobals();
  engine.dispose();
});

describe("battle weather", () => {
  it("draws nothing under a clear sky", () => {
    weather.setGround(GROUND);
    letItSettle();

    expect(drawn()).toEqual([]);
  });

  it("waits for the map before it draws a weather already announced", () => {
    weather.setWeather("rain");
    letItSettle();
    expect(drawn()).toEqual([]);

    weather.setGround(GROUND);
    letItSettle();
    expect(drawn()).toEqual(["weather-fall", "weather-fall", "weather-tint"]);
  });

  it("replaces a weather by the next one, and leaves nothing behind", () => {
    weather.setGround(GROUND);
    weather.setWeather("rain");
    letItSettle();
    weather.setWeather("sandstorm");
    letItSettle();
    expect(drawn()).toEqual(["weather-fall", "weather-fall", "weather-tint", "weather-veil"]);

    weather.setWeather(null);
    letItSettle();
    expect(drawn()).toEqual([]);
    // The engine may add a default material of its own, which stays.
    const left = scene.materials.filter((material) => material instanceof ShaderMaterial);
    expect(left).toHaveLength(0);
  });

  it("lays the dust on the ground of a high map, and its air up to above the summit", () => {
    const placed = vi.spyOn(ShaderMaterial.prototype, "setVector3");
    weather.setGround({ ...GROUND, level: 3, summit: 7 });
    weather.setWeather("sandstorm");
    letItSettle();

    const given = (name: string) =>
      placed.mock.calls.filter(([key]) => key === name).map(([, { y }]) => y);
    expect(given("low")).toEqual([3, 3, 3]);
    expect(given("size")).toEqual([0, 13, 13]);
  });

  it("keeps its parts at one same distance, so that turning the camera never reorders them", () => {
    weather.setGround({ ...GROUND, centerX: 5, level: 3, summit: 7 });
    weather.setWeather("sandstorm");
    letItSettle();

    const centers = scene.meshes.map((mesh) =>
      mesh.getBoundingInfo().boundingSphere.centerWorld.asArray(),
    );
    expect(centers).toEqual(centers.map(() => [0, 0, 0]));
  });

  it("fades out instead of vanishing at once", () => {
    weather.setGround(GROUND);
    weather.setWeather("snow");
    letItSettle();

    weather.setWeather(null);
    scene.onBeforeRenderObservable.notifyObservers(scene);

    expect(drawn()).not.toEqual([]);
  });

  it("leans the rays of light towards the sun that throws the shadows", () => {
    const placed = vi.spyOn(ShaderMaterial.prototype, "setVector3");
    weather.setGround(GROUND);
    weather.setSun([0.6, 0.8, 0]);
    weather.setWeather("sun");
    letItSettle();

    const [ray] = placed.mock.calls.filter(([key]) => key === "trail").map(([, trail]) => trail);
    const way = ray && new Vector3(ray.x, ray.y, ray.z).normalize();
    expect(way?.x).toBeCloseTo(-0.6);
    expect(way?.y).toBeCloseTo(-0.8);
    expect(way?.z).toBeCloseTo(0);
  });

  it("hides the sun under the rain, little by little, and never in full sunlight", () => {
    weather.setGround(GROUND);
    weather.setWeather("rain");
    scene.onBeforeRenderObservable.notifyObservers(scene);
    scene.onBeforeRenderObservable.notifyObservers(scene);
    expect(weather.clouds()).toBeGreaterThan(0);
    expect(weather.clouds()).toBeLessThan(1);
    letItSettle();
    expect(weather.clouds()).toBe(1);

    weather.setWeather("sun");
    letItSettle();
    expect(weather.clouds()).toBe(0);
  });

  it("clears its meshes when the battle ends", () => {
    weather.setGround(GROUND);
    weather.setWeather("sun");
    letItSettle();

    weather.dispose();

    expect(drawn()).toEqual([]);
  });
});
