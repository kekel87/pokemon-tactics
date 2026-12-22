import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import { endActiveTurn, setupMove, volatile } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

const seededBy = (...sourceIds: string[]) => ({
  volatileStatuses: sourceIds.map((sourceId) => ({
    type: StatusType.Seeded,
    remainingTurns: -1,
    sourceId,
  })),
});

/** The seeded caster (400 HP max, 50 per drain) ends its turn; the foe sowed the seed. */
function endSeededTurn(
  caster: Partial<PokemonInstance> = {},
  foe: Partial<PokemonInstance> = {},
  ally?: Partial<PokemonInstance>,
) {
  const battle = setupMove("tackle", {
    caster: { ...seededBy("foe"), ...caster },
    foe: { currentHp: 100, ...foe },
    ally,
  });
  const events: BattleEvent[] = [];
  for (const type of [
    BattleEventType.PokemonKo,
    BattleEventType.StatusRemoved,
    BattleEventType.BattleEnded,
  ]) {
    battle.engine.on(type, (event) => events.push(event));
  }
  endActiveTurn(battle.engine);
  const get = (id: string) => {
    const pokemon = battle.state.pokemon.get(id);
    if (!pokemon) {
      throw new Error(`${id} is not on the board`);
    }
    return pokemon;
  };
  return { caster: get("caster"), foe: get("foe"), get, events };
}

describe("Vampigraine draining at the end of the turn", () => {
  it("takes an eighth of the max HP and gives it to the sower", () => {
    const { caster, foe } = endSeededTurn();

    expect(caster.currentHp).toBe(350);
    expect(foe.currentHp).toBe(150);
  });

  it("never heals the sower above its max HP", () => {
    expect(endSeededTurn({}, { currentHp: 390 }).foe.currentHp).toBe(400);
    expect(endSeededTurn({}, { currentHp: 400 }).foe.currentHp).toBe(400);
  });

  it("drains once per seed", () => {
    const { caster, foe, get } = endSeededTurn(
      seededBy("foe", "ally"),
      {},
      {
        currentHp: 100,
      },
    );

    expect(caster.currentHp).toBe(300);
    expect(foe.currentHp).toBe(150);
    expect(get("ally").currentHp).toBe(150);
  });

  it("spares a holder of Garde Magik and feeds nobody", () => {
    const { caster, foe } = endSeededTurn({ abilityId: "magic-guard" });

    expect(caster.currentHp).toBe(400);
    expect(foe.currentHp).toBe(100);
  });

  it("still hurts but does not heal a sower under Anti-Soin", () => {
    const { caster, foe } = endSeededTurn({}, volatile(StatusType.HealBlocked, 3));

    expect(caster.currentHp).toBe(350);
    expect(foe.currentHp).toBe(100);
  });

  it("gives the sower no more than its victim had left", () => {
    expect(endSeededTurn({ currentHp: 10 }).foe.currentHp).toBe(110);
  });

  it("hurts the sower instead when the victim has Suintement", () => {
    const ooze = { abilityId: "liquid-ooze" };
    expect(endSeededTurn(ooze).foe.currentHp).toBe(50);

    expect(endSeededTurn({ ...ooze }, { abilityId: "magic-guard" }).foe.currentHp).toBe(100);
  });

  it("ends the battle when Suintement knocks out the last foe", () => {
    const { foe, events } = endSeededTurn({ abilityId: "liquid-ooze" }, { currentHp: 30 });

    expect(foe.currentHp).toBe(0);
    expect(events.map((event) => event.type)).toEqual([
      BattleEventType.PokemonKo,
      BattleEventType.StatusRemoved,
      BattleEventType.BattleEnded,
    ]);
  });

  it("withers without draining once the sower has fainted", () => {
    const { caster, events } = endSeededTurn(seededBy("ally"), {}, { currentHp: 0 });

    expect(caster.currentHp).toBe(400);
    expect(caster.volatileStatuses).toEqual([]);
    expect(events).toContainEqual({
      type: BattleEventType.StatusRemoved,
      targetId: "caster",
      status: StatusType.Seeded,
    });
  });

  it("knocks its victim out when it takes the last HP", () => {
    const { caster, foe, events } = endSeededTurn({ currentHp: 50 });

    expect(caster.currentHp).toBe(0);
    expect(foe.currentHp).toBe(150);
    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.PokemonKo, pokemonId: "caster" }),
    );
  });
});
