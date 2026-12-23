import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "order-up";
const commander = { abilityId: "commander" };

describe("Plat du Jour (order-up)", () => {
  it("gives a stage of Attaque with an ally holding Commandant within two tiles", () => {
    const { caster, foe } = playMove(MOVE, { ally: { ...commander, position: { x: 2, y: 4 } } });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
    expect(caster.statStages.attack).toBe(1);
  });

  it.each([
    ["alone", {}],
    ["with an ally that has another ability", { ally: {} }],
    ["with Commandant three tiles away", { ally: { ...commander, position: { x: 2, y: 5 } } }],
    ["with a fainted Commandant", { ally: { ...commander, currentHp: 0 } }],
    ["with Commandant silenced", { ally: { ...commander, abilitySuppressed: true } }],
    ["with a foe holding Commandant", { foe: commander }],
    ["with Commandant itself", { caster: commander }],
  ])("only strikes %s", (_reason, options) => {
    const { caster, foe } = playMove(MOVE, options);
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
    expect(caster.statStages.attack).toBe(0);
  });

  it("keeps its stage with Sans Limite, on top of the extra power", () => {
    const ally = commander;
    const plain = playMove(MOVE, { ally });
    const forced = playMove(MOVE, { ally, caster: { abilityId: "sheer-force" } });
    expect(forced.foe.currentHp).toBeLessThan(plain.foe.currentHp);
    expect(forced.caster.statStages.attack).toBe(1);
  });
});
