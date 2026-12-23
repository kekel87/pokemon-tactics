import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { endTurnsUntil, eventTypes, playMove, volatile } from "../../testing";
import { TypeChangeReason } from "../../types/battle-event";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const fire = { typeOverride: [PokemonType.Fire] };

describe("Halloween (trick-or-treat)", () => {
  it("adds the Ghost type to those of the target", () => {
    const { engine, events } = playMove("trick-or-treat", { foe: fire });

    expect(engine.getPokemonTypes("foe")).toEqual([PokemonType.Fire, PokemonType.Ghost]);
    expect(events).toContainEqual({
      type: BattleEventType.TypeChanged,
      pokemonId: "foe",
      newTypes: [PokemonType.Fire, PokemonType.Ghost],
      reason: TypeChangeReason.Added,
    });
  });

  it("takes the place of the type Maléfice Sylvain added", () => {
    const { engine } = playMove("trick-or-treat", {
      foe: { ...fire, addedType: PokemonType.Grass },
    });
    expect(engine.getPokemonTypes("foe")).toEqual([PokemonType.Fire, PokemonType.Ghost]);
  });

  it("makes Normal moves useless and Ghost ones stronger, as the forecast says", () => {
    const { engine } = playMove("trick-or-treat", {
      caster: { moveIds: ["trick-or-treat", "tackle", "shadow-ball"] },
      foe: fire,
    });
    expect(engine.estimateDamage("caster", "tackle", "foe")?.effectiveness).toBe(0);
    expect(engine.estimateDamage("caster", "shadow-ball", "foe")?.effectiveness).toBe(2);
  });

  it("fails on a Ghost and behind a Clone, and is stopped by Abri", () => {
    const onGhost = playMove("trick-or-treat", { foe: { typeOverride: [PokemonType.Ghost] } });
    const onClone = playMove("trick-or-treat", { foe: { ...fire, substituteHp: 100 } });
    const onProtect = playMove("trick-or-treat", {
      foe: { ...fire, activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });

    expect(eventTypes(onGhost.events)).toContain(BattleEventType.MoveFailed);
    expect(eventTypes(onClone.events)).toContain(BattleEventType.MoveFailed);
    expect(onClone.foe.addedType).toBeUndefined();
    expect(onProtect.foe.addedType).toBeUndefined();
  });

  it.each([
    ["Reflet Magik", volatile(StatusType.MagicCoat)],
    ["Miroir Magik", { abilityId: "magic-bounce" }],
  ])("comes back with %s", (_name, foe) => {
    const played = playMove("trick-or-treat", { caster: fire, foe: { ...fire, ...foe } });
    expect(played.foe.addedType).toBeUndefined();
    expect(played.caster.addedType).toBe(PokemonType.Ghost);
  });

  it("is gone once Détrempage replaces every type", () => {
    const battle = playMove("trick-or-treat", {
      caster: { moveIds: ["trick-or-treat", "soak"] },
      foe: fire,
    });
    endTurnsUntil(battle, "caster");
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "soak",
      targetPosition: battle.foe.position,
    });
    expect(battle.engine.getPokemonTypes("foe")).toEqual([PokemonType.Water]);
  });

  it("is lost with a knock-out", () => {
    const { foe } = playMove("tackle", {
      foe: { currentHp: 1, typeOverride: [PokemonType.Normal], addedType: PokemonType.Grass },
    });
    expect(foe.currentHp).toBe(0);
    expect(foe.addedType).toBeUndefined();
  });

  it("frees a target already held in place: nothing holds a Ghost back", () => {
    for (const trap of [
      { type: StatusType.Trapped, remainingTurns: -1, sourceId: "caster", linkRadius: 2 },
      { type: StatusType.Trapped, remainingTurns: 4, sourceId: "caster", damagePerTurn: 1 / 8 },
    ]) {
      const battle = playMove("trick-or-treat", { foe: { ...fire, volatileStatuses: [trap] } });
      endTurnsUntil(battle, "foe");

      expect(
        battle.engine
          .getLegalActions(PlayerId.Player2)
          .some((action) => action.kind === ActionKind.Move),
      ).toBe(true);
    }
  });

  it("says nothing more when it comes back", () => {
    const bounced = playMove("trick-or-treat", { foe: { abilityId: "magic-bounce" } });

    expect(bounced.caster.addedType).toBe(PokemonType.Ghost);
    expect(eventTypes(bounced.events)).not.toContain(BattleEventType.MoveFailed);
  });
});
