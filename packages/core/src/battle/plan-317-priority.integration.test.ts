import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import {
  CASTER_TILE,
  damageTo,
  endActiveTurn,
  FOE_TILE,
  MockPokemon,
  playMove,
  setupMove,
} from "../testing";
import { buildItemTestEngine } from "../testing/build-item-test-engine";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postFieldTerrain } from "./field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function announces(events: readonly BattleEvent[], abilityId: string): boolean {
  return events.some(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  );
}

describe.each(["dazzling", "queenly-majesty", "armor-tail"])(
  "Corps Coloré, Prestance Royale, Armure Caudale: %s",
  (abilityId) => {
    it.each(["quick-attack", "fake-out", "vacuum-wave"])(
      "stops a foe's priority move, dash or not, and says so: %s",
      (moveId) => {
        const { events, caster, foe } = playMove(moveId, { foe: { abilityId } });

        expect(foe.currentHp).toBe(400);
        expect(caster.currentHp).toBe(400);
        expect(announces(events, abilityId)).toBe(true);
        expect(foe.revealedAbility).toBe(true);
      },
    );

    it("stops a priority status move too", () => {
      const { events, foe } = playMove("baby-doll-eyes", { foe: { abilityId } });

      expect(foe.statStages.attack).toBe(0);
      expect(announces(events, abilityId)).toBe(true);
    });

    it.each(["tackle", "flame-wheel"])("lets %s through, a dash or not", (moveId) => {
      expect(playMove(moveId, { foe: { abilityId } }).foe.currentHp).toBeLessThan(400);
    });

    it("gives way to Brise Moule", () => {
      const { foe } = playMove("quick-attack", {
        caster: { abilityId: "mold-breaker" },
        foe: { abilityId },
      });
      expect(foe.currentHp).toBeLessThan(400);
    });
  },
);

describe("the priority a talent or a terrain gives", () => {
  const foe = { abilityId: "queenly-majesty" };
  const isStopped = (moveId: string, caster: Partial<PokemonInstance> = {}) =>
    announces(playMove(moveId, { caster, foe }).events, "queenly-majesty");

  it("counts for Farceur, Ailes Bourrasque and Prioguérison", () => {
    for (const [moveId, abilityId] of [
      ["growl", "prankster"],
      ["wing-attack", "gale-wings"],
      ["giga-drain", "triage"],
    ] as const) {
      expect(isStopped(moveId)).toBe(false);
      expect(isStopped(moveId, { abilityId })).toBe(true);
    }
    expect(isStopped("tackle", { abilityId: "prankster" })).toBe(false);
    expect(isStopped("wing-attack", { abilityId: "gale-wings", currentHp: 399 })).toBe(false);
  });

  it("counts for Gliss'Herbe on Champ Herbu only", () => {
    const glide = (onGrass: boolean) => {
      const { engine, state } = setupMove("grassy-glide", { foe });
      const caster = state.pokemon.get("caster");
      if (caster && onGrass) {
        postFieldTerrain(state, caster, FieldTerrain.Grassy);
      }
      const result = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "grassy-glide",
        targetPosition: FOE_TILE,
      });
      return announces(result.events, "queenly-majesty");
    };
    expect(glide(false)).toBe(false);
    expect(glide(true)).toBe(true);
  });

  it("adds up with the move's own: Farceur leaves Cyclone and Hurlement far below zero", () => {
    for (const moveId of ["whirlwind", "roar"]) {
      const { events, foe: sentHome } = playMove(moveId, {
        caster: { abilityId: "prankster" },
        foe: { ...foe, spawnPosition: { x: 4, y: 2 } },
      });
      expect(announces(events, "queenly-majesty")).toBe(false);
      expect(sentHome.position).toEqual({ x: 4, y: 2 });
    }
  });

  it("makes Requiem fail when its aura would reach a guarded foe", () => {
    const sung = (casterAbility: string | undefined, foeOverrides: Partial<PokemonInstance>) => {
      const { events, caster } = playMove("perish-song", {
        caster: { abilityId: casterAbility },
        foe: foeOverrides,
        at: CASTER_TILE,
      });
      return { isPosted: caster.perishAura !== undefined, events };
    };
    const stopped = sung("prankster", foe);
    expect(stopped.isPosted).toBe(false);
    expect(announces(stopped.events, "queenly-majesty")).toBe(true);

    expect(sung(undefined, foe).isPosted).toBe(true);
    expect(sung("prankster", {}).isPosted).toBe(true);
    expect(sung("prankster", { ...foe, position: { x: 2, y: 5 } }).isPosted).toBe(true);
  });

  it("tells the AI Requiem is lost only when it can know of the guard", () => {
    const { engine, state } = setupMove("perish-song", {
      caster: { abilityId: "prankster" },
      foe,
    });
    const caster = state.pokemon.get("caster");
    const move = engine.getEffectiveMove("caster", "perish-song");
    if (!caster || !move) {
      throw new Error("missing mon or move");
    }
    expect(engine.isPerishAuraScreened(caster, move, () => true)).toBe(true);
    expect(engine.isPerishAuraScreened(caster, move, () => false)).toBe(false);
  });

  it("leaves alone what aims at no foe in the games", () => {
    expect(isStopped("follow-me")).toBe(false);
    expect(isStopped("haze", { abilityId: "prankster" })).toBe(false);
  });
});

describe("a priority guard over its teammates", () => {
  function dashAtTeammateOf(guard: Partial<PokemonInstance>) {
    const mon = (id: string, playerId: PlayerId, overrides: Partial<PokemonInstance>) =>
      MockPokemon.fresh(MockPokemon.base, {
        id,
        playerId,
        currentHp: 400,
        maxHp: 400,
        ...overrides,
      });
    const { engine, state } = buildItemTestEngine([
      mon("caster", PlayerId.Player1, { position: { x: 2, y: 2 }, moveIds: ["quick-attack"] }),
      mon("foe", PlayerId.Player2, { position: FOE_TILE }),
      mon("guard", PlayerId.Player2, { abilityId: "dazzling", ...guard }),
    ]);
    const isWasted = (knowsAbility: boolean) =>
      engine.isMoveWastedOn("caster", "quick-attack", "foe", knowsAbility);
    const likely = () => engine.estimateDamage("caster", "quick-attack", "foe")?.likely;
    return { engine, state, isWasted, likely };
  }

  it.each([
    [{ x: 3, y: 4 }, true],
    [{ x: 3, y: 5 }, false],
  ])("from %o: %s", (position, isGuarded) => {
    const { engine, state } = dashAtTeammateOf({ position });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "quick-attack",
      targetPosition: FOE_TILE,
    });
    expect(state.pokemon.get("foe")?.currentHp === 400).toBe(isGuarded);
  });

  it("counts for the AI and the forecast only once revealed", () => {
    const hidden = dashAtTeammateOf({ position: { x: 3, y: 4 } });
    expect(hidden.isWasted(true)).toBe(false);
    expect(hidden.likely()).toBeGreaterThan(0);

    const seen = dashAtTeammateOf({ position: { x: 3, y: 4 }, revealedAbility: true });
    expect(seen.isWasted(true)).toBe(true);
    expect(seen.likely()).toBe(0);
  });
});

describe("Force Fongique (mycelium-might)", () => {
  const abilityId = "mycelium-might";

  it("costs a quarter more CT on status moves only", () => {
    const cost = (moveId: string, caster: Partial<PokemonInstance>) =>
      setupMove(moveId, { caster }).engine.previewMoveCtCost(moveId).base;

    expect(cost("growl", { abilityId })).toBe(Math.floor(cost("growl", {}) * 1.25));
    expect(cost("tackle", { abilityId })).toBe(cost("tackle", {}));
  });

  it("sees through the ability of the target with a status move", () => {
    const spored = playMove("spore", {
      caster: { abilityId },
      foe: { abilityId: "purifying-salt" },
    });
    const growled = playMove("growl", { caster: { abilityId }, foe: { abilityId: "clear-body" } });

    expect(spored.foe.statusEffects.map(({ type }) => type)).toEqual([StatusType.Asleep]);
    expect(growled.foe.statStages.attack).toBe(-1);
  });

  it("leaves Garde-Talent and damaging moves alone", () => {
    const shielded = playMove("spore", {
      caster: { abilityId },
      foe: { abilityId: "purifying-salt", heldItemId: HeldItemId.AbilityShield },
    });
    expect(shielded.foe.statusEffects).toEqual([]);
    expect(
      damageTo(
        playMove("earthquake", { caster: { abilityId }, foe: { abilityId: "levitate" } }).events,
        "foe",
      ),
    ).toBe(0);
  });

  it("is known to the dry runs", () => {
    const { engine, state } = setupMove("spore", {
      caster: { abilityId },
      foe: { abilityId: "purifying-salt" },
    });
    const caster = state.pokemon.get("caster");
    const foe = state.pokemon.get("foe");
    const move = engine.getEffectiveMove("caster", "spore");
    if (!caster || !foe || !move) {
      throw new Error("missing mon or move");
    }
    expect(engine.canReceiveStatus(caster, foe, move, StatusType.Asleep, true)).toBe(true);
  });
});

describe("Filature (stakeout)", () => {
  const SPAWN = { x: 4, y: 2 };

  function strikeAfterPhaze(abilityId: string | undefined) {
    const battle = setupMove("roar", {
      caster: { moveIds: ["roar", "hyper-voice"] },
      foe: { spawnPosition: SPAWN },
      ally: { abilityId, moveIds: ["swift"], position: { x: 4, y: 3 } },
    });
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "roar",
      targetPosition: FOE_TILE,
    });
    return battle;
  }

  it("doubles the damage on a foe sent home, until it plays again", () => {
    const max = (battle: ReturnType<typeof strikeAfterPhaze>) =>
      battle.engine.estimateDamage("ally", "swift", "foe")?.max ?? 0;
    const plain = strikeAfterPhaze(undefined);
    const stalked = strikeAfterPhaze("stakeout");

    expect(stalked.state.pokemon.get("foe")?.position).toEqual(SPAWN);
    expect(max(stalked) / max(plain)).toBeCloseTo(2, 0);

    for (let turn = 0; turn < 10 && stalked.state.activePokemonId !== "foe"; turn++) {
      endActiveTurn(stalked.engine);
    }
    expect(stalked.state.activePokemonId).toBe("foe");
    expect(max(stalked)).toBe(max(plain));
  });

  it("does nothing at the start of the battle", () => {
    const max = (abilityId?: string) =>
      setupMove("tackle", { caster: { abilityId } }).engine.estimateDamage(
        "caster",
        "tackle",
        "foe",
      )?.max;
    expect(max("stakeout")).toBe(max());
  });
});
