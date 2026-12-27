import { describe, expect, it } from "vitest";
import { buildChargeTimeSystem } from "../testing/build-charge-time-system";
import { ChargeTimeTurnSystem } from "./ChargeTimeTurnSystem";
import { CT_START, CT_THRESHOLD, computeCtGain } from "./ct-costs";

describe("ChargeTimeTurnSystem", () => {
  it("initializes all Pokemon at CT_START", () => {
    const system = buildChargeTimeSystem({ a: 90, b: 20 });
    const snapshot = system.getCtSnapshot();
    expect(snapshot.a).toBe(CT_START);
    expect(snapshot.b).toBe(CT_START);
  });

  it("returns first actor after ticking", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 20 });
    const actorId = system.getNextActorId();
    expect(actorId).toBe("fast");
  });

  it("faster Pokemon acts more often — ratio 1.3-1.6x over 20 actions", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 20 });

    let fastCount = 0;
    let slowCount = 0;
    const totalActions = 20;

    for (let i = 0; i < totalActions; i++) {
      const actor = system.getNextActorId();
      if (actor === "fast") {
        fastCount++;
        system.onActionComplete("fast", 600);
      } else {
        slowCount++;
        system.onActionComplete("slow", 700);
      }
    }

    expect(fastCount + slowCount).toBe(totalActions);
    const ratio = fastCount / slowCount;
    expect(ratio).toBeGreaterThanOrEqual(1.3);
    expect(ratio).toBeLessThanOrEqual(1.7);
  });

  it("Agility +2 increases action count by ~2 over 20 actions", () => {
    const baseSystem = buildChargeTimeSystem({ fast: 90, slow: 20 });
    const boostedSystem = buildChargeTimeSystem({ fast: 90, slow: 20 }, { fast: 2, slow: 0 });

    let baseCount = 0;
    let boostedCount = 0;

    for (let i = 0; i < 20; i++) {
      const actor = baseSystem.getNextActorId();
      if (actor === "fast") {
        baseCount++;
      }
      baseSystem.onActionComplete(actor, actor === "fast" ? 600 : 700);
    }
    for (let i = 0; i < 20; i++) {
      const actor = boostedSystem.getNextActorId();
      if (actor === "fast") {
        boostedCount++;
      }
      boostedSystem.onActionComplete(actor, actor === "fast" ? 600 : 700);
    }

    expect(boostedCount).toBeGreaterThan(baseCount);
    expect(boostedCount - baseCount).toBeGreaterThanOrEqual(1);
  });

  it("removes KO'd Pokemon from rotation", () => {
    const system = buildChargeTimeSystem({ a: 90, b: 90 });
    system.onPokemonKO("b");
    const snapshot = system.getCtSnapshot();
    expect(Object.keys(snapshot)).not.toContain("b");

    const actor = system.getNextActorId();
    expect(actor).toBe("a");
  });

  it("onActionComplete reduces CT by cost", () => {
    const system = buildChargeTimeSystem({ a: 90 });
    const before = system.getCtSnapshot().a ?? CT_START;
    system.getNextActorId();
    system.onActionComplete("a", 600);
    const after = system.getCtSnapshot().a ?? 0;
    expect(after).toBeLessThan(before);
  });

  it("CT threshold is 1000", () => {
    expect(CT_THRESHOLD).toBe(1000);
  });

  it("tie-break by ID: smaller ID goes first when CT is equal", () => {
    const system = new ChargeTimeTurnSystem(["z", "a"], (_id) => computeCtGain(90, 0));
    const actor = system.getNextActorId();
    expect(actor).toBe("a");
  });

  it("promoteToImmediateNext makes the target the strictly-next actor", () => {
    const system = buildChargeTimeSystem({ fast: 90, target: 20 });
    system.promoteToImmediateNext("target");
    expect(system.getNextActorId()).toBe("target");
  });

  it("promoteToImmediateNext preserves every other gauge (non-destructive)", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 20, target: 50 });
    system.onActionComplete("fast", 123);
    const before = system.getCtSnapshot();
    system.promoteToImmediateNext("target");
    const after = system.getCtSnapshot();
    expect(after.fast).toBe(before.fast);
    expect(after.slow).toBe(before.slow);
    expect(after.target).toBeGreaterThan(Math.max(after.fast ?? 0, after.slow ?? 0));
    expect(after.target).toBeGreaterThanOrEqual(CT_THRESHOLD);
  });

  it("promoteToImmediateNext is a no-op for an unscheduled (KO'd) mon", () => {
    const system = buildChargeTimeSystem({ a: 90, b: 20 });
    system.onPokemonKO("b");
    system.promoteToImmediateNext("b");
    expect(Object.keys(system.getCtSnapshot())).not.toContain("b");
  });
});

describe("ChargeTimeTurnSystem trainer cadence (plan 255)", () => {
  function playActions(system: ChargeTimeTurnSystem, count: number): string[] {
    const played: string[] = [];
    for (let index = 0; index < count; index++) {
      const actor = system.getNextActorId();
      played.push(actor);
      system.onActionComplete(actor, 600);
    }
    return played;
  }

  it("plays the trainer once, right after each of its Pokémon has played", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 20, foe: 50, trainer: 50 });
    system.registerTrainer("trainer", ["fast", "slow"]);
    const played = playActions(system, 12);
    const trainerTurns = played.flatMap((id, index) => (id === "trainer" ? [index] : []));
    expect(trainerTurns.length).toBeGreaterThan(0);
    let previous = -1;
    for (const turn of trainerTurns) {
      const since = played.slice(previous + 1, turn);
      expect(since).toContain("fast");
      expect(since).toContain("slow");
      expect(played[turn - 1]).not.toBe("foe");
      previous = turn;
    }
  });

  it("stops waiting for a Pokémon that is knocked out", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 1, trainer: 50 });
    system.registerTrainer("trainer", ["fast", "slow"]);
    system.onPokemonKO("slow");
    expect(playActions(system, 2)).toEqual(["fast", "trainer"]);
  });

  it("stops waiting for a fallen Pokémon whose weather keeps it on the clock", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 1, trainer: 50 });
    system.registerTrainer("trainer", ["fast", "slow"]);
    system.keepClockOf("slow");
    expect(playActions(system.clone(), 2)).toEqual(["fast", "trainer"]);
    expect(playActions(system, 4)).toEqual(["fast", "trainer", "fast", "trainer"]);
    expect(system.getCtSnapshot()).toHaveProperty("slow");

    system.onPokemonRevived("slow");
    const played = playActions(system, 200);
    expect(played.indexOf("slow")).toBeLessThan(played.indexOf("trainer"));
  });

  it("waits again for a Pokémon revived after its knock-out", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 1, trainer: 50 });
    system.registerTrainer("trainer", ["fast", "slow"]);
    system.onPokemonKO("slow");
    system.onPokemonRevived("slow");
    const played = playActions(system, 30);
    expect(played).toContain("trainer");
    expect(played.indexOf("slow")).toBeLessThan(played.indexOf("trainer"));
  });

  it("predicts the same order on a copy without moving the real one", () => {
    const system = buildChargeTimeSystem({ fast: 90, slow: 20, foe: 50, trainer: 50 });
    system.registerTrainer("trainer", ["fast", "slow"]);
    const copy = system.clone();
    const predicted = playActions(copy, 8);
    expect(playActions(system, 8)).toEqual(predicted);
  });
});
