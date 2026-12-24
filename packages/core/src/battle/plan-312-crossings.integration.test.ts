import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import {
  ALLY_TILE,
  CASTER_TILE,
  damageTo,
  endTurnsUntil,
  FOE_TILE,
  type PlayedMove,
  playMove,
  setupMove,
  volatile,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { effectiveAbilityId } from "./effective-ability";
import { isExposed } from "./exposed";

/** Where the moves of plan 312 meet the rules of plans 314, 316 and 317. */

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const guard = (kind: DefensiveKind): Partial<PokemonInstance> => ({
  activeDefense: { kind, appliedAtAction: 0 },
});

const hasTrap = (mon: PokemonInstance) =>
  mon.volatileStatuses.some(({ type }) => type === StatusType.Trapped);

const canWalk = ({ engine }: Pick<PlayedMove, "engine">, playerId: PlayerId) =>
  engine.getLegalActions(playerId).some(({ kind }) => kind === ActionKind.Move);

const announced = (events: readonly BattleEvent[], abilityId: string) =>
  events.filter(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  ).length;

function strike(
  battle: Pick<PlayedMove, "engine">,
  playerId: PlayerId,
  pokemonId: string,
  moveId: string,
  targetPosition: Position,
): readonly BattleEvent[] {
  const result = battle.engine.submitAction(playerId, {
    kind: ActionKind.UseMove,
    pokemonId,
    moveId,
    targetPosition,
  });
  expect(result.success).toBe(true);
  return result.events;
}

describe("traps", () => {
  it("Draco-Queue pushes the user of Ultime Bastion without setting it free", () => {
    const battle = playMove("no-retreat", { at: CASTER_TILE, foe: { moveIds: ["dragon-tail"] } });
    endTurnsUntil(battle, "foe");
    strike(battle, PlayerId.Player2, "foe", "dragon-tail", CASTER_TILE);
    expect(battle.caster.position).not.toEqual(CASTER_TILE);
    expect(hasTrap(battle.caster)).toBe(true);
    endTurnsUntil(battle, "caster");
    expect(canWalk(battle, PlayerId.Player1)).toBe(false);
  });

  it("a Ghost in a binding that hurts takes the damage and walks", () => {
    const walks = (types: PokemonType[]) => {
      const battle = playMove("whirlpool", { foe: { typeOverride: types } });
      expect(hasTrap(battle.foe)).toBe(true);
      endTurnsUntil(battle, "foe");
      const isFree = canWalk(battle, PlayerId.Player2);
      const before = battle.foe.currentHp;
      endTurnsUntil(battle, "caster");
      expect(battle.foe.currentHp).toBeLessThan(before);
      return isFree;
    };
    expect(walks([PokemonType.Ghost])).toBe(true);
    expect(walks([PokemonType.Normal])).toBe(false);
  });
});

describe.each(["rapid-spin", "mortal-spin"])("%s that touches nobody", (moveId) => {
  it.each([
    ["alone", { position: { x: 5, y: 5 } }],
    ["on Abri", guard(DefensiveKind.Protect)],
    ["on an immune foe", { typeOverride: [PokemonType.Ghost, PokemonType.Steel] }],
  ])("still frees its user and sweeps the ground, %s", (_case, foe) => {
    const battle = setupMove(moveId, { caster: volatile(StatusType.Seeded), foe });
    battle.state.entryHazards = [{ kind: EntryHazardKind.Spikes, tile: { x: 2, y: 1 }, layers: 1 }];
    const events = strike(battle, PlayerId.Player1, "caster", moveId, CASTER_TILE);
    expect(damageTo(events, "foe")).toBe(0);
    expect(battle.state.pokemon.get("caster")?.volatileStatuses).toEqual([]);
    expect(battle.state.entryHazards).toEqual([]);
  });
});

describe("Draco-Flèches (dragon-darts) against Prévention", () => {
  it("loses its first dart, and lands the second", () => {
    const { events, foe } = playMove("dragon-darts", { foe: guard(DefensiveKind.QuickGuard) });
    const darts = events.filter(
      (event) =>
        event.type === BattleEventType.DamageDealt && event.targetId === "foe" && event.amount > 0,
    );
    expect(darts).toHaveLength(1);
    expect(foe.activeDefense).toBeNull();
  });

  it("loses the only dart meant for its holder, not the one of its neighbour", () => {
    const { events } = playMove("dragon-darts", {
      foe: guard(DefensiveKind.QuickGuard),
      ally: { playerId: PlayerId.Player2, position: { x: 4, y: 2 } },
    });
    expect(damageTo(events, "foe")).toBe(0);
    expect(damageTo(events, "ally")).toBeGreaterThan(0);
  });
});

describe("Charge Glaive (glaive-rush) and Fantômasque", () => {
  it("leaves its user open once the disguise is broken", () => {
    const { caster, foe } = playMove("glaive-rush", { foe: { abilityId: "disguise" } });
    expect(foe.currentHp).toBe(350);
    expect(isExposed(caster)).toBe(true);
  });

  it("does not double what the disguise of an open mon costs", () => {
    const { foe, forecast } = playMove("tackle", {
      foe: { abilityId: "disguise", revealedAbility: true, ...volatile(StatusType.Exposed) },
    });
    expect(foe.currentHp).toBe(350);
    expect(forecast?.max).toBe(50);
  });
});

describe.each(["revival-blessing", "healing-wish", "lunar-dance"])("raised by %s", (moveId) => {
  /** An ally that falls to the foe next to it, then stands up again. */
  function raise(abilityId: string) {
    const battle = setupMove(moveId, {
      ally: { currentHp: 1, abilityId },
      foe: { position: { x: 3, y: 3 }, moveIds: ["tackle"] },
    });
    battle.engine.consumeStartupEvents();
    battle.state.weather = Weather.None;
    battle.state.auras.push({
      kind: AuraKind.Reflect,
      casterPokemonId: "foe",
      remainingRounds: 9,
      postedAtAction: 0,
    });
    endTurnsUntil(battle, "foe");
    strike(battle, PlayerId.Player2, "foe", "tackle", ALLY_TILE);
    expect(battle.state.pokemon.get("ally")?.currentHp).toBe(0);
    endTurnsUntil(battle, "caster");
    const events = strike(battle, PlayerId.Player1, "caster", moveId, ALLY_TILE);
    expect(battle.state.pokemon.get("ally")?.currentHp).toBeGreaterThan(0);
    return { events, state: battle.state };
  }

  it("Brise-Barrière plays as on any arrival, once", () => {
    expect(announced(raise("screen-cleaner").events, "screen-cleaner")).toBe(1);
  });

  it("Intimidation daunts the foes around", () => {
    expect(announced(raise("intimidate").events, "intimidate")).toBe(1);
  });

  it("Crachin stays quiet, as after a withdrawal", () => {
    expect(raise("drizzle").state.weather).toBe(Weather.None);
  });
});

describe("Second Souffle (revival-blessing) and Receveur", () => {
  it.each(["receiver", "power-of-alchemy"])(
    "gives the fallen its talent back, and %s keeps the copy",
    (heir) => {
      const battle = setupMove("revival-blessing", {
        caster: { abilityId: heir },
        ally: { currentHp: 1, abilityId: "moxie" },
        foe: { position: { x: 3, y: 3 }, moveIds: ["tackle"] },
      });
      const talentOf = (id: string) => {
        const mon = battle.state.pokemon.get(id);
        return mon && effectiveAbilityId(mon);
      };
      endTurnsUntil(battle, "foe");
      strike(battle, PlayerId.Player2, "foe", "tackle", ALLY_TILE);
      expect(talentOf("caster")).toBe("moxie");
      endTurnsUntil(battle, "caster");
      strike(battle, PlayerId.Player1, "caster", "revival-blessing", ALLY_TILE);
      expect(talentOf("ally")).toBe("moxie");
      expect(talentOf("caster")).toBe("moxie");
    },
  );

  it("raises a Receveur holder with its own talent, not the one it had received", () => {
    const { ally } = playMove("revival-blessing", {
      at: ALLY_TILE,
      ally: { currentHp: 0, abilityId: "receiver", abilityIdOverride: "moxie" },
      foe: { position: FOE_TILE },
    });
    expect(effectiveAbilityId(ally())).toBe("receiver");
  });
});
