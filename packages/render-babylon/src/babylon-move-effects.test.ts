import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { PokemonType } from "@pokemon-tactic/core";
import { MoveEffectForm } from "@pokemon-tactic/render-ports";
import { afterAll, describe, expect, it } from "vitest";
import { createMoveEffects } from "./babylon-move-effects.js";
import { tileTopCenter } from "./terrain-extruder.js";

describe("createMoveEffects", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);

  afterAll(() => {
    scene.dispose();
    engine.dispose();
  });

  it("rend la main tout de suite quand il n'y a rien à dessiner", async () => {
    const effects = createMoveEffects(
      scene,
      () => 0,
      () => 0,
      9,
      9,
    );
    // Séisme sans aucune case autour du lanceur : l'onde a une arrivée, mais aucune particule.
    const { impact, done } = effects.play(
      { x: 4, y: 4 },
      {
        form: MoveEffectForm.Burst,
        type: PokemonType.Ground,
        targetPosition: { x: 4, y: 4 },
        affectedTiles: [{ x: 4, y: 4 }],
        effectiveness: 1,
        moveId: "earthquake",
      },
    );
    let landed = false;
    void impact.then(() => {
      landed = true;
    });
    await done;
    await Promise.resolve();

    expect(landed).toBe(true);
  });

  const cast = (moveId: string, type: PokemonType) => {
    const camera = new FreeCamera("camera", new Vector3(10, 10, 10), scene);
    camera.setTarget(Vector3.Zero());
    const effects = createMoveEffects(
      scene,
      () => 1,
      () => 1,
      9,
      9,
    );
    const target = { x: 4, y: 2 };
    effects.play(
      { x: 4, y: 6 },
      {
        form: MoveEffectForm.Projectile,
        type,
        targetPosition: target,
        affectedTiles: [target],
        effectiveness: 1,
        moveId,
      },
    );
    return { effects, struck: tileTopCenter(target.x, target.y, 1, 9, 9) };
  };

  it("Déflagration éclaire la case touchée, pas l'endroit rapproché de la caméra où elle se dessine", () => {
    const { effects, struck } = cast("fire-blast", PokemonType.Fire);
    // Le 大 brûle : la boule est arrivée, il ne se défait pas encore.
    for (let step = 0; step < 14; step++) {
      effects.update(50);
    }

    const [light] = effects.lights();
    expect(light).toBeDefined();
    const away = Math.hypot(
      (light?.position.x ?? Number.NaN) - struck.x,
      (light?.position.z ?? Number.NaN) - struck.z,
    );
    expect(away).toBeLessThan(1.2);
    // Plus large que la flamme : le sol autour s'éclaire aussi.
    expect(light?.reach).toBeGreaterThan(4);
    effects.dispose();
  });

  it("une attaque Eau n'éclaire rien", () => {
    const { effects } = cast("surf", PokemonType.Water);
    effects.update(100);

    expect(effects.lights()).toEqual([]);
    effects.dispose();
  });
});
