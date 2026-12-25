import { describe, expect, it } from "vitest";
import { MockBattle } from "../testing/mock-battle";
import { MockPokemon } from "../testing/mock-pokemon";
import { createHealingGuard, TOLERATED_TURNS_PER_POKEMON } from "./healing-guard";

const DUEL_PATIENCE = TOLERATED_TURNS_PER_POKEMON * 2;

function setup() {
  const healer = MockPokemon.fresh(MockPokemon.base, { id: "healer", currentHp: 60 });
  const foe = MockPokemon.fresh(MockPokemon.base, { id: "foe", position: { x: 1, y: 0 } });
  const state = MockBattle.stateFrom([healer, foe]);
  const guard = createHealingGuard();
  const observeAt = (turn: number) => {
    state.actionCounter = turn;
    return guard.observe(state);
  };
  observeAt(0);
  return { healer, foe, state, observeAt };
}

describe("createHealingGuard", () => {
  it("gives up on healing once nobody has fallen lower for too long", () => {
    const { healer, observeAt } = setup();

    healer.currentHp = 100;
    expect(observeAt(DUEL_PATIENCE)).toBe(false);
    healer.currentHp = 61;
    expect(observeAt(DUEL_PATIENCE + 1)).toBe(true);
  });

  it.each(["healer", "foe"] as const)("trusts healing again when the %s falls lower", (hurt) => {
    const { [hurt]: mon, observeAt } = setup();
    expect(observeAt(DUEL_PATIENCE + 1)).toBe(true);

    mon.currentHp = 59;
    expect(observeAt(DUEL_PATIENCE + 2)).toBe(false);
  });

  it("waits longer when more Pokemon stand, the fallen not counted", () => {
    const { state, foe, observeAt } = setup();
    const ally = MockPokemon.fresh(MockPokemon.base, { id: "ally", position: { x: 2, y: 0 } });
    state.pokemon.set(ally.id, ally);
    observeAt(0);

    expect(observeAt(DUEL_PATIENCE + 1)).toBe(false);
    foe.currentHp = 0;
    observeAt(DUEL_PATIENCE + 2);
    expect(observeAt(DUEL_PATIENCE * 2 + 2)).toBe(false);
    expect(observeAt(DUEL_PATIENCE * 2 + 3)).toBe(true);
  });

  it("starts afresh with a revived Pokemon", () => {
    const { foe, observeAt } = setup();
    foe.currentHp = 0;
    observeAt(1);
    foe.currentHp = 50;
    observeAt(2);

    foe.currentHp = 40;
    observeAt(DUEL_PATIENCE);
    expect(observeAt(DUEL_PATIENCE * 2)).toBe(false);
  });

  it("sees no progress in a trainer hit, knocked down, then back on their feet", () => {
    const { state, observeAt } = setup();
    const trainer = MockPokemon.fresh(MockPokemon.base, {
      id: "trainer",
      isTrainer: true,
      currentHp: 3,
      position: { x: 2, y: 0 },
    });
    state.pokemon.set(trainer.id, trainer);
    const patience = TOLERATED_TURNS_PER_POKEMON * 3;
    observeAt(1);

    trainer.currentHp = 0;
    observeAt(4);
    trainer.currentHp = 3;
    expect(observeAt(patience)).toBe(false);
    trainer.currentHp = 2;
    expect(observeAt(patience + 1)).toBe(true);
  });

  it("counts a captured Pokemon as progress, like a knocked out one", () => {
    const { foe, observeAt } = setup();
    expect(observeAt(DUEL_PATIENCE + 1)).toBe(true);

    foe.currentHp = 0;
    expect(observeAt(DUEL_PATIENCE + 2)).toBe(false);
  });
});
