import { type BattleEvent, BattleEventType, StatusType } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { hpShownAfter, pendingDisplay } from "./event-playback.js";

const ORIGIN = { x: 0, y: 0 };
const blow = (targetId: string, amount: number, absorbedBySubstitute?: number): BattleEvent => ({
  type: BattleEventType.DamageDealt,
  targetId,
  amount,
  effectiveness: 1,
  ...(absorbedBySubstitute === undefined ? {} : { absorbedBySubstitute }),
});

describe("hpShownAfter", () => {
  const shown = (): number => 50;

  it.each<[string, BattleEvent, [string, number][]]>([
    ["takes a blow off the bar", blow("foe", 20), [["foe", 30]]],
    ["never shows less than nothing", blow("foe", 80), [["foe", 0]]],
    ["spares the holder behind its substitute", blow("foe", 20, 20), [["foe", 50]]],
    ["gives back what a seed drains", blow("sower", -12), [["sower", 62]]],
    [
      "adds a heal",
      { type: BattleEventType.HpRestored, pokemonId: "ally", amount: 10 },
      [["ally", 60]],
    ],
    [
      "sets both ends of a shared pool",
      { type: BattleEventType.PainSplitApplied, casterId: "a", targetId: "b", pooledHp: 33 },
      [
        ["a", 33],
        ["b", 33],
      ],
    ],
    [
      "hurts both ends of a slide",
      { type: BattleEventType.IceSlideCollision, sliderId: "a", targetId: "b", damage: 5 },
      [
        ["a", 45],
        ["b", 45],
      ],
    ],
    [
      "empties the bar of a fallen mon",
      { type: BattleEventType.PokemonKo, pokemonId: "foe", countdownStart: 0 },
      [["foe", 0]],
    ],
    ["ignores the rest", { type: BattleEventType.TurnStarted, pokemonId: "foe" }, []],
  ])("%s", (_label, event, expected) => {
    expect(hpShownAfter(event, shown)).toEqual(expected);
  });
});

describe("pendingDisplay", () => {
  it("holds what each coming event has yet to show, and nothing for a new turn", () => {
    const pending = pendingDisplay([
      { type: BattleEventType.PokemonMoved, pokemonId: "walker", path: [ORIGIN] },
      { type: BattleEventType.StatusApplied, targetId: "burned", status: StatusType.Burned },
      { type: BattleEventType.PokemonKo, pokemonId: "fallen", countdownStart: 0 },
      { type: BattleEventType.TurnStarted, pokemonId: "next" },
    ]);

    expect([...pending.tiles]).toEqual(["walker"]);
    expect([...pending.facings]).toEqual(["walker"]);
    expect([...pending.statuses]).toEqual(["burned"]);
    expect([...pending.faints]).toEqual(["fallen"]);
  });
});
