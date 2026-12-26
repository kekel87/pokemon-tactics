import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { PokemonType } from "@pokemon-tactic/core";
import { MoveEffectForm } from "@pokemon-tactic/render-ports";
import { afterEach, describe, expect, it } from "vitest";
import { createMoveEffects } from "./babylon-move-effects.js";

describe("createMoveEffects", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);

  afterEach(() => {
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
});
