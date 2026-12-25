import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { battleFormTraits } from "../testing";
import { endTurnsUntil, playMove, setupMove } from "../testing/play-move";
import { postEntryHazard } from "./entry-hazard-system";

const herb = { heldItemId: HeldItemId.WhiteHerb };
const AWAY = { x: 5, y: 2 };

function walk(battle: ReturnType<typeof setupMove>, id: string, to: { x: number; y: number }[]) {
  const { success, events } = battle.engine.submitAction(
    id === "foe" ? PlayerId.Player2 : PlayerId.Player1,
    { kind: ActionKind.Move, pokemonId: id, path: to },
  );
  expect(success).toBe(true);
  return events;
}

describe("Herbe Blanche answers any drop", () => {
  it("is spent on Intimidation once, and walking away gives nothing more", () => {
    const battle = playMove("tackle", { caster: herb, foe: { abilityId: "intimidate" } });
    const { caster, events } = battle;
    expect(caster.statStages[StatName.Attack]).toBe(0);
    expect(caster.heldItemId).toBeUndefined();
    expect(events.filter(({ type }) => type === BattleEventType.HeldItemConsumed)).toHaveLength(1);

    endTurnsUntil(battle, "foe");
    endTurnsUntil(battle, "foe");
    expect(caster.statStages[StatName.Attack]).toBe(0);

    walk(battle, "foe", [
      { x: 4, y: 2 },
      { x: 5, y: 2 },
    ]);
    expect(caster.statStages[StatName.Attack]).toBe(0);
  });

  it("comes back with the step that brought Intimidation, once that step is taken back", () => {
    const battle = setupMove("tackle", {
      caster: { abilityId: "intimidate" },
      foe: { ...herb, position: AWAY },
    });
    const foe = battle.state.pokemon.get("foe");
    walk(battle, "caster", [
      { x: 3, y: 2 },
      { x: 4, y: 2 },
    ]);
    expect([foe?.statStages[StatName.Attack], foe?.heldItemId]).toEqual([0, undefined]);
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: "caster",
    });
    expect([foe?.statStages[StatName.Attack], foe?.heldItemId]).toEqual([0, HeldItemId.WhiteHerb]);
  });

  it("answers Toile Gluante", () => {
    const battle = setupMove("tackle", { caster: herb });
    postEntryHazard(battle.state, EntryHazardKind.StickyWeb, { x: 1, y: 2 });
    walk(battle, "caster", [{ x: 1, y: 2 }]);
    const caster = battle.state.pokemon.get("caster");
    expect([caster?.statStages[StatName.Speed], caster?.heldItemId]).toEqual([0, undefined]);
  });

  it.each([
    ["Poisseux", "gooey"],
    ["Effilochage", "cotton-down"],
  ])("answers %s", (_, abilityId) => {
    const { caster } = playMove("tackle", { caster: herb, foe: { abilityId } });
    expect([caster.statStages[StatName.Speed], caster.heldItemId]).toEqual([0, undefined]);
  });

  it("answers Nectar Mielleux", () => {
    const { caster } = playMove("tackle", {
      caster: herb,
      foe: { abilityId: "supersweet-syrup" },
    });
    expect([caster.statStages[StatName.Evasion], caster.heldItemId]).toEqual([0, undefined]);
  });

  it("answers Dégobage", () => {
    const { caster } = playMove("swift", {
      caster: herb,
      foe: battleFormTraits("cramorant", { form: "cramorant-gulping" }),
    });
    expect([caster.statStages[StatName.Defense], caster.heldItemId]).toEqual([0, undefined]);
  });

  it("stays in hand when nothing went down", () => {
    const { caster } = playMove("tackle", {
      caster: { ...herb, abilityId: "clear-body" },
      foe: { abilityId: "intimidate" },
    });
    expect(caster.heldItemId).toBe(HeldItemId.WhiteHerb);
  });
});
