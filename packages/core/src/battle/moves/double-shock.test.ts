import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PokemonType } from "../../enums/pokemon-type";
import { eventTypes, playMove, selectableMoves, setupMove } from "../../testing";
import { TypeChangeReason } from "../../types/battle-event";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "double-shock";
const pikachu = { definitionId: "pikachu" };

describe("Double Décharge (double-shock)", () => {
  it("strikes, then uses up the Electric type of its user", () => {
    const { engine, events, foe } = playMove(MOVE, { caster: pikachu });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
    expect(engine.getPokemonTypes("caster")).toEqual([]);
    const change = events.find((event) => event.type === BattleEventType.TypeChanged);
    expect(change).toMatchObject({ reason: TypeChangeReason.DoubleShock, newTypes: [] });
  });

  it("leaves the other type alone", () => {
    const { engine } = playMove(MOVE, { caster: { definitionId: "magnemite" } });
    expect(engine.getPokemonTypes("caster")).toEqual([PokemonType.Steel]);
  });

  it("fails without the Electric type", () => {
    const { events, foe } = playMove(MOVE, { caster: { definitionId: "squirtle" } });
    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(foe.currentHp).toBe(foe.maxHp);
  });

  it("works for a user turned Electric", () => {
    const { foe } = playMove(MOVE, {
      caster: { definitionId: "squirtle", typeOverride: [PokemonType.Electric] },
    });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
  });

  it.each([
    ["a Ground type", { typeOverride: [PokemonType.Ground] }],
    ["a foe behind Abri", { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } }],
    ["thin air", { position: { x: 5, y: 5 } }],
  ])("keeps the type against %s", (_reason, foe) => {
    const { engine } = playMove(MOVE, { caster: pikachu, foe });
    expect(engine.getPokemonTypes("caster")).toEqual([PokemonType.Electric]);
  });

  it("tells nothing of a user that fell to the recoil", () => {
    const { caster, events } = playMove(MOVE, {
      caster: { ...pikachu, currentHp: 1 },
      foe: { heldItemId: HeldItemId.RockyHelmet },
    });
    expect(caster.currentHp).toBe(0);
    expect(eventTypes(events)).not.toContain(BattleEventType.TypeChanged);
  });

  it("is a punch, as in Pokémon Champions", () => {
    const power = (abilityId?: string) =>
      setupMove(MOVE, {
        caster: { ...pikachu, ...(abilityId ? { abilityId } : {}) },
      }).engine.previewMove("caster", MOVE, "foe")?.damage?.max ?? 0;
    expect(power("iron-fist")).toBeGreaterThan(power());
  });

  it("can be picked by any user, like Flamme Ultime", () => {
    expect(selectableMoves(setupMove(MOVE, { caster: { definitionId: "squirtle" } }))).toContain(
      MOVE,
    );
  });
});
